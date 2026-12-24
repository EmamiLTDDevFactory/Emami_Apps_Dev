'use strict';
/**
 * Finished goods stock and material ledger (pure shaping, no I/O; sap.js reads, index.js serves).
 *
 * Stock: one row per plant / storage location / batch of a finished good (FERT) or scheme material (FRT2), with
 * every stock type of MCHB, shelf life worked out against today, value at the material's price (MBEW) and what is
 * already held for customers: open deliveries per batch (VBBE J) and confirmed open order quantity per plant +
 * material (VBBE C - in our ECC the batch is fixed on the delivery, not on the order).
 *
 * Ledger (T form, like a stock account): Dr side "To" opening stock b/d and every receipt, Cr side "By" every issue and
 * closing stock c/d. Receipt or issue comes from the line's own debit/credit flag (MSEG-SHKZG), so standard and
 * Emami's own movement types (9xx) all count without a list. Opening = stock today - net movements from the start date.
 */

const r3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const DAY = 86400000;
const num = (v) => Number(v) || 0;
const dayMs = (d) => (d ? Date.parse(`${d}T00:00:00Z`) : NaN);

/** Expiry band of a batch, for filters and colours. */
function band(daysToExpiry) {
    if (daysToExpiry === null) return 'NONE';
    if (daysToExpiry < 0) return 'EXPIRED';
    if (daysToExpiry <= 30) return 'D30';
    if (daysToExpiry <= 60) return 'D60';
    if (daysToExpiry <= 90) return 'D90';
    if (daysToExpiry <= 180) return 'D180';
    return 'OK';
}

/** MRP valid today per material|batch from A974 rows (ZNMR new MRP wins over ZMRP). */
function mrpByBatch(rows, today) {
    const out = new Map();
    for (const r of rows || []) {
        if ((r.ValidFrom && r.ValidFrom > today) || (r.ValidTo && r.ValidTo < today)) continue;
        const k = `${r.Material}|${r.Batch}`;
        const cur = out.get(k);
        if (!cur || (r.ConditionType === 'ZNMR' && cur.type !== 'ZNMR')) out.set(k, { mrp: num(r.Mrp), type: r.ConditionType });
    }
    return out;
}

/**
 * SAP rows (ZI_MT_FgStock, ZI_MT_FgOrderQty, ZI_MT_BatchMrp) -> { rows, materials, totals }.
 * today: yyyy-mm-dd.
 */
