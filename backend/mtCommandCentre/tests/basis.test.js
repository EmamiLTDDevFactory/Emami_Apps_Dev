// Basis of every figure: overview, scorecard, report tiles. Run: node --test backend/mtCommandCentre/tests/
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'test-secret-mt-command-centre';
for (const k of ['MTCC_SAP_ODATA_BASE', 'O2C_SAP_BASE', 'O2C_SAP_USER', 'MTCC_SOURCE', 'MTCC_DEMO_SEED', 'MTCC_TMS_ODATA_BASE']) delete process.env[k];
process.env.MTCC_STORE = 'memory';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const mock = require('../mock');

const router = require('..');

const token = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const USERS = { 'admin@x.in': 'Admin', 'op@x.in': 'User', 'fin@x.in': 'User', 'fin2@x.in': 'User', 'view@x.in': 'User' };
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
            ...(method === 'POST' ? { 'Idempotency-Key': `led-key-${++n}-${Date.now()}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        return { status: r.status, body: await r.json().catch(() => null) };
    };
    return { s, call };
}

test('basis: every overview figure equals its working; scorecard % = numerator / denominator; report tiles = their rows', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        const ov = (await call('GET', '/overview', 'view@x.in')).body;
        for (const k of ov.kpis) {
            const r = await call('GET', `/basis/overview/${k.id}`, 'view@x.in');
            assert.equal(r.status, 200, `${k.id}: ${JSON.stringify(r.body)}`);
            const b = r.body.basis;
            assert.ok(b.rule && b.equation && b.columns.length, k.id);
            assert.ok(Math.abs((b.result.value ?? 0) - k.value) < 0.02, `${k.id}: basis ${b.result.value} vs tile ${k.value}`);
            if (b.result.type === 'money') {
                const col = b.total;
                assert.ok(col, `${k.id}: total column`);
                assert.ok(Math.abs(b.rows.reduce((a, x) => a + (x[col] || 0), 0) - b.result.value) < 1, `${k.id}: rows add up`);
            }
        }
        assert.equal((await call('GET', '/basis/overview/nope', 'view@x.in')).status, 404);
        const rc = (await call('GET', '/basis/overview/receivable', 'view@x.in')).body.basis;
        const recv = (await call('GET', '/money/receivables', 'view@x.in')).body;
        assert.ok(Math.abs(rc.result.value - recv.customers.reduce((a, c) => a + c.open, 0)) < 1, 'Due from customers = Receivables screen');

        const sc = (await call('GET', '/scorecard?days=30', 'view@x.in')).body;
        assert.equal(sc.facts, undefined, 'order facts stay on the server');
        const map = { fill: 'fillRate', line: 'lineFillRate', ontime: 'onTimePct', infull: 'inFullPct', otif: 'otifPct' };
        for (const [m, f] of Object.entries(map)) {
            const b = (await call('GET', `/basis/scorecard?days=30&metric=${m}`, 'view@x.in')).body.basis;
            assert.equal(b.result.value, sc.overall[f], `${m} overall`);
            const [n, d] = b.parts.map((p) => p.value);
            assert.equal(Math.round((n / d) * 1000) / 10, b.result.value, `${m}: ${n} / ${d}`);
            assert.ok(b.rows.every((x, i) => i === 0 || !x.miss || b.rows[i - 1].miss), 'misses first');
            const row = sc.rows[0];
            const one = (await call('GET', `/basis/scorecard?days=30&metric=${m}&soldTo=${row.soldTo}`, 'view@x.in')).body.basis;
            assert.equal(one.result.value, row[f], `${m} for ${row.soldTo}`);
            const dc = row.dcs[0];
            const byDc = (await call('GET', `/basis/scorecard?days=30&metric=${m}&soldTo=${row.soldTo}&shipTo=${dc.shipTo}`, 'view@x.in')).body.basis;
            assert.equal(byDc.result.value, dc[f], `${m} for DC ${dc.shipTo}`);
        }
        assert.equal((await call('GET', '/basis/scorecard?metric=bad', 'view@x.in')).status, 400);
        assert.equal((await call('GET', '/basis/scorecard?metric=asn', 'view@x.in')).status, 200);

        // receivables ageing is as of today: the same overdue and open amount as the overview
        const age = (await call('GET', '/reports/ar-ageing?from=2026-12-01&to=2026-12-02', 'view@x.in')).body.report;
        const tile = (l) => age.kpis.find((k) => k.label === l).value;
        const ovk = (id) => ov.kpis.find((k) => k.id === id).value;
        assert.ok(Math.abs(tile('Overdue') - ovk('overdue')) < 1, `ageing overdue ${tile('Overdue')} vs overview ${ovk('overdue')}`);
        // every tile of every report: its rows give back its figure (count / sum / average)
        const cat = (await call('GET', '/reports', 'admin@x.in')).body.reports.filter((x) => !x.screen);
        for (const def of cat) {
            const rep = (await call('GET', `/reports/${def.id}`, 'admin@x.in')).body.report;
            for (const k of rep.kpis) {
                assert.ok(k.basis, `${def.id} / ${k.label}`);
                const rows = k.basis.rows.map((i) => rep.rows[i]);
                assert.equal(rows.length, k.basis.count, `${def.id} / ${k.label}: rows sent`);
                const key = k.basis.field && rep.columns.find((c) => c.label === k.basis.field)?.key;
                const vals = rows.map((x) => Number(x[key]) || 0);
                const want = k.basis.how === 'count' ? rows.length : k.basis.how === 'sum' ? vals.reduce((a, x) => a + x, 0) : (vals.length ? Math.round((vals.reduce((a, x) => a + x, 0) / vals.length) * 10) / 10 : 0);
                assert.ok(Math.abs(want - k.value) < 0.05, `${def.id} / ${k.label}: ${want} vs ${k.value}`);
            }
        }
    } finally { s.close(); }
});

test('limits are split across load-balanced copies (MTCC_INSTANCES)', () => {
    const { LIMITS } = require('../guard');
    const before = process.env.MTCC_INSTANCES;
    try {
        delete process.env.MTCC_INSTANCES;
        const one = { all: LIMITS.all(), sap: LIMITS.sap(), inFlight: LIMITS.inFlight() };
        process.env.MTCC_INSTANCES = '2';
        assert.equal(LIMITS.all(), Math.ceil(one.all / 2));
        assert.equal(LIMITS.sap(), Math.max(2, Math.ceil(one.sap / 2)));
        process.env.MTCC_INSTANCES = '50';
        assert.equal(LIMITS.inFlight(), 2); // never below the floor
    } finally { if (before === undefined) delete process.env.MTCC_INSTANCES; else process.env.MTCC_INSTANCES = before; }
});
