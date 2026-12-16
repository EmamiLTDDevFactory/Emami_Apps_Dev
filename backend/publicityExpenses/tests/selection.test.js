// Publicity Expenses: period sets, company sets and the drill-down basis (amount per selected period).
// No database, no SAP: in-memory store, mock data, stubbed access check. Run: node --test backend/publicityExpenses/tests/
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
const S = require('../selection');
const { applyUploadedBudget, applyMockBudget } = require('../budget');
const { resetMemoryStore } = require('../store');
const router = require('..');

const sum = (rows, k) => Math.round(rows.reduce((s, r) => s + (Number(r[k]) || 0), 0) * 100) / 100;
const near = (a, b, tol = 0.1) => Math.abs(a - b) < tol;

test('periods: lists, ranges, order and bad input', () => {
    assert.deepEqual(S.parsePeriods('8'), [8]);
    assert.deepEqual(S.parsePeriods('1-8'), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(S.parsePeriods('9, 4-6,4'), [4, 5, 6, 9]);
    assert.deepEqual(S.parsePeriods([3, '1']), [1, 3]);
    assert.throws(() => S.parsePeriods('0'), /1 to 12/);
    assert.throws(() => S.parsePeriods('6-4'), /1 to 12/);
    assert.throws(() => S.parsePeriods('13'), /1 to 12/);
});

test('reads: YTD = one read, a run = YTD(b) - YTD(a-1), a single period = its period amount', () => {
    assert.deepEqual(S.termsOf([8]), [{ period: 8, field: 'period', sign: 1 }]);
    assert.deepEqual(S.termsOf([1, 2, 3, 4, 5, 6, 7, 8]), [{ period: 8, field: 'ytd', sign: 1 }]);
    assert.deepEqual(S.termsOf([4, 5, 6]), [{ period: 6, field: 'ytd', sign: 1 }, { period: 3, field: 'ytd', sign: -1 }]);
    assert.deepEqual(S.termsOf([3, 5, 8]).map((t) => t.period), [3, 5, 8]);
    assert.deepEqual(S.termsOf([8], { ytdOnly: true }), [{ period: 8, field: 'ytd', sign: 1 }, { period: 7, field: 'ytd', sign: -1 }]);
    assert.equal(S.describe(S.termsOf([4, 5, 6])), 'YTD P06 - YTD P03');
});

test('uploaded and mock budget follow the selected periods', () => {
    const lines = [{ companyCode: '1000', reportingKey: 'BR001', headerGroup: 'ATL', site: '', annual: 1200, months: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 540], labels: {} }];
    const b = applyUploadedBudget([], { RB: { lines } }, [4, 5, 6], null).find((r) => r.IsBudget);
    assert.equal(b.RBYTDAmount, 150);
    assert.equal(b.RBAnnualAmount, 1200);
    assert.equal(applyUploadedBudget([], { RB: { lines } }, 3, null)[0].RBYTDAmount, 60, 'a single number still means YTD up to it');
    const rows = [{ ReportingKey: 'BR001', HeaderGroup: 'ATL', CYYTDAmount: 300, PYYTDAmount: 0 }];
    applyMockBudget(rows, '2026', [4, 5, 6]);
    assert.ok(near(rows[0].RBYTDAmount, rows[0].RBAnnualAmount * 3 / 12, 0.02));
});

// ---------------------------------------------------------------- routes

const token = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET);
const stub = async (sql, args) => (sql.includes('authorized_user_apps') ? { rows: args[0] === 'a@emamigroup.com' ? [{ role: 'Admin' }] : [] } : { rows: [{ is_active: true }] });

async function withServer(fn) {
    resetMemoryStore();
    const realQuery = db.pool.query;
    db.pool.query = stub;
    const app = express();
    app.use(express.json({ limit: '6mb' }));
    app.use('/x', router);
    const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}/x`;
    const call = (method, path, body) => fetch(base + path, { method, headers: { Authorization: `Bearer ${token('a@emamigroup.com')}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
        .then(async (r) => ({ status: r.status, body: await r.json() }));
    try { await fn(call); } finally { server.close(); db.pool.query = realQuery; }
}

