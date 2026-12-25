/*
   SAP documents in bulk: sales orders, deliveries, goods issue, invoices (and BOP results via bop runs).
   A batch = up to 500 documents of one action. Check run (TestRun, nothing saved) answers at once; a real run is a job:
   saved as entity 'batch' (RUNNING), answered 202, worked in chunks of CHUNK documents per SAP call (one POST to
   DocRequestSet each), at most PAR chunks of one batch at once and all SAP calls through the app-wide sapSlot.
   Every chunk carries RequestId = <batch>-<chunk>: if a call times out and is retried, SAP returns the documents it
   already created for that id instead of creating them again (ZMT_DOC_IDEMP, written in the same LUW as the documents).
   The browser's Idempotency-Key makes a double click / re-submit return the same batch.

   ASN (advance shipping notice) is built here from a goods-issued delivery (items, batches, expiry, EAN, appointment)
   and kept as entity 'asn' - Modern Trade retailers book the receiving slot against it.
*/
const sap = require('./sap');
const G = require('./guard');

const CHUNK = 25;
const PAR = 2;
const MAX_DOCS = 500;
const ACTIONS = {
    CREATE_SO: { label: 'Create sales orders', role: 'operator', no: 'salesOrder' },
    CREATE_DELIVERY: { label: 'Create deliveries', role: 'operator', no: 'delivery' },
    POST_GI: { label: 'Post goods issue', role: 'operator', no: 'materialDoc' },
    CREATE_BILLING: { label: 'Create invoices', role: 'finance', no: 'billingDoc' },
    CREATE_MEMO: { label: 'Create credit / debit memo requests and returns', role: 'finance', no: 'salesOrder' },
    CHANGE_SO: { label: 'Change sales documents', role: 'operator', no: 'salesOrder' },
    REVERSE_GI: { label: 'Reverse goods issue', role: 'operator', no: 'materialDoc' },
    DELETE_DELIVERY: { label: 'Delete deliveries', role: 'operator', no: 'delivery' },
    CANCEL_BILLING: { label: 'Cancel invoices', role: 'finance', no: 'cancellationDoc' },
    BILL_MEMO: { label: 'Bill credit / debit memos and returns credits', role: 'finance', no: 'billingDoc' },
    RECEIVE_RETURN: { label: 'Receive returned goods (returns delivery + goods receipt)', role: 'operator', no: 'delivery' },
    CREATE_STO: { label: 'Create stock transport orders', role: 'operator', no: 'po' },
    CHANGE_STO: { label: 'Change stock transport orders', role: 'operator', no: 'po' },
    STO_DELIVERY: { label: 'Create STO deliveries', role: 'operator', no: 'delivery' },
    STO_DELETE_DELIVERY: { label: 'Delete STO deliveries', role: 'operator', no: 'delivery' },
    STO_GI: { label: 'Post STO goods issue', role: 'operator', no: 'materialDoc' },
    STO_REVERSE_GI: { label: 'Reverse STO goods issue', role: 'operator', no: 'materialDoc' },
    STO_INVOICE: { label: 'Create STO tax invoices', role: 'finance', no: 'billingDoc' },
    STO_RECEIVE: { label: 'Post STO goods receipts', role: 'operator', no: 'materialDoc' },
};
const CATEGORIES = ['CREDIT_REQ', 'DEBIT_REQ', 'RETURN'];

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }

const CODE = /^[A-Za-z0-9]{1,18}$/;
const DOCNO = /^\d{1,10}$/;
const ITEM = /^\d{1,6}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const code = (v, what, req = true) => {
    const s = str(v, 18).toUpperCase();
    if (!s && !req) return '';
    if (!CODE.test(s)) throw new BadInput(`${what}: not a valid code`);
    return s;
};
const qty = (v, what) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0 || n > 1e7) throw new BadInput(`${what}: quantity must be above 0`);
    return Math.round(n * 1000) / 1000;
};
const refItem = (v, what) => {
    if (!ITEM.test(String(v ?? ''))) throw new BadInput(`${what}: the invoice item it refers to`);
    return String(v).padStart(6, '0');
};
const date = (v, what, req = false) => {
    const s = str(v, 10);
    if (!s && !req) return '';
    if (!DATE.test(s) || Number.isNaN(Date.parse(s))) throw new BadInput(`${what}: give a date as YYYY-MM-DD`);
    return s;
};

