'use strict';
/**
 * Basis of a figure ("how is this calculated?"): every KPI and percentage the app shows can be opened to see
 *   - the rule in plain words,
 *   - the working with the real numbers (e.g. 4,512 cases delivered / 4,760 cases on the PO = 94.8 %),
 *   - and the documents it is built from, one row each, with what each row adds to the numerator and denominator.
 * Misses / problem rows are flagged (`miss`) and listed first, so the reader sees what pulled the figure down.
 * Built from the same sets the figure itself was computed from - never a second calculation that could disagree.
 */

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
const sum = (rows, f) => r2(rows.reduce((a, r) => a + (Number(f(r)) || 0), 0));
const MAX_ROWS = 2000;

const C = (key, label, type = 'text', doc) => ({ key, label, type, ...(doc ? { doc } : {}) });
const money = (v) => `₹${Math.round(v).toLocaleString('en-IN')}`;
const num = (v) => (Math.round(v * 100) / 100).toLocaleString('en-IN');

function out(b) {
    const rows = [...b.rows].sort((x, y) => (y.miss ? 1 : 0) - (x.miss ? 1 : 0));
    return { ...b, count: rows.length, rows: rows.slice(0, MAX_ROWS), truncated: rows.length > MAX_ROWS };
}

// ---------------------------------------------------------------- overview tiles
const OVERVIEW = ['orderBook', 'backorder', 'stuck', 'fill', 'invoiced', 'overdue', 'unapplied', 'claims', 'transit', 'compliance', 'receivable'];

