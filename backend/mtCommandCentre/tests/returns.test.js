// Customer return with reference to an invoice (SAP: return order RE copied from the billing document, returns delivery
// + goods receipt 651, returns credit for what was received). Run: node --test backend/mtCommandCentre/tests/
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
            ...(method === 'POST' ? { 'Idempotency-Key': `ret-key-${++n}-${Date.now()}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        return { status: r.status, body: await r.json().catch(() => null) };
    };
    return { s, call };
}

test('GST credit note deadline: 30 November after the financial year of the invoice', () => {
    assert.equal(mock.gstCreditNoteBy('2026-03-31'), '2026-11-30');
    assert.equal(mock.gstCreditNoteBy('2026-04-01'), '2027-11-30');
    assert.equal(mock.gstCreditNoteBy('2026-12-22'), '2027-11-30');
});

test('return with reference to invoice: copy from invoice, no over-return, goods first, four-eyes, credit = received', async () => {
    mock.reset(); router._test.forget();
    const { s, call } = await server();
    try {
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'op@x.in', roles: ['operator'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin@x.in', roles: ['finance'], scope: {} });
        await call('PUT', '/admin/members', 'admin@x.in', { email: 'fin2@x.in', roles: ['finance'], scope: {} });
        const w = mock.world();
        const inv = w.billing.find((b) => b.billingType === 'ZBI1' && b.deliveries.length && !b.cancelled);

        // the invoice as a return reference: items, batch and price from the invoice
        const got = await call('GET', `/returns/invoice/${inv.billingDoc}`, 'fin@x.in');
        assert.equal(got.status, 200);
        const r = got.body.invoice;
        const l = r.lines[0];
        assert.equal(r.blocked, '');
        assert.ok(l.invoicedQty > 2 && l.returnableQty === l.invoicedQty && l.unitPrice > 0, JSON.stringify(l));
        assert.equal((await call('GET', '/returns/invoice/99999999', 'fin@x.in')).status, 404);

        const doc = (q, extra = {}) => ({ doc: { category: 'RETURN', salesOrg: r.salesOrg, distChannel: r.distChannel, division: r.division, soldTo: r.soldTo, orderReason: 'R01',
            referenceDoc: inv.billingDoc, items: [{ refItem: l.refItem, material: l.material, plant: l.plant, batch: l.batch, quantity: q, price: 1 }], ...extra } });
        // a return without its invoice is refused before SAP
        assert.equal((await call('POST', '/documents/create-memo', 'fin@x.in', doc(1, { referenceDoc: '' }))).status, 400);
        // more than invoiced is refused by SAP's check
        const over = await call('POST', '/documents/create-memo', 'fin@x.in', doc(l.invoicedQty + 1));
        assert.equal(over.body.result.ok, false);
        assert.match(over.body.result.messages[0].text, /can still be returned/);

        const made = await call('POST', '/documents/create-memo', 'fin@x.in', doc(2));
        assert.equal(made.body.result.ok, true, JSON.stringify(made.body));
        const so = made.body.result.salesOrder;
        let sd = (await call('GET', `/documents/sales/${so}`, 'fin@x.in')).body.document;
        assert.equal(sd.billingBlock, '08');
        assert.equal(sd.status, 'AWAITING_RETURN');
        assert.equal(sd.items[0].unitPrice, l.unitPrice, 'the price is the invoice price, not what the user typed');
        assert.equal(sd.items[0].batch, l.batch);
        assert.equal((await call('GET', `/returns/invoice/${inv.billingDoc}`, 'fin@x.in')).body.invoice.lines[0].returnedQty, 2);

        // the creator cannot approve the credit; a viewer cannot receive goods
        assert.equal((await call('POST', '/documents/change-so', 'fin@x.in', { doc: { salesOrder: so, billingBlock: '' } })).status, 403);
        assert.equal((await call('POST', '/documents/receive-return', 'view@x.in', { doc: { salesOrder: so, lines: [{ item: '10', qty: 1 }] } })).status, 403);
        assert.equal((await call('POST', '/documents/change-so', 'fin2@x.in', { doc: { salesOrder: so, billingBlock: '' } })).body.result.ok, true);

        // no credit before the goods are back
        const early = await call('POST', '/documents/bill-memo', 'fin2@x.in', { doc: { salesOrder: so } });
        assert.equal(early.body.result.ok, false);
        assert.match(early.body.result.messages[0].text, /No goods received/);

        // receive 1 of 2: more than open is refused; then credit only the received case
        const tooMany = await call('POST', '/documents/receive-return', 'op@x.in', { doc: { salesOrder: so, lines: [{ item: '10', qty: 3 }] } });
        assert.equal(tooMany.body.result.ok, false);
        const rec = await call('POST', '/documents/receive-return', 'op@x.in', { doc: { salesOrder: so, lines: [{ item: '10', qty: 1 }] } });
        assert.equal(rec.body.result.ok, true, JSON.stringify(rec.body));
        assert.ok(rec.body.result.delivery);
        const cr = await call('POST', '/documents/bill-memo', 'fin2@x.in', { doc: { salesOrder: so } });
        assert.equal(cr.body.result.ok, true);
        const credit = (await call('GET', `/documents/billing/${cr.body.result.billingDoc}`, 'fin@x.in')).body.document;
        assert.equal(credit.billingType, 'ZBRE');
        assert.equal(credit.netValue, -l.unitPrice);
        assert.equal(credit.reference, inv.billingDoc);

        // the rest comes back later and is credited separately; then the return is complete
        await call('POST', '/documents/receive-return', 'op@x.in', { doc: { salesOrder: so, lines: [{ item: '10', qty: 1 }] } });
        assert.equal((await call('POST', '/documents/bill-memo', 'fin2@x.in', { doc: { salesOrder: so } })).body.result.ok, true);
        sd = (await call('GET', `/documents/sales/${so}`, 'fin@x.in')).body.document;
        assert.equal(sd.status, 'CREDITED');
        assert.equal(sd.invoices.length, 2);
        assert.equal(sd.returnDeliveries.length, 2);
        // the invoice shows the return made against it
        const back = (await call('GET', `/documents/billing/${inv.billingDoc}`, 'fin@x.in')).body.document;
        assert.equal(back.returns[0].salesOrder, so);
    } finally { s.close(); }
});
