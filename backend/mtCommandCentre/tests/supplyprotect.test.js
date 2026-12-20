const test = require('node:test');
const assert = require('node:assert');
const SP = require('../supplyprotect');

const obj = (mode = 'ENFORCE') => ({ id: 'o1', material: '10001234', plant: '1001', bucket: 'WEEK', mode, validFrom: '2026-12-01', validTo: '2027-01-31', groups: [
    { id: 'g1', name: 'Key accounts', priority: 1, qty: 300, match: { customerGroup: ['Z1'] } },
    { id: 'g2', name: 'Regional chains', priority: 2, qty: 200, match: { customerGroup: ['Z2'] }, byBucket: { '2026-12-28': 50 } }] });
const req = (extra) => ({ material: '10001234', plant: '1001', qty: 400, requestedDate: '2026-12-23', ...extra });
const today = '2026-12-21';

test('supply protection: unprotected demand leaves every group untouched', () => {
    const r = SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z9' }), free: 1000, today });
    assert.equal(r.held, 500); assert.equal(r.confirmable, 400 > 500 ? 0 : 400); // 1000 free - 500 protected = 500 >= 400
    const r2 = SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z9' }), free: 600, today });
    assert.equal(r2.confirmable, 100);
    assert.deepEqual(r2.holders.map((h) => h.name), ['Key accounts', 'Regional chains']);
});

