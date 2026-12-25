'use strict';
/**
 * Stock transport orders from SAP (ZI_MT_StoItem = EKKO/EKPO + EKPV/TVRO + EKBE GI/GR + delivery + billing + IRN /
 * e-way bill) shaped into what the Stock transfers screen shows: one STO with its items, status, the step list
 * (order -> delivery -> goods issue 641 -> tax invoice / challan -> goods receipt 101), due date and lateness.
 * Lanes come from ZI_MT_StoLane (supplying -> receiving plant pairs actually used, with route transit time / distance).
 * Pure functions: no SAP calls here, so they are tested without SAP.
 */

const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const r3 = (n) => Math.round(n * 1000) / 1000;
const DAY = 86400000;
// SAP fills an empty e-way bill / document number with zeros: treat those as "none"
const doc = (v) => { const s = String(v ?? '').trim(); return s && !/^0+$/.test(s) ? s : null; };
const iso = (v) => (v ? String(v).slice(0, 10) : null);
const addDays = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const EWB_THRESHOLD = 50000; // GST rule: e-way bill for consignments of Rs 50,000 and more

/** TVRO transit time is held as days (e.g. "4" or "4.00"); anything unusable falls back to 3 days. */
const leadDays = (t) => { const n = Math.ceil(num(t)); return n > 0 && n < 60 ? n : 3; };
const km = (dist, unit) => (String(unit || '').toUpperCase() === 'KM' || !unit ? Math.round(num(dist)) : 0);

function statusOf(t) {
    if (t.deleted) return 'DELETED';
    const qty = t.items.reduce((a, i) => a + i.qty, 0);
    const rec = t.items.reduce((a, i) => a + i.received, 0);
    if (t.closed || (qty && rec >= qty)) return 'COMPLETED';
    if (rec > 0) return 'PARTIALLY_RECEIVED';
    if (t.giDoc) return 'IN_TRANSIT';
    if (t.delivery) return 'DELIVERY_CREATED';
    return 'OPEN';
}

function stepsOf(t, status, taxed, ewbNeeded) {
    return [
        { key: 'PO', label: 'Stock transport order', state: 'done', detail: `${t.po} (${t.docType})` },
        { key: 'DELIVERY', label: 'Outbound delivery (NL)', state: t.delivery ? 'done' : t.deleted ? 'todo' : 'active', detail: t.delivery || 'Create the delivery at the supplying plant' },
        { key: 'GI', label: 'Goods issue (641)', state: t.giDoc ? 'done' : t.delivery ? 'active' : 'todo', detail: t.giDoc ? `${t.giDoc} on ${t.giDate}` : t.delivery ? 'Post the goods issue' : 'After the delivery' },
        taxed ? { key: 'INVOICE', label: `STO tax invoice + IRN${ewbNeeded ? ' + e-way bill' : ''}`, state: t.billingDoc ? 'done' : t.giDoc ? 'active' : 'todo',
            detail: t.billingDoc ? `${t.billingDoc}${t.ewayBill ? ` · e-way bill ${t.ewayBill}` : ''}` : t.giDoc ? 'Create the tax invoice' : 'After the goods issue' }
            : { key: 'INVOICE', label: 'Delivery challan (same state)', state: t.giDoc || t.billingDoc ? 'done' : 'todo',
                detail: t.billingDoc ? `Billing document ${t.billingDoc} (same state, no GST invoice needed)` : 'No tax invoice inside one state' },
        { key: 'GR', label: 'Goods receipt (101)', state: status === 'COMPLETED' ? 'done' : (t.giDoc && (!taxed || t.billingDoc)) ? 'active' : 'todo',
            detail: t.grDocs.length ? t.grDocs.join(', ') : 'At the receiving plant' },
    ];
}