function shapeStock({ stock = [], orders = [], mrps = [] }, today) {
    const t0 = dayMs(today);
    const mrp = mrpByBatch(mrps, today);
    const rows = stock.map((s) => {
        const unrestricted = num(s.Unrestricted), quality = num(s.QualityInspection), blocked = num(s.Blocked);
        const restricted = num(s.Restricted), inTransfer = num(s.InTransfer), returnsBlocked = num(s.ReturnsBlocked);
        const total = r3(unrestricted + quality + blocked + restricted + inTransfer + returnsBlocked);
        const mfg = s.ManufactureDate || null, exp = s.ExpiryDate || null;
        const daysToExpiry = exp ? Math.round((dayMs(exp) - t0) / DAY) : null;
        const life = exp && mfg ? (dayMs(exp) - dayMs(mfg)) / DAY : null;
        const shelfLifePct = daysToExpiry !== null && life > 0 ? Math.max(0, Math.min(100, Math.round((daysToExpiry / life) * 100))) : null;
        const priceUnit = num(s.PriceUnit) || 1;
        const unitPrice = r2((s.PriceControl === 'S' ? num(s.StandardPrice) : num(s.MovingPrice)) / priceUnit);
        const perCase = num(s.CaseNumerator) && num(s.CaseDenominator) ? num(s.CaseNumerator) / num(s.CaseDenominator) : 0; // base units in one case (KAR)
        const m = mrp.get(`${s.Material}|${s.Batch}`);
        return {
            plant: s.Plant, plantName: s.PlantName || '', storageLocation: s.StorageLocation, storageLocationName: s.StorageLocationName || '',
            material: s.Material, materialText: s.MaterialText || '', materialType: s.MaterialType || '', scheme: s.MaterialType === 'FRT2',
            materialGroup: s.MaterialGroup || '', materialGroupText: s.MaterialGroupText || '', division: s.Division || '',
            brand: s.Brand || '', brandName: s.BrandName || '', productLine: s.ProductLine || '', productLineName: s.ProductLineName || '',
            zBrandCode: s.ZBrandCode || '', zBrand: s.ZBrand || '', salesBrand: s.SalesBrand || '', subBrand: s.SubBrand || '', skuGroupCode: s.SkuGroupCode || '', skuGroup: s.SkuGroup || '',
            skuGroupCodeCrs: s.SkuGroupCodeCrs || '', skuGroupCrs: s.SkuGroupCrs || '', schemeFlag: s.SchemeFlag || '', business: s.Business || '',
            batch: s.Batch, batchRestricted: !!s.BatchRestricted, uom: s.Uom || '',
            unrestricted, quality, blocked, restricted, inTransfer, returnsBlocked, total,
            openDelivery: r3(s.OpenDeliveryQty), deliveryCount: num(s.DeliveryCount),
            availableInBatch: r3(unrestricted - num(s.OpenDeliveryQty)),
            mfgDate: mfg, expiryDate: exp, batchCreatedOn: s.BatchCreatedOn || null, ageDays: mfg ? Math.round((t0 - dayMs(mfg)) / DAY) : null,
            daysToExpiry, shelfLifePct, expiryBand: band(daysToExpiry),
            totalShelfLife: num(s.TotalShelfLife) || null, minShelfLife: num(s.MinShelfLife) || null,
            belowMinShelfLife: daysToExpiry !== null && num(s.MinShelfLife) > 0 && daysToExpiry < num(s.MinShelfLife),
            cases: perCase ? r2(total / perCase) : null, perCase: perCase || null,
            mrp: m ? m.mrp : null, mrpType: m ? m.type : null,
            unitPrice, value: r2(total * unitPrice),
        };
    });
    const ord = new Map(orders.map((o) => [`${o.Plant}|${o.Material}`, o]));
    const by = new Map();
    for (const r of rows) {
        const k = `${r.plant}|${r.material}`;
        let m = by.get(k);
        if (!m) {
            const o = ord.get(k) || {};
            m = { plant: r.plant, plantName: r.plantName, material: r.material, materialText: r.materialText, materialType: r.materialType, scheme: r.scheme,
                brand: r.brand, brandName: r.brandName, productLine: r.productLine, productLineName: r.productLineName,
                zBrandCode: r.zBrandCode, zBrand: r.zBrand, salesBrand: r.salesBrand, subBrand: r.subBrand, skuGroupCode: r.skuGroupCode, skuGroup: r.skuGroup,
                skuGroupCodeCrs: r.skuGroupCodeCrs, skuGroupCrs: r.skuGroupCrs, schemeFlag: r.schemeFlag, business: r.business,
                materialGroup: r.materialGroup, materialGroupText: r.materialGroupText, uom: r.uom, perCase: r.perCase,
                unrestricted: 0, quality: 0, blocked: 0, restricted: 0, inTransfer: 0, returnsBlocked: 0, total: 0, value: 0,
                openDelivery: 0, openOrder: r3(o.OpenOrderQty), confirmedOrder: r3(o.ConfirmedOrderQty), orderCount: num(o.OrderCount),
                batches: 0, storageLocations: new Set(), nearestExpiry: null, expired: 0, nearExpiry: 0, bands: new Set(), notFree: false };
            by.set(k, m);
        }
        for (const f of ['unrestricted', 'quality', 'blocked', 'restricted', 'inTransfer', 'returnsBlocked', 'total', 'value', 'openDelivery']) m[f] += r[f];
        m.batches += 1;
        m.bands.add(r.expiryBand);
        if (r.quality + r.blocked + r.restricted + r.returnsBlocked > 0) m.notFree = true;
        m.storageLocations.add(r.storageLocation);
        if (r.expiryDate && (!m.nearestExpiry || r.expiryDate < m.nearestExpiry)) m.nearestExpiry = r.expiryDate;
        if (r.expiryBand === 'EXPIRED') m.expired += r.total;
        else if (['D30', 'D60', 'D90'].includes(r.expiryBand)) m.nearExpiry += r.total;
    }
    const materials = [...by.values()].map((m) => ({
        ...m, storageLocations: [...m.storageLocations].sort(), bands: [...m.bands],
        unrestricted: r3(m.unrestricted), quality: r3(m.quality), blocked: r3(m.blocked), restricted: r3(m.restricted), inTransfer: r3(m.inTransfer),
        returnsBlocked: r3(m.returnsBlocked), total: r3(m.total), value: r2(m.value), openDelivery: r3(m.openDelivery), expired: r3(m.expired), nearExpiry: r3(m.nearExpiry),
        // free to sell = unrestricted - already on deliveries - confirmed to open orders (negative = more promised than in stock)
        freeToSell: r3(m.unrestricted - m.openDelivery - m.confirmedOrder),
        cases: m.perCase ? r2(m.total / m.perCase) : null,
    })).sort((a, b) => a.material.localeCompare(b.material));
    const sum = (f) => r3(materials.reduce((a, m) => a + m[f], 0));
    return {
        asOf: today, rows, materials,
        totals: { materials: materials.length, batches: rows.length, unrestricted: sum('unrestricted'), quality: sum('quality'), blocked: sum('blocked'), total: sum('total'),
            value: r2(materials.reduce((a, m) => a + m.value, 0)), expired: sum('expired'), nearExpiry: sum('nearExpiry'), openDelivery: sum('openDelivery'), confirmedOrder: sum('confirmedOrder') },
    };
}

