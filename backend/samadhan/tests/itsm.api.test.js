'use strict';
/*
   ITSM support model (migration 7.11) end to end against a running backend (fresh throwaway database): partner lists
   and current choices, the support vendor on new tickets, hosting from hyperscalers, the escalation matrix (manual and
   automatic), the vendor scorecard, the ticket migration templates (dry run, import, re-import, search).
     SAMADHAN_TEST_ALLOW=1 SAMADHAN_TEST_API=http://localhost:4191/api/samadhan SAMADHAN_TEST_PG=postgres://postgres@localhost:55432/samadhan_test node backend/samadhan/tests/itsm.api.test.js
*/
const path = require('path');
const BACKEND = path.join(__dirname, '..', '..');
require(path.join(BACKEND, 'node_modules/dotenv')).config({ path: path.join(BACKEND, '.env'), quiet: true });
const jwt = require(path.join(BACKEND, 'node_modules/jsonwebtoken'));
const { Client } = require(path.join(BACKEND, 'node_modules/pg'));

const T = (name, fallback) => process.env[`SAMADHAN_TEST_${name}`] || fallback;
const API = T('API', 'http://localhost:4191/api/samadhan');
const PG = T('PG', 'postgres://postgres@localhost:55432/samadhan_test');
const SECRET = process.env.HUB_AUTH_JWT_SECRET;
if (T('ALLOW') !== '1' || !/@(localhost|127\.0\.0\.1)[:/]/.test(PG) || !/\/\/(localhost|127\.0\.0\.1)[:/]/.test(API)) {
    console.error('Refusing to run: set SAMADHAN_TEST_ALLOW=1 and point SAMADHAN_TEST_PG / SAMADHAN_TEST_API at localhost only.');
    process.exit(2);
}
if (!SECRET) { console.error('HUB_AUTH_JWT_SECRET must be set - the same value the backend under test uses.'); process.exit(2); }

