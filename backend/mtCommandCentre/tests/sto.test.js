'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../sto');

const row = (o) => ({ PurchaseOrder: '5500000001', Item: '00010', DocType: 'ZST', SupplyingPlant: 'DP15', ReceivingPlant: 'DP16', SupplyingState: 'WBL', ReceivingState: 'MRA',
    CreatedOn: '2026-12-01', CreatedBy: 'U1', Material: '400000001', MaterialText: 'X', Quantity: '100', Uom: 'PC', NetValue: '60000', Currency: 'INR', DeletionFlag: '',
    DeliveryCompleted: false, DeliveryDate: '2026-12-03', IssuedQty: '0', ReceivedQty: '0', Delivery: '', GiDoc: '', GiDate: null, GrDoc: '', GrDate: null, BillingDoc: '',
    Irn: '', EwayBill: '000000000000', EwbValidTo: null, Route: 'R1', TransitTime: '4', Distance: '1352', DistanceUnit: 'KM', ...o });

test('STO: open order, inter-state, e-way bill needed, zeros are no document', () => {
    const [t] = S.shapeStos([row({})], '2026-12-23');
    assert.equal(t.status, 'OPEN');
    assert.equal(t.gstTreatment, 'TAX_INVOICE');
    assert.equal(t.ewayBill, null);
    assert.equal(t.ewbStatus, 'PENDING');
    assert.equal(t.leadTimeDays, 4);
    assert.equal(t.distanceKm, 1352);
    assert.equal(t.items[0].transferPrice, 600);
    assert.equal(t.steps[1].state, 'active');
});

test('STO: in transit and late, partial receipt, completed, deleted line ignored', () => {
    const gi = { Delivery: '0081000001', GiDoc: '4900000001', GiDate: '2026-12-10', IssuedQty: '100' };
    let [t] = S.shapeStos([row(gi)], '2026-12-23');
    assert.equal(t.status, 'IN_TRANSIT');
    assert.equal(t.dueDate, '2026-12-14');
    assert.equal(t.late, true);
    assert.equal(t.items[0].inTransit, 100);
    [t] = S.shapeStos([row({ ...gi, ReceivedQty: '40', GrDoc: '5000000001', GrDate: '2026-12-15' })], '2026-12-23');
    assert.equal(t.status, 'PARTIALLY_RECEIVED');
    assert.deepEqual(t.grDocs, ['5000000001']);
    [t] = S.shapeStos([row({ ...gi, ReceivedQty: '100' }), row({ Item: '00020', DeletionFlag: 'L' })], '2026-12-23');
    assert.equal(t.status, 'COMPLETED');
    assert.equal(t.items.length, 1);
    [t] = S.shapeStos([row({ DeletionFlag: 'L' })], '2026-12-23');
    assert.equal(t.status, 'DELETED');
});

test('STO: same state = delivery challan; a billing document still shows', () => {
    const [t] = S.shapeStos([row({ ReceivingState: 'WBL', Delivery: '81', GiDoc: '49', GiDate: '2026-12-20', BillingDoc: '4495111435' })], '2026-12-23');
    assert.equal(t.gstTreatment, 'DELIVERY_CHALLAN');
    assert.equal(t.ewbStatus, 'NOT_REQUIRED');
    assert.match(t.steps[3].detail, /4495111435/);
});

test('lanes: most used route wins, old lanes dropped', () => {
    const lanes = S.shapeLanes([
        { SupplyingPlant: 'DP15', ReceivingPlant: 'DP16', DocType: 'ZST', Route: 'A', SupplyingState: 'WBL', ReceivingState: 'MRA', TransitTime: '5', Distance: '1900', DistanceUnit: 'KM', LastUsed: '2026-12-01', OrderCount: 3 },
        { SupplyingPlant: 'DP15', ReceivingPlant: 'DP16', DocType: 'ZST', Route: 'B', SupplyingState: 'WBL', ReceivingState: 'MRA', TransitTime: '7', Distance: '2000', DistanceUnit: 'KM', LastUsed: '2026-11-01', OrderCount: 9 },
        { SupplyingPlant: '3P01', ReceivingPlant: '3P06', DocType: 'ZST', Route: '', SupplyingState: 'HCP', ReceivingState: 'HCP', TransitTime: '0', Distance: '0', DistanceUnit: '', LastUsed: '2018-03-27', OrderCount: 1 },
    ], '2026-12-23');
    assert.equal(lanes.length, 1);
    assert.equal(lanes[0].route, 'B');
    assert.equal(lanes[0].leadTimeDays, 7);
    assert.equal(lanes[0].gstTreatment, 'TAX_INVOICE');
});

test('STO closed short: delivery completed with less received = transit loss', () => {
    const [t] = S.shapeStos([row({ Delivery: '81', GiDoc: '49', GiDate: '2026-12-10', IssuedQty: '100', ReceivedQty: '96', DeliveryCompleted: true })], '2026-12-23');
    assert.equal(t.status, 'COMPLETED');
    assert.equal(t.transitLoss, 4);
    assert.equal(t.items[0].openQty, 0);
});
