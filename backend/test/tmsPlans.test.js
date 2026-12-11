const test = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
const P = require('../tmsPlans');

const L = (material, from, to, pcs, leg = 1, extra = {}) => ({ material, desc: `Mat ${material}`, from, to, pcs, cases: pcs / 12, leg, truck: 'T001', ...extra });

test('buildPos: one PO per from -> to pair, materials merged, ref fits SAP\'s 12 characters, kind from the legs', () => {
    const pos = P.buildPos(P.cleanLines([L('400001798', 'UN13', 'DP44', 120), L('400001792', 'UN13', 'DP44', 240), L('400001798', 'UN13', 'DP44', 24), L('400001798', 'UN13', 'DP02', 12), L('400001798', 'DP29', 'DP10', 60, 3)]), 123456);
    assert.deepEqual(pos.map((p) => p.key), ['DP29>DP10', 'UN13>DP02', 'UN13>DP44']);
    const a = pos[2]; assert.deepEqual(a.items.map((i) => [i.matnr, i.qty]), [['400001792', 240], ['400001798', 144]]); assert.equal(a.kind, 'Unit → depot / MWH');
    assert.equal(pos[0].kind, 'Depot → depot'); assert.ok(pos.every((p) => p.ref.length <= 12 && p.status === 'Pending'));
    assert.equal(pos[0].ref, 'TT123456-1');
});

test('cleanLines refuses bad input', () => {
    assert.throws(() => P.cleanLines([]), /no lines/);
    assert.throws(() => P.cleanLines([L('1', 'A1', 'A1', 5)]), /same/);
    assert.throws(() => P.cleanLines([L('1', 'UN13', 'DP44', 0)]), /above zero/);
    assert.throws(() => P.cleanLines([L('1', 'UN13', 'DP44', 0.4)]), /above zero/);              // rounds to 0
    assert.equal(P.cleanLines([L('1', 'UN13', 'DP44', 1.4)])[0].pcs, 1);
    assert.throws(() => P.cleanLines([L('bad code!', 'UN13', 'DP44', 5)]), /material/);
    assert.throws(() => P.cleanLines([L('1', 'UN13', 'D', 5)]), /plant/);
    assert.equal(P.cleanLines([L('0000400001798', 'un13', 'dp44', 5)])[0].material, '400001798');     // leading zeros and case are normalised
});

