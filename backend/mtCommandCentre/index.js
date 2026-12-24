/*
   MT Command Centre (embedded-apps/mt-command-centre): Modern Trade B2B order-to-cash on SAP.
   Mounted at /api/me/mt-command-centre (rides the existing nginx /api/me rule).

   Access: hub grant (emami_apps.authorized_user_apps, app_id mt-command-centre). Hub role Admin = every app role.
   Otherwise app roles from mt_command_centre.member: viewer (default) | operator (orders, dispatch, short-stock plans)
   | approver (approves plans) | finance (invoices, payments, claims) | admin (people, settings, audit).
   Data scope per member: sales orgs + plants (empty = all); applied to every list and every write.

     GET  /me  /home                                    who am I, KPIs, AI insights with actions, my to-dos
     GET  /vh  /vh/:field?q&salesOrg&soldTo&plant       SAP value helps (codes + SAP texts)
     GET  /orders?filter&q   /orders/:no/flow            orders, document flow (order > delivery > invoice > accounting)
     POST /orders/check  /orders/create                  new sales orders (check run / create), Idempotency-Key
     GET  /worklist?plant&material&soldTo                open schedule lines
     Short stock (BOP): GET /bop/meta, GET|POST|PUT|DELETE /bop/segments[/id], GET|POST|PUT|DELETE /bop/variants[/id],
          POST /bop/segments/preview, POST /bop/runs (simulate), GET /bop/runs[/id], POST /bop/runs/:id/(submit|decide|execute|cancel)
     Dispatch: GET /dispatch/ready  /dispatch/deliveries, POST /docs/batches (bulk SAP documents), GET /docs/batches[/id],
          POST /asn, GET /asn, PUT /asn/:id
     Money: GET /money/invoices /money/receivables, POST /money/receipts, GET /money/cases, POST /money/cases/:id/action,
          GET|POST /money/claims, POST /money/claims/:id/action
     Retailer POs (ZB2B staging -> orders): GET /b2b/pos, POST /b2b/run, POST /b2b/lines/action, GET /b2b/pos/:po/lines/:item/substitutes,
          GET|PUT /b2b/rules
     Admin: GET /admin/members, PUT /admin/members, GET /admin/audit[?verify=1], GET /admin/health
*/
const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../sessionAuth');
const sap = require('./sap');
const G = require('./guard');
const VH = require('./valuehelp');
const BOP = require('./bop');
const DOCS = require('./docs');
const CASH = require('./cash');
const INS = require('./insights');
const PO = require('./po');
const SR = require('./stockrules');
const SC = require('./scorecard');
const SP = require('./supplyprotect');
const LEDGER = require('./ledger');
const CREDIT = require('./credit');
const BASIS = require('./basis');
const REP = require('./reports');
const B2B = require('./b2b');
const { getStore, sha } = require('./store');
const { ensureSeed } = require('./seed');

const APP_ID = 'mt-command-centre';
const ROLES = ['viewer', 'operator', 'approver', 'finance', 'admin'];
const router = express.Router();
const store = () => getStore();
const pool = () => require('../db').pool;

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }
class Forbidden extends Error { constructor(m) { super(m); this.status = 403; } }
class NotFound extends Error { constructor(m) { super(m || 'Not found.'); this.status = 404; } }

// ---------------------------------------------------------------- access

function verifiedEmail(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !JWT_SECRET) return '';
    try {
        const p = jwt.verify(m[1].trim(), JWT_SECRET, { algorithms: ['HS256'] });
        return p && !p.purpose ? String(p.email || '').trim().toLowerCase() : '';
    } catch { return ''; }
}

/** Tests replace this (no hub database there). */
let grantOf = async (email) => {
    const [grant, user] = await Promise.all([
        pool().query('SELECT role FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
        pool().query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
    ]);
    if (!grant.rows.length || user.rows[0]?.is_active === false) return null;
    return grant.rows[0].role === 'Admin' ? 'Admin' : 'User';
};

// Emami Group employees only: the signed-in email must be on an allowed company domain (MTCC_ALLOWED_DOMAINS,
// comma separated, default emamigroup.com). Checked before any database or SAP call.
let allowedDomains = String(process.env.MTCC_ALLOWED_DOMAINS || 'emamigroup.com').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean);
const companyEmail = (email) => { const at = email.lastIndexOf('@'); return at > 0 && allowedDomains.includes(email.slice(at + 1)); };

async function requireUser(req, res, next) {
    const email = verifiedEmail(req);
    if (!email) return res.status(401).json({ success: false, error: 'Your Emami Apps session has expired. Please sign in again.' });
    if (!companyEmail(email)) return res.status(403).json({ success: false, error: 'MT Command Centre is for Emami Group employees. Please sign in with your emamigroup.com account.' });
    try {
        const hubRole = await grantOf(email);
        if (!hubRole) return res.status(403).json({ success: false, error: 'You do not have access to MT Command Centre yet. Ask an Emami Apps admin to add you.' });
        const member = await store().members.get(email);
        req.email = email;
        req.roles = new Set(hubRole === 'Admin' ? ROLES : (member?.roles?.length ? member.roles : ['viewer']));
        req.roles.add('viewer');
        req.scope = hubRole === 'Admin' && !member ? {} : { salesOrgs: member?.scope?.salesOrgs || [], plants: member?.scope?.plants || [] };
        await ensureSeed(store());
        next();
    } catch (e) {
        console.error('[mt-command-centre] access check', e.message);
        res.status(503).json({ success: false, error: 'Could not check your access just now. Please try again in a minute.' });
    }
}
const need = (req, role, what) => { if (!req.roles.has(role) && !req.roles.has('admin')) throw new Forbidden(`You need the ${role} role to ${what}. Ask your MT Command Centre admin.`); };
const inScope = (req, l) => (!req.scope.salesOrgs?.length || !l.salesOrg || req.scope.salesOrgs.includes(l.salesOrg)) && (!req.scope.plants?.length || !l.plant || req.scope.plants.includes(l.plant));

// ---------------------------------------------------------------- helpers

const str = (v, n) => String(v ?? '').trim().slice(0, n);
const CODE = /^[A-Za-z0-9_-]{1,18}$/;
const ID = /^[A-Z]{2,4}-\d{4,9}$/;
const reasonOf = (v, min = 8) => { const r = str(v, 500); if (r.length < min) throw new BadInput(`Please write a reason (at least ${min} characters).`); return r; };
const idOf = (v) => { const s = str(v, 20); if (!ID.test(s)) throw new NotFound(); return s; };

/**
 * SAP reads shared across users (the scope filter is applied per user afterwards), stale-while-revalidate:
 * fresh for `ttl`; after that, for up to STALE_MS more, the last answer is served at once and ONE background
 * read renews it - nobody waits for SAP on a warm screen. `refresh` (the user's Refresh) always waits for SAP.
 * Our own writes call forget(), so whoever just changed something reads fresh data.
 */
const STALE_MS = 5 * 60_000;
const cache = new Map(); // key -> { at, p, done, renewing }
function cached(key, ttl, refresh, load) {
    const hit = cache.get(key);
    const age = hit ? Date.now() - hit.at : Infinity;
    if (!refresh && hit && age < ttl) return hit.p;
    if (!refresh && hit?.done && age < ttl + STALE_MS) {
        if (!hit.renewing) {
            hit.renewing = true;
            G.sapSlot(load).then((v) => { if (cache.get(key) === hit) cache.set(key, { at: Date.now(), p: Promise.resolve(v), done: true }); },
                () => { hit.renewing = false; }); // keep serving the last answer; the next request tries again
        }
        return hit.p;
    }
    const entry = { at: Date.now(), p: null, done: false };
    entry.p = G.sapSlot(load).then((v) => { entry.done = true; return v; }, (e) => { if (cache.get(key) === entry) cache.delete(key); throw e; });
    cache.set(key, entry);
    return entry.p;
}
const forget = () => cache.clear();

// ---------------------------------------------------------------- "check only" (admin switch; default MTCC_CHECK_ONLY=on|off)
// While on, every SAP posting is refused in sap.write; "Check in SAP" and simulations still run. Read at most every 15 s
// (several app instances pick up a change within that time).
let checkOnlyCache = { at: 0, v: false };
async function checkOnly() {
    if (Date.now() - checkOnlyCache.at < 15_000) return checkOnlyCache.v;
    const saved = await store().settings.get('sapMode').catch(() => null);
    const v = saved && typeof saved.checkOnly === 'boolean' ? saved.checkOnly : String(process.env.MTCC_CHECK_ONLY || '').trim().toLowerCase() === 'on';
    checkOnlyCache = { at: Date.now(), v };
    return v;
}
sap.setCheckOnly(checkOnly);
const refreshOf = (req) => String(req.query.refresh || '') === '1';

const worklist = (req) => cached('worklist', 60_000, refreshOf(req), () => sap.worklist()).then((rows) => rows.filter((l) => inScope(req, l)));
const listOf = (req, kind) => cached(kind, 60_000, refreshOf(req), () => sap.list(kind));
const deliveries = (req) => listOf(req, 'deliveries').then((rows) => rows.filter((d) => inScope(req, d)));
const ordersInScope = (req) => listOf(req, 'orders').then((rows) => rows.filter((o) => (!req.scope.salesOrgs?.length || req.scope.salesOrgs.includes(o.salesOrg))
    && (!req.scope.plants?.length || (o.plants || []).some((p) => req.scope.plants.includes(p)))));
const retailerTerms = async () => (await store().settings.get('retailerTerms')) || {};
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
/** Expected arrival at the retailer DC: shelf life is judged on that day, not today (retailers check at GRN). */
const arrivalOf = (terms, customer) => isoDay(Date.now() + SC.termsFor(terms, customer).transitDays * 86400000);
async function scorecardOf(req, days = 30) {
    const [orders, dl, asns, claims, terms] = await Promise.all([ordersInScope(req), deliveries(req), store().entities.list('asn', { limit: 5000 }),
        store().entities.list('claim', { limit: 5000 }), retailerTerms()]);
    return SC.build({ orders, deliveries: dl, asns, claims, terms, days });
}

const handle = (fn) => async (req, res) => {
    try {
        const body = await fn(req, res);
        if (body === undefined || res.headersSent) return;
        await G.sendJson(req, res, body.__status || 200, { success: true, ...body, __status: undefined });
    } catch (e) {
        const status = Number.isInteger(e?.status) && e.status >= 400 && e.status < 600 ? e.status : 500;
        if (status >= 500) console.error(`[mt-command-centre] ${req.method} ${req.path}:`, e?.message || e);
        const error = status >= 500 && !(e instanceof sap.SapError) && !(e instanceof G.Busy) ? 'Something went wrong on our side. Please try again.' : String(e.message || 'Error').slice(0, 400);
        await G.sendJson(req, res, status, { success: false, error, ...(e.details ? { details: e.details } : {}) }).catch(() => {});
    }
};

/** Idempotency-Key: a repeated POST (double tap, retry after a timeout) returns the first answer. */
async function idempotent(req, fn) {
    const key = str(req.get('idempotency-key'), 128);
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(key)) throw new BadInput('Missing Idempotency-Key header (8-128 letters, digits, - or _).');
    const hash = sha(JSON.stringify({ p: req.path, b: req.body }));
    const k = `${req.email}|${key}`;
    const c = await store().idem.claim(k, req.email, hash);
    if (c.state === 'done') return { ...c.response, replayed: true };
    if (c.state === 'running') throw Object.assign(new Error('This request is still being processed - please wait a moment.'), { status: 409 });
    if (c.state === 'mismatch') throw Object.assign(new Error('This Idempotency-Key was already used for a different request.'), { status: 409 });
    try {
        const out = await fn();
        await store().idem.finish(k, out);
        return out;
    } catch (e) { await store().idem.release(k).catch(() => {}); throw e; }
}

const audit = (req, action, object, detail) => store().audit.add(req.email, action, object, detail).catch((e) => console.error('[mt-command-centre] audit', e.message));

// ---------------------------------------------------------------- pipeline

router.use(G.securityHeaders);
router.use(G.methodAllowList);
router.use(G.ipLimit);
router.use(express.json({ limit: '2mb' }));
router.use(requireUser);
router.use(G.inFlight);
router.use(...G.userLimits);

// ---------------------------------------------------------------- me + home

router.get('/me', handle(async (req) => ({ email: req.email, roles: [...req.roles], scope: req.scope, system: sap.systemLabel(), demo: sap.isMock(), checkOnly: await checkOnly(), writes: sap.isMock() ? 'demo' : sap.config().writes })));

/** Batches that the strictest Modern Trade rule would refuse (stock that must go elsewhere before it expires). 10 min cache. */
async function nearExpiryStock(req, wl) {
    const groups = [...new Map(wl.map((l) => [`${l.plant}|${l.material}`, l])).values()].slice(0, 30);
    const rows = await Promise.all(groups.map((l) => cached(`batch|${l.plant}|${l.material}`, 600_000, false, () => sap.batchStock(l.plant, l.material)).then((bs) => (bs || []).map((b) => ({ ...SR.batchFacts(b, Math.floor(Date.now() / 86400000)), materialText: l.materialText, unitPrice: l.unitPrice })))));
    return rows.flat().filter((b) => b.batchStatus === 'UNRESTRICTED' && b.qty > 0 && b.remainingShelfLifePct < 60);
}

router.get('/home', handle(async (req) => {
    const [wl, dl, oi, cases, runs, batches] = await Promise.all([worklist(req), deliveries(req), listOf(req, 'openItems'),
        store().entities.list('case', { limit: 2000 }), store().entities.list('run', { status: ['PENDING_APPROVAL', 'APPROVED', 'EXECUTING'], limit: 200 }),
        store().entities.list('batch', { status: ['RUNNING'], limit: 50 })]);
    const todo = [];
    const mineToApprove = runs.filter((r) => r.status === 'PENDING_APPROVAL' && r.createdBy !== req.email);
    if (mineToApprove.length && (req.roles.has('approver') || req.roles.has('admin'))) todo.push({ id: 'approve-runs', title: `${mineToApprove.length} short-stock plan${mineToApprove.length > 1 ? 's' : ''} waiting for your approval`, action: { label: 'Review', to: 'bop', query: { tab: 'plans' } } });
    const approved = runs.filter((r) => r.status === 'APPROVED');
    if (approved.length && req.roles.has('operator')) todo.push({ id: 'apply-runs', title: `${approved.length} approved plan${approved.length > 1 ? 's' : ''} ready to send to SAP`, action: { label: 'Send to SAP', to: 'bop', query: { tab: 'plans' } } });
    const pos = (await store().entities.list('po', { status: ['READY', 'ERROR'], limit: 2000 })).filter((p) => p.createdBy === req.email || req.roles.has('admin'));
    const readyPos = pos.filter((p) => p.status === 'READY');
    if (readyPos.length && req.roles.has('operator')) todo.push({ id: 'po-ready', title: `${readyPos.length} uploaded customer PO${readyPos.length > 1 ? 's are' : ' is'} ready to become sales orders`, action: { label: 'Create orders', to: 'customer-pos', query: {} } });
    const badPos = pos.filter((p) => p.status === 'ERROR');
    if (badPos.length && req.roles.has('operator')) todo.push({ id: 'po-fix', title: `${badPos.length} uploaded PO${badPos.length > 1 ? 's need' : ' needs'} a fix (product, location or duplicate)`, action: { label: 'Fix', to: 'customer-pos', query: { filter: 'error' } } });
    const myCases = cases.filter((c) => c.status === 'PROPOSED' && c.proposedBy !== req.email);
    if (myCases.length && req.roles.has('finance')) todo.push({ id: 'approve-cash', title: `${myCases.length} payment match${myCases.length > 1 ? 'es' : ''} to approve`, action: { label: 'Approve', to: 'cash-application', query: { filter: 'proposed' } } });
    const nearExpiry = await nearExpiryStock(req, wl).catch(() => []);
    const score = await scorecardOf(req, 30).catch(() => null);
    return { system: sap.systemLabel(), demo: sap.isMock(), kpis: INS.kpis({ worklist: wl, deliveries: dl, openItems: oi }),
        insights: INS.build({ worklist: wl, deliveries: dl, openItems: oi, cases, nearExpiry, scorecard: score?.rows || [] }), todo, running: batches.map((b) => ({ id: b.id, label: b.label, progress: b.progress })) };
}));

