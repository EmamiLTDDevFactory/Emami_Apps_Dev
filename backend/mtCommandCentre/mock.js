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
    plant: [['2101', 'CFA Kolkata (Dankuni)'], ['2102', 'CFA Bhiwandi'], ['2103', 'CFA Delhi (Kundli)'], ['2104', 'CFA Bengaluru'], ['2105', 'Depot Pune'], ['1001', 'Factory Pantnagar'], ['1002', 'Factory Guwahati']],
    shippingPoint: [['2101', 'Dankuni dispatch'], ['2102', 'Bhiwandi dispatch'], ['2103', 'Kundli dispatch'], ['2104', 'Bengaluru dispatch']],
    customerGroup: [['Z1', 'MT Key Account'], ['Z2', 'MT Regional Chain'], ['Z3', 'MT Cash & Carry'], ['Z4', 'eCommerce Platform']],
    // texts as in SAP EDS (TVAKT / TVFKT / TVFST, read 22-12-2026) for the MT sales area EM01 / 30 / 10
    orderType: [['ZOD1', 'Depot Sales'], ['ZRD1', 'Depot Rtrns'], ['ZCR1', 'Cr Req Norm w ref'], ['ZDR1', 'Dr Req Norm w ref']],
    deliveryPriority: [['01', 'Very high'], ['02', 'High'], ['03', 'Normal'], ['04', 'Low'], ['05', 'Very low']],
    orderReason: [['Z01', 'Scheme / promotion claim'], ['Z02', 'Rate difference'], ['Z03', 'Quantity shortage (GRN)'], ['Z04', 'Damage / expiry'], ['Z05', 'Listing / display fee'], ['Z09', 'Other'],
        ['R01', 'Return: damaged in transit'], ['R02', 'Return: expired / near expiry'], ['R03', 'Return: wrong article or MRP supplied'], ['R04', 'Return: excess over PO'], ['R05', 'Return: quality complaint'], ['R06', 'Return: product recall']],
    materialGroup: [['HAIROIL', 'Hair oils'], ['CREAM', 'Creams & lotions'], ['BALM', 'Balms & pain'], ['TALC', 'Talc & powders'], ['FACE', 'Face care']],
    deliveryBlock: [['ZB', 'Credit hold'], ['Z1', 'Appointment pending'], ['Z2', 'PO expired']],
    billingBlock: [['08', 'Check Credit Memo'], ['09', 'Check Debit Memo']],
    rejectionReason: [['Z1', 'Customer cancelled - out of stock'], ['Z2', 'PO expired'], ['Z3', 'Price dispute'], ['Z4', 'Duplicate order'], ['Z5', 'Delisted at retailer'],
        ['12', 'Price difference beyond tolerance'], ['M1', 'Material excluded for the customer'], ['M2', 'Material blocked for sales'], ['M3', 'MRP not available in stock'], ['M4', 'Fresh stock not available']],
    billingType: [['ZBI1', 'Domestic Invoice'], ['ZCR1', 'Credit Memo'], ['ZDR1', 'Debit Memo'], ['ZBRE', 'Credit for Returns'], ['ZSTI', 'STO Tax Invoice'], ['S1', 'Cancel. Invoice (S1)'], ['S2', 'Cancel of Cred Memo']],
    purchasingDocType: [['ZUB', 'STO - same state (delivery challan)'], ['ZST', 'STO - inter-state (tax invoice)']],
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
// pack variants (same product, its own SAP code, batches carry the older MRP): the substitutes of the B2B MRP / stock queue.
// Kept out of MATERIALS so the generated demo world (orders, stock) stays as it was.
const VARIANTS = [
    ['F10011', 'Navratna Cool Oil 200ml (new pack)', 'HAIROIL', '10', 3960, 48, '8901248101011'],
    ['F20011', 'Boroplus Antiseptic Cream 80ml (new pack)', 'CREAM', '10', 5880, 72, '8901248102011'],
];
const VARIANT_SET = new Set(VARIANTS.map((v) => v[0]));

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
        world.orders.push({ salesOrder: String(++so), orderType: (r(), 'ZOD1'), salesOrg: 'EM01', distChannel: c[3] === 'Z4' ? '55' : '30', division: '10',
            soldTo: c[0], shipTo: st[0], customerPo: source === 'MANUAL' && r() < 0.5 ? '' : `PO${String(700000 + i * 37)}`, customerPoDate: iso(created - DAY),
            poValidTo: iso(created + (10 + Math.floor(r() * 15)) * DAY), createdOn: iso(created), source, creditBlocked: r() < 0.06, deliveryBlock: r() < 0.05 ? 'Z1' : '',
            promotion: r() < 0.2, appointmentAt: r() < 0.25 ? new Date(t0 + Math.floor(r() * 5) * DAY + 10 * 3600000).toISOString() : null, items });
    }
    // the BOP worked example of the blueprint (illustrative): six orders on 2102 / F10001, 1,000 cases feasible
    const ex = [['300010', '400101', 400, 300, 'Z1'], ['300020', '400201', 250, 200, 'Z1'], ['300030', '400301', 300, 100, 'Z2'], ['300040', '400401', 300, 200, 'Z3'], ['300050', '400501', 150, 50, 'Z2'], ['300070', '400701', 50, 0, 'Z2']];
    for (const [sold, ship, qty, conf] of ex) {
        world.orders.push({ salesOrder: String(++so), orderType: 'ZOD1', salesOrg: 'EM01', distChannel: '30', division: '10', soldTo: sold, shipTo: ship,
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
        world.orders.push({ salesOrder, orderType: 'ZOD1', salesOrg: 'EM01', distChannel: c[3] === 'Z4' ? '55' : '30', division: '10', soldTo: c[0], shipTo: st[0],
            customerPo: `PO${String(500000 + i * 41)}`, customerPoDate: iso(created - DAY), poValidTo: iso(due + 7 * DAY), createdOn: iso(created), source: 'EDI',
            creditBlocked: false, deliveryBlock: '', promotion: false, appointmentAt: null, history: true,
            items: [{ item: '000010', material: m[0], plant, qty, confirmed: delivered, delivered, picked: 0, unitPrice: m[4], uom: 'CS', requestedDate: iso(due), confirmedDate: iso(due), deliveryPriority: '03' }] });
        world.deliveries.push({ delivery: String(++world.seq.dl), createdOn: iso(Date.parse(gi) - DAY), shippingPoint: plant, plant, soldTo: c[0], shipTo: st[0], customerPo: `PO${String(500000 + i * 41)}`,
            goodsIssued: true, goodsIssueDate: gi, materialDoc: String(++world.seq.md), billed: true, history: true,
            items: [{ item: '000010', salesOrder, orderItem: '000010', material: m[0], qty: delivered, uom: 'CS', batch: '', mfgDate: null, expiryDate: null, mrp: null, ean: m[6] || '' }] });
    }
    // some invoices paid already (cleared)
    world.openItems.forEach((oi, i) => { if (i % 4 === 0) pay(world, oi, i); });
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
            world.billing.push({ billingDoc, billingType: 'ZBI1', billingDate: date, soldTo: c[0], payer: c[0], netValue: net, tax, currency: 'INR', deliveries: [], salesOrders: [],
                accountingDoc, irn: `IRN${billingDoc}${'0'.repeat(50)}`.slice(0, 64), customerPo: `PO${600000 + world.seq.bd % 1000}` });
            world.openItems.push({ companyCode: 'EM01', fiscalYear: date.slice(0, 4), accountingDoc, item: '001', customer: c[0], billingDoc, reference: billingDoc, documentDate: date,
                dueDate: iso(t0 - days * DAY + 45 * DAY), amount: Math.round((net + tax) * 100) / 100, currency: 'INR', customerPo: '' });
        }
    }
    // earlier in the financial year: invoices every ~2 weeks per retailer, paid 30-50 days later, a scheme credit note each
    // quarter - all cleared, so only the customer ledger shows them (open items, ageing and cash matching stay as they are)
    const fy0 = Date.parse(`${new Date(t0).getUTCMonth() >= 3 ? new Date(t0).getUTCFullYear() : new Date(t0).getUTCFullYear() - 1}-04-01T00:00:00Z`);
    for (const c of CUSTOMERS) {
        let credits = []; // scheme credit notes are adjusted against the next payment (the retailer pays net)
        for (let d = fy0 + Math.floor(r() * 10) * DAY, k = 0; d < t0 - 75 * DAY; d += (12 + Math.floor(r() * 6)) * DAY, k++) {
            const credit = k % 7 === 6;
            const net = credit ? -Math.round((8000 + r() * 40000) / 10) * 10 : Math.round((60000 + r() * 400000) / 10) * 10;
            const tax = Math.round(net * 0.18 * 100) / 100;
            const billingDoc = String(++world.seq.bd);
            const accountingDoc = String(++world.seq.fi);
            const date = iso(d);
            world.billing.push({ billingDoc, billingType: credit ? 'ZCR1' : 'ZBI1', billingDate: date, soldTo: c[0], payer: c[0], netValue: net, tax, currency: 'INR', deliveries: [], salesOrders: [],
                accountingDoc, irn: `IRN${billingDoc}${'0'.repeat(50)}`.slice(0, 64), customerPo: credit ? `SCHEME-Q${Math.floor(new Date(d).getUTCMonth() / 3) + 1}` : `PO${610000 + world.seq.bd % 1000}`, history: true });
            const oi = { companyCode: 'EM01', fiscalYear: date.slice(0, 4), accountingDoc, item: '001', customer: c[0], billingDoc, reference: billingDoc, documentDate: date,
                dueDate: iso(d + 45 * DAY), amount: Math.round((net + tax) * 100) / 100, currency: 'INR', customerPo: '' };
            world.openItems.push(oi);
            if (credit) { credits.push(oi); continue; }
            pay(world, oi, 12 + Math.floor(r() * 20));
            const less = credits.reduce((a, x) => a + x.amount, 0); // negative
            oi.paidAmount = Math.round((oi.amount + less) * 100) / 100;
            for (const x of credits) Object.assign(x, { cleared: true, clearedBy: 'ADJUST', clearingDoc: oi.clearingDoc, clearingDate: oi.clearingDate });
            credits = [];
        }
        // a credit note not yet adjusted stays open, as in SAP
        for (const x of credits) Object.assign(x, { cleared: false });
    }
    // retailers pay invoices that are well past due (customer payment DZ clears the invoice: FI history for the ledger)
    world.openItems.forEach((oi, i) => { if (!oi.cleared && oi.amount > 0 && oi.documentDate <= iso(t0 - 52 * DAY) && i % 3 !== 0) pay(world, oi, i); });
    seedStos(world);
    for (const p of plants) for (const v of VARIANTS) world.stock[`${p}|${v[0]}`] = { unrestricted: 300, receipts: [] };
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
const matByCode = new Map([...MATERIALS, ...VARIANTS].map((m) => [m[0], m]));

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
        case 'material': return [...MATERIALS, ...VARIANTS].map((m) => ({ code: m[0], text: m[1], extra: { materialGroup: m[2], division: m[3], casePack: m[5], ean: m[6], uom: 'CS' } }));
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
        if ((o.category && o.category !== 'ORDER') || i.rejection) continue;
        const open = i.qty - i.delivered;
        if (open <= 0) continue;
        const m = matByCode.get(i.material);
        out.push({
            salesOrder: o.salesOrder, item: i.item, scheduleLine: '0001', orderType: o.orderType, salesOrg: o.salesOrg, distChannel: o.distChannel, division: o.division,
            soldTo: o.soldTo, soldToName: custName(o.soldTo), shipTo: o.shipTo, shipToName: shipToByCode.get(o.shipTo)?.name || custName(o.shipTo),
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
        const live = o.items.filter((i) => !i.rejection);
        const value = live.reduce((a, i) => a + i.qty * i.unitPrice, 0);
        const qty = live.reduce((a, i) => a + i.qty, 0);
        const conf = live.reduce((a, i) => a + i.confirmed, 0);
        const dlv = live.reduce((a, i) => a + i.delivered, 0);
        const cat = o.category || 'ORDER';
        const service = require('./sap').SERVICE0();
        if (cat === 'ORDER') for (const i of o.items) require('./sap').serviceLine(service, i.qty, i.delivered, i.rejection);
        if (cat !== 'ORDER') {
            const rcv = live.reduce((a, i) => a + (i.received || 0), 0);
            const cr = live.reduce((a, i) => a + (i.credited || 0), 0);
            const status = cat === 'RETURN'
                ? (qty > 0 && cr >= qty ? 'CREDITED' : rcv === 0 ? 'AWAITING_RETURN' : o.billingBlock ? 'APPROVAL' : cr < rcv ? 'TO_CREDIT' : 'PART_RECEIVED')
                : o.billingDoc ? 'BILLED' : o.billingBlock ? 'APPROVAL' : 'RELEASED';
            return { salesOrder: o.salesOrder, orderType: o.orderType, category: cat, salesOrg: o.salesOrg, distChannel: o.distChannel, soldTo: o.soldTo, soldToName: custName(o.soldTo),
                shipTo: o.shipTo, customerPo: o.customerPo, createdOn: o.createdOn, source: o.source, netValue: value, currency: 'INR', orderedQty: qty, confirmedQty: qty, deliveredQty: rcv, creditedQty: cr,
                status, billingBlock: o.billingBlock || '', orderReason: o.orderReason || '', referenceDoc: o.referenceDoc || '',
                creditBlocked: false, deliveryBlock: '', plants: [...new Set(o.items.map((i) => i.plant))], requestedDate: null, createdBy: o.createdBy || '' };
        }
        return { salesOrder: o.salesOrder, orderType: o.orderType, category: 'ORDER', salesOrg: o.salesOrg, distChannel: o.distChannel, soldTo: o.soldTo, soldToName: custName(o.soldTo),
            shipTo: o.shipTo, customerPo: o.customerPo, createdOn: o.createdOn, source: o.source, netValue: value, currency: 'INR', orderedQty: qty, confirmedQty: conf,
            deliveredQty: dlv, status: dlv >= qty ? 'DELIVERED' : dlv > 0 ? 'PARTIAL' : conf >= qty ? 'CONFIRMED' : conf > 0 ? 'PART_CONFIRMED' : 'UNCONFIRMED',
            creditBlocked: o.creditBlocked, deliveryBlock: o.deliveryBlock, plants: [...new Set(o.items.map((i) => i.plant))],
            requestedDate: o.items.map((i) => i.requestedDate).filter(Boolean).sort()[0] || null, ...service };
    });
}
const deliveries = () => world().deliveries.map((d) => ({ ...d, shipToName: shipToByCode.get(d.shipTo)?.name || custName(d.shipTo), soldToName: custName(d.soldTo), items: d.items.map((i) => ({ ...i, materialText: matText(i.material) })) }));
const billing = () => world().billing.map((b) => ({ ...b, soldToName: custName(b.soldTo) }));
const openItems = () => world().openItems.filter((o) => !o.cleared).map((o) => ({ ...o, customerName: custName(o.customer) }));