function fakePool() {
    const rows = []; let seq = 0;
    return { rows, async query(sql, p = []) {
        if (/^CREATE TABLE|^ALTER TABLE/.test(sql)) return { rows: [] };
        if (/SET status = 'Superseded'/.test(sql)) { rows.forEach((r) => { if (r.status === 'Released' && r.plan_date === p[0] && r.id !== p[1]) r.status = 'Superseded'; }); return { rows: [] }; }
        if (/SET status = 'Released'/.test(sql)) { const r = rows.find((x) => x.id === p[0]); r.status = 'Released'; r.released_by = p[1]; r.released_at = 't'; r.dispatch_mail = JSON.parse(p[2]); return { rows: [] }; }
        if (/SELECT id, plan_date, name, released_at/.test(sql)) return { rows: rows.filter((r) => r.status === 'Released' && r.plan_date).sort((a, b) => (a.plan_date < b.plan_date ? 1 : -1)) };
        if (/WHERE status = 'Released' AND plan_date/.test(sql)) return { rows: rows.filter((r) => r.status === 'Released' && r.plan_date === p[0]).map((r) => JSON.parse(JSON.stringify(r))) };
        if (/^INSERT INTO emami_apps.tms_dp_plan/.test(sql)) { const r = { id: ++seq, status: 'Draft', saved_at: 't', by_user: p[0], plan_date: p[1], name: p[2], division: p[3], lines: JSON.parse(p[4]), pos: JSON.parse(p[5]) }; rows.push(r); return { rows: [{ id: r.id }] }; }
        if (/^UPDATE emami_apps.tms_dp_plan SET pos/.test(sql)) { rows.find((r) => r.id === p[0]).pos = JSON.parse(p[1]); return { rows: [] }; }
        if (/^SELECT \* FROM emami_apps.tms_dp_plan/.test(sql)) return { rows: rows.filter((r) => r.id === p[0]).map((r) => JSON.parse(JSON.stringify(r))) };
        if (/^SELECT id, saved_at/.test(sql)) return { rows: rows.map((r) => ({ ...r, n: r.lines.length })).reverse() };
        if (/^DELETE/.test(sql)) { const i = rows.findIndex((r) => r.id === p[0]); if (i >= 0) rows.splice(i, 1); return { rows: [] }; }
        return { rows: [] };
    } };
}
const users = { planner: { email: 'p@x', roles: ['Distribution Planner'], perms: new Set(['plan.view', 'plan.save', 'plan.po', 'plan.release']) }, viewer: { email: 'v@x', roles: ['Control Tower'], perms: new Set(['plan.view']) }, saver: { email: 's@x', roles: ['X'], perms: new Set(['plan.view', 'plan.save']) } };
const mk = (sapSto, extra = {}) => { const pool = fakePool(), mirrored = []; const s = P.create({ pool, getUser: async (c) => users[c.who], sapSto, mirror: async (r) => { mirrored.push(r); return { ok: true }; }, ...extra }); return { ...s, pool, mirrored }; };
const body = { planDate: '2026-11-29', name: 'Nov 29', division: 'CCD', lines: [L('400001798', 'UN13', 'DP44', 120), L('400001792', 'UN13', 'DP44', 240), L('400001798', 'DP29', 'DP10', 60, 3)] };

test('save: needs plan.save, stores lines and the POs, copy goes to SAP; viewer can read but not save', async () => {
    const m = mk(async () => ({}));
    await assert.rejects(m.api.save({ who: 'viewer' }, body), /permission/);
    const s = await m.api.save({ who: 'saver' }, body); assert.equal(s.pos.length, 2); assert.equal(s.lineCount, 3); assert.equal(s.created, 0);
    assert.equal((await m.api.list({ who: 'viewer' })).plans.length, 1); assert.equal((await m.api.get({ who: 'viewer' }, s.id)).lines.length, 3);
    assert.equal(m.mirrored[0].row.entity, 'DPPLAN'); assert.equal(m.mirrored[0].table, 'ZTMS_TXN');
    await assert.rejects(m.api.get({ who: 'viewer' }, 99), /Unknown plan/);
});

test('sto: check creates nothing; create keeps the PO number; a refused PO is marked failed and can be retried; created POs are never sent twice', async () => {
    const calls = []; let refuse = true;
    const m = mk(async (o) => { calls.push(o); if (!o.test && refuse && o.supplier === 'DP29') throw new Error('Material 400001798 is blocked'); return { ok: true, poNumber: o.test ? '' : `55${calls.length}`, message: o.test ? 'Check passed' : 'created' }; });
    const s = await m.api.save({ who: 'planner' }, body);
    await assert.rejects(m.api.sto({ who: 'saver' }, s.id, {}), /permission/);
    let r = await m.api.sto({ who: 'planner' }, s.id, { test: true });
    assert.equal(r.created, 0); assert.ok(r.pos.every((p) => p.check.ok && p.status === 'Pending')); assert.ok(calls.every((c) => c.test));
    calls.length = 0;
    r = await m.api.sto({ who: 'planner' }, s.id, {});
    assert.equal(r.created, 1); assert.equal(r.failed, 1);
    const ok = r.pos.find((p) => p.status === 'Created'), bad = r.pos.find((p) => p.status === 'Failed');
    assert.equal(ok.from, 'UN13'); assert.equal(bad.from, 'DP29'); assert.ok(ok.poNumber); assert.match(bad.message, /blocked/);
    assert.deepEqual(calls.map((c) => c.items.length).sort(), [1, 2]);                       // the pair with two materials went as ONE PO with two items
    assert.equal(m.mirrored.at(-1).row.entity, 'DPPLAN');
    calls.length = 0; refuse = false;
    r = await m.api.sto({ who: 'planner' }, s.id, {});                                       // retry: only the failed one is sent
    assert.equal(calls.length, 1); assert.equal(r.created, 2); assert.equal(r.failed, 0);
    calls.length = 0; r = await m.api.sto({ who: 'planner' }, s.id, {}); assert.equal(calls.length, 0);
    await assert.rejects(m.api.remove({ who: 'saver' }, s.id), /already created/);
});