// ---------------------------------------------------------------- value helps

router.get('/vh', handle(async () => ({ fields: VH.catalog() })));
router.get('/vh/:field', handle(async (req) => {
    const ctx = {};
    for (const k of ['salesOrg', 'distChannel', 'soldTo', 'plant']) { const v = str(req.query[k], 18); if (v && CODE.test(v)) ctx[k] = v; }
    return VH.values(String(req.params.field), { q: str(req.query.q, 40), ctx, scope: req.scope, top: req.query.top });
}));

// ---------------------------------------------------------------- orders

router.get('/orders', handle(async (req) => {
    const [orders, wl] = await Promise.all([listOf(req, 'orders'), worklist(req)]);
    const today = new Date().toISOString().slice(0, 10);
    const in2 = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const filter = str(req.query.filter, 20);
    const q = str(req.query.q, 40).toUpperCase();
    const expiring = new Set(wl.filter((l) => l.poValidTo && l.poValidTo >= today && l.poValidTo <= in2).map((l) => l.salesOrder));
    let rows = orders.filter((o) => (!o.category || o.category === 'ORDER') && (!req.scope.salesOrgs?.length || req.scope.salesOrgs.includes(o.salesOrg)) && (!req.scope.plants?.length || (o.plants || []).some((p) => req.scope.plants.includes(p))));
    if (filter === 'po-expiring') rows = rows.filter((o) => expiring.has(o.salesOrder));
    else if (filter === 'blocked') rows = rows.filter((o) => o.creditBlocked || o.deliveryBlock);
    else if (filter === 'short') rows = rows.filter((o) => ['UNCONFIRMED', 'PART_CONFIRMED'].includes(o.status));
    else if (filter === 'open') rows = rows.filter((o) => o.status !== 'DELIVERED');
    if (q) rows = rows.filter((o) => `${o.salesOrder} ${o.customerPo} ${o.soldTo} ${o.soldToName}`.toUpperCase().includes(q));
    rows.sort((a, b) => String(b.createdOn).localeCompare(String(a.createdOn)) || String(b.salesOrder).localeCompare(String(a.salesOrder)));
    return { orders: rows.slice(0, 1000), total: rows.length, expiring: [...expiring] };
}));

router.get('/orders/:no/flow', handle(async (req) => {
    const no = str(req.params.no, 10);
    if (!/^\d{1,10}$/.test(no)) throw new NotFound();
    const flow = await G.sapSlot(() => sap.docFlow(no));
    if (!flow) throw new NotFound('Document not found.');
    if (flow.order && !inScope(req, { salesOrg: flow.order.salesOrg, plant: flow.order.plants?.[0] })) throw new NotFound('Document not found.');
    return { flow };
}));

async function soBatch(req, testRun) {
    need(req, 'operator', 'create orders');
    const docs = DOCS.validate('CREATE_SO', req.body?.docs, req.scope);
    return { docs, testRun };
}
router.post('/orders/check', handle(async (req) => {
    const { docs } = await soBatch(req, true);
    const results = await DOCS.runChunks('CREATE_SO', docs, { user: req.email, testRun: true, requestId: `CHK-${crypto.randomUUID().slice(0, 8)}` });
    return { results, summary: DOCS.summary(results) };
}));

// ---------------------------------------------------------------- worklist

router.get('/worklist', handle(async (req) => {
    let rows = await worklist(req);
    for (const k of ['plant', 'material', 'soldTo']) { const v = str(req.query[k], 18); if (v) rows = rows.filter((l) => l[k] === v); }
    return { lines: rows.slice(0, 5000), total: rows.length, system: sap.systemLabel() };
}));

// ---------------------------------------------------------------- short stock (BOP)

router.get('/bop/meta', handle(async () => ({ fields: BOP.FIELDS, ops: BOP.OPS, sortable: BOP.SORTABLE, strategies: BOP.STRATEGIES })));

async function nextId(prefix, counter) { return `${prefix}-${await store().nextNo(counter, 1001)}`; }

router.get('/bop/segments', handle(async () => {
    const segments = (await store().entities.list('segment', { limit: 1000 })).filter((s) => s.status !== 'ARCHIVED');
    return { segments, texts: await conditionTexts(segments.flatMap((s) => (s.groups || []).flat()), BOP.FIELDS) };
}));
router.post('/bop/segments', handle(async (req) => {
    need(req, 'operator', 'create segments');
    const seg = BOP.validateSegment(req.body);
    const id = await nextId('SEG', 'segment');
    const out = await store().entities.create('segment', id, { ...seg, status: 'ACTIVE' }, req.email);
    await audit(req, 'SEGMENT_CREATED', id, { name: seg.name });
    return { segment: out, __status: 201 };
}));
router.put('/bop/segments/:id', handle(async (req) => {
    need(req, 'operator', 'change segments');
    const id = idOf(req.params.id);
    const seg = BOP.validateSegment(req.body);
    const out = await store().entities.update('segment', id, (cur) => ({ ...cur, ...seg }), req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, 'SEGMENT_CHANGED', id, { name: seg.name });
    return { segment: out };
}));
router.delete('/bop/segments/:id', handle(async (req) => {
    need(req, 'operator', 'delete segments');
    const id = idOf(req.params.id);
    const used = (await store().entities.list('variant', { limit: 1000 })).filter((v) => v.status !== 'ARCHIVED' && v.steps?.some((s) => s.segmentId === id));
    if (used.length) throw Object.assign(new Error(`Used in variant ${used.map((v) => v.name).join(', ')} - remove it there first.`), { status: 409 });
    const out = await store().entities.update('segment', id, (cur) => ({ ...cur, status: 'ARCHIVED' }), req.email);
    if (!out) throw new NotFound();
    await audit(req, 'SEGMENT_DELETED', id, {});
    return { ok: true };
}));
router.post('/bop/segments/preview', handle(async (req) => {
    const seg = BOP.validateSegment({ name: 'preview', ...req.body });
    const today = Math.floor(Date.now() / 86400000);
    const lines = (await worklist(req)).filter((l) => BOP.segmentMatches(seg, BOP.facts(l, today)));
    return { count: lines.length, orders: new Set(lines.map((l) => l.salesOrder)).size, customers: new Set(lines.map((l) => l.soldTo)).size,
        value: Math.round(lines.reduce((a, l) => a + Math.max(0, l.requestedQty - l.deliveredQty) * (l.unitPrice || 0), 0)), sample: lines.slice(0, 20) };
}));

router.get('/bop/variants', handle(async () => ({ variants: (await store().entities.list('variant', { limit: 500 })).filter((v) => v.status !== 'ARCHIVED') })));
async function variantBody(req) {
    const segs = (await store().entities.list('segment', { limit: 1000 })).filter((s) => s.status !== 'ARCHIVED');
    return BOP.validateVariant(req.body, new Set(segs.map((s) => s.id)));
}
router.post('/bop/variants', handle(async (req) => {
    need(req, 'operator', 'create variants');
    const v = await variantBody(req);
    const id = await nextId('VAR', 'variant');
    const out = await store().entities.create('variant', id, { ...v, status: 'ACTIVE' }, req.email);
    await audit(req, 'VARIANT_CREATED', id, { name: v.name });
    return { variant: out, __status: 201 };
}));
router.put('/bop/variants/:id', handle(async (req) => {
    need(req, 'operator', 'change variants');
    const id = idOf(req.params.id);
    const v = await variantBody(req);
    const out = await store().entities.update('variant', id, (cur) => ({ ...cur, ...v }), req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, 'VARIANT_CHANGED', id, { name: v.name });
    return { variant: out };
}));
router.delete('/bop/variants/:id', handle(async (req) => {
    need(req, 'operator', 'delete variants');
    const id = idOf(req.params.id);
    const out = await store().entities.update('variant', id, (cur) => ({ ...cur, status: 'ARCHIVED' }), req.email);
    if (!out) throw new NotFound();
    await audit(req, 'VARIANT_DELETED', id, {});
    return { ok: true };
}));

async function simulate(req, variant, filter) {
    const segments = Object.fromEntries((await store().entities.list('segment', { limit: 1000 })).map((s) => [s.id, s]));
    let lines = await cached('worklist', 60_000, true, () => sap.worklist()).then((rows) => rows.filter((l) => inScope(req, l)));
    if (filter.plants?.length) lines = lines.filter((l) => filter.plants.includes(l.plant));
    if (filter.materials?.length) lines = lines.filter((l) => filter.materials.includes(l.material));
    if (!lines.length) throw Object.assign(new Error('No open order lines in your selection.'), { status: 422 });
    if (lines.length > 20000) throw new BadInput('More than 20,000 open lines - narrow the plants or materials.');
    const groups = [...new Set(lines.map((l) => `${l.plant}|${l.material}`))];
    const supply = {};
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(6, groups.length) }, async () => {
        while (next < groups.length) {
            const g = groups[next++];
            const [p, m] = g.split('|');
            supply[g] = await G.sapSlot(() => sap.availability(p, m));
        }
    }));
    const result = BOP.runAllocation({ lines, supply, variant, segments, protection: { objects: await protections() } });
    return { result, snapshot: { at: new Date().toISOString(), hash: BOP.hashOf({ e: lines.map((l) => l.etag), supply }), free: Object.fromEntries(result.groups.map((g) => [g.key, g.freeAtp])) } };
}

router.post('/bop/runs', handle(async (req) => idempotent(req, async () => {
    need(req, 'operator', 'run a short-stock plan');
    const variantId = idOf(req.body?.variantId);
    const variant = await store().entities.get('variant', variantId);
    if (!variant || variant.status === 'ARCHIVED') throw new NotFound('Variant not found.');
    const codes = (v) => (Array.isArray(v) ? v : []).map((x) => str(x, 18)).filter((x) => CODE.test(x)).slice(0, 200);
    const filter = { plants: codes(req.body.plants), materials: codes(req.body.materials) };
    const { result, snapshot } = await simulate(req, variant, filter);
    const id = await nextId('RUN', 'run');
    const run = await store().entities.create('run', id, {
        status: 'SIMULATED', variantId, variantName: variant.name, variantVersion: variant.version, filter, totals: result.totals, groups: result.groups,
        lines: result.lines, snapshot, history: [{ at: snapshot.at, by: req.email, what: 'Simulated' }],
    }, req.email);
    await audit(req, 'RUN_SIMULATED', id, { variantId, totals: result.totals });
    return { run: { ...run, lines: undefined }, __status: 201 };
})));

router.get('/bop/runs', handle(async () => ({ runs: (await store().entities.list('run', { limit: 200 })).map(({ lines, groups, ...r }) => r) }))); // eslint-disable-line no-unused-vars
router.get('/bop/runs/:id', handle(async (req) => {
    const run = await store().entities.get('run', idOf(req.params.id));
    if (!run) throw new NotFound();
    return { run };
}));

async function changeRun(req, fn, action) {
    const id = idOf(req.params.id);
    let detail;
    const out = await store().entities.update('run', id, async (cur) => { const r = await fn(cur); detail = r.__detail; delete r.__detail; return r; }, req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, action, id, detail || {});
    return out;
}
const OPEN = ['SIMULATED', 'PENDING_APPROVAL', 'APPROVED'];

router.post('/bop/runs/:id/submit', handle(async (req) => {
    need(req, 'operator', 'submit a plan');
    const reason = reasonOf(req.body?.reason);
    const run = await changeRun(req, async (r) => {
        if (r.createdBy !== req.email) throw new Forbidden('Only the person who ran the plan can submit it.');
        if (r.status !== 'SIMULATED') throw Object.assign(new Error(`The plan is ${r.status.toLowerCase().replace('_', ' ')}.`), { status: 409 });
        if (!r.totals?.changed) throw Object.assign(new Error('Nothing changes in this plan - nothing to approve.'), { status: 409 });
        return { ...r, status: 'PENDING_APPROVAL', submitReason: reason, history: [...r.history, { at: new Date().toISOString(), by: req.email, what: `Submitted: ${reason}` }] };
    }, 'RUN_SUBMITTED');
    return { run: { ...run, lines: undefined } };
}));

router.post('/bop/runs/:id/decide', handle(async (req) => {
    need(req, 'approver', 'approve plans');
    const approve = req.body?.approve === true;
    const note = reasonOf(req.body?.note);
    const run = await changeRun(req, async (r) => {
        if (r.status !== 'PENDING_APPROVAL') throw Object.assign(new Error('The plan is not waiting for approval.'), { status: 409 });
        if (r.createdBy === req.email) throw new Forbidden('You cannot approve your own plan (four-eyes rule).');
        if (approve && r.totals?.approval === 'ELEVATED' && !req.roles.has('admin') && req.body?.elevatedAck !== true) throw new BadInput('This plan cuts some customers above the fairness cap or by a high value - tick the confirmation to approve.');
        const at = new Date().toISOString();
        return { ...r, status: approve ? 'APPROVED' : 'REJECTED', decidedBy: req.email, decidedAt: at, approvalExpiresAt: approve ? new Date(Date.now() + 8 * 3600000).toISOString() : null,
            history: [...r.history, { at, by: req.email, what: `${approve ? 'Approved' : 'Rejected'}: ${note}` }], __detail: { approve, note } };
    }, 'RUN_DECIDED');
    return { run: { ...run, lines: undefined } };
}));

router.post('/bop/runs/:id/cancel', handle(async (req) => {
    const run = await changeRun(req, async (r) => {
        if (r.createdBy !== req.email && !req.roles.has('admin')) throw new Forbidden('Only the person who ran the plan (or an admin) can cancel it.');
        if (!OPEN.includes(r.status)) throw Object.assign(new Error('The plan cannot be cancelled now.'), { status: 409 });
        return { ...r, status: 'CANCELLED', history: [...r.history, { at: new Date().toISOString(), by: req.email, what: 'Cancelled' }] };
    }, 'RUN_CANCELLED');
    return { run: { ...run, lines: undefined } };
}));