test('supply protection: a higher group may use lower protection, a lower group must respect higher', () => {
    assert.equal(SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z1' }), free: 400, today }).confirmable, 400);  // priority 1 ignores group 2
    const low = SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z2' }), free: 400, today });
    assert.equal(low.confirmable, 100); assert.equal(low.group, 'Regional chains');                                              // keeps 300 for key accounts
});

test('supply protection: consumption by confirmed orders, own bucket only; cancelling gives it back', () => {
    const lines = [{ ref: 'A/10', customerGroup: 'Z1', material: '10001234', plant: '1001', requestedDate: '2026-12-22', qty: 250 },
        { ref: 'B/10', customerGroup: 'Z1', material: '10001234', plant: '1001', requestedDate: '2026-12-30', qty: 300 }];    // next week: not this bucket
    const r = SP.check({ objects: [obj()], lines, req: req({ customerGroup: 'Z9' }), free: 600, today });
    assert.equal(r.held, 50 + 200); assert.equal(r.confirmable, 350);
    assert.equal(SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z9' }), free: 600, today }).confirmable, 100); // order gone: protection back
});

test('supply protection: per-bucket override, expired buckets, log mode, other materials', () => {
    const nextWeek = SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z9', requestedDate: '2026-12-29' }), free: 600, today });
    assert.equal(nextWeek.held, 350);                                                       // 300 + override 50
    assert.equal(SP.check({ objects: [obj()], lines: [], req: req({ customerGroup: 'Z9', requestedDate: '2026-12-10' }), free: 600, today }).held, 0); // past bucket
    const log = SP.check({ objects: [obj('LOG')], lines: [], req: req({ customerGroup: 'Z9' }), free: 600, today });
    assert.equal(log.confirmable, 400); assert.equal(log.wouldConfirm, 100); assert.equal(log.enforce, false);
    assert.equal(SP.check({ objects: [obj()], lines: [], req: req({ material: '99', customerGroup: 'Z9' }), free: 600, today }).object, null);
    assert.equal(SP.bucketOf('2026-12-23', 'WEEK'), '2026-12-21'); assert.equal(SP.bucketOf('2026-12-23', 'MONTH'), '2026-12-01');
});

test('supply protection: validation and overview alerts', () => {
    assert.throws(() => SP.validate({ material: '10001234', plant: '1001', groups: [{ name: 'X', qty: 5, match: {} }] }, () => 'id'), /at least one/);
    assert.throws(() => SP.validate({ material: '10001234', plant: '1001', bucket: 'WEEK', groups: [{ name: 'X', qty: 5, match: { soldTo: ['300010'] }, byBucket: { '2026-12-23': 5 } }] }, () => 'id'), /not the start/);
    const v = SP.validate({ material: '0010001234', plant: '1001', groups: [{ name: 'A', qty: 5, match: { soldTo: ['0000300010'] } }, { name: 'B', qty: 1, match: { salesOrg: ['EM01'] } }] }, () => 'id');
    assert.equal(v.material, '10001234'); assert.equal(v.mode, 'LOG'); assert.deepEqual(v.groups.map((g) => g.priority), [1, 2]); assert.equal(v.groups[0].match.soldTo[0], '300010');
    const ov = SP.overview({ objects: [obj()], lines: [{ customerGroup: 'Z1', material: '10001234', plant: '1001', requestedDate: '2026-12-22', qty: 300 }], today });
    assert.equal(ov[0].buckets[0].groups[0].remaining, 0);
    assert.match(ov[0].alerts[0].text, /used up/);
});

test('supply protection: the PO engine keeps protected stock for higher groups', () => {
    const B2B = require('../b2b');
    const line = { poItem: '00010', material: '10001234', plant: '1001', qty: 100, mrp: 0, netValue: 0 };
    const ctx = { today, rule: { ...B2B.DEFAULT_RULE, mrpCheck: false }, cust: { freshness: 0, transitDays: 0 }, batches: [{ batch: 'B1', mrp: 0, mfgDate: '2026-11-01', expiryDate: '2028-11-01', freeQty: 120 }],
        protect: (free) => SP.check({ objects: [obj()], lines: [], req: req({ qty: 100, customerGroup: 'Z2' }), free, today }) };
    const r = B2B.evaluateLine(line, ctx);
    assert.equal(r.outcome, 'ON_ORDER');
    assert.equal(r.protection.held, 100); assert.equal(r.protection.confirmable, 0);
    assert.match(r.warnings.join(' '), /kept for Key accounts/);
});

test('supply protection: backorder processing (BOP) cannot hand protected stock to a lower group', () => {
    const BOP = require('../bop');
    const seg = (name, g) => BOP.validateSegment({ name, groups: [[{ field: 'customerGroup', op: 'in', values: [g] }]], sort: [] });
    const segments = { A: seg('Regional', 'Z2'), B: seg('Key', 'Z1') };
    const variant = BOP.validateVariant({ name: 'Protection test', steps: [{ segmentId: 'A', strategy: 'WIN' }, { segmentId: 'B', strategy: 'GAIN' }], settings: {} }, new Set(['A', 'B']));
    const ln = (so, g, q) => ({ salesOrder: so, item: '000010', scheduleLine: '0001', plant: '2102', material: 'F1', materialText: 'M', soldTo: so, customerGroup: g, requestedQty: q, confirmedQty: 0,
        deliveredQty: 0, pickedQty: 0, requestedDate: '2026-12-22', confirmedDate: null, createdOn: '2026-12-17', unitPrice: 100, casePack: 1, etag: so });
    const prot = (mode) => ({ objects: [{ id: 'p', material: 'F1', plant: '2102', bucket: 'WEEK', mode, groups: [{ id: 'k', name: 'Key accounts', priority: 1, qty: 200, match: { customerGroup: ['Z1'] } }] }] });
    const run = (protection) => Object.fromEntries(BOP.runAllocation({ lines: [ln('R1', 'Z2', 300), ln('K1', 'Z1', 200)], supply: { '2102|F1': [{ bucket: 'TODAY', atpQty: 300 }] },
        variant, segments, keyDate: '2026-12-20', protection }).lines.map((l) => [l.salesOrder, l]));
    const none = run(undefined);
    assert.equal(none.R1.proposed, 300); assert.equal(none.K1.proposed, 0);          // without protection the regional chain takes it all
    const on = run(prot('ENFORCE'));
    assert.equal(on.R1.proposed, 100); assert.equal(on.K1.proposed, 200);            // 200 kept for key accounts, who then get it
    assert.match(on.R1.explanation, /kept for Key accounts 200/);
    const log = run(prot('LOG'));
    assert.equal(log.R1.proposed, 300); assert.match(log.R1.protection, /would be kept/);
});
