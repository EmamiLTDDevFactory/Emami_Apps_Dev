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

test('products (ZNET_SALE_MASTER-PRODUCT): picked by name, case-insensitive; earlier brand grants still honoured', () => {
    const ok = A.validateScope({ products: [' Navratna  Cool Oil 100ml ', 'navratna cool oil 100ml'] });
    assert.deepEqual(ok.scope.products, ['Navratna Cool Oil 100ml', 'navratna cool oil 100ml'].slice(0, 2).filter((v, i, a) => a.indexOf(v) === i));
    const p = A.predicate({ categories: [], ranges: [], products: ['NAVRATNA COOL OIL 100ML'], types: [] });
    assert.ok(p({ ItemCategory: 'HAIR', ProductRange: 'NAVRATNA OIL', ProductType: 'NR COOL', Product: 'Navratna Cool Oil 100ml' }));
    assert.ok(!p({ ItemCategory: 'HAIR', ProductRange: 'NAVRATNA OIL', ProductType: 'NR COOL', Product: 'Navratna Cool Oil 200ml' }));
    assert.ok(!p({ ItemCategory: '', ProductRange: '', ProductType: '', Product: 'Navratna Cool Oil 100ml', ProductGroup: 'Misc' }), 'non-product rows stay outside');
    // A grant saved before 2026-12-16 (types only, no products key) gives exactly what it gave before.
    const old = A.predicate({ categories: [], ranges: [], types: [`BOROPLUS${A.SEP}BP CREAM`] });
    assert.ok(old({ ItemCategory: 'SKIN', ProductRange: 'Boroplus', ProductType: 'BP Cream', Product: 'Boroplus Cream 20ml' }));
    assert.ok(!old({ ItemCategory: 'SKIN', ProductRange: 'Boroplus', ProductType: 'BP Lotion', Product: 'Boroplus Lotion' }));
    assert.deepEqual(A.scopeOut({ categories: ['X'], ranges: [], types: [] }).products, [], 'old entries get an empty product list on read');
    assert.equal(A.scopeOut(null), null);
});

test('large product scopes: a brand manager with hundreds of products (Product_Auth.xlsx: 430) is accepted; over 1,500 refused', () => {
    const many = Array.from({ length: 565 }, (_, i) => `PRODUCT ${i}`);
    const ok = A.validateScope({ products: many });
    assert.equal(ok.scope.products.length, 565);
    const p = A.predicate(ok.scope);
    assert.ok(p({ ItemCategory: 'C', ProductRange: 'R', ProductType: 'T', Product: 'product 564' }));
    assert.ok(!p({ ItemCategory: 'C', ProductRange: 'R', ProductType: 'T', Product: 'PRODUCT 565' }));
    assert.match(A.validateScope({ products: Array.from({ length: 1501 }, (_, i) => `P${i}`) }).error, /At most 1500/);
    // SAP product names with runs of spaces (ZNET_SALE_MASTER "CHATURMUKH RASA   10"): saved collapsed, still matched.
    const sp = A.validateScope({ products: ['CHATURMUKH RASA   10'] });
    assert.deepEqual(sp.scope.products, ['CHATURMUKH RASA 10']);
    assert.ok(A.predicate(sp.scope)({ ItemCategory: 'HCD', ProductRange: 'RASA', ProductType: 'TAB', Product: 'CHATURMUKH RASA   10' }));
});

test('validateGls: digits only, leading zeros dropped, unique, sorted', () => {
    assert.deepEqual(A.validateGls(['0000507926', '507926', ' 400100 ']), { gls: ['400100', '507926'] });
    assert.match(A.validateGls(['50A']).error, /digits/);
    assert.deepEqual(A.validateGls(undefined), { gls: [] });
    assert.equal(A.glSet({ excludeGls: [] }), null);
    assert.ok(A.glSet({ excludeGls: ['0000507926'] }).has('507926'));
    assert.equal(A.predicate({ all: true, categories: [], ranges: [], types: [] }), null);
});