test('sto: only the selected POs; delete allowed while nothing is created; a second request while one runs is refused', async () => {
    let release; const gate = new Promise((res) => { release = res; });
    const m = mk(async (o) => { await gate; return { ok: true, poNumber: '5500', message: 'created' }; });
    const s = await m.api.save({ who: 'planner' }, body);
    const first = m.api.sto({ who: 'planner' }, s.id, { keys: ['DP29>DP10'] });
    await new Promise((r) => setImmediate(r));
    await assert.rejects(m.api.sto({ who: 'planner' }, s.id, {}), /right now/);
    release(); const r = await first; assert.equal(r.created, 1); assert.equal(r.pos.find((p) => p.key === 'UN13>DP44').status, 'Pending');
    const t = await m.api.save({ who: 'planner' }, body); assert.deepEqual(await m.api.remove({ who: 'planner' }, t.id), { deleted: t.id });
});

test('created PO keeps SAP\'s document type; depots get a prepared (not sent) mail with the plants\' addresses; no address is reported', async () => {
    const sent = [];
    const m = mk(async (o) => ({ ok: true, poNumber: '5500123456', docType: o.supplier === 'UN13' ? 'ZST' : 'ZUB', message: 'created' }), { plantEmails: async () => ({ DP44: 'depotambala@x.in', DP12: 'depotjaipur@x.in' }), sendMail: async (x) => { sent.push(x); return { sent: true }; } });
    const s = await m.api.save({ who: 'planner' }, { name: 'ab', lines: [L('400001798', 'DP44', 'DP12', 120, 3), L('400001792', 'DP29', 'DP10', 60, 3)] });
    const r = await m.api.sto({ who: 'planner' }, s.id, {});
    const a = r.pos.find((p) => p.from === 'DP44');
    assert.equal(a.docType, 'ZUB'); assert.equal(a.poNumber, '5500123456');
    assert.deepEqual(a.mail.map((x) => [x.role, x.to, x.sent, !!x.simulated]), [['Supplying depot', 'depotambala@x.in', false, true], ['Receiving depot', 'depotjaipur@x.in', false, true]]);
    assert.equal(sent.length, 0);                                                                    // simulated until TMS_PO_MAIL=on
    const b = r.pos.find((p) => p.from === 'DP29'); assert.match(b.mail[0].error, /No e-mail address for plant DP29/);
    process.env.TMS_PO_MAIL = 'on';
    try {
        const m2 = mk(async () => ({ ok: true, poNumber: '5500123457', docType: 'ZST', message: 'created' }), { plantEmails: async () => ({ DP44: 'depotambala@x.in', DP12: 'depotjaipur@x.in' }), sendMail: async (x) => { sent.push(x); return { sent: true }; } });
        const s2 = await m2.api.save({ who: 'planner' }, { lines: [L('400001798', 'DP44', 'DP12', 120, 3)] });
        const r2 = await m2.api.sto({ who: 'planner' }, s2.id, {}); assert.deepEqual(r2.pos[0].mail.map((x) => x.sent), [true, true]);
        assert.equal(sent.length, 2); assert.match(sent[0].text, /5500123457 \(ZST\)/); assert.match(sent[0].text, /400001798/); assert.match(sent[0].subject, /DP44 → DP12/);
    } finally { delete process.env.TMS_PO_MAIL; }
});

