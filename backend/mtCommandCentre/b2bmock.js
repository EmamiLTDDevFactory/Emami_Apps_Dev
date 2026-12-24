/*
   Demo SAP side of the retailer PO conversion (until ZMT_O2C_SRV B2bPoSet / B2B_* actions are live):
   staging tables ZB2B_PO_HEADER / ZB2B_PO_ITEM, RD master ZSD_MT_RD_MASTER, ZMT_CUST (freshness, transit days),
   ZMT_B2B_RULE (price mode / tolerance), exclusions ZXL1, sales status MVKE-VMSTA, MRP records A926 / A974 / A840,
   CRS codes ZSD_CRS_AUTH. Conversion runs the rules of b2b.js and creates the orders through mock.write('CREATE_SO').

   The demo world starts as if the midnight job has run: four POs converted (with exceptions in every queue), two POs
   that arrived after midnight wait for the next run.
*/
const mock = require('./mock');
const B2B = require('./b2b');

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const t0 = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.getTime(); };
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const mat = (m) => mock.matByCode.get(m);
const perPc = (m) => r2(mat(m)[4] / mat(m)[5]);
const newMrp = (m) => Math.round(mat(m)[4] / mat(m)[5] * 1.9);
const oldMrp = (m) => Math.round(mat(m)[4] / mat(m)[5] * 1.75);
const VARIANT_SET = new Set(mock.VARIANTS.map((v) => v[0]));
const materialMrp = (m) => (VARIANT_SET.has(m) ? oldMrp(m) : newMrp(m)); // A926: the current MRP of the material

const CRS = { F10001: 'CRS-NAV200', F10011: 'CRS-NAV200', F20001: 'CRS-BORO80', F20011: 'CRS-BORO80', F10002: 'CRS-NAV100', F20002: 'CRS-BORO40' };
const CRS_AUTH = { 'CRS-NAV100': ['CRS-NAV200'], 'CRS-BORO40': ['CRS-BORO80'] };
const SALES_STATUS = { F40002: 'Z9 - Phased out' };
const EXCLUSIONS = [{ soldTo: '300020', material: 'F30003' }];

function masters() {
    return {
        cust: { 300010: { freshness: 60, transitDays: 2 }, 300020: { freshness: 70, transitDays: 3 }, 300030: { freshness: 50, transitDays: 2 }, 300050: { freshness: 25, transitDays: 2 },
            300060: { freshness: 75, transitDays: 2 }, 300080: { freshness: 80, transitDays: 1 } },
        rules: [
            { soldTo: '300010', channel: '30', mrpCheck: true, priceMode: 'T', tolPerPc: 0.3, poInclGst: false, validFrom: '2026-01-01', validTo: '9999-12-31', changedBy: 'setup', changedOn: '2026-12-20' },
            { soldTo: '300020', channel: '30', mrpCheck: true, priceMode: 'Z', tolPerPc: 0, poInclGst: false, validFrom: '2026-01-01', validTo: '9999-12-31', changedBy: 'setup', changedOn: '2026-12-20' },
            { soldTo: '300060', channel: '55', mrpCheck: true, priceMode: 'T', tolPerPc: 0.5, poInclGst: false, validFrom: '2026-01-01', validTo: '9999-12-31', changedBy: 'setup', changedOn: '2026-12-20' },
            { soldTo: '300080', channel: '55', mrpCheck: true, priceMode: 'Z', tolPerPc: 0, poInclGst: false, validFrom: '2026-01-01', validTo: '9999-12-31', changedBy: 'setup', changedOn: '2026-12-20' },
            { soldTo: '300030', channel: '30', mrpCheck: false, priceMode: 'E', tolPerPc: 0, poInclGst: false, validFrom: '2026-01-01', validTo: '9999-12-31', changedBy: 'setup', changedOn: '2026-12-20' },
        ],
        rd: new Map([...mock.CUSTOMER_ARTICLES.map(([soldTo, article, material]) => [`${soldTo}|${article}`, material]),
            ...['F10001', 'F40002', 'F20001'].map((m) => [`300050|RE-${m}`, m]), ...['F20001', 'F30002', 'F40001'].map((m) => [`300080|QH-${m}`, m])]),
        a840: [],
    };
}

