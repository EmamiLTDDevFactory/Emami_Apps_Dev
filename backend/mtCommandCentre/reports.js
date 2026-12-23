/*
   Reports: one registry, each report = columns + rows + KPI tiles built from the same lists the screens use (no extra
   SAP reads). Columns carry a type the screen formats (text | code | num | money | date | status) and an optional
   `doc` kind so a figure opens the SAP document (sales | delivery | billing | sto). Filters are applied here (date range on
   the report's date column, customer, plant, free text) so totals match what is shown.

   Groups follow the menu: Order to delivery, Stock transfers, Cash, Governance.
*/
const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const days = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / DAY) : null);
const sum = (rows, k) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);
const avg = (rows, k) => { const v = rows.map((r) => r[k]).filter((x) => x !== null && x !== undefined && x !== ''); return v.length ? Math.round(v.reduce((a, x) => a + Number(x), 0) / v.length * 10) / 10 : 0; };
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

// KPI tiles carry their basis: the rows they count / add up / average, so a tap filters the table to exactly those rows
const N = (rows) => ({ v: rows.length, rows, how: 'count' });
const S = (rows, k) => ({ v: sum(rows, k), rows, how: 'sum', field: k });
const A = (rows, k) => ({ v: avg(rows, k), rows: rows.filter((x) => x[k] !== null && x[k] !== undefined && x[k] !== ''), how: 'avg', field: k });

const BUCKETS = [['0-30', 0, 30], ['31-60', 31, 60], ['61-90', 61, 90], ['90+', 91, 99999]];
const bucketOf = (d) => (BUCKETS.find(([, lo, hi]) => d >= lo && d <= hi) || BUCKETS[0])[0];