test('tracker: each PO shows how far it is in the chain, from the PO to the goods receipt; the first open step is the active one', async () => {
    const po = { key: 'DP44>DP12', from: 'DP44', to: 'DP12', status: 'Created', poNumber: '5500123456', docType: 'ZST', mail: [{ role: 'Supplying depot', to: 'a@x', sent: false, simulated: true }] };
    const step = (t, k) => t.find((x) => x.key === k);
    let t = P.trackerOf(po, 7, { indents: [], shipments: [], invoices: [] }, Date.parse('2026-12-02T00:00:00Z'));
    assert.deepEqual(t.map((x) => x.state).slice(0, 4), ['done', 'done', 'active', 'todo']);
    const db = { indents: [{ id: 'IND1', status: 'Allocated', poRef: { planId: 7, poKey: 'DP44>DP12', poNumber: '5500123456' }, items: [{ itemNo: 10, status: 'Submitted', vehicles: 2, units: [{}, {}], orderId: 'ORD1' }] }, { id: 'IND0', status: 'Cancelled', poRef: { planId: 7, poKey: 'DP44>DP12' }, items: [] }, { id: 'INDX', status: 'Open', poRef: { planId: 8, poKey: 'DP44>DP12' }, items: [] }],
        shipments: [{ sin: 'S1', orderId: 'ORD1', status: 'Assigned', vehicleNo: 'HR1', invoices: [{ no: '9', ewbNo: '331', ewbStatus: 'A', ewbValid: '2099-01-01' }], deliveries: [{ no: '80001' }], eccShipmentNo: '600012' }, { sin: 'S2', orderId: 'ORD1', status: 'Assigned', vehicleNo: 'HR2', invoices: [], obd: { number: '80002' }, sapShipment: { number: '600013' } }], invoices: [] };
    t = P.trackerOf(po, 7, db, Date.parse('2026-12-02T00:00:00Z'));
    assert.equal(step(t, 'indent').state, 'done'); assert.match(step(t, 'indent').detail, /IND1/); assert.doesNotMatch(step(t, 'indent').detail, /IND0|INDX/);
    assert.equal(step(t, 'truck').state, 'done'); assert.match(step(t, 'truck').detail, /2 of 2/);
    assert.equal(step(t, 'obd').state, 'done'); assert.match(step(t, 'obd').detail, /80001/); assert.equal(step(t, 'shipment').state, 'done');
    assert.equal(step(t, 'invoice').state, 'active'); assert.match(step(t, 'invoice').detail, /1 invoice\(s\) on the vehicle, 1 with an active e-way bill/);   // S2 has no invoice yet
    assert.deepEqual(t.filter((x) => x.state === 'active').map((x) => x.key), ['invoice']);
    assert.ok(t.slice(t.findIndex((x) => x.key === 'invoice') + 1).every((x) => x.state === 'todo'));
});