/** Apply an approved plan: stale check across ALL groups before any SAP write, then chunked writes (background). */
async function executeRun(id, actor) {
    const s = store();
    const run = await s.entities.get('run', id);
    const changed = run.lines.filter((l) => l.delta !== 0 && l.status === 'ELIGIBLE');
    const fresh = await G.sapSlot(() => sap.worklist());
    const byKey = new Map(fresh.map((l) => [`${l.salesOrder}/${l.item}/${l.scheduleLine || '0001'}`, l]));
    const staleLines = changed.filter((l) => byKey.get(l.key)?.etag !== l.etag);
    const groups = [...new Set(changed.map((l) => l.group))];
    const atpDrop = [];
    for (const g of groups) {
        const [p, m] = g.split('|');
        const later = (await G.sapSlot(() => sap.availability(p, m))).find((b) => b.bucket === 'LATER');
        if (later && Number(later.atpQty) < Number(run.snapshot.free[g] ?? 0)) atpDrop.push(g);
    }
    if (staleLines.length || atpDrop.length) {
        await s.entities.update('run', id, (r) => ({ ...r, status: 'STALE', staleReason: `${staleLines.length} order line(s) changed in SAP${atpDrop.length ? `, less stock now for ${atpDrop.length} material(s)` : ''} since the simulation. Nothing was changed in SAP - run the plan again.`,
            history: [...r.history, { at: new Date().toISOString(), by: 'system', what: 'Stale - nothing sent to SAP' }] }), actor);
        await s.audit.add(actor, 'RUN_STALE', id, { staleLines: staleLines.length, atpDrop });
        return;
    }
    const docs = changed.map((l) => ({ ref: l.key, salesOrder: l.salesOrder, item: l.item, scheduleLine: l.scheduleLine, targetPriority: l.targetPriority, baselineQty: l.baseline, proposedQty: l.proposed, expectedEtag: l.etag }));
    const results = await DOCS.runChunks('APPLY_ALLOCATION', docs, { user: actor, testRun: false, requestId: id });
    const byRef = new Map(results.map((r) => [r.ref, r]));
    const applied = results.filter((r) => r.ok).length;
    forget();
    await s.entities.update('run', id, (r) => ({ ...r, status: applied === results.length ? 'RECONCILED' : applied ? 'PARTIAL' : 'FAILED', executedAt: new Date().toISOString(),
        lines: r.lines.map((l) => (byRef.has(l.key) ? { ...l, outcome: byRef.get(l.key).ok ? 'APPLIED' : byRef.get(l.key).stale ? 'SKIPPED_STALE' : 'ERROR', sapMessage: byRef.get(l.key).messages?.[0]?.text || '' } : l)),
        outcome: { applied, failed: results.length - applied }, history: [...r.history, { at: new Date().toISOString(), by: 'system', what: `Sent to SAP: ${applied} of ${results.length} applied` }] }), actor);
    await s.audit.add(actor, 'RUN_EXECUTED', id, { applied, failed: results.length - applied });
}

router.post('/bop/runs/:id/execute', handle(async (req) => {
    need(req, 'operator', 'send a plan to SAP');
    const run = await changeRun(req, async (r) => {
        if (r.status !== 'APPROVED') throw Object.assign(new Error('Only an approved plan can be sent to SAP.'), { status: 409 });
        if (Date.parse(r.approvalExpiresAt) < Date.now()) throw Object.assign(new Error('The approval is older than 8 hours - run the plan again so it reflects today\'s stock.'), { status: 409 });
        return { ...r, status: 'EXECUTING', history: [...r.history, { at: new Date().toISOString(), by: req.email, what: 'Sending to SAP' }] };
    }, 'RUN_EXECUTE_REQUESTED');
    executeRun(run.id, req.email).catch(async (e) => {
        console.error('[mt-command-centre] execute run', run.id, e.message);
        await store().entities.update('run', run.id, (r) => ({ ...r, status: 'FAILED', error: String(e.message).slice(0, 300), history: [...r.history, { at: new Date().toISOString(), by: 'system', what: `Failed: ${String(e.message).slice(0, 200)}` }] }), 'system').catch(() => {});
    });
    return { run: { ...run, lines: undefined }, __status: 202 };
}));

// ---------------------------------------------------------------- customer PO upload -> sales orders

const PO_OPEN = ['READY', 'ERROR', 'DRAFT'];
async function existingPos(exceptId) {
    const [orders, pos] = await Promise.all([listOf({ query: {} }, 'orders'), store().entities.list('po', { limit: 5000 })]);
    return new Set([...orders.filter((o) => o.customerPo).map((o) => `${o.soldTo}|${String(o.customerPo).toUpperCase()}`),
        ...pos.filter((p) => p.id !== exceptId && p.status !== 'CANCELLED').map((p) => `${p.soldTo}|${String(p.poNumber).toUpperCase()}`)]);
}
async function plantResolver(scope) {
    const ships = (await VH.values('shipTo', { top: 200, scope })).values;
    const byCode = new Map(ships.map((x) => [x.code, x.extra?.plant || '']));
    return (l) => byCode.get(l.shipTo) || '';
}
async function salesArea(po, scope) {
    const c = (await VH.values('soldTo', { q: po.soldTo, top: 5, scope })).values.find((x) => x.code === po.soldTo);
    const mats = (await VH.values('material', { top: 200, scope })).values;
    const div = mats.find((m) => m.code === po.lines[0]?.material)?.extra?.division;
    return { salesOrg: c?.extra?.salesOrg || req0SalesOrg(scope), distChannel: c?.extra?.distChannel || '30', division: div || '10' };
}
const req0SalesOrg = (scope) => scope?.salesOrgs?.[0] || 'EM01';
const poView = (p) => ({ ...p, lineCount: p.lines?.length || 0 });

router.get('/po', handle(async (req) => {
    const all = (await store().entities.list('po', { limit: 2000 })).filter((p) => p.status !== 'CANCELLED' && (req.roles.has('admin') || p.createdBy === req.email || req.roles.has('approver') || req.roles.has('operator')));
    const pos = all.filter((p) => !p.lines?.some((l) => l.plant && !inScope(req, { plant: l.plant }))).map(poView);
    // customer and DC names next to their codes
    const [sold, ship] = await Promise.all([VH.textsFor('soldTo', pos.map((p) => p.soldTo).filter(Boolean)).catch(() => ({})),
        VH.textsFor('shipTo', pos.map((p) => p.shipTo).filter(Boolean)).catch(() => ({}))]);
    return { pos: pos.map((p) => ({ ...p, soldToName: sold[p.soldTo] || '', shipToName: ship[p.shipTo] || '' })), synonyms: PO.HEADER_SYNONYMS };
}));

router.post('/po/upload', handle(async (req) => idempotent(req, async () => {
    need(req, 'operator', 'upload customer POs');
    const fileName = str(req.body?.fileName, 120);
    const d = req.body?.defaults || {};
    const defaults = { soldTo: CODE.test(str(d.soldTo, 10)) ? str(d.soldTo, 10) : '', shipTo: CODE.test(str(d.shipTo, 10)) ? str(d.shipTo, 10) : '', deliveryDate: PO.toDate(d.deliveryDate) };
    let read;
    try { read = PO.readLines(req.body?.rows, defaults); } catch (e) { if (e.columns) e.details = [{ type: 'I', text: `Recognised: ${Object.entries(e.columns).map(([k, v]) => `${k} = "${v}"`).join(', ') || 'nothing'}` }]; throw e; }
    const lines = await PO.resolve(read.lines, { scope: req.scope });
    const groups = PO.group(lines, { existingPos: await existingPos(), plantOf: await plantResolver(req.scope) });
    const uploadId = crypto.randomUUID().slice(0, 8);
    const saved = [];
    for (const g of groups) {
        const bad = g.lines.find((l) => l.plant && !inScope(req, { plant: l.plant }));
        if (bad) { g.issues.push(`Plant ${bad.plant} is outside your scope`); g.status = 'ERROR'; }
        const id = await nextId('PO', 'po');
        saved.push(await store().entities.create('po', id, { ...g, fileName, uploadId, history: [{ at: new Date().toISOString(), by: req.email, what: `Uploaded from ${fileName || 'file'}` }] }, req.email));
    }
    await audit(req, 'PO_UPLOADED', uploadId, { fileName, pos: saved.length, lines: lines.length });
    return { uploadId, columns: read.columns, pos: saved.map(poView), ready: saved.filter((p) => p.status === 'READY').length, errors: saved.filter((p) => p.status === 'ERROR').length, __status: 201 };
})));

router.put('/po/:id', handle(async (req) => {
    need(req, 'operator', 'change customer POs');
    const id = idOf(req.params.id);
    const cur = await store().entities.get('po', id);
    if (!cur) throw new NotFound();
    if (!PO_OPEN.includes(cur.status)) throw Object.assign(new Error('This PO is already sent to SAP.'), { status: 409 });
    const b = req.body || {};
    const lines = (Array.isArray(b.lines) ? b.lines : cur.lines).slice(0, 150).map((l, i) => ({
        row: Number(l.row) || i + 2, poNumber: str(b.poNumber ?? cur.poNumber, 35), soldTo: str(b.soldTo ?? cur.soldTo, 10).toUpperCase(), shipTo: str(b.shipTo ?? cur.shipTo, 10).toUpperCase(),
        material: str(l.material, 18).toUpperCase(), ean: str(l.ean, 14), article: str(l.article, 40), description: str(l.materialText, 80), qty: Number(l.qty), uom: str(l.uom, 3).toUpperCase(),
        price: l.price === null || l.price === '' || l.price === undefined ? NaN : Number(l.price), poDate: cur.poDate, poValidTo: PO.toDate(b.poValidTo ?? cur.poValidTo), deliveryDate: PO.toDate(b.deliveryDate ?? cur.deliveryDate),
    })).filter((l) => l.material || l.ean || l.article);
    if (!lines.length) throw new BadInput('Keep at least one product.');
    const resolved = await PO.resolve(lines, { scope: req.scope });
    const [g] = PO.group(resolved, { existingPos: await existingPos(id), plantOf: await plantResolver(req.scope) });
    const out = await store().entities.update('po', id, (p) => ({ ...p, ...g, sapIssues: [], checkedAt: null, history: [...p.history, { at: new Date().toISOString(), by: req.email, what: 'Edited' }] }), req.email, b.version);
    return { po: poView(out) };
}));

router.delete('/po/:id', handle(async (req) => {
    need(req, 'operator', 'remove customer POs');
    const id = idOf(req.params.id);
    const out = await store().entities.update('po', id, (p) => {
        if (!PO_OPEN.includes(p.status)) throw Object.assign(new Error('This PO is already sent to SAP.'), { status: 409 });
        return { ...p, status: 'CANCELLED', history: [...p.history, { at: new Date().toISOString(), by: req.email, what: 'Removed' }] };
    }, req.email);
    if (!out) throw new NotFound();
    await audit(req, 'PO_REMOVED', id, {});
    return { ok: true };
}));

const poIds = (v) => [...new Set((Array.isArray(v) ? v : []).map((x) => str(x, 20)).filter((x) => ID.test(x)))].slice(0, 500);

/** "Check with SAP": order simulation per PO -> SAP price vs PO price, what SAP can confirm. */
router.post('/po/check', handle(async (req) => {
    need(req, 'operator', 'check customer POs');
    const ids = poIds(req.body?.ids);
    if (!ids.length) throw new BadInput('Choose the POs to check.');
    const pos = (await Promise.all(ids.map((id) => store().entities.get('po', id)))).filter((p) => p && PO_OPEN.includes(p.status) && !p.lines.some((l) => l.issues?.length));
    const docs = [];
    for (const p of pos) docs.push(PO.toOrder(p, await salesArea(p, req.scope)));
    if (!docs.length) throw new BadInput('None of the chosen POs can be checked - fix the lines marked in red first.');
    const valid = [];
    const invalid = new Map();
    for (const d of docs) { try { valid.push(DOCS.validate('CREATE_SO', [d], req.scope)[0]); } catch (e) { invalid.set(d.ref, e.message); } }
    const results = valid.length ? await DOCS.runChunks('CREATE_SO', valid, { user: req.email, testRun: true, requestId: `CHK-${crypto.randomUUID().slice(0, 8)}` }) : [];
    const byRef = new Map(results.map((r) => [String(r.ref), r]));
    const out = [];
    for (const p of pos) {
        const r = byRef.get(p.id) || { ok: false, messages: [{ type: 'E', text: invalid.get(p.id) || 'Not checked' }] };
        out.push(poView(await store().entities.update('po', p.id, (cur) => PO.applyCheck(cur, r), req.email)));
    }
    return { pos: out };
}));

/** "Create orders": READY POs -> one bulk CREATE_SO batch; each PO gets its sales order number back. */
router.post('/po/create', handle(async (req) => idempotent(req, async () => {
    need(req, 'operator', 'create sales orders');
    const ids = poIds(req.body?.ids);
    const pos = (await Promise.all(ids.map((id) => store().entities.get('po', id)))).filter((p) => p && p.status === 'READY');
    if (!pos.length) throw new BadInput('No ready POs chosen.');
    const docs = [];
    for (const p of pos) docs.push(PO.toOrder(p, await salesArea(p, req.scope)));
    const valid = DOCS.validate('CREATE_SO', docs, req.scope);
    for (const p of pos) await store().entities.update('po', p.id, (cur) => ({ ...cur, status: 'ORDERING', history: [...cur.history, { at: new Date().toISOString(), by: req.email, what: 'Sent to SAP' }] }), req.email);
    const batch = await startBatch(req, 'CREATE_SO', valid, async (results) => {
        for (const r of results) {
            await store().entities.update('po', String(r.ref), (cur) => ({ ...cur, status: r.ok ? 'ORDERED' : 'FAILED', salesOrder: r.salesOrder || null,
                sapIssues: r.ok ? [] : (r.messages || []).map((m) => `SAP: ${m.text}`), history: [...cur.history, { at: new Date().toISOString(), by: 'system', what: r.ok ? `Sales order ${r.salesOrder}` : 'SAP refused' }] }), 'system').catch(() => {});
        }
    });
    return { batch, count: valid.length, __status: 202 };
})));

// ---------------------------------------------------------------- stock pick rules (batch determination)

const rulesActive = async () => (await store().entities.list('stockrule', { limit: 1000 })).filter((r) => r.status !== 'ARCHIVED');

// ---------------------------------------------------------------- retailer POs (EDI / bot / manual staging ZB2B_*) -> sales orders
// The conversion itself runs in SAP (ZCL_MT_B2B_SO_ENGINE: night job + "Run now" here). The app adds the exception
// queues and the decisions on them: price exceptions need a second person (four-eyes), substitution / mapping / removing a
// rejection by hand are super-user actions (approver role). Decisions that change nothing in SAP (keep the rejection,
// waiting for the retailer to amend the PO) are kept here as 'b2bnote' entities.

const B2B_TYPES = { ACCEPT_PO_PRICE: 'operator', APPROVE: 'approver', DECLINE: 'approver', KEEP_REJECTION: 'operator', ASK_AMEND: 'operator', SUBSTITUTE: 'operator',
    SUBSTITUTE_MANUAL: 'approver', REMOVE_REJECTION: 'approver', MAP_ARTICLE: 'approver' };
const PO_NO = /^[A-Za-z0-9/_.-]{1,35}$/;
const PO_ITEM = /^\d{1,6}$/;
/** Period of the Retailer PO list: 45 (default) / 90 / 180 days, or 0 = all POs. */
const B2B_PERIODS = [45, 90, 180, 0];
const b2bDays = (req) => { const d = Number(req.query.days); return B2B_PERIODS.includes(d) ? d : 45; };
/** `days` overrides the list period: 0 = all POs (used when one PO is looked up by number, whatever the list shows). */
const b2bPos = (req, days = b2bDays(req)) => { return cached(`b2bPos|${days}`, 30_000, refreshOf(req), () => sap.b2bPos({ days })); };
/** The MT channels the PO filter always offers (names from SAP's TVTWT via the value help); MTCC_B2B_CHANNELS overrides. */
const b2bChannels = async () => {
    const codes = String(process.env.MTCC_B2B_CHANNELS || '30,55').split(',').map((c) => c.trim()).filter((c) => /^[0-9A-Z]{2}$/.test(c));
    const names = await VH.textsFor('distChannel', codes).catch(() => ({}));
    return codes.map((code) => ({ code, name: names[code] || '' }));
};
const b2bInScope = (req, p) => (!req.scope.salesOrgs?.length || req.scope.salesOrgs.includes(p.salesOrg)) && (!req.scope.plants?.length || p.lines.some((l) => !l.plant || req.scope.plants.includes(l.plant)));
const lineKey = (poNo, poItem) => `${poNo}|${poItem}`;

