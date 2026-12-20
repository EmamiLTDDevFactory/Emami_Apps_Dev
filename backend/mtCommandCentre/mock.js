/*
   Mock SAP for MT Command Centre: a deterministic, seeded copy of what the SAP side serves (value helps with texts as the
   SAP text tables would give them, open schedule lines, ATP buckets, deliveries, billing, open items) AND what it does
   on a write (sales order, delivery, goods issue, billing, delivery-priority change), with the same answer shapes as the
   OData service ZMT_O2C_SRV (see sap/README.md). Used when SAP is not configured or MTCC_SOURCE=mock; the screen says
   "Demo data". Nothing here is a real Emami customer agreement: names and figures are illustrative.
*/
const DAY = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function today() { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.getTime(); }

const MASTERS = {
    salesOrg: [['EM01', 'Emami Ltd - Domestic'], ['EM02', 'Emami Ltd - Institutional'], ['EM03', 'Emami Ltd - Exports']],
    distChannel: [['10', 'General Trade - Urban'], ['30', 'Modern Trade'], ['35', 'Super Stockist'], ['55', 'eCommerce']],
    division: [['10', 'Personal Care'], ['20', 'Healthcare'], ['30', 'OTC']],
    plant: [['2101', 'CFA Kolkata (Dankuni)'], ['2102', 'CFA Bhiwandi'], ['2103', 'CFA Delhi (Kundli)'], ['2104', 'CFA Bengaluru'], ['1001', 'Factory Pantnagar']],
    shippingPoint: [['2101', 'Dankuni dispatch'], ['2102', 'Bhiwandi dispatch'], ['2103', 'Kundli dispatch'], ['2104', 'Bengaluru dispatch']],
    customerGroup: [['Z1', 'MT Key Account'], ['Z2', 'MT Regional Chain'], ['Z3', 'MT Cash & Carry'], ['Z4', 'eCommerce Platform']],
    orderType: [['ZOR', 'MT Standard Order'], ['ZOD1', 'MT Order - Direct'], ['ZFOC', 'Free of Charge'], ['ZRE', 'MT Return'], ['ZCR', 'Credit Memo Request'], ['ZDR', 'Debit Memo Request']],
    deliveryPriority: [['01', 'Very high'], ['02', 'High'], ['03', 'Normal'], ['04', 'Low'], ['05', 'Very low']],
    orderReason: [['Z01', 'Scheme / promotion claim'], ['Z02', 'Rate difference'], ['Z03', 'Quantity shortage (GRN)'], ['Z04', 'Damage / expiry'], ['Z05', 'Listing / display fee'], ['Z09', 'Other']],
    materialGroup: [['HAIROIL', 'Hair oils'], ['CREAM', 'Creams & lotions'], ['BALM', 'Balms & pain'], ['TALC', 'Talc & powders'], ['FACE', 'Face care']],
    deliveryBlock: [['ZB', 'Credit hold'], ['Z1', 'Appointment pending'], ['Z2', 'PO expired']],
    billingBlock: [['ZC', 'Memo approval pending'], ['ZP', 'Price check']],
};

// soldTo, name, city, group, tier hint, ship-tos [code, name, city]
const CUSTOMERS = [
    ['300010', 'MT Retailer A Hypermarkets Ltd', 'Mumbai', 'Z1', [['400101', 'Retailer A DC Bhiwandi', 'Bhiwandi'], ['400102', 'Retailer A DC Kolkata', 'Kolkata']]],
    ['300020', 'MT Retailer B Supermarts Ltd', 'Mumbai', 'Z1', [['400201', 'Retailer B DC Bhiwandi', 'Bhiwandi'], ['400202', 'Retailer B DC Bengaluru', 'Bengaluru']]],
    ['300030', 'MT Retailer C Retail Pvt Ltd', 'Kolkata', 'Z2', [['400301', 'Retailer C DC Dankuni', 'Dankuni']]],
    ['300040', 'MT Wholesale D Cash & Carry', 'Delhi', 'Z3', [['400401', 'Wholesale D Kundli', 'Kundli'], ['400402', 'Wholesale D Bengaluru', 'Bengaluru']]],
    ['300050', 'MT Retailer E Stores Ltd', 'Bengaluru', 'Z2', [['400501', 'Retailer E DC Hoskote', 'Hoskote']]],
    ['300060', 'eCom Platform F Pvt Ltd', 'Bengaluru', 'Z4', [['400601', 'Platform F FC Bengaluru', 'Bengaluru'], ['400602', 'Platform F FC Delhi', 'Delhi']]],
    ['300070', 'MT Retailer G Lifestyle Ltd', 'Delhi', 'Z2', [['400701', 'Retailer G DC Gurugram', 'Gurugram']]],
    ['300080', 'eCom Quick-commerce H', 'Mumbai', 'Z4', [['400801', 'Q-com H Dark store hub', 'Mumbai']]],
];

