const test = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
const M = require('../tmsMirror');

const world = () => ({
    carriers: [{ id: 'C1', code: '0000210919', name: 'VRL LOGISTICS LTD.' }],
    indents: [{ id: 'IND1', unitId: 'UN13', laneId: 'LN-A-B', fromLocId: 'A', toLocId: 'B', vehicleType: '15T', shippingType: '01', material: 'Talc', cases: 120, vehicles: 2, qty: 30, requiredAt: '2026-12-01T10:00:00Z', status: 'Allocated', createdBy: 'ho', createdAt: '2026-11-29T00:00:00Z', remarks: [], offers: [],
        items: [{ itemNo: 10, carrierId: 'C1', cases: 120, vehicles: 2, qty: 30, rate: 10000, per: 'KG', currency: 'INR', requiredAt: '2026-12-01T10:00:00Z', status: 'Submitted', expiresAt: 'x', orderId: 'ORD1', mail: { sent: true, to: 'v@x.in' },
            units: [{ driver: 'Ram', phone: '9876543210', vehicleNo: 'HR01AB1234' }, { driver: 'Shyam', phone: '9876543211', vehicleNo: 'HR01AB1235' }] }] }],
    orders: [{ id: 'ORD1', oin: 'OIN-UN13-1', unitId: 'UN13', customerId: '', mode: 'FTL', vehicleType: '15T', vehicles: 2, qty: 30, status: 'Open', po: '', so: '', material: 'Talc', createdAt: 't', createdBy: 'ho', stops: [] }],
    shipments: [{ sin: 'SIN1', orderId: 'ORD1', indentId: 'IND1', indentItem: 10, carrierId: 'C1', vehicleNo: 'HR01AB1234', driver: 'Ram', phone: '9876543210', status: 'Assigned', fromLocId: 'A', toLocId: 'B', lr: 'LR1', unitId: 'UN13', pos: { lat: 1, lon: 2 }, events: [{ at: 'x' }], log: [{ at: 'y' }], progress: 0.3, departPhoto: 'BASE64' }],
    invoices: [{ id: 'INV-1', sin: 'SIN1', carrierId: 'C1', unitId: 'UN13', status: 'Pending (Logistics)', amount: 12000, miro: '', date: '2026-12-03', vehicleNo: 'HR01AB1234', history: [] }],
    vouchers: [{ id: 'V1', carrierId: 'C1', amount: 1, status: 'Draft', date: 'd', invoices: [] }], notes: [{ id: 'N1', kind: 'Debit', carrierId: 'C1', amount: 1, reason: 'r', date: 'd', sin: 'SIN1' }],
});

test('rows: indent, item (vendor code and name), units, order, shipment, invoice, other; parents first; tracking noise left out', () => {
    const r = M.rowsOf(world());
    assert.deepEqual(r.map((x) => x.table), ['ZTMS_INDENT', 'ZTMS_INDENT_IT', 'ZTMS_INDENT_UN', 'ZTMS_INDENT_UN', 'ZTMS_ORDER', 'ZTMS_SHIPMENT', 'ZTMS_FRT_INV', 'ZTMS_TXN', 'ZTMS_TXN', 'ZTMS_ACTLOG']);
    const it = r[1].row; assert.equal(it.indent_id, 'IND1'); assert.equal(it.item_no, '00010'); assert.equal(it.carrier_code, '0000210919'); assert.equal(it.mail_sent, 'X'); assert.equal(it.mail_to, 'v@x.in');
    assert.deepEqual([r[2].row.unit_no, r[2].row.driver, r[2].row.vehicle_no, r[3].row.unit_no], ['001', 'Ram', 'HR01AB1234', '002']);
    const sh = r[5].row; assert.equal(sh.item_no, '00010'); assert.equal(sh.carrier_code, '0000210919');
    for (const k of ['pos', 'events', 'log', 'progress', 'departPhoto']) assert.ok(!sh.payload.includes(`"${k}"`), k);
    assert.equal(JSON.parse(r[0].row.payload).items, undefined);
    assert.ok(r.every((x) => /^[0-9a-f]{40}$/.test(x.hash)));
});

