// Retailer PO -> sales order: engine rules (b2b.js) and the API on demo data (b2bmock.js). Run: node --test backend/mtCommandCentre/tests/
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'test-secret-mt-command-centre';
for (const k of ['MTCC_SAP_ODATA_BASE', 'O2C_SAP_BASE', 'O2C_SAP_USER', 'MTCC_SOURCE', 'MTCC_DEMO_SEED']) delete process.env[k];
process.env.MTCC_STORE = 'memory';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const B2B = require('../b2b');
const mock = require('../mock');
const router = require('..');

const token = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const USERS = { 'admin@x.in': 'Admin', 'op@x.in': 'User', 'op2@x.in': 'User', 'ap@x.in': 'User', 'view@x.in': 'User' };
router._test.setGrant(async (e) => USERS[e] || null);
router._test.setDomains(["x.in"]);

async function server() {
    const app = express();
    app.use('/api', router);
    const s = await new Promise((resolve) => { const x = http.createServer(app).listen(0, () => resolve(x)); });
    const base = `http://127.0.0.1:${s.address().port}/api`;
    let n = 0;
    const call = async (method, path, email, body) => {
        const r = await fetch(base + path, { method, headers: { Authorization: `Bearer ${token(email)}`, ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...(method === 'POST' ? { 'Idempotency-Key': `b2b-key-${++n}-${Date.now()}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        return { status: r.status, body: await r.json().catch(() => null) };
    };
    return { s, call };
}

const TODAY = '2026-12-20';
const batch = (o) => ({ batch: 'B1', storageLocation: 'FG01', mrp: 100, mfgDate: '2026-06-20', expiryDate: '2028-06-20', freeQty: 1000, ...o });
const ctx = (o = {}) => ({ today: TODAY, rule: { ...B2B.DEFAULT_RULE }, cust: { freshness: 60, transitDays: 2 }, excluded: false, salesStatus: '', batches: [batch()], materialMrp: 100, poMrpRecord: null, zslpPerPc: 50, ...o });
const line = (o = {}) => ({ poItem: '00010', material: 'F1', qty: 100, mrp: 100, netValue: 5000, ...o });

test('shelf life at arrival: the correct formula, and the 23-09-2026 bug of the function module does not come back', () => {
    // 2-year life, made 6 months ago, arrival in 2 days -> about 75% left
    assert.equal(B2B.remainingPct('2026-06-20', '2028-06-20', '2026-12-22'), 74.7);
    // what ZSD_MODERN_TRADE_ECOMM_BTCH_DT computes today: 100 - (signed days expiry->today / life) x 100 -> above 100 for every unexpired batch
    const life = 731; const buggy = 100 - ((-(Date.parse('2028-06-20') - Date.parse('2026-12-20')) / 86400000) / life) * 100;
    assert.ok(buggy > 100);
    assert.ok(B2B.remainingPct('2026-06-20', '2028-06-20', '2026-12-22') < 100);
    // expired before arrival -> negative, never eligible
    assert.ok(B2B.remainingPct('2024-12-01', '2026-12-21', '2026-12-22') < 0);
    assert.equal(B2B.remainingPct('', '2028-06-20', TODAY), null);
});

test('line checks in order: mapping, exclusion, sales status, MRP, freshness (FEFO), price', () => {
    assert.equal(B2B.evaluateLine(line({ material: '' }), ctx()).queue, 'MAPPING');
    assert.equal(B2B.evaluateLine(line({ material: '' }), ctx()).outcome, 'NOT_ON_ORDER');
    assert.equal(B2B.evaluateLine(line(), ctx({ excluded: true })).reason.code, 'M1');
    assert.equal(B2B.evaluateLine(line(), ctx({ salesStatus: 'Z9' })).reason.code, 'M2');
    const mrp = B2B.evaluateLine(line({ mrp: 120 }), ctx());
    assert.equal(mrp.reason.code, 'M3'); assert.equal(mrp.queue, 'STOCK');
    // stock at the PO MRP but SAP only knows another material MRP -> A840 record for this PO
    const a840 = B2B.evaluateLine(line({ mrp: 90 }), ctx({ batches: [batch({ mrp: 90 })] }));
    assert.equal(a840.outcome, 'ON_ORDER'); assert.equal(a840.createMrpRecord, true);
    assert.equal(B2B.evaluateLine(line({ mrp: 90 }), ctx({ batches: [batch({ mrp: 90 })], poMrpRecord: 90 })).createMrpRecord, false);
    // not fresh enough at arrival -> M4, and no MRP record for a line that cannot be supplied
    const stale = B2B.evaluateLine(line({ mrp: 90 }), ctx({ batches: [batch({ mrp: 90, mfgDate: '2025-01-01', expiryDate: '2027-01-31' })] }));
    assert.equal(stale.reason.code, 'M4'); assert.equal(stale.createMrpRecord, false);
    // FEFO: the batch with the least shelf life left (still above the floor) comes first
    const fefo = B2B.evaluateLine(line(), ctx({ batches: [batch({ batch: 'NEW', mfgDate: '2026-12-01' }), batch({ batch: 'OLD', mfgDate: '2026-05-01', expiryDate: '2028-05-01' })] }));
    assert.deepEqual(fefo.fefo.map((b) => b.batch), ['OLD', 'NEW']);
    // MRP check off: any MRP is fine
    assert.equal(B2B.evaluateLine(line({ mrp: 120 }), ctx({ rule: { ...B2B.DEFAULT_RULE, mrpCheck: false } })).outcome, 'ON_ORDER');
    // partly fresh: kept on the order with a warning
    const part = B2B.evaluateLine(line({ qty: 2000 }), ctx());
    assert.equal(part.outcome, 'ON_ORDER'); assert.equal(part.warnings.length, 1);
});

test('price: Emami price final, zero tolerance, tolerance per piece with ZDO5 only when the PO is below', () => {
    const T = (tol, o = {}) => ctx({ rule: { ...B2B.DEFAULT_RULE, priceMode: 'T', tolPerPc: tol, ...o } });
    assert.equal(B2B.evaluateLine(line({ netValue: 1 }), ctx()).outcome, 'ON_ORDER', 'mode E ignores the PO price');
    const z = B2B.evaluateLine(line({ netValue: 4990 }), ctx({ rule: { ...B2B.DEFAULT_RULE, priceMode: 'Z' } }));
    assert.equal(z.reason.code, '12'); assert.equal(z.queue, 'PRICE');
    assert.equal(B2B.evaluateLine(line(), ctx({ rule: { ...B2B.DEFAULT_RULE, priceMode: 'Z' } })).outcome, 'ON_ORDER');
    const within = B2B.evaluateLine(line({ netValue: 4980 }), T(0.3)); // 49.80 vs 50.00
    assert.equal(within.outcome, 'ON_ORDER'); assert.equal(within.price.zdo5Amount, 20); assert.equal(within.price.diff, 0.2);
    const above = B2B.evaluateLine(line({ netValue: 5020 }), T(0.3)); // PO above Emami: Emami price kept, no ZDO5 (ZDO5 is negative-only)
    assert.equal(above.outcome, 'ON_ORDER'); assert.equal(above.price.zdo5Amount, 0);
    assert.equal(B2B.evaluateLine(line({ netValue: 4900 }), T(0.3)).reason.code, '12');
    // the remark names the side, as SD does (ZB2B.docx): PO below Emami vs PO above Emami
    const below = B2B.evaluateLine(line({ netValue: 4900 }), T(0.3));
    assert.equal(below.price.side, 'PO_BELOW');
    assert.match(below.checks.at(-1).detail, /^Emami sales price mismatch in SO line/);
    const over = B2B.evaluateLine(line({ netValue: 5100 }), T(0.3));
    assert.equal(over.price.side, 'PO_ABOVE');
    assert.match(over.checks.at(-1).detail, /^Vendor cost price mismatch in PO line/);
    // PO value including GST is brought to the net basis first
    assert.equal(B2B.evaluateLine(line({ netValue: 5900 }), T(0.3, { poInclGst: true })).price.zcmt, 50);
    // no PO price -> Emami price, not a rejection
    assert.equal(B2B.evaluateLine(line({ netValue: 0 }), T(0.3)).outcome, 'ON_ORDER');
    assert.equal(B2B.headerStatus([{ outcome: 'ON_ORDER' }, { outcome: 'REJECTED' }]), 'O');
    assert.equal(B2B.headerStatus([{ outcome: 'NOT_ON_ORDER' }]), 'E');
    assert.throws(() => B2B.cleanRule({ soldTo: 'X1' }));
    assert.equal(B2B.cleanRule({ soldTo: '300010', priceMode: 'z', tolPerPc: 2 }).tolPerPc, 0);
});

test('retailer PO API: queues, run now, four-eyes price acceptance, substitute, mapping, rules, tasks, report', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op2@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'ap@x.in', roles: ['operator', 'approver'], scope: {} });
        const list = await call('GET', '/b2b/pos', 'view@x.in');
        assert.equal(list.status, 200);
        const c = list.body.counts;
        assert.ok(c.price >= 1 && c.stock >= 2 && c.mapping >= 1 && c.waiting === 2, JSON.stringify(c));
        // viewers cannot convert; operators can, test run first (nothing saved)
        assert.equal((await call('POST', '/b2b/run', 'view@x.in', { poNos: ['QH-7781902'] })).status, 403);
        const chk = await call('POST', '/b2b/run', 'op@x.in', { poNos: ['QH-7781902'], testRun: true });
        assert.equal(chk.body.result.runs[0].testRun, true);
        assert.equal((await call('GET', '/b2b/pos', 'op@x.in')).body.pos.find((p) => p.poNo === 'QH-7781902').status, '');
        const run = await call('POST', '/b2b/run', 'op@x.in', { poNos: ['QH-7781902', 'RC-INDENT-2291'] });
        const byPo = Object.fromEntries(run.body.result.runs.map((r) => [r.poNo, r]));
        assert.equal(byPo['QH-7781902'].status, 'S'); assert.ok(byPo['QH-7781902'].salesOrder);
        assert.equal(byPo['RC-INDENT-2291'].status, 'E');
        // price exception: operator asks, the same person cannot approve, an approver does -> rejection gone, ZDO5 on the line
        const priceLine = { poNo: '4500921001', poItem: '00030' };
        assert.equal((await call('POST', '/b2b/lines/action', 'op@x.in', { ...priceLine, type: 'ACCEPT_PO_PRICE', reason: 'short' })).status, 400);
        assert.equal((await call('POST', '/b2b/lines/action', 'op@x.in', { ...priceLine, type: 'ACCEPT_PO_PRICE', reason: 'Retailer contract rate confirmed by KAM' })).status, 200);
        assert.equal((await call('POST', '/b2b/lines/action', 'op2@x.in', { ...priceLine, type: 'APPROVE' })).status, 403, 'operator cannot approve');
        const tasks = await call('GET', '/tasks', 'ap@x.in');
        assert.ok(tasks.body.tasks.some((t) => t.type === 'B2B_PRICE_APPROVAL'));
        const ok = await call('POST', '/b2b/lines/action', 'ap@x.in', { ...priceLine, type: 'APPROVE' });
        assert.equal(ok.body.result.ok, true, JSON.stringify(ok.body));
        let po = (await call('GET', '/b2b/pos', 'op@x.in')).body.pos.find((p) => p.poNo === '4500921001');
        let l = po.lines.find((x) => x.poItem === '00030');
        assert.equal(l.queueState, 'RESOLVED'); assert.equal(l.orderItem.rejection, ''); assert.ok(l.orderItem.zdo5 > 0);
        // four-eyes holds for the approver too
        await call('POST', '/b2b/lines/action', 'ap@x.in', { poNo: 'RB/26/77310', poItem: '00010', type: 'ASK_AMEND', reason: 'Asked retailer for the current MRP' });
        // MRP / stock exception: substitute with the same MRP and fresh stock
        const subs = await call('GET', `/b2b/pos/${encodeURIComponent('RB/26/77310')}/lines/00010/substitutes`, 'op@x.in');
        assert.equal(subs.body.substitutes[0].material, 'F10011');
        assert.equal((await call('POST', '/b2b/lines/action', 'op@x.in', { poNo: 'RB/26/77310', poItem: '00010', type: 'SUBSTITUTE', material: 'F30001' })).body.result.ok, false, 'not a valid substitute');
        const sub = await call('POST', '/b2b/lines/action', 'op@x.in', { poNo: 'RB/26/77310', poItem: '00010', type: 'SUBSTITUTE', material: 'F10011' });
        assert.equal(sub.body.result.ok, true, JSON.stringify(sub.body));
        po = (await call('GET', '/b2b/pos', 'op@x.in')).body.pos.find((p) => p.poNo === 'RB/26/77310');
        l = po.lines.find((x) => x.poItem === '00010');
        assert.equal(l.orderItem.material, 'F10011'); assert.equal(l.queueState, 'RESOLVED');
        // mapping: super user only, then the line joins the existing order
        assert.equal((await call('POST', '/b2b/lines/action', 'op@x.in', { poNo: 'RB/26/77310', poItem: '00030', type: 'MAP_ARTICLE', material: 'F10002' })).status, 403);
        const map = await call('POST', '/b2b/lines/action', 'ap@x.in', { poNo: 'RB/26/77310', poItem: '00030', type: 'MAP_ARTICLE', material: 'F10002' });
        assert.equal(map.body.result.ok, true, JSON.stringify(map.body));
        po = (await call('GET', '/b2b/pos', 'op@x.in')).body.pos.find((p) => p.poNo === 'RB/26/77310');
        assert.ok(po.lines.find((x) => x.poItem === '00030').salesItem);
        // customer rules: admin only, kept in SAP
        assert.equal((await call('PUT', '/b2b/rules', 'op@x.in', { soldTo: '300050', priceMode: 'T', tolPerPc: 0.3 })).status, 403);
        assert.equal((await call('PUT', '/b2b/rules', 'admin@x.in', { soldTo: '300050', channel: '30', priceMode: 'T', tolPerPc: 0.25, freshness: 40, transitDays: 2 })).status, 200);
        const rules = await call('GET', '/b2b/rules', 'op@x.in');
        const r = rules.body.rules.find((x) => x.soldTo === '300050');
        assert.equal(r.priceMode, 'T'); assert.equal(r.tolPerPc, 0.25); assert.equal(r.freshness, 40);
        const rep = await call('GET', '/reports/po-conversion', 'view@x.in');
        assert.ok(rep.body.report.rows.length >= 14);
        const audit = await call('GET', '/admin/audit', 'admin@x.in');
        assert.ok(JSON.stringify(audit.body).includes('B2B_APPROVE'));
    } finally { s.close(); }
});

test('ABAP engine results are read in the same shape as the JS engine', () => {
    const B2B = require('../b2b');
    const abap = { poItem: '00010', outcome: 'ON_ORDER', reason: { code: '', text: '' }, queue: '', createMrpRecord: '', checks: [], warnings: [], fefo: [], freshQty: 10,
        price: { mode: 'E', zslp: 12, zcmt: 0, zcmtGiven: '', diff: 0, tol: 0, zcmtAmount: 0, zmdfAmount: 0, zdo5Amount: 0 } };
    const n = B2B.normResult(abap);
    assert.equal(n.reason, null); assert.equal(n.queue, null); assert.equal(n.createMrpRecord, false);
    assert.equal(n.price.zcmt, null); assert.equal(n.price.diff, null); assert.equal('zcmtGiven' in n.price, false);
    const rej = B2B.normResult({ ...abap, outcome: 'REJECTED', reason: { code: '12', text: 'x' }, queue: 'PRICE', price: { ...abap.price, zcmtGiven: 'X', zcmt: 11, diff: 1 } });
    assert.equal(rej.reason.code, '12'); assert.equal(rej.queue, 'PRICE'); assert.equal(rej.price.zcmt, 11); assert.equal(rej.price.diff, 1);
    assert.equal(B2B.normResult(null), null);
});

test('service level: case fill and line fill against the PO, rejected lines count, memos do not', () => {
    const SC = require('../scorecard');
    const sap = require('../sap');
    const order = (salesOrder, items, extra = {}) => {
        const s = sap.SERVICE0();
        for (const i of items) sap.serviceLine(s, i.qty, i.delivered, i.rejection);
        const live = items.filter((i) => !i.rejection);
        return { salesOrder, category: 'ORDER', soldTo: '300010', soldToName: 'A', shipTo: '400101', requestedDate: '2026-12-10', createdOn: '2026-12-08',
            orderedQty: live.reduce((a, i) => a + i.qty, 0), confirmedQty: live.reduce((a, i) => a + i.qty, 0), deliveredQty: live.reduce((a, i) => a + i.delivered, 0), netValue: 1, ...s, ...extra };
    };
    const orders = [
        order('1', [{ qty: 100, delivered: 100 }, { qty: 50, delivered: 50 }]),                       // 2 of 2 lines, 150 of 150 cases
        order('2', [{ qty: 100, delivered: 80 }, { qty: 50, delivered: 0, rejection: 'M3' }]),         // 0 of 2 lines, 80 of 150 cases
        order('3', [{ qty: 20, delivered: 20 }, { qty: 10, delivered: 0, rejection: 'Z4' }]),          // duplicate line ignored: 1 of 1, 20 of 20
        { salesOrder: '9', category: 'CREDIT_REQ', soldTo: '300010', createdOn: '2026-12-09', orderedQty: 10, deliveredQty: 0 }, // memo: not counted
    ];
    const dl = [{ goodsIssued: true, goodsIssueDate: '2026-12-09', items: ['1', '2', '3'].map((s) => ({ salesOrder: s })) }];
    const r = SC.build({ orders, deliveries: dl, today: '2026-12-20' });
    assert.equal(r.overall.orders, 3);
    assert.equal(r.overall.fillRate, Math.round((250 / 320) * 1000) / 10);   // 78.1
    assert.equal(r.overall.lineFillRate, Math.round((3 / 5) * 1000) / 10);   // 60
    assert.equal(r.rows[0].missReasons[0].reason, 'Lines rejected');
    assert.ok(r.rows[0].below.some((b) => b.startsWith('Line fill')));
});

test('value help in RFC mode reuses the Order to Cash customer and material search', async () => {
    const sap = require('../sap');
    const vh = require('../valuehelp');
    const keep = { source: sap.source, rfcCall: sap.rfcCall };
    const calls = [];
    sap.source = () => 'rfc';
    sap.rfcCall = async (action, payload) => {
        calls.push([action, payload]);
        if (action === 'CUSTOMER_SEARCH') return { ROWS: [{ KUNNR: '0000300010', NAME1: 'Reliance Retail', ORT01: 'Mumbai', VKORG: '1000', VTWEG: '20' }, { KUNNR: '0000300010', NAME1: 'Reliance Retail', ORT01: 'Mumbai', VKORG: '1000', VTWEG: '30' }] };
        return { ROWS: [{ MATNR: '000000000010001234', MAKTX: 'Boroplus 80ml', EAN11: '8901', KDMAT: 'RR-55', MEINS: 'EA' }] };
    };
    try {
        vh.clear();
        const c = await vh.values('soldTo', { q: 'reliance', ctx: { salesOrg: '1000' } });
        assert.deepEqual(calls[0], ['CUSTOMER_SEARCH', { TERM: 'RELIANCE', VKORG: '1000', MAX_ROWS: 100 }]);
        assert.equal(c.values.length, 1);                       // one row per customer, not per sales area
        assert.equal(c.values[0].code, '300010');
        const a = await vh.values('customerMaterial', { q: 'RR', ctx: { soldTo: '300010' } });
        assert.equal(a.values[0].code, 'RR-55');
        assert.equal(a.values[0].extra.material, '10001234');
        assert.deepEqual((await vh.values('customerMaterial', { q: 'RR' })).values, []); // no retailer chosen: no RFC call
    } finally { Object.assign(sap, keep); vh.clear(); }
});

test('live master data from Logistic Hub ZTMS_SRV: plants, customers (incl. exact number beyond the cap), materials', async () => {
    const vh = require('../valuehelp');
    const keepFetch = global.fetch;
    const keepEnv = process.env.MTCC_TMS_ODATA_BASE;
    const urls = [];
    process.env.MTCC_TMS_ODATA_BASE = 'https://gw.example.net/api/NGD/ZTMS_SRV';
    global.fetch = async (u, o) => {
        urls.push(decodeURIComponent(u));
        assert.equal(o.headers.Authorization, undefined);  // the gateway signs in, the app sends no password
        const rows = u.includes('PlantSet') ? [{ Werks: '1001', Name1: 'Pondicherry', Ort01: 'Puducherry', Regio: 'PY' }]
            : decodeURIComponent(u).includes("Kunnr eq '0000912345'") ? [{ Kunnr: '0000912345', Name1: 'Spencer Retail', Ort01: 'Kolkata', Zone: 'West Bengal' }]
            : decodeURIComponent(u).includes("Kunnr eq '0000300030'") ? [{ Kunnr: '0000300030', Name1: 'Narangi Stores', Ort01: 'Guwahati', Zone: 'Assam' }]
            : decodeURIComponent(u).includes('Kunnr eq') ? []
            : u.includes('CustomerSet') ? [{ Kunnr: '0000300010', Name1: 'Reliance Retail', Ort01: 'Mumbai', Zone: 'Maharashtra' }]
            : [{ Matnr: '000000000010001234', Maktx: 'Boroplus 80ml', Spart: '10', Meins: 'EA', CasePack: '48', Brand: 'BOROPLUS', Mtart: 'FERT' }];
        return { ok: true, status: 200, text: async () => JSON.stringify({ d: { results: rows } }) };
    };
    try {
        vh.clear();
        assert.equal((await vh.values('plant', {})).values[0].text, 'Pondicherry');
        assert.equal((await vh.values('soldTo', { q: 'reliance' })).values[0].code, '300010');
        assert.equal((await vh.values('soldTo', { q: '912345' })).values[0].text, 'Spencer Retail');
        // a part number beyond the 5000 cap: 30003 already finds 300030 (one-digit completions), and so does 300030
        assert.deepEqual((await vh.values('soldTo', { q: '30003' })).values.map((v) => v.code), ['300030']);
        assert.equal((await vh.values('soldTo', { q: '300030' })).values[0].text, 'Narangi Stores');
        const n = urls.length;
        await vh.values('soldTo', { q: '30003' });
        assert.equal(urls.length, n, 'lookups are cached (missing numbers too)');
        const m = (await vh.values('material', { q: 'boro' })).values[0];
        assert.equal(m.code, '10001234'); assert.equal(m.extra.casePack, 48);
        assert.ok(urls.some((u) => u.includes("Mtart eq 'FERT'")));
        assert.match(require('../sap').systemLabel(), /live from SAP/);
    } finally { global.fetch = keepFetch; if (keepEnv === undefined) delete process.env.MTCC_TMS_ODATA_BASE; else process.env.MTCC_TMS_ODATA_BASE = keepEnv; vh.clear(); }
});

test('supply protection API: approvers maintain, everyone sees, what-if check, engine warning', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'ap@x.in', roles: ['operator', 'approver'], scope: {} });
        const wl = await call('GET', '/worklist', 'op@x.in');
        const l = (wl.body.lines || wl.body.rows || wl.body)[0];
        const object = { material: l.material, plant: l.plant, bucket: 'MONTH', mode: 'ENFORCE', groups: [{ name: 'Key accounts', qty: 999999, match: { customerGroup: ['ZZ'] } }] };
        assert.equal((await call('PUT', '/supply-protection', 'op@x.in', { object })).status, 403);
        assert.equal((await call('PUT', '/supply-protection', 'ap@x.in', { object: { ...object, groups: [] } })).status, 400);
        const saved = await call('PUT', '/supply-protection', 'ap@x.in', { object });
        assert.equal(saved.status, 200, JSON.stringify(saved.body));
        assert.equal((await call('PUT', '/supply-protection', 'ap@x.in', { object })).status, 400);          // same material + plant + dates twice
        const view = await call('GET', '/supply-protection', 'view@x.in');
        assert.equal(view.body.objects.length, 1); assert.equal(view.body.canEdit, false);
        const chk = await call('POST', '/supply-protection/check', 'op@x.in', { material: l.material, plant: l.plant, qty: 10, free: 50, customerGroup: 'Z9' });
        assert.equal(chk.body.confirmable, 0); assert.equal(chk.body.enforce, true);
        const id = view.body.objects[0].id;
        assert.equal((await call('PUT', '/supply-protection', 'ap@x.in', { id, remove: true })).status, 200);
        assert.equal((await call('GET', '/supply-protection', 'view@x.in')).body.objects.length, 0);
    } finally { s.close(); }
});

test('item MRP on the order (VBAP-ZZMRP): PO MRP when checked, else the MRP of the first FEFO batch', () => {
    assert.equal(B2B.evaluateLine(line(), ctx()).itemMrp, 100);
    // MRP check off and the PO says 120: the item must not be tied to 120 (no stock at 120); it takes the FEFO batch's MRP
    const off = B2B.evaluateLine(line({ mrp: 120 }), ctx({ rule: { ...B2B.DEFAULT_RULE, mrpCheck: false }, batches: [batch({ batch: 'A', mrp: 95, mfgDate: '2026-04-01', expiryDate: '2028-04-01' }), batch({ batch: 'B', mrp: 100 })] }));
    assert.equal(off.outcome, 'ON_ORDER');
    assert.equal(off.fefo[0].batch, 'A');
    assert.equal(off.itemMrp, 95);
});

test('simulate POs again (converted ones too, nothing saved) and the admin "check only" switch', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        const run = await call('POST', '/b2b/run', 'op@x.in', { poNos: ['QH-7781902'] });
        assert.equal(run.body.result.runs[0].status, 'S');
        const before = (await call('GET', '/b2b/pos', 'view@x.in')).body.pos.find((p) => p.poNo === 'QH-7781902');
        // a viewer may simulate (read only); converted PO, every line, SAP values on the lines that go on the order
        const sim = await call('POST', '/b2b/simulate', 'view@x.in', { poNos: ['QH-7781902'] });
        assert.equal(sim.status, 200, JSON.stringify(sim.body));
        const r = sim.body.result.runs[0];
        assert.equal(r.simulated, true); assert.equal(r.testRun, true);
        assert.equal(r.lines.length, before.lines.length);
        const on = r.lines.filter((l) => l.outcome === 'ON_ORDER');
        assert.ok(on.length && on.every((l) => l.sapNetValue > 0 && l.sapConfirmed > 0));
        assert.equal(r.sapNetValue, on.reduce((a, l) => Math.round((a + l.sapNetValue) * 100) / 100, 0));
        const after = (await call('GET', '/b2b/pos', 'view@x.in')).body.pos.find((p) => p.poNo === 'QH-7781902');
        assert.equal(after.salesOrder, before.salesOrder); assert.equal(after.status, before.status);
        assert.equal((await call('POST', '/b2b/simulate', 'view@x.in', { poNos: [] })).status, 400);
        assert.equal((await call('POST', '/b2b/simulate', 'view@x.in', { poNos: ['NOT-MINE-1'] })).status, 403);

        // a PO older than the list period (45 days) can still be simulated / decided by number
        const sapMod = require('../sap');
        const realPos = sapMod.b2bPos;
        sapMod.b2bPos = async (o = {}) => (await realPos(o)).filter((p) => o.days === 0 || p.poNo !== 'QH-7781902');
        router._test.forget();
        try {
            assert.ok(!(await call('GET', '/b2b/pos', 'view@x.in')).body.pos.some((p) => p.poNo === 'QH-7781902'), 'not in the 45-day list');
            const old = await call('POST', '/b2b/simulate', 'view@x.in', { poNos: ['QH-7781902'] });
            assert.equal(old.status, 200, JSON.stringify(old.body));
            assert.equal(old.body.result.runs[0].simulated, true);
        } finally { sapMod.b2bPos = realPos; router._test.forget(); }

        // check only: admin only, with a reason; postings refused, checks and simulations still run
        assert.equal((await call('PUT', '/admin/sap-mode', 'op@x.in', { checkOnly: true, reason: 'UAT in production' })).status, 403);
        assert.equal((await call('PUT', '/admin/sap-mode', 'admin@x.in', { checkOnly: true })).status, 400);
        assert.equal((await call('PUT', '/admin/sap-mode', 'admin@x.in', { checkOnly: true, reason: 'UAT in production' })).body.checkOnly, true);
        assert.equal((await call('GET', '/me', 'op@x.in')).body.checkOnly, true);
        const chk = await call('POST', '/b2b/run', 'op@x.in', { poNos: ['RC-INDENT-2291'], testRun: true });
        assert.equal(chk.body.result.runs[0].testRun, true);
        const refused = await call('POST', '/b2b/run', 'op@x.in', { poNos: ['RC-INDENT-2291'] });
        assert.equal(refused.body.result.ok, false);
        assert.match(refused.body.result.messages[0].text, /Check only/);
        assert.equal((await call('GET', '/b2b/pos', 'view@x.in')).body.pos.find((p) => p.poNo === 'RC-INDENT-2291').status, '');
        assert.equal((await call('POST', '/b2b/simulate', 'view@x.in', { poNos: ['RC-INDENT-2291'] })).status, 200);
        assert.ok((await call('GET', '/admin/audit', 'admin@x.in')).body.entries.some((a) => a.action === 'CHECK_ONLY_ON'));
        assert.equal((await call('PUT', '/admin/sap-mode', 'admin@x.in', { checkOnly: false, reason: 'UAT finished' })).body.checkOnly, false);
        assert.equal((await call('GET', '/me', 'op@x.in')).body.checkOnly, false);
    } finally { s.close(); }
});