const REPORTS = [
    { id: 'po-conversion', group: 'Order to delivery', title: 'Retailer PO to sales order', hint: 'Every EDI / bot / manual PO line: SAP order, rejection reason, price and MRP checks', date: 'poDate',
        columns: [['poNo', 'Customer PO', 'code'], ['poDate', 'PO date', 'date'], ['source', 'Source', 'code'], ['soldToName', 'Customer', 'text'], ['poItem', 'PO item', 'code'], ['article', 'Article', 'code'],
            ['material', 'Material', 'code'], ['qty', 'Quantity (PC)', 'num'], ['mrp', 'PO MRP', 'money'], ['salesOrder', 'Sales order', 'code', 'sales'], ['outcome', 'Result', 'status'], ['reason', 'Reason', 'code'],
            ['priceDiff', 'Price diff / PC', 'num'], ['zdo5', 'ZDO5', 'money'], ['queueState', 'Exception', 'status']],
        rows: (c) => c.b2b.flatMap((p) => p.lines.map((l) => ({ poNo: p.poNo, poDate: p.poDate, source: p.source, soldToName: p.soldToName, poItem: l.poItem, article: l.article, material: l.material, qty: l.qty, mrp: l.mrp,
            salesOrder: l.salesItem ? p.salesOrder : '', outcome: l.result ? l.result.outcome : 'WAITING', reason: l.result?.reason?.code || '', priceDiff: l.result?.price?.diff ?? null, zdo5: l.orderItem?.zdo5 || l.result?.price?.zdo5Amount || 0,
            queueState: l.queueState || '' }))),
        kpis: (r) => [['PO lines', N(r)], ['On order', N(r.filter((x) => x.outcome === 'ON_ORDER')), 'num', 'good'], ['Rejected', N(r.filter((x) => x.outcome === 'REJECTED')), 'num', 'warn'],
            ['Not on an order', N(r.filter((x) => x.outcome === 'NOT_ON_ORDER')), 'num', 'bad'], ['Open exceptions', N(r.filter((x) => x.queueState === 'OPEN')), 'num', 'warn']] },
    { id: 'order-book', group: 'Order to delivery', title: 'Order book (open orders)', hint: 'Open sales orders with value, confirmation and age', date: 'createdOn',
        columns: [['salesOrder', 'Sales order', 'code', 'sales'], ['createdOn', 'Created', 'date'], ['soldToName', 'Customer', 'text'], ['customerPo', 'Customer PO', 'code'], ['requestedDate', 'Requested', 'date'],
            ['orderedQty', 'Ordered (CS)', 'num'], ['confirmedQty', 'Confirmed (CS)', 'num'], ['deliveredQty', 'Delivered (CS)', 'num'], ['netValue', 'Net value', 'money'], ['ageDays', 'Age (days)', 'num'], ['status', 'Status', 'status']],
        rows: (c) => c.orders.filter((o) => o.category === 'ORDER' && o.status !== 'DELIVERED').map((o) => ({ ...o, ageDays: days(o.createdOn, c.today) })),
        kpis: (r) => [['Open orders', N(r)], ['Open value', S(r, 'netValue'), 'money'], ['Unconfirmed', N(r.filter((o) => o.status === 'UNCONFIRMED')), 'num', 'warn'], ['Older than 7 days', N(r.filter((o) => o.ageDays > 7)), 'num', 'bad']] },
    { id: 'stuck-orders', group: 'Order to delivery', title: 'Stuck orders (blocks)', hint: 'Orders held by credit or delivery block, with PO expiry', date: 'createdOn',
        columns: [['salesOrder', 'Sales order', 'code', 'sales'], ['soldToName', 'Customer', 'text'], ['customerPo', 'Customer PO', 'code'], ['issue', 'Issue', 'status'], ['poValidTo', 'PO valid to', 'date'], ['daysLeft', 'Days left', 'num'], ['netValue', 'Net value', 'money']],
        rows: (c) => c.orders.filter((o) => o.category === 'ORDER' && o.status !== 'DELIVERED' && (o.creditBlocked || o.deliveryBlock)).map((o) => {
            const pv = c.poValid.get(o.salesOrder) || null;
            return { ...o, issue: o.creditBlocked ? 'CREDIT_BLOCK' : 'DELIVERY_BLOCK', poValidTo: pv, daysLeft: pv ? days(c.today, pv) : null };
        }),
        kpis: (r) => [['Stuck orders', N(r), 'num', 'bad'], ['Value held', S(r, 'netValue'), 'money', 'bad'], ['Credit block', N(r.filter((x) => x.issue === 'CREDIT_BLOCK'))], ['PO expires in 2 days', N(r.filter((x) => x.daysLeft !== null && x.daysLeft <= 2)), 'num', 'warn']] },
    { id: 'fill-rate', group: 'Order to delivery', title: 'Service level by customer', hint: 'Case fill, line fill, OTIF per retailer (last 30 days)', date: null,
        columns: [['soldToName', 'Customer', 'text'], ['orders', 'Orders', 'num'], ['fillRate', 'Case fill %', 'num'], ['lineFillRate', 'Line fill %', 'num'], ['inFullPct', 'In full %', 'num'], ['onTimePct', 'On time %', 'num'], ['otifPct', 'OTIF %', 'num'], ['otifTarget', 'OTIF target %', 'num'], ['penaltyValue', 'Penalties', 'money']],
        rows: (c) => c.scorecard.map((s) => ({ ...s, otifTarget: s.targets?.otif ?? null })),
        kpis: (r) => [['Customers', N(r)], ['Average case fill %', A(r, 'fillRate')], ['Average line fill %', A(r, 'lineFillRate')], ['Average OTIF %', A(r, 'otifPct')], ['Below OTIF target', N(r.filter((x) => x.otifTarget !== null && x.otifPct < x.otifTarget)), 'num', 'warn'], ['Penalties', S(r, 'penaltyValue'), 'money', 'bad']] },
    { id: 'delivery-register', group: 'Order to delivery', title: 'Delivery register', hint: 'Outbound deliveries, goods issue and billing status', date: 'createdOn',
        columns: [['delivery', 'Delivery', 'code', 'delivery'], ['createdOn', 'Created', 'date'], ['plant', 'Plant', 'code'], ['shipToName', 'Ship-to', 'text'], ['customerPo', 'Customer PO', 'code'], ['qty', 'Quantity (CS)', 'num'], ['goodsIssueDate', 'Goods issue', 'date'], ['status', 'Status', 'status']],
        rows: (c) => c.deliveries.map((d) => ({ ...d, qty: (d.items || []).reduce((a, i) => a + Number(i.qty || 0), 0), status: d.billed ? 'BILLED' : d.goodsIssued ? 'GOODS_ISSUED' : 'PICKED' })),
        kpis: (r) => [['Deliveries', N(r)], ['Waiting for goods issue', N(r.filter((d) => d.status === 'PICKED')), 'num', 'warn'], ['Issued, not billed', N(r.filter((d) => d.status === 'GOODS_ISSUED')), 'num', 'warn'], ['Cases', S(r, 'qty')]] },
    { id: 'asn-register', group: 'Order to delivery', title: 'ASN & GRN register', hint: 'Advance shipping notices, DC appointments and GRN results', date: 'createdAt',
        columns: [['id', 'ASN', 'code'], ['delivery', 'Delivery', 'code', 'delivery'], ['shipToName', 'Ship-to', 'text'], ['appointmentAt', 'Appointment', 'date'], ['vehicleNo', 'Vehicle', 'code'], ['totalQty', 'Quantity', 'num'], ['grnShort', 'GRN short', 'num'], ['status', 'Status', 'status']],
        rows: (c) => c.asns.map((a) => ({ ...a, grnShort: a.grn?.shortQty || 0 })),
        kpis: (r) => [['ASNs', N(r)], ['Awaiting appointment', N(r.filter((a) => !a.appointmentAt)), 'num', 'warn'], ['GRN with shortage', N(r.filter((a) => a.grnShort > 0)), 'num', 'bad']] },
    { id: 'billing-register', group: 'Order to delivery', title: 'Billing register', hint: 'Invoices, memos and cancellations with IRN', date: 'billingDate',
        columns: [['billingDoc', 'Billing document', 'code', 'billing'], ['billingDate', 'Date', 'date'], ['billingType', 'Type', 'code'], ['soldToName', 'Customer', 'text'], ['customerPo', 'Customer PO', 'code'], ['netValue', 'Net value', 'money'], ['tax', 'Tax', 'money'], ['irnStatus', 'IRN', 'status'], ['status', 'Status', 'status']],
        rows: (c) => c.billing.map((b) => ({ ...b, irnStatus: b.billingType === 'S1' ? 'NOT_REQUIRED' : b.irn ? 'GENERATED' : 'PENDING', status: b.cancelled ? 'CANCELLED' : b.billingType === 'S1' ? 'CANCELLATION' : 'ACTIVE' })),
        kpis: (r) => [['Documents', N(r)], ['Net value', S(r, 'netValue'), 'money'], ['IRN pending', N(r.filter((b) => b.irnStatus === 'PENDING')), 'num', 'bad'], ['Cancelled', N(r.filter((b) => b.status === 'CANCELLED')), 'num', 'warn']] },
    { id: 'memo-register', group: 'Order to delivery', title: 'Credit / debit memos & returns', hint: 'Memo requests and returns against invoices: approval (billing block), goods received, credited', date: 'createdOn',
        columns: [['salesOrder', 'Document', 'code', 'sales'], ['category', 'Type', 'status'], ['createdOn', 'Created', 'date'], ['soldToName', 'Customer', 'text'], ['orderReason', 'Reason', 'code'], ['referenceDoc', 'Reference invoice', 'code', 'billing'], ['orderedQty', 'Cases', 'num'], ['deliveredQty', 'Returned (received)', 'num'], ['creditedQty', 'Credited', 'num'], ['netValue', 'Value', 'money'], ['status', 'Status', 'status']],
        rows: (c) => c.orders.filter((o) => o.category && o.category !== 'ORDER'),
        kpis: (r) => [['Documents', N(r)], ['Waiting for approval', N(r.filter((m) => m.status === 'APPROVAL')), 'num', 'warn'], ['Returns waiting for goods', N(r.filter((m) => m.status === 'AWAITING_RETURN')), 'num', 'warn'], ['Credit value', S(r.filter((m) => m.category !== 'DEBIT_REQ'), 'netValue'), 'money']] },
    { id: 'fg-stock', group: 'Stock', title: 'Finished goods stock', hint: 'Every stock type per batch: expiry, days left, held for orders / deliveries, free to sell, value', screen: 'stock' },
    { id: 'material-ledger', group: 'Stock', title: 'Material ledger (T format)', hint: 'Receipts (Dr) and issues (Cr) of a material with opening and closing stock, all movement types', screen: 'stock' },
    { id: 'sto-register', group: 'Stock transfers', title: 'Stock transport order register', hint: 'All STOs with delivery, goods issue, invoice and receipt', date: 'createdOn',
        columns: [['po', 'STO', 'code', 'sto'], ['createdOn', 'Created', 'date'], ['docType', 'Type', 'code'], ['supplyingPlant', 'From plant', 'code'], ['receivingPlant', 'To plant', 'code'], ['qty', 'Quantity (CS)', 'num'], ['netValue', 'Value', 'money'], ['ewbStatus', 'E-way bill', 'status'], ['status', 'Status', 'status']],
        rows: (c) => c.stos.map((t) => ({ ...t, qty: t.items.reduce((a, i) => a + i.qty, 0) })),
        kpis: (r) => [['STOs', N(r)], ['In transit', N(r.filter((t) => ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(t.status)))], ['E-way bill pending', N(r.filter((t) => t.ewbStatus === 'PENDING' && t.giDoc)), 'num', 'bad'], ['Value', S(r, 'netValue'), 'money']] },
    { id: 'sto-in-transit', group: 'Stock transfers', title: 'Stock in transit', hint: 'Issued and not yet received, with expected arrival', date: 'giDate',
        columns: [['po', 'STO', 'code', 'sto'], ['supplyingPlant', 'From plant', 'code'], ['receivingPlant', 'To plant', 'code'], ['giDate', 'Goods issue', 'date'], ['dueDate', 'Expected', 'date'], ['inTransit', 'In transit (CS)', 'num'], ['value', 'Value', 'money'], ['late', 'Late', 'status']],
        rows: (c) => c.stos.filter((t) => ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(t.status)).map((t) => {
            const q = t.items.reduce((a, i) => a + i.inTransit, 0);
            return { ...t, inTransit: q, value: t.items.reduce((a, i) => a + i.inTransit * i.transferPrice, 0), late: t.late ? 'LATE' : 'ON_TIME' };
        }),
        kpis: (r) => [['STOs in transit', N(r)], ['Cases', S(r, 'inTransit')], ['Value', S(r, 'value'), 'money'], ['Late', N(r.filter((t) => t.late === 'LATE')), 'num', 'bad']] },
    { id: 'sto-lanes', group: 'Stock transfers', title: 'Lane performance', hint: 'Transit time and losses per supplying -> receiving plant', date: null,
        columns: [['lane', 'Lane', 'text'], ['docType', 'STO type', 'code'], ['leadTimeDays', 'Planned days', 'num'], ['stos', 'STOs', 'num'], ['received', 'Received', 'num'], ['avgTransit', 'Actual days (avg)', 'num'], ['transitLoss', 'Transit loss (CS)', 'num']],
        rows: (c) => c.lanes.map((l) => {
            const ts = c.stos.filter((t) => t.supplyingPlant === l.supplyingPlant && t.receivingPlant === l.receivingPlant && t.status !== 'DELETED');
            const done = ts.filter((t) => t.grDate && t.giDate);
            return { lane: `${c.plantName(l.supplyingPlant)} -> ${c.plantName(l.receivingPlant)}`, docType: l.docType, leadTimeDays: l.leadTimeDays, stos: ts.length, received: done.length,
                avgTransit: done.length ? Math.round(done.reduce((a, t) => a + Math.max(0, days(t.giDate, t.grDate)), 0) / done.length * 10) / 10 : null, transitLoss: ts.reduce((a, t) => a + (t.transitLoss || 0), 0) };
        }),
        kpis: (r) => [['Lanes', N(r)], ['STOs', S(r, 'stos')], ['Transit loss (CS)', S(r, 'transitLoss'), 'num', 'bad']] },
    { id: 'ar-ageing', group: 'Cash', title: 'Receivables ageing', hint: 'All open items today, by customer and age bucket', date: null, // ageing is as of today: a date filter would hide the old (overdue) items
        columns: [['customerName', 'Customer', 'text'], ['billingDoc', 'Invoice', 'code', 'billing'], ['documentDate', 'Invoice date', 'date'], ['dueDate', 'Due', 'date'], ['overdueDays', 'Overdue days', 'num'], ['bucket', 'Bucket', 'status'], ['amount', 'Open amount', 'money']],
        rows: (c) => c.openItems.map((o) => { const od = Math.max(0, days(o.dueDate, c.today) || 0); return { ...o, overdueDays: od, bucket: od ? bucketOf(od) : 'NOT_DUE' }; }),
        kpis: (r) => [['Open items', N(r)], ['Open amount', S(r, 'amount'), 'money'], ['Overdue', S(r.filter((x) => x.overdueDays > 0 && x.amount > 0), 'amount'), 'money', 'warn'], ['Over 90 days', S(r.filter((x) => x.overdueDays > 90 && x.amount > 0), 'amount'), 'money', 'bad']] },
    // its own screen (T format, opening / closing balance); listed here so it sits with the other Cash reports
    { id: 'customer-ledger', group: 'Cash', title: 'Customer ledger (T format)', hint: 'Statement of account: Dr / Cr with opening and closing balance, PDF and Excel', screen: 'ledger' },
    { id: 'cash-application', group: 'Cash', title: 'Cash application', hint: 'Bank receipts and their match to invoices', date: 'createdAt',
        columns: [['id', 'Case', 'code'], ['caseLabel', 'Case type', 'text'], ['remitter', 'Remitter', 'text'], ['valueDate', 'Value date', 'date'], ['amount', 'Amount', 'money'], ['score', 'Match score', 'num'], ['band', 'Band', 'status'], ['status', 'Status', 'status']],
        rows: (c) => c.cases.map((x) => ({ ...x, caseLabel: x.match?.caseLabel || '', remitter: x.receipt?.remitter || '', valueDate: x.receipt?.valueDate || null, score: x.match?.score ?? null, band: x.match?.band || '' })),
        kpis: (r) => [['Cases', N(r)], ['Unapplied', S(r.filter((x) => !['APPLIED', 'CLOSED', 'POSTED'].includes(x.status)), 'amount'), 'money', 'warn'], ['To approve', N(r.filter((x) => x.status === 'PROPOSED'))]] },
    { id: 'deductions', group: 'Cash', title: 'Claims & deductions', hint: 'Retailer debit notes by reason, status and value', date: 'createdAt',
        columns: [['id', 'Claim', 'code'], ['customerName', 'Customer', 'text'], ['reason', 'Reason', 'status'], ['amount', 'Amount', 'money'], ['ageDays', 'Age (days)', 'num'], ['status', 'Status', 'status']],
        rows: (c) => c.claims.map((x) => ({ ...x, ageDays: days(String(x.createdAt || '').slice(0, 10), c.today) })),
        kpis: (r) => [['Claims', N(r)], ['Open value', S(r.filter((x) => !['SETTLED', 'REJECTED', 'CLOSED', 'RECOVERED'].includes(x.status)), 'amount'), 'money', 'warn'], ['Older than 30 days', N(r.filter((x) => x.ageDays > 30)), 'num', 'bad']] },
    { id: 'bop-runs', group: 'Governance', title: 'Backorder runs', hint: 'BOP runs: who simulated, approved and applied', date: 'createdAt',
        columns: [['id', 'Run', 'code'], ['variantName', 'Variant', 'text'], ['createdBy', 'Created by', 'text'], ['createdAt', 'Created', 'date'], ['decidedBy', 'Approved by', 'text'], ['status', 'Status', 'status']],
        rows: (c) => c.runs.map((r) => ({ ...r, variantName: r.variantName || r.variant?.name || r.variantId || '' })),
        kpis: (r) => [['Runs', N(r)], ['Waiting for approval', N(r.filter((x) => x.status === 'PENDING_APPROVAL')), 'num', 'warn'], ['Applied', N(r.filter((x) => ['DONE', 'APPLIED', 'EXECUTED', 'COMPLETED'].includes(x.status)))]] },
    { id: 'po-exceptions', group: 'Governance', title: 'Customer PO exceptions', hint: 'Uploaded retailer POs that need a fix', date: 'createdAt',
        columns: [['id', 'Upload', 'code'], ['customerPo', 'Customer PO', 'code'], ['soldToName', 'Customer', 'text'], ['createdBy', 'Uploaded by', 'text'], ['problem', 'Problem', 'text'], ['status', 'Status', 'status']],
        rows: (c) => c.pos.map((p) => ({ ...p, problem: (p.errors || p.issues || []).map((e) => (typeof e === 'string' ? e : e.text || e.message || '')).join('; ') })),
        kpis: (r) => [['Uploads', N(r)], ['With errors', N(r.filter((p) => p.status === 'ERROR')), 'num', 'bad'], ['Ready', N(r.filter((p) => p.status === 'READY'))]] },
];

