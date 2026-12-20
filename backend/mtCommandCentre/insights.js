/*
   AI insights with action points (computed here from SAP data + app data: rules and statistics, no paid AI, no data
   leaves the server). Every insight says what is happening, why it matters (Rs, customers, orders) and carries ONE
   action that opens the screen that fixes it, pre-filled. Ranked by money at stake x urgency; at most 8 on Home.

   Insight { id, kind, severity: critical|high|medium|info, title, detail, impact (Rs), count, action: { label, to, query } }
*/
const DAY = 86400000;
const inr = (n) => {
    const v = Math.round(Number(n) || 0);
    if (v >= 1e7) return `Rs ${(v / 1e7).toFixed(2)} Cr`;
    if (v >= 1e5) return `Rs ${(v / 1e5).toFixed(1)} L`;
    return `Rs ${v.toLocaleString('en-IN')}`;
};
const dayNo = (d) => Math.floor(new Date(d).getTime() / DAY);
const SEV = { critical: 4, high: 3, medium: 2, info: 1 };

function build({ worklist = [], deliveries = [], openItems = [], cases = [], nearExpiry = [], scorecard = [], keyDate } = {}) {
    const today = dayNo(keyDate || new Date().toISOString().slice(0, 10));
    const out = [];
    const open = (l) => Math.max(0, l.requestedQty - l.deliveredQty);
    const unconf = (l) => Math.max(0, open(l) - Math.max(0, l.confirmedQty - l.deliveredQty));
    const price = (l) => Number(l.unitPrice) || 0;

    // 1. short stock: unconfirmed demand by plant|material, biggest first
    const short = new Map();
    for (const l of worklist) {
        const q = unconf(l);
        if (q <= 0) continue;
        const k = `${l.plant}|${l.material}`;
        const s = short.get(k) || { plant: l.plant, material: l.material, text: l.materialText, qty: 0, value: 0, customers: new Set(), keyAcc: 0 };
        s.qty += q; s.value += q * price(l); s.customers.add(l.soldTo);
        if (l.customerGroup === 'Z1') s.keyAcc += q * price(l);
        short.set(k, s);
    }
    const shortList = [...short.values()].sort((a, b) => b.value - a.value);
    if (shortList.length) {
        const top = shortList[0];
        const total = shortList.reduce((a, s) => a + s.value, 0);
        out.push({ id: 'short-top', kind: 'SHORT_STOCK', severity: top.keyAcc > 0 ? 'high' : 'medium',
            title: `${inr(total)} of orders are waiting for stock`,
            detail: `Biggest: ${top.text || top.material} at plant ${top.plant} - ${top.qty} cases for ${top.customers.size} customer${top.customers.size > 1 ? 's' : ''}${top.keyAcc ? `, ${inr(top.keyAcc)} of it key accounts` : ''}. Decide who gets the available stock first.`,
            impact: total, count: shortList.length, action: { label: 'Plan short stock', to: '/allocation', query: { plant: top.plant, material: top.material } } });
    }

    // 2. ready to ship: confirmed, not delivered, no block
    const ready = worklist.filter((l) => l.confirmedQty - l.deliveredQty > 0 && !l.deliveryBlock && !l.creditBlocked);
    if (ready.length) {
        const value = ready.reduce((a, l) => a + (l.confirmedQty - l.deliveredQty) * price(l), 0);
        const dueNow = ready.filter((l) => l.requestedDate && dayNo(l.requestedDate) <= today + 1);
        const shipTos = new Set(ready.map((l) => `${l.plant}|${l.shipTo}`)).size;
        out.push({ id: 'ready-ship', kind: 'READY_TO_SHIP', severity: dueNow.length ? 'high' : 'medium',
            title: `${shipTos} deliver${shipTos > 1 ? 'ies' : 'y'} can be created now (${inr(value)})`,
            detail: `${dueNow.length ? `${dueNow.length} order line${dueNow.length > 1 ? 's are' : ' is'} due today or tomorrow. ` : ''}Stock is confirmed - create all deliveries in one go.`,
            impact: value, count: shipTos, action: { label: 'Create deliveries', to: '/dispatch', query: { tab: 'ready' } } });
    }

    // 3. PO expiring with open quantity (lost sale risk)
    const expiring = worklist.filter((l) => l.poValidTo && dayNo(l.poValidTo) >= today && dayNo(l.poValidTo) <= today + 2 && open(l) > 0);
    if (expiring.length) {
        const value = expiring.reduce((a, l) => a + open(l) * price(l), 0);
        out.push({ id: 'po-expiry', kind: 'PO_EXPIRY', severity: 'critical', title: `${new Set(expiring.map((l) => l.salesOrder)).size} retailer POs expire in 2 days`,
            detail: `${inr(value)} not yet shipped. After expiry the retailer will refuse the goods at the DC - ship these first or ask for a PO extension.`,
            impact: value, count: expiring.length, action: { label: 'Ship these first', to: '/orders', query: { filter: 'po-expiring' } } });
    }

    // 4. appointment soon without goods issue
    const soon = worklist.filter((l) => l.appointmentAt && new Date(l.appointmentAt).getTime() - Date.now() < 36 * 3600000 && new Date(l.appointmentAt).getTime() > Date.now() && open(l) > 0);
    if (soon.length) {
        const value = soon.reduce((a, l) => a + open(l) * price(l), 0);
        out.push({ id: 'appt-soon', kind: 'APPOINTMENT', severity: 'high', title: `${new Set(soon.map((l) => l.shipTo)).size} DC appointments in the next 36 hours are not dispatched`,
            detail: `${inr(value)} at risk of a missed slot (re-booking usually takes 3-5 days). Create delivery, post goods issue and send the ASN.`,
            impact: value, count: soon.length, action: { label: 'Dispatch now', to: '/dispatch', query: { tab: 'ready', filter: 'appointment' } } });
    }

    // 5. goods issued but not invoiced (revenue not booked)
    const unbilled = deliveries.filter((d) => d.goodsIssued && !d.billed);
    if (unbilled.length) {
        out.push({ id: 'unbilled', kind: 'UNBILLED', severity: unbilled.length > 5 ? 'high' : 'medium', title: `${unbilled.length} dispatched deliver${unbilled.length > 1 ? 'ies are' : 'y is'} not invoiced`,
            detail: 'Goods have left the plant but no invoice / e-invoice exists - the truck can be stopped without an e-way bill and revenue is not booked.',
            impact: 0, count: unbilled.length, action: { label: 'Create invoices', to: '/money', query: { tab: 'invoice' } } });
    }
    const notGi = deliveries.filter((d) => !d.goodsIssued && d.createdOn && dayNo(d.createdOn) < today);
    if (notGi.length) {
        out.push({ id: 'no-gi', kind: 'NO_GI', severity: 'medium', title: `${notGi.length} deliver${notGi.length > 1 ? 'ies' : 'y'} from earlier days still without goods issue`,
            detail: 'Picked stock is blocked in the warehouse. Post the goods issue or cancel the delivery.',
            impact: 0, count: notGi.length, action: { label: 'Post goods issue', to: '/dispatch', query: { tab: 'gi' } } });
    }

    // 6. credit-blocked orders
    const credit = worklist.filter((l) => l.creditBlocked && open(l) > 0);
    if (credit.length) {
        const value = credit.reduce((a, l) => a + open(l) * price(l), 0);
        const cust = new Set(credit.map((l) => l.soldToName || l.soldTo));
        out.push({ id: 'credit', kind: 'CREDIT_BLOCK', severity: 'high', title: `${inr(value)} of orders are on credit hold`,
            detail: `${[...cust].slice(0, 3).join(', ')}${cust.size > 3 ? ` and ${cust.size - 3} more` : ''}. Collecting the overdue amount usually releases them.`,
            impact: value, count: credit.length, action: { label: 'See overdue payments', to: '/money', query: { tab: 'receivables', filter: 'overdue' } } });
    }

    // 7. overdue receivables
    const overdue = openItems.filter((o) => o.dueDate && dayNo(o.dueDate) < today);
    if (overdue.length) {
        const by = new Map();
        for (const o of overdue) by.set(o.customerName || o.customer, (by.get(o.customerName || o.customer) || 0) + o.amount);
        const [name, amt] = [...by.entries()].sort((a, b) => b[1] - a[1])[0];
        const total = overdue.reduce((a, o) => a + o.amount, 0);
        out.push({ id: 'overdue', kind: 'OVERDUE', severity: total > 5e6 ? 'high' : 'medium', title: `${inr(total)} is overdue from retailers`,
            detail: `Largest: ${name} ${inr(amt)}. Send the statement of account and check open deductions before calling.`,
            impact: total, count: overdue.length, action: { label: 'Follow up', to: '/money', query: { tab: 'receivables', filter: 'overdue' } } });
    }

    // 8. cash cases over SLA / ready to auto-apply
    const late = cases.filter((c) => !['RECONCILED', 'REJECTED', 'REVERSED', 'POSTED'].includes(c.status) && c.slaDueAt && Date.parse(c.slaDueAt) < Date.now());
    if (late.length) out.push({ id: 'cash-sla', kind: 'CASH_SLA', severity: 'high', title: `${late.length} payment${late.length > 1 ? 's' : ''} waiting too long to be matched`,
        detail: 'Unapplied cash keeps the customer on credit hold. Most need one check - open and approve.', impact: late.reduce((a, c) => a + (c.amount || 0), 0), count: late.length,
        action: { label: 'Match payments', to: '/money', query: { tab: 'payments', filter: 'late' } } });
    const auto = cases.filter((c) => c.status === 'NEW' && c.match?.band === 'AUTO_ELIGIBLE');
    if (auto.length) out.push({ id: 'cash-auto', kind: 'CASH_AUTO', severity: 'info', title: `${auto.length} payment${auto.length > 1 ? 's' : ''} matched with full confidence`,
        detail: 'Exact invoice, payer and amount. Approve them together.', impact: auto.reduce((a, c) => a + (c.amount || 0), 0), count: auto.length,
        action: { label: 'Approve all', to: '/money', query: { tab: 'payments', filter: 'auto' } } });

    // 9. near-expiry stock that Modern Trade will refuse (shelf-life rules) - sell it through other channels in time
    if (nearExpiry.length) {
        const value = nearExpiry.reduce((a, b) => a + b.qty * (b.unitPrice || 0), 0);
        const top = [...nearExpiry].sort((a, b) => b.qty * (b.unitPrice || 0) - a.qty * (a.unitPrice || 0))[0];
        out.push({ id: 'near-expiry', kind: 'NEAR_EXPIRY', severity: value > 500000 ? 'high' : 'medium', title: `${inr(value)} of stock is below 60% shelf life`,
            detail: `Modern Trade DCs refuse it at GRN. Biggest: ${top.materialText || top.material} batch ${top.batch} at plant ${top.plant} (${top.qty} cases, ${top.remainingShelfLifePct}% life left). Offer it to General Trade, eCommerce or a liquidation scheme now.`,
            impact: value, count: nearExpiry.length, action: { label: 'See stock pick rules', to: '/dispatch', query: { tab: 'rules' } } });
    }

    // 10. stock in one plant, short in another (transfer opportunity)
    for (const s of shortList.slice(0, 20)) {
        const elsewhere = worklist.filter((l) => l.material === s.material && l.plant !== s.plant);
        if (!elsewhere.length) continue;
        // a cheap signal only: another plant has the same material fully confirmed - stock likely spare there
        const spare = elsewhere.filter((l) => unconf(l) === 0);
        if (spare.length >= 3) {
            out.push({ id: `sto-${s.plant}-${s.material}`, kind: 'TRANSFER', severity: 'info', title: `Move ${s.text || s.material} to plant ${s.plant}?`,
                detail: `Plant ${s.plant} is short by ${s.qty} cases while plant ${spare[0].plant} confirms all its orders of it. Check stock there and raise a stock transfer.`,
                impact: s.value, count: 1, action: { label: 'Check stock', to: '/allocation', query: { material: s.material } } });
            break;
        }
    }

    // retailer scorecard: chains below their fill-rate / OTIF target (penalties and delisting risk)
    const below = scorecard.filter((r) => r.below?.length);
    if (below.length) {
        const w = below[0];
        const why = w.missReasons?.[0];
        out.push({ id: 'scorecard', kind: 'SCORECARD', severity: below.some((r) => r.penalties) ? 'high' : 'medium',
            title: `${below.length} retailer${below.length > 1 ? 's' : ''} below the fill-rate / OTIF target`,
            detail: `${w.soldToName}: ${w.below.join(', ')}${why ? `. Main reason: ${why.reason.toLowerCase()} (${why.count} orders)` : ''}. Retailers charge penalties and can delist.`,
            impact: below.reduce((a, r) => a + (r.penaltyValue || 0), 0) || below.reduce((a, r) => a + (r.value || 0), 0) * 0.01, count: below.length,
            action: { label: 'See scorecard', to: '/scorecard', query: {} } });
    }
    return out.sort((a, b) => SEV[b.severity] - SEV[a.severity] || b.impact - a.impact).slice(0, 12);
}