test('a vehicle ping changes nothing that is mirrored; a real change does', () => {
    const w = world(), a = M.rowsOf(w).find((x) => x.table === 'ZTMS_SHIPMENT').hash;
    w.shipments[0].pos = { lat: 9, lon: 9 }; w.shipments[0].progress = 0.9; w.shipments[0].events.push({ at: 'z' });
    assert.equal(M.rowsOf(w).find((x) => x.table === 'ZTMS_SHIPMENT').hash, a);
    w.shipments[0].status = 'In Transit';
    assert.notEqual(M.rowsOf(w).find((x) => x.table === 'ZTMS_SHIPMENT').hash, a);
});

// tiny stand-in for the pg pool: just enough for the mirror's own SQL
function fakePool() {
    const t = new Map();
    return { t, async query(sql, p = []) {
        if (/^CREATE TABLE/.test(sql)) return { rows: [] };
        if (/^SELECT tbl, ekey, hash/.test(sql)) return { rows: [...t.values()] };
        if (/INSERT INTO emami_apps.tms_sap_mirror/.test(sql)) {
            const k = `${p[0]}|${p[1]}`, cur = t.get(k);
            if (/'ok'/.test(sql.split('VALUES')[1].slice(0, 40))) t.set(k, { tbl: p[0], ekey: p[1], hash: p[2], state: 'ok', attempts: 0, next_try: null });
            else t.set(k, { tbl: p[0], ekey: p[1], hash: p[2], state: 'failed', error: p[3], attempts: (cur ? cur.attempts : 0) + 1, next_try: new Date(Date.now() + 30000).toISOString() });
            return { rows: [] };
        }
        return { rows: [], rowCount: 0 };
    } };
}

test('sync: sends everything once, then only what changed; a refused row is retried later, not every cycle', async () => {
    const w = world(), pool = fakePool(), sent = []; let bad = false;
    const m = M.create({ pool, readDb: async () => JSON.parse(JSON.stringify(w)), sapReady: () => true, sapWrite: async (r) => { sent.push(`${r.table}:${r.key}`); if (bad && r.table === 'ZTMS_ORDER') return { ok: false, message: 'SAP says no' }; return { ok: true }; } });
    let r = await m.sync(); assert.equal(r.sent, 10); assert.equal(sent.length, 10);
    r = await m.sync(); assert.equal(r.sent, 0); assert.equal(sent.length, 10);                       // nothing changed, nothing sent
    w.indents[0].items[0].units[1].driver = 'Mohan'; w.orders[0].status = 'Allocated'; bad = true;
    r = await m.sync(); assert.equal(r.sent, 1); assert.equal(r.failed, 1); assert.match(r.error, /SAP says no/);
    assert.equal(pool.t.get('ZTMS_INDENT_UN|IND1-00010-2').state, 'ok'); assert.equal(pool.t.get('ZTMS_ORDER|ORD1').state, 'failed');
    const n = sent.length; r = await m.sync(); assert.equal(sent.length, n);                         // failed row waits for its retry time
    pool.t.get('ZTMS_ORDER|ORD1').next_try = new Date(Date.now() - 1000).toISOString(); bad = false;
    r = await m.sync(); assert.equal(r.sent, 1); assert.equal(pool.t.get('ZTMS_ORDER|ORD1').state, 'ok');
});

test('sync: SAP down stops after three failures; SAP not connected sends and records nothing', async () => {
    const w = world(), pool = fakePool(); let calls = 0;
    const down = M.create({ pool, readDb: async () => w, sapReady: () => true, sapWrite: async () => { calls++; throw new Error('SAP is not reachable'); } });
    const r = await down.sync(); assert.equal(calls, 3); assert.equal(r.failed, 3); assert.match(r.error, /not reachable/);
    const off = M.create({ pool: fakePool(), readDb: async () => w, sapReady: () => false, sapWrite: async () => { throw new Error('must not be called'); } });
    assert.deepEqual(await off.sync(), { skipped: 'sap-simulated' });
});