function docFlow(doc) {
    const w = world();
    const o = w.orders.find((x) => x.salesOrder === doc) || w.orders.find((x) => w.deliveries.some((d) => d.delivery === doc && d.items.some((i) => i.salesOrder === x.salesOrder)))
        || w.orders.find((x) => w.billing.some((b) => b.billingDoc === doc && b.salesOrders.includes(x.salesOrder)));
    if (!o) return null;
    const dls = deliveries().filter((d) => d.items.some((i) => i.salesOrder === o.salesOrder));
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
    const variant = VARIANT_SET.has(material);
    const ages = variant ? [20, 60, 110, 150, 200] : [25, 95, 230, Math.round(life * 0.72), life - 40];
    const shares = [0.32, 0.28, 0.2, 0.12, 0.08];
    const total = Math.max(0, s.unrestricted);
    const out = ages.map((age, i) => {
        const mfg = t0 - age * DAY;
        const used = (w.batchUsed || {})[`${plant}|${material}|${i}`] || 0;
        return { batch: `B${new Date(mfg).toISOString().slice(2, 4)}${new Date(mfg).toISOString().slice(5, 7)}${material.slice(-3)}${i + 1}`, plant, material,
            qty: Math.max(0, Math.floor(total * shares[i]) - used), mfgDate: iso(mfg), expiryDate: iso(mfg + life * DAY), mrp: i < 3 && !variant ? Math.round(m[4] / (m[5] || 1) * 1.9) : Math.round(m[4] / (m[5] || 1) * 1.75),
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

/** Demo customer payment (FI document type DZ) that clears an invoice's open item. */
function pay(w, oi, i) {
    w.seq.dz = w.seq.dz || 1500010000;
    const due = Date.parse(`${oi.documentDate}T00:00:00Z`) + (18 + (i % 27)) * DAY;
    Object.assign(oi, { cleared: true, clearedBy: 'PAYMENT', clearingDoc: String(++w.seq.dz), clearingDate: iso(Math.min(today(), due)) });
}

// ---------------------------------------------------------------- customer ledger (FI line items: BSID open + BSAD cleared)
const FI_TYPE = { ZBI1: ['RV', 'Invoice'], ZDR1: ['RV', 'Debit note'], ZCR1: ['RV', 'Credit note'], ZBRE: ['RV', 'Returns credit'], S1: ['RV', 'Invoice cancellation'] };
/** Every FI line item posted to the customer: + debit, - credit. */
function ledgerLines(customer, w = world()) {
    const bill = new Map(w.billing.map((b) => [b.billingDoc, b]));
    const out = [];
    for (const oi of w.openItems) {
        if (oi.customer !== customer) continue;
        const b = bill.get(oi.billingDoc);
        const [docType, typeText] = FI_TYPE[b?.billingType] || ['RV', 'Invoice'];
        out.push({ postingDate: oi.documentDate, docType, typeText, document: oi.accountingDoc, billingDoc: oi.billingDoc || '', reference: oi.customerPo || b?.customerPo || '',
            amount: oi.amount, dueDate: oi.dueDate || null, clearingDoc: oi.clearingDoc || null, clearingDate: oi.clearingDate || null, open: !oi.cleared });
        if (!oi.cleared) continue;
        if (oi.clearedBy === 'CANCEL') {
            const c = bill.get(b?.cancellationDoc);
            out.push({ postingDate: oi.clearingDate, docType: 'RV', typeText: 'Invoice cancellation', document: c?.accountingDoc || oi.clearingDoc, billingDoc: b?.cancellationDoc || '',
                reference: `Cancels ${oi.billingDoc}`, amount: -oi.amount, dueDate: null, clearingDoc: oi.clearingDoc, clearingDate: oi.clearingDate, open: false });
        } else if (oi.clearedBy === 'ADJUST') {
            // adjusted in the payment of a later invoice: no line of its own, that payment is net of it
        } else if (oi.clearingDoc) {
            const paid = oi.paidAmount ?? oi.amount;
            const adj = Math.round((oi.amount - paid) * 100) / 100;
            out.push({ postingDate: oi.clearingDate, docType: 'DZ', typeText: paid > 0 ? 'Payment received' : 'Refund paid', document: oi.clearingDoc, billingDoc: '',
                reference: adj ? `Clears ${oi.billingDoc} less credit note Rs ${adj.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `Clears ${oi.billingDoc}`, amount: -paid, dueDate: null, clearingDoc: oi.clearingDoc, clearingDate: oi.clearingDate, open: false });
        }
    }
    return out;
}
/** Ledger for a period: opening balance (everything before `from`) and the lines from..to. */
function ledger(customer, from, to) {
    const all = ledgerLines(customer);
    if (!all.length && !custByCode.has(customer)) return null;
    const opening = Math.round(all.filter((l) => l.postingDate < from).reduce((a, l) => a + l.amount, 0) * 100) / 100;
    return { customer, customerName: custName(customer), currency: 'INR', opening, lines: all.filter((l) => l.postingDate >= from && l.postingDate <= to) };
}

function createSalesOrders(w, docs, { testRun = false } = {}) {
    const results = docs.map((d) => {
        const errs = [];
        if (!custByCode.has(d.soldTo)) errs.push(msg('E', `Sold-to party ${d.soldTo} does not exist in sales area ${d.salesOrg}/${d.distChannel}/${d.division}`));
        if (d.shipTo && d.shipTo !== d.soldTo && !shipToByCode.has(d.shipTo)) errs.push(msg('E', `Ship-to party ${d.shipTo} is not a partner of ${d.soldTo}`));
        if (d.customerPo && w.orders.some((o) => o.soldTo === d.soldTo && o.customerPo === d.customerPo)) errs.push(msg('E', `Purchase order ${d.customerPo} already exists for ${d.soldTo} (duplicate PO)`));
        const items = (d.items || []).map((it, k) => {
            const m = matByCode.get(it.material);
            if (!m) { errs.push(msg('E', `Material ${it.material} is not listed for sales org ${d.salesOrg}`)); return null; }
            const atp = Math.max(0, availability(it.plant, it.material).find((b) => b.bucket === 'LATER').atpQty);
            const confirmed = it.rejection ? 0 : Math.min(it.quantity, atp);
            // B2B (EDI) lines: rejection reason, PO item / MRP (VBAP-ZZMRP), ZDO5 discount as a lower unit price
            const disc = it.zdo5 > 0 && it.quantity > 0 ? it.zdo5 / it.quantity : 0;
            return { item: String((k + 1) * 10).padStart(6, '0'), material: it.material, plant: it.plant, qty: it.quantity, confirmed, delivered: 0, picked: 0, unitPrice: Math.round((m[4] - disc) * 100) / 100, uom: 'CS',
                requestedDate: d.requestedDate, confirmedDate: confirmed ? d.requestedDate : null, deliveryPriority: '03',
                ...(it.rejection ? { rejection: it.rejection } : {}), ...(it.poItem ? { poItem: it.poItem, poMrp: it.poMrp || null, article: it.article || '', ean: it.ean || '', zdo5: it.zdo5 || 0, zcmt: it.zcmt ?? null } : {}) };
        });
        if (errs.length) return { ref: d.ref, ok: false, messages: errs };
        const net = items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
        const sim = { netValue: net, tax: Math.round(net * 0.18 * 100) / 100, currency: 'INR', items: items.map((i) => ({ item: i.item, material: i.material, qty: i.qty, confirmedQty: i.confirmed, netPrice: i.unitPrice })) };
        if (testRun) return { ref: d.ref, ok: true, simulated: sim, messages: [msg('S', 'Check passed - nothing saved')] };
        const salesOrder = String(++w.seq.so);
        w.orders.push({ salesOrder, orderType: d.orderType || 'ZOD1', salesOrg: d.salesOrg, distChannel: d.distChannel, division: d.division, soldTo: d.soldTo, shipTo: d.shipTo || d.soldTo,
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
        const b = { billingDoc, billingType: 'ZBI1', billingDate: iso(today()), soldTo: dls[0].soldTo, payer: dls[0].soldTo, netValue: net, tax, currency: 'INR',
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

// ---------------------------------------------------------------- sales document change, memos, reversals (ZMT_O2C_SRV unified contract)

const CATEGORY_TYPE = { ORDER: 'ZOD1', CREDIT_REQ: 'ZCR1', DEBIT_REQ: 'ZDR1', RETURN: 'ZRD1' };
const orderEtag = (o) => `${o.salesOrder}-${o.items.map((i) => `${i.qty}/${i.confirmed}/${i.delivered}/${i.rejection || ''}`).join(',')}-${o.deliveryBlock || ''}-${o.billingBlock || ''}-${o.creditBlocked ? 1 : 0}`;

/** Credit / debit memo request, return (BAPI_SALESORDER_CREATEFROMDAT2 with the type from ZMT_DOCTYPE_MAP). */
function createMemos(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const errs = [];
        if (!custByCode.has(d.soldTo)) errs.push(msg('E', `Sold-to party ${d.soldTo} does not exist`));
        if (!d.orderReason) errs.push(msg('E', 'Order reason is required for this document type (ZMT/011)'));
        const ref = d.referenceDoc ? w.billing.find((b) => b.billingDoc === d.referenceDoc) : null;
        if (d.referenceDoc && !ref) errs.push(msg('E', `Reference invoice ${d.referenceDoc} not found`));
        if (ref && ref.soldTo !== d.soldTo) errs.push(msg('E', `Invoice ${d.referenceDoc} belongs to another customer`));
        if (d.category === 'RETURN' && !ref) errs.push(msg('E', 'A return needs the invoice it refers to'));
        if (d.category === 'RETURN' && ref) return errs.length ? { ref: d.ref, ok: false, messages: errs } : createReturn(w, d, ref, testRun);
        const items = (d.items || []).map((it, k) => {
            const m = matByCode.get(it.material);
            if (!m) { errs.push(msg('E', `Material ${it.material} not found`)); return null; }
            const price = Number(it.price) > 0 ? Number(it.price) : m[4];
            return { item: String((k + 1) * 10).padStart(6, '0'), material: it.material, plant: it.plant, qty: it.quantity, confirmed: it.quantity, delivered: 0, picked: 0, unitPrice: price, uom: 'CS', requestedDate: null, confirmedDate: null, deliveryPriority: '03' };
        });
        if (errs.length) return { ref: d.ref, ok: false, messages: errs };
        const net = items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
        const sim = { netValue: net, tax: Math.round(net * 0.18 * 100) / 100, currency: 'INR' };
        if (testRun) return { ref: d.ref, ok: true, simulated: sim, messages: [msg('S', 'Check passed - nothing saved')] };
        const salesOrder = String(++w.seq.so);
        w.orders.push({ salesOrder, category: d.category, orderType: CATEGORY_TYPE[d.category], salesOrg: d.salesOrg, distChannel: d.distChannel, division: d.division, soldTo: d.soldTo, shipTo: d.soldTo,
            customerPo: d.customerPo || '', createdOn: iso(today()), source: 'MANUAL', creditBlocked: false, deliveryBlock: '', billingBlock: d.category === 'DEBIT_REQ' ? '09' : d.category === 'RETURN' ? '' : '08',
            orderReason: d.orderReason, referenceDoc: d.referenceDoc || '', note: d.note || '', items });
        const what = { CREDIT_REQ: 'Credit memo request', DEBIT_REQ: 'Debit memo request', RETURN: 'Return order' }[d.category];
        return { ref: d.ref, ok: true, salesOrder, simulated: sim, messages: [msg('S', `${what} ${salesOrder} has been saved${d.category === 'RETURN' ? '' : ` with billing block ${d.category === 'DEBIT_REQ' ? '09' : '08'} (approval)`}`)] };
    }) };
}

/** BAPI_SALESORDER_CHANGE: header (PO, blocks, credit release), items (quantity, rejection, priority, date), new items; guarded by the order etag. */
function changeSalesOrders(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const o = w.orders.find((x) => x.salesOrder === d.salesOrder);
        if (!o) return { ref: d.ref, ok: false, messages: [msg('E', `Sales document ${d.salesOrder} not found`)] };
        if (d.expectedEtag && d.expectedEtag !== orderEtag(o)) return { ref: d.ref, ok: false, stale: true, messages: [msg('E', `Sales document ${d.salesOrder} was changed by someone else - reload and try again`)] };
        if (o.billingDoc && d.billingBlock !== undefined) return { ref: d.ref, ok: false, messages: [msg('E', 'The document is already billed')] };
        const errs = [];
        const plan = [];
        for (const c of d.items || []) {
            const i = o.items.find((x) => x.item === c.item);
            if (!i) { errs.push(msg('E', `Item ${c.item} not found`)); continue; }
            if (c.reject && i.delivered > 0) errs.push(msg('E', `Item ${c.item} is partly delivered - reduce the quantity instead of rejecting`));
            if (c.material && c.material !== i.material) {
                if (!matByCode.has(c.material)) errs.push(msg('E', `Material ${c.material} not found`));
                if (i.delivered > 0 || w.deliveries.some((dl) => dl.items.some((x) => x.salesOrder === o.salesOrder && x.orderItem === i.item))) errs.push(msg('E', `Item ${c.item} is already in a delivery - the material can no longer change`));
            }
            if (c.qty !== undefined && c.qty < i.delivered) errs.push(msg('E', `Item ${c.item}: quantity cannot go below the delivered ${i.delivered}`));
            plan.push({ i, c });
        }
        const adds = (d.addItems || []).map((a) => { const m = matByCode.get(a.material); if (!m) errs.push(msg('E', `Material ${a.material} not found`)); return { a, m }; });
        if (errs.length) return { ref: d.ref, ok: false, messages: errs };
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Change can be saved')] };
        if (d.customerPo !== undefined) o.customerPo = d.customerPo;
        if (d.poValidTo !== undefined) o.poValidTo = d.poValidTo || null;
        if (d.deliveryBlock !== undefined) o.deliveryBlock = d.deliveryBlock;
        if (d.billingBlock !== undefined) o.billingBlock = d.billingBlock;
        if (d.releaseCredit) o.creditBlocked = false;
        for (const { i, c } of plan) {
            if (c.reject) { i.rejection = c.reject; i.confirmed = i.delivered; }
            if (c.material && c.material !== i.material) { i.material = c.material; i.unitPrice = matByCode.get(c.material)[4]; }
            if (c.unreject && i.rejection) {
                i.rejection = '';
                const atp = Math.max(0, availability(i.plant, i.material).find((b) => b.bucket === 'LATER').atpQty);
                i.confirmed = Math.min(i.qty, atp + i.delivered);
                i.confirmedDate = i.confirmed ? i.requestedDate : null;
            }
            if (c.zdo5 !== undefined && i.qty > 0) { i.zdo5 = c.zdo5; i.unitPrice = Math.round((matByCode.get(i.material)[4] - c.zdo5 / i.qty) * 100) / 100; }
            if (c.qty !== undefined) { i.qty = c.qty; if (i.confirmed > c.qty) i.confirmed = c.qty; }
            if (c.requestedDate) i.requestedDate = c.requestedDate;
            if (c.deliveryPriority) i.deliveryPriority = c.deliveryPriority;
        }
        for (const { a, m } of adds) {
            const atp = Math.max(0, availability(a.plant, a.material).find((b) => b.bucket === 'LATER').atpQty);
            const confirmed = Math.min(a.quantity, atp);
            const last = Math.max(...o.items.map((i) => Number(i.item)));
            const req = o.items[0]?.requestedDate || iso(today() + 3 * DAY);
            o.items.push({ item: String(last + 10).padStart(6, '0'), material: a.material, plant: a.plant, qty: a.quantity, confirmed, delivered: 0, picked: 0, unitPrice: m[4], uom: 'CS',
                requestedDate: req, confirmedDate: confirmed ? req : null, deliveryPriority: '03' });
        }
        return { ref: d.ref, ok: true, salesOrder: o.salesOrder, messages: [msg('S', `Sales document ${o.salesOrder} has been saved`)] };
    }) };
}

/** WS_REVERSE_GOODS_ISSUE (VL09): only before billing. */
function reverseGoodsIssue(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const dl = w.deliveries.find((x) => x.delivery === d.delivery);
        if (!dl) return { ref: d.ref, ok: false, messages: [msg('E', `Delivery ${d.delivery} not found`)] };
        if (!dl.goodsIssued) return { ref: d.ref, ok: false, messages: [msg('E', 'Goods issue has not been posted')] };
        if (dl.billed) return { ref: d.ref, ok: false, messages: [msg('E', `Cancel invoice ${dl.billingDoc || ''} first`)] };
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Goods issue can be reversed')] };
        for (const it of dl.items) { const s = w.stock[`${dl.plant}|${it.material}`]; if (s) s.unrestricted += it.qty; }
        const reversalDoc = String(++w.seq.md);
        dl.goodsIssued = false; dl.goodsIssueDate = null; dl.materialDoc = null;
        return { ref: d.ref, ok: true, materialDoc: reversalDoc, messages: [msg('S', `Goods issue reversed: material document ${reversalDoc} (movement 602)`)] };
    }) };
}

/** BAPI_OUTB_DELIVERY_CHANGE with DLV_DEL: only before goods issue; the order lines become open again. */
function deleteDeliveries(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const k = w.deliveries.findIndex((x) => x.delivery === d.delivery);
        if (k < 0) return { ref: d.ref, ok: false, messages: [msg('E', `Delivery ${d.delivery} not found`)] };
        const dl = w.deliveries[k];
        if (dl.goodsIssued) return { ref: d.ref, ok: false, messages: [msg('E', 'Reverse the goods issue first')] };
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Delivery can be deleted')] };
        for (const it of dl.items) {
            const o = w.orders.find((x) => x.salesOrder === it.salesOrder);
            const oi = o?.items.find((x) => x.item === it.orderItem);
            if (oi) { oi.delivered = Math.max(0, oi.delivered - it.qty); oi.picked = Math.max(0, oi.picked - it.qty); }
        }
        w.deliveries.splice(k, 1);
        return { ref: d.ref, ok: true, delivery: d.delivery, messages: [msg('S', `Delivery ${d.delivery} has been deleted`)] };
    }) };
}

/** BAPI_BILLINGDOC_CANCEL1: cancellation S1; refused once the receivable is cleared. */
function cancelBilling(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const b = w.billing.find((x) => x.billingDoc === d.billingDoc);
        if (!b) return { ref: d.ref, ok: false, messages: [msg('E', `Billing document ${d.billingDoc} not found`)] };
        if (b.billingType === 'S1') return { ref: d.ref, ok: false, messages: [msg('E', 'A cancellation document cannot be cancelled')] };
        const ret = w.orders.find((o) => o.category === 'RETURN' && o.referenceDoc === b.billingDoc && o.items.some((i) => !i.rejection));
        if (ret && !b.cancelled) return { ref: d.ref, ok: false, messages: [msg('E', `Return ${ret.salesOrder} refers to invoice ${b.billingDoc} - settle the return first`)] };
        if (b.cancelled) return { ref: d.ref, ok: true, replayed: true, cancellationDoc: b.cancellationDoc, messages: [msg('W', `Billing document ${d.billingDoc} is already cancelled`)] };
        const oi = w.openItems.find((x) => x.billingDoc === b.billingDoc);
        if (oi?.cleared) return { ref: d.ref, ok: false, messages: [msg('E', `The receivable of ${d.billingDoc} is cleared - reset the clearing in Finance first`)] };
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Billing document can be cancelled')] };
        const cancellationDoc = String(++w.seq.bd);
        b.cancelled = true; b.cancellationDoc = cancellationDoc;
        w.billing.push({ billingDoc: cancellationDoc, billingType: 'S1', billingDate: iso(today()), soldTo: b.soldTo, payer: b.payer, netValue: -b.netValue, tax: -b.tax, currency: 'INR',
            deliveries: [], salesOrders: b.salesOrders, accountingDoc: String(++w.seq.fi), irn: '', customerPo: b.customerPo, cancels: b.billingDoc });
        for (const no of b.deliveries) { const dl = w.deliveries.find((x) => x.delivery === no); if (dl) { dl.billed = false; dl.billingDoc = null; } }
        for (const so of b.salesOrders) { const o = w.orders.find((x) => x.salesOrder === so); if (o?.billingDoc === b.billingDoc) o.billingDoc = null; }
        if (oi) Object.assign(oi, { cleared: true, clearedBy: 'CANCEL', clearingDoc: w.billing[w.billing.length - 1].accountingDoc, clearingDate: iso(today()) });
        return { ref: d.ref, ok: true, cancellationDoc, messages: [msg('S', `Billing document ${d.billingDoc} cancelled by ${cancellationDoc}`)] };
    }) };
}

/** Order-related billing of an approved memo request / return (ZCR1 credit memo, ZDR1 debit memo, ZBRE returns credit). */
function billMemos(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const o = w.orders.find((x) => x.salesOrder === d.salesOrder);
        if (!o || !o.category || o.category === 'ORDER') return { ref: d.ref, ok: false, messages: [msg('E', `Memo request ${d.salesOrder} not found`)] };
        if (o.category === 'RETURN') return billReturn(w, d, o, testRun);
        if (o.billingDoc) return { ref: d.ref, ok: true, replayed: true, billingDoc: o.billingDoc, messages: [msg('W', `Already billed: ${o.billingDoc}`)] };
        if (o.billingBlock) return { ref: d.ref, ok: false, messages: [msg('E', `Billing block ${o.billingBlock} - approve the request first`)] };
        const live = o.items.filter((i) => !i.rejection);
        const net = live.reduce((a, i) => a + i.qty * i.unitPrice, 0);
        const tax = Math.round(net * 0.18 * 100) / 100;
        const sign = o.category === 'DEBIT_REQ' ? 1 : -1;
        if (testRun) return { ref: d.ref, ok: true, simulated: { netValue: net, tax, currency: 'INR' }, messages: [msg('S', 'Memo can be billed')] };
        const billingDoc = String(++w.seq.bd);
        const accountingDoc = String(++w.seq.fi);
        const billingType = { CREDIT_REQ: 'ZCR1', DEBIT_REQ: 'ZDR1', RETURN: 'ZBRE' }[o.category];
        o.billingDoc = billingDoc;
        w.billing.push({ billingDoc, billingType, billingDate: iso(today()), soldTo: o.soldTo, payer: o.soldTo, netValue: sign * net, tax: sign * tax, currency: 'INR', deliveries: [], salesOrders: [o.salesOrder],
            accountingDoc, irn: `IRN${billingDoc}${'0'.repeat(50)}`.slice(0, 64), customerPo: o.customerPo, reference: o.referenceDoc });
        w.openItems.push({ companyCode: 'EM01', fiscalYear: String(new Date().getUTCFullYear()), accountingDoc, item: '001', customer: o.soldTo, billingDoc, reference: billingDoc,
            documentDate: iso(today()), dueDate: iso(today()), amount: sign * Math.round((net + tax) * 100) / 100, currency: 'INR', customerPo: o.customerPo });
        const what = { ZCR1: 'Credit memo', ZDR1: 'Debit memo', ZBRE: 'Returns credit' }[billingType];
        return { ref: d.ref, ok: true, billingDoc, accountingDoc, messages: [msg('S', `${what} ${billingDoc} has been saved`)] };
    }) };
}

// ---------------------------------------------------------------- customer returns with reference to an invoice
// SAP standard: VA01 order type RE "with reference" to the billing document (copy control VTAF F2 -> RE,
// BAPI_CUSTOMERRETURN_CREATE), billing block 08, returns delivery ZLR1 + goods receipt 651 (blocked returns stock),
// then the returns credit (ZRD1 order, ZBRE billing) for the quantity actually received.

/** GST: a credit note must be issued by 30 November after the end of the financial year of the supply (CGST Act s.34(2)). */
const gstCreditNoteBy = (billingDate) => {
    const d = new Date(`${billingDate}T00:00:00Z`);
    return `${d.getUTCMonth() >= 3 ? d.getUTCFullYear() + 1 : d.getUTCFullYear()}-11-30`;
};
const returnedQty = (w, invoice, refItem) => w.orders.filter((o) => o.category === 'RETURN' && o.referenceDoc === invoice)
    .reduce((a, o) => a + o.items.filter((i) => i.refItem === refItem && !i.rejection).reduce((s, i) => s + i.qty, 0), 0);

/** The invoice items a return may refer to: invoiced, already returned (open + received return orders), still returnable. */
function returnable(no, w = world()) {
    const b = w.billing.find((x) => x.billingDoc === no);
    if (!b) return null;
    const lines = [];
    for (const dn of b.deliveries) {
        const dl = w.deliveries.find((x) => x.delivery === dn);
        for (const it of dl?.items || []) {
            const oi = w.orders.find((o) => o.salesOrder === it.salesOrder)?.items.find((x) => x.item === it.orderItem);
            const refItem = String((lines.length + 1) * 10).padStart(6, '0'); // same numbering as the invoice items
            const back = returnedQty(w, no, refItem);
            lines.push({ refItem, material: it.material, materialText: matText(it.material), plant: dl.plant, batch: it.batch || '', expiryDate: it.expiryDate || null, uom: it.uom,
                invoicedQty: it.qty, returnedQty: back, returnableQty: Math.max(0, it.qty - back), unitPrice: oi?.unitPrice || 0, salesOrder: it.salesOrder });
        }
    }
    const so = w.orders.find((o) => o.salesOrder === lines[0]?.salesOrder);
    const blocked = b.billingType !== 'ZBI1' ? `${b.billingDoc} is not a customer invoice (type ${b.billingType}) - a return refers to the invoice that was supplied`
        : b.cancelled ? `Invoice ${no} is cancelled (${b.cancellationDoc}) - nothing to return against`
        : !lines.length ? `Invoice ${no} has no item detail in SAP to return against` : !lines.some((l) => l.returnableQty > 0) ? `Everything on invoice ${no} has already been returned` : '';
    const by = gstCreditNoteBy(b.billingDate);
    return { billingDoc: no, billingType: b.billingType, billingDate: b.billingDate, soldTo: b.soldTo, soldToName: custName(b.soldTo), salesOrg: so?.salesOrg || 'EM01',
        distChannel: so?.distChannel || '30', division: so?.division || '10', customerPo: b.customerPo || '', blocked, gstCreditNoteBy: by, gstLate: iso(today()) > by,
        lines: lines.map(({ salesOrder, ...l }) => l) }; // eslint-disable-line no-unused-vars
}

/** Return order with reference to the invoice: material, plant, batch and price are copied from the invoice; quantity <= still returnable. */
function createReturn(w, d, ref, testRun) {
    const r = returnable(ref.billingDoc, w);
    const errs = [];
    if (r.blocked) errs.push(msg('E', r.blocked));
    const asked = new Map();
    const items = [];
    (d.items || []).forEach((it) => {
        const l = r.lines.find((x) => x.refItem === it.refItem);
        if (!l) { errs.push(msg('E', `Item ${Number(it.refItem) || '?'} is not on invoice ${ref.billingDoc}`)); return; }
        asked.set(l.refItem, (asked.get(l.refItem) || 0) + it.quantity);
        items.push({ item: String((items.length + 1) * 10).padStart(6, '0'), refItem: l.refItem, material: l.material, plant: l.plant, batch: l.batch, qty: it.quantity, confirmed: it.quantity,
            delivered: 0, received: 0, credited: 0, picked: 0, unitPrice: l.unitPrice, uom: l.uom, requestedDate: null, confirmedDate: null, deliveryPriority: '03' });
    });
    for (const [refItem, q] of asked) {
        const l = r.lines.find((x) => x.refItem === refItem);
        if (q > l.returnableQty) errs.push(msg('E', `Invoice item ${Number(refItem)} (${l.materialText}): only ${l.returnableQty} ${l.uom} can still be returned - invoiced ${l.invoicedQty}, already returned ${l.returnedQty}`));
    }
    if (!items.length && !errs.length) errs.push(msg('E', 'Give a return quantity on at least one invoice item'));
    if (errs.length) return { ref: d.ref, ok: false, messages: errs };
    const net = items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
    const sim = { netValue: net, tax: Math.round(net * 0.18 * 100) / 100, currency: 'INR' };
    const warn = r.gstLate ? [msg('W', `GST: the credit note for invoice ${ref.billingDoc} was due by ${r.gstCreditNoteBy} (CGST s.34) - the credit can carry no GST reduction`)] : [];
    if (testRun) return { ref: d.ref, ok: true, simulated: sim, messages: [msg('S', `Return can be created: ${items.length} item(s), prices from invoice ${ref.billingDoc}`), ...warn] };
    const salesOrder = String(++w.seq.so);
    w.orders.push({ salesOrder, category: 'RETURN', orderType: CATEGORY_TYPE.RETURN, salesOrg: r.salesOrg, distChannel: r.distChannel, division: r.division, soldTo: ref.soldTo, shipTo: ref.soldTo,
        customerPo: d.customerPo || '', createdOn: iso(today()), source: 'MANUAL', creditBlocked: false, deliveryBlock: '', billingBlock: '08', orderReason: d.orderReason,
        referenceDoc: ref.billingDoc, note: d.note || '', items, returnDeliveries: [], billingDocs: [] });
    return { ref: d.ref, ok: true, salesOrder, simulated: sim,
        messages: [msg('S', `Return order ${salesOrder} has been saved with reference to invoice ${ref.billingDoc} (billing block 08 until the credit is approved)`), ...warn] };
}

/** Returns delivery (ZLR1) and goods receipt into blocked returns stock (movement 651) in one step - VL01N + post goods receipt. */
function receiveReturns(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        const o = w.orders.find((x) => x.salesOrder === d.salesOrder);
        if (!o || o.category !== 'RETURN') return { ref: d.ref, ok: false, messages: [msg('E', `Return order ${d.salesOrder} not found`)] };
        const errs = [];
        const take = [];
        for (const l of d.lines || []) {
            const i = o.items.find((x) => x.item === l.item);
            if (!i || i.rejection) { errs.push(msg('E', `Item ${Number(l.item)} is not on return ${o.salesOrder}`)); continue; }
            const open = i.qty - (i.received || 0);
            if (l.qty > open) errs.push(msg('E', `Item ${Number(i.item)} (${matText(i.material)}): only ${open} ${i.uom} still to receive`));
            else take.push([i, l.qty]);
        }
        if (!take.length && !errs.length) errs.push(msg('E', 'Nothing to receive'));
        if (errs.length) return { ref: d.ref, ok: false, messages: errs };
        if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', `Returns delivery and goods receipt can be posted (${take.reduce((a, [, q]) => a + q, 0)} CS)`)] };
        const delivery = String(++w.seq.dl);
        const materialDoc = String(++w.seq.md);
        const sloc = d.storageLocation || 'RT01';
        for (const [i, q] of take) {
            i.received = (i.received || 0) + q; i.delivered = i.received;
            const s = w.stock[`${i.plant}|${i.material}`];
            if (s) s.returnsBlocked = (s.returnsBlocked || 0) + q;
        }
        (o.returnDeliveries ||= []).push({ delivery, date: iso(today()), materialDoc, storageLocation: sloc, qty: take.reduce((a, [, q]) => a + q, 0),
            lines: take.map(([i, q]) => ({ item: i.item, material: i.material, batch: i.batch || '', qty: q })) });
        return { ref: d.ref, ok: true, delivery, materialDoc,
            messages: [msg('S', `Returns delivery ${delivery} saved and goods received into blocked returns stock (movement 651, storage location ${sloc}): material document ${materialDoc}`)] };
    }) };
}

/** Returns credit (ZBRE) for what was received and not yet credited - never for goods that have not come back. */
function billReturn(w, d, o, testRun) {
    if (o.billingBlock) return { ref: d.ref, ok: false, messages: [msg('E', `Billing block ${o.billingBlock} - a second person approves the credit first`)] };
    const due = o.items.filter((i) => !i.rejection).map((i) => [i, (i.received || 0) - (i.credited || 0)]).filter(([, q]) => q > 0);
    if (!due.length) {
        const got = o.items.some((i) => i.received > 0);
        return { ref: d.ref, ok: false, messages: [msg('E', got ? 'Everything received is already credited' : 'No goods received yet - the credit follows the goods receipt')] };
    }
    const net = due.reduce((a, [i, q]) => a + q * i.unitPrice, 0);
    const tax = Math.round(net * 0.18 * 100) / 100;
    if (testRun) return { ref: d.ref, ok: true, simulated: { netValue: net, tax, currency: 'INR' }, messages: [msg('S', `Returns credit can be created for ${due.reduce((a, [, q]) => a + q, 0)} CS received`)] };
    const billingDoc = String(++w.seq.bd);
    const accountingDoc = String(++w.seq.fi);
    for (const [i, q] of due) i.credited = (i.credited || 0) + q;
    o.billingDoc = billingDoc;
    (o.billingDocs ||= []).push(billingDoc);
    w.billing.push({ billingDoc, billingType: 'ZBRE', billingDate: iso(today()), soldTo: o.soldTo, payer: o.soldTo, netValue: -net, tax: -tax, currency: 'INR', deliveries: [], salesOrders: [o.salesOrder],
        accountingDoc, irn: `IRN${billingDoc}${'0'.repeat(50)}`.slice(0, 64), customerPo: o.customerPo, reference: o.referenceDoc,
        lines: due.map(([i, q]) => ({ item: i.item, material: i.material, qty: q, uom: i.uom, batch: i.batch || '', unitPrice: i.unitPrice })) });
    w.openItems.push({ companyCode: 'EM01', fiscalYear: String(new Date().getUTCFullYear()), accountingDoc, item: '001', customer: o.soldTo, billingDoc, reference: o.referenceDoc || billingDoc,
        documentDate: iso(today()), dueDate: iso(today()), amount: -Math.round((net + tax) * 100) / 100, currency: 'INR', customerPo: o.customerPo });
    return { ref: d.ref, ok: true, billingDoc, accountingDoc, messages: [msg('S', `Returns credit ${billingDoc} has been saved (accounting document ${accountingDoc}) against invoice ${o.referenceDoc}`)] };
}

// ---------------------------------------------------------------- stock transport orders (EKKO/EKPO, lanes ZMT_STO_LANE; ECC reuse of ZCL_TMS_STO / ZCL_TMS_PROC)

const PLANT_STATE = { 1001: 'Uttarakhand', 1002: 'Assam', 2101: 'West Bengal', 2102: 'Maharashtra', 2103: 'Haryana', 2104: 'Karnataka', 2105: 'Maharashtra' };
// supplying, receiving, lead days, transfer price %, distance km
const LANES = [['1001', '2101', 4, 100, 1450], ['1001', '2102', 5, 100, 1650], ['1001', '2103', 2, 100, 290], ['1001', '2104', 6, 100, 2350],
    ['1002', '2101', 3, 100, 1050], ['2102', '2105', 1, 100, 150], ['2102', '2104', 3, 100, 980], ['2101', '2103', 3, 100, 1480], ['2104', '2102', 3, 100, 980]];
function lanes() {
    return LANES.map(([s, r, lead, tp, km]) => {
        const same = PLANT_STATE[s] === PLANT_STATE[r];
        return { supplyingPlant: s, receivingPlant: r, leadTimeDays: lead, shippingPoint: s, purchOrg: 'CSTO', purchGroup: 'FGO', companyCode: 'EM01', transferPricePct: tp,
            docType: same ? 'ZUB' : 'ZST', gstTreatment: same ? 'DELIVERY_CHALLAN' : 'TAX_INVOICE', ewbThreshold: 50000, distanceKm: km, active: true,
            supplyingState: PLANT_STATE[s], receivingState: PLANT_STATE[r] };
    });
}
const laneOf = (s, r) => lanes().find((l) => l.supplyingPlant === s && l.receivingPlant === r);
function ensureStock(w, plant, material) {
    const k = `${plant}|${material}`;
    if (!w.stock[k]) w.stock[k] = { unrestricted: plant.startsWith('1') ? 5000 : 0, receipts: [] };
    return w.stock[k];
}

function stoStatus(t) {
    if (t.deleted) return 'DELETED';
    const qty = t.items.reduce((a, i) => a + i.qty, 0);
    const rec = t.items.reduce((a, i) => a + i.received, 0);
    if (t.closed || (qty && rec >= qty)) return 'COMPLETED';
    if (rec > 0) return 'PARTIALLY_RECEIVED';
    if (t.giDoc) return 'IN_TRANSIT';
    if (t.delivery) return 'DELIVERY_CREATED';
    return 'OPEN';
}
function stoView(t) {
    const lane = laneOf(t.supplyingPlant, t.receivingPlant) || {};
    const value = t.items.reduce((a, i) => a + i.qty * i.transferPrice, 0);
    const ewbNeeded = lane.gstTreatment === 'TAX_INVOICE' && value >= (lane.ewbThreshold || 50000);
    const status = stoStatus(t);
    const due = t.giDate ? iso(Date.parse(t.giDate) + (lane.leadTimeDays || 3) * DAY) : t.deliveryDate;
    const taxed = lane.gstTreatment === 'TAX_INVOICE';
    const steps = [
        { key: 'PO', label: 'Stock transport order', state: 'done', detail: `${t.po} (${t.docType})` },
        { key: 'DELIVERY', label: 'Outbound delivery (NL)', state: t.delivery ? 'done' : t.deleted ? 'todo' : 'active', detail: t.delivery || 'Create the delivery at the supplying plant' },
        { key: 'GI', label: 'Goods issue (641)', state: t.giDoc ? 'done' : t.delivery ? 'active' : 'todo', detail: t.giDoc ? `${t.giDoc} on ${t.giDate}` : t.delivery ? 'Post the goods issue' : 'After the delivery' },
        taxed ? { key: 'INVOICE', label: `STO tax invoice + IRN${ewbNeeded ? ' + e-way bill' : ''}`, state: t.billingDoc ? 'done' : t.giDoc ? 'active' : 'todo',
            detail: t.billingDoc ? `${t.billingDoc}${t.ewayBill ? ` · e-way bill ${t.ewayBill}` : ''}` : t.giDoc ? 'Create the tax invoice' : 'After the goods issue' }
            : { key: 'INVOICE', label: 'Delivery challan (same state)', state: t.giDoc ? 'done' : 'todo', detail: 'No tax invoice inside one state' },
        { key: 'GR', label: 'Goods receipt (101)', state: status === 'COMPLETED' ? 'done' : (t.giDoc && (!taxed || t.billingDoc)) ? 'active' : 'todo',
            detail: t.grDocs?.length ? t.grDocs.join(', ') : 'At the receiving plant' },
    ];
    return { po: t.po, docType: t.docType, supplyingPlant: t.supplyingPlant, receivingPlant: t.receivingPlant, createdOn: t.createdOn, createdBy: t.createdBy || '', deliveryDate: t.deliveryDate,
        note: t.note || '', status, gstTreatment: lane.gstTreatment, leadTimeDays: lane.leadTimeDays, distanceKm: lane.distanceKm, netValue: value, currency: 'INR',
        delivery: t.delivery || null, giDoc: t.giDoc || null, giDate: t.giDate || null, billingDoc: t.billingDoc || null, irn: t.irn || null, ewayBill: t.ewayBill || null, ewbValidTo: t.ewbValidTo || null,
        ewbStatus: !ewbNeeded ? 'NOT_REQUIRED' : t.ewayBill ? 'GENERATED' : 'PENDING', grDocs: t.grDocs || [], grDate: t.grDate || null, dueDate: due,
        late: ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(status) && due < iso(today()), transitLoss: t.transitLoss || 0,
        items: t.items.map((i) => ({ ...i, materialText: matText(i.material), openQty: t.closed ? 0 : Math.max(0, i.qty - i.received), inTransit: t.closed ? 0 : Math.max(0, i.issued - i.received) })), steps };
}
const stos = () => (world().stos || []).map(stoView);

function createStos(w, docs, { testRun = false } = {}) {
    return { results: docs.map((d) => {
        if (d.supplyingPlant === d.receivingPlant) return { ref: d.ref, ok: false, messages: [msg('E', 'Supplying and receiving plant must differ')] };
        const lane = laneOf(d.supplyingPlant, d.receivingPlant);
        if (!lane) return { ref: d.ref, ok: false, messages: [msg('E', `No active lane ${d.supplyingPlant} -> ${d.receivingPlant} in ZMT_STO_LANE (ZMT/045)`)] };
        const warn = []; const errs = [];
        for (const it of d.items) {
            if (!matByCode.get(it.material)) errs.push(msg('E', `Material ${it.material} is not maintained in plant ${d.receivingPlant} (ZMT/047)`));
            else if (ensureStock(w, d.supplyingPlant, it.material).unrestricted < it.quantity) warn.push(msg('W', `Only ${ensureStock(w, d.supplyingPlant, it.material).unrestricted} CS of ${it.material} free at ${d.supplyingPlant} (ZMT/046)`));
        }
        if (errs.length) return { ref: d.ref, ok: false, messages: errs };
        if (testRun) return { ref: d.ref, ok: true, docType: lane.docType, messages: [msg('S', `Check passed - ${lane.docType} would be created`), ...warn] };
        if (!w.stos) w.stos = [];
        const po = String(++w.seq.po);
        w.stos.push({ po, docType: lane.docType, supplyingPlant: d.supplyingPlant, receivingPlant: d.receivingPlant, createdOn: iso(today()), createdBy: d.user || '',
            deliveryDate: d.deliveryDate || iso(today() + lane.leadTimeDays * DAY), note: d.note || '',
            items: d.items.map((it, k) => ({ item: String((k + 1) * 10).padStart(5, '0'), material: it.material, qty: it.quantity, uom: 'CS', issued: 0, received: 0,
                transferPrice: Math.round(matByCode.get(it.material)[4] * 0.62 * lane.transferPricePct / 100) })) });
        return { ref: d.ref, ok: true, po, docType: lane.docType, messages: [msg('S', `Stock transport order ${po} (${lane.docType}) has been saved`), ...warn] };
    }) };
}
const stoFind = (w, po) => (w.stos || []).find((t) => t.po === po);
function stoStep(w, docs, { testRun = false } = {}, step) {
    return { results: docs.map((d) => {
        const t = stoFind(w, d.po);
        if (!t || t.deleted) return { ref: d.ref, ok: false, messages: [msg('E', `Stock transport order ${d.po} not found`)] };
        const lane = laneOf(t.supplyingPlant, t.receivingPlant);
        if (step === 'DELIVERY') {
            if (t.delivery) return { ref: d.ref, ok: true, replayed: true, delivery: t.delivery, messages: [msg('W', `Delivery ${t.delivery} already exists`)] };
            const short = t.items.find((i) => ensureStock(w, t.supplyingPlant, i.material).unrestricted < i.qty);
            if (short) return { ref: d.ref, ok: false, messages: [msg('E', `Not enough stock of ${short.material} at ${t.supplyingPlant} for the delivery`)] };
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Delivery can be created')] };
            t.delivery = String(++w.seq.dl);
            return { ref: d.ref, ok: true, delivery: t.delivery, messages: [msg('S', `Delivery ${t.delivery} (NL) has been saved`)] };
        }
        if (step === 'DELETE_DELIVERY') {
            if (!t.delivery) return { ref: d.ref, ok: false, messages: [msg('E', 'There is no delivery')] };
            if (t.giDoc) return { ref: d.ref, ok: false, messages: [msg('E', 'Reverse the goods issue first')] };
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Delivery can be deleted')] };
            const no = t.delivery; t.delivery = null;
            return { ref: d.ref, ok: true, delivery: no, messages: [msg('S', `Delivery ${no} has been deleted`)] };
        }
        if (step === 'GI') {
            if (!t.delivery) return { ref: d.ref, ok: false, messages: [msg('E', 'Create the delivery first')] };
            if (t.giDoc) return { ref: d.ref, ok: true, replayed: true, materialDoc: t.giDoc, messages: [msg('W', 'Goods issue already posted')] };
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Goods issue can be posted')] };
            for (const i of t.items) { ensureStock(w, t.supplyingPlant, i.material).unrestricted -= i.qty; i.issued = i.qty; }
            t.giDoc = String(++w.seq.md); t.giDate = iso(today());
            return { ref: d.ref, ok: true, materialDoc: t.giDoc, messages: [msg('S', `Goods issue posted: ${t.giDoc} (641)`)] };
        }
        if (step === 'REVERSE_GI') {
            if (!t.giDoc) return { ref: d.ref, ok: false, messages: [msg('E', 'Goods issue has not been posted')] };
            if (t.billingDoc) return { ref: d.ref, ok: false, messages: [msg('E', `Cancel STO invoice ${t.billingDoc} first`)] };
            if ((t.grDocs || []).length) return { ref: d.ref, ok: false, messages: [msg('E', 'Goods were received - reverse the goods receipt first')] };
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Goods issue can be reversed')] };
            for (const i of t.items) { ensureStock(w, t.supplyingPlant, i.material).unrestricted += i.issued; i.issued = 0; }
            const rev = String(++w.seq.md); t.giDoc = null; t.giDate = null;
            return { ref: d.ref, ok: true, materialDoc: rev, messages: [msg('S', `Goods issue reversed: ${rev} (642)`)] };
        }
        if (step === 'INVOICE') {
            if (lane.gstTreatment !== 'TAX_INVOICE') return { ref: d.ref, ok: false, messages: [msg('E', 'Same-state lane: delivery challan, no tax invoice (ZMT/058)')] };
            if (!t.giDoc) return { ref: d.ref, ok: false, messages: [msg('E', 'Post the goods issue first (VF066)')] };
            if (t.billingDoc) return { ref: d.ref, ok: true, replayed: true, billingDoc: t.billingDoc, messages: [msg('W', `Invoice ${t.billingDoc} already exists`)] };
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'STO invoice can be created')] };
            t.billingDoc = String(++w.seq.bd); t.irn = `IRN${t.billingDoc}${'0'.repeat(50)}`.slice(0, 64);
            const value = t.items.reduce((a, i) => a + i.qty * i.transferPrice, 0);
            if (value >= lane.ewbThreshold) { t.ewayBill = String(331000000000 + Number(t.billingDoc) % 1000000); t.ewbValidTo = iso(today() + Math.max(1, Math.ceil(lane.distanceKm / 200)) * DAY); }
            return { ref: d.ref, ok: true, billingDoc: t.billingDoc, messages: [msg('S', `STO tax invoice ${t.billingDoc} (ZSTI) saved, IRN generated${t.ewayBill ? `, e-way bill ${t.ewayBill} valid to ${t.ewbValidTo}` : ''}`)] };
        }
        if (step === 'RECEIVE') {
            if (!t.giDoc) return { ref: d.ref, ok: false, messages: [msg('E', 'Nothing in transit - goods issue not posted')] };
            if (lane.gstTreatment === 'TAX_INVOICE' && !t.billingDoc) return { ref: d.ref, ok: false, messages: [msg('E', 'Create the STO tax invoice first - goods may not move without it')] };
            const lines = d.items && d.items.length ? d.items : t.items.map((i) => ({ item: i.item, qty: i.issued - i.received }));
            for (const l of lines) {
                const i = t.items.find((x) => x.item === l.item);
                if (!i) return { ref: d.ref, ok: false, messages: [msg('E', `Item ${l.item} not found`)] };
                if (l.qty > i.issued - i.received) return { ref: d.ref, ok: false, messages: [msg('E', `Item ${l.item}: only ${i.issued - i.received} in transit`)] };
            }
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Goods receipt can be posted')] };
            for (const l of lines) { const i = t.items.find((x) => x.item === l.item); i.received += l.qty; ensureStock(w, t.receivingPlant, i.material).unrestricted += l.qty; }
            const gr = String(++w.seq.md); t.grDocs = [...(t.grDocs || []), gr]; t.grDate = iso(today());
            let loss = 0;
            if (d.closeShort) { loss = t.items.reduce((a, i) => a + (i.issued - i.received), 0); t.transitLoss = loss; t.closed = true; }
            return { ref: d.ref, ok: true, materialDoc: gr, transitLoss: loss, messages: [msg('S', `Goods receipt ${gr} (101) posted at ${t.receivingPlant}`), ...(loss ? [msg('W', `Closed short: ${loss} CS transit loss`)] : [])] };
        }
        if (step === 'CHANGE') {
            if (t.delivery) return { ref: d.ref, ok: false, messages: [msg('E', `Delivery ${t.delivery} exists - delete it before changing the order`)] };
            if (testRun) return { ref: d.ref, ok: true, messages: [msg('S', 'Change can be saved')] };
            if (d.delete) { t.deleted = true; return { ref: d.ref, ok: true, po: t.po, messages: [msg('S', `Stock transport order ${t.po} deleted (deletion flag)`)] }; }
            for (const c of d.items || []) { const i = t.items.find((x) => x.item === c.item); if (i && c.qty > 0) i.qty = c.qty; }
            if (d.deliveryDate) t.deliveryDate = d.deliveryDate;
            return { ref: d.ref, ok: true, po: t.po, messages: [msg('S', `Stock transport order ${t.po} has been changed`)] };
        }
        return { ref: d.ref, ok: false, messages: [msg('E', 'Unknown step')] };
    }) };
}

/** Shortage at a CFA vs surplus at a lane's supplying plant -> proposed STO lines ("Suggested transfers"). */
function stoProposals() {
    const w = world();
    const demand = new Map();
    for (const l of worklist()) { const k = `${l.plant}|${l.material}`; demand.set(k, (demand.get(k) || 0) + Math.max(0, l.requestedQty - l.confirmedQty)); }
    const out = [];
    for (const [k, short] of demand) {
        if (short <= 0) continue;
        const [plant, material] = k.split('|');
        const inTransit = (w.stos || []).filter((t) => !t.deleted && !t.closed && t.receivingPlant === plant).reduce((a, t) => a + t.items.filter((i) => i.material === material).reduce((b, i) => b + (i.qty - i.received), 0), 0);
        const need = short - inTransit;
        if (need <= 0) continue;
        const donors = lanes().filter((l) => l.receivingPlant === plant).map((l) => ({ lane: l, surplus: Math.max(0, ensureStock(w, l.supplyingPlant, material).unrestricted - (demand.get(`${l.supplyingPlant}|${material}`) || 0)) }))
            .filter((x) => x.surplus > 0).sort((a, b) => a.lane.leadTimeDays - b.lane.leadTimeDays || b.surplus - a.surplus);
        if (!donors[0]) continue;
        const best = donors[0];
        const qty = Math.min(need, best.surplus);
        out.push({ receivingPlant: plant, supplyingPlant: best.lane.supplyingPlant, material, materialText: matText(material), shortQty: short, inTransit, proposedQty: qty,
            leadTimeDays: best.lane.leadTimeDays, docType: best.lane.docType, value: Math.round(qty * (matByCode.get(material)?.[4] || 0) * 0.62), supplierFree: best.surplus });
    }
    return out.sort((a, b) => b.value - a.value);
}

function seedStos(w) {
    w.seq.po = 4500012000;
    w.stos = [];
    const mk = (s, r, items, upto, days) => {
        const res = createStos(w, [{ ref: 'seed', supplyingPlant: s, receivingPlant: r, items: items.map(([material, quantity]) => ({ material, quantity })) }]).results[0];
        const t = stoFind(w, res.po);
        for (const st of ['DELIVERY', 'GI', 'INVOICE', 'RECEIVE'].slice(0, upto)) stoStep(w, [{ ref: 'seed', po: t.po }], {}, st);
        t.createdOn = iso(today() - days * DAY);
        if (t.giDate) t.giDate = iso(today() - Math.max(0, days - 1) * DAY);
        return t;
    };
    mk('1001', '2102', [['F10001', 600], ['F10002', 300]], 2, 7);
    mk('1001', '2101', [['F20001', 400]], 3, 2);
    mk('1001', '2103', [['F30001', 500], ['F30002', 500]], 4, 9);
    mk('2102', '2105', [['F40001', 120]], 2, 1);
    mk('1002', '2101', [['F10003', 250]], 1, 1);
    mk('1001', '2104', [['F20003', 180]], 0, 0);
    const lossy = mk('2101', '2103', [['F50001', 100]], 3, 6);
    stoStep(w, [{ ref: 'seed', po: lossy.po, items: [{ item: '00010', qty: 96 }], closeShort: true }], {}, 'RECEIVE');
}

// ---------------------------------------------------------------- displays (SalesDocumentSet / OutboundDeliverySet / BillingDocumentSet with $expand)

function salesDocument(no) {
    const w = world();
    const o = w.orders.find((x) => x.salesOrder === no);
    if (!o) return null;
    const head = orders().find((x) => x.salesOrder === no);
    const ship = shipToByCode.get(o.shipTo);
    const items = o.items.map((i) => ({ item: i.item, material: i.material, materialText: matText(i.material), plant: i.plant, qty: i.qty, confirmedQty: i.confirmed, deliveredQty: i.delivered,
        openQty: i.rejection ? 0 : Math.max(0, i.qty - i.delivered), uom: i.uom, unitPrice: i.unitPrice, netValue: i.qty * i.unitPrice, requestedDate: i.requestedDate, confirmedDate: i.confirmedDate,
        deliveryPriority: i.deliveryPriority, rejection: i.rejection || '', ean: matByCode.get(i.material)?.[6] || '',
        ...(o.category === 'RETURN' ? { refItem: i.refItem, batch: i.batch || '', receivedQty: i.received || 0, creditedQty: i.credited || 0 } : {}),
        ...(i.poItem ? { poItem: i.poItem, poMrp: i.poMrp ?? null, zdo5: i.zdo5 || 0 } : {}) }));
    const flow = (o.category || 'ORDER') === 'ORDER' ? docFlow(no) : null;
    return { ...head, division: o.division, customerPoDate: o.customerPoDate || null, poValidTo: o.poValidTo || null, promotion: !!o.promotion, appointmentAt: o.appointmentAt || null,
        shipToName: ship?.name || custName(o.shipTo), shipToCity: ship?.city || '', payer: o.soldTo, payerName: custName(o.soldTo), customerGroup: custByCode.get(o.soldTo)?.[3] || '',
        billingBlock: o.billingBlock || '', orderReason: o.orderReason || '', referenceDoc: o.referenceDoc || '', billingDoc: o.billingDoc || null, note: o.note || '',
        tax: Math.round(head.netValue * 0.18 * 100) / 100, etag: orderEtag(o), items,
        deliveries: flow ? flow.deliveries.map((d) => ({ delivery: d.delivery, createdOn: d.createdOn, goodsIssued: d.goodsIssued, billed: d.billed })) : [],
        invoices: flow ? flow.billing.map((b) => ({ billingDoc: b.billingDoc, billingDate: b.billingDate, netValue: b.netValue, cancelled: !!b.cancelled }))
            : (o.billingDocs || (o.billingDoc ? [o.billingDoc] : [])).map((no) => { const b = w.billing.find((x) => x.billingDoc === no); return { billingDoc: no, billingDate: b?.billingDate || null, netValue: b?.netValue ?? null, cancelled: !!b?.cancelled }; }),
        ...(o.category === 'RETURN' ? { returnDeliveries: o.returnDeliveries || [] } : {}) };
}
function deliveryDocument(no) {
    const d = deliveries().find((x) => x.delivery === no);
    if (!d) return null;
    const ship = shipToByCode.get(d.shipTo);
    return { ...d, shipToCity: ship?.city || '', totalQty: d.items.reduce((a, i) => a + i.qty, 0), salesOrders: [...new Set(d.items.map((i) => i.salesOrder))],
        status: d.billed ? 'BILLED' : d.goodsIssued ? 'GOODS_ISSUED' : 'PICKED', weightKg: Math.round(d.items.reduce((a, i) => a + i.qty, 0) * 9.5) };
}
function billingDocument(no) {
    const w = world();
    const b = w.billing.find((x) => x.billingDoc === no);
    if (!b) return null;
    const items = [];
    for (const dn of b.deliveries) {
        const d = w.deliveries.find((x) => x.delivery === dn);
        for (const it of d?.items || []) {
            const oi = w.orders.find((o) => o.salesOrder === it.salesOrder)?.items.find((x) => x.item === it.orderItem);
            const net = it.qty * (oi?.unitPrice || 0);
            items.push({ item: String((items.length + 1) * 10).padStart(6, '0'), delivery: dn, salesOrder: it.salesOrder, material: it.material, materialText: matText(it.material), qty: it.qty, uom: it.uom, batch: it.batch || '', unitPrice: oi?.unitPrice || 0, netValue: net, tax: Math.round(net * 0.18 * 100) / 100, hsn: '33059011' });
        }
    }
    if (!b.deliveries.length && b.lines) {
        for (const i of b.lines) {
            const net = -i.qty * i.unitPrice;
            items.push({ item: i.item, delivery: '', salesOrder: b.salesOrders[0], material: i.material, materialText: matText(i.material), qty: i.qty, uom: i.uom, batch: i.batch, unitPrice: i.unitPrice, netValue: net, tax: Math.round(net * 0.18 * 100) / 100, hsn: '33059011' });
        }
    } else if (!b.deliveries.length) {
        for (const so of b.salesOrders) for (const i of w.orders.find((o) => o.salesOrder === so)?.items || []) {
            if (i.rejection) continue;
            const net = Math.sign(b.netValue || 1) * i.qty * i.unitPrice;
            items.push({ item: i.item, delivery: '', salesOrder: so, material: i.material, materialText: matText(i.material), qty: i.qty, uom: i.uom, batch: '', unitPrice: i.unitPrice, netValue: net, tax: Math.round(net * 0.18 * 100) / 100, hsn: '33059011' });
        }
    }
    const oi = w.openItems.find((x) => x.billingDoc === no);
    const dist = 400 + (Number(no) % 9) * 150;
    const shipped = b.deliveries.length > 0;
    const returns = w.orders.filter((o) => o.category === 'RETURN' && o.referenceDoc === no).map((o) => ({ salesOrder: o.salesOrder, createdOn: o.createdOn,
        qty: o.items.filter((i) => !i.rejection).reduce((a, i) => a + i.qty, 0), status: orders().find((x) => x.salesOrder === o.salesOrder)?.status || '' }));
    const { lines, ...head } = b; // eslint-disable-line no-unused-vars
    return { ...head, soldToName: custName(b.soldTo), payerName: custName(b.payer), items, returns, cleared: !!oi?.cleared, openAmount: oi && !oi.cleared ? oi.amount : 0, dueDate: oi?.dueDate || null,
        irnStatus: b.billingType === 'S1' ? 'NOT_REQUIRED' : b.irn ? 'GENERATED' : 'PENDING', ackDate: b.irn ? b.billingDate : null,
        ewayBill: shipped && !b.cancelled ? String(331000000000 + Number(no) % 1000000) : null, ewbValidTo: shipped ? iso(Date.parse(b.billingDate) + Math.ceil(dist / 200) * DAY) : null, distanceKm: shipped ? dist : null };
}

const ACTIONS = { CREATE_SO: createSalesOrders, CREATE_DELIVERY: createDeliveries, POST_GI: postGoodsIssue, CREATE_BILLING: createBilling, APPLY_ALLOCATION: applyAllocation,
    CREATE_MEMO: createMemos, CHANGE_SO: changeSalesOrders, REVERSE_GI: reverseGoodsIssue, DELETE_DELIVERY: deleteDeliveries, CANCEL_BILLING: cancelBilling, BILL_MEMO: billMemos, RECEIVE_RETURN: receiveReturns,
    CREATE_STO: createStos, STO_DELIVERY: (w, d, o) => stoStep(w, d, o, 'DELIVERY'), STO_DELETE_DELIVERY: (w, d, o) => stoStep(w, d, o, 'DELETE_DELIVERY'), STO_GI: (w, d, o) => stoStep(w, d, o, 'GI'),
    STO_REVERSE_GI: (w, d, o) => stoStep(w, d, o, 'REVERSE_GI'), STO_INVOICE: (w, d, o) => stoStep(w, d, o, 'INVOICE'), STO_RECEIVE: (w, d, o) => stoStep(w, d, o, 'RECEIVE'),
    CHANGE_STO: (w, d, o) => stoStep(w, d, o, 'CHANGE') };

function write(action, docs, opts) {
    const fn = ACTIONS[action];
    if (!fn) throw Object.assign(new Error(`Unknown action ${action}`), { status: 400 });
    return fn(world(), docs, opts);
}

/** Credit limit per customer (KNKK-KLIMK in SAP, credit control area EM01); demo values sized so the credit-blocked
 *  customers are over their limit and the others are inside it. */
const CREDIT_LIMITS = { 300010: 12000000, 300020: 10000000, 300030: 7000000, 300040: 15000000, 300050: 3500000, 300060: 15000000, 300070: 16000000, 300080: 10000000 };
function creditLimit(customer) {
    const limit = CREDIT_LIMITS[customer];
    return limit ? { limit, currency: 'INR', area: 'EM01', riskCategory: limit < 5000000 ? 'Z02' : 'Z01', blocked: false } : null;
}

// ---------------------------------------------------------------- finished goods stock + material ledger (demo)
const PLANT_NAME = Object.fromEntries(MASTERS.plant);
const BRAND = { HAIROIL: ['01', 'NAVRATNA'], CREAM: ['02', 'BOROPLUS'], FACE: ['03', 'FAIR AND HANDSOME'], BALM: ['04', 'ZANDU'], TALC: ['01', 'NAVRATNA'] };
const SCHEME = ['F90001', 'Navratna Cool Oil 200ml + free comb (scheme)', 'HAIROIL', '10', 3960, 48];
/** Demo SAP rows in the shape of ZI_MT_FgStock / FgOrderQty / BatchMrp. */
function fgStock(plant, w = world()) {
    const stock = [];
    for (const m of [...MATERIALS, SCHEME]) {
        const scheme = m === SCHEME;
        const batches = scheme ? [{ batch: `S${plant}01`, qty: 240, mfgDate: iso(today() - 40 * DAY), expiryDate: iso(today() + 690 * DAY), storageLocation: 'FG01', batchStatus: 'UNRESTRICTED', idx: 0 }] : batchStock(plant, m[0], w);
        for (const b of batches) {
            const [brand, brandName] = BRAND[m[2]] || ['09', 'OTHER'];
            stock.push({ Plant: plant, PlantName: PLANT_NAME[plant] || plant, StorageLocation: b.storageLocation, StorageLocationName: b.storageLocation === 'FG01' ? 'Finished goods' : 'Finished goods 2',
                Material: m[0], MaterialText: m[1], MaterialType: scheme ? 'FRT2' : 'FERT', MaterialGroup: m[2], MaterialGroupText: m[2][0] + m[2].slice(1).toLowerCase(), Division: m[3],
                ZBrandCode: `20${m[0].slice(1)}`, ZBrand: brand, SalesBrand: brandName, SubBrand: '', SkuGroupCode: `${m[0].slice(1)}01`, SkuGroup: m[1].toUpperCase(), SkuGroupCodeCrs: `${m[0].slice(1)}0101`, SkuGroupCrs: m[1].toUpperCase(), SchemeFlag: '', Business: '01',
                Brand: brand, BrandName: brandName, ProductLine: `${brand}00${m[2].length}`, ProductLineName: `${brandName} ${m[2]}`, Uom: 'EA', CaseNumerator: m[5], CaseDenominator: 1,
                Unrestricted: b.batchStatus === 'QUALITY' ? 0 : b.qty * m[5], QualityInspection: b.batchStatus === 'QUALITY' ? b.qty * m[5] : 0, Blocked: b.idx === 4 ? 24 : 0, Restricted: 0, InTransfer: 0, ReturnsBlocked: b.idx === 3 ? 12 : 0,
                OpenDeliveryQty: b.idx === 0 ? Math.min(b.qty * m[5], m[5] * 10) : 0, DeliveryCount: b.idx === 0 ? 2 : 0, Batch: b.batch, BatchRestricted: '', ManufactureDate: b.mfgDate, ExpiryDate: b.expiryDate,
                BatchCreatedOn: b.mfgDate, TotalShelfLife: SHELF_DAYS[m[2]] || 730, MinShelfLife: 180, PriceControl: 'V', MovingPrice: Math.round((m[4] / m[5]) * 0.55 * 100) / 100, StandardPrice: 0, PriceUnit: 1 });
        }
    }
    const orders = MATERIALS.map((m, i) => ({ Plant: plant, Material: m[0], OpenOrderQty: (i % 4) * m[5] * 20, ConfirmedOrderQty: (i % 4) * m[5] * 15, OrderCount: i % 4 }));
    const mrps = stock.map((r) => ({ Material: r.Material, Batch: r.Batch, ConditionType: 'ZMRP', ValidFrom: r.ManufactureDate, ValidTo: null, Mrp: Math.round(r.MovingPrice * 3.2) }));
    return { stock, orders, mrps };
}
function fgHolders(plant, material) {
    const m = matByCode.get(material) || SCHEME;
    const cust = CUSTOMERS.slice(0, 4);
    return [
        ...cust.map((c, i) => ({ Document: String(1000600 + i), Item: '000010', ScheduleLine: '0001', DocCategory: 'C', Plant: plant, Material: material, StorageLocation: '', Batch: '', Customer: c[0],
            AvailabilityDate: iso(today() + i * DAY), OpenQty: m[5] * (5 + i), ConfirmedQty: m[5] * (4 + i), Uom: 'EA' })),
        { Document: '80004101', Item: '000010', ScheduleLine: '0000', DocCategory: 'J', Plant: plant, Material: material, StorageLocation: 'FG01', Batch: '', Customer: cust[0][0], AvailabilityDate: iso(today()), OpenQty: m[5] * 6, ConfirmedQty: m[5] * 6, Uom: 'EA' },
    ];
}
/** Demo material documents: STO receipts, sales issues, returns, transfers, stock type changes, PI differences, Emami 9xx. */
function stockMoves(plant, material, from, { storageLocation, batch } = {}) {
    const m = matByCode.get(material) || SCHEME;
    const r = rng(Number(String(plant + material).replace(/\D/g, '').slice(-7)) || 7);
    const out = [];
    let doc = 4900500000;
    const add = (days, bwart, text, shkzg, qty, extra = {}) => {
        const d = iso(today() - days * DAY);
        out.push({ MaterialDoc: String(doc++), DocYear: d.slice(0, 4), DocItem: '0001', PostingDate: d, EntryDate: d, EnteredBy: 'DEMO', Reference: '', Plant: plant, StorageLocation: extra.sloc || 'FG01',
            Material: material, Batch: extra.batch || `B${d.slice(2, 4)}${d.slice(5, 7)}${material.slice(-3)}1`, MovementType: bwart, MovementText: text, DebitCredit: shkzg, StockType: '', Quantity: qty, Uom: 'EA',
            Amount: Math.round(qty * (m[4] / m[5]) * 0.55), Currency: 'INR', CounterMaterial: extra.ummat || material, CounterPlant: extra.umwrk || plant, CounterStorageLocation: extra.umlgo || '', CounterBatch: '',
            Customer: extra.kunnr || '', Vendor: '', PurchaseOrder: extra.ebeln || '', SalesOrder: '', Delivery: extra.vbeln || '', ReversedDoc: '', PhysInvDoc: extra.iblnr || '', CostCenter: '', ProductionOrder: '', ItemText: '' });
    };
    for (let d = 399; d >= 0; d -= 7) {
        const q = Math.round((r() * 40 + 30)) * m[5];
        add(d, '101', 'GR goods receipt', 'S', q, { umwrk: '1001', ebeln: String(4500100000 + d) });
        add(Math.max(0, d - 2), '601', 'GD goods issue:delvy', 'H', Math.round(q * (0.7 + r() * 0.25)), { kunnr: CUSTOMERS[d % CUSTOMERS.length][0], vbeln: String(80003000 + d) });
        if (d % 28 === 0) add(Math.max(0, d - 3), '653', 'GD returns unrestr.', 'S', m[5] * 2, { kunnr: CUSTOMERS[0][0] });
        if (d % 35 === 0) { add(Math.max(0, d - 1), '311', 'TF trfr within plant', 'H', m[5] * 5, { umlgo: 'FG02' }); add(Math.max(0, d - 1), '311', 'TF trfr within plant', 'S', m[5] * 5, { sloc: 'FG02', umlgo: 'FG01' }); out[out.length - 1].MaterialDoc = out[out.length - 2].MaterialDoc; doc--; }
        if (d % 49 === 0) add(Math.max(0, d - 4), '309', 'TF tfr ps.mat.to mat', 'S', m[5] * 3, { ummat: 'F10011' });
        if (d % 63 === 0) add(Math.max(0, d - 5), '702', 'GI phys.inv.: whse', 'H', m[5], { iblnr: String(100009000 + d) });
        if (d % 70 === 0) add(Math.max(0, d - 6), '931', '', 'H', m[5] * 2);
        if (d % 91 === 0) add(Math.max(0, d - 2), '551', 'GI scrapping', 'H', m[5]);
    }
    return out.filter((x) => x.PostingDate >= from && (!storageLocation || x.StorageLocation === storageLocation) && (!batch || x.Batch === batch));
}
function stockToday(plant, material, { storageLocation, batch } = {}) {
    const rows = fgStock(plant).stock.filter((x) => x.Material === material && (!storageLocation || x.StorageLocation === storageLocation) && (!batch || x.Batch === batch));
    const qty = rows.reduce((a, x) => a + x.Unrestricted + x.QualityInspection + x.Blocked + x.Restricted + x.InTransfer + x.ReturnsBlocked, 0);
    // the demo movements are generated, not posted: start today's stock high enough that the demo ledger never runs below zero
    return { qty: qty + 20000, materialText: rows[0]?.MaterialText || '', uom: 'EA', plantName: PLANT_NAME[plant] || plant };
}

function fgMat(material) {
    return { materialType: material.startsWith('F9') ? 'FRT2' : 'FERT', zBrandCode: `20${material.slice(1)}`, zBrand: '0' + material.slice(1, 3), salesBrand: 'NAVRATNA', subBrand: '',
        skuGroupCode: `${material.slice(1)}01`, skuGroup: 'DEMO SKU GROUP', skuGroupCodeCrs: `${material.slice(1)}0101`, skuGroupCrs: 'DEMO SKU GROUP (CRS)', schemeFlag: '', business: '01' };
}

module.exports = { fgMat, fgStock, fgHolders, stockMoves, stockToday, creditLimit, ledger, ledgerLines, returnable, gstCreditNoteBy, VARIANTS, matByCode, shipToByCode, lanes, stos, stoProposals, salesDocument, deliveryDocument, billingDocument, batchStock, lastShipped, CUSTOMER_ARTICLES, plantForCity, world, reset, vhRows, worklist, availability, orders, deliveries, billing, openItems, docFlow, write, MASTERS, CUSTOMERS, MATERIALS };