/** Today's numbers for the home screen tiles. */
function kpis({ worklist = [], deliveries = [], openItems = [], keyDate } = {}) {
    const today = dayNo(keyDate || new Date().toISOString().slice(0, 10));
    const demand = worklist.reduce((a, l) => a + Math.max(0, l.requestedQty - l.deliveredQty), 0);
    const conf = worklist.reduce((a, l) => a + Math.max(0, Math.min(l.requestedQty, l.confirmedQty) - l.deliveredQty), 0);
    const openValue = worklist.reduce((a, l) => a + Math.max(0, l.requestedQty - l.deliveredQty) * (l.unitPrice || 0), 0);
    return {
        openOrders: new Set(worklist.map((l) => l.salesOrder)).size, openValue: Math.round(openValue),
        fillRate: demand ? Math.round((conf / demand) * 1000) / 10 : 100,
        dispatchedToday: deliveries.filter((d) => d.goodsIssueDate && dayNo(d.goodsIssueDate) === today).length,
        toInvoice: deliveries.filter((d) => d.goodsIssued && !d.billed).length,
        overdue: Math.round(openItems.filter((o) => o.dueDate && dayNo(o.dueDate) < today).reduce((a, o) => a + o.amount, 0)),
        receivable: Math.round(openItems.reduce((a, o) => a + o.amount, 0)),
    };
}

module.exports = { build, kpis, inr };