// ---------------------------------------------------------------- staging POs (what EDI / bot / manual upload left in ZB2B_*)

function seedPos() {
    const today = t0();
    const po = (poNo, source, soldTo, shipTo, channel, hoursAgo, lines) => {
        const created = today - (hoursAgo > 24 ? DAY : 0);
        return { poNo, source, docType: 'ZOD1', salesOrg: 'EM01', channel, division: '10', soldTo, shipTo, poDate: iso(created - DAY), validTo: iso(created + 9 * DAY),
            documentName: `${source === 'EDI' ? 'PurchaseOrder' : 'Upload'}_${poNo}.xml`, status: '', remarks: '', salesOrder: '', entryAt: new Date(Date.now() - hoursAgo * 3600000).toISOString(),
            lines: lines.map((l, k) => ({ poItem: String((k + 1) * 10).padStart(5, '0'), article: l.article, material: l.material || '', ean: l.material ? mat(l.material)[6] : '', description: l.material ? mat(l.material)[1] : l.description,
                qty: l.cases * (l.material ? mat(l.material)[5] : 12), uom: 'PC', mrp: l.mrp, netValue: l.material ? r2((perPc(l.material) - (l.under || 0)) * l.cases * mat(l.material)[5]) : 0,
                status: '', remarks: '', salesItem: '', result: null })) };
    };
    const A = (m) => `49${m.slice(1)}`;
    const B = (m) => `RB${m.slice(1)}`;
    const F = (m) => `FSN-${m}`;
    const plantOf = (shipTo) => mock.plantForCity(mock.shipToByCode.get(shipTo)?.city || '');
    const pos = [
        po('4500921001', 'EDI', '300010', '400101', '30', 26, [
            { material: 'F20001', article: A('F20001'), cases: 10, mrp: newMrp('F20001'), under: 0.2 },
            { material: 'F40001', article: A('F40001'), cases: 10, mrp: newMrp('F40001') },
            { material: 'F30001', article: A('F30001'), cases: 10, mrp: newMrp('F30001'), under: 1 },
        ]),
        po('RB/26/77310', 'EDI', '300020', '400201', '30', 25, [
            { material: 'F10001', article: B('F10001'), cases: 10, mrp: oldMrp('F10001') },
            { material: 'F30003', article: B('F30003'), cases: 5, mrp: newMrp('F30003') },
            { material: '', article: 'RB99871', description: 'Navratna Almond Cool Oil 180ml', cases: 6, mrp: 210 },
            { material: 'F20002', article: B('F20002'), cases: 4, mrp: newMrp('F20002') },
        ]),
        po('FK-PO-558120', 'EBOT', '300060', '400601', '55', 25, [
            { material: 'F10002', article: F('F10002'), cases: 5, mrp: 99 },
            { material: 'F20003', article: F('F20003'), cases: 4, mrp: newMrp('F20003'), under: 0.4 },
        ]),
        po('RE-2026-0412', 'MANUAL', '300050', '400501', '30', 24.5, [
            { material: 'F10001', article: 'RE-F10001', cases: 8, mrp: oldMrp('F10001') },
            { material: 'F40002', article: 'RE-F40002', cases: 6, mrp: newMrp('F40002') },
        ]),
        po('QH-7781902', 'EDI', '300080', '400801', '55', 3, [
            { material: 'F20001', article: 'QH-F20001', cases: 3, mrp: newMrp('F20001') },
            { material: 'F30002', article: 'QH-F30002', cases: 2, mrp: newMrp('F30002') },
            { material: 'F40001', article: 'QH-F40001', cases: 4, mrp: newMrp('F40001') },
        ]),
        po('RC-INDENT-2291', 'MANUAL', '300030', '400301', '30', 2, [
            { material: '', article: 'RC-NEW-01', description: 'Zandu Balm Ultra Power 8ml', cases: 10, mrp: 52 },
            { material: '', article: 'RC-NEW-02', description: 'Kesh King Shampoo 340ml', cases: 2, mrp: 345 },
        ]),
    ];
    for (const p of pos) for (const l of p.lines) l.plant = plantOf(p.shipTo);
    return pos;
}