// material, text, group, division, unit price (Rs per case), case pack (EA per CS), EAN
const MATERIALS = [
    ['F10001', 'Navratna Cool Oil 200ml', 'HAIROIL', '10', 3960, 48, '8901248101001'],
    ['F10002', 'Navratna Cool Oil 100ml', 'HAIROIL', '10', 4320, 96, '8901248101002'],
    ['F10003', 'Kesh King Ayurvedic Oil 100ml', 'HAIROIL', '20', 6240, 48, '8901248101003'],
    ['F20001', 'Boroplus Antiseptic Cream 80ml', 'CREAM', '10', 5880, 72, '8901248102001'],
    ['F20002', 'Boroplus Antiseptic Cream 40ml', 'CREAM', '10', 4680, 144, '8901248102002'],
    ['F20003', 'Fair and Handsome Cream 60g', 'FACE', '10', 7920, 72, '8901248102003'],
    ['F30001', 'Zandu Balm 8ml', 'BALM', '30', 2880, 240, '8901248103001'],
    ['F30002', 'Mentho Plus Balm 9ml', 'BALM', '30', 2640, 240, '8901248103002'],
    ['F30003', 'Fast Relief Spray 35g', 'BALM', '30', 6000, 48, '8901248103003'],
    ['F40001', 'Navratna Cool Talc 100g', 'TALC', '10', 3600, 96, '8901248104001'],
    ['F40002', 'Navratna Cool Talc 400g', 'TALC', '10', 5400, 24, '8901248104002'],
    ['F50001', 'Boroplus Prickly Heat Powder 150g', 'TALC', '10', 4200, 48, '8901248105001'],
];