// ---------------------------------------------------------------- material ledger

/** Movement type -> plain group. Standard ranges; anything else (Emami 9xx, new types) keeps SAP's own text. */
const GROUPS = [
    [/^10[1-9]$|^12[2-4]$/, 'Goods receipt'], [/^26[12]$|^2[0-9][0-9]$/, 'Issue for consumption / production'],
    [/^30[1-6]$/, 'Plant to plant transfer'], [/^3(09|10)$/, 'Material to material transfer'], [/^31[1-6]$/, 'Storage location transfer'],
    [/^3(2[1-9]|3[0-9]|4[0-9]|50)$/, 'Stock type change (quality / blocked / restricted)'], [/^35[1-2]$/, 'Stock transfer order issue'],
    [/^50[1-9]$|^5[1-2][0-9]$/, 'Receipt without purchase order'], [/^54[1-4]$/, 'Subcontracting'], [/^55[1-6]$/, 'Scrapping'], [/^56[1-6]$/, 'Initial stock entry'],
    [/^60[1-2]$/, 'Sales delivery (goods issue)'], [/^6[34][1-8]$/, 'Stock transfer delivery'], [/^65[1-8]$/, 'Customer return'],
    [/^7(0[1-9]|1[0-8])$/, 'Physical inventory difference'],
];
const groupOf = (bwart) => (GROUPS.find(([re]) => re.test(String(bwart || ''))) || [null, null])[1];
// Movements that only move stock inside the plant: a document where they net to zero is "internal" (hidden by default)
const INTERNAL = new Set(['Storage location transfer', 'Stock type change (quality / blocked / restricted)']);

/**
 * { current, moves[] } -> T-form ledger for [from, to].
 * current: today's stock in the same scope (plant + material [+ storage location] [+ batch]).
 * moves: ZI_MT_StockMove rows posted on/after `from` (to today), already limited to the same scope.
 */
