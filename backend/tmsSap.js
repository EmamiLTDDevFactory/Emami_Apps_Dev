/*
   SAP side of SmarTruck TMS (embedded-apps/smartruck-tms): OData V2 client of ZTMS_SRV and the ONE mapping module between that
   service and the app's JSON (section MAPPING). Server only; the browser never calls SAP. Same transport rules as mmMdmSap.js /
   auditeeResponseSap.js: the Azure SAP gateway signs in as its technical user, the verified hub user's e-mail travels in X-Emami-User.
   Contract and ABAP: embedded-apps/smartruck-tms/docs/ZTMS_SAP_BACKEND.md and docs/sap-eds/. NOT yet created on any SAP system.

   Settings (backend .env):
     TMS_SAP_ODATA_BASE   https://<azure gateway>/api/<SID>/ZTMS_SRV  - when empty the client runs SIMULATED (deterministic fake
                          documents, flagged simulated:true) so the whole app works before SAP exists.
     TMS_SAP_CLIENT       sap-client                                   (optional)
     TMS_SAP_AUTH         gateway (default) | basic    TMS_SAP_USER / TMS_SAP_PASSWORD (basic, development only)
     TMS_SAP_USER_HEADER  default X-Emami-User
*/
const env = (k, d = '') => String(process.env[k] ?? d).trim();

class SapError extends Error { constructor(message, status = 502) { super(message); this.status = status; } }

const config = () => ({ base: env('TMS_SAP_ODATA_BASE').replace(/\/+$/, ''), client: env('TMS_SAP_CLIENT'), mode: env('TMS_SAP_AUTH', 'gateway').toLowerCase(), user: env('TMS_SAP_USER'), password: env('TMS_SAP_PASSWORD'), userHeader: env('TMS_SAP_USER_HEADER', 'X-Emami-User') || 'X-Emami-User' });
const isConfigured = () => !!config().base;