/** Validate + normalise the documents of one action; checks the user's data scope (sales orgs, plants). */
function validate(action, docs, scope) {
    if (!ACTIONS[action]) throw new BadInput('Unknown action.');
    if (!Array.isArray(docs) || !docs.length) throw new BadInput('No documents in the request.');
    if (docs.length > MAX_DOCS) throw new BadInput(`At most ${MAX_DOCS} documents in one batch.`);
    const inOrg = (o) => !scope?.salesOrgs?.length || scope.salesOrgs.includes(o);
    const inPlant = (p) => !scope?.plants?.length || scope.plants.includes(p);
    const today = new Date().toISOString().slice(0, 10);
    return docs.map((d, i) => {
        const ref = str(d?.ref, 40) || String(i + 1);
        const at = `Document ${ref}`;
        if (action === 'CREATE_SO') {
            const out = {
                ref, orderType: code(d.orderType || 'ZOD1', `${at} order type`), salesOrg: code(d.salesOrg, `${at} sales org`), distChannel: code(d.distChannel, `${at} channel`),
                division: code(d.division, `${at} division`), soldTo: code(d.soldTo, `${at} sold-to`), shipTo: code(d.shipTo || d.soldTo, `${at} ship-to`),
                customerPo: str(d.customerPo, 35), customerPoDate: date(d.customerPoDate, `${at} PO date`), poValidTo: date(d.poValidTo, `${at} PO valid to`),
                requestedDate: date(d.requestedDate, `${at} requested date`, true), source: ['EDI', 'PORTAL', 'EMAIL', 'MANUAL'].includes(d.source) ? d.source : 'MANUAL',
                items: (Array.isArray(d.items) ? d.items : []).slice(0, 101).map((it, k) => ({ material: code(it.material, `${at} item ${k + 1} material`), plant: code(it.plant, `${at} item ${k + 1} plant`),
                    quantity: qty(it.quantity, `${at} item ${k + 1}`), uom: str(it.uom, 3).toUpperCase() })),
            };
            if (!out.items.length || out.items.length > 100) throw new BadInput(`${at}: 1-100 items`);
            if (!out.customerPo && !str(d.poException, 200)) throw new BadInput(`${at}: give the customer PO number (or the reason there is none)`);
            if (out.requestedDate < today) throw new BadInput(`${at}: the requested date is in the past`);
            if (!inOrg(out.salesOrg)) throw Object.assign(new Error(`${at}: sales org ${out.salesOrg} is outside your scope`), { status: 403 });
            const badPlant = out.items.find((it) => !inPlant(it.plant));
            if (badPlant) throw Object.assign(new Error(`${at}: plant ${badPlant.plant} is outside your scope`), { status: 403 });
            return out;
        }
        if (action === 'CREATE_DELIVERY') {
            const lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 201).map((l, k) => {
                if (!DOCNO.test(String(l.salesOrder)) || !ITEM.test(String(l.item))) throw new BadInput(`${at} line ${k + 1}: order / item number`);
                return { salesOrder: String(l.salesOrder), item: String(l.item).padStart(6, '0'), qty: qty(l.qty, `${at} line ${k + 1}`), plant: str(l.plant, 4) };
            });
            if (!lines.length || lines.length > 200) throw new BadInput(`${at}: 1-200 lines`);
            const bad = lines.find((l) => l.plant && !inPlant(l.plant));
            if (bad) throw Object.assign(new Error(`${at}: plant ${bad.plant} is outside your scope`), { status: 403 });
            return { ref, lines: lines.map(({ plant, ...l }) => l) }; // eslint-disable-line no-unused-vars
        }
        if (action === 'CREATE_MEMO') {
            const category = str(d.category, 12);
            if (!CATEGORIES.includes(category)) throw new BadInput(`${at}: document type must be credit memo request, debit memo request or return`);
            const out = { ref, category, salesOrg: code(d.salesOrg, `${at} sales org`), distChannel: code(d.distChannel, `${at} channel`), division: code(d.division, `${at} division`),
                soldTo: code(d.soldTo, `${at} customer`), orderReason: code(d.orderReason, `${at} order reason`), referenceDoc: DOCNO.test(String(d.referenceDoc || '')) ? String(d.referenceDoc) : '',
                customerPo: str(d.customerPo, 35), note: str(d.note, 255),
                items: (Array.isArray(d.items) ? d.items : []).slice(0, 51).map((it, k) => ({ material: code(it.material, `${at} item ${k + 1} material`), plant: code(it.plant, `${at} item ${k + 1} plant`),
                    quantity: qty(it.quantity, `${at} item ${k + 1}`), price: Number(it.price) > 0 && Number(it.price) < 1e8 ? Math.round(Number(it.price) * 100) / 100 : 0,
                    ...(category === 'RETURN' ? { refItem: refItem(it.refItem, `${at} item ${k + 1}`), batch: str(it.batch, 10) } : {}) })) };
            if (!out.items.length || out.items.length > 50) throw new BadInput(`${at}: 1-50 items`);
            if (category === 'RETURN') {
                // a return always refers to the invoice it reverses (SAP: return order with reference to the billing document)
                if (!out.referenceDoc) throw new BadInput(`${at}: a return needs the invoice number it refers to`);
                out.items.forEach((it) => { it.price = 0; }); // the price always comes from the invoice
            }
            if (!inOrg(out.salesOrg)) throw Object.assign(new Error(`${at}: sales org ${out.salesOrg} is outside your scope`), { status: 403 });
            return out;
        }
        if (action === 'CHANGE_SO') {
            if (!DOCNO.test(String(d.salesOrder))) throw new BadInput(`${at}: sales document number`);
            const out = { ref, salesOrder: String(d.salesOrder), expectedEtag: str(d.expectedEtag, 400) || undefined };
            if (d.customerPo !== undefined) out.customerPo = str(d.customerPo, 35);
            if (d.poValidTo !== undefined) out.poValidTo = date(d.poValidTo, `${at} PO valid to`);
            if (d.deliveryBlock !== undefined) out.deliveryBlock = d.deliveryBlock ? code(d.deliveryBlock, `${at} delivery block`) : '';
            if (d.billingBlock !== undefined) out.billingBlock = d.billingBlock ? code(d.billingBlock, `${at} billing block`) : '';
            if (d.releaseCredit === true) out.releaseCredit = true;
            out.items = (Array.isArray(d.items) ? d.items : []).slice(0, 101).map((c, k) => {
                if (!ITEM.test(String(c.item))) throw new BadInput(`${at} change ${k + 1}: item number`);
                const x = { item: String(c.item).padStart(6, '0') };
                if (c.qty !== undefined) x.qty = qty(c.qty, `${at} item ${c.item}`);
                if (c.reject) x.reject = code(c.reject, `${at} item ${c.item} rejection reason`);
                if (c.requestedDate) x.requestedDate = date(c.requestedDate, `${at} item ${c.item} date`);
                if (c.deliveryPriority) x.deliveryPriority = code(c.deliveryPriority, `${at} item ${c.item} priority`);
                return x;
            });
            out.addItems = (Array.isArray(d.addItems) ? d.addItems : []).slice(0, 51).map((a, k) => ({ material: code(a.material, `${at} new item ${k + 1} material`), plant: code(a.plant, `${at} new item ${k + 1} plant`), quantity: qty(a.quantity, `${at} new item ${k + 1}`) }));
            const badPlant = out.addItems.find((a) => !inPlant(a.plant));
            if (badPlant) throw Object.assign(new Error(`${at}: plant ${badPlant.plant} is outside your scope`), { status: 403 });
            return out;
        }
        if (action === 'REVERSE_GI' || action === 'DELETE_DELIVERY') {
            if (!DOCNO.test(String(d.delivery))) throw new BadInput(`${at}: delivery number`);
            return { ref, delivery: String(d.delivery), reason: str(d.reason, 200) };
        }
        if (action === 'CANCEL_BILLING') {
            if (!DOCNO.test(String(d.billingDoc))) throw new BadInput(`${at}: billing document number`);
            return { ref, billingDoc: String(d.billingDoc), reason: str(d.reason, 200) };
        }
        if (action === 'RECEIVE_RETURN') {
            if (!DOCNO.test(String(d.salesOrder))) throw new BadInput(`${at}: return order number`);
            const lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 101).filter((l) => Number(l?.qty) > 0).map((l, k) => {
                if (!ITEM.test(String(l.item))) throw new BadInput(`${at} line ${k + 1}: item number`);
                return { item: String(l.item).padStart(6, '0'), qty: qty(l.qty, `${at} line ${k + 1}`) };
            });
            if (!lines.length || lines.length > 100) throw new BadInput(`${at}: give the quantity received on at least one item`);
            return { ref, salesOrder: String(d.salesOrder), lines, storageLocation: d.storageLocation ? code(d.storageLocation, `${at} storage location`) : '' };
        }
        if (action === 'BILL_MEMO') {
            if (!DOCNO.test(String(d.salesOrder))) throw new BadInput(`${at}: memo request number`);
            return { ref, salesOrder: String(d.salesOrder) };
        }
        if (action === 'CREATE_STO') {
            const out = { ref, supplyingPlant: code(d.supplyingPlant, `${at} supplying plant`), receivingPlant: code(d.receivingPlant, `${at} receiving plant`),
                deliveryDate: date(d.deliveryDate, `${at} delivery date`), note: str(d.note, 255),
                items: (Array.isArray(d.items) ? d.items : []).slice(0, 201).map((it, k) => ({ material: code(it.material, `${at} item ${k + 1} material`), quantity: qty(it.quantity, `${at} item ${k + 1}`) })) };
            if (!out.items.length || out.items.length > 200) throw new BadInput(`${at}: 1-200 items`);
            if (out.deliveryDate && out.deliveryDate < today) throw new BadInput(`${at}: the delivery date is in the past`);
            if (!inPlant(out.supplyingPlant) && !inPlant(out.receivingPlant)) throw Object.assign(new Error(`${at}: both plants are outside your scope`), { status: 403 });
            return out;
        }
        if (action.startsWith('STO_') || action === 'CHANGE_STO') {
            if (!/^\d{10}$/.test(String(d.po))) throw new BadInput(`${at}: stock transport order number`);
            const out = { ref, po: String(d.po), reason: str(d.reason, 200) };
            if (action === 'STO_RECEIVE') {
                out.items = (Array.isArray(d.items) ? d.items : []).slice(0, 201).map((l, k) => ({ item: String(l.item || '').replace(/\D/g, '').padStart(5, '0').slice(-5), qty: qty(l.qty, `${at} line ${k + 1}`) }));
                out.closeShort = d.closeShort === true;
            }
            if (action === 'CHANGE_STO') {
                out.delete = d.delete === true;
                out.deliveryDate = date(d.deliveryDate, `${at} delivery date`);
                out.items = (Array.isArray(d.items) ? d.items : []).slice(0, 201).map((l, k) => ({ item: String(l.item || '').replace(/\D/g, '').padStart(5, '0').slice(-5), qty: qty(l.qty, `${at} line ${k + 1}`) }));
            }
            return out;
        }
        if (action === 'POST_GI') {
            if (!DOCNO.test(String(d.delivery))) throw new BadInput(`${at}: delivery number`);
            return { ref, delivery: String(d.delivery) };
        }
        const dls = (Array.isArray(d.deliveries) ? d.deliveries : []).map(String);
        if (!dls.length || dls.length > 50 || dls.some((x) => !DOCNO.test(x))) throw new BadInput(`${at}: 1-50 delivery numbers`);
        return { ref, deliveries: [...new Set(dls)] };
    });
}