function overview(id, s) {
    const k = s.kpis.find((x) => x.id === id) || {};
    const base = { id, title: k.label || id, formula: k.formula || '', action: k.to ? { label: 'Open the screen to act', to: k.to, query: k.query || {} } : null };
    switch (id) {
    case 'orderBook': {
        const v = sum(s.open, (o) => o.netValue);
        return out({ ...base, rule: 'Sales orders (not memos or returns) that are not fully delivered yet, at their net value.',
            parts: [{ label: 'Open sales orders', value: s.open.length, type: 'num' }], result: { label: 'Order book', value: v, type: 'money' }, total: 'netValue',
            equation: `Σ net value of ${s.open.length} open orders = ${money(v)}`,
            columns: [C('salesOrder', 'Sales order', 'code', 'sales'), C('customer', 'Customer'), C('createdOn', 'Created', 'date'), C('requestedDate', 'Due', 'date'), C('status', 'Status', 'status'), C('netValue', 'Net value', 'money')],
            rows: s.open.map((o) => ({ salesOrder: o.salesOrder, customer: `${o.soldToName || ''} (${o.soldTo})`, createdOn: o.createdOn, requestedDate: o.requestedDate, status: o.status, netValue: o.netValue, miss: !!(o.creditBlocked || o.deliveryBlock) })),
            note: 'Flagged rows are on credit or delivery block.' });
    }
    case 'backorder': {
        const short = s.wl.filter((l) => l.requestedQty > l.confirmedQty);
        const v = sum(short, (l) => (l.requestedQty - l.confirmedQty) * (l.unitPrice || 0));
        return out({ ...base, rule: 'For every open order line: cases ordered minus cases confirmed, times the price per case.',
            parts: [{ label: 'Lines short', value: short.length, type: 'num' }, { label: 'Cases short', value: sum(short, (l) => l.requestedQty - l.confirmedQty), type: 'num' }],
            result: { label: 'Backorder value', value: v, type: 'money' }, total: 'value', equation: `Σ (ordered − confirmed) × price over ${short.length} lines = ${money(v)}`,
            columns: [C('salesOrder', 'Sales order', 'code', 'sales'), C('item', 'Item', 'code'), C('customer', 'Customer'), C('material', 'Material'), C('plant', 'Plant', 'code'), C('requestedQty', 'Ordered', 'num'), C('confirmedQty', 'Confirmed', 'num'), C('shortQty', 'Short', 'num'), C('unitPrice', 'Price / case', 'money'), C('value', 'Value short', 'money')],
            rows: short.map((l) => ({ salesOrder: l.salesOrder, item: l.item, customer: `${l.soldToName || ''} (${l.soldTo})`, material: `${l.materialText || ''} (${l.material})`, plant: l.plant,
                requestedQty: l.requestedQty, confirmedQty: l.confirmedQty, shortQty: r2(l.requestedQty - l.confirmedQty), unitPrice: l.unitPrice || 0, value: r2((l.requestedQty - l.confirmedQty) * (l.unitPrice || 0)), miss: l.confirmedQty === 0 })),
            note: 'Flagged rows have nothing confirmed at all.' });
    }
    case 'stuck':
        return out({ ...base, rule: 'Open sales orders with a credit block or a delivery block: they cannot be delivered until released.',
            parts: [{ label: 'Credit block', value: s.stuck.filter((o) => o.creditBlocked).length, type: 'num' }, { label: 'Delivery block', value: s.stuck.filter((o) => !o.creditBlocked && o.deliveryBlock).length, type: 'num' }],
            result: { label: 'Stuck orders', value: s.stuck.length, type: 'num' }, equation: `${s.stuck.filter((o) => o.creditBlocked).length} on credit block + ${s.stuck.filter((o) => !o.creditBlocked && o.deliveryBlock).length} on delivery block = ${s.stuck.length}`,
            columns: [C('salesOrder', 'Sales order', 'code', 'sales'), C('customer', 'Customer'), C('block', 'Block'), C('requestedDate', 'Due', 'date'), C('netValue', 'Value held', 'money')],
            rows: s.stuck.map((o) => ({ salesOrder: o.salesOrder, customer: `${o.soldToName || ''} (${o.soldTo})`, block: o.creditBlocked ? 'Credit block' : `Delivery block ${o.deliveryBlock}`, requestedDate: o.requestedDate, netValue: o.netValue, miss: true })) });
    case 'fill': {
        const sc = s.score || { facts: [], overall: {} };
        return scorecard(sc, [], { metric: 'fill' }, base);
    }
    case 'invoiced': {
        const v = sum(s.invoiced, (b) => b.netValue);
        return out({ ...base, rule: `Invoices (billing type ZBI1 Domestic Invoice) dated from ${s.month} to today, without cancelled ones; net value before GST.`,
            parts: [{ label: 'Invoices', value: s.invoiced.length, type: 'num' }], result: { label: 'Invoiced this month', value: v, type: 'money' }, total: 'netValue', equation: `Σ net value of ${s.invoiced.length} invoices = ${money(v)}`,
            columns: [C('billingDoc', 'Invoice', 'code', 'billing'), C('billingDate', 'Date', 'date'), C('customer', 'Customer'), C('customerPo', 'Customer PO', 'code'), C('netValue', 'Net value', 'money'), C('tax', 'GST', 'money')],
            rows: s.invoiced.map((b) => ({ billingDoc: b.billingDoc, billingDate: b.billingDate, customer: `${b.soldToName || ''} (${b.soldTo})`.trim(), customerPo: b.customerPo, netValue: b.netValue, tax: b.tax, miss: !b.irn })),
            note: 'Flagged rows have no IRN yet.' });
    }
    case 'overdue': {
        const v = sum(s.overdue, (o) => o.amount);
        const all = sum(s.oi, (o) => o.amount);
        const day = (d) => Math.round((Date.parse(s.today) - Date.parse(d)) / 86400000);
        return out({ ...base, rule: 'Open invoice amounts (incl. GST) whose due date has passed. Credits and unapplied payments are not netted here.',
            parts: [{ label: 'Open on the accounts', value: all, type: 'money' }, { label: 'Of which past due', value: v, type: 'money' }],
            result: { label: 'Overdue', value: v, type: 'money', share: pct(v, all) }, total: 'amount', equation: `Σ ${s.overdue.length} open items past due = ${money(v)} (${pct(v, all) ?? 0}% of ${money(all)} open)`,
            columns: [C('billingDoc', 'Invoice', 'code', 'billing'), C('customer', 'Customer'), C('documentDate', 'Invoice date', 'date'), C('dueDate', 'Due', 'date'), C('daysOverdue', 'Days overdue', 'num'), C('amount', 'Amount', 'money')],
            rows: s.overdue.map((o) => ({ billingDoc: o.billingDoc, customer: `${o.customerName || ''} (${o.customer})`, documentDate: o.documentDate, dueDate: o.dueDate, daysOverdue: day(o.dueDate), amount: o.amount, miss: day(o.dueDate) > 30 }))
                .sort((a, b) => b.daysOverdue - a.daysOverdue),
            note: 'Flagged rows are more than 30 days overdue.' });
    }
    case 'receivable': {
        const v = sum(s.oi, (o) => o.amount);
        const day = (d) => (d ? Math.round((Date.parse(s.today) - Date.parse(d)) / 86400000) : 0);
        return out({ ...base, title: 'Due from customers', action: { label: 'Open Receivables', to: 'receivables', query: {} },
            rule: 'Every open item on the customer accounts (SAP open items, incl. GST): unpaid invoices and debit notes, less open credit notes.',
            parts: [{ label: 'Open items', value: s.oi.length, type: 'num' }, { label: 'Of which overdue', value: sum(s.overdue, (o) => o.amount), type: 'money' }],
            result: { label: 'Due from customers', value: v, type: 'money' }, total: 'amount', equation: `Σ ${s.oi.length} open items = ${money(v)}`,
            columns: [C('billingDoc', 'Invoice / credit', 'code', 'billing'), C('customer', 'Customer'), C('documentDate', 'Date', 'date'), C('dueDate', 'Due', 'date'), C('daysOverdue', 'Days overdue', 'num'), C('amount', 'Amount', 'money')],
            rows: s.oi.map((o) => ({ billingDoc: o.billingDoc, customer: `${o.customerName || ''} (${o.customer})`, documentDate: o.documentDate, dueDate: o.dueDate, daysOverdue: Math.max(0, day(o.dueDate)), amount: o.amount, miss: day(o.dueDate) > 0 && o.amount > 0 })),
            note: 'Flagged rows are past due.' });
    }
    case 'unapplied': {
        const v = sum(s.unapplied, (c) => c.amount);
        return out({ ...base, rule: 'Bank receipts not yet applied to invoices (status new, proposed or on hold).',
            parts: [{ label: 'Receipts', value: s.unapplied.length, type: 'num' }], result: { label: 'Cash to apply', value: v, type: 'money' }, total: 'amount', equation: `Σ ${s.unapplied.length} receipts = ${money(v)}`,
            columns: [C('id', 'Receipt', 'code'), C('remitter', 'Paid by'), C('utr', 'UTR', 'code'), C('match', 'Suggested match'), C('status', 'Status', 'status'), C('amount', 'Amount', 'money')],
            rows: s.unapplied.map((c) => ({ id: c.id, remitter: c.receipt?.remitter || '', utr: c.receipt?.utr || '', match: c.match?.caseLabel || '', status: c.status, amount: c.amount, miss: c.slaDueAt && c.slaDueAt < new Date().toISOString() })),
            note: 'Flagged rows are past their service time.' });
    }
    case 'claims': {
        const v = sum(s.openClaims, (c) => c.amount);
        return out({ ...base, rule: 'Retailer deductions and debit notes not yet settled, rejected or recovered.',
            parts: [{ label: 'Open claims', value: s.openClaims.length, type: 'num' }], result: { label: 'Open deductions', value: v, type: 'money' }, total: 'amount', equation: `Σ ${s.openClaims.length} open claims = ${money(v)}`,
            columns: [C('id', 'Claim', 'code'), C('customer', 'Customer', 'code'), C('reason', 'Reason'), C('customerRef', 'Retailer ref', 'code'), C('createdAt', 'Recorded', 'date'), C('status', 'Status', 'status'), C('amount', 'Amount', 'money')],
            rows: s.openClaims.map((c) => ({ id: c.id, customer: c.customer, reason: c.reasonLabel || c.reason, customerRef: c.customerRef, createdAt: String(c.createdAt || '').slice(0, 10), status: c.status, amount: c.amount,
                miss: Date.now() - Date.parse(c.createdAt || Date.now()) > 30 * 86400000 })),
            note: 'Flagged rows are older than 30 days.' });
    }
    case 'transit': {
        const rows = s.inTransit.flatMap((t) => t.items.filter((i) => i.inTransit > 0).map((i) => ({ po: t.po, lane: `${t.supplyingPlant} → ${t.receivingPlant}`, material: `${i.materialText || ''} (${i.material})`,
            inTransit: i.inTransit, transferPrice: i.transferPrice, value: r2(i.inTransit * i.transferPrice), dueDate: t.dueDate, miss: !!t.late })));
        const v = sum(rows, (r) => r.value);
        return out({ ...base, rule: 'For every stock transport order issued but not fully received: cases in transit times the transfer price.',
            parts: [{ label: 'STOs', value: s.inTransit.length, type: 'num' }, { label: 'Cases in transit', value: sum(rows, (r) => r.inTransit), type: 'num' }],
            result: { label: 'Stock in transit', value: v, type: 'money' }, total: 'value', equation: `Σ cases in transit × transfer price over ${rows.length} lines = ${money(v)}`,
            columns: [C('po', 'STO', 'code', 'sto'), C('lane', 'From → to', 'code'), C('material', 'Material'), C('inTransit', 'Cases in transit', 'num'), C('transferPrice', 'Transfer price', 'money'), C('value', 'Value', 'money'), C('dueDate', 'Expected', 'date')],
            rows, note: 'Flagged rows are late.' });
    }
    case 'compliance': {
        const rows = [...s.irnPending.map((b) => ({ document: b.billingDoc, kind: 'Invoice without IRN', date: b.billingDate, party: b.soldTo, value: b.netValue, doc: 'billing', miss: true })),
            ...s.ewbPending.map((t) => ({ document: t.po, kind: 'STO issued without e-way bill', date: t.giDate, party: `${t.supplyingPlant} → ${t.receivingPlant}`, value: t.netValue, doc: 'sto', miss: true }))];
        return out({ ...base, rule: 'Invoices that have no IRN (e-invoice) yet, plus stock transfers issued without an e-way bill. Both are GST compliance gaps.',
            parts: [{ label: 'IRN pending', value: s.irnPending.length, type: 'num' }, { label: 'E-way bill pending', value: s.ewbPending.length, type: 'num' }],
            result: { label: 'Pending', value: rows.length, type: 'num' }, equation: `${s.irnPending.length} IRN + ${s.ewbPending.length} e-way bill = ${rows.length}`,
            columns: [C('document', 'Document', 'code', 'auto'), C('kind', 'What is missing'), C('date', 'Date', 'date'), C('party', 'Customer / lane', 'code'), C('value', 'Value', 'money')], rows });
    }
    default: return null;
    }
}