function shapeLedger({ plant, plantName = '', material, materialText = '', uom = '', storageLocation = '', batch = '', current = 0, moves = [], showInternal = false }, { from, to }) {
    const lines = moves.map((m) => {
        const qty = num(m.Quantity), sign = m.DebitCredit === 'S' ? 1 : -1;
        const g = groupOf(m.MovementType);
        return {
            document: m.MaterialDoc, year: m.DocYear, item: m.DocItem, postingDate: m.PostingDate, entryDate: m.EntryDate || null, enteredBy: m.EnteredBy || '',
            movementType: m.MovementType, movementText: m.MovementText || '', group: g || (/^[9XYZ]/.test(String(m.MovementType)) ? 'Emami movement type' : 'Other movement'), custom: !g,
            storageLocation: m.StorageLocation, batch: m.Batch || '', stockType: m.StockType || '', qty: r3(sign * qty), receipt: sign > 0 ? r3(qty) : 0, issue: sign < 0 ? r3(qty) : 0,
            value: r2(sign * num(m.Amount)), currency: m.Currency || 'INR', reference: m.Reference || '', text: m.ItemText || '',
            counterMaterial: m.CounterMaterial && m.CounterMaterial !== m.Material ? m.CounterMaterial : '', counterPlant: m.CounterPlant && m.CounterPlant !== m.Plant ? m.CounterPlant : '',
            counterStorageLocation: m.CounterStorageLocation && m.CounterStorageLocation !== m.StorageLocation ? m.CounterStorageLocation : '',
            counterBatch: m.CounterBatch && m.CounterBatch !== m.Batch ? m.CounterBatch : '',
            customer: m.Customer || '', vendor: m.Vendor || '', purchaseOrder: m.PurchaseOrder || '', salesOrder: m.SalesOrder || '', delivery: m.Delivery || '',
            reversedDoc: m.ReversedDoc || '', physInvDoc: m.PhysInvDoc || '', costCenter: m.CostCenter || '', productionOrder: m.ProductionOrder || '',
        };
    });
    const net = (ls) => r3(ls.reduce((a, l) => a + l.qty, 0));
    const after = lines.filter((l) => l.postingDate > to);
    const inPeriod = lines.filter((l) => l.postingDate >= from && l.postingDate <= to);
    const closing = r3(num(current) - net(after));
    const opening = r3(closing - net(inPeriod));
    // internal = a document whose lines are all inside-the-plant moves and add up to zero in this scope
    const byDoc = new Map();
    for (const l of inPeriod) { const k = `${l.document}|${l.year}`; byDoc.set(k, [...(byDoc.get(k) || []), l]); }
    const internalDocs = new Set([...byDoc].filter(([, ls]) => ls.every((l) => INTERNAL.has(l.group)) && Math.abs(net(ls)) < 0.0005).map(([k]) => k));
    for (const l of inPeriod) l.internal = internalDocs.has(`${l.document}|${l.year}`);
    const shown = inPeriod.filter((l) => showInternal || !l.internal)
        .sort((a, b) => a.postingDate.localeCompare(b.postingDate) || b.qty - a.qty || a.document.localeCompare(b.document) || a.item.localeCompare(b.item));
    let bal = opening;
    for (const l of shown) { bal = r3(bal + l.qty); l.balance = bal; }
    const receipts = r3(shown.reduce((a, l) => a + l.receipt, 0));
    const issues = r3(shown.reduce((a, l) => a + l.issue, 0));
    // summary by movement type: the classic stock account, one row per movement type and side
    const sumBy = (side) => {
        const m = new Map();
        for (const l of shown.filter((x) => (side === 'dr' ? x.receipt : x.issue))) {
            const k = l.movementType;
            const e = m.get(k) || { movementType: k, movementText: l.movementText, group: l.group, custom: l.custom, qty: 0, value: 0, lines: 0 };
            e.qty = r3(e.qty + (side === 'dr' ? l.receipt : l.issue)); e.value = r2(e.value + Math.abs(l.value)); e.lines += 1;
            m.set(k, e);
        }
        return [...m.values()].sort((a, b) => a.movementType.localeCompare(b.movementType));
    };
    const drTotal = r3((opening > 0 ? opening : 0) + receipts + (closing < 0 ? -closing : 0));
    const crTotal = r3((opening < 0 ? -opening : 0) + issues + (closing > 0 ? closing : 0));
    return {
        plant, plantName, material, materialText, uom, storageLocation, batch, from, to,
        opening, receipts, issues, closing, stockToday: r3(current),
        totals: { dr: drTotal, cr: crTotal, balanced: Math.abs(drTotal - crTotal) < 0.0005 },
        debit: shown.filter((l) => l.receipt), credit: shown.filter((l) => l.issue), statement: shown,
        summary: { dr: sumBy('dr'), cr: sumBy('cr') },
        internalHidden: showInternal ? 0 : inPeriod.filter((l) => l.internal).length,
        customTypes: [...new Set(shown.filter((l) => l.custom).map((l) => l.movementType))].sort(),
    };
}