function build() {
    const r = rng(20261220);
    const t0 = today();
    const plants = ['2101', '2102', '2103', '2104'];
    const world = { orders: [], deliveries: [], billing: [], openItems: [], stock: {}, seq: { so: 1000500, dl: 80004000, md: 4900010000, bd: 90012000, fi: 1400050000 }, log: [] };
    // stock: unrestricted + inbound by day offset, per plant|material
    for (const p of plants) for (const m of MATERIALS) {
        const base = Math.round(r() * 900 + 100);
        world.stock[`${p}|${m[0]}`] = { unrestricted: base, receipts: [[1, Math.round(r() * 300)], [5, Math.round(r() * 500)], [10, Math.round(r() * 400)]] };
    }
    // a scarce SKU at Bhiwandi for the BOP story
    world.stock['2102|F10001'] = { unrestricted: 1000, receipts: [[9, 300]] };
    let so = world.seq.so;
    for (let i = 0; i < 70; i++) {
        const c = CUSTOMERS[Math.floor(r() * CUSTOMERS.length)];
        const st = c[4][Math.floor(r() * c[4].length)];
        const plant = st[2] === 'Bhiwandi' || st[2] === 'Mumbai' ? '2102' : st[2] === 'Kolkata' || st[2] === 'Dankuni' ? '2101' : st[2] === 'Bengaluru' || st[2] === 'Hoskote' ? '2104' : '2103';
        const created = t0 - Math.floor(r() * 25) * DAY;
        const items = [];
        const n = 1 + Math.floor(r() * 4);
        const used = new Set();
        for (let k = 0; k < n; k++) {
            let m = MATERIALS[Math.floor(r() * MATERIALS.length)];
            if (used.has(m[0])) continue;
            used.add(m[0]);
            const qty = (Math.floor(r() * 20) + 1) * 10;
            const confirmedPct = r();
            const confirmed = confirmedPct > 0.35 ? qty : Math.floor(qty * confirmedPct * 2);
            items.push({ item: String((items.length + 1) * 10).padStart(6, '0'), material: m[0], plant, qty, confirmed, delivered: 0, picked: 0,
                unitPrice: m[4], uom: 'CS', requestedDate: iso(created + (3 + Math.floor(r() * 12)) * DAY), confirmedDate: iso(created + (4 + Math.floor(r() * 12)) * DAY),
                deliveryPriority: ['02', '03', '03', '04'][Math.floor(r() * 4)] });
        }
        if (!items.length) continue;
        const source = r() < 0.15 ? 'MANUAL' : r() < 0.6 ? 'EDI' : 'PORTAL';
        world.orders.push({ salesOrder: String(++so), orderType: r() < 0.9 ? 'ZOR' : 'ZOD1', salesOrg: 'EM01', distChannel: c[3] === 'Z4' ? '55' : '30', division: '10',
            soldTo: c[0], shipTo: st[0], customerPo: source === 'MANUAL' && r() < 0.5 ? '' : `PO${String(700000 + i * 37)}`, customerPoDate: iso(created - DAY),
            poValidTo: iso(created + (10 + Math.floor(r() * 15)) * DAY), createdOn: iso(created), source, creditBlocked: r() < 0.06, deliveryBlock: r() < 0.05 ? 'Z1' : '',
            promotion: r() < 0.2, appointmentAt: r() < 0.25 ? new Date(t0 + Math.floor(r() * 5) * DAY + 10 * 3600000).toISOString() : null, items });
    }
    // the BOP worked example of the blueprint (illustrative): six orders on 2102 / F10001, 1,000 cases feasible
    const ex = [['300010', '400101', 400, 300, 'Z1'], ['300020', '400201', 250, 200, 'Z1'], ['300030', '400301', 300, 100, 'Z2'], ['300040', '400401', 300, 200, 'Z3'], ['300050', '400501', 150, 50, 'Z2'], ['300070', '400701', 50, 0, 'Z2']];
    for (const [sold, ship, qty, conf] of ex) {
        world.orders.push({ salesOrder: String(++so), orderType: 'ZOR', salesOrg: 'EM01', distChannel: '30', division: '10', soldTo: sold, shipTo: ship,
            customerPo: `PO${450010 + world.orders.length}`, customerPoDate: iso(t0 - 3 * DAY), poValidTo: iso(t0 + 12 * DAY), createdOn: iso(t0 - 3 * DAY), source: 'EDI',
            creditBlocked: false, deliveryBlock: '', promotion: sold === '300010', appointmentAt: null,
            items: [{ item: '000010', material: 'F10001', plant: '2102', qty, confirmed: conf, delivered: 0, picked: 0, unitPrice: 3960, uom: 'CS',
                requestedDate: iso(t0 + 2 * DAY), confirmedDate: conf ? iso(t0 + 2 * DAY) : null, deliveryPriority: '03' }] });
    }
    world.seq.so = so;
    // history: deliver + bill part of the older orders, open items for most invoices
    for (const o of world.orders.slice(0, 30)) {
        const lines = o.items.filter((i) => i.confirmed > 0).map((i) => ({ salesOrder: o.salesOrder, item: i.item, qty: i.confirmed }));
        if (!lines.length || o.creditBlocked) continue;
        const [d] = createDeliveries(world, [{ ref: 'seed', lines }], { silent: true }).results.filter((x) => x.ok).map((x) => x.delivery);
        if (!d) continue;
        if (r() < 0.8) {
            postGoodsIssue(world, [{ delivery: d }]);
            if (r() < 0.85) createBilling(world, [{ deliveries: [d] }]);
        }
    }
    // completed orders of the last ~2 months (shipped, invoiced): the retailer scorecard has a realistic history.
    // Each chain gets its own service level so the scorecard shows good and weak chains.
    const service = { 300010: 0.96, 300020: 0.9, 300030: 0.8, 300040: 0.93, 300050: 0.7, 300060: 0.88, 300070: 0.95, 300080: 0.85 };
    for (let i = 0; i < 90; i++) {
        const c = CUSTOMERS[i % CUSTOMERS.length];
        const st = c[4][Math.floor(r() * c[4].length)];
        const plant = plantForCity(st[2]);
        const created = t0 - (6 + Math.floor(r() * 55)) * DAY;
        const due = created + (3 + Math.floor(r() * 4)) * DAY;
        const good = r() < (service[c[0]] ?? 0.85);
        const late = !good && r() < 0.5;
        const m = MATERIALS[Math.floor(r() * MATERIALS.length)];
        const qty = (Math.floor(r() * 20) + 2) * 10;
        const delivered = good || late ? qty : Math.round(qty * (0.5 + r() * 0.4));
        const gi = iso(late ? due + (1 + Math.floor(r() * 3)) * DAY : due - Math.floor(r() * 2) * DAY);
        const salesOrder = String(++world.seq.so);
        world.orders.push({ salesOrder, orderType: 'ZOR', salesOrg: 'EM01', distChannel: c[3] === 'Z4' ? '55' : '30', division: '10', soldTo: c[0], shipTo: st[0],
            customerPo: `PO${String(500000 + i * 41)}`, customerPoDate: iso(created - DAY), poValidTo: iso(due + 7 * DAY), createdOn: iso(created), source: 'EDI',
            creditBlocked: false, deliveryBlock: '', promotion: false, appointmentAt: null, history: true,
            items: [{ item: '000010', material: m[0], plant, qty, confirmed: delivered, delivered, picked: 0, unitPrice: m[4], uom: 'CS', requestedDate: iso(due), confirmedDate: iso(due), deliveryPriority: '03' }] });
        world.deliveries.push({ delivery: String(++world.seq.dl), createdOn: iso(Date.parse(gi) - DAY), shippingPoint: plant, plant, soldTo: c[0], shipTo: st[0], customerPo: `PO${String(500000 + i * 41)}`,
            goodsIssued: true, goodsIssueDate: gi, materialDoc: String(++world.seq.md), billed: true, history: true,
            items: [{ item: '000010', salesOrder, orderItem: '000010', material: m[0], qty: delivered, uom: 'CS', batch: '', mfgDate: null, expiryDate: null, mrp: null, ean: m[6] || '' }] });
    }
    // some invoices paid already (cleared)
    world.openItems.forEach((oi, i) => { if (i % 4 === 0) oi.cleared = true; });
    // invoice history of the last ~70 days per retailer (receivables, ageing, cash matching have something real-looking)
    for (const c of CUSTOMERS) {
        const n = 3 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) {
            const days = 5 + Math.floor(r() * 65);
            const net = Math.round((40000 + r() * 460000) / 10) * 10;
            const tax = Math.round(net * 0.18 * 100) / 100;
            const billingDoc = String(++world.seq.bd);
            const accountingDoc = String(++world.seq.fi);
            const date = iso(t0 - days * DAY);
            world.billing.push({ billingDoc, billingType: 'ZF2', billingDate: date, soldTo: c[0], payer: c[0], netValue: net, tax, currency: 'INR', deliveries: [], salesOrders: [],
                accountingDoc, irn: `IRN${billingDoc}${'0'.repeat(50)}`.slice(0, 64), customerPo: `PO${600000 + world.seq.bd % 1000}` });
            world.openItems.push({ companyCode: 'EM01', fiscalYear: date.slice(0, 4), accountingDoc, item: '001', customer: c[0], billingDoc, reference: billingDoc, documentDate: date,
                dueDate: iso(t0 - days * DAY + 45 * DAY), amount: Math.round((net + tax) * 100) / 100, currency: 'INR', customerPo: '' });
        }
    }
    return world;
}