/** Work through the documents in chunks; onProgress(results so far). */
async function runChunks(action, docs, { testRun, requestId, onProgress, user }) {
    const chunks = [];
    for (let i = 0; i < docs.length; i += CHUNK) chunks.push(docs.slice(i, i + CHUNK));
    const results = new Array(chunks.length);
    let next = 0;
    const worker = async () => {
        while (next < chunks.length) {
            const n = next++;
            try {
                const r = await G.sapSlot(() => sap.write(action, chunks[n], { testRun, requestId: `${requestId}-${n}`, user }));
                const byRef = new Map((r.results || []).map((x) => [String(x.ref), x]));
                results[n] = chunks[n].map((d) => byRef.get(String(d.ref)) || { ref: d.ref, ok: false, messages: [{ type: 'E', text: 'SAP returned no result for this document - check in SAP before retrying.' }], unknown: true });
            } catch (e) {
                results[n] = chunks[n].map((d) => ({ ref: d.ref, ok: false, messages: [{ type: 'E', text: e.status === 504 ? e.message : `Not sent: ${e.message}` }], unknown: e.status === 504 }));
            }
            if (onProgress) await onProgress(results.flat().filter(Boolean)).catch(() => {});
        }
    };
    await Promise.all(Array.from({ length: Math.min(PAR, chunks.length) }, worker));
    return results.flat();
}

