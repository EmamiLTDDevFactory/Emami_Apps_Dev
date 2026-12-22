/*
 * Retailer scorecard + retailer terms: how each chain / DC sees us (fill rate, on time, in full, OTIF, ASN timeliness,
 * GRN shortage) and the penalties charged for it. Industry definitions (SPS Commerce, retailer vendor manuals):
 *   fill rate = qty delivered / qty ordered;  in full = order line qty fully delivered;  on time = last goods issue on or
 *   before the requested date;  OTIF = on time AND in full, per order.  Orders are judged by due date, settleDays after it.
 * Terms per customer (targets, GRN tolerance, transit days, chase days) are settings, never constants in code.
 */
'use strict';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

const DEFAULT_TERMS = { fillRateTarget: 95, lineFillTarget: 90, otifTarget: 90, grnTolerancePct: 1, transitDays: 2, chaseDays: 30 };
const TERM_BOUNDS = { fillRateTarget: [50, 100], lineFillTarget: [50, 100], otifTarget: [50, 100], grnTolerancePct: [0, 10], transitDays: [0, 30], chaseDays: [7, 120] };
const PENALTY_REASONS = ['FILL_RATE_PENALTY', 'QC_REJECT'];

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }

function validateTerms(t) {
    const out = {};
    for (const [k, [lo, hi]] of Object.entries(TERM_BOUNDS)) {
        if (t?.[k] === undefined || t[k] === null || t[k] === '') continue;
        const v = Number(t[k]);
        if (!Number.isFinite(v) || v < lo || v > hi) throw new BadInput(`${k}: between ${lo} and ${hi}.`);
        out[k] = Math.round(v * 10) / 10;
    }
    return out;
}

/** settings value { default: {...}, customers: { '300010': {...} } } -> terms of one customer */
function termsFor(all, customer) {
    return { ...DEFAULT_TERMS, ...(all?.default || {}), ...(all?.customers?.[customer] || {}) };
}

/** Per order: what was ordered, delivered, when it left, and why it missed. */
function orderFacts(orders, deliveries) {
    const lastGi = new Map();
    for (const d of deliveries) {
        if (!d.goodsIssued || !d.goodsIssueDate) continue;
        for (const so of new Set((d.items || []).map((i) => i.salesOrder))) {
            if (!lastGi.has(so) || d.goodsIssueDate > lastGi.get(so)) lastGi.set(so, d.goodsIssueDate);
        }
    }
    // sales orders only: credit / debit memo requests and returns are not deliveries to a retailer
    return orders.filter((o) => (o.category || 'ORDER') === 'ORDER').map((o) => {
        const gi = lastGi.get(o.salesOrder) || null;
        // measured against the PO: lines we rejected count as not delivered (poQty / lines include them)
        const poQty = o.poQty ?? o.orderedQty;
        const lines = o.lines ?? 1;
        const linesInFull = o.linesInFull ?? (o.orderedQty > 0 && o.deliveredQty >= o.orderedQty - 1e-9 ? 1 : 0);
        const inFull = poQty > 0 && lines > 0 && linesInFull === lines;
        const onTime = !!(gi && o.requestedDate && gi <= o.requestedDate);
        const reason = inFull && onTime ? null
            : o.creditBlocked ? 'Credit block' : o.deliveryBlock ? 'Delivery block'
                : o.rejectedLines > 0 ? 'Lines rejected' : !inFull && o.confirmedQty < o.orderedQty ? 'Short stock' : !gi ? 'Not dispatched yet' : 'Dispatched late';
        return { ...o, poQty, lines, linesInFull, lastGoodsIssue: gi, inFull, onTime, otif: inFull && onTime, missReason: reason };
    });
}