const masters = { ...MASTERS };
const custByCode = new Map(CUSTOMERS.map((c) => [c[0], c]));
/** Delivering plant of a ship-to (SAP: KNVV-VWERK of the ship-to, or the plant determination of the sales area). */
const plantForCity = (city) => (['Bhiwandi', 'Mumbai'].includes(city) ? '2102' : ['Kolkata', 'Dankuni'].includes(city) ? '2101' : ['Bengaluru', 'Hoskote'].includes(city) ? '2104' : '2103');
/** Retailers' own article numbers (SAP: customer-material info record KNMT, VD51): [soldTo, retailer article, material]. */
const CUSTOMER_ARTICLES = [
    ...MATERIALS.map((m) => ['300010', `49${m[0].slice(1)}`, m[0]]),
    ...MATERIALS.map((m) => ['300020', `RB${m[0].slice(1)}`, m[0]]),
    ...MATERIALS.map((m) => ['300060', `FSN-${m[0]}`, m[0]]),
];
const shipToByCode = new Map(CUSTOMERS.flatMap((c) => c[4].map((s) => [s[0], { soldTo: c[0], code: s[0], name: s[1], city: s[2] }])));
const matByCode = new Map(MATERIALS.map((m) => [m[0], m]));

let W = null;
const world = () => W || (W = build());
function reset() { W = build(); return W; }

// ---------------------------------------------------------------- value helps (as ZMT_O2C_SRV *VHSet would answer)

function vhRows(field) {
    switch (field) {
        case 'soldTo': return CUSTOMERS.map((c) => ({ code: c[0], text: c[1], extra: { city: c[2], customerGroup: c[3], salesOrg: 'EM01', distChannel: c[3] === 'Z4' ? '55' : '30' } }));
        case 'shipTo': return [...shipToByCode.values()].map((s) => ({ code: s.code, text: s.name, extra: { city: s.city, soldTo: s.soldTo, plant: plantForCity(s.city) } }));
        case 'storageLocation': return [['FG01', 'Finished goods'], ['FG02', 'Finished goods - overflow'], ['DM01', 'Damaged / returns'], ['QI01', 'Quality hold']].map(([code, text]) => ({ code, text }));
        case 'customerMaterial': return CUSTOMER_ARTICLES.map(([soldTo, article, material]) => ({ code: article, text: matText(material), extra: { soldTo, material } }));
        case 'material': return MATERIALS.map((m) => ({ code: m[0], text: m[1], extra: { materialGroup: m[2], division: m[3], casePack: m[5], ean: m[6], uom: 'CS' } }));
        default: return (masters[field] || []).map(([code, text]) => ({ code, text }));
    }
}

// ---------------------------------------------------------------- reads

const custName = (c) => custByCode.get(c)?.[1] || c;
const matText = (m) => matByCode.get(m)?.[1] || m;

