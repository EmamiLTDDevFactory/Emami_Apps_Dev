// MT Command Centre: engine + API end to end on the mock SAP and the in-memory store.
// No database, no SAP. Run: node --test backend/mtCommandCentre/tests/
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'test-secret-mt-command-centre';
for (const k of ['MTCC_SAP_ODATA_BASE', 'O2C_SAP_BASE', 'O2C_SAP_USER', 'MTCC_SOURCE', 'MTCC_DEMO_SEED']) delete process.env[k];
process.env.MTCC_STORE = 'memory';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const BOP = require('../bop');
const CASH = require('../cash');
const DOCS = require('../docs');
const sap = require('../sap');
const mock = require('../mock');
const G = require('../guard');
const router = require('..');

const token = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const USERS = { 'admin@x.in': 'Admin', 'op@x.in': 'User', 'ap@x.in': 'User', 'fin@x.in': 'User', 'fin2@x.in': 'User', 'view@x.in': 'User' };
router._test.setGrant(async (e) => USERS[e] || null);
router._test.setDomains(["x.in"]);

async function server() {
    const app = express();
    app.use('/api', router);
    const s = await new Promise((resolve) => { const x = http.createServer(app).listen(0, () => resolve(x)); });
    const base = `http://127.0.0.1:${s.address().port}/api`;
    let n = 0;
    const call = async (method, path, email, body, key) => {
        const r = await fetch(base + path, { method, headers: { ...(email ? { Authorization: `Bearer ${token(email)}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...(key !== false && method === 'POST' ? { 'Idempotency-Key': key || `test-key-${++n}-${Date.now()}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
    };
    return { s, call };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- engine

const seg = (name, groups, sort = []) => BOP.validateSegment({ name, groups, sort });
function line(o) {
    return { salesOrder: o.so, item: '000010', scheduleLine: '0001', plant: '2102', material: 'F1', materialText: 'M', soldTo: o.c, customerGroup: o.g, requestedQty: o.q,
        confirmedQty: o.conf, deliveredQty: 0, pickedQty: o.picked || 0, requestedDate: '2026-12-22', confirmedDate: o.conf ? '2026-12-22' : null, createdOn: '2026-12-17',
        unitPrice: 100, casePack: 1, etag: `e${o.so}`, deliveryBlock: o.block || '', creditBlocked: !!o.credit, promotion: !!o.promo };
}

test('BOP engine: worked example - key accounts win, cash & carry fills, never above supply, invariants hold', () => {
    const segs = { A: seg('Key', [[{ field: 'customerGroup', op: 'in', values: ['Z1'] }]]), B: seg('Regional', [[{ field: 'customerGroup', op: 'in', values: ['Z2'] }]]), C: seg('C&C', [[{ field: 'customerGroup', op: 'in', values: ['Z3'] }]]) };
    const variant = BOP.validateVariant({ name: 'Test', steps: [{ segmentId: 'A', strategy: 'WIN' }, { segmentId: 'B', strategy: 'REDISTRIBUTE' }, { segmentId: 'C', strategy: 'LOSE' }], settings: { fairnessCapPct: 20 } }, new Set(['A', 'B', 'C']));
    const lines = [line({ so: '1', c: 'R', g: 'Z1', q: 400, conf: 300 }), line({ so: '2', c: 'D', g: 'Z1', q: 250, conf: 200 }), line({ so: '3', c: 'S', g: 'Z2', q: 300, conf: 100 }),
        line({ so: '4', c: 'M', g: 'Z3', q: 300, conf: 200 }), line({ so: '5', c: 'X', g: 'Z2', q: 150, conf: 50 }), line({ so: '6', c: 'Y', g: 'Z9', q: 50, conf: 0 })];
    // 850 held + 150 free = 1000
    const r = BOP.runAllocation({ lines, supply: { '2102|F1': [{ bucket: 'TODAY', atpQty: 150 }] }, variant, segments: segs, keyDate: '2026-12-20' });
    const p = Object.fromEntries(r.lines.map((l) => [l.salesOrder, l]));
    assert.equal(p['1'].proposed, 400);
    assert.equal(p['2'].proposed, 250);
    assert.equal(p['4'].proposed, 0, 'LOSE gives everything back');
    assert.equal(p['6'].status, 'NOT_IN_SEGMENT');
    assert.equal(p['6'].proposed, 0);
    const total = r.lines.reduce((a, l) => a + l.proposed, 0);
    assert.ok(total <= 1000, `allocated ${total}`);
    assert.equal(total, 1000, 'all supply used');
    assert.equal(p['4'].approval, 'ELEVATED', 'cut above fairness cap needs elevated approval');
    assert.equal(r.totals.approval, 'ELEVATED');
});

test('BOP engine: frozen lines unchanged; infeasible group changes nothing', () => {
    const segs = { A: seg('All', [[{ field: 'openQty', op: 'gt', values: [0] }]]) };
    const variant = BOP.validateVariant({ name: 'All win', steps: [{ segmentId: 'A', strategy: 'WIN' }] }, new Set(['A']));
    const lines = [line({ so: '1', c: 'R', g: 'Z1', q: 100, conf: 50, picked: 10 }), line({ so: '2', c: 'D', g: 'Z1', q: 100, conf: 50, credit: true }), line({ so: '3', c: 'S', g: 'Z1', q: 100, conf: 80 })];
    const r = BOP.runAllocation({ lines, supply: { '2102|F1': [{ bucket: 'TODAY', atpQty: -100 }] }, variant, segments: segs, keyDate: '2026-12-20' });
    assert.equal(r.groups[0].status, 'INFEASIBLE');
    assert.ok(r.lines.every((l) => l.proposed === l.baseline));
    assert.equal(r.lines.find((l) => l.salesOrder === '1').status, 'FROZEN');
});

test('segment validation rejects bad fields, operators and codes', () => {
    assert.throws(() => seg('Bad', [[{ field: 'password', op: 'in', values: ['x'] }]]), /Unknown field/);
    assert.throws(() => seg('Bad', [[{ field: 'plant', op: 'gt', values: [1] }]]), /not allowed/);
    assert.throws(() => seg('Bad', [[{ field: 'plant', op: 'in', values: ["1' or 1=1"] }]]), /valid codes/);
    assert.throws(() => seg('x', [[{ field: 'plant', op: 'in', values: ['2101'] }]]), /name/);
});

test('cash matching: exact, advice bundle, TDS, duplicate hard block, unidentified', () => {
    const oi = [{ billingDoc: '9001', customer: 'C1', customerName: 'Retailer A Hypermarkets', amount: 1000, dueDate: '2026-12-30' },
        { billingDoc: '9002', customer: 'C1', customerName: 'Retailer A Hypermarkets', amount: 2000, dueDate: '2026-12-30' },
        { billingDoc: '9003', customer: 'C1', customerName: 'Retailer A Hypermarkets', amount: 500, dueDate: '2026-12-30' }];
    const ex = CASH.matchReceipt({ id: 'r1', amount: 1000, remitter: 'RETAILER A HYPERMARKETS', narrative: 'INV 9001', utr: 'U1', advice: null, valueDate: '2026-12-20' }, oi);
    assert.equal(ex.caseType, 'EXACT');
    assert.equal(ex.score, 90); // invoice ref 35 + payer 20 + amount 25 + UTR 5 + timing 5
    assert.equal(ex.band, 'AUTO_ELIGIBLE');
    const adv = CASH.matchReceipt({ id: 'r2', amount: 3000, remitter: 'X', narrative: '', utr: 'U2', advice: { invoices: ['9001', '9002'], deductions: [] }, valueDate: '2026-12-20' }, oi);
    assert.equal(adv.caseType, 'ONE_TO_MANY');
    assert.equal(adv.band, 'AUTO_ELIGIBLE');
    const tds = CASH.matchReceipt({ id: 'r3', amount: 1960, remitter: 'RETAILER A HYPERMARKETS', narrative: '', utr: 'U3', advice: { invoices: ['9002'], deductions: [{ code: 'TDS', amount: 40 }] } }, oi);
    assert.equal(tds.caseType, 'TDS');
    const dup = CASH.matchReceipt({ id: 'r4', amount: 1000, remitter: 'RETAILER A', narrative: 'INV 9001', utr: 'U1' }, oi, { others: [{ id: 'r1', utr: 'U1' }] });
    assert.equal(dup.caseType, 'DUPLICATE');
    assert.ok(dup.hardBlock);
    const un = CASH.matchReceipt({ id: 'r5', amount: 77, remitter: 'NOBODY', narrative: '' }, oi);
    assert.equal(un.caseType, 'UNIDENTIFIED');
    assert.equal(un.band, 'INVESTIGATE');
});

test('document validation: scope, bounds, past dates, PO rule', () => {
    const today = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const so = { salesOrg: 'EM01', distChannel: '30', division: '10', soldTo: '300010', customerPo: 'PO1', requestedDate: today, items: [{ material: 'F10001', plant: '2102', quantity: 10 }] };
    assert.equal(DOCS.validate('CREATE_SO', [so], {})[0].items.length, 1);
    assert.throws(() => DOCS.validate('CREATE_SO', [{ ...so, customerPo: '' }], {}), /PO/);
    assert.throws(() => DOCS.validate('CREATE_SO', [{ ...so, requestedDate: '2020-01-01' }], {}), /past/);
    assert.throws(() => DOCS.validate('CREATE_SO', [so], { plants: ['2101'] }), /outside your scope/);
    assert.throws(() => DOCS.validate('CREATE_SO', Array(501).fill(so), {}), /At most/);
    assert.throws(() => DOCS.validate('POST_GI', [{ delivery: '1; DROP' }], {}), /delivery number/);
});

test('OData filter builder escapes quotes and rejects bad names', () => {
    assert.equal(sap.filterOf({ Plant: ['21', "x'y"] }), "(Plant eq '21' or Plant eq 'x''y')");
    assert.equal(sap.filterOf({ SearchText: { op: 'contains', value: "O'NEIL" } }), "substringof('O''NEIL',SearchText)");
    assert.throws(() => sap.filterOf({ 'Plant eq 1 or 1': '1' }), /Bad filter/);
});

// ---------------------------------------------------------------- API

test('API end to end on mock: access, home insights, value helps, segments, BOP run four-eyes, bulk documents, cash, claims, audit', async () => {
    mock.reset();
    router._test.forget();
    const { s, call } = await server();
    try {
        assert.equal((await call('GET', '/me')).status, 401);
        assert.equal((await call('GET', '/me', 'stranger@x.in')).status, 403);
        // Emami Group employees only: a granted user on any other email domain is refused
        router._test.setDomains(['emamigroup.com']);
        const outsider = await call('GET', '/me', 'admin@x.in');
        assert.equal(outsider.status, 403);
        assert.match(outsider.body.error, /emamigroup\.com/);
        router._test.setDomains(['x.in']);
        const me = await call('GET', '/me', 'admin@x.in');
        assert.equal(me.status, 200);
        assert.ok(me.body.demo);
        assert.equal(me.headers.get('x-frame-options'), 'DENY');
        // roles
        for (const [e, roles] of [['op@x.in', ['operator']], ['ap@x.in', ['approver']], ['fin@x.in', ['finance']], ['fin2@x.in', ['finance']]]) {
            assert.equal((await call('PUT', '/admin/members', 'admin@x.in', { email: e, roles, scope: {} })).status, 200);
        }
        assert.equal((await call('GET', '/admin/members', 'op@x.in')).status, 403);

        const home = await call('GET', '/home', 'op@x.in');
        assert.equal(home.status, 200);
        assert.ok(home.body.kpis.openOrders > 0);
        assert.ok(home.body.insights.length > 0);
        assert.ok(home.body.insights.every((i) => i.action?.label && i.action?.to), 'every insight has an action');

        const vh = await call('GET', '/vh/plant', 'op@x.in');
        assert.ok(vh.body.values.some((v) => v.code === '2102' && /Bhiwandi/.test(v.text)));
        const cust = await call('GET', '/vh/soldTo?q=retailer%20b', 'op@x.in');
        assert.deepEqual(cust.body.values.map((v) => v.code), ['300020']);
        assert.equal((await call('GET', '/vh/password', 'op@x.in')).status, 400);

        // seeded demo segments + variant
        const variants = (await call('GET', '/bop/variants', 'op@x.in')).body.variants;
        assert.equal(variants.length, 1);
        const pv = await call('POST', '/bop/segments/preview', 'op@x.in', { groups: [[{ field: 'customerGroup', op: 'in', values: ['Z1'] }]] }, false);
        assert.ok(pv.body.count > 0);
        assert.equal((await call('POST', '/bop/segments', 'view@x.in', { name: 'Nope', groups: [[{ field: 'plant', op: 'in', values: ['2102'] }]] })).status, 403);

        // BOP run: simulate (idempotent), submit, self-approve refused, approve, execute
        const key = `run-key-${Date.now()}`;
        const run = await call('POST', '/bop/runs', 'op@x.in', { variantId: variants[0].id, plants: ['2102'] }, key);
        assert.equal(run.status, 201, JSON.stringify(run.body));
        const again = await call('POST', '/bop/runs', 'op@x.in', { variantId: variants[0].id, plants: ['2102'] }, key);
        assert.equal(again.body.run.id, run.body.run.id);
        assert.ok(again.body.replayed);
        const id = run.body.run.id;
        assert.ok(run.body.run.totals.changed > 0, 'the plan changes something');
        assert.equal((await call('POST', `/bop/runs/${id}/submit`, 'op@x.in', { reason: 'short' }, false)).status, 400);
        assert.equal((await call('POST', `/bop/runs/${id}/submit`, 'op@x.in', { reason: 'Daily MT allocation' }, false)).status, 200);
        assert.equal((await call('POST', `/bop/runs/${id}/decide`, 'op@x.in', { approve: true, note: 'approve my own' }, false)).status, 403);
        const dec = await call('POST', `/bop/runs/${id}/decide`, 'ap@x.in', { approve: true, note: 'Checked the cuts', elevatedAck: true }, false);
        assert.equal(dec.status, 200, JSON.stringify(dec.body));
        assert.equal((await call('POST', `/bop/runs/${id}/execute`, 'op@x.in', {}, false)).status, 202);
        let r;
        for (let i = 0; i < 50; i++) { r = (await call('GET', `/bop/runs/${id}`, 'op@x.in')).body.run; if (!['EXECUTING'].includes(r.status)) break; await wait(50); }
        assert.equal(r.status, 'RECONCILED', r.staleReason || r.error);

        // bulk documents: deliveries for ready groups, then GI, then invoices
        const ready = (await call('GET', '/dispatch/ready', 'op@x.in')).body.groups;
        assert.ok(ready.length > 0);
        const docs = ready.slice(0, 3).map((g) => ({ ref: g.key, lines: g.lines.map((l) => ({ salesOrder: l.salesOrder, item: l.item, qty: l.qty, plant: l.plant })) }));
        const chk = await call('POST', '/docs/batches', 'op@x.in', { action: 'CREATE_DELIVERY', testRun: true, docs });
        assert.equal(chk.body.summary.ok, docs.length);
        const bat = await call('POST', '/docs/batches', 'op@x.in', { action: 'CREATE_DELIVERY', docs });
        assert.equal(bat.status, 202);
        let b;
        for (let i = 0; i < 50; i++) { b = (await call('GET', `/docs/batches/${bat.body.batch.id}`, 'op@x.in')).body.batch; if (b.status !== 'RUNNING') break; await wait(50); }
        assert.equal(b.status, 'DONE', JSON.stringify(b.results));
        const dls = b.results.map((x) => x.delivery);
        const gi = await call('POST', '/docs/batches', 'op@x.in', { action: 'POST_GI', docs: dls.map((d) => ({ ref: d, delivery: d })) });
        for (let i = 0; i < 50; i++) { b = (await call('GET', `/docs/batches/${gi.body.batch.id}`, 'op@x.in')).body.batch; if (b.status !== 'RUNNING') break; await wait(50); }
        assert.equal(b.status, 'DONE');
        assert.equal((await call('POST', '/docs/batches', 'view@x.in', { action: 'CREATE_BILLING', docs: [{ deliveries: [dls[0]] }] })).status, 403);
        const inv = await call('POST', '/docs/batches', 'fin@x.in', { action: 'CREATE_BILLING', docs: dls.map((d) => ({ ref: d, deliveries: [d] })) });
        for (let i = 0; i < 50; i++) { b = (await call('GET', `/docs/batches/${inv.body.batch.id}`, 'fin@x.in')).body.batch; if (b.status !== 'RUNNING') break; await wait(50); }
        assert.equal(b.status, 'DONE');
        assert.ok(b.results.every((x) => /^\d+$/.test(x.billingDoc)));

        // ASN on a goods-issued delivery
        const asn = await call('POST', '/asn', 'op@x.in', { delivery: dls[0], vehicleNo: 'WB02X1234', appointmentAt: new Date(Date.now() + 86400000).toISOString() });
        assert.equal(asn.status, 201, JSON.stringify(asn.body));
        assert.equal((await call('POST', '/asn', 'op@x.in', { delivery: dls[0] })).status, 409);

        // cash: seeded cases, four-eyes
        const cases = (await call('GET', '/money/cases', 'fin@x.in')).body.cases;
        assert.ok(cases.length >= 5);
        assert.ok(cases.some((c) => c.match.caseType === 'DUPLICATE'));
        const c = cases.find((x) => x.match.best && !x.match.hardBlock);
        assert.equal((await call('POST', `/money/cases/${c.id}/action`, 'fin@x.in', { action: 'propose' }, false)).status, 200);
        assert.equal((await call('POST', `/money/cases/${c.id}/action`, 'fin@x.in', { action: 'approve' }, false)).status, 403);
        assert.equal((await call('POST', `/money/cases/${c.id}/action`, 'fin2@x.in', { action: 'approve' }, false)).status, 200);
        const dupCase = cases.find((x) => x.match.hardBlock);
        assert.equal((await call('POST', `/money/cases/${dupCase.id}/action`, 'fin@x.in', { action: 'propose' }, false)).status, 409);

        // claims: duplicate ref refused
        const cl = await call('POST', '/money/claims', 'fin@x.in', { reason: 'PRICE', amount: 1000, customer: '300010', customerRef: 'DN-TEST-1' });
        assert.equal(cl.status, 201);
        assert.equal((await call('POST', '/money/claims', 'fin@x.in', { reason: 'PRICE', amount: 1000, customer: '300010', customerRef: 'dn-test-1' })).status, 409);

        // flow + audit chain
        const flow = await call('GET', `/orders/${dls[0] ? b.results[0].billingDoc : ''}/flow`, 'op@x.in');
        assert.equal(flow.status, 200);
        assert.ok(flow.body.flow.deliveries.length >= 1);
        const v = await call('GET', '/admin/audit?verify=1', 'admin@x.in');
        assert.equal(v.body.verify.ok, true);
        assert.equal((await call('POST', '/bop/runs', 'op@x.in', { variantId: variants[0].id }, false)).status, 400, 'idempotency key required');
        assert.equal((await call('PATCH', '/me', 'op@x.in')).status, 405);
    } finally {
        s.close();
        G.resetLimits();
    }
});

// ---------------------------------------------------------------- customer PO upload

const PO = require('../po');

test('PO upload: column recognition across retailer layouts, dates, numbers', () => {
    assert.deepEqual(PO.detectColumns(['PO No.', 'Article Code', 'EAN', 'Order Qty', 'Basic Rate', 'DC Code', 'Delivery Date']),
        { poNumber: 'PO No.', article: 'Article Code', ean: 'EAN', qty: 'Order Qty', price: 'Basic Rate', shipTo: 'DC Code', deliveryDate: 'Delivery Date' });
    assert.equal(PO.toDate('22.12.2026'), '2026-12-22');
    assert.equal(PO.toDate('22/12/26'), '2026-12-22');
    assert.equal(PO.toDate(46378), '2026-12-22');
    assert.throws(() => PO.readLines([{ Foo: 1 }]), /Could not find these columns/);
});

test('PO upload API: retailer articles + EAN resolved, duplicate refused, SAP check flags price, create orders', async () => {
    mock.reset();
    router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        const d = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
        const rows = [
            { 'PO Number': 'RA-PO-9001', 'Article No': '4910001', 'Order Qty': 20, 'Unit Price': 3960, 'DC Code': '400101', 'Delivery Date': d, 'Customer Code': '300010' },
            { 'PO Number': 'RA-PO-9001', EAN: '8901248102001', 'Order Qty': 10, 'Unit Price': 6400, 'DC Code': '400101', 'Delivery Date': d, 'Customer Code': '300010' },
            { 'PO Number': 'RA-PO-9002', 'Article No': '4999999', 'Order Qty': 5, 'DC Code': '400102', 'Delivery Date': d, 'Customer Code': '300010' },
        ];
        const up = await call('POST', '/po/upload', 'op@x.in', { fileName: 'retailerA.xlsx', rows });
        assert.equal(up.status, 201, JSON.stringify(up.body));
        assert.equal(up.body.pos.length, 2);
        const ok = up.body.pos.find((p) => p.poNumber === 'RA-PO-9001');
        assert.equal(ok.status, 'READY', JSON.stringify(ok.issues));
        assert.deepEqual(ok.lines.map((l) => [l.material, l.matchedBy, l.plant]), [['F10001', 'retailer article', '2102'], ['F20001', 'EAN', '2102']]);
        assert.equal(up.body.pos.find((p) => p.poNumber === 'RA-PO-9002').status, 'ERROR');
        // same PO again -> duplicate
        const again = await call('POST', '/po/upload', 'op@x.in', { fileName: 'retailerA.xlsx', rows: rows.slice(0, 1) });
        assert.equal(again.body.pos[0].status, 'ERROR');
        assert.ok(again.body.pos[0].issues.some((x) => /duplicate/.test(x)));
        // SAP check: line 2 priced 6400 vs SAP 5880 -> variance flagged
        const chk = await call('POST', '/po/check', 'op@x.in', { ids: [ok.id] }, false);
        assert.equal(chk.status, 200, JSON.stringify(chk.body));
        const checked = chk.body.pos[0];
        assert.ok(checked.lines[1].variancePct > 2);
        assert.ok(checked.warnings.some((w) => /price differs/.test(w)));
        const cr = await call('POST', '/po/create', 'op@x.in', { ids: [ok.id] });
        assert.equal(cr.status, 202, JSON.stringify(cr.body));
        let po;
        for (let i = 0; i < 50; i++) { po = (await call('GET', '/po', 'op@x.in')).body.pos.find((p) => p.id === ok.id); if (po.status !== 'ORDERING') break; await wait(50); }
        assert.equal(po.status, 'ORDERED', JSON.stringify(po.sapIssues));
        assert.match(po.salesOrder, /^\d+$/);
        const home = await call('GET', '/home', 'op@x.in');
        assert.ok(home.body.todo.some((t) => t.id === 'po-fix'));
    } finally {
        s.close();
        G.resetLimits();
    }
});

// ---------------------------------------------------------------- stock pick rules

const SR = require('../stockrules');

test('stock rules: shelf life, MRP match, freshness reversal, FEFO, max batches, partial / hold', () => {
    const B = [
        { batch: 'A', qty: 50, mfgDate: '2026-11-01', expiryDate: '2028-11-01', mrp: 150, batchStatus: 'UNRESTRICTED' },
        { batch: 'B', qty: 50, mfgDate: '2026-09-01', expiryDate: '2028-09-01', mrp: 150, batchStatus: 'UNRESTRICTED' },
        { batch: 'C', qty: 50, mfgDate: '2025-02-01', expiryDate: '2027-02-01', mrp: 140, batchStatus: 'UNRESTRICTED' },
        { batch: 'D', qty: 50, mfgDate: '2026-10-01', expiryDate: '2028-10-01', mrp: 150, batchStatus: 'QUALITY' },
    ];
    const rule = { id: 'R', ...SR.validateRule({ name: 'Key 75%', scope: [], requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifePct', op: 'gte', values: [75] }], sortMode: 'FEFO', split: { maxBatches: 2, allowPartial: true } }) };
    const p = SR.pickBatches({ qty: 80 }, B, rule, { keyDate: '2026-12-20' });
    assert.deepEqual(p.picks.map((x) => [x.batch, x.qty]), [['B', 50], ['A', 30]], 'FEFO among qualifying batches');
    assert.ok(p.excluded.find((x) => x.batch === 'C').reasons.some((r) => /Remaining shelf life/.test(r)), 'near-expiry batch skipped with reason');
    assert.ok(p.excluded.find((x) => x.batch === 'D').reasons.some((r) => /Stock status/.test(r)));
    const short = SR.pickBatches({ qty: 200 }, B, rule, { keyDate: '2026-12-20' });
    assert.equal(short.shortQty, 100);
    assert.ok(short.ok, 'partial allowed');
    const hold = { ...rule, split: { ...rule.split, allowPartial: false } };
    assert.equal(SR.pickBatches({ qty: 200 }, B, hold, { keyDate: '2026-12-20' }).ok, false);
    const fresh = { ...rule, options: { matchPoMrp: true, noOlderThanLastShipped: true } };
    const f = SR.pickBatches({ qty: 80, poMrp: 150, lastShippedMfgDate: '2026-10-01' }, B, fresh, { keyDate: '2026-12-20' });
    assert.deepEqual(f.picks.map((x) => x.batch), ['A'], 'B older than last shipped');
    assert.throws(() => SR.validateRule({ name: 'Bad', requirements: [{ field: 'remainingShelfLifePct', op: 'in', values: ['x'] }] }), /not allowed/);
    assert.throws(() => SR.validateRule({ name: 'Bad', scope: [[{ field: 'password', op: 'in', values: ['x'] }]] }), /Unknown field/);
    // rule choice: priority + scope
    const r1 = { id: 'R1', ...SR.validateRule({ name: 'Z1 only', priority: 10, scope: [[{ field: 'customerGroup', op: 'in', values: ['Z1'] }]] }) };
    const r2 = { id: 'R2', ...SR.validateRule({ name: 'All', priority: 900 }) };
    assert.equal(SR.ruleFor({ customerGroup: 'Z1', qty: 1 }, [r2, r1]).id, 'R1');
    assert.equal(SR.ruleFor({ customerGroup: 'Z3', qty: 1 }, [r2, r1]).id, 'R2');
    assert.equal(SR.ruleFor({ customerGroup: 'Z3', qty: 1 }, []).id, 'DEFAULT');
});

test('stock rules API: seeded rules, preview, deliveries carry batch split, near-expiry insight', async () => {
    mock.reset();
    router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'ap@x.in', roles: ['approver'], scope: {} });
        const rl = (await call('GET', '/stock-rules', 'op@x.in')).body;
        const rules = rl.rules;
        assert.ok(rules.length >= 4);
        assert.equal(rl.texts.customerGroup?.Z1, 'MT Key Account', 'rule codes come with SAP names');
        assert.equal((await call('POST', '/stock-rules', 'op@x.in', { name: 'Nope rule' }, false)).status, 403, 'operators cannot set rules');
        const made = await call('POST', '/stock-rules', 'ap@x.in', { name: 'Hold list', priority: 5, scope: [[{ field: 'plant', op: 'in', values: ['9999'] }]], requirements: [{ field: 'batch', op: 'notIn', values: ['BX1'] }] }, false);
        assert.equal(made.status, 201, JSON.stringify(made.body));
        const ready = (await call('GET', '/dispatch/ready', 'op@x.in')).body.groups;
        const g = ready.find((x) => x.lines.length);
        const pv = await call('POST', '/stock-rules/preview', 'op@x.in', { salesOrder: g.lines[0].salesOrder, item: g.lines[0].item }, false);
        assert.equal(pv.status, 200, JSON.stringify(pv.body));
        assert.ok(pv.body.pick.ruleName);
        const docs = ready.slice(0, 4).map((x) => ({ ref: x.key, lines: x.lines.map((l) => ({ salesOrder: l.salesOrder, item: l.item, qty: l.qty, plant: l.plant })) }));
        const chk = await call('POST', '/docs/batches', 'op@x.in', { action: 'CREATE_DELIVERY', testRun: true, docs });
        assert.equal(chk.status, 200, JSON.stringify(chk.body));
        assert.ok(chk.body.results.every((r) => r.stockRules?.length || r.held), 'every result explains its batches');
        const bat = await call('POST', '/docs/batches', 'op@x.in', { action: 'CREATE_DELIVERY', docs });
        let b;
        for (let i = 0; i < 50; i++) { b = (await call('GET', `/docs/batches/${bat.body.batch.id}`, 'op@x.in')).body.batch; if (b.status !== 'RUNNING') break; await wait(50); }
        const made2 = b.results.filter((r) => r.ok).map((r) => r.delivery);
        assert.ok(made2.length, JSON.stringify(b.results));
        const dl = (await call('GET', '/dispatch/deliveries', 'op@x.in')).body.deliveries.find((d) => d.delivery === made2[0]);
        const today = Math.floor(Date.now() / 86400000);
        for (const it of dl.items) assert.ok(it.batch && Math.floor(new Date(it.expiryDate).getTime() / 86400000) - today >= 90, `batch ${it.batch} respects the 90-day floor`);
        const home = await call('GET', '/home', 'op@x.in');
        assert.ok(home.body.insights.some((i) => i.kind === 'NEAR_EXPIRY'), 'near-expiry stock insight');
    } finally {
        s.close();
        G.resetLimits();
    }
});

test('stock rules: shelf-life floor sent to SAP for the recheck', () => {
    const SR = require('../stockrules');
    const b = { mfgDate: '2026-01-01', expiryDate: '2027-01-01' }; // 365 days total
    assert.equal(SR.minShelfLifeDays({ requirements: [{ field: 'remainingShelfLifePct', op: 'gte', values: [75] }] }, b), 274);
    assert.equal(SR.minShelfLifeDays({ requirements: [{ field: 'remainingShelfLifeDays', op: 'gte', values: [300] }, { field: 'remainingShelfLifePct', op: 'gte', values: [50] }] }, b), 300);
    assert.equal(SR.minShelfLifeDays({ requirements: [{ field: 'mrp', op: 'gte', values: [10] }] }, b), 0);
});

test('OData item-level sets are grouped into the app shapes', () => {
    const sap = require('../sap');
    const o = sap.shapeOrders([
        { SalesOrder: '1', Item: '000010', Plant: '2102', SalesOrg: '1000', OrderedQty: '10', ConfirmedQty: '10', DeliveredQty: '0', NetValue: '100', CreditBlocked: '' },
        { SalesOrder: '1', Item: '000020', Plant: '2104', SalesOrg: '1000', OrderedQty: '5', ConfirmedQty: '0', DeliveredQty: '0', NetValue: '50', CreditBlocked: '' }]);
    assert.equal(o.length, 1); assert.equal(o[0].netValue, 150); assert.deepEqual(o[0].plants, ['2102', '2104']); assert.equal(o[0].status, 'PART_CONFIRMED');
    const b = sap.shapeBilling([{ BillingDoc: '9', Item: '10', Delivery: '8', SalesOrder: '1', NetValue: '10', Tax: '1.8' }, { BillingDoc: '9', Item: '20', Delivery: '8', SalesOrder: '1', NetValue: '5', Tax: '0.9' }]);
    assert.deepEqual([b[0].netValue, b[0].deliveries, b[0].salesOrders], [15, ['8'], ['1']]);
    const d = sap.shapeDeliveries([{ Delivery: '8', GoodsIssued: 'X' }], [{ Delivery: '8', Item: '10', Qty: '3' }]);
    assert.equal(d[0].goodsIssued, true); assert.equal(d[0].items[0].qty, 3);
});

test('scorecard: fill rate, OTIF, miss reasons, GRN tolerance, contestable penalty', () => {
    const SC = require('../scorecard');
    const orders = [
        { salesOrder: '1', soldTo: 'R', soldToName: 'Ret', shipTo: 'D1', customerPo: 'P1', createdOn: '2026-12-01', requestedDate: '2026-12-05', orderedQty: 100, confirmedQty: 100, deliveredQty: 100, netValue: 1000 },
        { salesOrder: '2', soldTo: 'R', soldToName: 'Ret', shipTo: 'D1', customerPo: 'P2', createdOn: '2026-12-02', requestedDate: '2026-12-05', orderedQty: 100, confirmedQty: 60, deliveredQty: 60, netValue: 1000 },
        { salesOrder: '3', soldTo: 'R', soldToName: 'Ret', shipTo: 'D2', customerPo: 'P3', createdOn: '2026-12-19', requestedDate: '2026-12-25', orderedQty: 10, confirmedQty: 0, deliveredQty: 0 }]; // too young
    const deliveries = [{ goodsIssued: true, goodsIssueDate: '2026-12-04', shipTo: 'D1', items: [{ salesOrder: '1' }] }, { goodsIssued: true, goodsIssueDate: '2026-12-07', shipTo: 'D1', items: [{ salesOrder: '2' }] }];
    const r = SC.build({ orders, deliveries, terms: { customers: { R: { fillRateTarget: 95 } } }, today: '2026-12-20' });
    assert.equal(r.rows[0].orders, 2);
    assert.equal(r.rows[0].fillRate, 80);
    assert.equal(r.rows[0].otifPct, 50);
    assert.equal(r.rows[0].missReasons[0].reason, 'Short stock');
    assert.equal(r.rows[0].lineFillRate, 50);   // 1 of 2 order lines delivered in full
    assert.equal(r.rows[0].below.length, 3);    // case fill, line fill, OTIF
    const facts = SC.orderFacts(orders, deliveries);
    assert.match(SC.contestable({ reason: 'FILL_RATE_PENALTY', customer: 'R', customerPo: 'P1' }, facts), /contest/);
    assert.equal(SC.contestable({ reason: 'FILL_RATE_PENALTY', customer: 'R', customerPo: 'P2' }, facts), null);
    const t = SC.termsFor({}, 'R');
    assert.equal(SC.grnOutcome({ totalQty: 200 }, { shortQty: 1 }, t, 50).kind, 'WITHIN_TOLERANCE');
    const d = SC.grnOutcome({ totalQty: 200 }, { shortQty: 10 }, t, 50);
    assert.equal(d.kind, 'DISPUTE'); assert.equal(d.value, 500);
    assert.throws(() => SC.validateTerms({ grnTolerancePct: 50 }), /between/);
});

test('scorecard API + GRN above tolerance opens a shortage dispute with proof', async () => {
    mock.reset();
    router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'ap@x.in', roles: ['approver'], scope: {} });
        const sc = await call('GET', '/scorecard?days=90', 'op@x.in');
        assert.equal(sc.status, 200, JSON.stringify(sc.body));
        assert.ok(sc.body.overall && Array.isArray(sc.body.rows));
        assert.equal(sc.body.terms.default.grnTolerancePct, 1);
        assert.equal((await call('PUT', '/scorecard/terms', 'op@x.in', { terms: { grnTolerancePct: 2 } })).status, 403);
        const tp = await call('PUT', '/scorecard/terms', 'ap@x.in', { customer: '300010', terms: { grnTolerancePct: 0.5, transitDays: 3 } });
        assert.equal(tp.status, 200, JSON.stringify(tp.body));
        assert.equal(tp.body.terms.customers['300010'].transitDays, 3);
        assert.equal((await call('PUT', '/scorecard/terms', 'ap@x.in', { terms: { otifTarget: 500 } })).status, 400);
        // an ASN on a goods-issued delivery, then a GRN 10% short
        const dl = (await call('GET', '/dispatch/deliveries', 'op@x.in')).body.deliveries.find((d) => d.goodsIssued && !d.asn);
        assert.ok(dl, 'a dispatched delivery without ASN in the mock');
        const asn = (await call('POST', '/asn', 'op@x.in', { delivery: dl.delivery, lrNo: 'LR1' })).body.asn;
        const short = Math.max(1, Math.ceil(asn.totalQty * 0.1));
        const g = await call('PUT', `/asn/${asn.id}`, 'op@x.in', { status: 'RECEIVED', version: asn.version, grn: { no: 'G-77', date: '2026-12-20', shortQty: short } });
        assert.equal(g.status, 200, JSON.stringify(g.body));
        assert.equal(g.body.outcome.kind, 'DISPUTE');
        assert.ok(g.body.outcome.claimId);
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin@x.in', roles: ['finance'], scope: {} });
        const claim = (await call('GET', '/money/claims', 'fin@x.in')).body.claims.find((c) => c.id === g.body.outcome.claimId);
        assert.ok(claim.flags.includes('AUTO_FROM_GRN'));
        assert.ok(claim.customerName, 'claims carry the SAP customer name next to the code');
        assert.ok(claim.evidence.find((e) => e.name === 'ASN').provided);
        assert.ok(claim.evidence.find((e) => e.name === 'POD / LR').provided);
    } finally { s.close(); }
});

test('another app\'s SAP settings never switch this app off demo data', () => {
    const sap = require('../sap');
    process.env.O2C_SAP_BASE = 'https://example.invalid/rfc'; process.env.O2C_SAP_USER = 'x';
    try {
        assert.equal(sap.source(), 'mock');
        process.env.MTCC_SOURCE = 'rfc';
        assert.equal(sap.source(), 'rfc');
    } finally { delete process.env.O2C_SAP_BASE; delete process.env.O2C_SAP_USER; delete process.env.MTCC_SOURCE; }
});

test('documents: change order, memo maker-checker, GI reversal order, invoice cancel, displays', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin@x.in', roles: ['finance'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin2@x.in', roles: ['finance'], scope: {} });
        const so = mock.orders().find((o) => o.category === 'ORDER' && o.deliveredQty === 0 && o.status !== 'DELIVERED');
        const d1 = await call('GET', `/documents/sales/${so.salesOrder}`, 'view@x.in');
        assert.equal(d1.status, 200);
        const doc = d1.body.document;
        assert.ok(doc.items.length && doc.etag);
        // viewer cannot change
        assert.equal((await call('POST', '/documents/change-so', 'view@x.in', { doc: { salesOrder: so.salesOrder, deliveryBlock: 'Z1' } })).status, 403);
        // check run first, then change with etag
        const chk = await call('POST', '/documents/change-so', 'op@x.in', { testRun: true, doc: { salesOrder: so.salesOrder, items: [{ item: doc.items[0].item, qty: doc.items[0].qty + 10 }], expectedEtag: doc.etag } });
        assert.equal(chk.body.result.ok, true);
        const ch = await call('POST', '/documents/change-so', 'op@x.in', { doc: { salesOrder: so.salesOrder, items: [{ item: doc.items[0].item, qty: doc.items[0].qty + 10 }], expectedEtag: doc.etag } });
        assert.equal(ch.body.result.ok, true, JSON.stringify(ch.body));
        const stale = await call('POST', '/documents/change-so', 'op@x.in', { doc: { salesOrder: so.salesOrder, deliveryBlock: 'Z1', expectedEtag: doc.etag } });
        assert.equal(stale.body.result.ok, false, 'old etag is refused');
        // credit memo request: finance creates, the same person cannot approve, a second finance user can
        const inv = mock.billing().find((b) => b.billingType === 'ZBI1');
        const memo = await call('POST', '/documents/create-memo', 'fin@x.in', { doc: { category: 'CREDIT_REQ', salesOrg: 'EM01', distChannel: '30', division: '10', soldTo: inv.soldTo, orderReason: 'Z02', referenceDoc: inv.billingDoc, items: [{ material: 'F10001', plant: '2102', quantity: 2, price: 100 }] } });
        assert.equal(memo.body.result.ok, true, JSON.stringify(memo.body));
        const memoNo = memo.body.result.salesOrder;
        assert.equal((await call('POST', '/documents/bill-memo', 'fin2@x.in', { doc: { salesOrder: memoNo } })).body.result.ok, false, 'blocked until approved');
        assert.equal((await call('POST', '/documents/change-so', 'fin@x.in', { doc: { salesOrder: memoNo, billingBlock: '' } })).status, 403, 'four-eyes');
        const appr = await call('POST', '/documents/change-so', 'fin2@x.in', { doc: { salesOrder: memoNo, billingBlock: '' } }); assert.equal(appr.body.result?.ok, true, JSON.stringify(appr.body));
        const billed = await call('POST', '/documents/bill-memo', 'fin2@x.in', { doc: { salesOrder: memoNo } });
        assert.equal(billed.body.result.ok, true);
        const cm = await call('GET', `/documents/billing/${billed.body.result.billingDoc}`, 'view@x.in');
        assert.ok(cm.body.document.netValue < 0, 'credit memo is negative');
        // delivery -> GI -> invoice; reversal must go invoice first
        const paid = new Set(mock.world().openItems.filter((o) => o.cleared).map((o) => o.billingDoc));
        const dl = mock.deliveries().find((d) => d.goodsIssued && d.billed && !d.history && !paid.has(d.billingDoc));
        assert.equal((await call('POST', '/documents/reverse-gi', 'op@x.in', { doc: { delivery: dl.delivery } })).body.result.ok, false, 'cancel the invoice first');
        const cancel = await call('POST', '/documents/cancel-billing', 'fin@x.in', { doc: { billingDoc: dl.billingDoc, reason: 'wrong price on invoice' } });
        assert.equal(cancel.body.result.ok, true, JSON.stringify(cancel.body));
        assert.equal((await call('POST', '/documents/reverse-gi', 'op@x.in', { doc: { delivery: dl.delivery, reason: 'wrong batch' } })).body.result.ok, true);
        assert.equal((await call('POST', '/documents/delete-delivery', 'op@x.in', { doc: { delivery: dl.delivery } })).body.result.ok, true);
        const sales = await call('GET', '/sales-documents?category=MEMO', 'view@x.in');
        assert.ok(sales.body.documents.some((m) => m.salesOrder === memoNo));
    } finally { s.close(); }
});

