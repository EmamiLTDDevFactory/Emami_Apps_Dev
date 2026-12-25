// Customer ledger in T format (statement of account). Run: node --test backend/mtCommandCentre/tests/
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'test-secret-mt-command-centre';
for (const k of ['MTCC_SAP_ODATA_BASE', 'O2C_SAP_BASE', 'O2C_SAP_USER', 'MTCC_SOURCE', 'MTCC_DEMO_SEED', 'MTCC_TMS_ODATA_BASE']) delete process.env[k];
process.env.MTCC_STORE = 'memory';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const mock = require('../mock');
const L = require('../ledger');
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

test('ledger shape: T sides balance, closing = opening + Dr - Cr, running balance, financial-year default', () => {
    assert.equal(L.fyStart('2026-12-22'), '2026-04-01');
    assert.equal(L.fyStart('2027-03-31'), '2026-04-01');
    assert.deepEqual(L.period('', '', '2026-12-22'), { from: '2026-04-01', to: '2026-12-22' });
    assert.throws(() => L.period('2026-12-31', '2026-01-01', '2026-12-22'), /after the end/);
    assert.throws(() => L.period('2020-01-01', '2026-01-01', '2026-12-22'), /3 years/);
    const t = L.shape({ customer: 'C1', customerName: 'X', opening: -100, lines: [
        { postingDate: '2026-05-02', docType: 'DZ', document: 'P1', amount: -500 },
        { postingDate: '2026-05-01', docType: 'RV', document: 'I1', amount: 1000, open: true },
    ] }, { from: '2026-04-01', to: '2026-06-30' });
    assert.equal(t.closing, 400);
    assert.deepEqual(t.statement.map((l) => l.balance), [900, 400]);
    // Cr side: opening 100 + receipt 500 + closing c/d 400 = 1000 = Dr side
    assert.deepEqual(t.totals, { dr: 1000, cr: 1000, balanced: true });
    assert.equal(t.summary.openInPeriod, 1000);
});

test('customer ledger API: closing = open items, periods chain, scope, bad input', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin@x.in', roles: ['finance'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: { salesOrgs: ['ZZ99'] } });
        const c = mock.CUSTOMERS[0][0];
        const today = new Date().toISOString().slice(0, 10);
        const r = await call('GET', `/ledger/${c}`, 'fin@x.in');
        assert.equal(r.status, 200, JSON.stringify(r.body));
        const t = r.body.ledger;
        assert.equal(t.to, today);
        assert.ok(t.debit.length > 5 && t.credit.length > 3, 'a year of invoices and receipts');
        assert.equal(t.totals.balanced, true);
        // the closing balance of an account is what is still open on it today (BSID)
        const open = mock.openItems().filter((o) => o.customer === c).reduce((a, o) => a + o.amount, 0);
        assert.ok(Math.abs(t.closing - (t.opening + open)) < 0.01 || Math.abs(t.closing - open) < 0.01, `${t.closing} vs open ${open}`);
        // splitting the period does not change the closing balance; the first part's closing is the second part's opening
        const mid = `${today.slice(0, 7)}-01`;
        const a = (await call('GET', `/ledger/${c}?from=${t.from}&to=${new Date(Date.parse(mid) - 86400000).toISOString().slice(0, 10)}`, 'fin@x.in')).body.ledger;
        const b = (await call('GET', `/ledger/${c}?from=${mid}&to=${today}`, 'fin@x.in')).body.ledger;
        assert.equal(a.closing, b.opening);
        assert.equal(b.closing, t.closing);
        assert.equal((await call('GET', `/ledger/${c}?from=2026-12-31&to=2026-01-01`, 'fin@x.in')).status, 400);
        assert.equal((await call('GET', '/ledger/bad*no', 'fin@x.in')).status, 400);
        // a user limited to another sales organisation does not see this customer
        assert.equal((await call('GET', `/ledger/${c}`, 'op@x.in')).status, 404);
    } finally { s.close(); }
});