// ---------------------------------------------------------------- scorecard percentages
const SCORE = ['fill', 'line', 'ontime', 'infull', 'otif', 'asn', 'grn'];
const SCORE_DEF = {
    fill: { label: 'Case fill', rule: 'Cases delivered ÷ cases on the retailer PO. Lines we rejected count as not delivered; deliveries above the PO count only up to the PO.',
        num: (o) => Math.min(o.deliveredQty, o.poQty), den: (o) => o.poQty, numLabel: 'Cases delivered (up to PO)', denLabel: 'Cases on the PO', miss: (o) => Math.min(o.deliveredQty, o.poQty) < o.poQty },
    line: { label: 'Line fill', rule: 'PO lines delivered in full ÷ PO lines. A line counts only if all its cases were delivered.',
        num: (o) => o.linesInFull, den: (o) => o.lines, numLabel: 'Lines delivered in full', denLabel: 'PO lines', miss: (o) => o.linesInFull < o.lines },
    ontime: { label: 'On time', rule: 'Orders whose last goods issue was on or before the requested delivery date ÷ orders due.',
        num: (o) => (o.onTime ? 1 : 0), den: () => 1, numLabel: 'Orders on time', denLabel: 'Orders due', miss: (o) => !o.onTime },
    infull: { label: 'In full', rule: 'Orders with every PO line delivered in full ÷ orders due.',
        num: (o) => (o.inFull ? 1 : 0), den: () => 1, numLabel: 'Orders in full', denLabel: 'Orders due', miss: (o) => !o.inFull },
    otif: { label: 'OTIF', rule: 'Orders both on time and in full ÷ orders due. One late or short line makes the whole order a miss.',
        num: (o) => (o.otif ? 1 : 0), den: () => 1, numLabel: 'Orders on time and in full', denLabel: 'Orders due', miss: (o) => !o.otif },
};

