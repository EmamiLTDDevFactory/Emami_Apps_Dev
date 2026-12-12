// Brand access (access.js): scope validation, the row predicate, and the server filtering every answer of a user with a
// scope (report, drill-down, trend, breakdown, net sales); admins and users without a scope see everything.
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'test-secret-publicity-expenses';
delete process.env.PUBEXP_SAP_ODATA_ROOT;
delete process.env.PUBEXP_SAP_SUMMARY_BASE;
delete process.env.PUBEXP_SOURCE;
process.env.PUBEXP_STORE = 'memory';
process.env.PUBEXP_WARM_DETAIL = 'off';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../../db');
const A = require('../access');
const G = require('../guard');
const { resetMemoryStore } = require('../store');
const router = require('..');

const sum = (rows, k) => Math.round(rows.reduce((s, r) => s + (r[k] || 0), 0) * 100) / 100;

test('validateScope: all / none, values cleaned, brand needs its family, bad characters refused', () => {
    assert.deepEqual(A.validateScope(null), { scope: null });
    assert.deepEqual(A.validateScope({ all: true }), { scope: null });
    assert.match(A.validateScope({ categories: [] }).error, /at least one/);
    assert.match(A.validateScope({ types: ['BOROPLUS'] }).error, /brand family/);
    assert.match(A.validateScope({ ranges: ['<script>'] }).error, /not allowed/);
    const ok = A.validateScope({ ranges: [' Navratna  Oil ', 'Navratna  Oil'], types: [`BOROPLUS${A.SEP}BP Cream`] });
    assert.deepEqual(ok.scope.ranges, ['Navratna Oil']);
});

test('predicate: category, family, or brand within its family; case-insensitive; non-brand rows outside', () => {
    const p = A.predicate({ categories: [], ranges: ['navratna oil'], types: [`BOROPLUS${A.SEP}BP CREAM`] });
    assert.ok(p({ ItemCategory: 'HAIR', ProductRange: 'NAVRATNA OIL', ProductType: 'NR OIL' }));
    assert.ok(p({ ItemCategory: 'SKIN', ProductRange: 'Boroplus', ProductType: 'BP Cream' }));
    assert.ok(!p({ ItemCategory: 'SKIN', ProductRange: 'BOROPLUS', ProductType: 'BP LOTION' }));
    assert.ok(!p({ ItemCategory: 'SKIN', ProductRange: 'OTHER', ProductType: 'BP CREAM' }), 'a brand counts only inside its family');
    assert.ok(!p({ ItemCategory: '', ProductRange: '', ProductType: '', ProductGroup: 'Misc - HO non Brand' }));
    assert.equal(A.predicate(null), null);
});