/** Queue state of a line: the SAP result + resolution, then the app's own notes (latest first). */
function lineState(l, notes) {
    if (!l.result || l.result.outcome === 'ON_ORDER') return null;
    if (l.resolution) return 'RESOLVED';
    if (l.orderItem && !l.orderItem.rejection && l.result.outcome === 'REJECTED') return 'RESOLVED'; // changed in SAP directly
    const n = notes[0];
    if (n?.type === 'ACCEPT_PO_PRICE' && n.status === 'PENDING') return 'WAITING_APPROVAL';
    if (n?.type === 'ASK_AMEND' && n.status === 'OPEN') return 'WAITING_RETAILER';
    if (n?.type === 'KEEP_REJECTION') return 'CLOSED';
    return 'OPEN';
}
async function b2bView(req, days) {
    const [pos, notes] = await Promise.all([b2bPos(req, days ?? b2bDays(req)), store().entities.list('b2bnote', { limit: 5000 })]);
    const byLine = new Map();
    for (const n of notes.sort((a, b) => String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id)))) {
        const k = lineKey(n.poNo, n.poItem);
        if (!byLine.has(k)) byLine.set(k, []);
        byLine.get(k).push({ id: n.id, type: n.type, status: n.status, reason: n.reason || '', by: n.createdBy || n.by, at: n.createdAt || null, decidedBy: n.decidedBy || '', decidedAt: n.decidedAt || null, material: n.material || '' });
    }
    return pos.filter((p) => b2bInScope(req, p)).map((p) => ({ ...p, lines: p.lines.map((l) => {
        const ns = byLine.get(lineKey(p.poNo, l.poItem)) || [];
        return { ...l, notes: ns, queueState: lineState(l, ns) };
    }) }));
}
const b2bCounts = (pos) => {
    const open = pos.flatMap((p) => p.lines.filter((l) => l.queueState === 'OPEN').map((l) => l.result.queue));
    return { waiting: pos.filter((p) => p.status === '' || p.status === 'R').length, price: open.filter((q) => q === 'PRICE').length, stock: open.filter((q) => q === 'STOCK').length,
        mapping: open.filter((q) => q === 'MAPPING').length, blocked: open.filter((q) => q === 'BLOCKED').length,
        approvals: pos.flatMap((p) => p.lines).filter((l) => l.queueState === 'WAITING_APPROVAL').length };
};

router.get('/b2b/pos', handle(async (req) => {
    const [pos, runs, channels] = await Promise.all([b2bView(req), cached('b2bRuns', 30_000, refreshOf(req), () => sap.b2bRuns()), b2bChannels()]);
    return { pos, runs: runs.slice(0, 10), counts: b2bCounts(pos), days: b2bDays(req), periods: B2B_PERIODS, channels, reasons: B2B.REASONS, queues: B2B.QUEUES, priceModes: B2B.PRICE_MODES, schedule: 'Every hour from 06:00 to 22:00, and at 00:00 (job ZMT_B2B_SO_CREATE)' };
}));

router.get('/b2b/pos/:po/lines/:item/substitutes', handle(async (req) => {
    need(req, 'operator', 'look for substitutes');
    const poNo = str(req.params.po, 35);
    const poItem = str(req.params.item, 6);
    if (!PO_NO.test(poNo) || !PO_ITEM.test(poItem)) throw new NotFound();
    const p = (await b2bView(req, 0)).find((x) => x.poNo === poNo);
    if (!p) throw new NotFound();
    return { substitutes: await G.sapSlot(() => sap.b2bSubstitutes(poNo, poItem.padStart(5, '0'))) };
}));

router.post('/b2b/run', handle(async (req) => idempotent(req, async () => {
    need(req, 'operator', 'convert retailer POs');
    const poNos = Array.isArray(req.body?.poNos) ? req.body.poNos.map((x) => str(x, 35)).filter((x) => PO_NO.test(x)).slice(0, 200) : [];
    const testRun = req.body?.testRun === true;
    const mine = await b2bView(req, poNos.length ? 0 : undefined); // chosen POs: any age; "all open": the list period
    const visible = new Set(mine.map((p) => p.poNo));
    if (poNos.some((x) => !visible.has(x))) throw new Forbidden('One of these POs is outside your scope.');
    // "all open" is always sent as the user's own POs: SAP must never convert another sales org's POs for this user
    const list = poNos.length ? poNos : mine.filter((p) => !p.status || p.status === 'R' || p.lines.some((l) => l.status === 'R')).map((p) => p.poNo).slice(0, 200);
    if (!list.length) return { testRun, result: { ok: true, runs: [] } };
    if (sap.source() !== 'odata') await primeProtection(); // the demo engine checks supply protection here; SAP's engine does it in ABAP
    const [r] = await DOCS.runChunks('B2B_RUN', [{ ref: '1', poNos: list, user: req.email }], { user: req.email, testRun, requestId: `${testRun ? 'CHK' : 'B2B'}-${crypto.randomUUID().slice(0, 12)}` });
    if (r && Array.isArray(r.runs)) r.runs = r.runs.map((x) => ({ ...x, lines: (x.lines || []).map(B2B.normResult) }));
    if (!testRun) { forget(); await audit(req, 'B2B_RUN', poNos.join(',').slice(0, 120) || 'all open', { ok: !!r.ok, pos: (r.runs || []).length }); }
    return { testRun, result: r };
})));

// Simulate POs again - any PO, converted ones too, all lines, as a new order: the rules + SAP's own order simulation
// (price, tax, confirmed quantity, SAP messages). Nothing is saved anywhere, so viewers may use it; up to 20 POs.
router.post('/b2b/simulate', handle(async (req) => {
    const poNos = Array.isArray(req.body?.poNos) ? [...new Set(req.body.poNos.map((x) => str(x, 35)).filter((x) => PO_NO.test(x)))].slice(0, 20) : [];
    if (!poNos.length) throw new BadInput('Choose at least one PO (up to 20).');
    const visible = new Set((await b2bView(req, 0)).map((p) => p.poNo)); // all POs: the PO may be older than the list period
    if (poNos.some((x) => !visible.has(x))) throw new Forbidden('One of these POs is outside your scope.');
    if (sap.source() !== 'odata') await primeProtection();
    const [r] = await DOCS.runChunks('B2B_SIMULATE', [{ ref: '1', poNos, user: req.email }], { user: req.email, testRun: true, requestId: `SIM-${crypto.randomUUID().slice(0, 12)}` });
    if (r && Array.isArray(r.runs)) r.runs = r.runs.map((x) => ({ ...x, lines: (x.lines || []).map(B2B.normResult) }));
    return { result: r };
}));

router.post('/b2b/lines/action', handle(async (req) => idempotent(req, async () => {
    const b = req.body || {};
    const type = str(b.type, 24).toUpperCase();
    if (!B2B_TYPES[type]) throw new BadInput('Unknown action.');
    need(req, B2B_TYPES[type], 'take this decision');
    const poNo = str(b.poNo, 35);
    const poItem = str(b.poItem, 6).padStart(5, '0');
    if (!PO_NO.test(poNo) || !PO_ITEM.test(poItem)) throw new BadInput('PO number / item.');
    const p = (await b2bView(req, 0)).find((x) => x.poNo === poNo);
    const l = p?.lines.find((x) => x.poItem === poItem);
    if (!l) throw new NotFound('PO line not found (or outside your scope).');
    const material = b.material !== undefined ? str(b.material, 18).toUpperCase() : '';
    if (['SUBSTITUTE', 'SUBSTITUTE_MANUAL', 'MAP_ARTICLE'].includes(type) && !CODE.test(material)) throw new BadInput('Choose the material.');
    const sapLine = async (sapType, extra = {}) => {
        const [r] = await DOCS.runChunks('B2B_LINE', [{ ref: '1', poNo, poItem, type: sapType, material, user: req.email, ...extra }], { user: req.email, testRun: false, requestId: `B2L-${crypto.randomUUID().slice(0, 12)}` });
        forget();
        await audit(req, `B2B_${type}`, `${poNo}/${poItem}`, { ok: !!r.ok, material: material || undefined, reason: extra.reason, messages: (r.messages || []).slice(0, 3).map((m) => m.text) });
        return r;
    };
    const note = async (data) => {
        const id = await nextId('B2B', 'b2bnote');
        const out = await store().entities.create('b2bnote', id, { poNo, poItem, soldTo: p.soldTo, salesOrg: p.salesOrg, ...data }, req.email);
        await audit(req, `B2B_${type}`, `${poNo}/${poItem}`, { note: id, reason: data.reason });
        return out;
    };
    const pending = l.notes.find((n) => n.type === 'ACCEPT_PO_PRICE' && n.status === 'PENDING');
    switch (type) {
        case 'ACCEPT_PO_PRICE': {
            if (l.result?.queue !== 'PRICE' || l.queueState !== 'OPEN') throw new BadInput('This line has no open price exception.');
            const n = await note({ type, status: 'PENDING', reason: reasonOf(b.reason), price: l.result.price });
            return { note: n, message: 'Sent for approval - a second person must approve before SAP is changed.' };
        }
        case 'APPROVE':
        case 'DECLINE': {
            if (!pending) throw new BadInput('There is no request waiting for approval on this line.');
            if (pending.by === req.email) throw new Forbidden('You raised this request - a second person must approve it (four-eyes).');
            if (type === 'DECLINE') {
                await store().entities.update('b2bnote', pending.id, (cur) => ({ ...cur, status: 'DECLINED', decidedBy: req.email, decidedAt: new Date().toISOString(), decision: reasonOf(b.reason) }), req.email);
                await audit(req, 'B2B_DECLINE', `${poNo}/${poItem}`, { note: pending.id });
                return { message: 'Request declined - the line stays rejected.' };
            }
            const r = await sapLine('ACCEPT_PO_PRICE', { approvedBy: req.email, requestedBy: pending.by });
            if (r.ok) await store().entities.update('b2bnote', pending.id, (cur) => ({ ...cur, status: 'APPROVED', decidedBy: req.email, decidedAt: new Date().toISOString() }), req.email);
            return { result: r };
        }
        case 'KEEP_REJECTION':
        case 'ASK_AMEND': {
            if (!['OPEN', 'WAITING_RETAILER'].includes(l.queueState)) throw new BadInput('This line is not open.');
            for (const n of l.notes.filter((x) => x.type === 'ASK_AMEND' && x.status === 'OPEN')) await store().entities.update('b2bnote', n.id, (cur) => ({ ...cur, status: 'DONE' }), req.email);
            const n = await note({ type, status: type === 'ASK_AMEND' ? 'OPEN' : 'DONE', reason: reasonOf(b.reason) });
            return { note: n, message: type === 'ASK_AMEND' ? 'Marked as waiting for the retailer to amend the PO.' : 'Closed - the line stays rejected.' };
        }
        case 'SUBSTITUTE':
        case 'SUBSTITUTE_MANUAL':
            if (l.result?.queue !== 'STOCK' || !['OPEN', 'WAITING_RETAILER'].includes(l.queueState)) throw new BadInput('This line has no open MRP / stock exception.');
            return { result: await sapLine('SUBSTITUTE', { manual: type === 'SUBSTITUTE_MANUAL', reason: type === 'SUBSTITUTE_MANUAL' ? reasonOf(b.reason) : undefined }) };
        case 'REMOVE_REJECTION':
            if (!l.orderItem?.rejection) throw new BadInput('This line is not rejected.');
            return { result: await sapLine('REMOVE_REJECTION', { reason: reasonOf(b.reason) }) };
        case 'MAP_ARTICLE':
            if (l.material) throw new BadInput('This line is already mapped.');
            return { result: await sapLine('MAP_ARTICLE') };
        default: throw new BadInput('Unknown action.');
    }
})));

router.get('/b2b/rules', handle(async (req) => {
    need(req, 'operator', 'see the retailer PO rules');
    return { rules: await cached('b2bRules', 60_000, refreshOf(req), () => sap.b2bRules()), priceModes: B2B.PRICE_MODES, defaults: B2B.DEFAULT_RULE };
}));
router.put('/b2b/rules', handle(async (req) => {
    adminOnly(req);
    const r = B2B.cleanRule(req.body || {});
    const del = req.body?.delete === true;
    const [res] = await DOCS.runChunks('B2B_RULE_SAVE', [{ ref: '1', ...r, delete: del, user: req.email }], { user: req.email, testRun: false, requestId: `B2R-${crypto.randomUUID().slice(0, 12)}` });
    forget();
    await audit(req, del ? 'B2B_RULE_DELETE' : 'B2B_RULE_SAVE', r.soldTo, { rule: del ? undefined : r, ok: !!res.ok });
    if (!res.ok) throw Object.assign(new Error((res.messages || []).map((m) => m.text).join('; ') || 'SAP did not save the rule.'), { status: 502 });
    return { result: res };
}));

router.get('/stock-rules/meta', handle(async () => ({ scopeFields: SR.SCOPE_FIELDS, batchFields: SR.BATCH_FIELDS, ops: { ...BOP.OPS, ...SR.OPS, code: SR.OPS.code }, scopeOps: BOP.OPS,
    sortFields: SR.SORT_FIELDS, sortModes: { FEFO: 'Earliest expiry first (FEFO)', FIFO: 'Oldest made first (FIFO)', LEFO: 'Latest expiry first', CUSTOM: 'My own order' }, defaultRule: SR.DEFAULT_RULE })));
/**
 * SAP names for the codes used in conditions, from the same SAP text tables as the drop-downs:
 * { valueHelpField: { code: name } }. Shown as "Key accounts (Z1)" instead of a bare code.
 */
async function conditionTexts(conditions, fields) {
    const want = {};
    for (const c of conditions) {
        const vh = fields[c?.field]?.vh;
        if (!vh || !Array.isArray(c.values)) continue;
        if (!want[vh]) want[vh] = new Set();
        for (const v of c.values.slice(0, 100)) want[vh].add(String(v));
    }
    const out = {};
    await Promise.all(Object.entries(want).map(async ([vh, codes]) => { out[vh] = await VH.textsFor(vh, [...codes]).catch(() => ({})); }));
    return out;
}

router.get('/stock-rules', handle(async () => {
    const rules = (await rulesActive()).sort((a, b) => a.priority - b.priority);
    const texts = await conditionTexts(rules.flatMap((r) => [...(r.scope || []).flat(), ...(r.requirements || [])]), { ...SR.SCOPE_FIELDS, ...SR.BATCH_FIELDS });
    return { rules, texts };
}));
router.post('/stock-rules', handle(async (req) => {
    need(req, 'approver', 'set stock pick rules');
    const rule = SR.validateRule(req.body);
    const id = await nextId('SPR', 'stockrule');
    const out = await store().entities.create('stockrule', id, { ...rule, status: 'ACTIVE' }, req.email);
    await audit(req, 'STOCK_RULE_CREATED', id, { name: rule.name });
    return { rule: out, __status: 201 };
}));
router.put('/stock-rules/:id', handle(async (req) => {
    need(req, 'approver', 'change stock pick rules');
    const id = idOf(req.params.id);
    const rule = SR.validateRule(req.body);
    const out = await store().entities.update('stockrule', id, (cur) => ({ ...cur, ...rule }), req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, 'STOCK_RULE_CHANGED', id, { name: rule.name, active: rule.active });
    return { rule: out };
}));
router.delete('/stock-rules/:id', handle(async (req) => {
    need(req, 'approver', 'delete stock pick rules');
    const id = idOf(req.params.id);
    const out = await store().entities.update('stockrule', id, (cur) => ({ ...cur, status: 'ARCHIVED', active: false }), req.email);
    if (!out) throw new NotFound();
    await audit(req, 'STOCK_RULE_DELETED', id, {});
    return { ok: true };
}));