const KPI_TONES = new Set(['good', 'warn', 'bad']);
function catalogue() { return REPORTS.map(({ id, group, title, hint, screen }) => ({ id, group, title, hint, ...(screen ? { screen } : {}) })); }

/** Run one report with filters { from, to, q, customer, plant }. */
function run(id, ctx, f = {}) {
    const def = REPORTS.find((r) => r.id === id);
    if (!def) return null;
    let rows = def.rows(ctx);
    if (def.date && (f.from || f.to)) rows = rows.filter((r) => { const d = String(r[def.date] || '').slice(0, 10); return d && (!f.from || d >= f.from) && (!f.to || d <= f.to); });
    if (f.customer) rows = rows.filter((r) => [r.soldTo, r.customer, r.shipTo, r.payer].includes(f.customer));
    if (f.plant) rows = rows.filter((r) => [r.plant, r.supplyingPlant, r.receivingPlant].includes(f.plant) || (r.plants || []).includes(f.plant));
    if (f.q) { const q = f.q.toUpperCase(); rows = rows.filter((r) => def.columns.some(([k]) => String(r[k] ?? '').toUpperCase().includes(q))); }
    const columns = def.columns.map(([key, label, type, doc]) => ({ key, label, type, ...(doc ? { doc } : {}) }));
    const keep = new Set([...columns.map((c) => c.key), 'soldTo', 'plant', 'customer']);
    const total = rows.length;
    const out = rows.slice(0, 5000).map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => keep.has(k))));
    const at = new Map(rows.slice(0, 5000).map((r, i) => [r, i]));
    const label = (k) => (def.columns.find(([c]) => c === k) || [k, k])[1];
    const kpis = def.kpis(rows).map(([name, x, type = 'num', tone]) => {
        const b = x && typeof x === 'object' ? x : null;
        const value = Math.round(Number(b ? b.v : x) * 100) / 100 || 0;
        // basis: which rows (indexes into `rows` below) and how they make the figure
        const basis = b ? { how: b.how, field: b.field ? label(b.field) : null, count: b.rows.length, rows: b.rows.map((r) => at.get(r)).filter((i) => i !== undefined),
            text: b.how === 'count' ? `${b.rows.length} rows counted` : b.how === 'sum' ? `Σ ${label(b.field)} over ${b.rows.length} rows` : `average of ${label(b.field)} over ${b.rows.length} rows (blanks left out)` } : null;
        return { label: name, value, type, ...(KPI_TONES.has(tone) ? { tone } : {}), ...(basis ? { basis } : {}) };
    });
    return { id: def.id, title: def.title, hint: def.hint, group: def.group, dateField: def.date, columns, rows: out, total, kpis };
}

module.exports = { catalogue, run, REPORTS, pct, iso, days };