test('stock transport orders: lane check, full chain to receipt, transit loss task, my work, overview and reports', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin@x.in', roles: ['finance'], scope: {} });
        const lanes = await call('GET', '/sto/lanes', 'view@x.in');
        assert.ok(lanes.body.lanes.some((l) => l.docType === 'ZUB') && lanes.body.lanes.some((l) => l.docType === 'ZST'));
        assert.equal((await call('POST', '/documents/create-sto', 'op@x.in', { doc: { supplyingPlant: '2104', receivingPlant: '2101', items: [{ material: 'F10001', quantity: 10 }] } })).body.result.ok, false, 'no lane');
        const sto = await call('POST', '/documents/create-sto', 'op@x.in', { doc: { supplyingPlant: '1001', receivingPlant: '2102', items: [{ material: 'F10001', quantity: 100 }] } });
        assert.equal(sto.body.result.ok, true, JSON.stringify(sto.body));
        const po = sto.body.result.po;
        assert.equal((await call('POST', '/documents/sto-receive', 'op@x.in', { doc: { po } })).body.result.ok, false, 'nothing in transit');
        assert.equal((await call('POST', '/documents/sto-delivery', 'op@x.in', { doc: { po } })).body.result.ok, true);
        assert.equal((await call('POST', '/documents/sto-gi', 'op@x.in', { doc: { po } })).body.result.ok, true);
        assert.equal((await call('POST', '/documents/sto-receive', 'op@x.in', { doc: { po } })).body.result.ok, false, 'tax invoice first on an inter-state lane');
        assert.equal((await call('POST', '/documents/sto-invoice', 'op@x.in', { doc: { po } })).status, 403, 'invoice needs finance');
        const invr = await call('POST', '/documents/sto-invoice', 'fin@x.in', { doc: { po } });
        assert.equal(invr.body.result.ok, true);
        const rec = await call('POST', '/documents/sto-receive', 'op@x.in', { doc: { po, items: [{ item: '00010', qty: 97 }], closeShort: true } });
        assert.equal(rec.body.result.ok, true);
        assert.equal(rec.body.result.transitLoss, 3);
        const one = await call('GET', `/sto/${po}`, 'view@x.in');
        assert.equal(one.body.sto.status, 'COMPLETED');
        assert.equal(one.body.sto.ewbStatus, 'GENERATED');
        assert.ok(one.body.sto.steps.every((x) => x.state === 'done'));
        const tasks = await call('GET', '/tasks', 'fin@x.in');
        assert.ok(tasks.body.tasks.some((t) => t.type === 'STO_TRANSIT_LOSS'));
        const ov = await call('GET', '/overview', 'view@x.in');
        assert.equal(ov.status, 200);
        assert.ok(ov.body.kpis.length >= 8 && ov.body.kpis.every((k) => k.to), 'every KPI drills down');
        assert.equal(ov.body.trend.length, 14);
        const cat = await call('GET', '/reports', 'view@x.in');
        for (const r of cat.body.reports.filter((x) => !['bop-runs', 'po-exceptions'].includes(x.id) && !x.screen)) { // screen: own screen (customer ledger)
            const rr = await call('GET', `/reports/${r.id}`, 'view@x.in');
            assert.equal(rr.status, 200, `${r.id}: ${JSON.stringify(rr.body)}`);
            assert.ok(rr.body.report.columns.length && Array.isArray(rr.body.report.rows), r.id);
        }
        assert.equal((await call('GET', '/reports/bop-runs', 'view@x.in')).status, 403);
        const reg = await call('GET', `/reports/sto-register?q=${po}`, 'view@x.in');
        assert.equal(reg.body.report.rows.length, 1);
    } finally { s.close(); }
});