function state() {
    const w = mock.world();
    if (!w.b2b) {
        w.b2b = { ...masters(), pos: seedPos(), runs: [] };
        // as if the midnight job ran: the four POs that came in yesterday are converted
        run(w, { poNos: w.b2b.pos.slice(0, 4).map((p) => p.poNo), by: 'Job ZMT_B2B_SO_CREATE (00:00)', at: new Date(t0() - 5.5 * 3600000).toISOString() }); // midnight IST
    }
    return w.b2b;
}

// ---------------------------------------------------------------- engine context per line (what the ABAP reads in one go per run)

function ctxFor(w, p, line, today = iso(Date.now())) {
    const s = w.b2b;
    const rule = B2B.ruleFor(s.rules, p.soldTo, p.channel, today);
    const m = line.material;
    const batches = m ? mock.batchStock(line.plant, m, w).filter((b) => b.batchStatus === 'UNRESTRICTED')
        .map((b) => ({ batch: b.batch, storageLocation: b.storageLocation, mrp: b.mrp, mfgDate: b.mfgDate, expiryDate: b.expiryDate, freeQty: Math.max(0, b.qty) * (mat(m)?.[5] || 1) })) : [];
    return {
        today, rule, cust: s.cust[p.soldTo] || { freshness: 0, transitDays: 0 },
        excluded: !!m && EXCLUSIONS.some((e) => e.soldTo === p.soldTo && e.material === m), salesStatus: (m && SALES_STATUS[m]) || '',
        protect: m ? (free) => { const sp = require('./supplyprotect'); const pr = sp.current(); if (!pr || !pr.objects.length) return null;
            const cust = mock.vhRows('soldTo').find((c) => c.code === p.soldTo);
            return sp.check({ objects: pr.objects, lines: pr.lines, free, today, req: { material: m, plant: line.plant, qty: Number(line.qty) || 0, requestedDate: iso(Date.parse(`${today}T00:00:00Z`) + 2 * 86400000),
                soldTo: p.soldTo, customerGroup: cust?.extra?.customerGroup || '', salesOrg: p.salesOrg, distChannel: p.channel } }); } : null,
        batches, materialMrp: m ? materialMrp(m) : null, poMrpRecord: s.a840.find((r) => r.poNo === p.poNo && r.material === m)?.mrp ?? null, zslpPerPc: m ? perPc(m) : 0,
    };
}

const remarkOf = (r) => (r.outcome === 'ON_ORDER' ? (r.warnings[0] || 'On the sales order')
    : r.outcome === 'REJECTED' ? `On the order, rejected ${r.reason.code}: ${r.checks[r.checks.length - 1].detail}` : r.checks[r.checks.length - 1].detail);

function itemFor(p, l, r) {
    const casePack = mat(l.material)[5];
    return { material: l.material, plant: l.plant, quantity: r2(l.qty / casePack), rejection: r.reason?.code || '', poItem: l.poItem, poMrp: r.itemMrp ?? l.mrp, article: l.article || '', ean: l.ean || '', zdo5: r.price?.zdo5Amount || 0, zcmt: r.price?.zcmtAmount ?? null };
}

/** Demo stand-in for SAP's order simulation (BAPI_SALESORDER_SIMULATE in ZCL_MT_B2B_SO_ENGINE): net value at the
 *  PO line value, 18% GST, confirmed = ordered. Rejected lines are priced "as if accepted" and kept out of the totals. */
function simulate(p, lines) {
    const out = { simulated: true, sapOk: !!p.soldTo, sapNetValue: 0, sapTax: 0, messages: p.soldTo ? [] : ['SAP simulation: the PO has no customer (sold-to party), so SAP cannot price it'] };
    if (!p.soldTo) return { ...out, lines };
    const day = iso(Date.now() + 2 * DAY);
    const priced = lines.map((x) => {
        if (x.outcome === 'NOT_ON_ORDER') return x;
        const l = p.lines.find((y) => y.poItem === x.poItem) || {};
        const net = r2(l.netValue || 0); const tax = r2(net * 0.18);
        if (x.outcome === 'ON_ORDER') { out.sapNetValue = r2(out.sapNetValue + net); out.sapTax = r2(out.sapTax + tax); }
        return { ...x, sapNetValue: net, sapTax: tax, sapConfirmed: Number(l.qty) || 0, sapConfDate: day };
    });
    return { ...out, lines: priced };
}

