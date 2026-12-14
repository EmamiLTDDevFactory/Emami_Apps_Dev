// Net sales value (nsv.js): selection sums from the month fields, summary = drill-down, unallocated bucket, filters,
// input checks, the expense answers unchanged. No database, no SAP: mock data, stubbed access check.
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
const mock = require('../mock');
const { createNsv, currentFy } = require('../nsv');
const G = require('../guard');
const router = require('..');

const r2 = (x) => Math.round(x * 100) / 100;
const near = (a, b, tol = 0.05) => Math.abs(a - b) < tol;

function directNsv() {
    const cache = new Map();
    const cached = (k, refresh, load) => { if (!cache.has(k) || refresh) cache.set(k, load()); return cache.get(k); };
    return createNsv({ source: () => 'mock', cached });
}
const P = (periods, companies = []) => ({ fy: '2026', periods, period: periods[periods.length - 1], companies, refresh: false });

test('mock: the summary is the detail added up by company x sales org x channel x reporting key', () => {
    const s = mock.nsv('summary', '2026'); const d = mock.nsv('detail', '2026');
    const tot = (rows, f) => r2(rows.reduce((a, r) => a + r[f], 0));
    for (const f of ['CYNSVP01', 'CYNSVP08', 'PYNSVP12', 'CYYTDNSV']) assert.ok(near(tot(s, f), tot(d, f), 1), f);
    assert.ok(d.some((r) => r.ReportingKey === 'UNALLOCATED' && r.MapStatus === 'NOT_IN_PH'));
    assert.ok(d.some((r) => r.ReportingKey === 'UNALLOCATED' && r.MapStatus === 'NO_PRODHA' && !r.ProductHierarchy));
    assert.ok(!s.some((r) => 'MapStatus' in r), 'the summary has no PRODHA fields');
});

test('summary: selected periods added up from the months; YTD = months; keys + unallocated = total', async () => {
    const N = directNsv();
    const ytd = await N.summary(P([1, 2, 3, 4, 5, 6, 7, 8]));
    const m = ytd.months.slice(0, 8).reduce((a, x) => a + x.cy, 0);
    assert.ok(near(ytd.total.cy, m, 1), `${ytd.total.cy} vs months ${m}`);
    const keys = ytd.keys.reduce((a, k) => a + k.cy, 0);
    assert.ok(near(keys, ytd.total.cy, 1));
    const un = ytd.keys.find((k) => k.key === 'UNALLOCATED');
    assert.ok(un && near(un.cy, ytd.unallocated.cy) && ytd.unallocated.cy !== 0);
    const p8 = await N.summary(P([8]));
    assert.ok(near(p8.total.cy, ytd.months[7].cy, 1), 'one month = that month of the trend');
    const q = await N.summary(P([4, 5, 6]));
    assert.ok(near(q.total.cy, ytd.months[3].cy + ytd.months[4].cy + ytd.months[5].cy, 1), 'a quarter = its months');
    assert.ok(ytd.channels.length >= 3 && ytd.channels[0].name, 'channel names come with the data');
    assert.ok(ytd.salesOrgs[0].name);
});

test('summary: company filter (all NSV is company 1000), channel and sales org filters', async () => {
    const N = directNsv();
    const all = await N.summary(P([1, 2, 3]));
    const em01Only = await N.summary(P([1, 2, 3], ['EM01']));
    assert.equal(em01Only.total.cy, 0);
    assert.ok(near(em01Only.otherCompanies.cy, all.total.cy, 1));
    assert.deepEqual(em01Only.otherCompanies.companies, ['1000']);
    const both = await N.summary(P([1, 2, 3], ['1000', 'EM01']));
    assert.ok(near(both.total.cy, all.total.cy, 0.01));
    const ch = all.channels[0].code;
    const one = await N.summary(P([1, 2, 3]), { channels: ch });
    assert.ok(near(one.total.cy, all.channels[0].cy, 1));
    assert.equal(one.channels.length, all.channels.length, 'the channel list itself stays complete');
    const org = await N.summary(P([1, 2, 3]), { salesOrgs: [all.salesOrgs[0].code] });
    assert.ok(near(org.total.cy, all.salesOrgs[0].cy, 1));
    await assert.rejects(N.summary(P([1]), { channels: 'ABC' }), /channel/);
    await assert.rejects(N.summary(P([1]), { salesOrgs: 'EM0;1' }), /Sales organisation/);
});

test('detail: lines add up to the summary per key, per channel and for the unallocated bucket; per-period columns', async () => {
    const N = directNsv();
    const p = P([2, 5, 9]);
    const s = await N.summary(p);
    const key = s.keys.find((k) => k.key !== 'UNALLOCATED');
    const d = await N.detail(p, { keys: [key.key] });
    assert.ok(d.rows.length > 0 && d.rows.every((l) => l.ReportingKey === key.key && l.cy.length === 3));
    assert.ok(near(d.rows.reduce((a, l) => a + l.CY, 0), key.cy, 1));
    assert.ok(d.rows.every((l) => near(l.cy.reduce((a, b) => a + b, 0), l.CY, 0.02)));
    const u = await N.detail(p, { keys: ['UNALLOCATED'] });
    assert.ok(near(u.rows.reduce((a, l) => a + l.CY, 0), s.unallocated.cy, 1));
    assert.ok(u.rows.every((l) => l.MapStatus && l.MapStatus !== 'MAPPED' && l.MapStatusText));
    const onlyPh = await N.detail(p, { keys: ['UNALLOCATED'], mapStatus: ['NOT_IN_PH'] });
    assert.ok(onlyPh.rows.length > 0 && onlyPh.rows.every((l) => l.MapStatus === 'NOT_IN_PH'));
    const all = await N.detail(p, {});
    assert.ok(near(all.rows.reduce((a, l) => a + l.CY, 0), s.total.cy, 1), 'all lines = the total');
    const ch = s.channels[1];
    const byCh = await N.detail(p, { channels: [ch.code] });
    assert.ok(near(byCh.rows.reduce((a, l) => a + l.CY, 0), ch.cy, 1));
    await assert.rejects(N.detail(p, { keys: ['bad;key'] }), /Reporting key/);
    await assert.rejects(N.detail(p, { mapStatus: ['X'] }), /mapping status/);
});

