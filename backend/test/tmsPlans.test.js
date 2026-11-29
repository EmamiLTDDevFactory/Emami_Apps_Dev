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
        if (/^CREATE TABLE/.test(sql)) return { rows: [] };
        if (/^INSERT INTO emami_apps.tms_dp_plan/.test(sql)) { const r = { id: ++seq, saved_at: 't', by_user: p[0], plan_date: p[1], name: p[2], division: p[3], lines: JSON.parse(p[4]), pos: JSON.parse(p[5]) }; rows.push(r); return { rows: [{ id: r.id }] }; }
        if (/^UPDATE emami_apps.tms_dp_plan SET pos/.test(sql)) { rows.find((r) => r.id === p[0]).pos = JSON.parse(p[1]); return { rows: [] }; }
        if (/^SELECT \* FROM emami_apps.tms_dp_plan/.test(sql)) return { rows: rows.filter((r) => r.id === p[0]).map((r) => JSON.parse(JSON.stringify(r))) };
        if (/^SELECT id, saved_at/.test(sql)) return { rows: rows.map((r) => ({ ...r, n: r.lines.length })).reverse() };
        if (/^DELETE/.test(sql)) { const i = rows.findIndex((r) => r.id === p[0]); if (i >= 0) rows.splice(i, 1); return { rows: [] }; }
        return { rows: [] };
    } };
}
const users = { planner: { email: 'p@x', roles: ['Distribution Planner'], perms: new Set(['plan.view', 'plan.save', 'plan.po']) }, viewer: { email: 'v@x', roles: ['Control Tower'], perms: new Set(['plan.view']) }, saver: { email: 's@x', roles: ['X'], perms: new Set(['plan.view', 'plan.save']) } };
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