test('routes: a scoped user gets only the brands of the scope on every answer; admin and unscoped users see all', async () => {
    resetMemoryStore();
    G.resetLimits();
    const ROLES = { 'adm@emamigroup.com': 'Admin', 'brand@emamigroup.com': 'User', 'all@emamigroup.com': 'User' };
    const realQuery = db.pool.query;
    db.pool.query = async (sql, args) => {
        if (sql.includes('LEFT JOIN')) return { rows: Object.entries(ROLES).map(([email, role]) => ({ email, role, is_active: true })) };
        if (sql.includes('authorized_user_apps')) return { rows: ROLES[args[0]] ? [{ role: ROLES[args[0]] }] : [] };
        return { rows: [{ is_active: true }] };
    };
    const app = express();
    app.use(express.json({ limit: '6mb' }));
    app.use('/x', router);
    const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}/x`;
    const call = (method, path, email, body) => fetch(base + path, { method, headers: { Authorization: `Bearer ${jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
        .then(async (r) => ({ status: r.status, body: await r.json() }));
    const Q = 'fy=2026&periods=1-6';
    try {
        const full = (await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body.rows;
        const ranges = [...new Set(full.filter((r) => r.SerialNo).map((r) => r.ProductRange))];
        const pick = ranges[0];
        const other = full.find((r) => r.SerialNo && r.ProductRange !== pick);
        const typePick = `${other.ProductRange}${A.SEP}${other.ProductType}`;

        // Only admins see and change access.
        assert.equal((await call('GET', `/access?${Q}`, 'brand@emamigroup.com')).status, 403);
        assert.equal((await call('PUT', '/access', 'brand@emamigroup.com', { email: 'brand@emamigroup.com', scope: null })).status, 403);
        const cockpit = (await call('GET', `/access?${Q}`, 'adm@emamigroup.com')).body;
        assert.equal(cockpit.users.length, 3);
        assert.ok(cockpit.options.ranges.some((o) => o.value === pick && o.spend !== 0 && o.nsv !== 0));
        assert.ok(cockpit.options.types.some((o) => o.value === typePick));
        assert.equal((await call('PUT', '/access', 'adm@emamigroup.com', { email: 'not-an-email', scope: null })).status, 400);
        assert.equal((await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: { ranges: [] } })).status, 400);
        const saved = await call('PUT', '/access', 'adm@emamigroup.com', { email: 'Brand@EmamiGroup.com', scope: { ranges: [pick], types: [typePick], note: 'test' } });
        assert.equal(saved.status, 200);
        assert.equal(saved.body.scope.updatedBy, 'adm@emamigroup.com');

        const inScope = A.predicate(saved.body.scope);
        const me = (await call('GET', '/me', 'brand@emamigroup.com')).body;
        assert.deepEqual(me.scope.ranges, [pick]);
        const mine = (await call('GET', `/summary?${Q}`, 'brand@emamigroup.com')).body;
        assert.ok(mine.rows.length > 0 && mine.rows.every(inScope), 'summary: only the scope');
        assert.ok(near(sum(mine.rows, 'CYYTDAmount'), sum(full.filter(inScope), 'CYYTDAmount')));
        assert.ok(mine.rows.length < full.length && mine.meta.scoped === true);
        assert.equal(mine.meta.exclusions.cy, 0, 'no company-wide exclusion amounts');

        // Drill-down of the grand total (every key) still returns only the scope.
        const keys = [...new Set(full.map((r) => r.ReportingKey))];
        const d = (await call('POST', '/detail', 'brand@emamigroup.com', { fy: '2026', periods: '1-6', keys })).body;
        assert.ok(d.rows.length > 0 && d.rows.every((l) => inScope(l)));
        assert.ok(near(sum(d.rows, 'CYYTDAmount'), sum(mine.rows.filter((r) => !r.IsBudget), 'CYYTDAmount'), 1));

        const t = (await call('GET', `/trend?${Q}`, 'brand@emamigroup.com')).body.months;
        assert.ok(near(t.reduce((s, m) => s + m.cy, 0), sum(mine.rows, 'CYYTDAmount'), 1), 'trend = the scope');
        const b = (await call('GET', `/breakdown?${Q}`, 'brand@emamigroup.com')).body;
        assert.ok(near(b.reconciliation.summaryCy, sum(mine.rows, 'CYYTDAmount'), 1));

        const nAll = (await call('GET', `/nsv?${Q}`, 'all@emamigroup.com')).body;
        const nMine = (await call('GET', `/nsv?${Q}`, 'brand@emamigroup.com')).body;
        assert.ok(nMine.keys.length > 0 && nMine.keys.every(inScope));
        assert.ok(!nMine.keys.some((k) => k.key === 'UNALLOCATED') && nMine.unallocated.cy === 0);
        assert.ok(nMine.total.cy < nAll.total.cy);
        // Shares use the company total for everyone: the same denominators with or without brand access.
        assert.deepEqual(nMine.company, nAll.company);
        assert.ok(near(nAll.company.cy, nAll.total.cy, 1));
        assert.deepEqual(mine.meta.company, (await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body.meta.company);
        const nd = (await call('POST', '/nsv/detail', 'brand@emamigroup.com', { fy: '2026', periods: '1-6', keys: [] })).body;
        assert.ok(nd.rows.length > 0 && nd.rows.every(inScope));
        assert.ok(near(sum(nd.rows, 'CY'), nMine.total.cy, 1));

        // Admin and the unscoped user are unchanged.
        assert.equal((await call('GET', `/summary?${Q}`, 'adm@emamigroup.com')).body.rows.length, full.length);
        assert.equal((await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body.rows.length, full.length);

        // Clearing the scope gives every brand back at once; the change is audited.
        await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: null });
        assert.equal((await call('GET', `/summary?${Q}`, 'brand@emamigroup.com')).body.rows.length, full.length);
        const audit = (await call('GET', '/audit', 'adm@emamigroup.com')).body.entries;
        assert.equal(audit.filter((e) => e.action === 'access.save').length, 2);
    } finally {
        server.close();
        db.pool.query = realQuery;
    }
});
const near = (a, b, tol = 0.1) => Math.abs(a - b) < tol;