/** Item rows of ZI_MT_StoItem -> STOs, newest first. today = yyyy-mm-dd. */
function shapeStos(rows, today) {
    const by = new Map();
    for (const r of rows) {
        const po = String(r.PurchaseOrder || '');
        if (!po) continue;
        let t = by.get(po);
        if (!t) {
            t = { po, docType: r.DocType || '', supplyingPlant: r.SupplyingPlant || '', receivingPlant: r.ReceivingPlant || '', supplyingState: r.SupplyingState || '', receivingState: r.ReceivingState || '',
                createdOn: iso(r.CreatedOn), createdBy: r.CreatedBy || '', deliveryDate: iso(r.DeliveryDate), currency: r.Currency || 'INR', route: r.Route || '',
                leadTimeDays: leadDays(r.TransitTime), distanceKm: km(r.Distance, r.DistanceUnit), items: [], grDocs: new Set(), allDeleted: true, allDone: true,
                delivery: null, giDoc: null, giDate: null, billingDoc: null, irn: null, ewayBill: null, ewbValidTo: null, grDate: null };
            by.set(po, t);
        }
        const deleted = !!String(r.DeletionFlag || '').trim();
        const done = r.DeliveryCompleted === true || r.DeliveryCompleted === 'X';
        if (!deleted) t.allDeleted = false;
        if (!deleted && !done) t.allDone = false;
        if (deleted) continue; // a deleted line is not part of the transfer
        const qty = num(r.Quantity), issued = num(r.IssuedQty), received = num(r.ReceivedQty);
        t.items.push({ item: String(r.Item || ''), material: r.Material || '', materialText: r.MaterialText || '', qty, uom: r.Uom || '', issued, received,
            openQty: done ? 0 : r3(Math.max(0, qty - received)), inTransit: r3(Math.max(0, issued - received)), transferPrice: qty ? r3(num(r.NetValue) / qty) : 0, netValue: num(r.NetValue) });
        // latest document of the STO wins (the view gives the last one per item)
        const later = (a, b) => (!a || (b && b > a) ? b : a);
        t.delivery = later(t.delivery, doc(r.Delivery));
        if (doc(r.GiDoc) && (!t.giDate || iso(r.GiDate) > t.giDate)) { t.giDoc = doc(r.GiDoc); t.giDate = iso(r.GiDate); }
        t.billingDoc = later(t.billingDoc, doc(r.BillingDoc));
        t.irn = t.irn || doc(r.Irn);
        if (doc(r.EwayBill)) { t.ewayBill = doc(r.EwayBill); t.ewbValidTo = iso(r.EwbValidTo); }
        if (doc(r.GrDoc)) { t.grDocs.add(doc(r.GrDoc)); t.grDate = later(t.grDate, iso(r.GrDate)); }
    }
    const out = [];
    for (const t of by.values()) {
        t.deleted = t.allDeleted;
        t.closed = !t.deleted && t.allDone; // every line "delivery completed" = closed short or fully received
        t.grDocs = [...t.grDocs].sort();
        const status = statusOf(t);
        const taxed = !!(t.supplyingState && t.receivingState && t.supplyingState !== t.receivingState);
        const value = r3(t.items.reduce((a, i) => a + i.netValue, 0));
        const ewbNeeded = taxed && value >= EWB_THRESHOLD;
        const due = t.giDate ? addDays(t.giDate, t.leadTimeDays) : t.deliveryDate || t.createdOn;
        out.push({ po: t.po, docType: t.docType, supplyingPlant: t.supplyingPlant, receivingPlant: t.receivingPlant, createdOn: t.createdOn, createdBy: t.createdBy, deliveryDate: t.deliveryDate,
            note: t.route ? `Route ${t.route}` : '', status, gstTreatment: taxed ? 'TAX_INVOICE' : 'DELIVERY_CHALLAN', leadTimeDays: t.leadTimeDays, distanceKm: t.distanceKm, netValue: value, currency: t.currency,
            delivery: t.delivery, giDoc: t.giDoc, giDate: t.giDate, billingDoc: t.billingDoc, irn: t.irn, ewayBill: t.ewayBill, ewbValidTo: t.ewbValidTo,
            ewbStatus: !ewbNeeded ? 'NOT_REQUIRED' : t.ewayBill ? 'GENERATED' : 'PENDING', grDocs: t.grDocs, grDate: t.grDate, dueDate: due,
            late: ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(status) && !!due && due < today,
            // closed short: what was issued and never received stays in transit as a loss
            transitLoss: t.closed ? r3(t.items.reduce((a, i) => a + Math.max(0, i.issued - i.received), 0)) : 0,
            items: t.items.map(({ netValue, ...i }) => i), steps: stepsOf(t, status, taxed, ewbNeeded) }); // eslint-disable-line no-unused-vars
    }
    return out.sort((a, b) => String(b.createdOn).localeCompare(String(a.createdOn)) || b.po.localeCompare(a.po));
}

/** ZI_MT_StoLane rows (one per lane + doc type + route) -> one lane per supplying/receiving plant, the most used route wins. */
function shapeLanes(rows, today = new Date().toISOString().slice(0, 10)) {
    const by = new Map();
    const cutoff = addDays(today, -3 * 365); // lanes not used for 3 years are history, not choices
    for (const r of rows) {
        if (iso(r.LastUsed) && iso(r.LastUsed) < cutoff) continue;
        const k = `${r.SupplyingPlant}|${r.ReceivingPlant}`;
        const n = num(r.OrderCount);
        const cur = by.get(k);
        if (cur && cur.n >= n) continue;
        const taxed = !!(r.SupplyingState && r.ReceivingState && r.SupplyingState !== r.ReceivingState);
        by.set(k, { n, lane: { supplyingPlant: r.SupplyingPlant, receivingPlant: r.ReceivingPlant, leadTimeDays: leadDays(r.TransitTime), docType: r.DocType || '',
            gstTreatment: taxed ? 'TAX_INVOICE' : 'DELIVERY_CHALLAN', transferPricePct: 0, ewbThreshold: EWB_THRESHOLD, distanceKm: km(r.Distance, r.DistanceUnit), active: true,
            supplyingState: r.SupplyingState || '', receivingState: r.ReceivingState || '', route: r.Route || '', lastUsed: iso(r.LastUsed), orderCount: n } });
    }
    return [...by.values()].map((x) => x.lane).sort((a, b) => a.supplyingPlant.localeCompare(b.supplyingPlant) || a.receivingPlant.localeCompare(b.receivingPlant));
}

module.exports = { shapeStos, shapeLanes, statusOf };