/** Try the rules on one open order line (or a draft rule): which batches, which skipped and why. */
router.post('/stock-rules/preview', handle(async (req) => {
    const so = str(req.body?.salesOrder, 10); const item = str(req.body?.item, 6).padStart(6, '0');
    const l = (await worklist(req)).find((x) => x.salesOrder === so && x.item === item);
    if (!l) throw new NotFound('Order line not found among open lines.');
    const rules = await rulesActive();
    const draft = req.body?.rule ? { id: 'DRAFT', ...SR.validateRule(req.body.rule) } : null;
    const line = { ...l, qty: Number(req.body?.qty) > 0 ? Number(req.body.qty) : Math.max(0, l.confirmedQty - l.deliveredQty) || Math.max(0, l.requestedQty - l.deliveredQty) };
    const rule = draft || SR.ruleFor(line, rules); // a draft is tried as written, whatever its scope
    const [batches, last] = await Promise.all([G.sapSlot(() => sap.batchStock(l.plant, l.material)), G.sapSlot(() => sap.lastShipped(l.soldTo, l.material))]);
    if (batches === null) return { available: false, note: 'Batch stock is read from SAP once ZMT_O2C_SRV is active; until then SAP determines batches itself.' };
    const keyDate = arrivalOf(await retailerTerms(), l.soldTo);
    const pick = SR.pickBatches({ ...line, lastShippedMfgDate: last }, batches, rule, { keyDate });
    return { available: true, keyDate, line: { salesOrder: so, item, material: l.material, materialText: l.materialText, plant: l.plant, soldToName: l.soldToName, qty: line.qty }, pick, batches: batches.map((b) => SR.batchFacts(b, Math.floor(Date.now() / 86400000))) };
}));

/**
 * Apply the stock pick rules to delivery documents before they go to SAP: each line gets its batches (explicit batch
 * split); a line that cannot be served under its rule is held (document refused with the reason) or reduced (rule
 * allows partial). Returns { docs (to send), held: [results], notes: {ref: [explanations]} }.
 */
async function applyStockRules(req, docs) {
    const rules = await rulesActive();
    const terms = await retailerTerms();
    const wl = new Map((await worklist(req)).map((l) => [`${l.salesOrder}/${l.item}`, l]));
    const stock = new Map();
    const used = {};
    const send = []; const held = []; const notes = {};
    for (const d of docs) {
        const out = { ...d, lines: [] };
        const why = [];
        let hold = '';
        for (const ln of d.lines) {
            const l = wl.get(`${ln.salesOrder}/${ln.item}`);
            if (!l) { out.lines.push(ln); continue; }
            const k = `${l.plant}|${l.material}`;
            if (!stock.has(k)) stock.set(k, await G.sapSlot(() => sap.batchStock(l.plant, l.material)));
            const batches = stock.get(k);
            if (batches === null) { out.lines.push(ln); continue; } // RFC fallback: SAP determines batches
            const rule = SR.ruleFor({ ...l, qty: ln.qty }, rules);
            const last = rule.options.noOlderThanLastShipped ? await G.sapSlot(() => sap.lastShipped(l.soldTo, l.material)) : null;
            const usedHere = used[k] || (used[k] = {});
            const keyDate = arrivalOf(terms, l.soldTo);
            const transit = SC.termsFor(terms, l.soldTo).transitDays;
            const p = SR.pickBatches({ ...l, qty: ln.qty, lastShippedMfgDate: last }, batches, rule, { used: usedHere, keyDate });
            why.push(`${l.materialText || l.material}: ${p.explanation} (shelf life judged at arrival ${keyDate})`);
            if (!p.ok || !p.pickedQty) { hold = `${l.materialText || l.material}: ${p.explanation}`; break; }
            for (const b of p.picks) usedHere[b.batch] = (usedHere[b.batch] || 0) + b.qty;
            out.lines.push({ ...ln, qty: p.pickedQty, batches: p.picks.map((b) => ({ batch: b.batch, qty: b.qty, storageLocation: b.storageLocation, minShelfLifeDays: SR.minShelfLifeDays(rule, b) + transit })) });
        }
        notes[d.ref] = why;
        if (hold) held.push({ ref: d.ref, ok: false, held: true, messages: [{ type: 'E', text: `Held by stock pick rules - ${hold}` }], stockRules: why });
        else send.push(out);
    }
    return { send, held, notes };
}

// ---------------------------------------------------------------- dispatch + bulk documents

router.get('/dispatch/ready', handle(async (req) => ({ groups: DOCS.deliverable(await worklist(req)) })));
router.get('/dispatch/deliveries', handle(async (req) => {
    const dl = await deliveries(req);
    const asns = new Map((await store().entities.list('asn', { limit: 2000 })).map((a) => [a.delivery, a]));
    return { deliveries: dl.map((d) => ({ ...d, asn: asns.get(d.delivery) ? { id: asns.get(d.delivery).id, status: asns.get(d.delivery).status } : null })).slice(0, 2000), billable: DOCS.billable(dl) };
}));

/** Start a bulk SAP document job (background); onDone(results) runs after the batch is saved. */
async function startBatch(req, action, docs, onDone, extra = {}) {
    const def = DOCS.ACTIONS[action];
    const id = await nextId('BAT', 'batch');
    const batch = await store().entities.create('batch', id, { status: 'RUNNING', action, label: `${def.label} (${docs.length + (extra.held?.length || 0)})`, docs, results: [], progress: { done: 0, total: docs.length } }, req.email);
    await audit(req, 'BATCH_STARTED', id, { action, count: docs.length });
    (async () => {
        const sent = await DOCS.runChunks(action, docs, { user: req.email, testRun: false, requestId: id, onProgress: (sofar) => store().entities.update('batch', id, (b) => ({ ...b, progress: { done: sofar.length, total: docs.length } }), 'system') });
        const results = [...(extra.held || []), ...sent.map((r) => (extra.notes?.[r.ref] ? { ...r, stockRules: extra.notes[r.ref] } : r))];
        forget();
        const sum = DOCS.summary(results);
        await store().entities.update('batch', id, (b) => ({ ...b, status: sum.failed ? (sum.ok ? 'PARTIAL' : 'FAILED') : 'DONE', results, summary: sum, progress: { done: results.length, total: results.length }, finishedAt: new Date().toISOString() }), 'system');
        await store().audit.add(req.email, 'BATCH_FINISHED', id, sum);
        if (onDone) await onDone(results);
    })().catch(async (e) => {
        console.error('[mt-command-centre] batch', id, e.message);
        await store().entities.update('batch', id, (b) => ({ ...b, status: 'FAILED', error: String(e.message).slice(0, 300) }), 'system').catch(() => {});
        if (onDone) await onDone(docs.map((d) => ({ ref: d.ref, ok: false, messages: [{ type: 'E', text: String(e.message).slice(0, 200) }] }))).catch(() => {});
    });
    return { id: batch.id, status: batch.status, label: batch.label, progress: batch.progress };
}

router.post('/docs/batches', handle(async (req) => idempotent(req, async () => {
    const action = str(req.body?.action, 20);
    const def = DOCS.ACTIONS[action];
    if (!def) throw new BadInput('Unknown action.');
    // invoices: dispatch (operator) or finance may create them; everything else needs the action's role
    if (action === 'CREATE_BILLING' && req.roles.has('operator')) need(req, 'operator', def.label.toLowerCase());
    else need(req, def.role, def.label.toLowerCase());
    let docs = DOCS.validate(action, req.body?.docs, req.scope);
    let held = []; let notes = {};
    if (action === 'CREATE_DELIVERY') ({ send: docs, held, notes } = await applyStockRules(req, docs));
    const withNotes = (rs) => rs.map((r) => (notes[r.ref] ? { ...r, stockRules: notes[r.ref] } : r));
    if (req.body?.testRun === true) {
        const results = [...held, ...withNotes(docs.length ? await DOCS.runChunks(action, docs, { user: req.email, testRun: true, requestId: `CHK-${crypto.randomUUID().slice(0, 8)}` }) : [])];
        return { testRun: true, results, summary: DOCS.summary(results) };
    }
    if (!docs.length) return { testRun: false, results: held, summary: DOCS.summary(held) };
    const batch = await startBatch(req, action, docs, null, { held, notes });
    return { batch, held: held.length, __status: 202 };
})));
router.get('/docs/batches', handle(async (req) => ({ batches: (await store().entities.list('batch', { limit: 100 })).filter((b) => b.createdBy === req.email || req.roles.has('admin') || req.roles.has('approver')).map(({ docs, results, ...b }) => b) }))); // eslint-disable-line no-unused-vars
router.get('/docs/batches/:id', handle(async (req) => {
    const b = await store().entities.get('batch', idOf(req.params.id));
    if (!b || (b.createdBy !== req.email && !req.roles.has('admin') && !req.roles.has('approver'))) throw new NotFound();
    return { batch: b };
}));

router.post('/asn', handle(async (req) => idempotent(req, async () => {
    need(req, 'operator', 'create ASNs');
    const no = str(req.body?.delivery, 10);
    const d = (await deliveries(req)).find((x) => x.delivery === no);
    if (!d) throw new NotFound('Delivery not found (or outside your plants).');
    if ((await store().entities.list('asn', { limit: 5000 })).some((a) => a.delivery === no && a.status !== 'CANCELLED')) throw Object.assign(new Error('An ASN exists already for this delivery.'), { status: 409 });
    const asn = DOCS.buildAsn(d, req.body);
    const id = await nextId('ASN', 'asn');
    const out = await store().entities.create('asn', id, { ...asn, status: 'READY' }, req.email);
    await audit(req, 'ASN_CREATED', id, { delivery: no });
    return { asn: out, __status: 201 };
})));
router.get('/asn', handle(async (req) => ({ asns: (await store().entities.list('asn', { limit: 1000 })).filter((a) => inScope(req, a)) })));
router.put('/asn/:id', handle(async (req) => {
    need(req, 'operator', 'update ASNs');
    const status = str(req.body?.status, 20);
    if (!['SENT', 'ACKNOWLEDGED', 'RECEIVED', 'CANCELLED'].includes(status)) throw new BadInput('Unknown ASN status.');
    const grn = req.body?.grn ? { no: str(req.body.grn.no, 30), date: str(req.body.grn.date, 10), shortQty: Math.max(0, Number(req.body.grn.shortQty) || 0), note: str(req.body.grn.note, 300) } : undefined;
    const id = idOf(req.params.id);
    if (grn && (!grn.no || Number.isNaN(Date.parse(grn.date)))) throw new BadInput('GRN number and date.');
    const cur = await store().entities.get('asn', id);
    if (!cur) throw new NotFound();
    let outcome = null;
    if (grn && status === 'RECEIVED') {
        // value per case from the orders behind this delivery
        const sos = new Set((cur.items || []).map((i) => i.salesOrder));
        const os = (await listOf(req, 'orders')).filter((o) => sos.has(o.salesOrder));
        const unit = os.reduce((a, o) => a + (o.netValue || 0), 0) / Math.max(1, os.reduce((a, o) => a + (o.orderedQty || 0), 0));
        outcome = SC.grnOutcome(cur, grn, SC.termsFor(await retailerTerms(), cur.soldTo), unit);
        if (outcome.kind === 'DISPUTE' && outcome.value > 0) {
            const ref = `GRN ${grn.no}`.slice(0, 40);
            const claims = await store().entities.list('claim', { limit: 5000 });
            const dup = claims.find((c) => c.customer === cur.soldTo && c.customerRef.toUpperCase() === ref.toUpperCase() && c.status !== 'REJECTED');
            if (dup) outcome.claimId = dup.id;
            else {
                const claim = CASH.validateClaim({ reason: 'SHORTAGE', amount: outcome.value, customer: cur.soldTo, customerRef: ref, customerPo: cur.customerPo,
                    invoices: cur.billingDoc ? [cur.billingDoc] : [], note: outcome.text }, await listOf(req, 'openItems'));
                claim.evidence = claim.evidence.map((e) => ({ ...e, provided: e.name === 'ASN' || e.name === 'GRN copy' || (e.name === 'POD / LR' && !!cur.lrNo) }));
                claim.flags = [...claim.flags, 'AUTO_FROM_GRN'];
                claim.chaseBy = outcome.chaseBy;
                const cid = await nextId('CLM', 'claim');
                await store().entities.create('claim', cid, { ...claim, status: 'OPEN', owner: req.email, asn: id,
                    history: [{ at: new Date().toISOString(), by: req.email, what: `Opened from GRN ${grn.no} on ASN ${id}` }] }, req.email);
                await audit(req, 'CLAIM_CREATED', cid, { amount: claim.amount, reason: 'SHORTAGE', from: id });
                outcome.claimId = cid;
            }
        }
    }
    const out = await store().entities.update('asn', id, (a) => ({ ...a, status, ...(grn ? { grn: { ...grn, outcome } } : {}), history: [...(a.history || []), { at: new Date().toISOString(), by: req.email, what: status }] }), req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, 'ASN_STATUS', id, { status, outcome: outcome?.kind });
    return { asn: out, outcome };
}));

// ---------------------------------------------------------------- retailer scorecard

// ---------------------------------------------------------------- supply protection (docs/design/SUPPLY_PROTECTION.md)
const protections = async () => ((await store().settings.get('supplyProtection')) || {}).objects || [];
/** Consumption needs ALL open orders of the material (other users' orders consume protection too), not only the user's scope. */
const allConsumption = () => cached('worklist', 60_000, false, () => sap.worklist()).then(SP.consumptionOf);
const primeProtection = async () => { SP.prime(await protections(), await allConsumption()); };

router.get('/supply-protection', handle(async (req) => {
    const [objects, lines] = await Promise.all([protections(), allConsumption()]);
    const plants = req.scope?.plants?.length ? new Set(req.scope.plants) : null;
    const mine = objects.filter((o) => !plants || plants.has(o.plant));
    return { objects: SP.overview({ objects: mine, lines }), modes: SP.MODES, buckets: SP.BUCKETS, canEdit: req.roles.has('approver') || req.roles.has('admin') };
}));
router.put('/supply-protection', handle(async (req) => { // PUT of the whole object: repeating it is harmless
    if (!req.roles.has('approver') && !req.roles.has('admin')) need(req, 'approver', 'maintain supply protection');
    const all = await protections();
    const id = str(req.body?.id, 40);
    let next;
    if (req.body?.remove) {
        if (!all.some((o) => o.id === id)) throw new NotFound('Protection not found.');
        next = all.filter((o) => o.id !== id);
    } else {
        const o = SP.validate(req.body?.object, () => crypto.randomUUID().slice(0, 12));
        if (req.scope?.plants?.length && !req.scope.plants.includes(o.plant)) throw new Forbidden('This plant is outside your scope.');
        const clash = all.find((x) => x.id !== o.id && x.material === o.material && x.plant === o.plant
            && (!x.validTo || !o.validFrom || o.validFrom <= x.validTo) && (!o.validTo || !x.validFrom || x.validFrom <= o.validTo));
        if (clash) throw new BadInput(`Material ${o.material} in plant ${o.plant} already has a protection for these dates; change that one instead.`);
        next = all.some((x) => x.id === o.id) ? all.map((x) => (x.id === o.id ? o : x)) : [...all, o].slice(0, 2000);
    }
    await store().settings.set('supplyProtection', { objects: next }, req.email);
    await audit(req, req.body?.remove ? 'SP_REMOVE' : 'SP_SAVE', id || 'new', req.body?.remove ? {} : { material: req.body?.object?.material, plant: req.body?.object?.plant, mode: req.body?.object?.mode });
    const lines = await allConsumption();
    return { objects: SP.overview({ objects: next, lines }) };
}));
/** What-if: how much of a requirement could be confirmed for a customer (used by order entry and the screen's simulator). */
router.post('/supply-protection/check', handle(async (req) => {
    const b = req.body || {};
    const r = { material: str(b.material, 18).toUpperCase(), plant: str(b.plant, 4).toUpperCase(), qty: Number(b.qty) || 0, requestedDate: str(b.requestedDate, 10),
        soldTo: str(b.soldTo, 10).toUpperCase(), customerGroup: str(b.customerGroup, 2).toUpperCase(), salesOrg: str(b.salesOrg, 4).toUpperCase(), distChannel: str(b.distChannel, 2) };
    if (!CODE.test(r.material) || !/^[0-9A-Z]{4}$/.test(r.plant) || !(r.qty > 0)) throw new BadInput('Material, plant and quantity.');
    const free = b.free !== undefined ? Number(b.free) || 0 : r.qty;
    return SP.check({ objects: await protections(), lines: await allConsumption(), req: r, free });
}));

