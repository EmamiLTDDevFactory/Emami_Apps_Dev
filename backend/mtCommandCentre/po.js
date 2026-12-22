/*
   Customer PO upload -> sales orders. Modern Trade retailers send POs as Excel / CSV exports from their vendor portals
   (each chain its own layout). The browser reads the file (xlsx, locally) and sends the rows as JSON; here:

   1. columns are recognised by name (HEADER_SYNONYMS: "PO No", "Purchase Order", "Article", "EAN", "Qty", "DC" ...),
      so any retailer layout works without a template (a template exists for those who want one);
   2. each line is resolved to SAP: material by SAP code, by EAN (MEAN / MARA-EAN11) or by the retailer's own article
      number (customer-material info KNMT, CustomerMaterialVHSet); ship-to by code or by the retailer's DC code / name;
   3. lines are grouped into one sales order per sold-to + PO number + ship-to, and checked: duplicate PO (already in
      SAP or uploaded before), PO expired, delivery date in the past, unknown material, quantity not a case multiple,
      more than 100 items;
   4. "Check with SAP" runs the order simulation (TestRun): SAP price vs PO price (variance above PRICE_TOL % is
      flagged - the classic MT deduction cause) and how much SAP can confirm;
   5. "Create orders" sends the ready POs as one bulk CREATE_SO batch (idempotent, chunked).
   Saved as entity 'po' (status DRAFT | READY | ERROR | ORDERING | ORDERED | FAILED | CANCELLED).
*/
const VH = require('./valuehelp');

const PRICE_TOL = 2; // %
const MAX_ROWS = 5000;
class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }

