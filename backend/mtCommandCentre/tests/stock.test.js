// Finished goods stock + material ledger (T form): shaping rules. Run: node --test backend/mtCommandCentre/tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../stock');

const row = (o) => ({ Plant: 'DP15', StorageLocation: 'FG01', Material: '400001', Batch: 'B1', MaterialType: 'FERT', Unrestricted: 100, QualityInspection: 0, Blocked: 0, Restricted: 0, InTransfer: 0, ReturnsBlocked: 0,
    OpenDeliveryQty: 0, DeliveryCount: 0, ManufactureDate: '2026-01-01', ExpiryDate: '2027-01-01', PriceControl: 'V', MovingPrice: 10, StandardPrice: 0, PriceUnit: 1, CaseNumerator: 24, CaseDenominator: 1, MinShelfLife: 0, ...o });

test('stock: shelf life, expiry band, cases, value and free to sell', () => {
    const s = S.shapeStock({ stock: [row({ Unrestricted: 240, QualityInspection: 24, OpenDeliveryQty: 48 }), row({ Batch: 'B2', Unrestricted: 0, Blocked: 12, ExpiryDate: '2026-12-01' })],
        orders: [{ Plant: 'DP15', Material: '400001', OpenOrderQty: 100, ConfirmedOrderQty: 72, OrderCount: 2 }],
        mrps: [{ Material: '400001', Batch: 'B1', ConditionType: 'ZMRP', ValidFrom: '2026-01-01', ValidTo: null, Mrp: 50 }, { Material: '400001', Batch: 'B1', ConditionType: 'ZNMR', ValidFrom: '2026-06-01', ValidTo: null, Mrp: 55 }] }, '2026-07-02');
    const [b1, b2] = s.rows;
    assert.equal(b1.total, 264);
    assert.equal(b1.cases, 11);
    assert.equal(b1.value, 2640);
    assert.equal(b1.daysToExpiry, 183);
    assert.equal(b1.shelfLifePct, 50);
    assert.equal(b1.expiryBand, 'OK');
    assert.equal(b1.mrp, 55, 'new MRP (ZNMR) wins');
    assert.equal(b1.availableInBatch, 192);
    assert.equal(b2.expiryBand, 'D180');
    const m = s.materials[0];
    assert.equal(m.batches, 2);
    assert.equal(m.freeToSell, 240 - 48 - 72);
    assert.equal(s.totals.blocked, 12);
});

test('stock: scheme material (FRT2) is marked, expired batch counted', () => {
    const s = S.shapeStock({ stock: [row({ MaterialType: 'FRT2', ExpiryDate: '2026-06-01' })] }, '2026-07-02');
    assert.equal(s.rows[0].scheme, true);
    assert.equal(s.rows[0].expiryBand, 'EXPIRED');
    assert.equal(s.materials[0].expired, 100);
});

const mv = (o) => ({ MaterialDoc: '49001', DocYear: '2026', DocItem: '0001', PostingDate: '2026-05-10', Plant: 'DP15', StorageLocation: 'FG01', Material: '400001', Batch: 'B1', MovementType: '101', MovementText: 'GR', DebitCredit: 'S', Quantity: 100, Amount: 1000, ...o });

test('ledger: opening worked back from today, T sides agree, custom 9xx and material-to-material counted by debit/credit', () => {
    const moves = [
        mv({ MaterialDoc: '1', PostingDate: '2026-04-05', MovementType: '101', DebitCredit: 'S', Quantity: 500 }),
        mv({ MaterialDoc: '2', PostingDate: '2026-04-20', MovementType: '601', DebitCredit: 'H', Quantity: 200 }),
        mv({ MaterialDoc: '3', PostingDate: '2026-05-01', MovementType: '309', DebitCredit: 'S', Quantity: 30, CounterMaterial: '400002' }),
        mv({ MaterialDoc: '4', PostingDate: '2026-05-02', MovementType: '931', MovementText: '', DebitCredit: 'H', Quantity: 10 }),
        mv({ MaterialDoc: '5', PostingDate: '2026-05-03', MovementType: '702', DebitCredit: 'H', Quantity: 5, PhysInvDoc: '100009270' }),
        mv({ MaterialDoc: '6', PostingDate: '2026-07-01', MovementType: '601', DebitCredit: 'H', Quantity: 50 }), // after the period
    ];
    const l = S.shapeLedger({ plant: 'DP15', material: '400001', current: 1000, moves }, { from: '2026-04-01', to: '2026-06-30' });
    assert.equal(l.closing, 1050, 'closing = today + issues after the period');
    assert.equal(l.receipts, 530);
    assert.equal(l.issues, 215);
    assert.equal(l.opening, 1050 - 530 + 215);
    assert.equal(l.totals.balanced, true);
    assert.deepEqual(l.customTypes, ['931']);
    assert.equal(l.credit.find((x) => x.movementType === '931').group, 'Emami movement type');
    assert.equal(l.debit.find((x) => x.movementType === '309').counterMaterial, '400002');
    assert.equal(l.credit.find((x) => x.movementType === '702').group, 'Physical inventory difference');
    assert.equal(l.statement.at(-1).balance, l.closing);
});

test('ledger: moves inside the plant that net to zero are hidden unless asked, totals unchanged', () => {
    const moves = [mv({ MaterialDoc: '7', DocItem: '0001', MovementType: '311', DebitCredit: 'H', Quantity: 40 }), mv({ MaterialDoc: '7', DocItem: '0002', StorageLocation: 'FG02', MovementType: '311', DebitCredit: 'S', Quantity: 40 })];
    const hidden = S.shapeLedger({ plant: 'DP15', material: '400001', current: 100, moves }, { from: '2026-04-01', to: '2026-12-31' });
    const shown = S.shapeLedger({ plant: 'DP15', material: '400001', current: 100, moves, showInternal: true }, { from: '2026-04-01', to: '2026-12-31' });
    assert.equal(hidden.internalHidden, 2);
    assert.equal(hidden.statement.length, 0);
    assert.equal(shown.statement.length, 2);
    assert.equal(hidden.closing, shown.closing);
    assert.equal(hidden.opening, shown.opening);
});

test('batch list: server sort asc / desc, blanks last, unknown column ignored', () => {
    const rows = [{ materialText: 'B', daysToExpiry: 5 }, { materialText: 'A10', daysToExpiry: null }, { materialText: 'A2', daysToExpiry: 40 }]
        .map((r) => ({ material: 'X', batch: '', restricted: 0, inTransfer: 0, returnsBlocked: 0, quality: 0, blocked: 0, openDelivery: 0, ...r }));
    assert.deepEqual(S.pageBatches(rows, { sort: 'material' }).rows.map((r) => r.materialText), ['A2', 'A10', 'B']);
    assert.deepEqual(S.pageBatches(rows, { sort: 'daysToExpiry', dir: 'desc' }).rows.map((r) => r.daysToExpiry), [40, 5, null]);
    assert.deepEqual(S.pageBatches(rows, { sort: 'constructor' }).rows.map((r) => r.materialText), ['B', 'A10', 'A2']);
});
