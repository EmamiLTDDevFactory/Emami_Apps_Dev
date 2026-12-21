/*
   Value helps (F4) read live from SAP, the way S/4HANA's Configure BOP Segment fills its condition fields: every code
   comes with its name from the SAP text table in the logon language (TVKOT, TVTWT, TSPAT, T001W, TVSTT, T151T, TVAKT,
   TPRIT, TVAUT, T023T, TVLST, TVFST, KNA1, MAKT ...). Nothing is a constant in the app.

   SAP side: CDS value-help views ZI_MT_*VH in ZMT_O2C_SRV, uniform shape { Code, Text, SearchText (upper case), extras }.
   Small domains (sales orgs, plants, channels ...) are read whole and cached 1 h; large ones (customers, ship-tos,
   materials) are searched on the server ($filter substringof on SearchText / startswith on Code, $top 50) and each
   answer cached 10 min. Identical in-flight reads share one SAP call. Data scope: sales orgs / plants outside the
   user's scope are not offered.
*/
const sap = require('./sap');
const mock = require('./mock');
const tms = require('./tmsmaster'); // live plants / customers / materials from Logistic Hub's ZTMS_SRV until ZMT_O2C_SRV is live

/** field -> SAP entity set, size class, extras (SAP property -> app key), context filters (app key -> SAP property). */
const FIELDS = {
    salesOrg: { label: 'Sales organisation', set: 'SalesOrgVHSet', small: true, scope: 'salesOrgs' },
    distChannel: { label: 'Distribution channel', set: 'DistChannelVHSet', small: true },
    division: { label: 'Division', set: 'DivisionVHSet', small: true },
    plant: { label: 'Plant', set: 'PlantVHSet', small: true, scope: 'plants' },
    shippingPoint: { label: 'Shipping point', set: 'ShippingPointVHSet', small: true },
    storageLocation: { label: 'Storage location', set: 'StorageLocationVHSet', small: true },
    customerGroup: { label: 'Customer group', set: 'CustomerGroupVHSet', small: true },
    orderType: { label: 'Sales document type', set: 'OrderTypeVHSet', small: true },
    deliveryPriority: { label: 'Delivery priority', set: 'DeliveryPriorityVHSet', small: true },
    orderReason: { label: 'Order reason', set: 'OrderReasonVHSet', small: true },
    materialGroup: { label: 'Material group', set: 'MaterialGroupVHSet', small: true },
    deliveryBlock: { label: 'Delivery block', set: 'DeliveryBlockVHSet', small: true },
    billingBlock: { label: 'Billing block', set: 'BillingBlockVHSet', small: true },
    rejectionReason: { label: 'Reason for rejection', set: 'RejectionReasonVHSet', small: true },
    billingType: { label: 'Billing type', set: 'BillingTypeVHSet', small: true },
    purchasingDocType: { label: 'STO document type', set: 'PurchasingDocTypeVHSet', small: true },
    soldTo: { label: 'Sold-to party', set: 'CustomerVHSet', extras: { City: 'city', CustomerGroup: 'customerGroup', SalesOrganization: 'salesOrg', DistributionChannel: 'distChannel' },
        context: { salesOrg: 'SalesOrganization', distChannel: 'DistributionChannel' } },
    shipTo: { label: 'Ship-to party', set: 'ShipToVHSet', extras: { City: 'city', SoldTo: 'soldTo', DeliveringPlant: 'plant' }, context: { soldTo: 'SoldTo' } },
    customerMaterial: { label: 'Retailer article', set: 'CustomerMaterialVHSet', extras: { Customer: 'soldTo', Material: 'material' }, context: { soldTo: 'Customer' } },
    material: { label: 'Material', set: 'MaterialVHSet', extras: { MaterialGroup: 'materialGroup', Division: 'division', CasePack: 'casePack', Ean: 'ean', BaseUnit: 'uom' },
        context: { salesOrg: 'SalesOrganization', distChannel: 'DistributionChannel', plant: 'Plant' } },
};

const SMALL_TTL = 60 * 60 * 1000;
const SEARCH_TTL = 10 * 60 * 1000;
const MAX_ENTRIES = 2000;
const cache = new Map(); // key -> { at, ttl, p }