/** Open schedule lines (BopWorklistSet shape, one line per order item - the mock has one schedule line per item). */
function worklist() {
    const out = [];
    for (const o of world().orders) for (const i of o.items) {
        const open = i.qty - i.delivered;
        if (open <= 0) continue;
        const m = matByCode.get(i.material);
        out.push({
            salesOrder: o.salesOrder, item: i.item, scheduleLine: '0001', orderType: o.orderType, salesOrg: o.salesOrg, distChannel: o.distChannel, division: o.division,
            soldTo: o.soldTo, soldToName: custName(o.soldTo), shipTo: o.shipTo, shipToName: shipToByCode.get(o.shipTo)?.name || o.shipTo,
            customerGroup: custByCode.get(o.soldTo)?.[3] || '', plant: i.plant, material: i.material, materialText: matText(i.material), materialGroup: m?.[2] || '',
            uom: i.uom, casePack: 1, requestedQty: i.qty, confirmedQty: i.confirmed, deliveredQty: i.delivered, pickedQty: i.picked,
            requestedDate: i.requestedDate, confirmedDate: i.confirmedDate, createdOn: o.createdOn, customerPo: o.customerPo, customerPoDate: o.customerPoDate,
            poValidTo: o.poValidTo, source: o.source, deliveryPriority: i.deliveryPriority, creditBlocked: o.creditBlocked, deliveryBlock: o.deliveryBlock,
            fixedDateQty: false, promotion: o.promotion, appointmentAt: o.appointmentAt, unitPrice: i.unitPrice, currency: 'INR',
            etag: `${o.salesOrder}-${i.item}-${i.confirmed}-${i.delivered}-${i.picked}-${o.creditBlocked ? 1 : 0}`,
        });
    }
    return out;
}

/** Cumulative ATP per bucket for one plant/material (BopAvailabilitySet shape). */
function availability(plant, material) {
    const s = world().stock[`${plant}|${material}`] || { unrestricted: 0, receipts: [] };
    const committed = world().orders.flatMap((o) => o.items).filter((i) => i.plant === plant && i.material === material).reduce((a, i) => a + Math.max(0, i.confirmed - i.delivered), 0);
    const ends = { TODAY: 0, D1_2: 2, D3_7: 7, D8_14: 14, LATER: 9999 };
    return Object.entries(ends).map(([bucket, day]) => {
        const inbound = s.receipts.filter(([d]) => d <= day).reduce((a, [, q]) => a + q, 0);
        return { plant, material, bucket, stock: s.unrestricted, inbound, committed, atpQty: s.unrestricted + inbound - committed };
    });
}

function orders() {
    return world().orders.map((o) => {
        const value = o.items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
        const qty = o.items.reduce((a, i) => a + i.qty, 0);
        const conf = o.items.reduce((a, i) => a + i.confirmed, 0);
        const dlv = o.items.reduce((a, i) => a + i.delivered, 0);
        return { salesOrder: o.salesOrder, orderType: o.orderType, salesOrg: o.salesOrg, distChannel: o.distChannel, soldTo: o.soldTo, soldToName: custName(o.soldTo),
            shipTo: o.shipTo, customerPo: o.customerPo, createdOn: o.createdOn, source: o.source, netValue: value, currency: 'INR', orderedQty: qty, confirmedQty: conf,
            deliveredQty: dlv, status: dlv >= qty ? 'DELIVERED' : dlv > 0 ? 'PARTIAL' : conf >= qty ? 'CONFIRMED' : conf > 0 ? 'PART_CONFIRMED' : 'UNCONFIRMED',
            creditBlocked: o.creditBlocked, deliveryBlock: o.deliveryBlock, plants: [...new Set(o.items.map((i) => i.plant))],
            requestedDate: o.items.map((i) => i.requestedDate).filter(Boolean).sort()[0] || null };
    });
}
const deliveries = () => world().deliveries.map((d) => ({ ...d, shipToName: shipToByCode.get(d.shipTo)?.name || d.shipTo, soldToName: custName(d.soldTo), items: d.items.map((i) => ({ ...i, materialText: matText(i.material) })) }));
const billing = () => world().billing.map((b) => ({ ...b, soldToName: custName(b.soldTo) }));
const openItems = () => world().openItems.filter((o) => !o.cleared).map((o) => ({ ...o, customerName: custName(o.customer) }));

function docFlow(doc) {
    const w = world();
    const o = w.orders.find((x) => x.salesOrder === doc) || w.orders.find((x) => w.deliveries.some((d) => d.delivery === doc && d.items.some((i) => i.salesOrder === x.salesOrder)))
        || w.orders.find((x) => w.billing.some((b) => b.billingDoc === doc && b.salesOrders.includes(x.salesOrder)));
    if (!o) return null;
    const dls = w.deliveries.filter((d) => d.items.some((i) => i.salesOrder === o.salesOrder));
    const bills = w.billing.filter((b) => b.salesOrders.includes(o.salesOrder));
    const ois = w.openItems.filter((x) => bills.some((b) => b.billingDoc === x.billingDoc));
    return { order: orders().find((x) => x.salesOrder === o.salesOrder), items: o.items.map((i) => ({ ...i, materialText: matText(i.material) })), deliveries: dls, billing: bills,
        accounting: ois.map((x) => ({ document: x.accountingDoc, billingDoc: x.billingDoc, amount: x.amount, cleared: !!x.cleared, clearingDoc: x.clearingDoc || null })) };
}


// ---------------------------------------------------------------- batches (MCHB + MCH1 HSDAT/VFDAT + MRP characteristic)