test('release: HO releases one plan per day (needs plan.release and every PO created), the earlier release is superseded, each dispatch plant gets a summary with PO and item numbers', async () => {
    const sent = [];
    const m = mk(async (o) => ({ ok: true, poNumber: o.supplier === 'DP44' ? '5500000044' : '5500000029', docType: 'ZST', message: 'created' }), { plantEmails: async () => ({ DP44: 'depotambala@x.in', DP29: 'depot29@x.in' }), sendMail: async (x) => { sent.push(x); return { sent: true }; } });
    const body = { planDate: '2026-12-03', name: 'D3', lines: [L('400001798', 'DP44', 'DP12', 120, 3), L('400001792', 'DP44', 'DP12', 60, 3), L('400001798', 'DP29', 'DP10', 60, 3)] };
    const a = await m.api.save({ who: 'planner' }, body);
    await assert.rejects(m.api.release({ who: 'planner' }, a.id), /Create the 2 remaining PO/);
    await m.api.sto({ who: 'planner' }, a.id, {});
    await assert.rejects(m.api.release({ who: 'saver' }, a.id), /permission/);
    const r = await m.api.release({ who: 'planner' }, a.id);
    assert.equal(r.status, 'Released'); assert.equal(r.releasedBy, 'p@x');
    const amb = r.dispatchMail.find((x) => x.plant === 'DP44');
    assert.deepEqual([amb.to, amb.pos, amb.simulated, amb.sent], ['depotambala@x.in', 1, true, false]); assert.equal(sent.length, 0);       // prepared only
    assert.match(amb.text, /PO 5500000044 \(ZST\)  DP44 -> DP12/); assert.match(amb.text, /Item 00010  400001792/); assert.match(amb.text, /Item 00020  400001798/);
    await assert.rejects(m.api.release({ who: 'planner' }, a.id), /already released/);
    // a newer plan of the same day replaces it; a plan of another day does not
    const b = await m.api.save({ who: 'planner' }, body); await m.api.sto({ who: 'planner' }, b.id, {});
    const c = await m.api.save({ who: 'planner' }, { ...body, planDate: '2026-12-04' }); await m.api.sto({ who: 'planner' }, c.id, {});
    await m.api.release({ who: 'planner' }, c.id); await m.api.release({ who: 'planner' }, b.id);
    const list = (await m.api.list({ who: 'viewer' })).plans.reduce((o, p) => ({ ...o, [p.id]: p.status }), {});
    assert.deepEqual([list[a.id], list[b.id], list[c.id]], ['Superseded', 'Released', 'Released']);
    await assert.rejects(m.api.release({ who: 'planner' }, a.id), /superseded/);
    assert.equal((await m.api.releasedFor('2026-12-03')).id, b.id);
    process.env.TMS_PO_MAIL = 'on';
    try { const d = await m.api.save({ who: 'planner' }, { ...body, planDate: '2026-12-05' }); await m.api.sto({ who: 'planner' }, d.id, {}); const rr = await m.api.release({ who: 'planner' }, d.id); assert.ok(rr.dispatchMail.every((x) => x.sent)); assert.ok(sent.some((x) => /Dispatch plan 2026-12-05: 1 PO\(s\) from DP44/.test(x.subject))); }
    finally { delete process.env.TMS_PO_MAIL; }
});

