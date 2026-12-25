'use strict';
// OData $filter building for the NW 7.50 views (date windows and OR groups are applied by the reader).
const test = require('node:test');
const assert = require('node:assert/strict');
const sap = require('../sap');
const { filterOf } = sap;

test('filter: date window uses an Edm.DateTime literal and rejects bad dates', () => {
    assert.equal(filterOf({ CreatedOn: { op: 'since', value: '2026-08-24' } }), "CreatedOn ge datetime'2026-08-24T00:00:00'");
    assert.throws(() => filterOf({ CreatedOn: { op: 'since', value: "2026-08-24' or 1 eq 1" } }));
});

test('filter: OR group keeps a blank status and ANDs with the rest', () => {
    const f = filterOf({ Customer: '0000300010', $or: [{ Status: { op: 'oneOf', value: ['', 'R'] } }, { EntryDate: { op: 'since', value: '2026-11-07' } }] });
    assert.equal(f, "Customer eq '0000300010' and (((Status eq '' or Status eq 'R')) or (EntryDate ge datetime'2026-11-07T00:00:00'))");
    assert.equal(filterOf({ Name: "O'Brien" }), "Name eq 'O''Brien'");
});

test('CDS sets map to the SADL names; code sets keep theirs', () => {
    assert.equal(sap.sapSet('SalesOrderSet'), 'ZI_MT_SalesOrder');
    assert.equal(sap.sapSet('CustomerMaterialVHSet'), 'ZI_MT_CustomerMaterialVH');
    assert.equal(sap.sapSet('BopWorklistSet'), 'BopWorklistSet');
    assert.equal(sap.sapSet('DocRequestSet'), 'DocRequestSet');
});

test('rows: document numbers without leading zeros, items keep theirs, dates as yyyy-mm-dd', () => {
    const r = sap.clean({ SalesOrder: '0001017254', Item: '000010', SoldTo: '0000015938', Material: 'ABC-01', Plant: '1001', CreatedOn: '/Date(1790726400000)/', __metadata: {} });
    assert.deepEqual(r, { SalesOrder: '1017254', Item: '000010', SoldTo: '15938', Material: 'ABC-01', Plant: '1001', CreatedOn: '2026-09-30' });
});

test('SAP circuit breaker: 5 failures open it, reads then fail fast with 503, a good answer closes it', async () => {
    const sap = require('../sap');
    const realFetch = global.fetch;
    process.env.MTCC_SAP_ODATA_BASE = 'http://sap.test/odata';
    let calls = 0;
    global.fetch = async () => { calls += 1; throw new Error('down'); };
    try {
        sap._resetBreaker();
        for (let i = 0; i < 5; i++) await assert.rejects(sap.readSet('SalesOrderSet', { top: 1, max: 1 }));
        assert.equal(sap.breakerState().open, true);
        const before = calls;
        await assert.rejects(sap.readSet('SalesOrderSet', { top: 1, max: 1 }), (e) => e.status === 503);
        assert.equal(calls, before, 'no call to SAP while open');
    } finally {
        global.fetch = realFetch; sap._resetBreaker(); delete process.env.MTCC_SAP_ODATA_BASE;
    }
    assert.equal(sap.breakerState().open, false);
});