const summary = (results) => ({ total: results.length, ok: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length,
    unknown: results.filter((r) => r.unknown).length });

// ---------------------------------------------------------------- worklists for the bulk screens

/** Order lines that can be delivered now: confirmed > delivered, no block; proposed grouping = ship-to + plant. */
function deliverable(worklist) {
    const lines = worklist.filter((l) => l.confirmedQty - l.deliveredQty > 0 && !l.deliveryBlock && !l.creditBlocked)
        .map((l) => ({ salesOrder: l.salesOrder, item: l.item, plant: l.plant, shipTo: l.shipTo, shipToName: l.shipToName, soldTo: l.soldTo, soldToName: l.soldToName,
            material: l.material, materialText: l.materialText, qty: l.confirmedQty - l.deliveredQty, uom: l.uom, requestedDate: l.requestedDate, customerPo: l.customerPo,
            appointmentAt: l.appointmentAt, value: Math.round((l.confirmedQty - l.deliveredQty) * (l.unitPrice || 0)) }));
    const groups = new Map();
    for (const l of lines) {
        const k = `${l.plant}|${l.shipTo}`;
        if (!groups.has(k)) groups.set(k, { key: k, plant: l.plant, shipTo: l.shipTo, shipToName: l.shipToName, soldToName: l.soldToName, lines: [], value: 0, earliest: l.requestedDate });
        const g = groups.get(k);
        g.lines.push(l); g.value += l.value;
        if (l.requestedDate && l.requestedDate < g.earliest) g.earliest = l.requestedDate;
    }
    return [...groups.values()].sort((a, b) => String(a.earliest).localeCompare(String(b.earliest)) || b.value - a.value);
}