router.get('/scorecard', handle(async (req) => {
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const terms = await retailerTerms();
    const { facts, ...sc } = await scorecardOf(req, days); // facts: only for /basis/scorecard
    return { ...sc, terms: { default: SC.termsFor(terms), customers: terms.customers || {} } };
}));
router.put('/scorecard/terms', handle(async (req) => {
    if (!req.roles.has('approver') && !req.roles.has('admin')) need(req, 'approver', 'set retailer terms');
    const customer = str(req.body?.customer, 10).toUpperCase();
    if (customer && !/^[0-9A-Z]{1,10}$/.test(customer)) throw new BadInput('Customer number.');
    const t = SC.validateTerms(req.body?.terms);
    const all = await retailerTerms();
    const next = customer ? { ...all, customers: { ...(all.customers || {}), [customer]: t } } : { ...all, default: t };
    if (customer && req.body?.remove) delete next.customers[customer];
    await store().settings.set('retailerTerms', next, req.email);
    await audit(req, 'RETAILER_TERMS', customer || 'default', t);
    return { terms: { default: SC.termsFor(next), customers: next.customers || {} } };
}));

// ---------------------------------------------------------------- money

router.get('/money/invoices', handle(async (req) => ({ invoices: (await listOf(req, 'billing')).slice(0, 2000) })));
router.get('/money/receivables', handle(async (req) => {
    const oi = await listOf(req, 'openItems');
    const today = new Date().toISOString().slice(0, 10);
    const by = new Map();
    for (const o of oi) {
        const c = by.get(o.customer) || { customer: o.customer, customerName: o.customerName, open: 0, overdue: 0, items: 0, oldestDue: o.dueDate };
        c.open += o.amount; c.items++;
        if (o.dueDate && o.dueDate < today) c.overdue += o.amount;
        if (o.dueDate && o.dueDate < c.oldestDue) c.oldestDue = o.dueDate;
        by.set(o.customer, c);
    }
    return { customers: [...by.values()].sort((a, b) => b.overdue - a.overdue || b.open - a.open), items: oi.slice(0, 5000) };
}));

/** Customer ledger in T format (statement of account) for a period; default = this financial year to date. */
router.get('/ledger/:customer', handle(async (req) => {
    const customer = str(req.params.customer, 10).toUpperCase();
    if (!/^[0-9A-Z]{1,10}$/.test(customer)) throw new BadInput('Customer number.');
    const p = LEDGER.period(req.query.from, req.query.to, new Date().toISOString().slice(0, 10));
    // a user limited to some sales organisations sees only customers they sell to there
    if (req.scope.salesOrgs?.length && !(await ordersInScope(req)).some((o) => o.soldTo === customer)) throw new NotFound('Customer not found (or outside your scope).');
    const raw = await G.sapSlot(() => sap.ledger(customer, p.from, p.to));
    if (!raw) throw new NotFound('No accounting entries for this customer.');
    return { ledger: LEDGER.shape(raw, p) };
}));

// ---------------------------------------------------------------- finished goods stock + material ledger
const STOCK = require('./stock');
const PLANT_RE = /^[0-9A-Z]{4}$/;
const MAT_RE = /^[0-9A-Z_-]{1,18}$/;
function stockPlant(req) {
    const plant = str(req.query.plant, 4).toUpperCase();
    if (!PLANT_RE.test(plant)) throw new BadInput('Choose a plant.');
    if (req.scope.plants?.length && !req.scope.plants.includes(plant)) throw new Forbidden('This plant is outside your scope.');
    return plant;
}
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Finished goods + scheme stock of one plant (batch rows and per-material totals), cached 5 min per plant. */
// Shaped once per plant and kept 5 min (stale-while-revalidate): the list, the batch pages and the Excel export all read it.
const fgShaped = (req, plant) => cached(`fgStock|${plant}`, 5 * 60_000, refreshOf(req), async () => {
    const raw = await sap.fgStock(plant);
    return raw ? STOCK.shapeStock(raw, todayIso()) : null;
});
const intQ = (v, dflt, max) => Math.min(max, Math.max(1, Number.parseInt(String(v || ''), 10) || dflt));

/** Stock of one plant: totals and one line per material (small). Batch rows come page by page from /stock/fg/batches. */
router.get('/stock/fg', handle(async (req) => {
    const plant = stockPlant(req);
    const s = await fgShaped(req, plant);
    if (!s) throw new NotFound('Stock is not available from this SAP connection.');
    const { rows, ...rest } = s;
    return { stock: { ...rest, batchCount: rows.length } };
}));

/** Batch rows of one plant, filtered and paged on the server (page size 100, max 500; all=1 for the Excel export, max 50,000). */
router.get('/stock/fg/batches', handle(async (req) => {
    const plant = stockPlant(req);
    const s = await fgShaped(req, plant);
    if (!s) throw new NotFound('Stock is not available from this SAP connection.');
    const bands = str(req.query.bands, 60).split(',').filter((b) => ['EXPIRED', 'D30', 'D60', 'D90', 'D180', 'OK', 'NONE'].includes(b));
    const type = ['FERT', 'FRT2'].includes(String(req.query.type || '')) ? String(req.query.type) : '';
    const material = str(req.query.material, 18).toUpperCase();
    const f = { q: str(req.query.q, 60), brand: str(req.query.brand, 18), type, bands, notFree: req.query.notFree === '1', held: req.query.held === '1', material: MAT_RE.test(material) ? material : '',
        sort: str(req.query.sort, 20), dir: req.query.dir === 'desc' ? 'desc' : 'asc' };
    const all = req.query.all === '1';
    const out = STOCK.pageBatches(s.rows, f, { page: intQ(req.query.page, 1, 100000), size: intQ(req.query.size, 100, 500), all });
    if (all && out.total > 50000) throw new BadInput('Too many rows for one export - narrow the filters.');
    return { asOf: s.asOf, ...out };
}));

/** Orders and deliveries holding stock of one plant + material (drill-down), with customer names. */
router.get('/stock/fg/holders', handle(async (req) => {
    const plant = stockPlant(req);
    const material = str(req.query.material, 18).toUpperCase();
    if (!MAT_RE.test(material)) throw new BadInput('Material number.');
    const rows = (await G.sapSlot(() => sap.fgHolders(plant, material))) || [];
    const names = await VH.textsFor('soldTo', [...new Set(rows.map((r) => r.Customer).filter(Boolean))]).catch(() => ({}));
    const shape = (r) => ({ document: r.Document, item: r.Item, scheduleLine: r.ScheduleLine, kind: r.DocCategory === 'J' ? 'delivery' : 'order', customer: r.Customer || '', customerName: names[r.Customer] || '',
        storageLocation: r.StorageLocation || '', batch: r.Batch || '', date: r.AvailabilityDate || null, openQty: Number(r.OpenQty) || 0, confirmedQty: Number(r.ConfirmedQty) || 0, uom: r.Uom || '' });
    const all = rows.map(shape).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return { plant, material, orders: all.filter((r) => r.kind === 'order'), deliveries: all.filter((r) => r.kind === 'delivery') };
}));

/** Material (stock) ledger in T form for a plant + material [+ storage location] [+ batch]; default = this financial year. */
router.get('/stock/ledger', handle(async (req) => {
    const plant = stockPlant(req);
    const material = str(req.query.material, 18).toUpperCase();
    if (!MAT_RE.test(material)) throw new BadInput('Choose a material.');
    const storageLocation = str(req.query.sloc, 4).toUpperCase();
    const batch = str(req.query.batch, 10).toUpperCase();
    if (storageLocation && !/^[0-9A-Z]{1,4}$/.test(storageLocation)) throw new BadInput('Storage location.');
    if (batch && !/^[0-9A-Z_-]{1,10}$/.test(batch)) throw new BadInput('Batch.');
    const p = LEDGER.period(req.query.from, req.query.to, todayIso());
    const opts = { storageLocation, batch };
    // 2 min cache per scope + period: re-opening the same ledger (or switching T / date-wise views) does not read SAP again
    const key = `stockLedger|${plant}|${material}|${storageLocation}|${batch}|${p.from}`;
    const [now, moves] = await cached(key, 2 * 60_000, refreshOf(req), () => Promise.all([sap.stockToday(plant, material, opts), sap.stockMoves(plant, material, p.from, opts)]));
    if (!moves) throw new NotFound('Material documents are not available from this SAP connection.');
    const [mat, pl, attrs] = await Promise.all([VH.textsFor('material', [material]).catch(() => ({})), VH.textsFor('plant', [plant]).catch(() => ({})),
        cached(`fgMat|${material}`, 30 * 60_000, false, () => sap.fgMat(material)).catch(() => null)]);
    const ledger = STOCK.shapeLedger({ plant, plantName: pl[plant] || now?.plantName || '', material, materialText: mat[material] || now?.materialText || '', uom: moves[0]?.Uom || now?.uom || '',
        storageLocation, batch, current: now?.qty || 0, moves, showInternal: String(req.query.internal || '') === '1' }, p);
    // lines page by page (300, max 1000); all=1 for Excel / PDF (max 50,000)
    const all = req.query.all === '1';
    if (all && ledger.statement.length > 50000) throw new BadInput('Too many lines for one export - choose a shorter period.');
    return { ledger: { ...STOCK.pageLedger(ledger, { page: intQ(req.query.page, 1, 100000), size: intQ(req.query.size, 300, 1000), all }), attrs: attrs || null } };
}));

/** Credit exposure of a customer (limit, open invoices, deliveries not billed, orders not delivered): shown before a
 *  credit block is released, so the decision is taken on the numbers (FD32 / VKM1 view). */
router.get('/credit/:customer', handle(async (req) => {
    const customer = str(req.params.customer, 10).toUpperCase();
    if (!/^[0-9A-Z]{1,10}$/.test(customer)) throw new BadInput('Customer number.');
    // scope decides who may look at the customer; the exposure itself is customer-wide, as SAP's credit check is
    if ((req.scope.salesOrgs?.length || req.scope.plants?.length) && !(await ordersInScope(req)).some((o) => o.soldTo === customer)) throw new NotFound('Customer not found (or outside your scope).');
    const [orders, deliveries, openItems, limit] = await Promise.all([listOf(req, 'orders'), listOf(req, 'deliveries'), listOf(req, 'openItems'), G.sapSlot(() => sap.creditLimit(customer))]);
    return { credit: CREDIT.exposure(customer, { limit, orders, deliveries, openItems, today: new Date().toISOString().slice(0, 10) }) };
}));

router.post('/money/receipts', handle(async (req) => idempotent(req, async () => {
    need(req, 'finance', 'upload bank receipts');
    const receipts = CASH.parseReceipts(req.body?.rows);
    const oi = await listOf(req, 'openItems');
    const existing = await store().entities.list('case', { limit: 5000 });
    const aliases = (await store().settings.get('aliases')) || {};
    const others = existing.map((c) => c.receipt);
    const created = [];
    for (const r of receipts) {
        const id = await nextId('PAY', 'receipt');
        const receipt = { ...r, id };
        const match = CASH.matchReceipt(receipt, oi, { others: [...others, ...created.map((c) => c.receipt)], aliases });
        const c = await store().entities.create('case', id, { status: 'NEW', receipt, amount: r.amount, match, slaDueAt: new Date(Date.now() + match.slaHours * 3600000).toISOString(),
            history: [{ at: new Date().toISOString(), by: req.email, what: `Matched: ${match.caseLabel} (score ${match.score})` }] }, req.email);
        created.push(c);
    }
    await audit(req, 'RECEIPTS_UPLOADED', '', { count: created.length });
    const bands = created.reduce((a, c) => ({ ...a, [c.match.band]: (a[c.match.band] || 0) + 1 }), {});
    return { count: created.length, bands, __status: 201 };
})));
router.get('/money/cases', handle(async () => ({ cases: await store().entities.list('case', { limit: 3000 }), catalogue: CASH.CASES })));
router.post('/money/cases/:id/action', handle(async (req) => {
    need(req, 'finance', 'work on payments');
    const id = idOf(req.params.id);
    const action = str(req.body?.action, 20);
    const at = new Date().toISOString();
    const out = await store().entities.update('case', id, (c) => {
        const h = (what) => [...(c.history || []), { at, by: req.email, what }];
        if (action === 'propose') {
            if (c.match?.hardBlock) throw Object.assign(new Error('Possible duplicate - this cannot be proposed. Check with the bank first.'), { status: 409 });
            if (!['NEW', 'ASSIGNED'].includes(c.status)) throw Object.assign(new Error('Already proposed.'), { status: 409 });
            const invoices = (Array.isArray(req.body.invoices) ? req.body.invoices : c.match?.best?.invoices || []).map(String).filter((x) => /^\d{1,10}$/.test(x)).slice(0, 100);
            if (!invoices.length) throw new BadInput('Choose the invoices this payment clears.');
            return { ...c, status: 'PROPOSED', proposedBy: req.email, proposal: { invoices, note: str(req.body.note, 300) }, history: h(`Proposed: ${invoices.join(', ')}`) };
        }
        if (action === 'approve' || action === 'reject') {
            if (c.status !== 'PROPOSED') throw Object.assign(new Error('Nothing proposed yet.'), { status: 409 });
            if (c.proposedBy === req.email) throw new Forbidden('Someone else must approve your proposal (four-eyes rule).');
            const note = action === 'reject' ? reasonOf(req.body.note) : str(req.body.note, 300);
            return { ...c, status: action === 'approve' ? 'APPROVED' : 'NEW', approvedBy: action === 'approve' ? req.email : undefined, history: h(`${action === 'approve' ? 'Approved - ready for posting in SAP (F-28)' : `Sent back: ${note}`}`) };
        }
        if (action === 'posted') {
            if (c.status !== 'APPROVED') throw Object.assign(new Error('Approve it first.'), { status: 409 });
            const ref = str(req.body.reference, 10);
            if (!/^\d{10}$/.test(ref)) throw new BadInput('SAP clearing document: 10 digits.');
            return { ...c, status: 'POSTED', postingRef: ref, history: h(`Posted in SAP: ${ref}`) };
        }
        throw new BadInput('Unknown action.');
    }, req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, `CASH_${action.toUpperCase()}`, id, {});
    return { case: out };
}));