const HEADER_SYNONYMS = {
    poNumber: ['po number', 'po no', 'po no.', 'po#', 'purchase order', 'purchase order no', 'purchase order number', 'order no', 'order number', 'po', 'pono', 'document number'],
    poDate: ['po date', 'order date', 'purchase order date', 'document date', 'date'],
    poValidTo: ['po expiry', 'expiry date', 'valid till', 'valid to', 'po valid to', 'cancel date', 'po end date', 'last delivery date'],
    deliveryDate: ['delivery date', 'expected delivery', 'expected delivery date', 'need by', 'required date', 'req date', 'delivery by', 'edd'],
    soldTo: ['sold to', 'sold-to', 'customer code', 'customer', 'vendor customer code', 'retailer code', 'buyer code'],
    shipTo: ['ship to', 'ship-to', 'ship to code', 'dc', 'dc code', 'delivery location', 'site', 'site code', 'store code', 'warehouse', 'location code', 'deliver to'],
    material: ['material', 'material code', 'sku', 'sku code', 'emami code', 'vendor article', 'vendor item code', 'supplier article', 'item code'],
    ean: ['ean', 'ean code', 'barcode', 'gtin', 'ean/upc', 'upc'],
    article: ['article', 'article code', 'article no', 'article number', 'customer article', 'retailer article', 'item no', 'buyer item code', 'product code'],
    description: ['description', 'article description', 'item description', 'product', 'product name', 'material description', 'item name'],
    qty: ['qty', 'quantity', 'order qty', 'po qty', 'ordered qty', 'qty (cases)', 'cases', 'no of cases', 'quantity ordered'],
    uom: ['uom', 'unit', 'unit of measure', 'order unit'],
    price: ['price', 'unit price', 'rate', 'basic rate', 'cost', 'unit cost', 'landing price', 'net rate', 'purchase price'],
    mrp: ['mrp'],
};
const norm = (s) => String(s ?? '').toLowerCase().replace(/[_\s]+/g, ' ').replace(/[^a-z0-9#/.\- ]/g, '').trim();

/** Header row -> { field: header } (exact synonym first, then "contains"). */
function detectColumns(headers) {
    const out = {};
    const used = new Set();
    const hs = headers.map((h) => ({ h, n: norm(h) }));
    for (const pass of ['exact', 'contains']) {
        for (const [field, syns] of Object.entries(HEADER_SYNONYMS)) {
            if (out[field]) continue;
            const hit = hs.find(({ h, n }) => !used.has(h) && (pass === 'exact' ? syns.includes(n) : syns.some((s) => s.length > 3 && n.includes(s))));
            if (hit) { out[field] = hit.h; used.add(hit.h); }
        }
    }
    return out;
}

/** Excel serial, dd.mm.yyyy, dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd, "12-Dec-2026" -> YYYY-MM-DD or ''. */
function toDate(v) {
    if (v === undefined || v === null || v === '') return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 86400000).toISOString().slice(0, 10);
    const s = String(v).trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/.exec(s);
    if (m) { const y = m[3].length === 2 ? `20${m[3]}` : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
    const d = Date.parse(s);
    return Number.isNaN(d) ? '' : new Date(d + 12 * 3600000).toISOString().slice(0, 10);
}
const num = (v) => { const n = Number(String(v ?? '').replace(/[, ₹]/g, '').replace(/^rs\.?/i, '')); return Number.isFinite(n) ? n : NaN; };
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const code = (v) => str(v, 40).toUpperCase().replace(/\.0$/, '');

/** Rows (objects keyed by the file's headers) -> PO lines with the recognised fields. */
function readLines(rows, defaults = {}) {
    if (!Array.isArray(rows) || !rows.length) throw new BadInput('The file has no rows.');
    if (rows.length > MAX_ROWS) throw new BadInput(`At most ${MAX_ROWS.toLocaleString('en-IN')} rows per upload.`);
    const headers = [...new Set(rows.slice(0, 50).flatMap((r) => Object.keys(r || {})))].slice(0, 80);
    const cols = detectColumns(headers);
    const missing = [];
    if (!cols.poNumber && !defaults.poNumber) missing.push('PO number');
    if (!cols.qty) missing.push('Quantity');
    if (!cols.material && !cols.ean && !cols.article) missing.push('Material / EAN / Article');
    if (missing.length) throw Object.assign(new BadInput(`Could not find these columns: ${missing.join(', ')}. Rename the headers or use the template.`), { columns: cols, headers });
    const lines = [];
    rows.forEach((r, i) => {
        const get = (f) => (cols[f] ? r[cols[f]] : undefined);
        const qty = num(get('qty'));
        const any = get('material') || get('ean') || get('article');
        if (!any && !(qty > 0)) return; // blank / total row
        lines.push({
            row: i + 2, poNumber: str(get('poNumber') ?? defaults.poNumber, 35), poDate: toDate(get('poDate')) || defaults.poDate || '', poValidTo: toDate(get('poValidTo')) || defaults.poValidTo || '',
            deliveryDate: toDate(get('deliveryDate')) || defaults.deliveryDate || '', soldTo: code(get('soldTo') || defaults.soldTo), shipTo: code(get('shipTo') || defaults.shipTo),
            material: code(get('material')), ean: code(get('ean')).replace(/\D/g, ''), article: code(get('article')), description: str(get('description'), 80),
            qty: Number.isFinite(qty) ? Math.round(qty * 1000) / 1000 : NaN, uom: str(get('uom'), 3).toUpperCase(), price: num(get('price')), mrp: num(get('mrp')),
        });
    });
    if (!lines.length) throw new BadInput('No PO lines found in the file.');
    return { lines, columns: cols };
}

/** Resolve sold-to / ship-to / material for every line (value helps: SAP in production, demo values otherwise). */
async function resolve(lines, { scope } = {}) {
    const [materials, shipTos, customers] = await Promise.all([VH.values('material', { top: 200, scope }).catch(() => ({ values: [] })),
        VH.values('shipTo', { top: 200, scope }).catch(() => ({ values: [] })), VH.values('soldTo', { top: 200, scope }).catch(() => ({ values: [] }))]);
    const matByCode = new Map(materials.values.map((m) => [m.code.replace(/^0+/, ''), m]));
    const matByEan = new Map(materials.values.filter((m) => m.extra?.ean).map((m) => [String(m.extra.ean), m]));
    const cache = new Map();
    const search = async (field, q, ctx) => {
        const k = `${field}|${q}|${JSON.stringify(ctx)}`;
        if (!cache.has(k)) cache.set(k, VH.values(field, { q, ctx, top: 5, scope }).then((r) => r.values).catch(() => []));
        return cache.get(k);
    };
    for (const l of lines) {
        l.issues = [];
        // sold-to
        if (l.soldTo && !customers.values.some((c) => c.code === l.soldTo)) {
            const hit = (await search('soldTo', l.soldTo, {}))[0];
            if (hit) l.soldTo = hit.code; else l.issues.push(`Customer ${l.soldTo} not found`);
        }
        if (!l.soldTo) l.issues.push('Choose the customer');
        // ship-to: code, or the retailer DC name / city
        if (l.shipTo) {
            const exact = shipTos.values.find((s) => s.code === l.shipTo);
            if (!exact) {
                const hit = (await search('shipTo', l.shipTo, l.soldTo ? { soldTo: l.soldTo } : {}))[0];
                if (hit) { l.shipToFrom = l.shipTo; l.shipTo = hit.code; } else l.issues.push(`Delivery location ${l.shipTo} not found`);
            }
        }
        if (!l.shipTo) l.shipTo = l.soldTo;
        // material: SAP code, EAN, retailer article (customer-material info)
        let m = l.material ? matByCode.get(l.material.replace(/^0+/, '')) : null;
        let how = m ? 'code' : '';
        if (!m && l.ean) { m = matByEan.get(l.ean) || (await search('material', l.ean, {})).find((x) => String(x.extra?.ean) === l.ean); if (m) how = 'EAN'; }
        if (!m && l.article && l.soldTo) {
            const cm = (await search('customerMaterial', l.article, { soldTo: l.soldTo })).find((x) => x.code === l.article);
            if (cm?.extra?.material) { m = matByCode.get(String(cm.extra.material).replace(/^0+/, '')) || { code: cm.extra.material, text: cm.text, extra: {} }; how = 'retailer article'; }
        }
        if (!m && l.material) { m = (await search('material', l.material, {})).find((x) => x.code === l.material); if (m) how = 'code'; }
        if (m) { l.material = m.code; l.materialText = m.text; l.matchedBy = how; l.casePack = Number(m.extra?.casePack) || 0; } else l.issues.push(`Product ${l.article || l.ean || l.material || l.description} not recognised`);
        if (!(l.qty > 0)) l.issues.push('Quantity missing');
    }
    return lines;
}

/** Group into one order per sold-to + PO + ship-to and check each. existingPos: Set of `${soldTo}|${PO}` already in SAP or uploaded. */
function group(lines, { existingPos = new Set(), today = new Date().toISOString().slice(0, 10), plantOf = () => '' } = {}) {
    const map = new Map();
    for (const l of lines) {
        const k = `${l.soldTo}|${l.poNumber}|${l.shipTo}`;
        if (!map.has(k)) map.set(k, { soldTo: l.soldTo, poNumber: l.poNumber, shipTo: l.shipTo, shipToFrom: l.shipToFrom || '', poDate: l.poDate, poValidTo: l.poValidTo, deliveryDate: l.deliveryDate, lines: [] });
        const g = map.get(k);
        g.lines.push({ row: l.row, material: l.material || '', materialText: l.materialText || l.description || '', article: l.article, ean: l.ean, matchedBy: l.matchedBy || '',
            qty: l.qty, uom: l.uom, price: Number.isFinite(l.price) ? l.price : null, casePack: l.casePack || 0, plant: plantOf(l), issues: l.issues });
        for (const f of ['poDate', 'poValidTo', 'deliveryDate']) if (!g[f] && l[f]) g[f] = l[f];
    }
    return [...map.values()].map((g) => check(g, { existingPos, today }));
}

function check(po, { existingPos = new Set(), today = new Date().toISOString().slice(0, 10) } = {}) {
    const issues = [];
    const warnings = [];
    if (!po.poNumber) issues.push('PO number missing');
    if (existingPos.has(`${po.soldTo}|${String(po.poNumber).toUpperCase()}`)) issues.push('This PO is already in SAP or uploaded before (duplicate)');
    if (po.poValidTo && po.poValidTo < today) issues.push(`PO expired on ${po.poValidTo}`);
    if (!po.deliveryDate || po.deliveryDate < today) {
        warnings.push(po.deliveryDate ? `Delivery date ${po.deliveryDate} is past - set to tomorrow` : 'No delivery date - set to tomorrow');
        po.deliveryDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    }
    if (po.lines.length > 100) issues.push('More than 100 products - split the PO');
    for (const l of po.lines) {
        if (l.casePack > 1 && l.qty % l.casePack !== 0 && l.uom === 'EA') warnings.push(`Row ${l.row}: ${l.qty} is not a multiple of the case pack ${l.casePack}`);
        if (!l.plant && !l.issues.length) l.issues.push('No supplying plant for this delivery location');
    }
    const lineIssues = po.lines.filter((l) => l.issues.length).length;
    if (lineIssues) issues.push(`${lineIssues} line${lineIssues > 1 ? 's need' : ' needs'} attention`);
    const value = po.lines.reduce((a, l) => a + (Number(l.price) || 0) * (Number(l.qty) || 0), 0);
    return { ...po, issues, warnings, value: Math.round(value), status: issues.length ? 'ERROR' : 'READY' };
}

/** SAP check result (CREATE_SO TestRun) -> price variance + what SAP confirms, per line. */
function applyCheck(po, result) {
    const items = result?.simulated?.items || [];
    const lines = po.lines.map((l, i) => {
        const it = items[i];
        if (!it) return l;
        const sapPrice = Number(it.netPrice) || 0;
        const variance = l.price && sapPrice ? Math.round(((l.price - sapPrice) / sapPrice) * 1000) / 10 : null;
        return { ...l, sapPrice, variancePct: variance, confirmedQty: Number(it.confirmedQty ?? l.qty) };
    });
    const priceIssues = lines.filter((l) => l.variancePct !== null && Math.abs(l.variancePct) > PRICE_TOL).length;
    const short = lines.filter((l) => l.confirmedQty !== undefined && l.confirmedQty < l.qty).length;
    const warnings = po.warnings.filter((w) => !/^SAP:|price differs|can confirm/.test(w));
    if (priceIssues) warnings.push(`${priceIssues} line${priceIssues > 1 ? 's' : ''}: PO price differs from SAP price by more than ${PRICE_TOL}% - expect a deduction unless corrected`);
    if (short) warnings.push(`SAP can confirm only part of ${short} line${short > 1 ? 's' : ''} today`);
    const errors = (result?.messages || []).filter((m) => m.type === 'E' || m.type === 'A').map((m) => `SAP: ${m.text}`);
    return { ...po, lines, warnings, sapIssues: errors, sapValue: result?.simulated?.netValue ?? null, checkedAt: new Date().toISOString(), status: result?.ok ? 'READY' : 'ERROR',
        issues: result?.ok ? po.issues.filter((x) => !x.startsWith('SAP:')) : [...po.issues.filter((x) => !x.startsWith('SAP:')), ...errors] };
}

/** PO -> CREATE_SO document for docs.validate. */
const toOrder = (po, area) => ({
    ref: po.id, orderType: area.orderType || 'ZOD1', salesOrg: area.salesOrg, distChannel: area.distChannel, division: area.division, soldTo: po.soldTo, shipTo: po.shipTo,
    customerPo: po.poNumber, customerPoDate: po.poDate || '', poValidTo: po.poValidTo || '', requestedDate: po.deliveryDate, source: 'PORTAL',
    items: po.lines.map((l) => ({ material: l.material, plant: l.plant, quantity: l.qty, uom: l.uom === 'EA' ? 'EA' : '' })),
});

module.exports = { detectColumns, readLines, resolve, group, check, applyCheck, toOrder, toDate, HEADER_SYNONYMS, PRICE_TOL, BadInput };