test('detail service not available in SAP (404): the drill uses the summary lines, they add up, the service is retried later', async (t) => {
    const sap = require('../sap');
    const calls = [];
    t.mock.method(sap, 'fetchNsv', async (kind, fy) => {
        calls.push(kind);
        if (kind === 'detail') throw new sap.SapError('SAP error: HTTP/404/E/Not Found service is not available', 404);
        return mock.nsv('summary', fy);
    });
    const cache = new Map();
    const cached = (k, refresh, load) => { if (!cache.has(k) || refresh) cache.set(k, load().catch((e) => { cache.delete(k); throw e; })); return cache.get(k); };
    const N = createNsv({ source: () => 'sap', cached });
    const warm = process.env.PUBEXP_WARM_DETAIL;
    process.env.PUBEXP_WARM_DETAIL = 'off';
    try {
        const s = await N.summary(P([1, 2, 3]));
        const d = await N.detail(P([1, 2, 3]), { keys: [], mapStatus: ['NO_PRODHA'] });
        assert.equal(d.meta.detailFallback, true);
        assert.ok(d.rows.length > 0);
        assert.ok(near(d.rows.reduce((a, l) => a + l.CY, 0), s.total.cy, 1));
        await N.detail(P([1, 2, 3]), { keys: [] });
        assert.equal(calls.filter((k) => k === 'detail').length, 1, 'not retried within 10 minutes');
    } finally { if (warm === undefined) delete process.env.PUBEXP_WARM_DETAIL; else process.env.PUBEXP_WARM_DETAIL = warm; }
});

test('cache: a closed fiscal year is kept a day, the current one 10 minutes', async () => {
    const ttls = [];
    const N = createNsv({ source: () => 'mock', cached: (k, refresh, load, ttl) => { ttls.push([k, ttl]); return load(); } });
    await N.summary({ ...P([1]), fy: String(currentFy() - 1) });
    await N.summary({ ...P([1]), fy: String(currentFy()) });
    assert.equal(ttls[0][1], 24 * 3600 * 1000);
    assert.equal(ttls[1][1], 10 * 60 * 1000);
});

test('routes: /nsv and /nsv/detail answer; the expense summary is the same with or without NSV reads', async () => {
    const realQuery = db.pool.query;
    db.pool.query = async (sql) => (sql.includes('authorized_user_apps') ? { rows: [{ role: 'User' }] } : { rows: [{ is_active: true }] });
    G.resetLimits();
    const app = express();
    app.use(express.json({ limit: '6mb' }));
    app.use('/x', router);
    const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}/x`;
    const tok = jwt.sign({ email: 'nsv-user@emamigroup.com' }, process.env.HUB_AUTH_JWT_SECRET);
    const call = (method, path, body) => fetch(base + path, { method, headers: { Authorization: `Bearer ${tok}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
        .then(async (r) => ({ status: r.status, body: await r.json() }));
    try {
        const before = (await call('GET', '/summary?fy=2026&periods=1-8&companies=1000,EM01')).body;
        const nsv = await call('GET', '/nsv?fy=2026&periods=1-8&companies=1000,EM01');
        assert.equal(nsv.status, 200);
        assert.ok(nsv.body.total.cy > 0 && nsv.body.keys.length > 10 && nsv.body.meta.view === 'ZC_ATLBTL_NSV');
        const key = nsv.body.keys.find((k) => k.key !== 'UNALLOCATED');
        const d = await call('POST', '/nsv/detail', { fy: '2026', periods: '1-8', companies: ['1000'], keys: [key.key] });
        assert.equal(d.status, 200);
        assert.ok(near(d.body.rows.reduce((a, l) => a + l.CY, 0), key.cy, 1));
        const after = (await call('GET', '/summary?fy=2026&periods=1-8&companies=1000,EM01')).body;
        assert.deepEqual(after.rows, before.rows, 'expense rows unchanged');
        // NSV keys meet the spend rows on the reporting key.
        const spendKeys = new Set(before.rows.filter((r) => r.SerialNo).map((r) => r.ReportingKey));
        assert.ok(nsv.body.keys.filter((k) => spendKeys.has(k.key)).length > 10);
        assert.equal((await call('GET', '/nsv?fy=26&periods=1')).status, 400);
        assert.equal((await call('POST', '/nsv/detail', { fy: '2026', periods: '1', keys: ['x'.repeat(40)] })).status, 400);
    } finally {
        server.close();
        db.pool.query = realQuery;
    }
});