test('routes: a scoped user gets only the brands of the scope on every answer; admin and unscoped users see all', async () => {
    resetMemoryStore();
    G.resetLimits();
    const ROLES = { 'adm@emamigroup.com': 'Admin', 'brand@emamigroup.com': 'User', 'all@emamigroup.com': 'User' };
    // Emami Apps logins: the three above, one person with a login but not the app, one deactivated login.
    const LOGINS = { 'adm@emamigroup.com': true, 'brand@emamigroup.com': true, 'all@emamigroup.com': true, 'has.login@emamigroup.com': true, 'gone@emamigroup.com': false };
    const realQuery = db.pool.query; const realConnect = db.pool.connect;
    const stub = async (sql, args) => {
        if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return { rows: [] };
        if (sql.includes('INSERT INTO emami_apps.authorized_users')) { LOGINS[args[0]] = true; return { rows: [] }; }
        if (sql.includes('INSERT INTO emami_apps.authorized_user_apps')) { if (!ROLES[args[0]]) ROLES[args[0]] = 'User'; return { rows: [] }; }
        if (sql.includes('LEFT JOIN')) return { rows: Object.entries(ROLES).map(([email, role]) => ({ email, role, is_active: true })) };
        if (sql.includes('= ANY(')) return { rows: args[0].filter((e) => e in LOGINS).map((e) => ({ email: e, is_active: LOGINS[e] })) };
        if (sql.includes('FOR UPDATE')) return { rows: args[0] in LOGINS ? [{ is_active: LOGINS[args[0]] }] : [] };
        if (sql.includes('authorized_user_apps')) return { rows: ROLES[args[0]] ? [{ role: ROLES[args[0]] }] : [] };
        return { rows: [{ is_active: true }] };
    };
    db.pool.query = stub;
    db.pool.connect = async () => ({ query: stub, release: () => {} });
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

        // Excluded G/L accounts (provisional spend): part of a brand scope only. Out of that user's spend on every answer
        // (Spend vs sales reads these same answers), net sales untouched; users on all brands and admins see spend in full.
        const glOf = (r) => String(r.GLAccount).replace(/^0+(?=\d)/, '');
        const mineFull = full.filter((r) => !r.IsBudget && inScope(r) && r.GLAccount);
        const glPick = glOf(mineFull.sort((a, b) => b.CYYTDAmount - a.CYYTDAmount)[0]);
        assert.ok(cockpit.options.gls.some((o) => o.value === glPick && o.name));
        assert.equal((await call('PUT', '/access', 'adm@emamigroup.com', { email: 'all@emamigroup.com', scope: null, excludeGls: [glPick] })).status, 400, 'G/Ls need chosen brands');
        assert.equal((await call('PUT', '/access', 'adm@emamigroup.com', { email: 'adm@emamigroup.com', scope: null, excludeGls: [glPick] })).status, 400, 'not for admins');
        const scopeIn = { ranges: [pick], types: [typePick], note: 'test' };
        assert.equal((await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: scopeIn, excludeGls: ['12AB'] })).status, 400);
        const gs = await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: scopeIn, excludeGls: [glPick] });
        assert.equal(gs.status, 200); assert.deepEqual(gs.body.excludeGls, [glPick]);
        const noGl = (await call('GET', `/summary?${Q}`, 'brand@emamigroup.com')).body;
        const spendOf = (rows) => sum(rows.filter((r) => !r.IsBudget), 'CYYTDAmount');
        const glAmt = sum(mineFull.filter((r) => glOf(r) === glPick), 'CYYTDAmount');
        assert.ok(glAmt !== 0 && noGl.rows.every((r) => r.IsBudget || glOf(r) !== glPick || (r.CYYTDAmount === 0 && r.PYYTDAmount === 0)));
        assert.ok(near(spendOf(noGl.rows), spendOf(mine.rows) - glAmt, 1), 'summary without the G/L');
        assert.ok(near(noGl.meta.glExcluded.cy, glAmt, 1) && noGl.meta.glExcluded.gls[0] === glPick);
        assert.equal(sum(noGl.rows, 'OBYTDAmount') + sum(noGl.rows, 'RBYTDAmount'), sum(mine.rows, 'OBYTDAmount') + sum(mine.rows, 'RBYTDAmount'), 'budget kept');
        const dg = (await call('POST', '/detail', 'brand@emamigroup.com', { fy: '2026', periods: '1-6', keys })).body;
        assert.ok(dg.rows.every((l) => glOf(l) !== glPick));
        assert.ok(near(sum(dg.rows, 'CYYTDAmount'), spendOf(noGl.rows), 1));
        const tg = (await call('GET', `/trend?${Q}`, 'brand@emamigroup.com')).body.months;
        assert.ok(near(tg.reduce((a, m) => a + m.cy, 0), spendOf(noGl.rows), 1));
        const bg = (await call('GET', `/breakdown?${Q}`, 'brand@emamigroup.com')).body;
        assert.ok(near(bg.reconciliation.summaryCy, spendOf(noGl.rows), 1) && near(bg.reconciliation.difference, 0, 1));
        assert.deepEqual((await call('GET', `/nsv?${Q}`, 'brand@emamigroup.com')).body.total, nMine.total, 'net sales untouched');
        assert.deepEqual((await call('GET', '/me', 'brand@emamigroup.com')).body.excludeGls, [glPick]);
        assert.deepEqual((await call('GET', `/access?${Q}`, 'adm@emamigroup.com')).body.users.find((u) => u.email === 'brand@emamigroup.com').excludeGls, [glPick]);
        // Others see spend including the provisions.
        const allNow = (await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body;
        assert.equal(allNow.rows.length, full.length); assert.equal(allNow.meta.glExcluded, null);
        assert.equal((await call('GET', `/summary?${Q}`, 'adm@emamigroup.com')).body.rows.length, full.length);
        // Saving the brands without sending excludeGls keeps them; clearing them gives the spend back.
        await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: scopeIn });
        assert.deepEqual((await call('GET', '/me', 'brand@emamigroup.com')).body.excludeGls, [glPick]);
        await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: scopeIn, excludeGls: [] });
        assert.ok(near(spendOf((await call('GET', `/summary?${Q}`, 'brand@emamigroup.com')).body.rows), spendOf(mine.rows), 0.1));

        // Excel template upload (POST /access/bulk): checked first, all or nothing, idempotent, audited.
        assert.equal((await call('POST', '/access/bulk', 'brand@emamigroup.com', { rows: [{ email: 'all@emamigroup.com' }], dryRun: true })).status, 403);
        const brandRow = { row: 5, email: 'brand@emamigroup.com', access: 'Chosen brands', ranges: pick, types: typePick, note: 'test' };
        const bad = (await call('POST', '/access/bulk', 'adm@emamigroup.com', { dryRun: false, fileName: 't.xlsx', rows: [
            brandRow,
            { row: 6, email: 'adm@emamigroup.com', access: 'Chosen brands', ranges: pick },
            { row: 7, email: 'nobody@emamigroup.com', access: 'All brands' },
            { row: 8, email: 'brand@emamigroup.com', access: 'All brands' },
            { row: 9, email: 'all@emamigroup.com', access: 'All brands', excludeGls: glPick },
        ] })).body;
        assert.deepEqual(bad.errors.map((e) => e.row), [6, 7, 8, 9], JSON.stringify(bad.errors));
        assert.equal(bad.saved, false);
        assert.equal((await call('GET', '/me', 'all@emamigroup.com')).body.scope, null, 'nothing saved on errors');
        const typeGt = typePick.replace(A.SEP, ' > ');
        const good = [brandRow, { row: 6, email: 'All@EmamiGroup.com', access: 'Chosen brands', ranges: [pick], types: `${typeGt}`, excludeGls: `${glPick} G/L name; `, note: 'bulk' }, { row: 7, email: 'adm@emamigroup.com', access: 'All brands' }];
        const check = (await call('POST', '/access/bulk', 'adm@emamigroup.com', { rows: good, dryRun: true })).body;
        assert.deepEqual(check.errors, []); assert.equal(check.saved, false);
        assert.deepEqual(check.results.map((x) => x.status), ['unchanged', 'new', 'unchanged']);
        assert.equal((await call('GET', '/me', 'all@emamigroup.com')).body.scope, null, 'the check saves nothing');
        const done = (await call('POST', '/access/bulk', 'adm@emamigroup.com', { rows: good, dryRun: false, fileName: 'access.xlsx' })).body;
        assert.equal(done.saved, true); assert.equal(done.counts.new, 1);
        const meAll = (await call('GET', '/me', 'all@emamigroup.com')).body;
        assert.deepEqual(meAll.scope.ranges, [pick]); assert.deepEqual(meAll.scope.types, [typePick]); assert.deepEqual(meAll.excludeGls, [glPick]);
        assert.ok((await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body.rows.every((r) => A.predicate(meAll.scope)(r)));
        const again = (await call('POST', '/access/bulk', 'adm@emamigroup.com', { rows: good, dryRun: false })).body;
        assert.equal(again.saved, false); assert.ok(again.results.every((x) => x.status === 'unchanged'), 'same file twice = no change');
        const back = (await call('POST', '/access/bulk', 'adm@emamigroup.com', { rows: [{ email: 'all@emamigroup.com', access: 'All brands' }], dryRun: false })).body;
        assert.equal(back.results[0].status, 'cleared'); assert.equal(back.saved, true);
        assert.equal((await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body.rows.length, full.length);
        assert.equal((await call('POST', '/access/bulk', 'adm@emamigroup.com', { rows: [] })).status, 400);
        assert.equal((await call('GET', '/audit', 'adm@emamigroup.com')).body.entries.filter((e) => e.action === 'access.bulk').length, 2);

        // Sales org filter narrows net sales and the company denominators alike.
        const org = nAll.salesOrgs[0].code;
        const nOrg = (await call('GET', `/nsv?${Q}&salesOrgs=${org}`, 'all@emamigroup.com')).body;
        assert.ok(near(nOrg.total.cy, nAll.salesOrgs[0].cy, 1) && near(nOrg.company.cy, nOrg.total.cy, 1));
        assert.equal(nOrg.salesOrgs.length, nAll.salesOrgs.length, 'the sales org list stays whole');

        // Product-wise authorization: products picked, category / family / type come with them (options carry them).
        const prodRow = full.find((r) => r.SerialNo && r.Product && r.ProductRange !== pick);
        const prodOpt = cockpit.options.products.find((o) => o.value === prodRow.Product.trim());
        assert.ok(prodOpt && prodOpt.range && prodOpt.category !== undefined && prodOpt.type !== undefined, 'each product brings its ITEM_CAT / PRD_RNG / PRD_TYP');
        const ps = await call('PUT', '/access', 'adm@emamigroup.com', { email: 'all@emamigroup.com', scope: { products: [prodRow.Product.toUpperCase()] }, excludeGls: [] });
        assert.equal(ps.status, 200); assert.deepEqual(ps.body.scope.products, [prodRow.Product.toUpperCase()]);
        assert.deepEqual((await call('GET', '/me', 'all@emamigroup.com')).body.scope.products, [prodRow.Product.toUpperCase()]);
        const pr = (await call('GET', `/summary?${Q}`, 'all@emamigroup.com')).body.rows;
        assert.ok(pr.length > 0 && pr.every((r) => r.Product.trim().toUpperCase() === prodRow.Product.trim().toUpperCase()), 'only that product');
        const pn = (await call('GET', `/nsv?${Q}`, 'all@emamigroup.com')).body;
        assert.ok(pn.keys.every((k) => String(k.Product).trim().toUpperCase() === prodRow.Product.trim().toUpperCase()), 'net sales: only that product');
        assert.equal((await call('PUT', '/access', 'adm@emamigroup.com', { email: 'all@emamigroup.com', scope: null })).status, 200);

        // Add a person from the cockpit: role User for this app only, scope saved in the same step.
        const addU = (body) => call('POST', '/access/users', 'adm@emamigroup.com', body);
        assert.equal((await call('POST', '/access/users', 'brand@emamigroup.com', { email: 'x@emamigroup.com', scope: null })).status, 403, 'admins only');
        assert.equal((await addU({ email: 'all@emamigroup.com', scope: null })).status, 400, 'already has the app');
        assert.match((await addU({ email: 'new.person@emamigroup.com', scope: { products: [prodRow.Product] } })).body.error, /First name/);
        assert.match((await addU({ email: 'someone@gmail.com', firstName: 'Some', scope: null })).body.error, /Admin Center/);
        assert.match((await addU({ email: 'gone@emamigroup.com', scope: null })).body.error, /deactivated/);
        assert.equal((await addU({ email: 'new.person@emamigroup.com', firstName: '<b>', scope: null })).status, 400, 'names checked');
        assert.equal(ROLES['new.person@emamigroup.com'], undefined, 'nothing given on errors');
        const added = await addU({ email: 'New.Person@EmamiGroup.com', firstName: 'New', lastName: 'Person', scope: { products: [prodRow.Product] }, excludeGls: [] });
        assert.equal(added.status, 200, JSON.stringify(added.body)); assert.equal(added.body.createdLogin, true);
        assert.equal(ROLES['new.person@emamigroup.com'], 'User'); assert.equal(LOGINS['new.person@emamigroup.com'], true);
        const np = (await call('GET', `/summary?${Q}`, 'new.person@emamigroup.com')).body.rows;
        assert.ok(np.length > 0 && np.every((r) => r.Product.trim().toUpperCase() === prodRow.Product.trim().toUpperCase()), 'the new user sees only the products given');
        const hl = await addU({ email: 'has.login@emamigroup.com', scope: null });
        assert.equal(hl.status, 200); assert.equal(hl.body.createdLogin, false); assert.equal(ROLES['has.login@emamigroup.com'], 'User');
        assert.equal((await call('GET', '/audit', 'adm@emamigroup.com')).body.entries.filter((e) => e.action === 'access.user.add').length, 2);

        // The Excel upload adds people too, when the row says the access; an Admin is never made here.
        const bulkAdd = (rowsIn, dryRun) => call('POST', '/access/bulk', 'adm@emamigroup.com', { rows: rowsIn, dryRun });
        const noAccess = (await bulkAdd([{ row: 5, email: 'bulk.one@emamigroup.com', products: prodRow.Product, firstName: 'Bulk' }], true)).body;
        assert.match(noAccess.errors[0].message, /say the Access/);
        const bulkRows = [{ row: 5, email: 'bulk.one@emamigroup.com', access: 'Chosen products', products: prodRow.Product, firstName: 'Bulk', lastName: 'One' }, { row: 6, email: 'outsider@gmail.com', access: 'All products' }];
        assert.deepEqual((await bulkAdd(bulkRows, true)).body.errors.map((e) => e.row), [6]);
        const bk = (await bulkAdd(bulkRows.slice(0, 1), true)).body;
        assert.deepEqual(bk.results.map((x) => x.status), ['added']); assert.equal(ROLES['bulk.one@emamigroup.com'], undefined, 'the check gives nothing');
        const bs = (await bulkAdd(bulkRows.slice(0, 1), false)).body;
        assert.equal(bs.saved, true); assert.equal(ROLES['bulk.one@emamigroup.com'], 'User');
        assert.deepEqual((await call('GET', '/me', 'bulk.one@emamigroup.com')).body.scope.products, [prodRow.Product]);
        assert.ok((await bulkAdd(bulkRows.slice(0, 1), false)).body.results.every((x) => x.status === 'unchanged'), 'same file twice = no change');

        // Clearing the scope gives every brand back at once; the change is audited.
        await call('PUT', '/access', 'adm@emamigroup.com', { email: 'brand@emamigroup.com', scope: null });
        assert.equal((await call('GET', `/summary?${Q}`, 'brand@emamigroup.com')).body.rows.length, full.length);
        const audit = (await call('GET', '/audit', 'adm@emamigroup.com')).body.entries;
        assert.equal(audit.filter((e) => e.action === 'access.save').length, 7);
    } finally {
        server.close();
        db.pool.query = realQuery; db.pool.connect = realConnect;
    }
});
const near = (a, b, tol = 0.1) => Math.abs(a - b) < tol;