/** Goods-issued, unbilled deliveries, grouped by payer (one invoice per payer by default, SAP splits further if needed). */
function billable(deliveries) {
    return deliveries.filter((d) => !d.billed).map((d) => ({ delivery: d.delivery, soldTo: d.soldTo, soldToName: d.soldToName, shipTo: d.shipTo, plant: d.plant,
        goodsIssued: !!d.goodsIssued, createdOn: d.createdOn, customerPo: d.customerPo, items: d.items?.length || 0,
        blocked: d.goodsIssued ? '' : 'Goods issue not posted' }));
}

// ---------------------------------------------------------------- ASN

function buildAsn(delivery, { appointmentAt, vehicleNo, transporter, lrNo, note } = {}) {
    if (!delivery.goodsIssued) throw new BadInput('Post the goods issue first - an ASN is sent for goods that have left the plant.');
    const veh = str(vehicleNo, 15).toUpperCase();
    if (veh && !/^[A-Z0-9 -]{4,15}$/.test(veh)) throw new BadInput('Vehicle number: letters and digits only.');
    if (appointmentAt && Number.isNaN(Date.parse(appointmentAt))) throw new BadInput('Appointment: give a date and time.');
    return {
        delivery: delivery.delivery, soldTo: delivery.soldTo, soldToName: delivery.soldToName, shipTo: delivery.shipTo, shipToName: delivery.shipToName, plant: delivery.plant,
        customerPo: delivery.customerPo, goodsIssueDate: delivery.goodsIssueDate, billingDoc: delivery.billingDoc || null,
        appointmentAt: appointmentAt ? new Date(appointmentAt).toISOString() : null, vehicleNo: veh, transporter: str(transporter, 60), lrNo: str(lrNo, 30), note: str(note, 300),
        items: (delivery.items || []).map((i) => ({ item: i.item, material: i.material, materialText: i.materialText, ean: i.ean || '', qty: i.qty, uom: i.uom, batch: i.batch || '',
            mfgDate: i.mfgDate || null, expiryDate: i.expiryDate || null, salesOrder: i.salesOrder })),
        totalQty: (delivery.items || []).reduce((a, i) => a + Number(i.qty || 0), 0),
    };
}

module.exports = { CATEGORIES, ACTIONS, validate, runChunks, summary, deliverable, billable, buildAsn, BadInput, MAX_DOCS, CHUNK };