function cached(key, ttl, load) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < hit.ttl) return hit.p;
    const p = load().catch((e) => { cache.delete(key); throw e; });
    cache.set(key, { at: Date.now(), ttl, p });
    if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value); // oldest first (Map keeps insertion order)
    return p;
}
const clear = () => { cache.clear(); tms.clear(); };

const norm = (s) => String(s ?? '').trim();
const upper = (s) => norm(s).toUpperCase();

function shape(row, def) {
    const extra = {};
    for (const [sapKey, appKey] of Object.entries(def.extras || {})) if (row[sapKey] !== undefined) extra[appKey] = typeof row[sapKey] === 'string' ? row[sapKey].trim() : row[sapKey];
    return { code: norm(row.Code), text: norm(row.Text), ...(Object.keys(extra).length ? { extra } : {}) };
}

function matchRow(r, q) {
    if (!q) return true;
    const Q = upper(q);
    return upper(r.code).includes(Q) || upper(r.text).includes(Q) || upper(r.extra?.city).includes(Q) || upper(r.extra?.ean).startsWith(Q);
}

/** Context filters that apply to the mock (the SAP views filter in $filter). */
function contextOk(r, ctx) {
    for (const [k, v] of Object.entries(ctx || {})) {
        if (!v || !r.extra || r.extra[k] === undefined) continue;
        const list = Array.isArray(v) ? v : [v];
        if (list.length && !list.includes(r.extra[k])) return false;
    }
    return true;
}

async function loadAll(field) {
    const def = FIELDS[field];
    if (sap.source() !== 'odata' && tms.covers(field)) return cached(`tms|${field}`, SMALL_TTL, () => tms.all(field));
    if (sap.source() !== 'odata') return mock.vhRows(field); // the RFC has no value helps: demo values until ZMT_O2C_SRV is live
    return cached(`all|${field}`, SMALL_TTL, async () => (await sap.readSet(def.set, { select: ['Code', 'Text', ...Object.keys(def.extras || {})], top: 5000, max: 5000 })).map((r) => shape(r, def)));
}

/*
   Until ZMT_O2C_SRV is live, the RFC route reuses the searches Order to Cash already has in Z_SD_O2C_ACTION
   (embedded-apps/order-to-cash/abap/zcl_sd_o2c.abap): CUSTOMER_SEARCH (KNA1 + KNVV: number, name, GSTIN or sort term)
   and MATERIAL_SEARCH (KNMT article code of the retailer first, then MARA/MAKT/MEAN). The RFC caps both at 100 rows.
   It has no customer group and no ship-to partners, so those fields stay on demo values in RFC mode.
*/
const RFC_SEARCH = {
    soldTo: (q, ctx) => ['CUSTOMER_SEARCH', { TERM: q, VKORG: ctx.salesOrg || '' }],
    material: (q, ctx) => ['MATERIAL_SEARCH', { TERM: q, VKORG: ctx.salesOrg || '' }],
    customerMaterial: (q, ctx) => (ctx.soldTo ? ['MATERIAL_SEARCH', { TERM: q, KUNNR: ctx.soldTo }] : null),
};
const lowerKeys = (x) => { const o = {}; for (const [k, v] of Object.entries(x || {})) o[k.toLowerCase()] = typeof v === 'string' ? v.trim() : v; return o; };
const strip0 = (s) => String(s || '').replace(/^0+(?=\d)/, '');
function rfcShape(field, r, ctx) {
    if (field === 'soldTo') return { code: strip0(r.kunnr), text: r.name1 || '', extra: { city: r.ort01 || '', salesOrg: r.vkorg || '', distChannel: r.vtweg || '' } };
    if (field === 'material') return { code: strip0(r.matnr), text: r.maktx || '', extra: { ean: r.ean11 || '', uom: r.meins || '' } };
    return r.kdmat ? { code: r.kdmat, text: r.maktx || '', extra: { soldTo: ctx.soldTo, material: strip0(r.matnr) } } : null;
}
async function rfcSearch(field, q, ctx, top) {
    const call = RFC_SEARCH[field](q, ctx || {});
    if (!call) return [];
    const [action, payload] = call;
    return cached(`rfc|${field}|${JSON.stringify(payload)}`, SEARCH_TTL, async () => {
        const r = await sap.rfcCall(action, { ...payload, MAX_ROWS: 100 }, `vh-${field}-${Date.now()}`);
        const seen = new Set();
        return (r.ROWS || []).map(lowerKeys).map((x) => rfcShape(field, x, ctx || {})).filter((x) => x && x.code && (seen.has(x.code) ? false : seen.add(x.code)));
    }).then((rows) => rows.filter((x) => contextOk(x, ctx)).slice(0, top));
}

