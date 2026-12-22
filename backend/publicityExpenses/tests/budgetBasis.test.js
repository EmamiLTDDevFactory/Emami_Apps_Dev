// One budget per row (user decision 2026-12-22): RB where it is above zero, else OB - for the selected year and the PY.
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'test-secret-publicity-expenses';
delete process.env.PUBEXP_SAP_ODATA_ROOT;
delete process.env.PUBEXP_SOURCE;
delete process.env.PUBEXP_BUDGET_SOURCE;
process.env.PUBEXP_STORE = 'memory';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../../db');
const { effectiveBudget } = require('../budget');
const { resetMemoryStore } = require('../store');
const router = require('..');

const ROLES = { 'user@emamigroup.com': 'User', 'admin@emamigroup.com': 'Admin' };
const stubAccess = async (sql, args) => (sql.includes('authorized_user_apps') ? { rows: ROLES[args[0]] ? [{ role: ROLES[args[0]] }] : [] } : { rows: [{ is_active: true }] });
const token = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET);

const M = (...v) => [...v, ...Array(12 - v.length).fill('')];

test('budget in force: no RB -> OB fills the RB fields; with RB the RB stays (zero rows stay zero); OB kept; PY the same', () => {
    const rows = () => [
        { CYYTDAmount: 50, OBAnnualAmount: 120, OBYTDAmount: 60, RBAnnualAmount: 0, RBYTDAmount: 0, CYvsRBYTDDeviation: 50, PYOBAnnualAmount: 90, PYOBYTDAmount: 45, PYRBAnnualAmount: 0, PYRBYTDAmount: 0 },
        { CYYTDAmount: 50, OBAnnualAmount: 120, OBYTDAmount: 60, RBAnnualAmount: 150, RBYTDAmount: 75, CYvsRBYTDDeviation: -25 },
    ];
    const ob = effectiveBudget(rows(), { cy: 'OB', py: 'OB' });
    assert.deepEqual([ob[0].RBAnnualAmount, ob[0].RBYTDAmount, ob[0].CYvsRBYTDDeviation, ob[0].OBAnnualAmount, ob[0].PYRBAnnualAmount, ob[0].PYRBYTDAmount], [120, 60, -10, 120, 90, 45]);
    assert.equal(ob[1].RBAnnualAmount, 120, 'no RB for the year: OB everywhere');
    const rb = effectiveBudget(rows(), { cy: 'RB', py: 'RB' });
    assert.deepEqual([rb[0].RBAnnualAmount, rb[0].CYvsRBYTDDeviation, rb[0].PYRBAnnualAmount], [0, 50, 0], 'RB in force: a row the RB leaves at zero stays zero');
    assert.equal(rb[1].RBAnnualAmount, 150);
});

test('versioning on the screens: OB until an RB exists, then the RB as a whole; the first RB starts from the OB', async () => {
    resetMemoryStore();
    const realQuery = db.pool.query;
    db.pool.query = stubAccess;
    const app = express();
    app.use(express.json({ limit: '6mb' }));
    app.use('/x', router);
    const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}/x`;
    const call = (method, path, email, body) => fetch(base + path, { method, headers: { Authorization: `Bearer ${token(email)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
        .then(async (r) => ({ status: r.status, body: await r.json() }));
    const A = 'admin@emamigroup.com'; const U = 'user@emamigroup.com';
    const sum = (rows, f) => Math.round(rows.reduce((a, r) => a + (r[f] || 0), 0));
    const summary = async () => (await call('GET', '/summary?fy=2026&period=12', U)).body;
    try {
        const tpl = (await call('GET', '/budget/template?fy=2026&period=12&kind=OB', A)).body.lines;
        const keys = [...new Set(tpl.map((l) => l.key))];
        await call('PUT', '/budget/brands', A, { entries: [{ name: 'One', key: keys[0] }, { name: 'Two', key: keys[1] }, { name: 'Launch', newProduct: true }] });
        await call('POST', '/budget/upload', A, { fy: 2026, kind: 'OB', layout: 'simple', rows: [
            { row: 3, sheet: 'ATL', name: 'One', months: M(1) }, { row: 4, sheet: 'ATL', name: 'Launch', months: M(0.5) }, { row: 3, sheet: 'BTL Others', name: 'Two', months: M(2) }] });
        let s = await summary();
        assert.equal(sum(s.rows, 'RBAnnualAmount'), 3.5e7, 'no RB yet: the budget is the OB');
        assert.equal(s.meta.budgetBasis.cy, 'OB');

        // RB template before any RB: filled with the OB in force. Code-based template: every budget row has its key.
        const rbTpl = (await call('GET', '/budget/simple?fy=2026&kind=RB', A)).body;
        assert.deepEqual([rbTpl.version, rbTpl.filledFrom], [null, { kind: 'OB', version: 1 }]);
        assert.equal(rbTpl.sheets.find((x) => x.sheet === 'BTL Others').rows.find((r) => r.name === 'Two').months[0], 2e7);
        const code = (await call('GET', '/budget/template?fy=2026&period=12&kind=RB', A)).body.lines;
        assert.ok(code.every((l) => l.key && l.header), 'no blank template rows');
        assert.equal(code.find((l) => l.key === 'NEW-LAUNCH')?.annual, 0.5e7, 'new product row in the code template, filled from the OB');

        // The ATL team revises only ATL: the first RB keeps BTL Others from the OB; from now on RB is the budget.
        const rb = (await call('POST', '/budget/upload', A, { fy: 2026, kind: 'RB', layout: 'simple', rows: [{ row: 3, sheet: 'ATL', name: 'One', months: M(1.5) }] })).body;
        assert.ok(rb.warnings.some((w) => /Kept from the active OB v1 \(not in this file\): BTL Others/.test(w.message)));
        assert.equal(rb.saved.total, 3.5e7, 'ATL 1.5 (Launch not revised = 0 in RB) + BTL Others 2 from the OB');
        s = await summary();
        assert.equal(s.meta.budgetBasis.cy, 'RB');
        assert.equal(sum(s.rows, 'RBAnnualAmount'), 3.5e7);
        assert.equal(sum(s.rows.filter((r) => r.ReportingKey === 'NEW-LAUNCH'), 'RBAnnualAmount'), 0, 'not in the RB: zero, the OB does not come back');
        assert.equal(sum(s.rows, 'OBAnnualAmount'), 3.5e7, 'OB kept as loaded');
        assert.ok(s.rows.filter((r) => r.IsBudget).every((r) => Math.abs(r.CYvsRBYTDDeviation + r.RBYTDAmount) < 0.01));
    } finally {
        server.close();
        db.pool.query = realQuery;
    }
});