function scorecard(sc, asns, { metric, soldTo = '', shipTo = '' }, base = {}) {
    const who = [soldTo && `customer ${soldTo}`, shipTo && `DC ${shipTo}`].filter(Boolean).join(', ') || 'all retailers';
    const period = sc.from ? `orders due ${sc.from} to ${sc.until}` : '';
    if (metric === 'asn' || metric === 'grn') {
        const inWin = (t) => t && String(t).slice(0, 10) >= (sc.from || '');
        const list = asns.filter((a) => (!soldTo || a.soldTo === soldTo) && (!shipTo || a.shipTo === shipTo) && inWin(a.createdAt || a.goodsIssueDate));
        if (metric === 'asn') {
            const sent = list.filter((a) => a.appointmentAt);
            const rows = sent.map((a) => { const s = (a.history || []).find((h) => h.what === 'SENT'); const ok = !!(s && s.at <= a.appointmentAt);
                return { asn: a.id, delivery: a.delivery, sentAt: s ? s.at : null, appointmentAt: a.appointmentAt, onTime: ok ? 'Yes' : 'No', miss: !ok }; });
            const n = rows.filter((r) => !r.miss).length;
            return out({ id: 'asn', title: `ASN before the DC slot · ${who}`, rule: 'ASNs sent before the DC appointment ÷ ASNs with an appointment.', parts: [{ label: 'Sent before the slot', value: n, type: 'num' }, { label: 'ASNs with a slot', value: rows.length, type: 'num' }],
                result: { label: 'ASN on time', value: pct(n, rows.length), type: 'pct' }, equation: `${n} ÷ ${rows.length} = ${pct(n, rows.length) ?? '-'}%`,
                columns: [C('asn', 'ASN', 'code'), C('delivery', 'Delivery', 'code', 'delivery'), C('sentAt', 'Sent', 'datetime'), C('appointmentAt', 'DC slot', 'datetime'), C('onTime', 'Before slot')], rows, period });
        }
        const grns = list.filter((a) => a.grn);
        const rows = grns.map((a) => ({ asn: a.id, delivery: a.delivery, sent: Number(a.totalQty) || 0, short: Number(a.grn.shortQty) || 0, grn: a.grn.no || a.grn.grnNo || '', miss: (Number(a.grn.shortQty) || 0) > 0 }));
        const short = sum(rows, (r) => r.short); const sent = sum(rows, (r) => r.sent);
        return out({ id: 'grn', title: `Short at GRN · ${who}`, rule: 'Cases the DC received short (per its GRN) ÷ cases sent on those ASNs.', parts: [{ label: 'Cases short', value: short, type: 'num' }, { label: 'Cases sent', value: sent, type: 'num' }],
            result: { label: 'Short at GRN', value: pct(short, sent), type: 'pct' }, equation: `${num(short)} ÷ ${num(sent)} = ${pct(short, sent) ?? '-'}%`,
            columns: [C('asn', 'ASN', 'code'), C('delivery', 'Delivery', 'code', 'delivery'), C('grn', 'GRN', 'code'), C('sent', 'Cases sent', 'num'), C('short', 'Cases short', 'num')], rows, period });
    }
    const d = SCORE_DEF[metric];
    const facts = (sc.facts || []).filter((o) => (!soldTo || o.soldTo === soldTo) && (!shipTo || o.shipTo === shipTo));
    const n = sum(facts, d.num); const dn = sum(facts, d.den);
    return out({ id: metric, ...base, title: `${d.label} · ${who}`, rule: d.rule, period,
        parts: [{ label: d.numLabel, value: n, type: 'num' }, { label: d.denLabel, value: dn, type: 'num' }],
        result: { label: d.label, value: pct(n, dn), type: 'pct' }, equation: `${num(n)} ÷ ${num(dn)} = ${pct(n, dn) ?? '-'}%`,
        columns: [C('salesOrder', 'Sales order', 'code', 'sales'), C('customerPo', 'Customer PO', 'code'), C('customer', 'Customer'), C('shipTo', 'DC', 'code'), C('requestedDate', 'Due', 'date'), C('lastGoodsIssue', 'Left plant', 'date'),
            C('poQty', 'PO cases', 'num'), C('delivered', 'Delivered', 'num'), C('lines', 'PO lines', 'num'), C('linesInFull', 'Lines in full', 'num'), C('onTime', 'On time'), C('inFull', 'In full'), C('adds', 'Counts as'), C('missReason', 'Why missed')],
        rows: facts.map((o) => ({ salesOrder: o.salesOrder, customerPo: o.customerPo, customer: `${o.soldToName || ''} (${o.soldTo})`, shipTo: o.shipTo, requestedDate: o.requestedDate, lastGoodsIssue: o.lastGoodsIssue,
            poQty: o.poQty, delivered: r2(Math.min(o.deliveredQty, o.poQty)), lines: o.lines, linesInFull: o.linesInFull, onTime: o.onTime ? 'Yes' : 'No', inFull: o.inFull ? 'Yes' : 'No',
            adds: `${num(d.num(o))} / ${num(d.den(o))}`, missReason: d.miss(o) ? (o.missReason || '') : '', miss: d.miss(o) })),
        note: 'Misses are listed first. Memos and returns are not orders and are not counted.' });
}

module.exports = { overview, scorecard, OVERVIEW, SCORE };