async function search(field, q, ctx, top) {
    const def = FIELDS[field];
    if (sap.source() !== 'odata' && tms.covers(field)) return (await tms.search(field, q, top)).filter((r) => contextOk(r, ctx));
    if (sap.source() === 'rfc' && RFC_SEARCH[field]) return rfcSearch(field, upper(q), ctx, top);
    if (sap.source() !== 'odata') return mock.vhRows(field).filter((r) => matchRow(r, q) && contextOk(r, ctx)).slice(0, top);
    const where = {};
    for (const [appKey, sapKey] of Object.entries(def.context || {})) if (ctx?.[appKey]) where[sapKey] = ctx[appKey];
    const Q = upper(q);
    const key = `q|${field}|${Q}|${JSON.stringify(where)}|${top}`;
    return cached(key, SEARCH_TTL, async () => {
        const select = ['Code', 'Text', ...Object.keys(def.extras || {})];
        const byCode = /^[0-9A-Z]{2,18}$/.test(Q) ? sap.readSet(def.set, { where: { ...where, Code: { op: 'startswith', value: Q.replace(/^0+/, '') ? Q : Q } }, select, top, max: top }) : Promise.resolve([]);
        const byText = Q ? sap.readSet(def.set, { where: { ...where, SearchText: { op: 'contains', value: Q } }, select, top, max: top }) : sap.readSet(def.set, { where, select, top, max: top });
        const [a, b] = await Promise.all([byCode, byText]);
        const seen = new Set();
        return [...a, ...b].map((r) => shape(r, def)).filter((r) => (seen.has(r.code) ? false : seen.add(r.code))).slice(0, top);
    });
}

/**
 * Values of one field. q = search text; ctx = narrowing (salesOrg, soldTo, plant ...); scope = the user's data scope
 * ({ salesOrgs:[], plants:[] }, empty = all). -> { field, label, values:[{code,text,extra?}], complete }
 */
async function values(field, { q = '', ctx = {}, scope = {}, top = 50 } = {}) {
    const def = FIELDS[field];
    if (!def) throw Object.assign(new Error('Unknown value help.'), { status: 400 });
    const lim = Math.min(Math.max(Number(top) || 50, 1), 200);
    let rows;
    let complete = true;
    if (def.small) {
        rows = (await loadAll(field)).filter((r) => matchRow(r, q));
    } else {
        rows = await search(field, norm(q).slice(0, 40), ctx, lim + 1);
        complete = rows.length <= lim;
        rows = rows.slice(0, lim);
    }
    const allowed = def.scope && scope?.[def.scope]?.length ? new Set(scope[def.scope]) : null;
    if (allowed) rows = rows.filter((r) => allowed.has(r.code));
    return { field, label: def.label, values: rows, complete };
}

/** code -> text for a list of codes (used to name codes in lists without a SAP call per row). */
async function textsFor(field, codes) {
    const def = FIELDS[field];
    if (!def || !codes.length) return {};
    const out = {};
    if (def.small) { for (const r of await loadAll(field)) out[r.code] = r.text; return out; }
    if (sap.source() !== 'odata') { for (const r of mock.vhRows(field)) if (codes.includes(r.code)) out[r.code] = r.text; return out; }
    const uniq = [...new Set(codes)].slice(0, 200);
    for (let i = 0; i < uniq.length; i += 40) {
        const chunk = uniq.slice(i, i + 40);
        const rows = await cached(`t|${field}|${chunk.join(',')}`, SEARCH_TTL, () => sap.readSet(def.set, { where: { Code: chunk }, select: ['Code', 'Text'], top: 200, max: 200 }));
        for (const r of rows) out[norm(r.Code)] = norm(r.Text);
    }
    return out;
}

const catalog = () => Object.entries(FIELDS).map(([field, d]) => ({ field, label: d.label, small: !!d.small, context: Object.keys(d.context || {}) }));

module.exports = { values, textsFor, catalog, FIELDS, clear };
