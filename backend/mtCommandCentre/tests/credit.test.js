/* Credit exposure shown before a credit block is released: its parts add up, and they match the screens they come from. */
process.env.MTCC_STORE = 'memory';
const test = require('node:test');
const assert = require('node:assert/strict');
const CREDIT = require('../credit');
const mock = require('../mock');

const src = (customer) => ({ limit: mock.creditLimit(customer), orders: mock.orders(), deliveries: mock.deliveries(), openItems: mock.openItems(), today: new Date().toISOString().slice(0, 10) });

test('exposure = receivables + delivered not billed + ordered not delivered; headroom = limit - exposure', () => {
    for (const c of ['300010', '300020', '300030', '300040', '300050', '300060', '300070', '300080']) {
        const e = CREDIT.exposure(c, src(c));
        const t = e.totals;
        assert.equal(t.exposure, t.receivables + t.deliveries + t.orders, c);
        assert.equal(t.orders, e.openOrders.reduce((a, o) => a + o.openValue, 0), c);
        assert.equal(t.deliveries, e.openDeliveries.reduce((a, d) => a + d.value, 0), c);
        assert.ok(Math.abs(t.receivables - (t.invoices + t.credits)) <= 1, `${c}: receivables = invoices + credits`);
        const oi = mock.openItems().filter((i) => i.customer === c).reduce((a, i) => a + i.amount, 0);
        assert.ok(Math.abs(t.receivables - oi) <= 1, `${c}: receivables = open items`);
        assert.equal(e.headroom, e.limit - t.exposure);
        assert.ok(e.openDeliveries.every((d) => !mock.deliveries().find((x) => x.delivery === d.delivery).billed));
    }
});

test('credit-blocked orders are listed first; every blocked demo customer is over its limit, the others inside', () => {
    const blocked = new Set(mock.orders().filter((o) => o.creditBlocked).map((o) => o.soldTo));
    for (const c of ['300010', '300020', '300030', '300040', '300050', '300060', '300070', '300080']) {
        const e = CREDIT.exposure(c, src(c));
        if (blocked.has(c)) { assert.ok(e.headroom < 0, `${c} over limit`); assert.equal(e.openOrders[0].creditBlocked, true); } else assert.ok(e.headroom > 0, `${c} inside limit`);
    }
    // no limit in SAP: shown as such, never as zero headroom
    const none = CREDIT.exposure('300010', { ...src('300010'), limit: null });
    assert.equal(none.limit, null); assert.equal(none.headroom, null);
});