let fails = 0;
const check = (cond, label, extra) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 260) : ''}`); if (!cond) fails++; };
async function call(email, method, url, body, headers = {}) {
    const r = await fetch(API + url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(email ? { Authorization: `Bearer ${jwt.sign({ email }, SECRET, { expiresIn: '1h' })}` } : {}), ...headers },
        body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, body: await r.json().catch(() => null) };
}
const ADMIN = 'm.admin@emamigroup.com';
const SUP = 'm.sup@emamigroup.com';
const A1 = 'm.agent1@emamigroup.com';
// A second Admin for the cut-over checks: upload checks share a 10 / min per-person limit (middleware/rateLimit.js).
const ADMIN2 = 'm.admin2@emamigroup.com';
const ticket = (who, body) => call(who, 'POST', '/tickets', { requesterName: 'Office User', requesterEmail: 'office.user@example.com', ...body });

(async () => {
    const db = new Client({ connectionString: PG });
    await db.connect();
    for (const [email, role] of [[ADMIN, 'Admin'], [ADMIN2, 'Admin'], [SUP, 'Supervisor'], [A1, 'Agent']]) {
        await db.query("INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ($1, 'samadhan', $2) ON CONFLICT DO NOTHING", [email, role]);
    }
    for (const who of [ADMIN, ADMIN2, SUP, A1]) await call(who, 'GET', '/me');
    let r = await call(ADMIN, 'GET', '/admin/workspaces');
    const ws = Object.fromEntries(r.body.workspaces.map((w) => [w.key, w]));
    await call(ADMIN, 'PUT', '/admin/workspaces/flag', { enabled: true });
    for (const k of ['INFRA_IT', 'DIGITAL_APPS', 'SAP']) await call(ADMIN, 'PUT', `/admin/workspaces/${ws[k].id}`, { enabled: true });

    // ---- support model: seeded lists and today's choices ----
    let meta = (await call(A1, 'GET', '/meta')).body;
    const app = (c) => meta.applications.find((a) => a.code === c);
    const it = meta.itsm;
    const allied = it?.vendors.find((v) => v.name === 'Allied Digital Services');
    check(!!allied && it.vendorId === allied.id, 'meta: Allied Digital is the current ITSM support vendor', it && { vendorId: it.vendorId });
    check(it.hyperscalers.some((h) => h.name === 'Microsoft Azure' && h.id === it.hyperscalerId) && it.hyperscalers.some((h) => h.name === 'Google Cloud (GCP)'), 'meta: Azure current; other hyperscalers listed');
    check(it.clients.some((c) => c.name === 'Emami Limited' && c.id === it.clientId), 'meta: Emami Limited is the client');
    check(it.vendorDesks.includes('INFRA_IT') && it.vendorDesks.includes('DIGITAL_APPS') && !it.vendorDesks.includes('SEC_SALES'), 'vendor supports Infra & IT and Digital Apps', it.vendorDesks);
    check(it.hostingExtra.includes('Google Cloud (GCP)') && !it.hostingExtra.includes('Microsoft Azure'), 'hosting list gains hyperscalers not already there', it.hostingExtra);
    check(meta.sources.includes('Migration import'), 'ticket source "Migration import"');
    check(meta.byWorkspace.INFRA_IT.tree.some((n) => n.value === 'Cloud – Google Cloud' && n.children.includes('Virtual Machine')), 'Infra & IT: Google Cloud category');
    check(meta.refMasterKinds.includes('ASSET') && meta.sapLists.resolutionCode.includes('Deskside / on-site visit'), 'asset master and first-call / deskside resolution codes');
    r = await call(A1, 'GET', '/admin/support-model');
    check(r.status === 403, 'agents cannot open Admin > Support model');
    r = await call(ADMIN, 'GET', '/admin/support-model');
    check(r.status === 200 && r.body.partners.length >= 30 && r.body.suggestions.length === 4, 'Admin > Support model loads', r.status);

    r = await call(ADMIN, 'POST', '/admin/support-partners', { kind: 'ITSM_VENDOR', name: 'Test Vendor Pvt Ltd', shortName: 'TestV', slaTargetPct: 95, contractEnd: '2027-03-31', contractStart: '2026-04-01' });
    check(r.status === 200 && r.body.id, 'add a vendor with contract and SLA target', r.body);
    const testVendor = r.body.id;
    r = await call(ADMIN, 'POST', '/admin/support-partners', { kind: 'ITSM_VENDOR', name: 'test vendor pvt ltd' });
    check(r.status === 400, 'duplicate vendor name refused (case-insensitive)');
    r = await call(ADMIN, 'POST', '/admin/support-partners', { kind: 'ITSM_VENDOR', name: 'Bad Dates', contractStart: '2027-01-01', contractEnd: '2026-01-01' });
    check(r.status === 400, 'contract end before start refused');
    r = await call(ADMIN, 'POST', '/admin/support-partners', { kind: 'HYPERSCALER', name: 'Test Sovereign Cloud' });
    check(r.status === 200, 'add a hyperscaler');

    // ---- support vendor on new tickets ----
    r = await ticket(A1, { subject: 'Laptop will not boot', applicationId: app('EUC').id, category: 'End-user IT', function: 'Laptop / Desktop', impact: 4, urgency: 3 });
    check(r.status === 201 && r.body.ticket.supportPartnerId === allied.id, 'Infra ticket gets the current vendor', { s: r.status, v: r.body.ticket?.supportPartnerId, b: r.status !== 201 ? r.body : undefined });
    const t1 = r.body.ticket;
    r = await ticket(A1, { subject: 'Billing doc not posting', applicationId: app('SAP').id, category: 'SD' });
    check(r.status === 201 && !r.body.ticket.supportPartnerId, 'SAP ticket (not a vendor desk) has no vendor', { s: r.status, v: r.body.ticket?.supportPartnerId, b: r.status !== 201 ? r.body : undefined });
    const sapT = r.body.ticket;
    r = await call(A1, 'PUT', `/tickets/${sapT.id}/support-vendor`, { supportPartnerId: testVendor });
    check(r.status === 200, 'agent sets the support vendor on a ticket');
    r = await call(A1, 'PUT', `/tickets/${sapT.id}/support-vendor`, { supportPartnerId: it.hyperscalerId });
    check(r.status === 400, 'a hyperscaler is not a support vendor');
    r = await call(A1, 'GET', `/tickets/${sapT.id}`);
    check(r.body.ticket.supportPartnerId === testVendor && r.body.activities.some((a) => a.action === 'updated' && a.details?.supportPartnerId), 'vendor change saved and logged');
    r = await call(A1, 'PUT', `/tickets/${t1.id}/it`, { hosting: 'Test Sovereign Cloud', assetTag: 'IND-KOL-L-0042' });
    check(r.status === 200 && r.body.it.hosting === 'Test Sovereign Cloud', 'IT details accept an Admin-added hyperscaler', r.body);
    r = await call(A1, 'PUT', `/tickets/${t1.id}/it`, { hosting: 'Nowhere Cloud' });
    check(r.status === 400, 'unknown hosting refused');

    // ---- escalation matrix ----
    r = await call(A1, 'POST', `/tickets/${t1.id}/escalate`, { reason: 'User blocked all morning' });
    check(r.status === 400 && /Support model/.test(r.body.error), 'no matrix yet -> clear message', r.body);
    r = await call(A1, 'POST', '/admin/escalation-contacts', { level: 1, name: 'X', email: 'x@emamigroup.com' });
    check(r.status === 403, 'agents cannot edit the matrix');
    r = await call(ADMIN, 'POST', '/admin/escalation-contacts', { level: 1, party: 'VENDOR', name: 'Desk Lead', designation: 'Service desk lead', email: 'desk.lead@demo.samadhan.local', afterHours: 0 });
    check(r.status === 200, 'level 1 contact saved');
    r = await call(ADMIN, 'POST', '/admin/escalation-contacts', { level: 2, party: 'VENDOR', name: 'Delivery Manager', email: 'sdm@demo.samadhan.local', afterHours: 4 });
    const l2 = r.body.id;
    r = await call(ADMIN, 'POST', '/admin/escalation-contacts', { level: 3, party: 'CLIENT', name: 'IT Manager', email: 'not-an-email' });
    check(r.status === 400, 'contact email is checked');
    r = await call(ADMIN, 'POST', '/admin/escalation-contacts', { level: 3, party: 'CLIENT', name: 'IT Manager', email: 'itm@demo.samadhan.local', afterHours: 8, priorities: [4] });
    check(r.status === 200, 'level 3 only for Urgent');
    r = await call(A1, 'POST', `/tickets/${t1.id}/escalate`, { reason: 'no' });
    check(r.status === 400, 'a reason is needed');
    r = await call(A1, 'POST', `/tickets/${t1.id}/escalate`, { reason: 'User blocked all morning, engineer not reachable' });
    check(r.status === 200 && r.body.level === 1 && r.body.notified.includes('desk.lead@demo.samadhan.local'), 'manual escalation -> level 1, lead informed', r.body);
    r = await call(A1, 'GET', `/tickets/${t1.id}`);
    check(r.body.ticket.escalationLevel === 1 && r.body.ticket.escalatedAt, 'ticket shows level 1');
    // Automatic: resolution 5 h overdue -> level 2 (after 4 h); level 3 is Urgent-only, so this ticket stops at 2.
    await db.query(`UPDATE samadhan.tickets SET "resolutionDueAt" = now() - interval '5 hours' WHERE id = $1`, [t1.id]);
    r = await call(ADMIN, 'POST', '/jobs/run', {});
    check(r.status === 200 && r.body.result.escalations >= 1, 'scheduled run escalates overdue tickets', r.body.result?.escalations);
    r = await call(A1, 'GET', `/tickets/${t1.id}/escalations`);
    check(r.body.items.length === 2 && r.body.items[1].level === 2 && !r.body.items[1].manual, 'history: manual L1, automatic L2', r.body.items?.map((e) => [e.level, e.manual]));
    await call(ADMIN, 'POST', '/jobs/run', {});
    r = await call(A1, 'GET', `/tickets/${t1.id}`);
    check(r.body.ticket.escalationLevel === 2, 'a non-Urgent ticket does not reach the Urgent-only level 3', r.body.ticket.escalationLevel);
    r = await call(A1, 'POST', `/tickets/${t1.id}/escalate`, { reason: 'Still blocked after the manager call' });
    check(r.status === 400 && /highest/.test(r.body.error), 'no higher level for this ticket', r.body);
    // Vendor-side levels are only for tickets a vendor works: the SAP ticket (vendor removed) skips L1 / L2.
    await call(A1, 'PUT', `/tickets/${sapT.id}/support-vendor`, { supportPartnerId: null });
    await db.query(`UPDATE samadhan.tickets SET "resolutionDueAt" = now() - interval '30 hours', priority = 4 WHERE id = $1`, [sapT.id]);
    await call(ADMIN, 'POST', '/jobs/run', {});
    r = await call(A1, 'GET', `/tickets/${sapT.id}/escalations`);
    check(r.body.items.length === 1 && r.body.items[0].level === 3, 'no vendor on the ticket -> only client levels (L3 for Urgent)', r.body.items?.map((e) => e.level));
    await call(A1, 'PUT', `/tickets/${sapT.id}/support-vendor`, { supportPartnerId: testVendor });
    r = await call(ADMIN, 'DELETE', `/admin/escalation-contacts/${l2}`);
    check(r.status === 200, 'remove a contact');
    meta = (await call(A1, 'GET', '/meta')).body;
    check(JSON.stringify(meta.itsm.escalationLevels) === '[1,3]', 'meta lists the levels in use', meta.itsm.escalationLevels);

    // ---- vendor scorecard ----
    r = await call(A1, 'GET', '/analytics/vendors?days=30');
    check(r.status === 403, 'agents do not see the scorecard (Analytics)');
    r = await call(SUP, 'GET', '/analytics/vendors?days=30');
    const row = r.body.items?.find((x) => x.id === allied.id);
    check(r.status === 200 && row && row.total >= 1 && row.escalated >= 1 && row.open >= 1 && 'fcrPct' in row, 'scorecard: Allied Digital row', row);
    check(r.body.items.some((x) => x.id === testVendor && x.slaTargetPct === 95), 'scorecard carries the contract SLA target');

    // ---- ticket migration ----
    r = await call(SUP, 'GET', '/admin/migration/itsm/template');
    check(r.status === 403, 'only Admins migrate tickets');
    r = await call(ADMIN, 'GET', '/admin/migration/itsm/template');
    const tpl = r.body.template;
    check(r.status === 200 && tpl.columns[0].key === 'legacyRef' && tpl.values.applications.some((a) => a.startsWith('EUC')) && !tpl.values.applications.some((a) => a.startsWith('MSFA')) && tpl.currentVendor === 'Allied Digital Services', 'ITSM template: columns, live lists, current vendor', { cols: tpl?.columns?.length, vendor: tpl?.currentVendor });
    const head = tpl.columns.map((c) => `${c.header}${c.required ? ' *' : ''}`);
    const rowOf = (o) => tpl.columns.map((c) => o[c.key] ?? '');
    const good = { legacyRef: 'AD-INC-900001', subject: 'Printer offline on 3rd floor', applicationCode: 'EUC', type: 'Incident', category: 'End-user IT', subCategory: 'Printer / Scanner', priority: 'P3', status: 'Work in progress', loggedOn: '20-11-2026 09:30', requesterName: 'Ravi Kumar', requesterEmail: 'ravi.kumar@example.com', site: 'Kolkata HO', assetTag: 'IND-KOL-P-0007', hosting: 'Azure', workNotes: 'Toner replaced, network card suspected.' };
    const rows = [head, rowOf(good),
        rowOf({ ...good, legacyRef: 'AD-INC-900002', applicationCode: 'NOPE' }),
        rowOf({ ...good, legacyRef: 'AD-INC-900003', loggedOn: '31-02-2026 10:00', priority: 'Super' }),
        rowOf({ ...good, legacyRef: 'AD-INC-900004', status: 'Closed' }),
        rowOf({ ...good, legacyRef: 'AD-INC-900005', subject: 'Second ticket', loggedOn: '2026-11-21T04:00:00.000Z', vendor: 'TestV', priority: 'Urgent', agentEmail: A1 }),
        tpl.columns.map(() => '')];
    r = await call(ADMIN, 'POST', '/admin/migration/itsm/import', { rows, dryRun: true });
    check(r.status === 200 && r.body.dryRun && r.body.ok === 2 && r.body.errors.length === 2 && r.body.skippedClosed === 1 && r.body.total === 5, 'dry run: 2 ready, 2 with errors, closed row left out, blank row ignored', { ok: r.body.ok, total: r.body.total, closed: r.body.skippedClosed, e: r.body.errors });
    check(r.body.errors.some((e) => /Application code "NOPE"/.test(e.error)) && r.body.errors.some((e) => /not a date/.test(e.error) && /Priority/.test(e.error)), 'errors say what to fix');
    check(r.body.byStatus && Object.values(r.body.byStatus).reduce((a, b) => a + b, 0) === 2 && Object.keys(r.body.byDesk ?? {}).length >= 1, 'reconciliation counts per desk and status');
    const n = Number((await db.query(`SELECT count(*) AS n FROM samadhan.tickets WHERE "legacyRef" LIKE 'AD-INC-9%'`)).rows[0].n);
    check(n === 0, 'dry run saves nothing');
    r = await call(ADMIN, 'POST', '/admin/migration/itsm/import', { rows, dryRun: false });
    check(r.status === 200 && r.body.created.length === 2, 'import creates the good rows', r.body);
    const mig = (await db.query(`SELECT t.*, s.name AS status FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" WHERE "legacyRef" = 'AD-INC-900001'`)).rows[0];
    check(mig && mig.supportPartnerId === allied.id && mig.tags.includes('migrated') && mig.source === 'Migration import' && mig.firstRespondedAt && mig.resolutionDueAt > new Date(), 'migrated ticket: vendor, tag, source, responded, SLA from the import', mig && { v: mig.supportPartnerId, tags: mig.tags, src: mig.source, due: mig.resolutionDueAt });
    check(mig && new Date(mig.createdAt).toISOString() === '2026-11-20T04:00:00.000Z', 'logged date kept (IST)', mig?.createdAt);
    check(mig && mig.status !== 'Open', 'status mapped from "Work in progress"', mig?.status);
    const mig2 = (await db.query(`SELECT * FROM samadhan.tickets WHERE "legacyRef" = 'AD-INC-900005'`)).rows[0];
    check(mig2 && mig2.supportPartnerId === testVendor && mig2.priority === 4 && mig2.isMajorIncident !== true, 'row vendor + Urgent kept; no major-incident flag for migrated tickets', mig2 && { v: mig2.supportPartnerId, p: mig2.priority, major: mig2.isMajorIncident });
    const notes = mig ? (await db.query(`SELECT "bodyText" FROM samadhan.conversations WHERE "ticketId" = $1 AND kind = 'NOTE'`, [mig.id])).rows : [];
    check(notes.some((x) => /AD-INC-900001/.test(x.bodyText) && /Toner replaced/.test(x.bodyText)), 'old tool history as a private note');
    const itd = mig ? (await db.query(`SELECT * FROM samadhan.ticket_it_details WHERE "ticketId" = $1`, [mig.id])).rows[0] : null;
    check(itd?.assetTag === 'IND-KOL-P-0007' && itd.hosting === 'Azure' && itd.siteLocation === 'Kolkata HO', 'IT details from the row');
    r = await call(ADMIN, 'POST', '/admin/migration/itsm/import', { rows, dryRun: false });
    check(r.status === 200 && r.body.created.length === 0 && r.body.skipped === 2, 're-import skips tickets already moved', { c: r.body.created?.length, s: r.body.skipped });
    r = await call(A1, 'GET', '/tickets?view=all&q=AD-INC-900001');
    check(r.body.items?.some((t) => t.id === mig?.id), 'search finds the old number');
    r = await call(A1, 'GET', '/tickets?view=all&q=900005');
    check(r.body.items?.some((t) => t.id === mig2?.id), 'search finds the old number by its digits');
    r = await call(ADMIN, 'POST', '/admin/migration/itsm/import', { rows: [['Subject'], ['x']], dryRun: true });
    check(r.status === 400 && /Legacy ticket no/.test(r.body.error), 'missing columns named');

    r = await call(ADMIN, 'GET', '/admin/migration/sales/template');
    const st = r.body.template;
    check(r.status === 200 && st.columns.some((c) => c.key === 'distributorCode') && st.values.applications.some((a) => a.startsWith('MSFA')) && !st.values.applications.some((a) => a.startsWith('EUC')), 'Sales template: sales fields and sales apps only');
    const sHead = st.columns.map((c) => c.header);
    const sRow = (o) => st.columns.map((c) => o[c.key] ?? '');
    r = await call(ADMIN, 'POST', '/admin/migration/sales/import', { dryRun: false, slaFrom: 'logged', rows: [sHead,
        sRow({ legacyRef: 'SS-OLD-1001', subject: 'Scheme not applied in DMS', loggedOn: '01-11-2026 11:00', requesterName: 'Distributor Kolkata', mobileNo: '9876543210', distributorCode: '100200', source: 'Phone' }),
        sRow({ legacyRef: 'SS-OLD-1002', subject: 'MSFA sync stuck', applicationCode: 'MSFA', loggedOn: '02-11-2026', requesterName: 'MR One', requesterEmail: 'bad@' })] });
    check(r.status === 200 && r.body.created.length === 1 && r.body.errors.length === 1, 'Sales import: one created, bad email refused', r.body);
    const ss = (await db.query(`SELECT t.*, a.code FROM samadhan.tickets t JOIN samadhan.applications a ON a.id = t."applicationId" WHERE "legacyRef" = 'SS-OLD-1001'`)).rows[0];
    check(ss?.code === 'SS' && ss.distributorCode === '100200' && ss.source === 'Phone' && !ss.supportPartnerId && ss.resViolated === true, 'Sales row: default SS, fields kept, no vendor, SLA from the logged date (overdue, no mails)', ss && { code: ss.code, src: ss.source, v: ss.supportPartnerId, rv: ss.resViolated });

    // ---- go-live cut-over (2026-12-08): the old tool's own export, cut-off, prefix, warnings, batches, undo ----
    const fdHead = ['Ticket ID', 'Subject', 'Status', 'Priority', 'Created time', 'Full name', 'Email', 'Group', 'Agent'];
    const fdRows = [fdHead,
        ['5001', 'Claim not visible in DMS', 'Open', 'Medium', '20-11-2026 10:00', 'Distributor Howrah', 'howrah.db@example.com', 'Old FD Group', 'Someone Gone'],
        ['5002', 'Scheme query', 'Pending', 'High', '21-11-2026 12:30', 'MR Two', '', '', ''],
        ['5003', 'Already sorted', 'Resolved', 'Low', '19-11-2026 09:00', 'MR Three', '', '', ''],
        ['5004', 'Logged after go-live', 'Open', 'Low', '26-11-2026 11:00', 'MR Four', '', '', '']];
    const cut = { cutoff: '2026-11-25T09:00', prefix: 'fd-' };
    r = await call(ADMIN2, 'POST', '/admin/migration/sales/import', { rows: fdRows, dryRun: true, ...cut });
    check(r.status === 200 && r.body.ok === 2 && r.body.skippedClosed === 1 && r.body.skippedAfterCutoff === 1 && r.body.errors.length === 0 && r.body.prefix === 'FD-', 'Freshdesk export as it is: 2 ready, resolved + after cut-off left out', r.body);
    check((r.body.warnings ?? []).some((w) => w.legacyRef === 'FD-5001' && /Old FD Group/.test(w.warning) && /Someone Gone/.test(w.warning)), 'unknown old group / agent: a warning, not an error', r.body.warnings);
    r = await call(ADMIN2, 'POST', '/admin/migration/sales/import', { rows: fdRows, dryRun: true, cutoff: 'soon', prefix: 'FD-' });
    check(r.status === 400 && /Cut-off/.test(r.body.error), 'a bad cut-off is refused');
    r = await call(ADMIN2, 'POST', '/admin/migration/sales/import', { rows: fdRows, dryRun: true, prefix: 'F D;' });
    check(r.status === 400 && /prefix/i.test(r.body.error), 'a bad prefix is refused');
    r = await call(ADMIN2, 'POST', '/admin/migration/sales/import', { rows: fdRows, dryRun: false, ...cut });
    const fdBatch = r.body.batch;
    check(r.status === 200 && r.body.created.length === 2 && /^[0-9a-f]{12}$/.test(fdBatch ?? ''), 'cut-over import creates the 2 open tickets as one batch', r.body);
    const fd = (await db.query(`SELECT t.*, a.code FROM samadhan.tickets t JOIN samadhan.applications a ON a.id = t."applicationId" WHERE "legacyRef" = 'FD-5001'`)).rows[0];
    check(fd?.code === 'SS' && fd.tags.includes('migrated'), 'old number carries the prefix (FD-5001), sales default app');
    const fdNote = fd ? (await db.query(`SELECT "bodyText" FROM samadhan.conversations WHERE "ticketId" = $1 AND kind = 'NOTE'`, [fd.id])).rows : [];
    check(fdNote.some((x) => /Old FD Group/.test(x.bodyText)), 'unmatched old values kept in the history note');
    r = await call(ADMIN2, 'POST', '/admin/migration/sales/import', { rows: fdRows, dryRun: true, ...cut });
    check(r.body.skipped === 2 && r.body.ok === 0, 're-upload of the export skips the moved tickets', r.body);
    r = await call(SUP, 'GET', '/admin/migration/batches');
    check(r.status === 403, 'only Admins see the imports');
    r = await call(ADMIN2, 'GET', '/admin/migration/batches');
    const b1 = (r.body.batches ?? []).find((b) => b.batch === fdBatch);
    check(r.status === 200 && b1?.template === 'sales' && b1.created === 2 && b1.live === 2, 'previous imports list the batch', r.body.batches);
    r = await call(SUP, 'POST', `/admin/migration/batches/${fdBatch}/undo`);
    check(r.status === 403, 'only Admins undo an import');
    r = await call(ADMIN2, 'POST', '/admin/migration/batches/../undo');
    check([400, 403, 404].includes(r.status), 'a bad batch id is refused', r.status);
    r = await call(ADMIN2, 'POST', `/admin/migration/batches/${fdBatch}/undo`);
    check(r.status === 200 && r.body.trashed === 2, 'undo moves the batch to the Trash', r.body);
    const gone = Number((await db.query(`SELECT count(*) AS n FROM samadhan.tickets WHERE "legacyRef" IN ('FD-5001', 'FD-5002') AND "deletedAt" IS NOT NULL`)).rows[0].n);
    check(gone === 2, 'undone tickets are in the Trash (not deleted)');
    r = await call(ADMIN2, 'GET', '/admin/migration/batches');
    check((r.body.batches ?? []).find((b) => b.batch === fdBatch)?.live === 0, 'batch shows 0 live after undo');
    r = await call(ADMIN2, 'POST', '/admin/migration/sales/import', { rows: fdRows, dryRun: true, ...cut });
    check(r.body.ok === 2 && r.body.skipped === 0, 'after undo the same export can be imported again');

    // ---- vendor change moves open tickets ----
    r = await call(ADMIN, 'PUT', '/admin/support-model', { vendorId: testVendor, moveOpenTickets: true });
    check(r.status === 200 && r.body.moved >= 2, 'vendor change moves the open tickets of the vendor desks', r.body);
    r = await call(A1, 'GET', `/tickets/${t1.id}`);
    check(r.body.ticket.supportPartnerId === testVendor, 'open Infra ticket now with the new vendor');
    r = await ticket(A1, { subject: 'Mouse broken', applicationId: app('EUC').id, category: 'End-user IT' });
    check(r.body.ticket?.supportPartnerId === testVendor, 'new tickets go to the new vendor');
    r = await call(ADMIN, 'PUT', '/admin/support-model', { vendorId: it.hyperscalerId });
    check(r.status === 400, 'only a vendor can be the vendor');
    r = await call(ADMIN, 'PUT', '/admin/support-model', { vendorId: allied.id, vendorDesks: ['INFRA_IT', 'DIGITAL_APPS'], autoEscalate: true });
    check(r.status === 200 && r.body.moved === 0, 'back to Allied Digital without moving tickets');

    // ---- configuration management (CMDB, 7.12) ----
    r = await call(A1, 'GET', '/cmdb');
    check(r.status === 200 && r.body.ready && r.body.items.some((c) => c.code === 'APP-EUC' && c.ciClass === 'Application / Service') && r.body.lists.statuses.includes('Disposed'), 'CMDB starts with one service CI per application', { n: r.body.items?.length });
    r = await call(A1, 'POST', '/cmdb', { code: 'IND-KOL-L-9001', name: 'Test laptop' });
    check(r.status === 403, 'agents cannot change the CMDB');
    r = await call(SUP, 'POST', '/cmdb', { code: 'IND-KOL-L-9001', name: 'Dell Latitude 5440', ciClass: 'laptop', status: 'In stock', siteLocation: 'Kolkata HO', serialNo: 'SN-9001', warrantyEnd: '2026-12-15', supportPartnerId: allied.id, hostingPartnerId: it.hyperscalerId });
    check(r.status === 200 && r.body.id, 'Supervisor adds a CI (class matched case-insensitively, vendor + hyperscaler hosting)', r.body);
    const laptop = r.body.id;
    r = await call(SUP, 'POST', '/cmdb', { code: 'ind-kol-l-9001', name: 'dup' });
    check(r.status === 400, 'CI codes are unique (case-insensitive)');
    r = await call(SUP, 'POST', '/cmdb', { code: 'bad code!', name: 'x' });
    check(r.status === 400, 'CI code format checked');
    r = await call(SUP, 'POST', '/cmdb', { code: 'EM-SRV-BW01', name: 'BW application server', ciClass: 'Virtual machine', criticality: 'Critical', hostingPartnerId: it.hyperscalerId, environment: 'Production' });
    const server = r.body.id;
    r = await call(SUP, 'POST', '/cmdb', { id: laptop, status: 'In use', assignedName: 'Ravi Kumar', assignedEmail: 'ravi.kumar@emamigroup.com' });
    check(r.status === 200, 'allocate the laptop (status In use, user)');
    r = await call(SUP, 'POST', `/cmdb/${laptop}/relations`, { toId: server, kind: 'connected to' });
    check(r.status === 200, 'relationship saved');
    r = await call(SUP, 'POST', `/cmdb/${laptop}/relations`, { toId: laptop, kind: 'Uses' });
    check(r.status === 400, 'a CI cannot relate to itself');
    r = await call(SUP, 'POST', `/cmdb/${laptop}/verify`, {});
    check(r.status === 200, 'verified (audit)');
    r = await call(A1, 'GET', `/cmdb/${laptop}`);
    check(r.status === 200 && r.body.ci.status === 'In use' && r.body.ci.supportPartnerName === 'Allied Digital Services' && r.body.ci.hostingPartnerName === 'Microsoft Azure' && r.body.ci.lastVerifiedAt, 'CI detail: lifecycle, vendor, hosting, verified', r.body.ci);
    check(r.body.history.some((h) => h.action === 'status_changed' && h.details.status?.from === 'In stock' && h.details.status?.to === 'In use') && r.body.history.some((h) => h.action === 'verified'), 'status accounting in the history');
    check(r.body.relations.some((x) => x.kind === 'Connected to' && x.code === 'EM-SRV-BW01'), 'relationship listed');
    r = await call(A1, 'GET', '/cmdb?flag=warranty');
    check(r.body.items.some((c) => c.id === laptop) && r.body.summary.warrantyEnding >= 1, 'warranty ending within 60 days is flagged');
    r = await call(A1, 'GET', '/cmdb/search?q=9001');
    check(r.body.items.some((c) => c.id === laptop), 'CI typeahead');
    // Ticket <-> CI: the asset tag in the IT details is suggested; linking is in the ticket activity and the CI history.
    await call(A1, 'PUT', `/tickets/${t1.id}/it`, { assetTag: 'IND-KOL-L-9001' });
    r = await call(A1, 'GET', `/tickets/${t1.id}/cis`);
    check(r.body.suggestions.some((c) => c.id === laptop), 'CI suggested from the asset tag', r.body);
    r = await call(A1, 'POST', `/tickets/${t1.id}/cis`, { ciId: laptop });
    check(r.status === 200, 'agent links the CI to the ticket');
    r = await call(A1, 'GET', `/tickets/${t1.id}/cis`);
    check(r.body.linked.some((c) => c.id === laptop) && !r.body.suggestions.some((c) => c.id === laptop), 'linked CI no longer suggested');
    r = await call(A1, 'GET', `/cmdb/${laptop}`);
    check(r.body.tickets.some((x) => x.id === t1.id), 'CI shows its tickets');
    r = await call(SUP, 'POST', '/cmdb/import', { dryRun: true, rows: [{ code: 'IND-PNE-D-0101', name: 'HP ProDesk', ciClass: 'Desktop' }, { code: 'IND-KOL-L-9001', name: 'Dell Latitude 5440', status: 'In repair' }, { code: 'X', name: '' }, { code: 'IND-PNE-P-0001', name: 'Printer', status: 'Lost' }] });
    check(r.status === 200 && r.body.added === 1 && r.body.updated === 1 && r.body.errors.length === 2, 'CMDB import dry run: 1 new, 1 update, 2 errors', r.body);
    r = await call(SUP, 'POST', '/cmdb/import', { dryRun: false, rows: [{ code: 'IND-PNE-D-0101', name: 'HP ProDesk', ciClass: 'Desktop' }, { code: 'IND-KOL-L-9001', name: 'Dell Latitude 5440', status: 'In repair' }] });
    check(r.status === 200 && r.body.added === 1 && r.body.updated === 1, 'CMDB import saves');
    r = await call(A1, 'GET', `/cmdb/${laptop}`);
    check(r.body.ci.status === 'In repair', 'import updated the lifecycle status');
    r = await call(A1, 'DELETE', `/tickets/${t1.id}/cis/${laptop}`);
    check(r.status === 200, 'unlink a CI');

    // ---- asset management (7.17, 2026-12-06): tags, receive, handover / transfer / return, who has what, reports ----
    r = await call(A1, 'GET', `/cmdb/${laptop}`);
    check(Array.isArray(r.body.assignments) && r.body.assignments.some((a) => a.employeeName === 'Ravi Kumar' && !a.returnedAt), 'user set on the CMDB form opens a handover record', r.body.assignments);
    r = await call(A1, 'GET', '/assets/settings');
    check(r.status === 200 && r.body.ready && r.body.tagPrefix === 'EML' && r.body.classCodes.Laptop === 'LAP', 'asset settings: tag prefix EML, class codes', r.body);
    r = await call(A1, 'POST', '/cmdb/receive', { ciClass: 'Laptop', quantity: 2 });
    check(r.status === 403, 'agents cannot receive stock');
    r = await call(SUP, 'POST', '/cmdb/receive', { ciClass: 'Laptop', quantity: 3, manufacturer: 'Lenovo', model: 'ThinkPad E14', serials: 'PF-001\nPF-002\npf-001', costAmount: 65000 });
    check(r.status === 400 && /twice/.test(r.body.error), 'receive: a serial twice in the list -> 400', r.body);
    r = await call(SUP, 'POST', '/cmdb/receive', { ciClass: 'Laptop', quantity: 1, serials: 'SN-9001' });
    check(r.status === 400 && /Already/.test(r.body.error), 'receive: a serial already in the register -> 400', r.body);
    r = await call(SUP, 'POST', '/cmdb/receive', { ciClass: 'Laptop', quantity: 1, serials: 'A1\nA2' });
    check(r.status === 400, 'receive: more serials than the quantity -> 400');
    r = await call(SUP, 'POST', '/cmdb/receive', { ciClass: 'Laptop', quantity: 3, manufacturer: 'Lenovo', model: 'ThinkPad E14', serials: 'PF-001\nPF-002\nPF-003', costAmount: 65000,
        vendorName: 'Allied Digital', invoiceNo: 'INV-77', poNumber: 'PO-4500001', company: 'Emami Limited', siteLocation: 'Kolkata HO', purchaseDate: '2026-11-01', warrantyEnd: '2029-10-31' });
    check(r.status === 200 && r.body.count === 3 && r.body.items.map((i) => i.code).join() === 'EML-LAP-00001,EML-LAP-00002,EML-LAP-00003', 'receive 3 laptops: unique tags EML-LAP-00001..3', r.body);
    const [lapA, lapB, lapC] = (r.body.items ?? []).map((i) => i.id);
    r = await call(SUP, 'POST', '/cmdb/receive', { ciClass: 'Accessory (mouse, keyboard, headset)', quantity: 2, name: 'Logitech mouse' });
    check(r.status === 200 && r.body.items[0].code === 'EML-ACC-00001' && r.body.items[1].code === 'EML-ACC-00002', 'accessories without serials get their own tags', r.body);
    const mouse = r.body.items?.[0]?.id;
    r = await call(SUP, 'POST', '/cmdb', { name: 'HP LaserJet M404', ciClass: 'Printer / Scanner', siteLocation: 'Pune' });
    check(r.status === 200, 'a CI added without a code gets a generated tag', r.body);
    r = await call(A1, 'GET', `/cmdb/${r.body.id}`);
    check(r.body.ci?.code === 'EML-PRN-00001', 'generated tag EML-PRN-00001', r.body.ci?.code);
    r = await call(A1, 'POST', `/cmdb/${lapA}/assign`, { employeeName: 'Priya Sharma' });
    check(r.status === 403, 'agents cannot hand over assets');
    r = await call(SUP, 'POST', `/cmdb/${lapA}/assign`, { employeeName: 'Priya Sharma', employeeEmail: 'priya.sharma@emamigroup.com', employeeCode: 'E1001', department: 'Finance', company: 'Emami Limited', assignedAt: '2026-11-10', accessories: 'Charger, bag', condition: 'New' });
    check(r.status === 200 && r.body.code === 'EML-LAP-00001', 'hand over a laptop (date, department, accessories)', r.body);
    r = await call(SUP, 'POST', `/cmdb/${mouse}/assign`, { employeeEmail: 'priya.sharma@emamigroup.com', department: 'Finance', company: 'Emami Limited', expectedReturn: '2026-11-20', assignedAt: '2026-11-10' });
    check(r.status === 200, 'hand over a mouse (name from the email)', r.body);
    r = await call(SUP, 'POST', `/cmdb/${lapA}/assign`, { employeeName: 'Someone Else' });
    check(r.status === 409 && /Priya Sharma/.test(r.body.error), 'an asset already with someone: 409 (use Transfer)', r.body);
    r = await call(SUP, 'POST', `/cmdb/${lapB}/assign`, { employeeName: 'Amit Das', assignedAt: '2099-01-01' });
    check(r.status === 400, 'handover date in the future -> 400');
    await call(SUP, 'POST', `/cmdb/${lapB}/assign`, { employeeName: 'Amit Das', employeeEmail: 'amit.das@emamigroup.com', department: 'Sales', assignedAt: '2026-11-12' });
    r = await call(SUP, 'POST', `/cmdb/${lapB}/assign`, { employeeName: 'Neha Roy', employeeEmail: 'neha.roy@emamigroup.com', department: 'Sales', transfer: true, assignedAt: '2026-11-20' });
    check(r.status === 200 && r.body.from === 'Amit Das', 'transfer from Amit to Neha', r.body);
    r = await call(A1, 'GET', `/cmdb/${lapB}`);
    check(r.body.ci.assignedName === 'Neha Roy' && r.body.ci.status === 'In use' && r.body.assignments.length === 2 && r.body.assignments[1].returnedAt === '2026-11-20' && r.body.history.some((h) => h.action === 'transferred'), 'asset detail: current user and full handover history', r.body.assignments);
    r = await call(A1, 'GET', '/assets/people?department=Finance');
    const priya = r.body.items?.find((p) => p.email === 'priya.sharma@emamigroup.com');
    check(r.status === 200 && priya?.assets === 2 && priya.overdue === 1 && priya.value === 65000 && r.body.departments.includes('Sales'), 'who has what: Priya has 2 assets (1 overdue return)', r.body);
    r = await call(A1, 'GET', '/assets/person?key=priya.sharma@emamigroup.com');
    check(r.status === 200 && r.body.current.length === 2 && r.body.clearance === 'pending' && r.body.employeeCode === 'E1001', 'person view: current assets, clearance pending', r.body);
    r = await call(A1, 'GET', '/assets/person?key=amit.das@emamigroup.com');
    check(r.status === 200 && r.body.current.length === 0 && r.body.past.length === 1 && r.body.clearance === 'clear', 'person view: Amit returned everything (clear)', r.body);
    // Self-service: my assets, "I received it", report a problem on my asset.
    const PRIYA = 'priya.sharma@emamigroup.com';
    await db.query("INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ($1, 'samadhan', 'Requester') ON CONFLICT DO NOTHING", [PRIYA]);
    r = await call(PRIYA, 'GET', '/self/assets');
    const myLaptop = r.body.items?.find((a) => a.code === 'EML-LAP-00001');
    check(r.status === 200 && r.body.items.length === 2 && myLaptop && !myLaptop.acknowledgedAt, 'self: my assets listed', r.body);
    r = await call(PRIYA, 'POST', `/self/assets/${myLaptop?.id}/acknowledge`, {});
    check(r.status === 200 && r.body.already === false, 'self: confirm I received it', r.body);
    r = await call(PRIYA, 'POST', `/self/assets/${myLaptop?.id}/acknowledge`, {});
    check(r.status === 200 && r.body.already === true, 'self: confirming twice is harmless');
    await db.query("INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ('neha.roy@emamigroup.com', 'samadhan', 'Requester') ON CONFLICT DO NOTHING");
    r = await call('neha.roy@emamigroup.com', 'POST', `/self/assets/${myLaptop?.id}/acknowledge`, {});
    check(r.status === 404, 'self: cannot confirm someone else\'s asset', r.status);
    r = await call(PRIYA, 'POST', '/self/tickets', { subject: 'Laptop keyboard not working', assetId: lapB });
    check(r.status === 400, 'self: report a problem on an asset that is not mine -> 400');
    r = await call(PRIYA, 'POST', '/self/tickets', { subject: 'Laptop keyboard not working', description: 'Some keys do not type.', assetId: lapA });
    check(r.status === 201, 'self: report a problem on my laptop', r.body);
    r = await call(A1, 'GET', `/tickets/${r.body.ticket?.id}/cis`);
    check(r.body.linked?.some((c) => c.id === lapA), 'the ticket is linked to the asset', r.body);
    // Return: damaged goes to repair by default; the history is kept.
    r = await call(SUP, 'POST', `/cmdb/${lapA}/return`, { returnedAt: '2026-11-01' });
    check(r.status === 400, 'return before the handover date -> 400');
    r = await call(SUP, 'POST', `/cmdb/${lapA}/return`, { condition: 'Damaged', notes: 'Keyboard broken' });
    check(r.status === 200 && r.body.status === 'In repair', 'return a damaged laptop -> In repair', r.body);
    r = await call(SUP, 'POST', `/cmdb/${lapA}/return`, {});
    check(r.status === 400, 'returning an asset nobody has -> 400');
    r = await call(A1, 'GET', `/cmdb/${lapA}`);
    check(!r.body.ci.assignedName && r.body.ci.condition === 'Damaged' && r.body.assignments[0].conditionIn === 'Damaged' && r.body.assignments[0].acknowledgedAt, 'returned: user cleared, return condition and receipt kept', r.body.assignments);
    r = await call(A1, 'GET', '/assets/summary');
    const lap = r.body.byClass?.find((c) => c.ciClass === 'Laptop');
    check(r.status === 200 && r.body.totals.inStock >= 2 && lap?.total >= 4 && r.body.totals.value >= 195000 && r.body.quality.overdueReturns === 1 && r.body.byDepartment.some((d) => d.department === 'Sales'), 'summary: totals, value, by class / department, quality checks', r.body.totals);
    r = await call(A1, 'GET', '/assets/handovers?from=2026-11-01&to=2026-11-30');
    check(r.status === 200 && r.body.items.length >= 4 && r.body.items.some((h) => h.employeeName === 'Amit Das' && h.returnedAt === '2026-11-20'), 'handover register for a month', r.body.items?.length);
    r = await call(A1, 'GET', '/assets/handovers?from=2024-01-01&to=2026-11-30');
    check(r.status === 400, 'handover register: range over 400 days -> 400');
    r = await call(A1, 'GET', '/cmdb?assigned=no&ciClass=Laptop');
    check(r.body.items.some((c) => c.id === lapC) && !r.body.items.some((c) => c.id === lapB) && r.body.assets === true, 'register filter: not assigned');
    r = await call(A1, 'GET', '/cmdb?flag=overdue');
    check(r.body.items.length === 1 && r.body.items[0].id === mouse, 'register flag: overdue returns', r.body.items?.map((c) => c.code));
    r = await call(SUP, 'PUT', '/assets/settings', { tagPrefix: 'em-l' });
    check(r.status === 400, 'tag prefix: letters and digits only');
    r = await call(A1, 'PUT', '/assets/settings', { tagPrefix: 'EMAMI' });
    check(r.status === 403, 'agents cannot change the tag prefix');
    await call(SUP, 'PUT', '/assets/settings', { tagPrefix: 'emami' });
    r = await call(SUP, 'POST', '/cmdb/receive', { ciClass: 'Desktop', quantity: 1 });
    check(r.body.items?.[0]?.code === 'EMAMI-DSK-00001', 'new prefix used for new tags', r.body);
    await call(SUP, 'PUT', '/assets/settings', { tagPrefix: 'EML' });
    r = await call(SUP, 'POST', '/cmdb/import', { dryRun: false, rows: [{ name: 'Epson projector', ciClass: 'Projector / Display', serialNo: 'EP-1', costAmount: '45,000', vendorName: 'Epson India' }] });
    check(r.status === 200 && r.body.added === 1, 'import: a row without a code is added with a generated tag', r.body);
    r = await call(A1, 'GET', '/cmdb?q=EP-1');
    check(r.body.items?.[0]?.code === 'EML-PRJ-00001' && r.body.items[0].costAmount === 45000, 'imported asset: tag + cost', r.body.items?.[0]);

    // ---- Emami One apps (7.13) in the New ticket / portal search ----
    meta = (await call(A1, 'GET', '/meta')).body;
    const eo = ['DMS', 'SCB2B', 'SCSUP', 'MR', 'SCB2C', 'EOMER', 'EORUR', 'EOD2R'].map((c) => meta.applications.find((a) => a.code === c));
    check(eo.every((a) => a && a.active && a.workspaceId === ws.SEC_SALES.id && a.name.startsWith('Emami One') && a.vendor === 'Emami One'), 'eight Emami One apps in Secondary Sales (5 renamed from Salescode.AI, 3 new)', eo.map((a) => [a?.code, a?.name, a?.vendor]));
    check(eo[0].name === 'Emami One - DMS' && eo[1].name === 'Emami One Market - B2B' && eo[3].name === 'Emami One - SFA' && eo[0].aliases.includes('emami one dms') && eo[0].aliases.includes('dms') && eo[7].aliases.includes('d2r'), 'names and search keywords (old keywords kept)');
    check(!meta.applications.some((a) => /salescode/i.test(`${a.name} ${a.vendor ?? ''}`)), 'no application still named Salescode.AI');
    const salesType = meta.fields.find((f) => f.key === 'type').choices;
    check(salesType.includes('Emami One DMS') && salesType.includes('Emami One Market B2B App') && !salesType.some((c) => /sales ?code/i.test(c)), 'Type values: SalesCode renamed to Emami One', salesType);
    check(!meta.categoryTree.some((c) => /sales ?code/i.test(c.value)), 'no SalesCode category left', meta.categoryTree.map((c) => c.value));
    r = await ticket(A1, { subject: 'Order not syncing in Emami One DMS', applicationId: eo[0].id, category: 'Sales App (any)', requesterName: 'Distributor', requesterEmail: 'dist@example.com' });
    check(r.status === 201 && /^DMS-\d+$/.test(r.body.ticket.ref), 'Emami One - DMS keeps the DMS- reference', { s: r.status, ref: r.body.ticket?.ref, b: r.status !== 201 ? r.body : undefined });

    // ---- ITSM overview ----
    r = await call(A1, 'GET', '/itsm/overview');
    check(r.status === 200 && r.body.tickets.incidents >= 1 && r.body.cis.total >= 3 && r.body.supplier.vendors >= 22 && typeof r.body.kb.published === 'number', 'ITSM overview: live numbers per practice', r.body);

    // ---- parent / child (2026-12-06): a mass outage - resolve the parent, the children follow with one notice ----
    meta = (await call(A1, 'GET', '/meta')).body;
    const euc = meta.byWorkspace?.INFRA_IT?.tree?.find((n) => n.value === 'End-user IT');
    const mk = (subject, extra = {}) => ticket(A1, { subject, applicationId: app('EUC').id, category: 'End-user IT', function: euc?.children?.[0], ...extra });
    r = await mk('Mobile sync failing - Kolkata');
    const par = r.body.ticket;
    r = await mk('Mobile sync failing - Pune', { parentId: par.id });
    const kid1 = r.body.ticket;
    r = await mk('Mobile sync failing - Delhi', { requesterEmail: 'delhi.user@example.com', requesterName: 'Delhi User' });
    const kid2 = r.body.ticket;
    r = await call(A1, 'POST', `/tickets/${par.id}/children`, { ids: [kid2.id, par.id, 99999999] });
    check(r.status === 200 && r.body.added.includes(kid2.id) && r.body.skipped.some((s) => s.id === 99999999), 'existing ticket added as a child (unknown ids skipped)', r.body);
    r = await call(A1, 'POST', `/tickets/${kid1.id}/children`, { ids: [kid2.id] });
    check(r.status === 400, 'a child ticket cannot become a parent');
    r = await call(A1, 'POST', `/tickets/${par.id}/children`, { ids: [kid1.id] });
    check(r.status === 200 && r.body.skipped[0]?.why === 'already a child', 'adding a child twice is harmless', r.body);
    r = await call(A1, 'GET', `/tickets/${par.id}`);
    check(r.body.childResolution === 'cascade' && r.body.children.length === 2, 'parent: 2 children, resolving it resolves them', { mode: r.body.childResolution, n: r.body.children?.length });
    r = await call(A1, 'PATCH', `/tickets/${par.id}`, { rootCauseCategory: 'Configuration', resolutionCode: 'Fixed – configuration', rcaSolution: 'Sync server certificate renewed.' });
    check(r.status === 200, 'parent: resolution filled', r.body);
    r = await call(A1, 'POST', `/tickets/${par.id}/messages`, { kind: 'REPLY', text: 'Mobile sync is working again. Please check and confirm.', toChildren: true, statusAfter: 4 });
    check(r.status === 201 && r.body.children === 2, 'one notice on the parent goes to both children', r.body);
    for (const k of [kid1, kid2]) {
        r = await call(A1, 'GET', `/tickets/${k.id}`);
        check(r.body.ticket.isResolved && r.body.ticket.rcaSolution === 'Sync server certificate renewed.' && r.body.conversations.some((c) => /working again/.test(c.bodyText ?? '')) && r.body.activities.some((a) => a.action === 'resolved_with_parent'),
            `child #${k.id} resolved with the parent (resolution + notice)`, { resolved: r.body.ticket.isResolved, rca: r.body.ticket.rcaSolution });
    }

    // ---- 2026-12-06: per-menu permission keys, public portal access, AI second opinion (off without a key), idempotency ----
    r = await call(A1, 'GET', '/me');
    const keysA1 = r.body.permissions ?? [];
    check(keysA1.includes('screen.itsm') && keysA1.includes('screen.cmdb') && !keysA1.includes('screen.portal') && !keysA1.includes('screen.registers'), 'Agent: own menu keys (Service overview, Assets) but not Public portal / Registers', keysA1.filter((k) => k.startsWith('screen.')));
    r = await call(SUP, 'GET', '/me');
    check((r.body.permissions ?? []).includes('screen.portal') && (r.body.permissions ?? []).includes('portal.manage'), 'Supervisor: Public portal menu and manage key');
    r = await call(A1, 'GET', '/portal-admin');
    check(r.status === 403, 'Agent cannot open the Public portal screen', r.status);
    r = await call(SUP, 'GET', '/portal-admin');
    check(r.status === 200 && r.body.access === 'open' && r.body.accessAvailable === true && Array.isArray(r.body.list), 'Supervisor: portal screen (open to anyone by default)', r.body);
    r = await call(SUP, 'POST', '/portal-admin/access', { kind: 'domain', value: '@Partner.co.in', company: 'Partner Pvt Ltd' });
    check(r.status === 201, 'partner domain added (lower-cased, @ removed)', r.body);
    const partnerId = r.body.id;
    r = await call(SUP, 'POST', '/portal-admin/access', { kind: 'domain', value: 'partner.co.in' });
    check(r.status === 409, 'same domain twice refused', r.status);
    r = await call(SUP, 'POST', '/portal-admin/access', { kind: 'domain', value: 'gmail.com' });
    check(r.status === 400, 'a public mail domain cannot be approved as a whole', r.body);
    r = await call(SUP, 'POST', '/portal-admin/access', { kind: 'domain', value: 'emamigroup.com' });
    check(r.status === 400, 'Emami domains are refused (employees use self-service)', r.body);
    r = await call(A1, 'POST', '/portal-admin/access', { kind: 'email', value: 'x@y.co.in' });
    check(r.status === 403, 'Agent cannot change the approved list', r.status);
    r = await call(SUP, 'PUT', '/portal-admin/settings', { access: 'approved' });
    check(r.status === 200, 'portal switched to registered partners only', r.body);
    r = await call(null, 'GET', '/portal/config');
    check(r.body.access === 'approved', 'portal page is told it is partners only', r.body.access);
    const portalTicket = (email) => call(null, 'POST', '/portal/tickets', { name: 'Partner User', email, subject: 'Invoice portal not opening', description: 'The invoice upload page shows an error since morning.' });
    r = await portalTicket('stranger@unknown.co.in');
    check(r.status === 403, 'portal: an address not on the list is refused', r.body);
    r = await portalTicket('buyer@partner.co.in');
    check(r.status === 201 && r.body.ticket.id > 0, 'portal: an approved partner raises a ticket', r.body);
    r = await call(SUP, 'PATCH', `/portal-admin/access/${partnerId}`, { active: false });
    check(r.status === 200, 'partner paused', r.body);
    r = await portalTicket('buyer@partner.co.in');
    check(r.status === 403, 'portal: a paused partner is refused', r.status);

    // ---- 2026-12-07: distributor MRs (own Gmail / Outlook) registered in bulk from Excel; hub Requester grant counts ----
    await db.query(`INSERT INTO samadhan.distributors (code, name, region, state, depot) VALUES ('DBT9001', 'Test Distributor MR', 'East TEST', 'West Bengal', 'Kolkata')
                    ON CONFLICT (code) DO NOTHING`);
    const mrRows = [
        { Email: 'Mr.Ravi.Test@Gmail.com', Name: 'Ravi Test', Mobile: '98300 12345', 'Distributor code': 'dbt9001', Type: 'Distributor MR' },
        { Email: 'mr.sita.test@outlook.com', Name: 'Sita Test', Mobile: '9830012346', 'Distributor code': 'DBT9999' },
        { Email: 'mr.ravi.test@gmail.com', Name: 'Ravi again' },
        { Email: 'bad.mobile@gmail.com', Name: 'Bad Mobile', Mobile: '12345' },
    ];
    r = await call(A1, 'POST', '/portal-admin/import', { rows: mrRows, dryRun: true });
    check(r.status === 403, 'Agent cannot import partners', r.status);
    r = await call(SUP, 'POST', '/portal-admin/import', { rows: mrRows, dryRun: true });
    check(r.status === 200 && r.body.dryRun === true && r.body.added === 2 && r.body.errorCount === 2 && r.body.unknownDistributorCodes.includes('DBT9999'),
        'MR import preview: 2 to add, duplicate + bad mobile flagged, unknown distributor code warned', r.body);
    r = await call(SUP, 'GET', '/portal-admin?q=ravi.test');
    check(r.body.matches === 0, 'preview wrote nothing', r.body.matches);
    r = await call(SUP, 'POST', '/portal-admin/import', { rows: mrRows.slice(0, 2), dryRun: false });
    check(r.status === 200 && r.body.added === 2 && r.body.errorCount === 0, 'MR import: 2 distributor MRs registered in one go', r.body);
    r = await call(SUP, 'POST', '/portal-admin/import', { rows: [{ Email: 'mr.sita.test@outlook.com', Name: 'Sita T', Active: 'No' }], dryRun: false });
    check(r.status === 200 && r.body.updated === 1 && r.body.added === 0, 're-import updates an existing MR (leaver set Active = No)', r.body);
    r = await call(SUP, 'GET', '/portal-admin?q=DBT9001&type=Distributor%20MR');
    const ravi = r.body.list?.[0];
    check(r.body.matches === 1 && ravi?.value === 'mr.ravi.test@gmail.com' && ravi.mobile === '9830012345' && ravi.distributorCode === 'DBT9001' && r.body.partners.byType['Distributor MR'] >= 2,
        'search by distributor code finds the MR (email lower-cased, mobile cleaned, code upper-cased)', r.body);
    r = await call(SUP, 'GET', '/portal-admin?q=100%25');
    check(r.status === 200 && r.body.matches === 0, 'a % typed in search is literal, not a wildcard', r.body.matches);
    // Each MR / hub check comes from its own client address (separate phones), under the 5-per-10-minutes portal limit.
    const fromIp = (ip, email) => call(null, 'POST', '/portal/tickets', { name: 'Partner User', email, subject: 'Order not syncing', description: 'Secondary orders stuck in the outbox since morning.' }, { 'X-Forwarded-For': ip });
    r = await call(null, 'POST', '/portal/tickets', { name: 'Ravi', email: 'MR.RAVI.TEST@gmail.com', subject: 'Order not syncing', description: 'Secondary orders stuck in the outbox since morning.', distributorCode: 'OTHER1' }, { 'X-Forwarded-For': '10.91.0.1' });
    check(r.status === 201, 'portal: a registered MR raises a ticket', r.body);
    const mrTicket = (await db.query('SELECT "distributorCode", region FROM samadhan.tickets WHERE id = $1', [r.body.ticket?.id ?? 0])).rows[0];
    check(mrTicket?.distributorCode === 'DBT9001' && mrTicket.region === 'East TEST', 'MR ticket carries the registered distributor (region from the master)', mrTicket);
    r = await fromIp('10.91.0.2', 'mr.sita.test@outlook.com');
    check(r.status === 403, 'portal: an MR set Active = No is refused', r.status);
    // The hub's Request access flow: a Super Admin approves "Samadhan / Requester" -> the portal accepts that person too.
    await db.query('CREATE TABLE IF NOT EXISTS emami_apps.authorized_users (email text PRIMARY KEY, first_name text, last_name text)');
    await db.query('ALTER TABLE emami_apps.authorized_users ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true');
    r = await fromIp('10.91.0.3', 'hub.requester.test@gmail.com');
    check(r.status === 403, 'portal: not registered anywhere is refused', r.status);
    await db.query("INSERT INTO emami_apps.authorized_users (email, first_name, last_name, is_active) VALUES ('hub.requester.test@gmail.com', 'Hub', 'Requester', true) ON CONFLICT (email) DO UPDATE SET is_active = true");
    await db.query("INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ('hub.requester.test@gmail.com', 'samadhan', 'Requester') ON CONFLICT DO NOTHING");
    r = await fromIp('10.91.0.4', 'hub.requester.test@gmail.com');
    check(r.status === 201, 'portal: approved through hub Request access (Samadhan / Requester) is accepted', r.body);
    await db.query("UPDATE emami_apps.authorized_users SET is_active = false WHERE email = 'hub.requester.test@gmail.com'");
    r = await fromIp('10.91.0.5', 'hub.requester.test@gmail.com');
    check(r.status === 403, 'portal: deactivated in Manage Access is refused again', r.status);
    await db.query("DELETE FROM emami_apps.authorized_user_apps WHERE email = 'hub.requester.test@gmail.com'");
    await db.query("DELETE FROM emami_apps.authorized_users WHERE email = 'hub.requester.test@gmail.com'");
    await db.query("DELETE FROM samadhan.portal_access WHERE value IN ('mr.ravi.test@gmail.com', 'mr.sita.test@outlook.com')");

    r = await call(SUP, 'PUT', '/portal-admin/settings', { access: 'open' });
    r = await call(SUP, 'DELETE', `/portal-admin/access/${partnerId}`);
    check(r.status === 200, 'partner removed; portal open again', r.body);

    r = await call(ADMIN, 'GET', '/admin/ai-usage');
    check(r.status === 200 && r.body.usage.configured === false && r.body.usage.on === false && r.body.usage.model === 'claude-haiku-5-5', 'AI second opinion: off without an API key, nothing spent', r.body.usage);
    r = await call(SUP, 'GET', '/admin/ai-usage');
    check(r.status === 403, 'AI usage is Admin only', r.status);
    r = await call(ADMIN, 'PUT', '/admin/settings', { 'classification.aiDailyCap': 9999 });
    check(r.status === 400, 'AI daily limit is capped at 5,000', r.body);

    const fixed = { Authorization: `Bearer ${jwt.sign({ email: A1 }, SECRET, { expiresIn: '1h' })}` };
    const idem = { ...fixed, 'Idempotency-Key': 'test-key-0123456789abcdef' };
    const body1 = { subject: 'Printer jammed on floor 3', applicationId: app('EUC').id, category: 'End-user IT', function: euc?.children?.[0] };
    const idA = await call(null, 'POST', '/tickets', { requesterName: 'Office User', requesterEmail: 'office.user@example.com', ...body1 }, idem);
    const idB = await call(null, 'POST', '/tickets', { requesterName: 'Office User', requesterEmail: 'office.user@example.com', ...body1 }, idem);
    check(idA.status === 201 && idB.status === 201 && idA.body.ticket.id === idB.body.ticket.id, 'idempotency: the same submit twice creates ONE ticket', { a: idA.body.ticket?.id, b: idB.body.ticket?.id });
    const idC = await call(null, 'POST', '/tickets', { requesterName: 'Office User', requesterEmail: 'office.user@example.com', ...body1 }, { ...fixed, 'Idempotency-Key': 'test-key-fedcba9876543210' });
    check(idC.status === 201 && idC.body.ticket.id !== idA.body.ticket.id, 'idempotency: a new key is a new ticket', idC.body.ticket?.id);
    const other = await call(null, 'POST', '/tickets', { requesterName: 'Office User', requesterEmail: 'office.user@example.com', ...body1 }, { Authorization: `Bearer ${jwt.sign({ email: SUP }, SECRET, { expiresIn: '1h' })}`, 'Idempotency-Key': 'test-key-0123456789abcdef' });
    check(other.status === 201 && other.body.ticket.id !== idA.body.ticket.id, 'idempotency: the same key from another person never replays their answer', other.body.ticket?.id);
    r = await call(null, 'POST', '/tickets', body1, { ...fixed, 'Idempotency-Key': 'bad key!' });
    check(r.status === 400, 'idempotency: a malformed key is refused', r.status);

    // ---- 7.20 housekeeping (2026-12-09): unused table gone, index, cache dropped on a change from "another copy", retention ----
    const one = async (sql, p = []) => (await db.query(sql, p)).rows[0];
    check((await one(`SELECT to_regclass('samadhan.mr_mappings') IS NULL AS ok`)).ok, '7.20: unused mr_mappings dropped');
    check((await one(`SELECT to_regclass('samadhan.attachments') IS NULL AND to_regclass('samadhan.ticket_attachments') IS NOT NULL AS ok`)).ok, '7.20: unused v1 attachments dropped (ticket_attachments stays)');
    check((await one(`SELECT count(*)::int AS n FROM pg_trigger WHERE tgname LIKE '%_cache_notify'`)).n === 4, '7.20: change notifications on the 4 cached tables');
    const opts = (await one(`SELECT reloptions FROM pg_class WHERE oid = 'samadhan.tickets'::regclass`)).reloptions ?? [];
    check(opts.some((o) => /autovacuum_vacuum_scale_factor=0.05/.test(o)), '7.20: tickets vacuumed sooner', opts);
    // The AI daily limit is read through the cache: a direct database change (as from another backend copy) shows at once.
    r = await call(ADMIN, 'GET', '/admin/ai-usage');
    const capBefore = r.body.usage?.cap;
    await db.query(`INSERT INTO samadhan.settings (key, value) VALUES ('classification.aiDailyCap', '123') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`);
    await new Promise((ok) => setTimeout(ok, 400));
    r = await call(ADMIN, 'GET', '/admin/ai-usage');
    check(r.body.usage?.cap === 123 && capBefore !== 123, 'cache: a settings change from outside is seen at once (not after the 30 s expiry)', { before: capBefore, after: r.body.usage?.cap });
    await db.query(`DELETE FROM samadhan.settings WHERE key = 'classification.aiDailyCap'`);
    // Retention: old short-lived rows go, recent ones stay; tickets are never touched.
    await db.query(`INSERT INTO samadhan.ai_insights (key, payload, "createdAt") VALUES ('test-old', '{}', now() - interval '40 days'), ('test-new', '{}', now()) ON CONFLICT (key) DO UPDATE SET "createdAt" = EXCLUDED."createdAt"`);
    await db.query(`INSERT INTO samadhan.parked_mail ("messageId", "fromEmail", subject, reason, "receivedAt") VALUES ('<old-test@x>', 'a@example.com', 'old', 'noise', now() - interval '100 days'), ('<new-test@x>', 'a@example.com', 'new', 'noise', now()) ON CONFLICT DO NOTHING`);
    const ticketsBefore = (await one('SELECT count(*)::int AS n FROM samadhan.tickets')).n;
    await db.query(`DELETE FROM samadhan.settings WHERE key = 'retention.lastRunAt'`);
    await new Promise((ok) => setTimeout(ok, 300));
    r = await call(ADMIN2, 'POST', '/jobs/run');
    check(r.status === 200 && r.body.result?.retention && typeof r.body.result.retention.aiInsights === 'number', 'retention runs with the scheduled checks', r.body.result?.retention);
    const keys = (await db.query(`SELECT key FROM samadhan.ai_insights WHERE key LIKE 'test-%'`)).rows.map((x) => x.key);
    const mails = (await db.query(`SELECT subject FROM samadhan.parked_mail WHERE "messageId" LIKE '<%-test@x>'`)).rows.map((x) => x.subject);
    check(keys.join() === 'test-new' && mails.join() === 'new', 'retention: old AI insights / parked mail removed, recent kept', { keys, mails });
    check((await one('SELECT count(*)::int AS n FROM samadhan.tickets')).n === ticketsBefore, 'retention never touches tickets');
    r = await call(ADMIN2, 'POST', '/jobs/run');
    check(r.body.result?.retention?.skipped === 'ran today', 'retention runs once a day', r.body.result?.retention);

    await call(ADMIN, 'PUT', '/admin/workspaces/flag', { enabled: false });
    await db.end();
    console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
    process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('crashed:', e); process.exit(2); });