/** B2B_SIMULATE: any PO (converted ones too), all lines, as a new order: rules + simulated SAP order. Saves nothing. */
function resimulate(w, { poNos }) {
    const want = new Set(poNos || []);
    return w.b2b.pos.filter((p) => want.has(p.poNo)).map((p) => {
        const lines = p.lines.map((l) => ({ poItem: l.poItem, ...B2B.evaluateLine(l, ctxFor(w, p, l)) }));
        return { poNo: p.poNo, ok: true, testRun: true, ...simulate(p, lines) };
    });
}

/** B2B_RUN: convert open staging POs (status blank, or R = reprocess). testRun: evaluate only, nothing saved anywhere. */
function run(w, { poNos, testRun = false, by = 'user', at } = {}) {
    const s = w.b2b;
    const want = poNos?.length ? new Set(poNos) : null;
    const results = [];
    for (const p of s.pos) {
        if (want && !want.has(p.poNo)) continue;
        if (!['', 'R'].includes(p.status) && !(p.status === 'O' && p.lines.some((l) => l.status === 'R'))) continue;
        const todo = p.lines.filter((l) => ['', 'R'].includes(l.status));
        const evals = todo.map((l) => ({ l, r: B2B.evaluateLine(l, ctxFor(w, p, l)) }));
        if (testRun) {
            const lines = evals.map(({ l, r }) => ({ poItem: l.poItem, ...r }));
            results.push({ poNo: p.poNo, ok: true, testRun: true, ...(want && want.size <= 20 ? simulate(p, lines) : { lines }) });
            continue;
        }
        // PO-specific MRP records first (A840, key PO + material), as the order's pricing reads them
        for (const { l, r } of evals) if (r.createMrpRecord && !s.a840.some((x) => x.poNo === p.poNo && x.material === l.material)) s.a840.push({ poNo: p.poNo, material: l.material, mrp: l.mrp, validFrom: p.poDate, createdBy: by, createdAt: at || new Date().toISOString() });
        const onOrder = evals.filter(({ r }) => r.outcome !== 'NOT_ON_ORDER');
        for (const { l, r } of evals) { l.result = { ...r, fefo: r.fefo.slice(0, 5) }; l.remarks = remarkOf(r); l.evaluatedAt = at || new Date().toISOString(); }
        let res = { ok: true, messages: [] };
        if (onOrder.length && !p.salesOrder) {
            const doc = { ref: p.poNo, orderType: p.docType, salesOrg: p.salesOrg, distChannel: p.channel, division: p.division, soldTo: p.soldTo, shipTo: p.shipTo, customerPo: p.poNo,
                customerPoDate: p.poDate, poValidTo: p.validTo, requestedDate: iso(Date.now() + 2 * DAY), source: p.source === 'EDI' ? 'EDI' : 'PORTAL', items: onOrder.map(({ l, r }) => itemFor(p, l, r)) };
            res = mock.write('CREATE_SO', [doc], {}).results[0];
            if (res.ok) {
                p.salesOrder = res.salesOrder;
                onOrder.forEach(({ l }, k) => { l.salesItem = String((k + 1) * 10).padStart(6, '0'); });
            }
        } else if (onOrder.length && p.salesOrder) {
            // reprocessed lines join the existing order
            const o = w.orders.find((x) => x.salesOrder === p.salesOrder);
            for (const { l, r } of onOrder) {
                const last = Math.max(...o.items.map((i) => Number(i.item)));
                const add = mock.write('CHANGE_SO', [{ ref: '1', salesOrder: p.salesOrder, items: [], addItems: [{ material: l.material, plant: l.plant, quantity: itemFor(p, l, r).quantity }] }], {}).results[0];
                if (!add.ok) { res = add; continue; }
                const it = o.items.find((i) => Number(i.item) > last);
                Object.assign(it, { poItem: l.poItem, poMrp: l.mrp, zdo5: 0 });
                if (r.reason) { it.rejection = r.reason.code; it.confirmed = 0; }
                l.salesItem = it.item;
            }
        }
        for (const { l, r } of evals) l.status = r.outcome === 'NOT_ON_ORDER' || !res.ok ? 'E' : 'S';
        if (!res.ok) { for (const { l } of onOrder) l.remarks = (res.messages || []).map((m) => m.text).join('; ').slice(0, 255) || 'Sales document not created'; }
        const all = p.lines.map((l) => (l.status === 'S' ? (l.result?.outcome === 'ON_ORDER' ? 'ON_ORDER' : 'REJECTED') : 'NOT_ON_ORDER'));
        p.status = !p.salesOrder ? 'E' : all.every((x) => x === 'ON_ORDER') ? 'S' : 'O';
        p.remarks = !p.salesOrder ? (onOrder.length ? (res.messages || []).map((m) => m.text).join('; ').slice(0, 255) : 'All items have faulty record')
            : p.status === 'S' ? 'Sales Order is created' : 'Sales Order not created for all items';
        p.processedAt = at || new Date().toISOString();
        p.processedBy = by;
        results.push({ poNo: p.poNo, ok: !!p.salesOrder, salesOrder: p.salesOrder, status: p.status, remarks: p.remarks, messages: res.messages || [] });
    }
    if (!testRun && results.length) s.runs.unshift({ at: at || new Date().toISOString(), by, pos: results.length, created: results.filter((r) => r.ok).length, partial: results.filter((r) => r.status === 'O').length, errors: results.filter((r) => !r.ok).length });
    s.runs = s.runs.slice(0, 50);
    return results;
}