const SHELF_DAYS = { HAIROIL: 730, FACE: 730, CREAM: 1095, BALM: 1095, TALC: 1095 };
/** Batches of one plant/material: unrestricted stock split over 5 batches of different age (one near expiry, one in QI). */
function batchStock(plant, material, w = world()) {
    const m = matByCode.get(material);
    const s = w.stock[`${plant}|${material}`];
    if (!m || !s) return [];
    const life = SHELF_DAYS[m[2]] || 730;
    const t0 = today();
    const ages = [25, 95, 230, Math.round(life * 0.72), life - 40];
    const shares = [0.32, 0.28, 0.2, 0.12, 0.08];
    const total = Math.max(0, s.unrestricted);
    const out = ages.map((age, i) => {
        const mfg = t0 - age * DAY;
        const used = (w.batchUsed || {})[`${plant}|${material}|${i}`] || 0;
        return { batch: `B${new Date(mfg).toISOString().slice(2, 4)}${new Date(mfg).toISOString().slice(5, 7)}${material.slice(-3)}${i + 1}`, plant, material,
            qty: Math.max(0, Math.floor(total * shares[i]) - used), mfgDate: iso(mfg), expiryDate: iso(mfg + life * DAY), mrp: i < 3 ? Math.round(m[4] / (m[5] || 1) * 1.9) : Math.round(m[4] / (m[5] || 1) * 1.75),
            batchStatus: i === 1 && material.endsWith('2') ? 'QUALITY' : 'UNRESTRICTED', storageLocation: i % 2 ? 'FG02' : 'FG01', manufacturingPlant: i % 2 ? '1002' : '1001', idx: i };
    });
    return out;
}
function useBatch(w, plant, material, batch, qty) {
    const b = batchStock(plant, material, w).find((x) => x.batch === batch);
    if (!b) return false;
    w.batchUsed = w.batchUsed || {};
    w.batchUsed[`${plant}|${material}|${b.idx}`] = (w.batchUsed[`${plant}|${material}|${b.idx}`] || 0) + qty;
    return true;
}
/** Manufacturing date of the newest batch last shipped to a customer (freshness-reversal check). */
function lastShipped(soldTo, material) {
    let best = null;
    for (const d of world().deliveries) if (d.soldTo === soldTo) for (const i of d.items) if (i.material === material && i.mfgDate && (!best || i.mfgDate > best)) best = i.mfgDate;
    return best;
}

// ---------------------------------------------------------------- writes (DocRequestSet actions)

const msg = (type, text) => ({ type, text });

function createSalesOrders(w, docs, { testRun = false } = {}) {
    const results = docs.map((d) => {
        const errs = [];
        if (!custByCode.has(d.soldTo)) errs.push(msg('E', `Sold-to party ${d.soldTo} does not exist in sales area ${d.salesOrg}/${d.distChannel}/${d.division}`));
        if (d.shipTo && !shipToByCode.has(d.shipTo)) errs.push(msg('E', `Ship-to party ${d.shipTo} is not a partner of ${d.soldTo}`));
        if (d.customerPo && w.orders.some((o) => o.soldTo === d.soldTo && o.customerPo === d.customerPo)) errs.push(msg('E', `Purchase order ${d.customerPo} already exists for ${d.soldTo} (duplicate PO)`));
        const items = (d.items || []).map((it, k) => {
            const m = matByCode.get(it.material);
            if (!m) { errs.push(msg('E', `Material ${it.material} is not listed for sales org ${d.salesOrg}`)); return null; }
            const atp = Math.max(0, availability(it.plant, it.material).find((b) => b.bucket === 'LATER').atpQty);
            const confirmed = Math.min(it.quantity, atp);
            return { item: String((k + 1) * 10).padStart(6, '0'), material: it.material, plant: it.plant, qty: it.quantity, confirmed, delivered: 0, picked: 0, unitPrice: m[4], uom: 'CS',
                requestedDate: d.requestedDate, confirmedDate: confirmed ? d.requestedDate : null, deliveryPriority: '03' };
        });
        if (errs.length) return { ref: d.ref, ok: false, messages: errs };
        const net = items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
        const sim = { netValue: net, tax: Math.round(net * 0.18 * 100) / 100, currency: 'INR', items: items.map((i) => ({ item: i.item, material: i.material, qty: i.qty, confirmedQty: i.confirmed, netPrice: i.unitPrice })) };
        if (testRun) return { ref: d.ref, ok: true, simulated: sim, messages: [msg('S', 'Check passed - nothing saved')] };
        const salesOrder = String(++w.seq.so);
        w.orders.push({ salesOrder, orderType: d.orderType || 'ZOR', salesOrg: d.salesOrg, distChannel: d.distChannel, division: d.division, soldTo: d.soldTo, shipTo: d.shipTo || d.soldTo,
            customerPo: d.customerPo || '', customerPoDate: d.customerPoDate || null, poValidTo: d.poValidTo || null, createdOn: iso(today()), source: d.source || 'MANUAL',
            creditBlocked: false, deliveryBlock: '', promotion: false, appointmentAt: null, items });
        return { ref: d.ref, ok: true, salesOrder, simulated: sim, messages: [msg('S', `Sales order ${salesOrder} has been saved`)] };
    });
    return { results };
}