test('dashboard: per dispatch plant and lane, trucks that passed each step; late after the 9 pm cutoff on the plan day; no-indent lanes are shown', () => {
    const plan = { id: 7, planDate: '2026-12-03', name: 'D3', pos: [
        { key: 'DP44>DP12', from: 'DP44', to: 'DP12', status: 'Created', poNumber: '5500000044', docType: 'ZST' },
        { key: 'DP44>DP02', from: 'DP44', to: 'DP02', status: 'Created', poNumber: '5500000045', docType: 'ZUB' },
        { key: 'DP29>DP10', from: 'DP29', to: 'DP10', status: 'Created', poNumber: '5500000029', docType: 'ZST' },
        { key: 'DP29>DP11', from: 'DP29', to: 'DP11', status: 'Pending' }] };
    const sh = (sin, o = {}) => ({ sin, orderId: 'ORD1', status: 'Assigned', vehicleNo: sin, invoices: [], ...o });
    const ok = [{ no: '9', ewbNo: '331', ewbStatus: 'A', ewbValid: '2099-01-01' }];
    const db = { indents: [{ id: 'I1', status: 'Allocated', poRef: { planId: 7, poKey: 'DP44>DP12' }, items: [{ status: 'Submitted', vehicles: 3, orderId: 'ORD1' }] }],
        shipments: [sh('A', { obd: { number: '1' }, sapStatus: { delivery: { batchPicked: true, goodsIssued: true } }, invoices: ok, status: 'In Transit', departedAt: 'x' }), sh('B', { obd: { number: '2' }, sapStatus: { delivery: { batchPicked: true, goodsIssued: false } } }), sh('C')] };
    const at = (iso) => Date.parse(iso);
    let d = P.dashboardOf(plan, db, at('2026-12-03T10:00:00Z'));                          // 15:30 IST, plan day
    const lane = d.plants.find((p) => p.plant === 'DP44').lanes.find((l) => l.to === 'DP12');
    assert.deepEqual(lane.counts, { po: 1, obd: 2, picked: 2, loaded: 1, invoiced: 1, left: 1 }); assert.equal(lane.totals.left, 3); assert.equal(lane.state, 'running'); assert.equal(d.pastCutoff, false);
    assert.equal(d.plants.find((p) => p.plant === 'DP44').lanes.find((l) => l.to === 'DP02').state, 'no-indent');
    assert.equal(d.plants.length, 2); assert.deepEqual(d.kpi.po, { done: 3, total: 3 });                      // the PO that is not created is not part of it
    assert.deepEqual(lane.trips.map((t) => [t.sin, t.obd, t.picked, t.loaded, t.invoiced, t.left]), [['A', true, true, true, true, true], ['B', true, true, false, false, false], ['C', false, false, false, false, false]]);
    d = P.dashboardOf(plan, db, at('2026-12-03T16:00:00Z'));                              // 21:30 IST
    assert.equal(d.pastCutoff, true); assert.equal(d.plants.find((p) => p.plant === 'DP44').lanes.find((l) => l.to === 'DP12').state, 'late'); assert.equal(d.late, 1);
    db.shipments.forEach((s) => { s.departedAt = 'x'; });
    assert.equal(P.dashboardOf(plan, db, at('2026-12-03T16:00:00Z')).plants.find((p) => p.plant === 'DP44').lanes.find((l) => l.to === 'DP12').state, 'done');
    assert.equal(P.dashboardOf(plan, { indents: [], shipments: [] }, at('2026-12-05T04:00:00Z')).pastCutoff, true);          // a past day is always past
});

test('watch items: lanes without a truck and trips not left after the cutoff are late; within 3 h before it, trips not yet loaded are at risk', () => {
    const base = { planDate: '2026-12-03', cutoff: '21:00', plants: [{ plant: 'DP44', lanes: [
        { from: 'DP44', to: 'DP12', poNumber: '1', state: 'running', planned: 2, trips: [{ sin: 'A', vehicleNo: 'V1', loaded: true, left: false, detention: 'Requested' }, { sin: 'B', vehicleNo: 'V2', loaded: false, left: false, detention: '' }, { sin: 'C', vehicleNo: 'V3', loaded: true, left: true }] },
        { from: 'DP44', to: 'DP02', poNumber: '2', state: 'no-indent', planned: 0, trips: [] }, { from: 'DP44', to: 'DP05', poNumber: '3', state: 'done', trips: [{ sin: 'D', left: true }] }] }] };
    let w = P.watchItems({ ...base, pastCutoff: true, atRisk: false });
    assert.deepEqual(w.items.map((x) => [x.level, x.sin || x.lane, x.detention]), [['late', 'A', 'Requested'], ['late', 'B', ''], ['late', 'DP44 → DP02', undefined]]);
    assert.match(w.items[2].problem, /No indent/);
    w = P.watchItems({ ...base, pastCutoff: false, atRisk: true });
    assert.deepEqual(w.items.map((x) => [x.level, x.sin || x.lane]), [['risk', 'B'], ['risk', 'DP44 → DP02']]);
    assert.deepEqual(P.watchItems({ ...base, pastCutoff: false, atRisk: false }).items, []);
});