// ---------------------------------------------------------------- reads

function orderItem(w, p, l) {
    const o = p.salesOrder ? w.orders.find((x) => x.salesOrder === p.salesOrder) : null;
    const it = o?.items.find((i) => i.item === l.salesItem);
    const inDelivery = !!it && (it.delivered > 0 || w.deliveries.some((d) => d.items.some((x) => x.salesOrder === o.salesOrder && x.orderItem === it.item)));
    return it ? { material: it.material, rejection: it.rejection || '', qty: it.qty, confirmed: it.confirmed, inDelivery, zdo5: it.zdo5 || 0 } : null;
}

function pos() {
    const s = state();
    const w = mock.world();
    const names = new Map(mock.CUSTOMERS.map((c) => [c[0], c[1]]));
    return s.pos.map((p) => ({
        poNo: p.poNo, source: p.source, docType: p.docType, salesOrg: p.salesOrg, channel: p.channel, division: p.division, soldTo: p.soldTo, soldToName: names.get(p.soldTo) || p.soldTo,
        shipTo: p.shipTo, shipToName: mock.shipToByCode.get(p.shipTo)?.name || p.shipTo, poDate: p.poDate, validTo: p.validTo, documentName: p.documentName, status: p.status, remarks: p.remarks,
        salesOrder: p.salesOrder, entryAt: p.entryAt, processedAt: p.processedAt || null, processedBy: p.processedBy || '',
        rule: B2B.ruleFor(s.rules, p.soldTo, p.channel, iso(Date.now())), cust: s.cust[p.soldTo] || null,
        lines: p.lines.map((l) => ({ poItem: l.poItem, article: l.article, ean: l.ean, description: l.description, material: l.material, materialText: l.material ? mat(l.material)?.[1] || '' : '',
            plant: l.plant, qty: l.qty, uom: l.uom, mrp: l.mrp, netValue: l.netValue, status: l.status, remarks: l.remarks, salesItem: l.salesItem, result: l.result, resolution: l.resolution || null,
            mrpRecord: s.a840.find((r) => r.poNo === p.poNo && r.material === l.material) || null, orderItem: orderItem(w, p, l) })),
    }));
}