function createDeliveries(w, docs, { testRun = false } = {}) {
    const results = docs.map((d) => {
        const lines = d.lines || [];
        const first = w.orders.find((o) => o.salesOrder === lines[0]?.salesOrder);
        if (!first) return { ref: d.ref, ok: false, messages: [msg('E', `Order ${lines[0]?.salesOrder || '?'} not found`)] };
        const items = [];
        for (const l of lines) {
            const o = w.orders.find((x) => x.salesOrder === l.salesOrder);
            const i = o?.items.find((x) => x.item === l.item);
            if (!o || !i) return { ref: d.ref, ok: false, messages: [msg('E', `Order item ${l.salesOrder}/${l.item} not found`)] };
            if (o.creditBlocked) return { ref: d.ref, ok: false, messages: [msg('E', `Order ${o.salesOrder} is blocked for credit (VKM1)`)] };
            if (o.deliveryBlock) return { ref: d.ref, ok: false, messages: [msg('E', `Order ${o.salesOrder} has delivery block ${o.deliveryBlock}`)] };
            const free = i.confirmed - i.delivered;
            if (l.qty > free) return { ref: d.ref, ok: false, messages: [msg('E', `Only ${free} CS confirmed and not delivered on ${l.salesOrder}/${l.item}`)] };
            if (o.shipTo !== first.shipTo) return { ref: d.ref, ok: false, messages: [msg('E', 'All lines of one delivery must have the same ship-to party')] };
            items.push({ o, i, qty: l.qty });
        }
        // batch split from the stock pick rules (SAP: BAPI_OUTB_DELIVERY_CHANGE, sub-items with the batch); else SAP picks FEFO
        for (const x of items) {
            const l = lines.find((y) => y.salesOrder === x.o.salesOrder && y.item === x.i.item);
            const avail = batchStock(x.i.plant, x.i.material, w);
            if (l.batches?.length) {
                for (const b of l.batches) {
                    const have = avail.find((a) => a.batch === b.batch);
                    if (!have) return { ref: d.ref, ok: false, messages: [msg('E', `Batch ${b.batch} does not exist for ${x.i.material} in plant ${x.i.plant}`)] };
                    if (have.qty < b.qty) return { ref: d.ref, ok: false, messages: [msg('E', `Batch ${b.batch} has only ${have.qty} free`)] };
                }
                x.split = l.batches;
            } else {
                const first = avail.filter((a) => a.batchStatus === 'UNRESTRICTED' && a.qty > 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
                x.split = first ? [{ batch: first.batch, qty: x.qty }] : [{ batch: '', qty: x.qty }];
            }
        }
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Delivery can be created')] };
        const delivery = String(++w.seq.dl);
        for (const x of items) { x.i.delivered += x.qty; x.i.picked += x.qty; for (const b of x.split) if (b.batch) useBatch(w, x.i.plant, x.i.material, b.batch, b.qty); }
        w.deliveries.push({ delivery, createdOn: iso(today()), shippingPoint: first.items[0].plant, plant: first.items[0].plant, soldTo: first.soldTo, shipTo: first.shipTo,
            customerPo: first.customerPo, goodsIssued: false, goodsIssueDate: null, materialDoc: null, billed: false,
            items: items.flatMap((x, k) => x.split.map((b, j) => {
                const bs = batchStock(x.i.plant, x.i.material, w).find((a) => a.batch === b.batch);
                return { item: String((k + 1) * 10 + (x.split.length > 1 ? j + 1 : 0)).padStart(6, '0'), salesOrder: x.o.salesOrder, orderItem: x.i.item, material: x.i.material, qty: b.qty, uom: x.i.uom,
                    batch: b.batch, mfgDate: bs?.mfgDate || null, expiryDate: bs?.expiryDate || null, mrp: bs?.mrp || null, ean: matByCode.get(x.i.material)?.[6] || '' };
            })) });
        return { ref: d.ref, ok: true, delivery, messages: [msg('S', `Delivery ${delivery} has been saved`)] };
    });
    return { results };
}

function postGoodsIssue(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const dl = w.deliveries.find((x) => x.delivery === d.delivery);
        if (!dl) return { ref: d.ref, ok: false, messages: [msg('E', `Delivery ${d.delivery} not found`)] };
        if (dl.goodsIssued) return { ref: d.ref, ok: true, materialDoc: dl.materialDoc, replayed: true, messages: [msg('W', `Goods issue for ${d.delivery} was already posted`)] };
        for (const it of dl.items) {
            const s = w.stock[`${dl.plant}|${it.material}`];
            if (s && s.unrestricted < it.qty) return { ref: d.ref, ok: false, messages: [msg('E', `Deficit of unrestricted stock ${it.qty - s.unrestricted} CS for ${it.material} in plant ${dl.plant}`)] };
        }
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Goods issue can be posted')] };
        for (const it of dl.items) { const s = w.stock[`${dl.plant}|${it.material}`]; if (s) s.unrestricted -= it.qty; }
        dl.goodsIssued = true; dl.goodsIssueDate = iso(today()); dl.materialDoc = String(++w.seq.md);
        return { ref: d.ref, ok: true, materialDoc: dl.materialDoc, messages: [msg('S', `Goods issue posted: material document ${dl.materialDoc}`)] };
    }) };
}

