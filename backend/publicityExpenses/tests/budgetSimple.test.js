// Simple budget template (2026-12-21): sheets per budget head, brand names, Rs crore -> budget lines via the brand-name
// list. No database, no SAP: in-memory store, mock data, stubbed access check. Run: node --test backend/publicityExpenses/tests/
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
const BS = require('../budgetSimple');
const { resetMemoryStore } = require('../store');
const router = require('..');

const ROLES = { 'user@emamigroup.com': 'User', 'admin@emamigroup.com': 'Admin' };
const stubAccess = async (sql, args) => (sql.includes('authorized_user_apps') ? { rows: ROLES[args[0]] ? [{ role: ROLES[args[0]] }] : [] } : { rows: [{ is_active: true }] });
const token = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET);
const M = (...v) => [...v, ...Array(12 - v.length).fill('')];

test('brand-name list: cleaned, total rows have no key, duplicates and bad keys refused', () => {
    const ok = BS.validateBrands([{ name: ' NRO ', key: '1.01.01.01' }, { name: 'NR  RANGE', ignore: true }, { name: 'New launch' }, { name: '' }]);
    assert.deepEqual(ok.entries.map((e) => [e.name, e.key, e.ignore]), [['NRO', '1.01.01.01', false], ['NR RANGE', '', true], ['New launch', '', false]]);
    assert.match(BS.validateBrands([{ name: 'NRO', key: 'A' }, { name: 'nro', key: 'B' }]).errors[0].message, /twice/);
    assert.match(BS.validateBrands([{ name: 'X', key: '<script>' }]).errors[0].message, /not allowed/);
    assert.match(BS.validateBrands([{ name: 'X', key: 'K1', ignore: true }]).errors[0].message, /total row/);
    assert.deepEqual(BS.validateBrands([{ name: 'A', key: 'K', sheets: 'ATL; visibility ecom, PL' }]).entries[0].sheets, ['ATL', 'Visibility E-com']);
    const t = BS.simpleTemplate([{ name: 'A', key: 'K', sheets: ['ATL'] }, { name: 'B', key: 'L', sheets: [] }, { name: 'T', ignore: true }],
        [{ reportingKey: 'K', headerGroup: 'BTL', months: Array(12).fill(1), labels: { sheet: 'BTL Others', name: 'A' } }]);
    const names = (sh) => t.sheets.find((x) => x.sheet === sh).rows.map((r) => r.name);
    assert.deepEqual(names('ATL'), ['A', 'B']);
    assert.deepEqual(names('Model'), ['B'], 'a brand is on its own sheets only; blank = every sheet; total rows never');
    assert.deepEqual(names('BTL Others'), ['B', 'A'], 'uploaded on another sheet: shown there too');
    assert.equal(BS.sheetOf('visibility ecom').sheet, 'Visibility E-com');
    assert.equal(BS.sheetOf('MODEL').header, 'MODELLING');
    assert.equal(BS.sheetOf('Start here'), null);
});

test('simple rows -> budget lines: sheet = header, name = key, totals skipped, unlinked names listed with their amount', () => {
    const brands = [{ name: 'NRO', key: 'K1' }, { name: 'NR RANGE', key: '', ignore: true }, { name: 'NR Super Strong', key: '' }];
    const t = BS.toUploadRows([
        { row: 3, sheet: 'ATL', name: 'nro', months: M(7, 8) },
        { row: 4, sheet: 'ATL', name: 'NR RANGE', months: M(15) },
        { row: 5, sheet: 'ATL', name: 'NR Super Strong', months: M(0.2) },
        { row: 6, sheet: 'ATL', name: 'Brand never seen', months: M(1) },
        { row: 7, sheet: 'ATL', name: 'Empty new row', months: M() },
        { row: 3, sheet: 'BTL Research', name: 'NRO', months: M(0.5) },
        { row: 3, sheet: 'PL', name: 'NRO', months: M(1) },
    ], brands, 2026);
    assert.equal(t.rows.length, 2);
    assert.deepEqual(t.rows.map((r) => [r.key, r.header, r.part]), [['K1', 'ATL', 'ATL|NRO'], ['K1', 'BTL', 'BTL Research|NRO']]);
    assert.equal(t.ignored, 1);
    assert.deepEqual(t.unlinked.map((u) => [u.name, u.total, u.known]), [['NR Super Strong', 0.2, true], ['Brand never seen', 1, false]]);
    assert.deepEqual(t.badSheets, ['PL']);
});