function build({ orders = [], deliveries = [], asns = [], claims = [], terms = {}, days = 30, settleDays = 3, today = iso(Date.now()) } = {}) {
    const from = iso(Date.parse(today) - days * DAY);
    const until = iso(Date.parse(today) - settleDays * DAY);
    // judged on the due date (requested delivery date): orders due in the window and at least settleDays ago
    const facts = orderFacts(orders, deliveries).filter((o) => { const due = o.requestedDate || o.createdOn; return due >= from && due <= until; });
    const blank = () => ({ orders: 0, ordered: 0, delivered: 0, lines: 0, linesInFull: 0, inFull: 0, onTime: 0, otif: 0, value: 0, reasons: {} });
    const add = (acc, o) => {
        acc.orders++; acc.ordered += o.poQty; acc.delivered += Math.min(o.deliveredQty, o.poQty); acc.value += o.netValue || 0;
        acc.lines += o.lines; acc.linesInFull += o.linesInFull;
        if (o.inFull) acc.inFull++; if (o.onTime) acc.onTime++; if (o.otif) acc.otif++;
        if (o.missReason) acc.reasons[o.missReason] = (acc.reasons[o.missReason] || 0) + 1;
    };
    const by = new Map();
    for (const o of facts) {
        const c = by.get(o.soldTo) || by.set(o.soldTo, { soldTo: o.soldTo, soldToName: o.soldToName, ...blank(), dcs: new Map() }).get(o.soldTo);
        add(c, o);
        const dc = c.dcs.get(o.shipTo) || c.dcs.set(o.shipTo, { shipTo: o.shipTo, ...blank() }).get(o.shipTo);
        add(dc, o);
    }
    const shipName = new Map(deliveries.map((d) => [d.shipTo, d.shipToName]));
    const view = (a) => ({ orders: a.orders, fillRate: pct(a.delivered, a.ordered), lineFillRate: pct(a.linesInFull, a.lines), lines: a.lines, inFullPct: pct(a.inFull, a.orders), onTimePct: pct(a.onTime, a.orders),
        otifPct: pct(a.otif, a.orders), value: Math.round(a.value), missReasons: Object.entries(a.reasons).sort((x, y) => y[1] - x[1]).map(([reason, count]) => ({ reason, count })) });
    const inWindow = (t) => t && iso(Date.parse(t)) >= from;
    const rows = [...by.values()].map((c) => {
        const t = termsFor(terms, c.soldTo);
        const ca = asns.filter((a) => a.soldTo === c.soldTo && inWindow(a.createdAt || a.goodsIssueDate));
        const sent = ca.filter((a) => a.appointmentAt);
        const sentOnTime = sent.filter((a) => { const s = (a.history || []).find((h) => h.what === 'SENT'); return s && s.at <= a.appointmentAt; }).length;
        const grns = ca.filter((a) => a.grn);
        const grnQty = grns.reduce((s, a) => s + (Number(a.totalQty) || 0), 0);
        const grnShort = grns.reduce((s, a) => s + (Number(a.grn.shortQty) || 0), 0);
        const pen = claims.filter((x) => x.customer === c.soldTo && PENALTY_REASONS.includes(x.reason) && inWindow(x.createdAt));
        const v = view(c);
        const below = [];
        if (v.fillRate !== null && v.fillRate < t.fillRateTarget) below.push(`Case fill ${v.fillRate}% (target ${t.fillRateTarget}%)`);
        if (v.lineFillRate !== null && v.lineFillRate < t.lineFillTarget) below.push(`Line fill ${v.lineFillRate}% (target ${t.lineFillTarget}%)`);
        if (v.otifPct !== null && v.otifPct < t.otifTarget) below.push(`OTIF ${v.otifPct}% (target ${t.otifTarget}%)`);
        return { soldTo: c.soldTo, soldToName: c.soldToName, ...v, targets: { fillRate: t.fillRateTarget, lineFill: t.lineFillTarget, otif: t.otifTarget },
            asnOnTimePct: pct(sentOnTime, sent.length), grnShortPct: pct(grnShort, grnQty), penalties: pen.length, penaltyValue: Math.round(pen.reduce((s, x) => s + x.amount, 0)),
            below, dcs: [...c.dcs.values()].map((d) => ({ shipTo: d.shipTo, shipToName: shipName.get(d.shipTo) || d.shipTo, ...view(d) })).sort((a, b) => (a.otifPct ?? 101) - (b.otifPct ?? 101)) };
    }).sort((a, b) => b.below.length - a.below.length || (a.otifPct ?? 101) - (b.otifPct ?? 101));
    const all = blank();
    facts.forEach((o) => add(all, o));
    return { from, until, days, overall: view(all), rows, facts };
}

/**
 * GRN against the ASN: a shortage inside the customer's tolerance is written off; above it a dispute is opened with
 * the proof of dispatch already attached. unitValue = value per case (from the order).
 */
function grnOutcome(asn, grn, terms, unitValue) {
    const total = Number(asn.totalQty) || 0;
    const short = Math.max(0, Number(grn.shortQty) || 0);
    if (!short) return { kind: 'FULL', text: 'Received in full.' };
    const shortPct = pct(short, total) ?? 100;
    const value = Math.round(short * (Number(unitValue) || 0) * 100) / 100;
    if (shortPct <= terms.grnTolerancePct) {
        return { kind: 'WITHIN_TOLERANCE', shortPct, value, text: `${short} short (${shortPct}%) - within the ${terms.grnTolerancePct}% tolerance, write off.` };
    }
    return { kind: 'DISPUTE', shortPct, value, chaseBy: iso(Date.now() + terms.chaseDays * DAY),
        text: `${short} short (${shortPct}%) - above the ${terms.grnTolerancePct}% tolerance: dispute opened with ASN${asn.lrNo ? ', LR' : ''} and GRN as proof.` };
}

/** A penalty on a PO we delivered in full and on time can be contested. */
function contestable(claim, facts) {
    if (!PENALTY_REASONS.includes(claim.reason) || !claim.customerPo) return null;
    const o = facts.find((f) => f.customerPo === claim.customerPo && f.soldTo === claim.customer);
    if (!o) return null;
    return o.otif ? `PO ${claim.customerPo} was delivered in full and on time (goods issue ${o.lastGoodsIssue}) - contest this penalty.` : null;
}

module.exports = { build, orderFacts, termsFor, validateTerms, grnOutcome, contestable, DEFAULT_TERMS, PENALTY_REASONS, BadInput };