test('selection routes: period sets add up, YTD equals the old period=n, companies filter and are listed', () => withServer(async (call) => {
    const total = async (q) => { const r = await call('GET', `/summary?fy=2026&${q}`); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
    // YTD P01-P07 through periods= equals the old period=7 (same SAP read).
    const ytd = await total('periods=1-7&companies=1000');
    const old = await total('period=7&company=1000');
    assert.equal(sum(ytd.rows, 'CYYTDAmount'), sum(old.rows, 'CYYTDAmount'));
    assert.deepEqual(ytd.meta.periods, [1, 2, 3, 4, 5, 6, 7]);
    assert.equal(ytd.meta.period, 7);
    // Q2 (P04-P06) = P04 + P05 + P06 = YTD P06 - YTD P03, CY and PY.
    const q2 = await total('periods=4-6&companies=1000');
    const one = await Promise.all([4, 5, 6].map((n) => total(`periods=${n}&companies=1000`)));
    const y6 = await total('periods=1-6&companies=1000'); const y3 = await total('periods=1-3&companies=1000');
    for (const k of ['CYYTDAmount', 'PYYTDAmount']) {
        const parts = one.reduce((s, b) => s + sum(b.rows, k), 0);
        assert.ok(near(sum(q2.rows, k), parts, 1), `${k}: ${sum(q2.rows, k)} vs months ${parts}`);
        assert.ok(near(sum(q2.rows, k), sum(y6.rows, k) - sum(y3.rows, k), 1), `${k}: Q2 = YTD6 - YTD3`);
    }
    assert.ok(near(sum(q2.rows, 'CYPeriodAmount'), sum(one[2].rows, 'CYYTDAmount'), 1), 'period amount = the latest selected period');
    // Non-consecutive periods.
    const odd = await total('periods=3,5,8&companies=1000');
    const parts = await Promise.all([3, 5, 8].map((n) => total(`periods=${n}&companies=1000`)));
    assert.ok(near(sum(odd.rows, 'CYYTDAmount'), parts.reduce((s, b) => s + sum(b.rows, 'CYYTDAmount'), 0), 1));
    // Companies: each alone adds up to both together; the meta lists every company with data.
    const both = await total('periods=1-7&companies=1000,EM01');
    const em = await total('periods=1-7&companies=EM01');
    const all = await total('periods=1-7');
    assert.ok(em.rows.length > 0 && em.rows.every((r) => r.CompanyCode === 'EM01' || r.IsBudget));
    assert.ok(near(sum(both.rows, 'CYYTDAmount'), sum(ytd.rows, 'CYYTDAmount') + sum(em.rows, 'CYYTDAmount'), 1));
    assert.ok(near(sum(all.rows, 'CYYTDAmount'), sum(both.rows, 'CYYTDAmount'), 1));
    assert.deepEqual(ytd.meta.companiesInData, ['1000', 'EM01']);
    assert.deepEqual(both.meta.companies, ['1000', 'EM01']);
    // Bad input.
    assert.equal((await call('GET', '/summary?fy=2026&periods=0')).status, 400);
    assert.equal((await call('GET', '/summary?fy=2026&periods=1-8&companies=10;0')).status, 400);
    // Trend runs P01..latest selected and says which were picked.
    const tr = (await call('GET', '/trend?fy=2026&periods=3,5&companies=1000')).body;
    assert.equal(tr.months.length, 5);
    assert.deepEqual(tr.periods, [3, 5]);
}));

test('drill-down: a sub-total (several rows) with an amount per selected period that adds up to the report figure', () => withServer(async (call) => {
    const sel = { fy: '2026', periods: '4-6,8', companies: ['1000', 'EM01'] };
    const sumRes = (await call('GET', `/summary?fy=2026&periods=${sel.periods}&companies=1000,EM01`)).body;
    const brand = sumRes.rows.filter((r) => r.ReportingKey.startsWith('BR') && !r.IsBudget);
    const keys = [...new Set(brand.map((r) => r.ReportingKey))].slice(0, 6);
    const rows = sumRes.rows.filter((r) => keys.includes(r.ReportingKey) && !r.IsBudget);
    const d = await call('POST', '/detail', { ...sel, keys });
    assert.equal(d.status, 200, JSON.stringify(d.body));
    assert.deepEqual(d.body.periods, [4, 5, 6, 8]);
    assert.equal(d.body.reads.text, 'YTD P06 - YTD P03 + P08');
    assert.ok(near(sum(d.body.rows, 'CYYTDAmount'), sum(rows, 'CYYTDAmount')), 'lines add up to the report figure');
    assert.ok(near(sum(d.body.rows, 'PYYTDAmount'), sum(rows, 'PYYTDAmount')));
    for (const l of d.body.rows) {
        assert.equal(l.cy.length, 4);
        assert.ok(near(l.cy.reduce((a, b) => a + b, 0), l.CYYTDAmount, 0.05), `periods add up to the line total (${l.CostCenter})`);
        assert.ok(l.CostCenter && l.GLAccount && l.CompanyCode);
    }
    assert.ok(new Set(d.body.rows.map((l) => l.CompanyCode)).size >= 1);
    assert.ok(d.body.rows.every((l) => !('to_NetSaleMaster' in l)), 'SKUs once per SKU group, not on every line');
    // ZNET_SALE_MASTER columns for every line of a sub-total: one group per SKU group key, ZSKUGRCODECRS starts with the key.
    const withKey = d.body.rows.filter((l) => l.SkuGroupKey);
    assert.ok(withKey.length > 0 && withKey.every((l) => d.body.skuGroups[l.SkuGroupKey]?.length > 0), 'every brand line finds its SKU group');
    for (const [k, skus] of Object.entries(d.body.skuGroups)) {
        assert.ok(skus.every((s) => s.SkuGroupCode.startsWith(k) && s.Product && s.ProductType && s.ProductRange && s.ItemCategory && s.Material), `SKU group ${k}`);
    }
    assert.equal(d.body.skuError, undefined);
    // One G/L x site of one row, a header group, HO only.
    const cell = rows.find((r) => r.Site === 'HO');
    const one = await call('POST', '/detail', { ...sel, keys: [cell.ReportingKey], gls: [cell.GLAccount], sites: ['HO'], groups: [cell.HeaderGroup] });
    const want = sumRes.rows.filter((r) => r.ReportingKey === cell.ReportingKey && r.GLAccount === cell.GLAccount && r.Site === 'HO' && !r.IsBudget);
    assert.ok(near(sum(one.body.rows, 'CYYTDAmount'), sum(want, 'CYYTDAmount')));
    assert.ok(one.body.rows.every((l) => l.Site === 'HO' && l.GLAccount === cell.GLAccount && l.HeaderGroup === cell.HeaderGroup));
    assert.ok(one.body.rows.every((l) => !('to_NetSaleMaster' in l)), 'no SKU reads unless asked for');
    const withSkus = await call('POST', '/detail', { ...sel, keys: [cell.ReportingKey], gls: [cell.GLAccount], sites: ['HO'], groups: [cell.HeaderGroup], skus: true });
    assert.ok(withSkus.body.rows.some((l) => Array.isArray(l.to_NetSaleMaster)), 'SKUs for one report row when asked');
    assert.equal(sum(withSkus.body.rows, 'CYYTDAmount'), sum(one.body.rows, 'CYYTDAmount'));
    // Header groups filter on the server.
    const atl = await call('POST', '/detail', { ...sel, keys, groups: ['ATL'] });
    assert.ok(atl.body.rows.every((l) => l.HeaderGroup === 'ATL'));
    assert.ok(near(sum(atl.body.rows, 'CYYTDAmount'), sum(rows.filter((r) => r.HeaderGroup === 'ATL'), 'CYYTDAmount')));
    // An exclusion rule on a cost centre takes its lines out of the drill-down too.
    const cc = d.body.rows[0].CostCenter;
    await call('POST', '/exclusions', { dimension: 'COST_CENTER', values: [cc], reason: 'test exclusion', fromFy: 2026, fromPeriod: 1 });
    const ex = (await call('POST', '/detail', { ...sel, keys })).body;
    assert.ok(!ex.rows.some((l) => l.CostCenter === cc) && ex.excluded.some((l) => l.CostCenter === cc));
    const after = (await call('GET', `/summary?fy=2026&periods=${sel.periods}&companies=1000,EM01`)).body.rows.filter((r) => keys.includes(r.ReportingKey) && !r.IsBudget);
    assert.ok(near(sum(ex.rows, 'CYYTDAmount'), sum(after, 'CYYTDAmount')), 'drill-down = report after exclusions');
    // Bad keys / groups.
    assert.equal((await call('POST', '/detail', { ...sel, keys: ["x' or 1"] })).status, 400);
    assert.equal((await call('POST', '/detail', { ...sel, groups: ['<script>'] })).status, 400);
}));

test('through the Azure gateway: Q2 reads YTD P06 and YTD P03 once each; another company does not read SAP again', async () => {
    const GW = 'https://gw.example.net/api/NWP';
    const keep = { s: process.env.PUBEXP_SAP_SUMMARY_BASE, d: process.env.PUBEXP_SAP_DETAIL_BASE };
    process.env.PUBEXP_SAP_SUMMARY_BASE = `${GW}/ZC_ATLBTL_EXP_SUMMARY_CDS`;
    process.env.PUBEXP_SAP_DETAIL_BASE = `${GW}/ZC_ATLBTL_EXP_DETAIL_CDS`;
    const seen = [];
    const real = global.fetch;
    // YTD n = n x 10 (CY) for company 1000, n x 1 for EM01; the period alone = 10 / 1.
    global.fetch = async (url) => {
        seen.push(url);
        const n = Number(/P_FiscalPeriod='(\d{3})'/.exec(url)[1]);
        const row = (cc, f) => ({ CompanyCode: cc, ReportingKey: 'BR001', GLAccount: '0000507929', Site: 'HO', ReportHeader: 'ATL', CYYTDAmount: String(n * f), PYYTDAmount: String(n * f / 2), CYPeriodAmount: String(f), PYPeriodAmount: String(f / 2) });
        return new Response(JSON.stringify({ d: { results: [row('1000', 10), row('EM01', 1)] } }), { status: 200 });
    };
    try {
        const { selectionSummary } = router._test;
        const q2 = await selectionSummary({ fy: '2031', periods: [4, 5, 6], period: 6, companies: ['1000'] });
        assert.equal(q2.length, 1);
        assert.equal(q2[0].CYYTDAmount, 30, 'YTD 6 (60) - YTD 3 (30)');
        assert.equal(q2[0].PYYTDAmount, 15);
        assert.equal(q2[0].CYPeriodAmount, 10, 'period amount of P06');
        assert.deepEqual(seen.map((u) => /P_FiscalPeriod='(\d{3})'/.exec(u)[1]).sort(), ['003', '006']);
        assert.ok(seen.every((u) => u.endsWith('%252FSet?$format=json')), 'gateway form: (params)%252FSet');
        const em = await selectionSummary({ fy: '2031', periods: [4, 5, 6], period: 6, companies: ['EM01'] });
        assert.equal(em[0].CYYTDAmount, 3);
        assert.equal(seen.length, 2, 'same reads, other company: served from the cache');
        const one = await selectionSummary({ fy: '2031', periods: [8], period: 8, companies: [] });
        assert.equal(one.reduce((s, r) => s + r.CYYTDAmount, 0), 11, 'one period = its period amount, both companies');
        assert.equal(seen.length, 3);
    } finally {
        global.fetch = real;
        if (keep.s === undefined) delete process.env.PUBEXP_SAP_SUMMARY_BASE; else process.env.PUBEXP_SAP_SUMMARY_BASE = keep.s;
        if (keep.d === undefined) delete process.env.PUBEXP_SAP_DETAIL_BASE; else process.env.PUBEXP_SAP_DETAIL_BASE = keep.d;
    }
});

test('views with each period alone (CYP01Amount..): one read of P12 per fiscal year serves every selection, trend and drill-down', async () => {
    const GW = 'https://gw.example.net/api/NWP';
    const keep = { s: process.env.PUBEXP_SAP_SUMMARY_BASE, d: process.env.PUBEXP_SAP_DETAIL_BASE };
    process.env.PUBEXP_SAP_SUMMARY_BASE = `${GW}/ZC_ATLBTL_EXP_SUMMARY_CDS`;
    process.env.PUBEXP_SAP_DETAIL_BASE = `${GW}/ZC_ATLBTL_EXP_DETAIL_CDS`;
    const seen = [];
    const real = global.fetch;
    // As the changed views answer for period n: CY of month m = m (PY = m / 2) on one line; a second line has postings in
    // P10 only (the AMDP keeps it in every period's answer). YTD / period amounts follow n, the month fields do not.
    const months = (f) => Object.fromEntries(Array.from({ length: 12 }, (_, i) => [[`CYP${String(i + 1).padStart(2, '0')}Amount`, String(f(i + 1))], [`PYP${String(i + 1).padStart(2, '0')}Amount`, String(f(i + 1) / 2)]]).flat());
    global.fetch = async (url) => {
        seen.push(String(url));
        const n = Number(/P_FiscalPeriod='(\d{3})'/.exec(url)[1]);
        const detail = /DETAIL/.test(url);
        const line = (key, f, cc) => {
            const ytd = Array.from({ length: n }, (_, i) => f(i + 1)).reduce((a, b) => a + b, 0);
            return { CompanyCode: '1000', ReportingKey: key, GLAccount: '507929', Site: 'HO', ReportHeader: 'ATL', ...(detail ? { CostCenter: cc, ProfitCenter: 'EH00', MappingRule: 'R03' } : {}),
                CYYTDAmount: String(ytd), PYYTDAmount: String(ytd / 2), CYPeriodAmount: String(f(n)), PYPeriodAmount: String(f(n) / 2), ...months(f) };
        };
        return new Response(JSON.stringify({ d: { results: [line('BR001', (m) => m, 'BEH01'), line('BR002', (m) => (m === 10 ? 100 : 0), 'BEH02')] } }), { status: 200 });
    };
    const per = (kind) => seen.filter((u) => (kind === 'd') === /DETAIL/.test(u)).map((u) => /P_FiscalPeriod='(\d{3})'/.exec(u)[1]);
    const total = (rows, k) => rows.reduce((s, r) => s + r[k], 0);
    try {
        const { selectionSummary, selectionDetail } = router._test;
        const sel = (periods) => ({ fy: '2033', periods, period: periods[periods.length - 1], companies: ['1000'] });
        // The first answers show the views carry the month fields (no extra read to find out) ...
        const q2 = await selectionSummary(sel([4, 5, 6]));
        assert.equal(total(q2, 'CYYTDAmount'), 15, 'P04 + P05 + P06');
        assert.equal(total(q2, 'PYYTDAmount'), 7.5);
        assert.equal(total(q2, 'CYPeriodAmount'), 6);
        assert.deepEqual(per('s').sort(), ['003', '006']);
        // ... from then on one read of P12 serves every period of the year.
        const p8 = await selectionSummary(sel([8]));
        assert.equal(total(p8, 'CYYTDAmount'), 8);
        assert.deepEqual(per('s').sort(), ['003', '006', '012']);
        const ytd9 = await selectionSummary(sel([1, 2, 3, 4, 5, 6, 7, 8, 9]));
        assert.equal(total(ytd9, 'CYYTDAmount'), 45, 'YTD P09 = P01 + .. + P09');
        const odd = await selectionSummary(sel([2, 7, 10]));
        assert.equal(total(odd, 'CYYTDAmount'), 2 + 7 + 10 + 100, 'the P10-only line counts in P10');
        assert.equal(total(odd, 'PYYTDAmount'), (2 + 7 + 10 + 100) / 2);
        for (let n = 1; n <= 12; n++) assert.equal(total(await selectionSummary(sel([n])), 'CYYTDAmount'), n + (n === 10 ? 100 : 0));
        assert.equal(per('s').length, 3, 'no more SAP reads for the year');
        // Drill-down: the same, with one amount per selected period.
        assert.equal(total(await selectionDetail(sel([3])), 'CYYTDAmount'), 3);
        const d = await selectionDetail(sel([4, 5, 6, 10]));
        assert.equal(total(d, 'CYYTDAmount'), 4 + 5 + 6 + 10 + 100);
        assert.deepEqual(per('d').sort(), ['003', '012'], 'the first answer shows the month fields, then P12 serves the rest');
        // Switched off: every period is read again as before.
        process.env.PUBEXP_SAP_MONTHS = 'off';
        const off = await selectionSummary({ ...sel([11]), fy: '2034' });
        assert.equal(total(off, 'CYYTDAmount'), 11);
        assert.equal(per('s').pop(), '011');
    } finally {
        delete process.env.PUBEXP_SAP_MONTHS;
        router._test.forgetMonthFields();
        router._test.clearCache();
        global.fetch = real;
        if (keep.s === undefined) delete process.env.PUBEXP_SAP_SUMMARY_BASE; else process.env.PUBEXP_SAP_SUMMARY_BASE = keep.s;
        if (keep.d === undefined) delete process.env.PUBEXP_SAP_DETAIL_BASE; else process.env.PUBEXP_SAP_DETAIL_BASE = keep.d;
    }
});

test('mock: the month fields give the same report as reading every period', () => withServer(async (call) => {
    const get = async (q) => { const r = await call('GET', q); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
    const pick = (rows) => rows.filter((r) => !r.IsBudget).map((r) => [r.CompanyCode, r.ReportingKey, r.GLAccount, r.Site, r.CYYTDAmount, r.PYYTDAmount, r.CYPeriodAmount, r.PYPeriodAmount].join('|')).sort();
    const queries = ['/summary?fy=2029&periods=4-6,9', '/summary?fy=2029&periods=1-8', '/trend?fy=2029&periods=1-7'];
    const withMonths = [];
    for (const q of queries) withMonths.push(await get(q));
    process.env.PUBEXP_MOCK_MONTHS = 'off'; process.env.PUBEXP_SAP_MONTHS = 'off';
    try {
        for (const [i, q] of queries.entries()) {
            const old = await get(`${q}&refresh=1`);
            if (q.startsWith('/trend')) assert.deepEqual(old.months, withMonths[i].months, q);
            else assert.deepEqual(pick(old.rows), pick(withMonths[i].rows), q);
        }
    } finally { delete process.env.PUBEXP_MOCK_MONTHS; delete process.env.PUBEXP_SAP_MONTHS; }
}));

test('drill-down speed: detail read in the background after the report; $select after the first read, every field when SAP refuses it', async () => {
    const GW = 'https://gw.example.net/api/NWP';
    const keep = { s: process.env.PUBEXP_SAP_SUMMARY_BASE, d: process.env.PUBEXP_SAP_DETAIL_BASE };
    process.env.PUBEXP_SAP_SUMMARY_BASE = `${GW}/ZC_ATLBTL_EXP_SUMMARY_CDS`;
    process.env.PUBEXP_SAP_DETAIL_BASE = `${GW}/ZC_ATLBTL_EXP_DETAIL_CDS`;
    router._test.forgetMonthFields();
    const seen = [];
    let refuseSelect = false;
    const real = global.fetch;
    const row = { CompanyCode: '1000', ReportingKey: 'BR001', GLAccount: '507929', Site: 'HO', ReportHeader: 'ATL', CostCenter: 'BEH01', ProfitCenter: 'EH00', MappingRule: 'R03',
        CYYTDAmount: '10', PYYTDAmount: '5', CYPeriodAmount: '10', PYPeriodAmount: '5' };
    global.fetch = async (url, o) => {
        if (String(url).startsWith('http://127.0.0.1')) return real(url, o);
        seen.push(String(url));
        if (/ZI_ATLBTL_NETSALEMASTER/.test(url)) return new Response(JSON.stringify({ d: { results: [] } }), { status: 200 });
        if (refuseSelect && /\$select=/.test(url)) return new Response(JSON.stringify({ error: { message: { value: 'Property CYP01Amount not found' } } }), { status: 400 });
        return new Response(JSON.stringify({ d: { results: [row] } }), { status: 200 });
    };
    const detailReads = () => seen.filter((u) => /ZC_ATLBTL_EXP_DETAIL\(/.test(u));
    try {
        await withServer(async (call) => {
            const r = await call('GET', '/summary?fy=2035&periods=4-6&companies=1000');
            assert.equal(r.status, 200);
            for (let i = 0; i < 50 && detailReads().length < 4; i++) await new Promise((ok) => setTimeout(ok, 10));
            assert.deepEqual(detailReads().map((u) => /P_FiscalPeriod='(\d{3})'/.exec(u)[1]).sort(), ['003', '004', '005', '006'], 'the report starts the reads its drill-down needs (YTD terms + each period)');
            const before = detailReads().length;
            const d = await call('POST', '/detail', { fy: '2035', periods: '4-6', companies: ['1000'], keys: ['BR001'] });
            assert.equal(d.status, 200);
            assert.equal(d.body.rows[0].CYYTDAmount, 0, 'YTD 6 - YTD 3 of the same answer');
            assert.equal(detailReads().length, before, 'the drill-down finds them ready');
            // The first answers had every field; the next read asks only for the fields the app uses.
            assert.ok(!detailReads()[0].includes('$select'), 'the first read has every field (are the month fields there?)');
            await call('POST', '/detail', { fy: '2035', periods: '8', companies: ['1000'], keys: ['BR001'] });
            const sel = detailReads().pop();
            assert.match(sel, /\$select=CompanyCode,ReportingKey,GLAccount,/);
            assert.ok(!sel.includes('CYP01Amount'), 'no month fields asked for while the views have none');
            // SAP refuses the $select: the same read again with every field, and no $select for a while.
            refuseSelect = true;
            const again = await call('POST', '/detail', { fy: '2035', periods: '9', companies: ['1000'], keys: ['BR001'] });
            assert.equal(again.status, 200, JSON.stringify(again.body));
            const last2 = detailReads().slice(-2);
            assert.ok(last2[0].includes('$select') && !last2[1].includes('$select'));
            await call('POST', '/detail', { fy: '2035', periods: '10', companies: ['1000'], keys: ['BR001'] });
            assert.ok(!detailReads().pop().includes('$select'));
        });
    } finally {
        router._test.forgetMonthFields();
        router._test.clearCache();
        global.fetch = real;
        if (keep.s === undefined) delete process.env.PUBEXP_SAP_SUMMARY_BASE; else process.env.PUBEXP_SAP_SUMMARY_BASE = keep.s;
        if (keep.d === undefined) delete process.env.PUBEXP_SAP_DETAIL_BASE; else process.env.PUBEXP_SAP_DETAIL_BASE = keep.d;
    }
});

test('G/L drill-down: SAP sends the G/L without leading zeros (507926) - a G/L column figure finds its lines', async () => {
    const GW = 'https://gw.example.net/api/NWP';
    const keep = { s: process.env.PUBEXP_SAP_SUMMARY_BASE, d: process.env.PUBEXP_SAP_DETAIL_BASE };
    process.env.PUBEXP_SAP_SUMMARY_BASE = `${GW}/ZC_ATLBTL_EXP_SUMMARY_CDS`;
    process.env.PUBEXP_SAP_DETAIL_BASE = `${GW}/ZC_ATLBTL_EXP_DETAIL_CDS`;
    const real = global.fetch;
    let sapReads = 0; let masterReads = 0;
    // As the live NWP detail view answers: G/L 6 digits, two posting lines of 507926 (31,500) and one of 508034.
    const line = (gl, cc, amt) => ({ CompanyCode: '1000', ReportingKey: 'NF-KOSTL-70', GLAccount: gl, Site: 'HO', ReportHeader: 'ATL', CostCenter: cc, ProfitCenter: 'EH00',
        SkuGroupKey: cc === 'BEH70' ? '200110013' : '', CYYTDAmount: String(amt), PYYTDAmount: '0', CYPeriodAmount: String(amt), PYPeriodAmount: '0' });
    // ZI_ATLBTL_NETSALEMASTER as the live entity set answers (two SKUs of group 200110013, one of another group).
    const sku = (code, material) => ({ __metadata: { uri: 'x' }, SerialNo: '1', ItemCategory: 'EXISTING-CCD', ProductRange: 'NR RANGE', ProductType: 'OIL', Product: 'NRO EXTRA THANDA',
        SKUSize: '500', Material: material, SkuGroupKey: code.slice(0, 9), BaseUnit: 'ML', SkuGroupCode: code, Season: '', CreatedOn: '/Date(1795564800000)/' });
    global.fetch = async (url, o) => {
        if (String(url).startsWith('http://127.0.0.1')) return real(url, o); // the test's own calls to the router
        if (/\/ZI_ATLBTL_NETSALEMASTER\?\$format=json$/.test(String(url))) {
            masterReads++;
            return new Response(JSON.stringify({ d: { results: [sku('2001100136906', '400004182'), sku('2001100131234', '400004183'), sku('1025208319999', '400009999')] } }), { status: 200 });
        }
        sapReads++;
        return new Response(JSON.stringify({ d: { results: [line('507926', 'BEH70', 31000), line('507926', 'BEH71', 500), line('508034', 'BEH70', 200000)] } }), { status: 200 });
    };
    try {
        await withServer(async (call) => {
            const cell = { fy: '2032', periods: '1', companies: ['1000', 'EM01'], keys: ['NF-KOSTL-70'], sites: ['HO'], groups: ['ATL'] };
            for (const gl of ['507926', '0000507926']) {
                const d = await call('POST', '/detail', { ...cell, gls: [gl] });
                assert.equal(d.status, 200, JSON.stringify(d.body));
                assert.equal(d.body.rows.length, 2, `G/L ${gl}: both posting lines of 507926`);
                assert.equal(sum(d.body.rows, 'CYYTDAmount'), 31500, 'equals the G/L column figure');
                assert.ok(d.body.rows.every((l) => l.GLAccount === '507926'));
            }
            const all = await call('POST', '/detail', cell);
            assert.equal(sum(all.body.rows, 'CYYTDAmount'), 231500, 'no G/L: every G/L of the row');
            assert.equal(sapReads, 1, 'the period is read once through the gateway, then filtered from the cache');
            // ZNET_SALE_MASTER: read once for all drill-downs, joined on SkuGroupKey; technical fields stay on the server.
            assert.equal(masterReads, 1, 'one read of the SKU master, then the cache');
            assert.deepEqual(Object.keys(all.body.skuGroups), ['200110013']);
            assert.deepEqual(all.body.skuGroups['200110013'].map((s) => s.SkuGroupCode), ['2001100131234', '2001100136906']);
            assert.deepEqual(all.body.skuGroups['200110013'][0], { SkuGroupCode: '2001100131234', Material: '400004183', SKUSize: '500', BaseUnit: 'ML', Product: 'NRO EXTRA THANDA', ProductType: 'OIL', ProductRange: 'NR RANGE', ItemCategory: 'EXISTING-CCD' });
            assert.ok(all.body.rows.every((l) => !('to_NetSaleMaster' in l)));
            const legacy = await call('POST', '/detail', { ...cell, skus: true });
            assert.equal(legacy.body.rows.find((l) => l.CostCenter === 'BEH70').to_NetSaleMaster.length, 2, 'older clients: SKUs on each line, from the same master');
            assert.deepEqual(legacy.body.rows.find((l) => l.CostCenter === 'BEH71').to_NetSaleMaster, []);
            assert.equal(sapReads + masterReads, 2, 'no SAP call per line');
        });
    } finally {
        global.fetch = real;
        if (keep.s === undefined) delete process.env.PUBEXP_SAP_SUMMARY_BASE; else process.env.PUBEXP_SAP_SUMMARY_BASE = keep.s;
        if (keep.d === undefined) delete process.env.PUBEXP_SAP_DETAIL_BASE; else process.env.PUBEXP_SAP_DETAIL_BASE = keep.d;
    }
});

test('budget: fiscal year cells and the PY budget fields', () => {
    const { fyCell, applyUploadedBudget: apply, applyMockBudget: mock } = require('../budget');
    assert.equal(fyCell(2026), 2026); assert.equal(fyCell('2025'), 2025); assert.equal(fyCell('FY 2025-26'), 2025); assert.equal(fyCell('2025-26'), 2025);
    assert.equal(fyCell("FY'27"), 2026, "FY'27 is how the app labels fiscal year 2026"); assert.equal(fyCell('25-26'), 2025);
    assert.equal(fyCell(''), null); assert.equal(fyCell(null), null); assert.ok(Number.isNaN(fyCell('next year'))); assert.ok(Number.isNaN(fyCell(2025.5)));
    const line = (annual) => ({ companyCode: '1000', reportingKey: 'BR001', headerGroup: 'ATL', site: '', annual, months: Array(12).fill(annual / 12), labels: {} });
    let rows = apply([{ ReportingKey: 'BR001', CompanyCode: '1000', CYYTDAmount: 5, PYYTDAmount: 4 }], { RB: { lines: [line(120)] } }, [1, 2, 3], null);
    rows = apply(rows, { RB: { lines: [line(240)] }, OB: { lines: [line(60)] } }, [1, 2, 3], null, 'py');
    const b = rows.filter((r) => r.IsBudget);
    assert.equal(b.length, 1, 'the PY lines join the budget-only row of the same key');
    assert.equal(b[0].RBYTDAmount, 30); assert.equal(b[0].PYRBYTDAmount, 60); assert.equal(b[0].PYRBAnnualAmount, 240); assert.equal(b[0].PYOBYTDAmount, 15);
    assert.equal(rows[0].PYRBYTDAmount, 0); assert.equal(rows[0].RBYTDAmount, 0);
    const m = mock([{ ReportingKey: 'X', HeaderGroup: 'ATL', CYYTDAmount: 70, PYYTDAmount: 60 }], 2026, 7)[0];
    assert.ok(m.PYRBYTDAmount > 0 && Math.abs(m.PYRBYTDAmount - (m.PYRBAnnualAmount * 7) / 12) < 0.02, 'mock PY budget from the PY actuals');
});