router.get('/money/claims', handle(async () => {
    const claims = await store().entities.list('claim', { limit: 3000 });
    const names = await VH.textsFor('soldTo', claims.map((c) => c.customer)).catch(() => ({}));
    return { claims: claims.map((c) => ({ ...c, customerName: names[c.customer] || '' })), reasons: CASH.CLAIM_REASONS };
}));
router.post('/money/claims', handle(async (req) => idempotent(req, async () => {
    need(req, 'finance', 'record claims');
    const oi = await listOf(req, 'openItems');
    const claim = CASH.validateClaim(req.body, oi);
    const contest = SC.contestable(claim, SC.orderFacts(await ordersInScope(req), await deliveries(req)));
    if (contest) { claim.flags.push('CONTESTABLE'); claim.contest = contest; }
    const dup = (await store().entities.list('claim', { limit: 5000 })).find((c) => c.customer === claim.customer && c.customerRef.toUpperCase() === claim.customerRef.toUpperCase() && c.status !== 'REJECTED');
    if (dup) throw Object.assign(new Error(`This retailer reference is already claim ${dup.id}.`), { status: 409 });
    const id = await nextId('CLM', 'claim');
    const out = await store().entities.create('claim', id, { ...claim, status: 'OPEN', owner: req.email, history: [{ at: new Date().toISOString(), by: req.email, what: 'Recorded' }] }, req.email);
    await audit(req, 'CLAIM_CREATED', id, { amount: claim.amount, reason: claim.reason });
    return { claim: out, __status: 201 };
})));
router.post('/money/claims/:id/action', handle(async (req) => {
    need(req, 'finance', 'work on claims');
    const id = idOf(req.params.id);
    const action = str(req.body?.action, 20);
    const out = await store().entities.update('claim', id, (c) => {
        const h = (what) => [...(c.history || []), { at: new Date().toISOString(), by: req.email, what }];
        if (action === 'evidence') {
            const name = str(req.body.name, 80);
            return { ...c, evidence: c.evidence.map((e) => (e.name === name ? { ...e, provided: !!req.body.provided } : e)), history: h(`Evidence ${name}: ${req.body.provided ? 'received' : 'removed'}`) };
        }
        if (action === 'accept' || action === 'reject') {
            if (!['OPEN'].includes(c.status)) throw Object.assign(new Error('Claim is closed.'), { status: 409 });
            if (c.createdBy === req.email) throw new Forbidden('Someone else must decide your claim (four-eyes rule).');
            const note = reasonOf(req.body.note);
            if (action === 'accept' && c.evidence.some((e) => !e.provided)) throw new BadInput('Tick all evidence first.');
            const amt = action === 'accept' ? Math.min(c.amount, Math.max(0, Number(req.body.acceptedAmount) || c.amount)) : 0;
            return { ...c, status: action === 'accept' ? 'ACCEPTED' : 'REJECTED', acceptedAmount: amt, history: h(`${action === 'accept' ? `Accepted Rs ${amt} - raise credit note in SAP` : 'Rejected'}: ${note}`) };
        }
        throw new BadInput('Unknown action.');
    }, req.email, req.body?.version);
    if (!out) throw new NotFound();
    await audit(req, `CLAIM_${action.toUpperCase()}`, id, {});
    return { claim: out };
}));

// ---------------------------------------------------------------- single SAP documents: "Check in SAP" (test run) then create / change / reverse

/** Who created a document in this app (audit), for maker-checker on approvals. */
async function creatorOf(no) {
    const rows = await store().audit.list({ object: String(no), limit: 50 }).catch(() => []);
    return rows.find((a) => /^DOC_(CREATE_MEMO|CREATE_SO|CREATE_STO)$/.test(a.action))?.actor || null;
}

router.post('/documents/:action', handle(async (req) => idempotent(req, async () => {
    const action = str(req.params.action, 24).toUpperCase().replace(/-/g, '_');
    const def = DOCS.ACTIONS[action];
    if (!def) throw new BadInput('Unknown SAP action.');
    const testRun = req.body?.testRun === true;
    const [doc0] = DOCS.validate(action, [{ ...(req.body?.doc || {}), ref: '1' }], req.scope);
    // approvals only (billing block / credit release) are finance's; every other order change is the operator's
    const approvalOnly = action === 'CHANGE_SO' && !doc0.items.length && !doc0.addItems.length && ['customerPo', 'poValidTo', 'deliveryBlock'].every((k) => doc0[k] === undefined)
        && (doc0.billingBlock !== undefined || doc0.releaseCredit);
    if (approvalOnly) need(req, 'finance', 'approve memo requests or release credit');
    else if (action === 'CREATE_BILLING' && req.roles.has('operator')) need(req, 'operator', def.label.toLowerCase());
    else need(req, def.role, def.label.toLowerCase());
    let doc = doc0;
    // approval of a memo request = releasing its billing block: finance, and never the person who created it
    if (action === 'CHANGE_SO' && doc.billingBlock === '') {
        const sd = await G.sapSlot(() => sap.document('salesDocument', doc.salesOrder));
        if (sd && sd.category && sd.category !== 'ORDER') {
            need(req, 'finance', 'approve credit / debit memo requests');
            if ((await creatorOf(doc.salesOrder)) === req.email) throw new Forbidden('You created this request - a second person must approve it (four-eyes).');
        }
    }
    if (action === 'CHANGE_SO' && doc.releaseCredit) need(req, 'finance', 'release a credit block');
    if (['CREATE_STO', 'CREATE_MEMO'].includes(action)) doc = { ...doc, user: req.email };
    let held = []; let notes = {};
    if (action === 'CREATE_DELIVERY') {
        const r = await applyStockRules(req, [doc]);
        held = r.held; notes = r.notes;
        if (!r.send.length) return { testRun, result: { ...held[0], ref: '1' } };
        doc = r.send[0];
    }
    const [result] = await DOCS.runChunks(action, [doc], { user: req.email, testRun, requestId: `${testRun ? 'CHK' : 'DOC'}-${crypto.randomUUID().slice(0, 12)}` });
    const out = notes[doc.ref] ? { ...result, stockRules: notes[doc.ref] } : result;
    if (!testRun) {
        forget();
        const no = out[def.no] || doc.salesOrder || doc.delivery || doc.billingDoc || doc.po || '';
        await audit(req, `DOC_${action}`, String(no || '-'), { ok: !!out.ok, reason: doc.reason || undefined, messages: (out.messages || []).slice(0, 5).map((m) => m.text) });
        if (action === 'STO_RECEIVE' && out.ok && out.transitLoss > 0) {
            const id = await nextId('TSK', 'task');
            await store().entities.create('task', id, { status: 'OPEN', type: 'STO_TRANSIT_LOSS', title: `Transit loss ${out.transitLoss} (STO unit) on STO ${doc.po}`, ref: doc.po, role: 'finance' }, req.email);
        }
    }
    return { testRun, result: out };
})));

router.get('/documents/:kind/:no', handle(async (req) => {
    const kind = { sales: 'salesDocument', delivery: 'delivery', billing: 'billing' }[str(req.params.kind, 12)];
    const no = str(req.params.no, 10);
    if (!kind || !/^\d{1,10}$/.test(no)) throw new NotFound();
    const d = await G.sapSlot(() => sap.document(kind, no));
    if (!d || !inScope(req, { salesOrg: d.salesOrg, plant: d.plant || d.plants?.[0] })) throw new NotFound('Document not found (or outside your scope).');
    const extra = {};
    if (kind === 'delivery') {
        const asn = (await store().entities.list('asn', { limit: 5000 })).find((a) => a.delivery === no && a.status !== 'CANCELLED');
        extra.asn = asn ? { id: asn.id, status: asn.status, appointmentAt: asn.appointmentAt, grn: asn.grn || null } : null;
    }
    if (kind === 'salesDocument') extra.createdInApp = await creatorOf(no);
    return { document: { ...d, ...extra }, kind: str(req.params.kind, 12) };
}));

/** Return with reference to an invoice: the invoice items, what was already returned and what can still be returned. */
router.get('/returns/invoice/:no', handle(async (req) => {
    const no = str(req.params.no, 10);
    if (!/^\d{1,10}$/.test(no)) throw new NotFound();
    const inv = await G.sapSlot(() => sap.returnable(no));
    if (!inv || !inScope(req, { salesOrg: inv.salesOrg, plant: inv.lines[0]?.plant })) throw new NotFound('Invoice not found (or outside your scope).');
    return { invoice: inv };
}));

/** Sales documents of one category (credit / debit memo requests, returns) or all. */
router.get('/sales-documents', handle(async (req) => {
    const cat = str(req.query.category, 12);
    const rows = (await ordersInScope(req)).filter((o) => (!cat ? true : cat === 'MEMO' ? o.category && o.category !== 'ORDER' : o.category === cat));
    rows.sort((a, b) => String(b.createdOn).localeCompare(String(a.createdOn)) || String(b.salesOrder).localeCompare(String(a.salesOrder)));
    return { documents: rows.slice(0, 2000), total: rows.length };
}));

// ---------------------------------------------------------------- stock transport orders

const stosOf = (req, refresh) => cached('stos', 60_000, refresh, () => sap.stos()).then((rows) => rows.filter((t) => !req.scope.plants?.length || req.scope.plants.includes(t.supplyingPlant) || req.scope.plants.includes(t.receivingPlant)));
router.get('/sto', handle(async (req) => ({ stos: await stosOf(req, refreshOf(req)) })));
router.get('/sto/lanes', handle(async () => ({ lanes: await cached('stoLanes', 6 * 3600_000, false, () => sap.stoLanes()) })));
router.get('/sto/proposals', handle(async (req) => ({ proposals: (await cached('stoProposals', 60_000, refreshOf(req), () => sap.stoProposals()))
    .filter((p) => !req.scope.plants?.length || req.scope.plants.includes(p.receivingPlant) || req.scope.plants.includes(p.supplyingPlant)) })));
router.get('/sto/:po', handle(async (req) => {
    const po = str(req.params.po, 10);
    const t = (await stosOf(req, false)).find((x) => x.po === po);
    if (!t) throw new NotFound('Stock transport order not found (or outside your plants).');
    return { sto: t, history: await store().audit.list({ object: po, limit: 50 }).catch(() => []) };
}));

// ---------------------------------------------------------------- my work: the step waiting for my role

router.get('/tasks', handle(async (req) => {
    const out = [];
    const has = (r) => req.roles.has(r) || req.roles.has('admin');
    const [orders, stos, runs, tasks] = await Promise.all([ordersInScope(req), stosOf(req, false), store().entities.list('run', { status: ['PENDING_APPROVAL', 'APPROVED'], limit: 200 }), store().entities.list('task', { status: ['OPEN'], limit: 500 })]);
    if (has('finance')) {
        for (const m of orders.filter((o) => o.category && o.category !== 'ORDER' && o.status === 'APPROVAL')) {
            const by = await creatorOf(m.salesOrder);
            if (by !== req.email) out.push({ id: `memo-${m.salesOrder}`, type: 'MEMO_APPROVAL', title: `Approve ${m.category === 'DEBIT_REQ' ? 'debit' : 'credit'} memo request ${m.salesOrder}`, detail: `${m.soldToName} · ${Math.round(m.netValue).toLocaleString('en-IN')} INR`, to: 'billing', query: { tab: 'memos', doc: m.salesOrder } });
        }
        for (const m of orders.filter((o) => o.category && o.category !== 'ORDER' && o.status === 'RELEASED')) out.push({ id: `memobill-${m.salesOrder}`, type: 'MEMO_BILLING', title: `Bill approved ${m.category === 'DEBIT_REQ' ? 'debit' : 'credit'} memo ${m.salesOrder}`, detail: m.soldToName, to: 'billing', query: { tab: 'memos', doc: m.salesOrder } });
        for (const o of orders.filter((x) => x.category === 'ORDER' && x.creditBlocked && x.status !== 'DELIVERED')) out.push({ id: `credit-${o.salesOrder}`, type: 'CREDIT_RELEASE', title: `Order ${o.salesOrder} is blocked for credit`, detail: o.soldToName, to: 'sales-orders', query: { filter: 'blocked', doc: o.salesOrder } });
    }
    if (has('approver')) for (const r of runs.filter((x) => x.status === 'PENDING_APPROVAL' && x.createdBy !== req.email)) out.push({ id: `run-${r.id}`, type: 'BOP_APPROVAL', title: `Approve backorder run ${r.id}`, detail: r.variantName || '', to: 'bop', query: { tab: 'plans' } });
    if (has('operator')) {
        for (const r of runs.filter((x) => x.status === 'APPROVED')) out.push({ id: `apply-${r.id}`, type: 'BOP_APPLY', title: `Send approved run ${r.id} to SAP`, detail: r.variantName || '', to: 'bop', query: { tab: 'plans' } });
        for (const t of stos) {
            const next = t.steps.find((s) => s.state === 'active');
            if (next && t.status !== 'DELETED') out.push({ id: `sto-${t.po}`, type: 'STO_STEP', title: `STO ${t.po}: ${next.label}`, detail: `plant ${t.supplyingPlant} to ${t.receivingPlant}${t.late ? ' · LATE' : ''}`, to: 'stock-transfers', query: { tab: 'orders', doc: t.po }, late: t.late });
        }
    }
    const b2b = await b2bView(req).catch(() => []);
    if (has('approver')) for (const p of b2b) for (const l of p.lines.filter((x) => x.queueState === 'WAITING_APPROVAL')) {
        const n = l.notes.find((x) => x.type === 'ACCEPT_PO_PRICE' && x.status === 'PENDING');
        if (n && n.by !== req.email) out.push({ id: `b2bprice-${p.poNo}-${l.poItem}`, type: 'B2B_PRICE_APPROVAL', title: `Approve PO price for ${p.poNo} item ${l.poItem}`, detail: `${p.soldToName} · ${l.materialText || l.material} · asked by ${n.by}`, to: 'retailer-pos', query: { tab: 'price', po: p.poNo } });
    }
    if (has('operator')) {
        const c = b2bCounts(b2b);
        if (c.price) out.push({ id: 'b2b-price', type: 'B2B_QUEUE', title: `${c.price} retailer PO line${c.price > 1 ? 's' : ''} rejected for price - decide`, detail: 'Accept the PO price (needs approval), keep the rejection or ask the retailer to amend', to: 'retailer-pos', query: { tab: 'price' } });
        if (c.stock) out.push({ id: 'b2b-stock', type: 'B2B_QUEUE', title: `${c.stock} retailer PO line${c.stock > 1 ? 's' : ''} without stock at the PO MRP or fresh enough`, detail: 'Pick a substitute with the same MRP', to: 'retailer-pos', query: { tab: 'stock' } });
        if (c.mapping) out.push({ id: 'b2b-map', type: 'B2B_QUEUE', title: `${c.mapping} retailer article${c.mapping > 1 ? 's are' : ' is'} not mapped to an SAP material`, detail: 'Map the article, then the line joins the order', to: 'retailer-pos', query: { tab: 'mapping' } });
    }
    for (const t of tasks.filter((x) => !x.role || has(x.role))) out.push({ id: t.id, type: t.type, title: t.title, detail: t.ref || '', to: t.type === 'STO_TRANSIT_LOSS' ? 'claims' : 'overview', query: {} });
    return { tasks: out };
}));

// ---------------------------------------------------------------- overview dashboard (process step board + KPI tiles, each drills down)