test('dashboard dates: the dates that have a released plan, newest first, with the plan behind each', async () => {
    const m = mk(async (o) => ({ ok: true, poNumber: '55' + o.supplier.slice(2), docType: 'ZST', message: 'created' }), { now: () => new Date('2026-12-03T10:00:00Z') });
    const line = L('400001798', 'DP44', 'DP12', 10, 3);
    for (const d of ['2026-12-01', '2026-12-03', '2026-12-02']) { const p = await m.api.save({ who: 'planner' }, { planDate: d, name: `plan ${d}`, lines: [line] }); await m.api.sto({ who: 'planner' }, p.id, {}); await m.api.release({ who: 'planner' }, p.id); }
    await m.api.save({ who: 'planner' }, { planDate: '2026-12-09', lines: [line] });                              // a draft is not offered
    const r = await m.api.releasedDates({ who: 'viewer' });
    assert.deepEqual(r.dates.map((x) => x.date), ['2026-12-03', '2026-12-02', '2026-12-01']); assert.equal(r.today, '2026-12-03'); assert.equal(r.dates[0].name, 'plan 2026-12-03');
});

test('tasksOf: the waiting step goes to its owner role; depot roles see only their plants', () => {
    const po = { key: 'DP44>DP12', from: 'DP44', to: 'DP12', status: 'Created', poNumber: '55', mail: [{ role: 'Supplying depot', simulated: true }] };
    const plans = [{ id: 1, name: 'T', planDate: '2026-12-08', pos: [po, { ...po, key: 'DP10>DP12', from: 'DP10' }, { key: 'X>Y', from: 'X1', to: 'Y1', status: 'Pending' }] }];
    const names = (u) => P.tasksOf(plans, { indents: [], shipments: [], invoices: [] }, u).map((t) => `${t.poKey}:${t.step}`);
    assert.deepEqual(names({ roles: ['Sender Depot'], plants: ['DP44'] }), ['DP44>DP12:indent']);        // own plant only, Pending PO ignored
    assert.deepEqual(names({ roles: ['Sender Depot'], plants: [] }), []);                                  // new depot role with no plants sees nothing
    assert.deepEqual(names({ roles: ['Receiver Depot'], plants: ['DP12'] }), []);                          // the receiver has nothing to do before the goods travel
    assert.equal(names({ roles: ['Depot User'], plants: [] }).length, 2);                                  // older depot role, no plants set: all plants
    assert.equal(names({ roles: ['Depot User'], plants: ['DP10'] }).length, 1);
    assert.equal(names({ roles: ['Admin'] }).length, 2);
    assert.deepEqual(names({ roles: ['HO Invoice Approver'] }), []);
    const noMail = [{ ...plans[0], pos: [{ ...po, mail: undefined }] }];
    assert.equal(P.tasksOf(noMail, {}, { roles: ['Distribution Planner'] })[0].step, 'mail');             // the planner owns the mail step
    assert.equal(P.tasksOf(noMail, {}, { roles: ['Sender Depot'], plants: ['DP44'] }).length, 0);
});

test('senderSteps: the depot checklist of one truck, in working order; the first open step is active', () => {
    const { senderSteps } = require('../tmsSenderFlow');
    const keys = (s) => senderSteps(s, Date.parse('2026-12-08T10:00:00+05:30')).map((x) => `${x.key}:${x.state[0]}`).join(' ');
    assert.equal(keys({ status: 'Requested' }), 'truck:a obd:t shipment:t costing:t loadplan:t pgi:t shipstart:t invoice:t ewb:t intimate:t');
    assert.equal(keys({ status: 'Assigned', vehicleNo: 'WB1', obd: { number: '8' }, sapShipment: { number: '9' }, loadPlan: { utilizationPct: 80 }, loading: { approval: 'NotNeeded', effectivePct: 90 } }), 'truck:d obd:d shipment:d costing:a loadplan:d pgi:t shipstart:t invoice:t ewb:t intimate:t');
    assert.match(keys({ status: 'Assigned', vehicleNo: 'WB1', obd: { number: '8' }, sapShipment: { number: '9' }, shipCost: { pre: {} }, loadPlan: {}, loading: { approval: 'Pending' } }), /loadplan:a/);   // a load waiting for the depot head is not done
    const full = { status: 'Assigned', vehicleNo: 'WB1', obd: { number: '8' }, sapShipment: { number: '9' }, loadPlan: {}, loading: { approval: 'NotNeeded' }, billing: { number: '9' }, shipCost: { pre: {}, post: {} }, invoices: [{ ewbNo: '1', ewbStatus: 'A', ewbValid: '2026-12-09' }], pgi: { complete: true } };
    assert.equal(keys(full), 'truck:d obd:d shipment:d costing:d loadplan:d pgi:d shipstart:d invoice:d ewb:d intimate:a');
    assert.equal(keys({ ...full, transporterNotice: { sent: false } }).endsWith('intimate:d'), true);
});