function substitutes(poNo, poItem) {
    const s = state();
    const w = mock.world();
    const p = s.pos.find((x) => x.poNo === poNo);
    const l = p?.lines.find((x) => x.poItem === poItem);
    if (!l?.material) return [];
    const crs = CRS[l.material];
    if (!crs) return [];
    const ctx = ctxFor(w, p, l);
    const pool = [...mock.MATERIALS, ...mock.VARIANTS].filter((m) => CRS[m[0]] === crs || (CRS_AUTH[crs] || []).includes(CRS[m[0]]))
        .map((m) => { const c = ctxFor(w, p, { ...l, material: m[0] }); return { material: m[0], text: m[1], crs: CRS[m[0]], level: CRS[m[0]] === crs ? 'SAME_CRS' : 'ALT_CRS', batches: c.batches, excluded: c.excluded, salesStatus: c.salesStatus, materialMrp: c.materialMrp, zslpPerPc: c.zslpPerPc }; });
    return B2B.substitutes(l, ctx, pool);
}

// ---------------------------------------------------------------- B2B_LINE: changes on one converted line (SAP side)

const fail = (text) => ({ ok: false, messages: [{ type: 'E', text }] });
function lineAction(w, d, { testRun = false } = {}) {
    const s = w.b2b;
    const p = s.pos.find((x) => x.poNo === d.poNo);
    const l = p?.lines.find((x) => x.poItem === d.poItem);
    if (!l) return fail(`PO ${d.poNo} item ${d.poItem} not found`);
    const it = orderItem(w, p, l);
    const change = (c) => mock.write('CHANGE_SO', [{ ref: '1', salesOrder: p.salesOrder, items: [{ item: l.salesItem, ...c }] }], { testRun }).results[0];
    if (d.type === 'MAP_ARTICLE') {
        if (l.material) return fail('This line is already mapped');
        if (!mat(d.material)) return fail(`Material ${d.material} not found`);
        if (testRun) return { ok: true, messages: [{ type: 'S', text: 'Mapping can be saved' }] };
        s.rd.set(`${p.soldTo}|${l.article}`, d.material);
        l.material = d.material; l.ean = mat(d.material)[6]; l.status = 'R';
        if (!['', 'R'].includes(p.status)) p.status = p.salesOrder ? 'O' : 'R';
        l.netValue = l.netValue || 0;
        const r = run(w, { poNos: [p.poNo], by: d.user })[0];
        l.resolution = { type: 'MAPPED', by: d.user, at: new Date().toISOString() };
        return { ok: !!r?.ok, salesOrder: p.salesOrder, messages: [{ type: r?.ok ? 'S' : 'E', text: r?.ok ? `Article mapped to ${d.material}; line ${l.status === 'S' ? `on order ${p.salesOrder} item ${Number(l.salesItem)}` : 'still has an issue'}` : (r?.remarks || 'Not converted') }] };
    }
    if (!it) return fail('This line is not on a sales order');
    if (d.type === 'ACCEPT_PO_PRICE') {
        if (l.result?.queue !== 'PRICE' || !it.rejection) return fail('This line has no open price exception');
        const zdo5 = Math.max(0, r2(l.result.price.zmdfAmount || 0));
        const res = change({ unreject: true, zdo5 });
        if (res.ok && !testRun) l.resolution = { type: 'PRICE_ACCEPTED', zdo5, by: d.user, approvedBy: d.approvedBy, at: new Date().toISOString() };
        return { ...res, messages: res.ok ? [{ type: 'S', text: testRun ? 'Change can be saved' : `Rejection removed; ZDO5 ${zdo5} applied - the line is billed at the PO price` }] : res.messages };
    }
    if (d.type === 'SUBSTITUTE') {
        if (it.inDelivery) return fail('The line is already in a delivery - the material can no longer change');
        if (!d.manual && !substitutes(p.poNo, l.poItem).some((c) => c.material === d.material)) return fail(`${d.material} is not a valid substitute (same MRP and fresh stock needed)`);
        const res = change({ material: d.material, unreject: true });
        if (res.ok && !testRun) { l.resolution = { type: 'SUBSTITUTED', from: it.material, to: d.material, manual: !!d.manual, by: d.user, at: new Date().toISOString() }; }
        return { ...res, messages: res.ok ? [{ type: 'S', text: testRun ? 'Change can be saved' : `Item ${Number(l.salesItem)} now ${d.material}; rejection removed` }] : res.messages };
    }
    if (d.type === 'REMOVE_REJECTION') {
        if (!it.rejection) return fail('The line is not rejected');
        const res = change({ unreject: true });
        if (res.ok && !testRun) l.resolution = { type: 'UNREJECTED', by: d.user, at: new Date().toISOString() };
        return { ...res, messages: res.ok ? [{ type: 'S', text: testRun ? 'Change can be saved' : 'Rejection removed' }] : res.messages };
    }
    return fail('Unknown line action');
}