/** Overview figures, and the sets of documents each KPI is calculated from (its basis: /basis/overview/:id). */
async function overviewOf(req) {
    const refresh = refreshOf(req);
    const [orders, wl, dl, billing, oi, stos, asns, cases, claims, pos] = await Promise.all([ordersInScope(req), worklist(req), deliveries(req), listOf(req, 'billing'), listOf(req, 'openItems'),
        stosOf(req, refresh), store().entities.list('asn', { limit: 5000 }), store().entities.list('case', { limit: 5000 }), store().entities.list('claim', { limit: 5000 }), store().entities.list('po', { status: ['READY', 'ERROR'], limit: 2000 })]);
    const today = new Date().toISOString().slice(0, 10);
    const in2 = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const month = today.slice(0, 8) + '01';
    const open = orders.filter((o) => o.category === 'ORDER' && o.status !== 'DELIVERED');
    const backorderValue = wl.reduce((a, l) => a + Math.max(0, l.requestedQty - l.confirmedQty) * (l.unitPrice || 0), 0);
    const stuck = open.filter((o) => o.creditBlocked || o.deliveryBlock);
    const expiring = [...new Set(wl.filter((l) => l.poValidTo && l.poValidTo >= today && l.poValidTo <= in2 && l.requestedQty > l.deliveredQty).map((l) => l.salesOrder))];
    const ready = DOCS.deliverable(wl);
    const giPending = dl.filter((d) => !d.goodsIssued);
    const toBill = dl.filter((d) => d.goodsIssued && !d.billed);
    const asnByDl = new Set(asns.filter((a) => a.status !== 'CANCELLED').map((a) => a.delivery));
    const asnPending = dl.filter((d) => d.goodsIssued && !asnByDl.has(d.delivery) && d.goodsIssueDate && d.goodsIssueDate >= new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10));
    const invoiced = billing.filter((b) => b.billingDate >= month && !b.cancelled && ['ZBI1', 'F2'].includes(b.billingType));
    const overdue = oi.filter((o) => o.dueDate && o.dueDate < today && o.amount > 0);
    const unapplied = cases.filter((c) => !['APPLIED', 'POSTED', 'CLOSED', 'REJECTED'].includes(c.status));
    const openClaims = claims.filter((c) => !['SETTLED', 'REJECTED', 'CLOSED', 'RECOVERED'].includes(c.status));
    const inTransit = stos.filter((t) => ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(t.status));
    const ewbPending = stos.filter((t) => t.ewbStatus === 'PENDING' && t.giDoc);
    const irnPending = billing.filter((b) => !b.cancelled && b.billingType !== 'S1' && !b.irn);
    const score = await scorecardOf(req, 30).catch(() => null);
    const sum = (rows, f) => rows.reduce((a, r) => a + (Number(f(r)) || 0), 0);
    const rupees = (v) => (Math.abs(v) >= 1e7 ? `₹${(v / 1e7).toFixed(2)} Cr` : Math.abs(v) >= 1e5 ? `₹${(v / 1e5).toFixed(1)} L` : `₹${Math.round(v).toLocaleString('en-IN')}`);
    const k = (id, label, value, type, sub, to, query, tone, formula) => ({ id, label, value: Math.round(value * 100) / 100, type, sub, to, query, tone, formula });
    const kpis = [
        k('orderBook', 'Order book', sum(open, (o) => o.netValue), 'money', `${open.length} open orders`, 'sales-orders', { filter: 'open' }, 'accent', 'Net value of sales orders not fully delivered'),
        k('backorder', 'Backorder value', backorderValue, 'money', `${wl.filter((l) => l.requestedQty > l.confirmedQty).length} lines short`, 'bop', { tab: 'plans' }, backorderValue > 0 ? 'warn' : 'good', '(Ordered - confirmed) x price on open lines'),
        k('stuck', 'Stuck orders', stuck.length, 'num', `${expiring.length} POs expire within 2 days`, 'sales-orders', { filter: 'blocked' }, stuck.length ? 'bad' : 'good', 'Orders on credit or delivery block'),
        k('fill', 'Case fill rate (30 d)', score?.overall?.fillRate ?? 0, 'pct', `Line fill ${score?.overall?.lineFillRate ?? 0}% · OTIF ${score?.overall?.otifPct ?? 0}%`, 'scorecard', {}, (score?.overall?.fillRate ?? 100) >= 95 ? 'good' : 'warn', 'Case fill = cases delivered / cases on the PO; line fill = PO lines delivered in full / PO lines. Rejected lines count as not delivered. Orders due in the last 30 days'),
        k('invoiced', 'Invoiced this month', sum(invoiced, (b) => b.netValue), 'money', `${invoiced.length} invoices`, 'billing', { tab: 'register' }, 'accent', 'Net value of invoices dated this month, cancellations excluded'),
        k('overdue', 'Overdue receivables', sum(overdue, (o) => o.amount), 'money', `of ${rupees(sum(oi, (o) => o.amount))} open`, 'receivables', {}, overdue.length ? 'bad' : 'good', 'Open items past their due date'),
        k('unapplied', 'Cash to apply', sum(unapplied, (c) => c.amount), 'money', `${unapplied.length} receipts`, 'cash-application', {}, unapplied.length ? 'warn' : 'good', 'Bank receipts not yet applied to invoices'),
        k('claims', 'Open deductions', sum(openClaims, (c) => c.amount), 'money', `${openClaims.length} claims`, 'claims', {}, openClaims.length ? 'warn' : 'good', 'Retailer debit notes not settled'),
        k('transit', 'Stock in transit', sum(inTransit, (t) => t.items.reduce((a, i) => a + i.inTransit * i.transferPrice, 0)), 'money', `${inTransit.length} STOs · ${inTransit.filter((t) => t.late).length} late`, 'stock-transfers', { tab: 'orders', status: 'IN_TRANSIT' }, inTransit.some((t) => t.late) ? 'warn' : 'accent', 'Transfer value issued and not yet received'),
        k('compliance', 'IRN / e-way bill pending', irnPending.length + ewbPending.length, 'num', `${irnPending.length} IRN · ${ewbPending.length} e-way bill`, 'reports', { id: 'billing-register' }, irnPending.length + ewbPending.length ? 'bad' : 'good', 'Invoices without IRN; shipped STOs without e-way bill'),
    ];
    const b2b = await b2bView(req).catch(() => []);
    const bc = b2bCounts(b2b);
    const steps = [
        { id: 'edi', label: 'Retailer POs: exceptions', count: bc.price + bc.stock + bc.mapping + bc.blocked, errors: bc.waiting, errorsLabel: 'waiting for the next run', to: 'retailer-pos', query: {} },
        { id: 'pos', label: 'Uploaded POs to convert', count: pos.filter((p) => p.status === 'READY').length, errors: pos.filter((p) => p.status === 'ERROR').length, to: 'customer-pos', query: {} },
        { id: 'short', label: 'Lines waiting for stock', count: wl.filter((l) => l.requestedQty > l.confirmedQty).length, to: 'bop', query: { tab: 'plans' } },
        { id: 'deliver', label: 'Ready to deliver', count: ready.reduce((a, g) => a + g.lines.length, 0), to: 'deliveries', query: { tab: 'ready' } },
        { id: 'gi', label: 'Goods issue pending', count: giPending.length, to: 'deliveries', query: { tab: 'gi' } },
        { id: 'asn', label: 'ASN to send', count: asnPending.length, to: 'asn', query: {} },
        { id: 'bill', label: 'To invoice', count: toBill.length, to: 'billing', query: { tab: 'invoice' } },
        { id: 'cash', label: 'Cash to apply', count: unapplied.length, to: 'cash-application', query: {} },
    ];
    const watch = [
        ...stuck.slice(0, 5).map((o) => ({ kind: o.creditBlocked ? 'Credit block' : 'Delivery block', tone: 'bad', title: `Order ${o.salesOrder} · ${o.soldToName} (${o.soldTo})`, detail: `${rupees(o.netValue)} on hold`, to: 'sales-orders', query: { doc: o.salesOrder } })),
        ...expiring.slice(0, 5).map((so) => ({ kind: 'PO expiring', tone: 'warn', title: `Order ${so}`, detail: 'Customer PO expires within 2 days - deliver or ask for an extension', to: 'sales-orders', query: { doc: so } })),
        ...inTransit.filter((t) => t.late).slice(0, 5).map((t) => ({ kind: 'STO late', tone: 'warn', title: `STO ${t.po} · plant ${t.supplyingPlant} to ${t.receivingPlant}`, detail: `Expected ${t.dueDate}`, to: 'stock-transfers', query: { tab: 'orders', doc: t.po } })),
        ...ewbPending.slice(0, 5).map((t) => ({ kind: 'E-way bill', tone: 'bad', title: `STO ${t.po}`, detail: 'Goods issued without e-way bill - create the STO tax invoice', to: 'stock-transfers', query: { tab: 'orders', doc: t.po } })),
    ];
    const days14 = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
    const trend = days14.map((d) => ({ day: d, ordered: Math.round(sum(orders.filter((o) => o.category === 'ORDER' && o.createdOn === d), (o) => o.netValue)), invoiced: Math.round(sum(billing.filter((b) => b.billingDate === d && !b.cancelled && b.billingType !== 'S1'), (b) => b.netValue)) }));
    const buckets = [['Not due', -1e9, 0], ['1-30', 1, 30], ['31-60', 31, 60], ['61-90', 61, 90], ['90+', 91, 1e9]].map(([label, lo, hi]) => ({ label,
        value: Math.round(sum(oi.filter((o) => { const dd = o.dueDate ? Math.round((Date.parse(today) - Date.parse(o.dueDate)) / 86400000) : 0; return dd >= lo && dd <= hi; }), (o) => o.amount)) }));
    const byCust = new Map();
    for (const o of open) byCust.set(o.soldTo, { key: o.soldTo, label: o.soldToName, value: (byCust.get(o.soldTo)?.value || 0) + o.netValue });
    const body = { kpis: kpis.map((x) => ({ ...x, basis: true })), steps, watch, trend, ageing: buckets, topCustomers: [...byCust.values()].sort((a, b) => b.value - a.value).slice(0, 8).map((x) => ({ ...x, value: Math.round(x.value) })),
        service: (score?.rows || []).map((r) => ({ key: r.soldTo, label: r.soldToName, fillRate: r.fillRate, otif: r.otifPct, target: r.targets?.otif })), system: sap.systemLabel(), demo: sap.isMock() };
    return { body, sets: { kpis, open, wl, stuck, invoiced, overdue, oi, unapplied, openClaims, inTransit, irnPending, ewbPending, score, today, month } };
}
router.get('/overview', handle(async (req) => (await overviewOf(req)).body));

// ---------------------------------------------------------------- basis: how a figure is calculated, and from which documents
router.get('/basis/overview/:id', handle(async (req) => {
    const id = str(req.params.id, 30);
    if (!BASIS.OVERVIEW.includes(id)) throw new NotFound('No such figure.');
    const { sets } = await overviewOf(req);
    return { basis: BASIS.overview(id, sets) };
}));
router.get('/basis/scorecard', handle(async (req) => {
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const metric = str(req.query.metric, 20);
    if (!BASIS.SCORE.includes(metric)) throw new BadInput('Metric.');
    const soldTo = str(req.query.soldTo, 10).toUpperCase();
    const shipTo = str(req.query.shipTo, 10).toUpperCase();
    if ((soldTo && !/^[0-9A-Z]{1,10}$/.test(soldTo)) || (shipTo && !/^[0-9A-Z]{1,10}$/.test(shipTo))) throw new BadInput('Customer number.');
    const [sc, asns] = await Promise.all([scorecardOf(req, days), store().entities.list('asn', { limit: 5000 })]);
    return { basis: BASIS.scorecard(sc, asns, { metric, soldTo, shipTo }) };
}));

// ---------------------------------------------------------------- reports

router.get('/reports', handle(async () => ({ reports: REP.catalogue() })));
router.get('/reports/:id', handle(async (req) => {
    const id = str(req.params.id, 40);
    if (!REP.REPORTS.some((r) => r.id === id && !r.screen)) throw new NotFound('Report not found.');
    if (['bop-runs', 'po-exceptions'].includes(id)) need(req, 'operator', 'see this report');
    const [orders, wl, dl, billing, oi, stos, lanes, asns, cases, claims, runs, pos] = await Promise.all([ordersInScope(req), worklist(req), deliveries(req), listOf(req, 'billing'), listOf(req, 'openItems'),
        stosOf(req, false), cached('stoLanes', 6 * 3600_000, false, () => sap.stoLanes()), store().entities.list('asn', { limit: 5000 }), store().entities.list('case', { limit: 5000 }),
        store().entities.list('claim', { limit: 5000 }), store().entities.list('run', { limit: 500 }), store().entities.list('po', { limit: 5000 })]);
    const plants = await VH.textsFor('plant', [...new Set(lanes.flatMap((l) => [l.supplyingPlant, l.receivingPlant]))]).catch(() => ({}));
    const custNames = await VH.textsFor('soldTo', [...new Set([...claims.map((c) => c.customer), ...oi.map((o) => o.customer)])]).catch(() => ({}));
    const score = id === 'fill-rate' ? await scorecardOf(req, 30).catch(() => null) : null;
    const ctx = { today: new Date().toISOString().slice(0, 10), orders, deliveries: dl, billing: billing.map((b) => ({ ...b, soldToName: b.soldToName || custNames[b.soldTo] || '' })),
        openItems: oi.map((o) => ({ ...o, customerName: o.customerName || custNames[o.customer] || '' })), stos, lanes, asns: asns.filter((a) => inScope(req, a)), cases,
        claims: claims.map((c) => ({ ...c, customerName: custNames[c.customer] || '' })), runs, pos, scorecard: score?.rows || [], b2b: id === 'po-conversion' ? await b2bView(req).catch(() => []) : [],
        poValid: new Map(wl.filter((l) => l.poValidTo).map((l) => [l.salesOrder, l.poValidTo])), plantName: (p) => (plants[p] ? `${plants[p]} (${p})` : p) };
    const f = { from: /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from)) ? String(req.query.from) : '', to: /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.to)) ? String(req.query.to) : '',
        q: str(req.query.q, 40), customer: CODE.test(str(req.query.customer, 18)) ? str(req.query.customer, 18) : '', plant: CODE.test(str(req.query.plant, 10)) ? str(req.query.plant, 10) : '' };
    return { report: REP.run(id, ctx, f) };
}));

// ---------------------------------------------------------------- admin

const adminOnly = (req) => need(req, 'admin', 'manage the app');
router.get('/admin/members', handle(async (req) => { adminOnly(req); return { members: await store().members.list(), roles: ROLES }; }));
router.put('/admin/members', handle(async (req) => {
    adminOnly(req);
    const email = str(req.body?.email, 120).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) throw new BadInput('Email address.');
    const roles = [...new Set((Array.isArray(req.body.roles) ? req.body.roles : []).filter((r) => ROLES.includes(r)))];
    const codes = (v) => [...new Set((Array.isArray(v) ? v : []).map((x) => str(x, 10)).filter((x) => /^[A-Za-z0-9]{1,10}$/.test(x)))].slice(0, 100);
    const scope = { salesOrgs: codes(req.body.scope?.salesOrgs), plants: codes(req.body.scope?.plants) };
    await store().members.set(email, roles, scope, req.email);
    await audit(req, 'MEMBER_SET', email, { roles, scope });
    return { ok: true };
}));
router.get('/admin/audit', handle(async (req) => {
    adminOnly(req);
    if (String(req.query.verify) === '1') return { verify: await store().audit.verify() };
    return { entries: await store().audit.list({ object: str(req.query.object, 60) || undefined, limit: 300 }) };
}));
router.get('/admin/sap-mode', handle(async (req) => {
    adminOnly(req);
    const saved = await store().settings.get('sapMode');
    return { checkOnly: await checkOnly(), changedBy: saved?.by || null, changedAt: saved?.at || null, reason: saved?.reason || '' };
}));
router.put('/admin/sap-mode', handle(async (req) => {
    adminOnly(req);
    if (typeof req.body?.checkOnly !== 'boolean') throw new BadInput('checkOnly must be true or false.');
    const reason = reasonOf(req.body.reason, 5);
    await store().settings.set('sapMode', { checkOnly: req.body.checkOnly, reason, by: req.email, at: new Date().toISOString() }, req.email);
    checkOnlyCache = { at: 0, v: false };
    await audit(req, req.body.checkOnly ? 'CHECK_ONLY_ON' : 'CHECK_ONLY_OFF', 'sap-mode', { reason });
    return { checkOnly: await checkOnly() };
}));
router.get('/admin/health', handle(async (req) => {
    adminOnly(req);
    return { system: sap.systemLabel(), source: sap.source(), writes: sap.config().writes, sap: G.sapStats(), sapBreaker: sap.breakerState(), store: store().kind, cache: cache.size };
}));

router.use((req, res) => res.status(404).json({ success: false, error: 'Not found.' }));
router.use(G.errorHandler);

module.exports = router;
module.exports._test = { setGrant: (fn) => { grantOf = fn; }, setDomains: (d) => { allowedDomains = d; }, forget };