test('simple template routes: brand list (admin only), upload in crore shown in lakh, link once, template comes back as uploaded', async () => {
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
    try {
        assert.equal((await call('GET', '/budget/brands?fy=2026', U)).status, 403);
        assert.equal((await call('PUT', '/budget/brands', U, { entries: [] })).status, 403);
        const tpl = (await call('GET', '/budget/template?fy=2026&period=12&kind=OB', A)).body;
        const keys = [...new Set(tpl.lines.map((l) => l.key))].slice(0, 2);
        const info = (await call('GET', '/budget/brands?fy=2026', A)).body;
        assert.equal(info.sheets.length, 8);
        assert.ok(info.reportRows.length > 10 && info.reportRows.some((r) => r.key === keys[0]));

        const bad = (await call('PUT', '/budget/brands', A, { entries: [{ name: 'A', key: 'K' }, { name: 'a', key: 'K' }] })).body;
        assert.equal(bad.saved, false); assert.equal(bad.errorCount, 1);
        const saved = (await call('PUT', '/budget/brands', A, { entries: [{ name: 'Brand One', key: keys[0] }, { name: 'BRAND ONE RANGE', ignore: true }, { name: 'Brand Two' }] })).body;
        assert.deepEqual([saved.saved, saved.count, saved.linked, saved.ignored], [true, 3, 1, 1]);

        const rows = [
            { row: 3, sheet: 'ATL', name: 'Brand One', months: M(1, 2) },               // 3 crore
            { row: 3, sheet: 'BTL Research', name: 'Brand One', months: M(0.25) },      // same key + header BTL as below
            { row: 3, sheet: 'BTL Others', name: 'Brand One', months: M(0.75) },
            { row: 4, sheet: 'ATL', name: 'BRAND ONE RANGE', months: M(3) },            // total row: skipped
            { row: 5, sheet: 'ATL', name: 'Brand Two', months: M(0.5) },                // not linked yet
        ];
        const dry = (await call('POST', '/budget/upload', A, { fy: 2026, kind: 'OB', unit: 'lakh', layout: 'simple', rows, dryRun: true })).body;
        assert.equal(dry.errorCount, 0);
        assert.equal(dry.totals.total, 4e7, '3 + 0.25 + 0.75 crore, unit forced to crore');
        assert.equal(dry.totals.byHeader.ATL, 3e7); assert.equal(dry.totals.byHeader.BTL, 1e7);
        assert.deepEqual(dry.unlinked.map((u) => [u.sheet, u.name, u.total]), [['ATL', 'Brand Two', 0.5]]);
        assert.ok(dry.warnings.some((w) => /total row/.test(w.message)) && dry.warnings.some((w) => /NOT loaded/.test(w.message)));

        // Link once from the check (merge), check again: everything loads.
        const linked = (await call('PUT', '/budget/brands', A, { mode: 'merge', entries: [{ name: 'Brand Two', key: keys[1], sheets: ['ATL'] }] })).body;
        assert.deepEqual([linked.count, linked.linked], [3, 2]);
        const up = (await call('POST', '/budget/upload', A, { fy: 2026, kind: 'OB', unit: 'crore', layout: 'simple', rows, fileName: 'simple.xlsx' })).body;
        assert.equal(up.errorCount, 0); assert.equal(up.unlinked.length, 0); assert.equal(up.saved.total, 4.5e7);
        const sum = (await call('GET', '/summary?fy=2026&period=12', U)).body.rows;
        const ob = sum.filter((r) => r.ReportingKey === keys[0] && r.HeaderGroup === 'BTL').reduce((a, r) => a + r.OBAnnualAmount, 0);
        assert.equal(ob, 1e7, 'BTL Research + BTL Others added up on the screens');

        const back = (await call('GET', '/budget/simple?fy=2026&kind=OB', A)).body;
        assert.equal(back.version, 1); assert.equal(back.unplaced, 0); assert.equal(back.brandCount, 2);
        const row = (sheet, name) => back.sheets.find((s) => s.sheet === sheet).rows.find((r) => r.name === name);
        assert.deepEqual(row('ATL', 'Brand One').months.slice(0, 2), [1e7, 2e7]);
        assert.equal(row('BTL Research', 'Brand One').months[0], 0.25e7);
        assert.equal(row('BTL Others', 'Brand One').months[0], 0.75e7);
        assert.equal(row('ATL', 'Brand Two').months[0], 0.5e7);
        assert.ok(!back.sheets[0].rows.some((r) => r.name === 'BRAND ONE RANGE'), 'total rows are not in the template');
        assert.ok(!back.sheets.find((x) => x.sheet === 'Model').rows.some((r) => r.name === 'Brand Two'), 'linked from the ATL sheet: on ATL only');

        const codeTpl = (await call('GET', '/budget/template?fy=2026&period=12&kind=OB', A)).body.lines.find((l) => l.key === keys[0] && l.header === 'BTL');
        assert.equal(codeTpl.annual, 1e7, 'code-based template adds BTL Research + BTL Others up');
        const log = (await call('GET', '/audit', A)).body.entries;
        assert.equal(log.filter((e) => e.action === 'budget.brands.save').length, 2);

        // A team uploads only its own sheet: the other sheets of the active version are kept (not wiped).
        const atlOnly = (await call('POST', '/budget/upload', A, { fy: 2026, kind: 'OB', unit: 'crore', layout: 'simple', rows: [{ row: 3, sheet: 'ATL', name: 'Brand One', months: M(5) }], fileName: 'atl-team.xlsx' })).body;
        assert.equal(atlOnly.errorCount, 0);
        assert.ok(atlOnly.warnings.some((w) => /Kept from the active OB v1/.test(w.message) && /BTL Research/.test(w.message)));
        assert.equal(atlOnly.saved.version, 2);
        assert.equal(atlOnly.saved.total, 5e7 + 1e7, 'new ATL 5 crore + kept BTL 1 crore (ATL "Brand Two" replaced: not in the ATL-only file)');
        const back2 = (await call('GET', '/budget/simple?fy=2026&kind=OB', A)).body;
        const row2 = (sheet, name) => back2.sheets.find((x) => x.sheet === sheet).rows.find((r) => r.name === name);
        assert.equal(row2('ATL', 'Brand One').months[0], 5e7);
        assert.equal(row2('ATL', 'Brand Two').months[0], 0, 'the ATL sheet is replaced as a whole');
        assert.equal(row2('BTL Others', 'Brand One').months[0], 0.75e7, 'other teams\' sheets kept');
    } finally {
        server.close();
        db.pool.query = realQuery;
    }
});