test('receiverSteps and gitOf: receiving depot checklist; goods in transit by plant', () => {
    const { receiverSteps } = require('../tmsSenderFlow');
    const k = (s) => receiverSteps(s).map((x) => `${x.key}:${x.state[0]}`).join(' ');
    assert.equal(k({ status: 'In Transit', departedAt: '2026-12-08T01:00:00Z' }), 'check:a charges:t costing:t migo:t pod:t');
    const r = { cartonsReceived: 10, dispatched: 10, damagedQty: 0, shortage: 0, unloadingCharge: 0, detentionCharge: 0, miscCharge: 0, chargesApproval: 'NotNeeded' };
    assert.equal(k({ receipt: r }), 'check:d charges:d costing:a migo:t pod:t');
    assert.equal(k({ receipt: { ...r, miscCharge: 50, chargesApproval: 'Pending' } }), 'check:d charges:a costing:t migo:t pod:t');                  // other charges wait for the depot head
    assert.equal(k({ receipt: r, costClosed: { by: 'x' }, migo: { materialDocument: '5000', year: '2026' }, pod: { name: 'p.pdf' } }), 'check:d charges:d costing:d migo:d pod:d');
    const po = { key: 'DP44>DP12', from: 'DP44', to: 'DP12', status: 'Created', poNumber: '55' };
    const db = { indents: [{ id: 'I1', status: 'Open', poRef: { planId: 1, poKey: 'DP44>DP12' }, items: [{ orderId: 'O1' }] }],
        shipments: [{ sin: 'S1', orderId: 'O1', vehicleNo: 'WB1', status: 'In Transit', departedAt: '2026-12-08T01:00:00Z', etaAt: '2026-12-08T05:00:00Z' }, { sin: 'S2', orderId: 'O1', vehicleNo: 'WB2', status: 'In Transit', departedAt: '2026-12-08T02:00:00Z', receipt: {} }, { sin: 'S3', orderId: 'O1', status: 'Assigned' }] };
    const now = Date.parse('2026-12-08T06:00:00Z'), git = (u) => P.gitOf([{ id: 1, pos: [po] }], db, u, now).map((x) => `${x.sin}:${x.hours}:${x.late}`);
    assert.deepEqual(git({ roles: ['Distribution Planner'] }), ['S1:5:true']);              // received and not-yet-left trucks are not in transit
    assert.deepEqual(git({ roles: ['Receiver Depot'], plants: ['DP12'] }), ['S1:5:true']);
    assert.deepEqual(git({ roles: ['Receiver Depot'], plants: ['DP10'] }), []);
});

test('senderSteps: the load plan and loading check is optional; PGI becomes the active step without it', () => {
    const { senderSteps } = require('../tmsSenderFlow');
    const base = { status: 'Assigned', vehicleNo: 'WB1', obd: { number: '8' }, sapShipment: { number: '9' }, shipCost: { pre: {} } };
    const st = senderSteps(base), by = (k) => st.find((x) => x.key === k);
    assert.equal(by('loadplan').optional, true); assert.equal(by('loadplan').state, 'todo'); assert.equal(by('pgi').state, 'active');
    const w = senderSteps({ ...base, loadPlan: {}, loading: { approval: 'Pending' } }); assert.equal(w.find((x) => x.key === 'loadplan').state, 'active');   // run but waiting for the depot head: still holds back
});