const enc = (s) => `'${String(s).replace(/'/g, "''")}'`;
const str = (v) => (v === null || v === undefined ? '' : String(v).trim());
const isX = (v) => v === true || v === 'X' || v === 'x';
const sapDate = (v) => { const m = /\/Date\((-?\d+)/.exec(str(v)); if (m) return new Date(Number(m[1])).toISOString().slice(0, 10); const s = str(v); return /^\d{8}$/.test(s) && s !== '00000000' ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : ''; };
const toSapDate = (iso) => `/Date(${Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`)})/`;

function url(path, caller) {
    const { base, client } = config();
    if (!base) throw new SapError('The SAP connection for Logistic Hub is not configured (TMS_SAP_ODATA_BASE).', 503);
    let u = `${base}/${path}`;
    const add = (k, v) => { u += `${u.includes('?') ? '&' : '?'}${k}=${encodeURIComponent(v)}`; };
    if (client) add('sap-client', client);
    if (caller && caller.email) add('emamiuser', caller.email);
    return u;
}
function headersFor(caller, extra = {}) {
    const c = config();
    const h = { Accept: 'application/json', ...(c.client ? { 'sap-client': c.client } : {}), ...(caller && caller.email ? { [c.userHeader]: caller.email } : {}), ...extra };
    if (c.mode === 'basic' && c.user) h.Authorization = `Basic ${Buffer.from(`${c.user}:${c.password}`).toString('base64')}`;
    return h;
}
const sessions = new Map();
async function csrf(caller, force = false) {
    const key = (caller && caller.email) || '-';
    const cur = sessions.get(key);
    if (!force && cur && Date.now() - cur.at < 15 * 60000) return cur;
    let res;
    try { res = await fetch(url('', caller), { headers: headersFor(caller, { 'x-csrf-token': 'Fetch' }), cache: 'no-store' }); } catch (e) { throw new SapError(`SAP is not reachable: ${e.message}`); }
    await res.arrayBuffer().catch(() => null);
    const s = { token: res.headers.get('x-csrf-token') || '', cookies: (typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : []).map((x) => x.split(';')[0]).join('; '), at: Date.now() };
    sessions.set(key, s); return s;
}
function mapError(body, status) {
    const e = body && body.error;
    const given = (e && e.message && (typeof e.message === 'string' ? e.message : e.message.value)) || '';
    const message = given || `SAP returned HTTP ${status} without a message.`;
    const code = /already (posted|exists)|duplicate/i.test(message) ? 409 : /blocked|not authori[sz]ed/i.test(message) ? 403 : /not found/i.test(message) ? 404 : status >= 500 ? 502 : status === 401 || status === 403 ? status : 400;
    return { status: code, message };
}
async function request(caller, method, path, body, retry = true) {
    const write = method !== 'GET';
    const s = write ? await csrf(caller) : undefined;
    const headers = headersFor(caller, { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(s && s.token ? { 'x-csrf-token': s.token } : {}), ...(s && s.cookies ? { Cookie: s.cookies } : {}) });
    let res;
    try { res = await fetch(url(path, caller), { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store' }); } catch (e) { throw new SapError(`SAP is not reachable: ${e.message}`); }
    if (res.status === 403 && write && retry && (res.headers.get('x-csrf-token') || '').toLowerCase() === 'required') { await res.arrayBuffer().catch(() => null); await csrf(caller, true); return request(caller, method, path, body, false); }
    const text = await res.text();
    let json = {}; try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text }; }
    if (!res.ok) { const m = mapError(json, res.status); throw new SapError(m.message, m.status); }
    return json;
}
const results = (j) => (j && j.d && (j.d.results || (Array.isArray(j.d) ? j.d : null))) || [];

// ===================================================================================================================== MAPPING
// Everything below knows the SAP names. Adjust here (and only here) when the contract changes.
const SET = { vendor: 'VendorSet', customer: 'CustomerSet', poso: 'PoSoCheckSet', invoice: 'FreightInvoiceSet', payment: 'PaymentStatusSet', outDelivery: 'OutDeliverySet', outShipment: 'OutShipmentSet', lane: 'LaneSet', tripInvoice: 'TripInvoiceSet', tripVehicle: 'TripVehicleSet', parallel: 'ParallelCheckSet', freightCond: 'FreightCondSet',
    // --- Distribution Planning feed (docs/DISTRIBUTION_PLANNING.md; ABAP sap/zcl_tms_dp.abap) ---
    dpMaterial: 'DpMaterialSet', dpStock: 'DpStockSet', dpLot: 'DpLotSet', dpSto: 'DpStoSet', dpOpenOrder: 'DpOpenOrderSet', dpSale: 'DpSaleSet', dpTransit: 'DpTransitSet',
    plant: 'PlantSet', depot: 'DepotSet', txnSync: 'TxnSyncSet', stoCreate: 'StoCreateSet', poStep: 'PoStepSet' };

const map = {
    vendor: (r) => ({ code: str(r.Lifnr), name: str(r.Name1), paymentTerms: str(r.Zterm) ? `Net ${parseInt(str(r.Zterm).replace(/\D/g, ''), 10) || 30}` : '', blocked: isX(r.Sperr) || isX(r.Loevm), email: str(r.Email).toLowerCase(), mobile: str(r.Mobile) }),
    // PlantSet (T001W + ADRC). state = SAP region code (e.g. WBL); the state NAME comes from the geo table in tmsPlants.js.
    plant: (r) => ({ code: str(r.Werks).toUpperCase(), name: str(r.Name1), name2: str(r.Name2), street: str(r.Stras), pincode: str(r.Pstlz), city: str(r.Ort01), region: str(r.Regio), country: str(r.Land1), addressNo: str(r.Adrnr), calendar: str(r.Fabkl), timeZone: str(r.TimeZone), cityCode: str(r.CityCode), email: str(r.Email).toLowerCase() }),
    customer: (r) => ({ code: str(r.Kunnr), name: str(r.Name1), zone: str(r.Zone) }),
    /** The app's invoice -> FreightInvoiceSet. ExtRef is the idempotency key: SAP returns the existing document for a repeat. */
    invoiceBody: (i) => ({ ExtRef: str(i.extRef), Lifnr: str(i.vendor), Amount: Number(i.amount).toFixed(2), Waers: 'INR', InvDate: toSapDate(i.invoiceDate), Werks: str(i.unit), Sin: str(i.sin), Miro: str(i.miro) }),
    invoiceResult: (r) => ({ docNo: str(r.BelnrFi || r.Belnr), fiscalYear: str(r.Gjahr), companyCode: str(r.Bukrs) }),
    /** Outbound delivery with carton data and e-invoice / e-way bill status (read only). */
    outDelivery: (r) => ({ no: str(r.Vbeln), plant: str(r.Werks), shipTo: str(r.ShipToName) || str(r.Kunnr), cartons: Number(r.Cartons) || 0, weightKg: Number(r.GrossWeightKg) || 0, volumeM3: Number(r.VolumeM3) || 0, pgi: isX(r.Pgi), irn: str(r.Irn), ewbNo: str(r.EwbNo), ewbValid: sapDate(r.EwbValid) }),
    outShipment: (r) => ({ no: str(r.Tknum), type: str(r.Shtyp), serviceAgent: str(r.Tdlnr), deliveries: str(r.Vbelns).split(',').map((x) => x.trim()).filter(Boolean), cost: { net: Number(r.CostNet) || 0, tax: Number(r.CostTax) || 0, currency: str(r.Waers) || 'INR', status: str(r.CostStatus) } }),
    // ZSMART_VEH replacement: billing document on a trip vehicle (figures as ZSMART_VEH), Logistic Hub / Instavans vehicle holding it
    tripInvoice: (r) => ({ no: str(r.Vbeln), delivery: str(r.Vbelv), plant: str(r.Werks), date: sapDate(r.Fkdat), customer: str(r.Kunnr), customerName: str(r.Name1), cancelled: isX(r.Cancelled),
        cases: Number(r.Cases) || 0, value: Number(r.Value) || 0, currency: str(r.Waers) || 'INR', grossKg: Number(r.GrossKg) || 0, netKg: Number(r.NetKg) || 0,
        ttSin: str(r.TtSin), ttVehicle: str(r.TtVehicle), instaSin: str(r.InstaSin), instaVehicle: str(r.InstaVehicle),
        // e-way bill from ZEWAY_BILL_LOG: number, date, valid until (date + time), status (A active, C cancelled), vehicle on the bill, SAP's message
        ewbNo: str(r.EwbNo), ewbDate: sapDate(r.EwbDate), ewbValid: sapDate(r.EwbValid), ewbValidTime: str(r.EwbValidTime), ewbStatus: str(r.EwbStatus), ewbVehicle: str(r.EwbVehicle), ewbMsg: str(r.EwbMsg),
        message: str(r.Message) }),
    tripVehicleBody: (v) => ({ Sin: v.sin, ShipmentId: v.shipmentId || '', Werks: v.plant, VehicleNo: String(v.vehicleNo || '').toUpperCase().slice(0, 15), Delivery: v.delivery || '', VehExit: v.exit ? 'E' : '',
        Invoices: (v.invoices || []).join(','), Count: '', Target: '', Ok: '', Message: '' }),
    parallel: (r) => ({ no: str(r.Vbeln), plant: str(r.Werks), ttSin: str(r.TtSin), ttVehicle: str(r.TtVehicle), ttOn: sapDate(r.TtOn), instaSin: str(r.InstaSin), instaVehicle: str(r.InstaVehicle), instaOn: sapDate(r.InstaOn), status: str(r.Status) }),
    // Freight condition A964 with the transporter (LFA1: name, region; ADR6: default e-mail) and the route text (CDS ZI_TMS_A964_VENDOR)
    freightCond: (r) => ({ condRecord: str(r.Knumh), application: str(r.Kappl), condType: str(r.Kschl), shipmentType: str(r.Shtyp), route: str(r.Route), routeText: str(r.RouteText),
        add01: str(r.Add01), add02: str(r.Add02), specialProcessing: str(r.Sdabw), vendor: str(r.Tdlnr), vendorName: str(r.VendorName), vendorRegion: str(r.VendorRegion),
        vendorAddressNo: str(r.AddressNumber), vendorEmail: str(r.VendorEmail), transitDays: str(r.Zdays), shippingType: str(r.Vsart), validFrom: sapDate(r.Datab), validTo: sapDate(r.Datbi) }),
    // ZB00 freight condition record (CDS ZI_TMS_LANERATE): lane = SAP route, mode = shipping type (Vsart) + ADD01 (vehicle type or rate method).
    lane: (r) => ({ fromLoc: str(r.FromLoc), toLoc: str(r.ToLoc), vendor: str(r.Lifnr), vendorName: str(r.VendorName), rate: Number(r.Rate) || 0, distanceKm: Number(r.Distance) || 0, transitH: Number(r.TransitH) || 0, priority: Number(r.Priority) || 0,
        route: str(r.Route), routeText: str(r.RouteText), sapVehicle: str(r.VehicleType), vehicleText: str(r.VehicleText), rateBasis: str(r.RateBasis), shippingType: str(r.Vsart), shippingText: str(r.VsartText),
        sdabw: str(r.Sdabw), shtyp: str(r.Shtyp), zdays: str(r.ZDays), currency: str(r.Waers) || 'INR', perQty: Number(r.PerQty) || 1, perUnit: str(r.PerUnit), condTable: str(r.CondTable), condRecord: str(r.Knumh), validTo: sapDate(r.ValidTo) }),
    payment: (r) => ({ doc: str(r.Belnr), cleared: isX(r.Cleared) || !!str(r.Augbl), clearingDoc: str(r.Augbl), clearedOn: sapDate(r.Augdt) }),
};

// ===================================================================================================================== SIMULATED
const sim = {
    vendors: [['100200', 'Elite Roadways Pvt. Ltd.', 'dispatch@eliteroadways.example', '+919830011001'], ['100207', 'Gati Freight Carriers', '', ''], ['100214', 'Shree Maruti Courier', 'ops@shreemaruti.example', '']],
    plants: [['UN13', 'EMAMI LIMITED', 'Guwahati', '781101', 'IN'], ['DP15', 'EMAMI LIMITED', 'Howrah', '711302', 'IN']],
    docNo: (extRef) => `19${String([...String(extRef)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)).padStart(8, '0').slice(-8)}`,
};

// ===================================================================================================================== service (what tmsEngine calls as deps.sap)
const service = {
    simulated: () => !isConfigured(),
    async vendors(caller) {
        if (!isConfigured()) return sim.vendors.map(([code, name, email, mobile]) => ({ code, name, paymentTerms: 'Net 30', blocked: false, email, mobile }));
        return results(await request(caller, 'GET', `${SET.vendor}?$filter=${encodeURIComponent("Transporter eq 'X'")}`)).map(map.vendor).filter((v) => v.code);
    },
    /** Plants of SAP (T001W + ADRC) -> { simulated, rows[] }. q.codes (optional array) asks for those plants only; without it all plants (<= 5000) are read. */
    async plants(q = {}, caller) {
        if (!isConfigured()) return { simulated: true, rows: [] };
        const codes = (Array.isArray(q.codes) ? q.codes : q.codes ? [q.codes] : []).map((c) => String(c).trim().toUpperCase()).filter((c) => /^[A-Z0-9]{1,4}$/.test(c));
        const f = codes.length ? `$filter=${encodeURIComponent(`(${codes.slice(0, 50).map((c) => `Werks eq ${enc(c)}`).join(' or ')})`)}` : '$top=5000';
        return { simulated: false, rows: results(await request(caller, 'GET', `${SET.plant}?${f}`)).map(map.plant).filter((p) => p.code) };
    },
    async customers(caller) {
        if (!isConfigured()) return [{ code: 'R40010', name: 'Reliance Retail', zone: 'West' }];
        return results(await request(caller, 'GET', SET.customer)).map(map.customer).filter((k) => k.code);
    },
    async checkPoSo(q, caller) {
        if (!isConfigured()) return { valid: true, simulated: true, message: 'SAP not connected - PO/SO not verified.' };
        const f = [q.po && `Po eq ${enc(q.po)}`, q.so && `So eq ${enc(q.so)}`].filter(Boolean).join(' and ');
        if (!f) return { valid: true, message: '' };
        const r = results(await request(caller, 'GET', `${SET.poso}?$filter=${encodeURIComponent(f)}`))[0];
        return { valid: !r || isX(r.Valid), message: str(r && r.Message) };
    },
    /** Idempotent by extRef on the SAP side too; here a repeat call returns whatever SAP returns for it. */
    async postFreightInvoice(inv, caller) {
        if (!isConfigured()) return { docNo: sim.docNo(inv.extRef), simulated: true };
        const r = map.invoiceResult(((await request(caller, 'POST', SET.invoice, map.invoiceBody(inv))) || {}).d || {});
        if (!r.docNo) throw new SapError('SAP accepted the invoice but returned no document number.');
        return r;
    },
    /** Outbound deliveries by number -> { simulated, rows[] }. Simulated (no rows) until SAP is connected: the caller then asks the depot for the figures by hand. */
    async deliveries(nos, caller) {
        if (!isConfigured()) return { simulated: true, rows: [] };
        const rows = [];
        for (let i = 0; i < nos.length; i += 20) {
            const f = nos.slice(i, i + 20).map((n) => `Vbeln eq ${enc(n)}`).join(' or ');
            rows.push(...results(await request(caller, 'GET', `${SET.outDelivery}?$filter=${encodeURIComponent(f)}`)).map(map.outDelivery));
        }
        return { simulated: false, rows };
    },
    /** ECC shipment (header, linked deliveries, cost) -> object, or { simulated: true }. */
    async shipment(no, caller) {
        if (!isConfigured()) return { simulated: true };
        const r = results(await request(caller, 'GET', `${SET.outShipment}?$filter=${encodeURIComponent(`Tknum eq ${enc(no)}`)}`))[0];
        if (!r) throw new SapError(`Shipment ${no} was not found in SAP.`, 404);
        return map.outShipment(r);
    },
    /** Lane freight master -> rows[] (or { simulated: true }). */
    async lanes(caller) {
        if (!isConfigured()) return { simulated: true };
        return results(await request(caller, 'GET', SET.lane)).map(map.lane);
    },
    /** Billing documents by number and/or by outbound delivery, optionally for one plant -> { simulated, rows[] }. */
    async tripInvoices(q, caller) {
        if (!isConfigured()) return { simulated: true, rows: [] };
        const rows = [], plant = q.plant ? ` and Werks eq ${enc(q.plant)}` : '';
        for (const [prop, list] of [['Vbeln', q.billing || []], ['Vbelv', q.deliveries || []]]) {
            for (let i = 0; i < list.length; i += 20) {
                const f = `(${list.slice(i, i + 20).map((n) => `${prop} eq ${enc(n)}`).join(' or ')})${plant}`;
                rows.push(...results(await request(caller, 'GET', `${SET.tripInvoice}?$filter=${encodeURIComponent(f)}`)).map(map.tripInvoice));
            }
        }
        const seen = new Set();
        return { simulated: false, rows: rows.filter((r) => r.no && !seen.has(r.no) && seen.add(r.no)) };
    },
    /** Trip vehicle + its COMPLETE invoice list into ZTMS_TRIP_VEH / ZTMS_TRIP_INV (Instavans tables only after the SAP cutover switch). */
    async writeTripVehicle(v, caller) {
        if (!isConfigured()) return { ok: true, simulated: true, target: 'SIMULATED', message: 'SAP not connected - not written.' };
        const d = (((await request(caller, 'POST', SET.tripVehicle, map.tripVehicleBody(v))) || {}).d) || {};
        return { ok: isX(d.Ok), target: str(d.Target), count: Number(d.Count) || 0, message: str(d.Message) };
    },
    /** Mirror of a Logistic Hub transaction: one row into one of the ZTMS_* mirror tables (POST TxnSyncSet). -> { ok, message } ; { ok: true, simulated: true } when SAP is not connected. */
    async mirrorWrite({ table, key, row }, caller) {
        if (!isConfigured()) return { ok: true, simulated: true };
        const d = (((await request(caller, 'POST', SET.txnSync, { Entity: String(table), Ekey: String(key).slice(0, 60), Row: JSON.stringify(row), Ok: '', Message: '' })) || {}).d) || {};
        return { ok: isX(d.Ok), message: str(d.Message) };
    },
    /** Stock transport order for one supplying -> receiving plant pair with many materials (POST StoCreateSet, BAPI_PO_CREATE1). test = SAP only checks, nothing is created.
        o = { ref (max 12, makes a repeat harmless), supplier, receiver, items: [{ matnr, qty }], test } -> { ok, poNumber, existing, message }. SAP's refusal comes as a SapError with SAP's text. */
    async createSto(o, caller) {
        if (!isConfigured()) throw new SapError('SAP is not connected, so no PO can be created or checked.', 503);
        const d = (((await request(caller, 'POST', SET.stoCreate, { Extref: String(o.ref).slice(0, 12), Supplier: o.supplier, Receiver: o.receiver, Items: JSON.stringify(o.items), TestRun: o.test ? 'X' : '', PoNumber: '', Existing: '', Ok: '', Message: '' })) || {}).d) || {};
        return { ok: isX(d.Ok), poNumber: str(d.PoNumber), docType: str(d.DocType), existing: isX(d.Existing), message: str(d.Message) };
    },
    /** One SAP step of the PO process (POST PoStepSet, ZCL_TMS_PROC): step = OBD | SHIPMENT | BILLING | STATUS. test = SAP runs the whole BAPI and rolls it back. SAP's refusal is a SapError with SAP's text.
        -> { ok, message, result } (result = the JSON SAP answered, numbers trimmed). */
    async poStep({ step, ref, params, test }, caller) {
        if (!isConfigured()) throw new SapError('SAP is not connected, so this step cannot be run.', 503);
        const d = (((await request(caller, 'POST', SET.poStep, { Step: String(step), Extref: String(ref).slice(0, 30), Params: JSON.stringify(params || {}), TestRun: test ? 'X' : '', Result: '', Ok: '', Message: '' })) || {}).d) || {};
        let result = {}; try { result = d.Result ? JSON.parse(d.Result) : {}; } catch { result = {}; }
        const trim = (o) => { if (o && typeof o === 'object') for (const k of Object.keys(o)) o[k] = typeof o[k] === 'string' ? o[k].trim() : trim(o[k]) || o[k]; return o; };
        return { ok: isX(d.Ok), message: str(d.Message).replace(/\s+(?=[.,])/g, '').trim(), result: trim(result) };
    },
    /** Parallel run with Instavans: invoices on either side in the last `days` days. */
    async parallelCheck(q, caller) {
        if (!isConfigured()) return { simulated: true, rows: [] };
        const f = [q.plant && `Werks eq ${enc(q.plant)}`, `Days eq ${enc(String(q.days || 30))}`].filter(Boolean).join(' and ');
        return { simulated: false, rows: results(await request(caller, 'GET', `${SET.parallel}?$filter=${encodeURIComponent(f)}`)).map(map.parallel) };
    },
    /** A964 freight conditions with transporter and route text. q: route, vendor, condType, shippingType, shipmentType, add01 (each one value or an array), top (default 500, max 5000), skip.
        SAP needs at least one filter or a top; here a top is always sent, so a bare call returns the first 500 rows. -> { simulated, rows[] } */
    async freightConditions(q = {}, caller) {
        if (!isConfigured()) return { simulated: true, rows: [] };
        const one = (v) => (Array.isArray(v) ? v : v ? [v] : []);
        const f = [['Route', q.route], ['Tdlnr', q.vendor], ['Kschl', q.condType], ['Vsart', q.shippingType], ['Shtyp', q.shipmentType], ['Add01', q.add01]]
            .map(([prop, v]) => { const l = one(v); return l.length === 1 ? `${prop} eq ${enc(l[0])}` : l.length > 1 ? `(${l.map((x) => `${prop} eq ${enc(x)}`).join(' or ')})` : ''; }).filter(Boolean).join(' and ');
        const top = Math.min(5000, Math.max(1, Number(q.top) || 500)), skip = Math.max(0, Number(q.skip) || 0);
        const url = `${SET.freightCond}?${f ? `$filter=${encodeURIComponent(f)}&` : ''}$top=${top}${skip ? `&$skip=${skip}` : ''}`;
        return { simulated: false, rows: results(await request(caller, 'GET', url)).map(map.freightCond).filter((r) => r.condRecord) };
    },
    /** Distribution Planning feed: reads ALL pages of one Dp*Set and returns the RAW OData rows (backend/tmsPlanning.js maps them).
        set = a SET.dp* name; filter = OData $filter text (build values with _test.enc); pageSize <= 5000; maxRows is a safety stop. Each page needs the
        filter SAP demands (Werks / Matnr / Spart, Datum ge for DpSaleSet). -> { simulated, rows[], pages } */
    async dpFetch(set, filter, caller, { pageSize = 5000, maxRows = 500000 } = {}) {
        if (!isConfigured()) return { simulated: true, rows: [], pages: 0 };
        const size = Math.min(5000, Math.max(1, Number(pageSize) || 5000)), rows = [];
        let pages = 0;
        for (let skip = 0; rows.length < maxRows; skip += size) {
            const q = `${set}?${filter ? `$filter=${encodeURIComponent(filter)}&` : ''}$top=${size}${skip ? `&$skip=${skip}` : ''}`;
            const got = results(await request(caller, 'GET', q)); pages++;
            rows.push(...got);
            if (got.length < size) break;
        }
        return { simulated: false, rows, pages };
    },
    /** docs[] -> { [doc]: { cleared, clearingDoc } } */
    async paymentStatus(docs, caller) {
        if (!isConfigured()) return {};
        const out = {};
        for (let i = 0; i < docs.length; i += 20) {
            const f = docs.slice(i, i + 20).map((d) => `Belnr eq ${enc(d)}`).join(' or ');
            for (const r of results(await request(caller, 'GET', `${SET.payment}?$filter=${encodeURIComponent(f)}`)).map(map.payment)) out[r.doc] = r;
        }
        return out;
    },
};

module.exports = { ...service, service, map, SapError, isConfigured, mapError, _test: { url, headersFor, enc, sim } };