test('negative amounts are made positive and listed; a new product loads as its own row and moves to SAP when linked', async () => {
    const t = BS.toUploadRows([{ row: 3, sheet: 'BTL Others', name: 'Vapourising Rub', months: M(0.0542, -0.0208, '-0.01') }], [{ name: 'Vapourising Rub', key: 'K' }], 2026);
    assert.deepEqual(t.rows[0].months.slice(0, 3), [0.0542, 0.0208, 0.01]);
    assert.deepEqual(t.madePositive, [{ sheet: 'BTL Others', name: 'Vapourising Rub', months: ['May', 'Jun'] }]);
    const nv = BS.validateBrands([{ name: 'NR Super Strong', newProduct: true }, { name: 'NR Super-Strong!', newProduct: true }, { name: 'X', key: 'NEW-NR-SUPER-STRONG-3' }], ['NEW-NR-SUPER-STRONG-2']);
    assert.deepEqual(nv.entries.map((e) => e.key), ['NEW-NR-SUPER-STRONG', 'NEW-NR-SUPER-STRONG-4', 'NEW-NR-SUPER-STRONG-3'], 'unique placeholder keys');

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
    try {
        const tpl = (await call('GET', '/budget/template?fy=2026&period=12&kind=OB', A)).body;
        const [k1, k2] = [...new Set(tpl.lines.map((l) => l.key))];
        await call('PUT', '/budget/brands', A, { entries: [{ name: 'Old Brand', key: k1 }, { name: 'NR Super Strong', newProduct: true }] });
        const up = (await call('POST', '/budget/upload', A, { fy: 2026, kind: 'OB', layout: 'simple', fileName: 'f.xlsx', rows: [
            { row: 3, sheet: 'ATL', name: 'Old Brand', months: M(1, -0.5) },
            { row: 4, sheet: 'ATL', name: 'NR Super Strong', months: M(0.4) },
        ] })).body;
        assert.equal(up.errorCount, 0);
        assert.equal(up.saved.total, 1.9e7, '1 + |-0.5| + 0.4 crore');
        assert.ok(up.warnings.some((w) => /Negative amounts made positive: ATL, Old Brand \(May\)/.test(w.message)));
        const rows = (await call('GET', '/summary?fy=2026&period=12', U)).body.rows;
        const nr = rows.filter((r) => r.ReportingKey === 'NEW-NR-SUPER-STRONG');
        assert.equal(nr.reduce((a, r) => a + r.OBAnnualAmount, 0), 0.4e7, 'new product: its own budget row');
        assert.ok(nr.every((r) => r.ItemCategory === BS.NEW_CATEGORY && r.Product === 'NR Super Strong'));

        // SAP now has it: change the link on screen -> the dry run shows what moves, the save makes a new version.
        const list = (await call('GET', '/budget/brands?fy=2026', A)).body.entries;
        const edited = list.map((e) => (e.name === 'NR Super Strong' ? { ...e, key: k2 } : e));
        const dry = (await call('PUT', '/budget/brands', A, { entries: edited, dryRun: true })).body;
        assert.deepEqual(dry.moves, [{ fy: 2026, kind: 'OB', version: 1, lines: 1, amount: 0.4e7 }]);
        const saved = (await call('PUT', '/budget/brands', A, { entries: edited })).body;
        assert.deepEqual(saved.created, [{ fy: 2026, kind: 'OB', version: 2 }]);
        const after = (await call('GET', '/summary?fy=2026&period=12', U)).body.rows;
        assert.equal(after.filter((r) => r.ReportingKey === 'NEW-NR-SUPER-STRONG').length, 0);
        assert.equal(after.filter((r) => r.ReportingKey === k2).reduce((a, r) => a + r.OBAnnualAmount, 0), 0.4e7, 'moved to the SAP row (uploaded OB replaces the mock budget)');
        assert.ok(!after.filter((r) => r.ReportingKey === k2).some((r) => r.ItemCategory === BS.NEW_CATEGORY), 'SAP names, not the new-product label');
        const back = (await call('GET', '/budget/simple?fy=2026&kind=OB', A)).body;
        assert.equal(back.sheets[0].rows.find((r) => r.name === 'NR Super Strong').months[0], 0.4e7, 'template unchanged for the team');
        const log = (await call('GET', '/audit', A)).body.entries;
        assert.ok(log.some((e) => e.action === 'budget.relink'));
        assert.equal((await call('PUT', '/budget/brands', A, { entries: edited, moveBudget: false, dryRun: true })).body.moves.length, 0);
    } finally {
        server.close();
        db.pool.query = realQuery;
    }
});

test('Film sheet (also spelt "Flim") is the FILM PROD report header (user 2026-12-24)', () => {
    const BS = require('../budgetSimple');
    assert.equal(BS.sheetOf('Flim').sheet, 'Film');
    assert.equal(BS.sheetOf('FILM PROD').header, 'FILM PROD');
    const t = BS.toUploadRows([{ row: 3, sheet: 'Flim', name: 'NRO', months: [2] }], [{ name: 'NRO', key: '1.01.01.01' }], 2026);
    assert.deepEqual([t.rows.length, t.rows[0].header, t.rows[0].labels.sheet, t.badSheets.length], [1, 'FILM PROD', 'Film', 0]);
});