function createBilling(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const dls = (d.deliveries || []).map((no) => w.deliveries.find((x) => x.delivery === no));
        if (dls.some((x) => !x)) return { ref: d.ref, ok: false, messages: [msg('E', 'Delivery not found')] };
        if (dls.some((x) => !x.goodsIssued)) return { ref: d.ref, ok: false, messages: [msg('E', 'Goods issue has not been posted for the delivery (VF066)')] };
        if (dls.some((x) => x.billed)) return { ref: d.ref, ok: false, messages: [msg('E', 'The delivery is already billed')] };
        if (new Set(dls.map((x) => x.soldTo)).size > 1) return { ref: d.ref, ok: false, messages: [msg('E', 'Deliveries of different payers cannot be combined in one invoice')] };
        let net = 0;
        const sos = new Set();
        for (const x of dls) for (const it of x.items) {
            const o = w.orders.find((y) => y.salesOrder === it.salesOrder);
            const oi = o?.items.find((y) => y.item === it.orderItem);
            net += it.qty * (oi?.unitPrice || 0); sos.add(it.salesOrder);
        }
        const tax = Math.round(net * 0.18 * 100) / 100;
        if (testRun) return { ref: d.ref, ok: true, simulated: { netValue: net, tax, currency: 'INR' }, messages: [msg('S', 'Invoice can be created')] };
        const billingDoc = String(++w.seq.bd);
        const accountingDoc = String(++w.seq.fi);
        dls.forEach((x) => { x.billed = true; x.billingDoc = billingDoc; });
        const b = { billingDoc, billingType: 'ZF2', billingDate: iso(today()), soldTo: dls[0].soldTo, payer: dls[0].soldTo, netValue: net, tax, currency: 'INR',
            deliveries: dls.map((x) => x.delivery), salesOrders: [...sos], accountingDoc, irn: `IRN${billingDoc}${'0'.repeat(50)}`.slice(0, 64), customerPo: dls[0].customerPo };
        w.billing.push(b);
        w.openItems.push({ companyCode: 'EM01', fiscalYear: String(new Date().getUTCFullYear()), accountingDoc, item: '001', customer: b.payer, billingDoc, reference: billingDoc,
            documentDate: b.billingDate, dueDate: iso(today() + 45 * DAY), amount: Math.round((net + tax) * 100) / 100, currency: 'INR', customerPo: b.customerPo });
        return { ref: d.ref, ok: true, billingDoc, accountingDoc, irn: b.irn, messages: [msg('S', `Invoice ${billingDoc} has been saved (accounting document ${accountingDoc})`)] };
    }) };
}

/** ECC BOP execution: delivery priority per order item + rescheduling (SDV03V02) - mocked as "confirmations follow priority". */
function applyAllocation(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const o = w.orders.find((x) => x.salesOrder === d.salesOrder);
        const i = o?.items.find((x) => x.item === d.item);
        if (!o || !i) return { ref: d.ref, ok: false, messages: [msg('E', `Order item ${d.salesOrder}/${d.item} not found`)] };
        const etag = `${o.salesOrder}-${i.item}-${i.confirmed}-${i.delivered}-${i.picked}-${o.creditBlocked ? 1 : 0}`;
        if (d.expectedEtag && d.expectedEtag !== etag) return { ref: d.ref, ok: false, stale: true, messages: [msg('E', `Order item ${d.salesOrder}/${d.item} changed since the simulation`)] };
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Can be applied')] };
        i.deliveryPriority = d.targetPriority || i.deliveryPriority;
        i.confirmed = Math.max(0, Math.min(i.qty, d.proposedQty));
        i.confirmedDate = i.confirmed ? i.requestedDate : null;
        return { ref: d.ref, ok: true, confirmedQty: i.confirmed, messages: [msg('S', `Item ${d.salesOrder}/${d.item}: priority ${i.deliveryPriority}, confirmed ${i.confirmed}`)] };
    }) };
}

const ACTIONS = { CREATE_SO: createSalesOrders, CREATE_DELIVERY: createDeliveries, POST_GI: postGoodsIssue, CREATE_BILLING: createBilling, APPLY_ALLOCATION: applyAllocation };

function write(action, docs, opts) {
    const fn = ACTIONS[action];
    if (!fn) throw Object.assign(new Error(`Unknown action ${action}`), { status: 400 });
    return fn(world(), docs, opts);
}

module.exports = { batchStock, lastShipped, CUSTOMER_ARTICLES, plantForCity, world, reset, vhRows, worklist, availability, orders, deliveries, billing, openItems, docFlow, write, MASTERS, CUSTOMERS, MATERIALS };