function saveRule(w, r, { testRun = false } = {}) {
    const s = w.b2b;
    if (testRun) return { ok: true, messages: [{ type: 'S', text: 'Rule can be saved' }] };
    const i = s.rules.findIndex((x) => x.soldTo === r.soldTo && (x.channel || '') === (r.channel || ''));
    const row = { soldTo: r.soldTo, channel: r.channel, mrpCheck: r.mrpCheck, priceMode: r.priceMode, tolPerPc: r.tolPerPc, poInclGst: r.poInclGst, validFrom: r.validFrom, validTo: r.validTo, changedBy: r.user, changedOn: iso(Date.now()) };
    if (r.delete) { if (i >= 0) s.rules.splice(i, 1); } else if (i >= 0) s.rules[i] = row; else s.rules.push(row);
    if (!r.delete && (r.freshness !== null || r.transitDays !== null)) {
        const c = s.cust[r.soldTo] || { freshness: 0, transitDays: 0 };
        s.cust[r.soldTo] = { freshness: r.freshness ?? c.freshness, transitDays: r.transitDays ?? c.transitDays };
    }
    return { ok: true, messages: [{ type: 'S', text: r.delete ? 'Rule removed' : 'Rule saved' }] };
}

function rules() {
    const s = state();
    const names = new Map(mock.CUSTOMERS.map((c) => [c[0], c[1]]));
    const ids = [...new Set([...s.rules.map((r) => r.soldTo), ...Object.keys(s.cust)])];
    return ids.map((soldTo) => {
        const r = s.rules.find((x) => x.soldTo === soldTo);
        return { soldTo, soldToName: names.get(soldTo) || soldTo, hasRule: !!r, ...(r || { ...B2B.DEFAULT_RULE, channel: '', validFrom: '', validTo: '' }), freshness: s.cust[soldTo]?.freshness ?? null, transitDays: s.cust[soldTo]?.transitDays ?? null };
    }).sort((a, b) => a.soldToName.localeCompare(b.soldToName));
}

/** sap.write entry for B2B_* actions on demo data. */
function write(action, docs, { testRun = false } = {}) {
    const w = mock.world();
    state();
    if (action === 'B2B_RUN') return { results: docs.map((d) => ({ ref: d.ref, ok: true, runs: run(w, { poNos: d.poNos, testRun, by: d.user }) })) };
    if (action === 'B2B_SIMULATE') return { results: docs.map((d) => ({ ref: d.ref, ok: true, runs: resimulate(w, { poNos: d.poNos }) })) };
    if (action === 'B2B_LINE') return { results: docs.map((d) => ({ ref: d.ref, ...lineAction(w, d, { testRun }) })) };
    if (action === 'B2B_RULE_SAVE') return { results: docs.map((d) => ({ ref: d.ref, ...saveRule(w, d, { testRun }) })) };
    return { results: docs.map((d) => ({ ref: d.ref, ok: false, messages: [{ type: 'E', text: `Unknown action ${action}` }] })) };
}

const runs = () => state().runs;
const mrpRecords = () => state().a840;

module.exports = { pos, substitutes, rules, runs, mrpRecords, write, CRS, EXCLUSIONS, SALES_STATUS, newMrp, oldMrp, perPc };