const COLL = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' });
/** Columns the batch list may be sorted by (whitelist; anything else is ignored). */
const BATCH_SORT = {
    material: (r) => r.materialText, storageLocation: (r) => r.storageLocation, batch: (r) => r.batch, mfgDate: (r) => r.mfgDate, expiryDate: (r) => r.expiryDate,
    daysToExpiry: (r) => r.daysToExpiry, shelfLifePct: (r) => r.shelfLifePct, unrestricted: (r) => r.unrestricted, quality: (r) => r.quality, blocked: (r) => r.blocked,
    other: (r) => r.restricted + r.inTransfer + r.returnsBlocked, openDelivery: (r) => r.openDelivery, mrp: (r) => r.mrp, value: (r) => r.value,
};
/** The brand users pick from: the sales brand description (ZSALESBRAND) where set, else the product-hierarchy brand name. */
const brandLabel = (r) => String(r.zBrandCode ? r.salesBrand || r.zBrandCode : r.brandName || r.brand || '').trim();

/** Server-side filter + page of batch rows. f: { q, brand, type, bands[], notFree, held, material }. */
function pageBatches(rows, f = {}, { page = 1, size = 100, all = false } = {}) {
    const q = String(f.q || '').trim().toLowerCase();
    const bands = new Set(f.bands || []);
    const hit = rows.filter((r) => (!f.material || r.material === f.material) && (!q || `${r.material} ${r.materialText} ${r.batch} ${r.skuGroupCrs} ${r.skuGroup} ${r.salesBrand}`.toLowerCase().includes(q))
        && (!f.brand || brandLabel(r) === f.brand) && (!f.type || r.materialType === f.type) && (!bands.size || bands.has(r.expiryBand))
        && (!f.notFree || r.quality + r.blocked + r.restricted + r.returnsBlocked > 0) && (!f.held || r.openDelivery > 0));
    if (f.sort && Object.hasOwn(BATCH_SORT, f.sort)) {
        const get = BATCH_SORT[f.sort], dir = f.dir === 'desc' ? -1 : 1;
        const blank = (v) => v === null || v === undefined || v === '';
        hit.sort((x, y) => { const a = get(x), b = get(y); if (blank(a) || blank(b)) return blank(a) === blank(b) ? 0 : blank(a) ? 1 : -1; // blanks last
            return (typeof a === 'number' && typeof b === 'number' ? a - b : COLL.compare(String(a), String(b))) * dir; });
    }
    const pages = Math.max(1, Math.ceil(hit.length / size));
    const p = Math.min(Math.max(1, page), pages);
    return { total: hit.length, page: all ? 1 : p, pages: all ? 1 : pages, size: all ? hit.length : size, rows: all ? hit : hit.slice((p - 1) * size, p * size) };
}

/** One page of ledger lines; the running balance is already on every line, so pages agree with each other. */
function pageLedger(l, { page = 1, size = 300, all = false } = {}) {
    const n = l.statement.length;
    const pages = all ? 1 : Math.max(1, Math.ceil(n / size));
    const p = all ? 1 : Math.min(Math.max(1, page), pages);
    const statement = all ? l.statement : l.statement.slice((p - 1) * size, p * size);
    const { debit, credit, ...rest } = l; // eslint-disable-line no-unused-vars
    return { ...rest, statement, lineCount: n, page: p, pages, size: all ? n : size };
}

module.exports = { pageBatches, pageLedger, shapeStock, shapeLedger, band, groupOf, mrpByBatch };
