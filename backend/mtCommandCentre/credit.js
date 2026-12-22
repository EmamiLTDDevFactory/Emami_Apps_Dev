/*
   Credit exposure of one customer, shown before anyone releases a credit block (ZB2B.docx, "Proposed tool": "a popup
   ... shows the open order numbers, open delivery numbers and open invoice values. Based on this data, the user can
   release the order or delivery from the app itself").

   Same build-up as SAP credit management in ECC (FD32 / VKM1, credit control area of the sales org):
     receivables      open items of the customer (BSID, signed: credit notes and payments on account reduce it)
   + open deliveries  delivered (or being delivered) but not yet billed (S067 OLIKW in SAP)
   + open orders      confirmed / open order value not yet delivered (S066 OEIKW in SAP)
   = exposure, compared with the credit limit (KNKK-KLIMK). Headroom = limit - exposure.
   The order whose block is being released is listed in the open orders with its value, so the reader sees the
   exposure after release (it is already counted: SAP counts blocked orders in S066 too).
*/

const r0 = (v) => Math.round(Number(v) || 0);

/**
 * @param customer sold-to
 * @param src { limit: { limit, currency, area, riskCategory, blocked } | null, orders, deliveries, openItems, today }
 */
function exposure(customer, src) {
    const today = src.today || new Date().toISOString().slice(0, 10);
    const orders = (src.orders || []).filter((o) => o.soldTo === customer && (!o.category || o.category === 'ORDER'));
    const byOrder = new Map(orders.map((o) => [o.salesOrder, o]));
    const perUnit = (so) => { const o = byOrder.get(so); return o && o.orderedQty > 0 ? o.netValue / o.orderedQty : 0; };

    const openOrders = orders.filter((o) => o.status !== 'DELIVERED' && o.orderedQty > o.deliveredQty)
        .map((o) => ({ salesOrder: o.salesOrder, createdOn: o.createdOn, customerPo: o.customerPo || '', creditBlocked: !!o.creditBlocked,
            openValue: r0(o.netValue * Math.max(0, o.orderedQty - o.deliveredQty) / o.orderedQty) }))
        .filter((o) => o.openValue > 0)
        .sort((a, b) => Number(b.creditBlocked) - Number(a.creditBlocked) || String(b.createdOn).localeCompare(String(a.createdOn)));

    const openDeliveries = (src.deliveries || []).filter((d) => d.soldTo === customer && !d.billed)
        .map((d) => ({ delivery: d.delivery, createdOn: d.createdOn, goodsIssued: !!d.goodsIssued, customerPo: d.customerPo || '',
            value: r0((d.items || []).reduce((a, i) => a + (Number(i.qty) || 0) * perUnit(i.salesOrder), 0)) }))
        .sort((a, b) => String(b.createdOn).localeCompare(String(a.createdOn)));

    const items = (src.openItems || []).filter((i) => i.customer === customer);
    const openInvoices = items.filter((i) => i.amount > 0)
        .map((i) => ({ document: i.billingDoc || i.accountingDoc, documentDate: i.documentDate, dueDate: i.dueDate, amount: r0(i.amount),
            overdueDays: i.dueDate && i.dueDate < today ? Math.round((Date.parse(today) - Date.parse(i.dueDate)) / 86400000) : 0 }))
        .sort((a, b) => b.overdueDays - a.overdueDays || String(a.dueDate).localeCompare(String(b.dueDate)));
    const credits = r0(items.filter((i) => i.amount < 0).reduce((a, i) => a + i.amount, 0));

    const receivables = r0(items.reduce((a, i) => a + (Number(i.amount) || 0), 0));
    const totals = {
        receivables,
        invoices: r0(openInvoices.reduce((a, i) => a + i.amount, 0)),
        credits,
        overdue: r0(openInvoices.filter((i) => i.overdueDays > 0).reduce((a, i) => a + i.amount, 0)),
        deliveries: r0(openDeliveries.reduce((a, d) => a + d.value, 0)),
        orders: r0(openOrders.reduce((a, o) => a + o.openValue, 0)),
    };
    totals.exposure = totals.receivables + totals.deliveries + totals.orders;
    const lim = src.limit && Number(src.limit.limit) > 0 ? src.limit : null;
    return {
        customer,
        customerName: orders[0]?.soldToName || items[0]?.customerName || '',
        currency: lim?.currency || 'INR',
        limit: lim ? r0(lim.limit) : null,
        creditArea: lim?.area || '',
        riskCategory: lim?.riskCategory || '',
        totals,
        headroom: lim ? r0(lim.limit) - totals.exposure : null,
        usedPct: lim ? Math.round((totals.exposure / Number(lim.limit)) * 1000) / 10 : null,
        openOrders, openDeliveries, openInvoices,
        rule: 'Exposure = open receivables (after credit notes and payments on account) + delivered not billed + ordered not delivered. Compared with the credit limit in FD32.',
    };
}

module.exports = { exposure };
