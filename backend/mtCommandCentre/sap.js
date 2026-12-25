/*
   SAP access for MT Command Centre (server only: the browser never sees SAP URLs or credentials). Three sources, chosen
   per capability so the app works on day one and gets faster as the SAP objects are activated:

   1. odata  ZMT_O2C_SRV (SEGW service over the CDS / AMDP objects in embedded-apps/mt-command-centre/sap/):
             reads  GET  <base>/<EntitySet>?$filter&$select&$top&$skip&$format=json   (one path segment: gateway safe)
             writes POST <base>/DocRequestSet  { RequestId, Action, TestRun, Payload }   one POST per batch of documents
                    (the Azure gateway passes GET / POST / PUT only - no $batch, MERGE, DELETE), X-CSRF-Token fetched
                    first and retried once on 403; RequestId = idempotency key, SAP keeps it in ZMT_DOC_IDEMP so a
                    repeated request returns the documents of the first one.
   2. rfc    the EXISTING Order to Cash RFC Z_SD_O2C_ACTION (ZCL_SD_O2C, SOAP-RFC, env O2C_SAP_*): fallback for
             CREATE_SO / CREATE_DELIVERY and the order / back-order / delivery / invoice / open-item lists until
             ZMT_O2C_SRV is live. Read-only use of an existing interface; nothing in that app is changed.
   3. mock   mock.js (MTCC_SOURCE=mock, or nothing configured).

   Env (server .env):
     MTCC_SAP_ODATA_BASE   https://<gateway>/api/<SYS>/ZMT_O2C_SRV   or  https://<host>:<port>/sap/opu/odata/sap/ZMT_O2C_SRV
     MTCC_SAP_AUTH         gateway | basic (default: gateway when the base looks like .../api/<SYS>/<SERVICE>)
     MTCC_SAP_USER / MTCC_SAP_PASSWORD / MTCC_SAP_CLIENT   direct mode only
     MTCC_SAP_WRITES       odata | rfc | off   (default odata when the base is set, else rfc when O2C_SAP_BASE is set)
     MTCC_SAP_TIMEOUT_MS   default 60000 (reads), writes get 3x
     MTCC_SOURCE           mock | sap   (force)
*/
const https = require('https');
const http = require('http');
const mock = require('./mock');
const STO = require('./sto');

const env = (...names) => { for (const n of names) { const v = (process.env[n] || '').trim(); if (v) return v; } return ''; };
const GATEWAY_RE = /\/api\/[A-Z0-9]{3}\/[^/]+$/i;

class SapError extends Error { constructor(message, status = 502, details) { super(message); this.status = status; this.details = details; } }

function config() {
    const base = env('MTCC_SAP_ODATA_BASE').replace(/\/+$/, '');
    const auth = env('MTCC_SAP_AUTH').toLowerCase() || (GATEWAY_RE.test(base) ? 'gateway' : 'basic');
    const rfcBase = env('O2C_SAP_BASE').replace(/\/+$/, '');
    const writes = env('MTCC_SAP_WRITES').toLowerCase() || (base ? 'odata' : rfcBase ? 'rfc' : 'off');
    return {
        base, auth, client: env('MTCC_SAP_CLIENT'), user: env('MTCC_SAP_USER'), password: process.env.MTCC_SAP_PASSWORD || '',
        timeout: Number(env('MTCC_SAP_TIMEOUT_MS')) || 60000, writes,
        // MT sales area: the live worklist reads only these (MTCC_SALES_ORG / MTCC_DIST_CHANNEL)
        salesOrg: env('MTCC_SALES_ORG') || 'EM01', distChannel: env('MTCC_DIST_CHANNEL') || '30', division: env('MTCC_DIVISION') || '10',
        rfc: { base: rfcBase, client: env('O2C_SAP_CLIENT'), user: env('O2C_SAP_USER'), password: process.env.O2C_SAP_PASSWORD || '',
            fn: (env('O2C_SAP_FUNCTION') || 'Z_SD_O2C_ACTION').toUpperCase(), verify: env('O2C_SAP_TLS_VERIFY').toLowerCase() !== 'false' },
    };
}

function source() {
    // SAP only when chosen explicitly: the server .env also holds other apps' SAP settings (e.g. O2C_SAP_* of
    // Order to Cash), which must never switch this app away from demo data by accident.
    const forced = env('MTCC_SOURCE').toLowerCase();
    const c = config();
    if (forced === 'odata' && c.base) return 'odata';
    if (forced === 'rfc' && c.rfc.base && c.rfc.user) return 'rfc';
    return 'mock';
}
const isMock = () => source() === 'mock';

function systemLabel() {
    const s = source();
    if (s === 'mock') return require('./tmsmaster').configured() ? 'Demo orders · customers, plants and materials live from SAP' : 'Demo data (no SAP connected)';
    const c = config();
    const m = /\/api\/([A-Z0-9]{3})\//i.exec(`${c.base}/`);
    return s === 'odata' ? `SAP ${m ? m[1].toUpperCase() : ''} ZMT_O2C_SRV${c.auth === 'gateway' ? ' via gateway' : ''}`.replace(/\s+/g, ' ')
        : `SAP ${env('O2C_SAP_SYSTEM') || ''} RFC Z_SD_O2C_ACTION`.replace(/\s+/g, ' ');
}

// ---------------------------------------------------------------- OData transport

const lit = (v) => `'${String(v).replace(/'/g, "''")}'`;
const NAME_RE = /^[A-Za-z][A-Za-z0-9_]{0,59}$/;

/** { Field: value | value[] | {op,value} } -> $filter (eq / or-of-eq / ge / le / substringof), and-joined. */
function filterOf(where) {
    const parts = [];
    for (const [field, v] of Object.entries(where || {})) {
        if (field === '$or' && Array.isArray(v)) { // [{...}, {...}] -> ( a or b )
            const alts = v.map((w) => filterOf(w)).filter(Boolean);
            if (alts.length) parts.push(`(${alts.map((x) => `(${x})`).join(' or ')})`);
            continue;
        }
        if (!NAME_RE.test(field)) throw new SapError(`Bad filter field ${field}`, 400);
        if (v && typeof v === 'object' && !Array.isArray(v) && v.op === 'since') { // Edm.DateTime (CDS DATS): field ge datetime'yyyy-mm-ddT00:00:00'
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v.value))) throw new SapError(`Bad date for ${field}`, 400);
            parts.push(`${field} ge datetime'${v.value}T00:00:00'`);
            continue;
        }
        if (v && typeof v === 'object' && !Array.isArray(v) && v.op === 'oneOf') { // like a list, but a blank value counts
            const ors = (v.value || []).map((x) => `${field} eq ${lit(x)}`);
            if (ors.length) parts.push(ors.length === 1 ? ors[0] : `(${ors.join(' or ')})`);
            continue;
        }
        if (v && typeof v === 'object' && !Array.isArray(v) && v.op) {
            if (v.op === 'contains') parts.push(`substringof(${lit(v.value)},${field})`);
            else if (v.op === 'startswith') parts.push(`startswith(${field},${lit(v.value)})`);
            else if (['ge', 'le', 'gt', 'lt', 'ne'].includes(v.op)) parts.push(`${field} ${v.op} ${lit(v.value)}`);
            else if (v.op === 'between') parts.push(`${field} ge ${lit(v.from)} and ${field} le ${lit(v.to)}`);
            continue;
        }
        const list = (Array.isArray(v) ? v : [v]).filter((x) => x !== undefined && x !== null && x !== '');
        if (!list.length) continue;
        const ors = list.map((x) => `${field} eq ${lit(x)}`);
        parts.push(ors.length === 1 ? ors[0] : `(${ors.join(' or ')})`);
    }
    return parts.join(' and ');
}

function authHeaders() {
    const c = config();
    return c.auth === 'basic' && c.user ? { Authorization: `Basic ${Buffer.from(`${c.user}:${c.password}`).toString('base64')}` } : {};
}

async function errorText(res) {
    const text = await res.text().catch(() => '');
    try {
        const e = JSON.parse(text)?.error;
        const details = (e?.innererror?.errordetails || []).map((d) => ({ type: d.severity === 'error' ? 'E' : 'W', text: d.message })).slice(0, 20);
        return { text: String(e?.message?.value || res.statusText || `HTTP ${res.status}`).slice(0, 300), details };
    } catch { return { text: res.statusText || `HTTP ${res.status}`, details: [] }; }
}

function url(path, q = {}) {
    const c = config();
    const parts = ['$format=json'];
    for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '' && v !== null) parts.push(`${k}=${encodeURIComponent(v)}`);
    if (c.client && c.auth !== 'gateway') parts.push(`sap-client=${encodeURIComponent(c.client)}`);
    return `${c.base}/${path}?${parts.join('&')}`;
}

// Circuit breaker for SAP reads: after 5 failures in a row (no answer, timeout, 5xx) reads fail at once for 30 s
// instead of every user waiting for the timeout while SAP / the gateway is down; one trial read then closes it again.
const BREAKER = { fails: 0, openUntil: 0, trial: false };
const BREAK_AFTER = 5, BREAK_MS = 30_000;
const breakerFail = () => { BREAKER.fails += 1; BREAKER.trial = false; if (BREAKER.fails >= BREAK_AFTER) BREAKER.openUntil = Date.now() + BREAK_MS; };
const breakerOk = () => { BREAKER.fails = 0; BREAKER.openUntil = 0; BREAKER.trial = false; };
const breakerState = () => ({ open: Date.now() < BREAKER.openUntil, fails: BREAKER.fails, openUntil: BREAKER.openUntil ? new Date(BREAKER.openUntil).toISOString() : null });

async function getJson(u) {
    if (Date.now() < BREAKER.openUntil) throw new SapError('SAP is not answering right now. The app will try again in a few seconds.', 503);
    if (BREAKER.openUntil && !BREAKER.trial) BREAKER.trial = true; // half-open: this read decides
    let res;
    try {
        res = await fetch(u, { headers: { Accept: 'application/json', ...userHeader(), ...authHeaders() }, cache: 'no-store', signal: AbortSignal.timeout(config().timeout) });
    } catch (e) { breakerFail(); throw new SapError(e.name === 'TimeoutError' ? 'SAP did not answer in time.' : 'SAP is not reachable.'); }
    if (res.status >= 500) breakerFail(); else breakerOk();
    if (!res.ok) { const e = await errorText(res); throw new SapError(`SAP: ${e.text}`, res.status === 404 ? 404 : 502, e.details); }
    const body = await res.json().catch(() => null);
    if (!body) throw new SapError('SAP answered with something that is not JSON.');
    return body;
}

// Document, partner and material numbers as SAP shows them (ALPHA out): the CDS sets already return them so,
// the table functions return them padded. Item / schedule-line numbers keep their zeros.
const ALPHA_KEYS = /^(SalesOrder|Delivery|BillingDoc|BillingDocument|AccountingDoc|Customer|SoldTo|ShipTo|Payer|Material|ReferenceDoc|SalesDoc|ReturnOrder)$/;
const clean = (row) => {
    const out = {};
    for (const [k, v] of Object.entries(row || {})) {
        if (k === '__metadata' || (v && typeof v === 'object' && v.__deferred)) continue;
        if (ALPHA_KEYS.test(k) && typeof v === 'string' && /^\d+$/.test(v.trim())) { out[k] = v.trim().replace(/^0+(?=\d)/, ''); continue; }
        const ms = typeof v === 'string' && /^\/Date\((-?\d+)[^)]*\)\/$/.exec(v); // Edm.DateTime of a DATS field -> yyyy-mm-dd
        out[k] = ms ? (Number(ms[1]) > -62135596800000 && Number(ms[1]) !== 253402214400000 ? new Date(Number(ms[1])).toISOString().slice(0, 10) : null) : typeof v === 'string' ? v.trim() : v;
    }
    return out;
};

/** CDS-backed sets: SADL names each one after its view (ZI_MT_<Name>); the app keeps its own <Name>Set names. */
const CDS_SETS = new Set(('FgMat,SalesOrder,Delivery,DeliveryItem,Billing,OpenItem,CustomerLedger,CustomerMonthBalance,InvoiceReturnable,CreditLimit,' +
    'B2bPo,B2bLine,B2bRule,B2bRun,SalesOrgVH,DistChannelVH,DivisionVH,PlantVH,ShippingPointVH,StorageLocationVH,CustomerGroupVH,' +
    'OrderTypeVH,DeliveryPriorityVH,OrderReasonVH,MaterialGroupVH,DeliveryBlockVH,BillingBlockVH,RejectionReasonVH,BillingTypeVH,' +
    'PurchasingDocTypeVH,CustomerVH,ShipToVH,CustomerMaterialVH,MaterialVH,StoItem,StoLane,BatchMrp,FgStock,FgOrderQty,FgReq,StockMove,MatStock').split(','));
const sapSet = (set) => (set.endsWith('Set') && CDS_SETS.has(set.slice(0, -3)) ? `ZI_MT_${set.slice(0, -3)}` : set);

/** All rows of an entity set, client-side paging with $top/$skip (works through the gateway, unlike __next). */
async function readSet(appSet, { where, select, top = 5000, max = 50000, orderby, expand } = {}) {
    if (!NAME_RE.test(appSet)) throw new SapError('Bad entity set', 500);
    const set = sapSet(appSet);
    const rows = [];
    for (let skip = 0; skip < max; skip += top) {
        const d = (await getJson(url(set, { $filter: filterOf(where), $select: select?.filter((f) => NAME_RE.test(f)).join(','), $top: top, $skip: skip || undefined, $orderby: orderby, $expand: expand && NAME_RE.test(expand) ? expand : undefined })))?.d;
        const list = Array.isArray(d?.results) ? d.results : [];
        rows.push(...list.map(clean));
        if (list.length < top) break;
    }
    return rows;
}

// CSRF token per process (gateway signs in itself; the token + cookies are SAP's)
let csrf = null;
async function fetchCsrf() {
    const res = await fetch(url('DocRequestSet', { $top: 0 }), { headers: { 'X-CSRF-Token': 'Fetch', Accept: 'application/json', ...userHeader(), ...authHeaders() }, signal: AbortSignal.timeout(config().timeout) })
        .catch(() => { throw new SapError('SAP is not reachable.'); });
    const token = res.headers.get('x-csrf-token');
    const cookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') : '';
    csrf = { token: token || '', cookies, at: Date.now() };
    return csrf;
}

// Who asked: the signed-in employee (audit in ZMT_DOC_IDEMP and the gateway log). Header-safe characters only.
const userHeader = (user) => ({ 'X-Emami-User': String(user || 'mt-command-centre').replace(/[^\w.@+-]/g, '').slice(0, 80) || 'mt-command-centre' });

async function postDocRequest(body, retried = false, user) {
    if (!csrf || Date.now() - csrf.at > 10 * 60 * 1000) await fetchCsrf();
    let res;
    try {
        res = await fetch(url('DocRequestSet'), {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...userHeader(user), ...(csrf.token ? { 'X-CSRF-Token': csrf.token } : {}), ...(csrf.cookies ? { Cookie: csrf.cookies } : {}), ...authHeaders() },
            body: JSON.stringify(body), signal: AbortSignal.timeout(config().timeout * 3),
        });
    } catch (e) { throw new SapError(e.name === 'TimeoutError' ? 'SAP did not confirm in time - the request id is kept, the next try returns what SAP saved.' : 'SAP is not reachable.', 504); }
    if (res.status === 403 && !retried && /required/i.test(res.headers.get('x-csrf-token') || '')) { csrf = null; return postDocRequest(body, true, user); }
    if (!res.ok) { const e = await errorText(res); throw new SapError(`SAP: ${e.text}`, res.status >= 500 ? 502 : 422, e.details); }
    const d = (await res.json().catch(() => null))?.d;
    let result;
    try { result = JSON.parse(d?.Result || '{}'); } catch { throw new SapError('SAP returned a result that is not valid JSON.'); }
    return result;
}

// ---------------------------------------------------------------- RFC transport (existing Z_SD_O2C_ACTION)

const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const xmlUnescape = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&');

function rfcCall(action, payload, requestId) {
    const c = config();
    if (!c.rfc.base || !c.rfc.user) return Promise.reject(new SapError('The SAP connection is not configured on the server.', 503));
    const body = Buffer.from('<?xml version="1.0" encoding="utf-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:sap-com:document:sap:rfc:functions">'
        + `<soapenv:Body><urn:${c.rfc.fn}><IV_ACTION>${xmlEscape(action)}</IV_ACTION><IV_PAYLOAD>${xmlEscape(JSON.stringify(payload))}</IV_PAYLOAD>`
        + `<IV_REQUESTID>${xmlEscape(String(requestId || '').slice(0, 40))}</IV_REQUESTID></urn:${c.rfc.fn}></soapenv:Body></soapenv:Envelope>`, 'utf8');
    const u = new URL(`${c.rfc.base}/sap/bc/soap/rfc${c.rfc.client ? `?sap-client=${encodeURIComponent(c.rfc.client)}` : ''}`);
    const lib = u.protocol === 'http:' ? http : https;
    return new Promise((resolve, reject) => {
        const req = lib.request(u, { method: 'POST', rejectUnauthorized: c.rfc.verify, timeout: c.timeout * 2, headers: {
            'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `urn:sap-com:document:sap:rfc:functions:${c.rfc.fn}`,
            Authorization: `Basic ${Buffer.from(`${c.rfc.user}:${c.rfc.password}`).toString('base64')}`, 'Content-Length': body.length } }, (res) => {
            const chunks = [];
            res.on('data', (x) => chunks.push(x));
            res.on('end', () => {
                const text = Buffer.concat(chunks).toString('utf8');
                const fault = /<faultstring[^>]*>([\s\S]*?)<\/faultstring>/i.exec(text);
                if (fault) return reject(new SapError(`SAP: ${xmlUnescape(fault[1]).trim()}`));
                if (res.statusCode >= 400) return reject(new SapError(`SAP answered HTTP ${res.statusCode}.`));
                const m = /<EV_RESULT>([\s\S]*?)<\/EV_RESULT>/.exec(text);
                try { resolve(m ? JSON.parse(xmlUnescape(m[1])) : {}); } catch { reject(new SapError('SAP returned a result that is not valid JSON.')); }
            });
        });
        req.on('timeout', () => req.destroy(new Error('timeout')));
        req.on('error', (e) => reject(new SapError(`SAP is not reachable: ${e.message}`)));
        req.end(body);
    });
}

const ymd = (d) => String(d || '').replace(/-/g, '').slice(0, 8);
const msgsOf = (list) => (Array.isArray(list) ? list : []).map((m) => ({ type: m.TYPE || 'I', text: m.MESSAGE || m.TEXT || '' }));

/** Bulk via the existing RFC: one call per document (it has no bulk mode), mapped to the DocRequestSet result shape. */
async function rfcWrite(action, docs, { testRun, requestId }) {
    const results = [];
    for (const [i, d] of docs.entries()) {
        const rid = `${requestId}-${i}`.slice(0, 40);
        if (action === 'CREATE_SO') {
            const r = await rfcCall('CREATE_SO', { HEADER: { KUNNR: d.soldTo, KUNWE: d.shipTo || d.soldTo, VKORG: d.salesOrg, VTWEG: d.distChannel, SPART: d.division, AUART: d.orderType || '',
                BSTKD: d.customerPo || '', BSTDK: ymd(d.customerPoDate), VDATU: ymd(d.requestedDate) }, ITEMS: d.items.map((it, k) => ({ POSNR: String((k + 1) * 10), MATNR: it.material, QTY: it.quantity, UOM: it.uom || '' })),
            TESTRUN: testRun ? 'X' : '' }, rid);
            const messages = msgsOf(r.MESSAGES);
            const ok = testRun ? !messages.some((m) => m.type === 'E' || m.type === 'A') : !!r.VBELN;
            results.push({ ref: d.ref, ok, salesOrder: r.VBELN || r.EXISTING || undefined, replayed: !!r.EXISTING && !r.VBELN, simulated: testRun ? { netValue: Number(r.NET_VALUE) || 0, currency: r.CURRENCY } : undefined, messages });
        } else if (action === 'CREATE_DELIVERY') {
            if (testRun) { results.push({ ref: d.ref, ok: true, messages: [{ type: 'W', text: 'The RFC has no delivery check run; SAP checks on create.' }] }); continue; }
            const r = await rfcCall('CREATE_DELIVERY', { DLV_ITEMS: d.lines.map((l) => ({ VBELN: l.salesOrder, POSNR: l.item, QTY: l.qty })) }, rid);
            const dl = (r.DELIVERIES || [])[0]?.VBELN;
            results.push({ ref: d.ref, ok: !!dl, delivery: dl, messages: msgsOf(r.MESSAGES) });
        } else {
            throw new SapError(`${action} needs the ZMT_O2C_SRV service (DocRequestSet); the existing RFC only creates sales orders and deliveries.`, 501);
        }
    }
    return { results };
}

// ---------------------------------------------------------------- facade

const ACTIONS = ['CREATE_SO', 'CREATE_DELIVERY', 'POST_GI', 'CREATE_BILLING', 'APPLY_ALLOCATION', 'CREATE_MEMO', 'CHANGE_SO', 'REVERSE_GI', 'DELETE_DELIVERY',
    'CANCEL_BILLING', 'BILL_MEMO', 'RECEIVE_RETURN', 'CREATE_STO', 'CHANGE_STO', 'STO_DELIVERY', 'STO_DELETE_DELIVERY', 'STO_GI', 'STO_REVERSE_GI', 'STO_INVOICE', 'STO_RECEIVE',
    'B2B_RUN', 'B2B_SIMULATE', 'B2B_LINE', 'B2B_RULE_SAVE'];

const CHANGE_SO_FIELDS = ['customerPo', 'poValidTo', 'deliveryBlock', 'billingBlock'];

// "Check only" (admin switch, e.g. while testing in production): SAP checks run, nothing is posted. Customer rules
// (B2B_RULE_SAVE) are settings, not documents, and stay allowed. index.js supplies the switch (setCheckOnly).
let checkOnly = async () => false;
const setCheckOnly = (fn) => { checkOnly = typeof fn === 'function' ? fn : async () => false; };
const CHECK_ONLY_FREE = new Set(['B2B_RULE_SAVE', 'B2B_SIMULATE']);

/** Write a batch of documents: { results: [{ ref, ok, <docNo>, messages[] }] }. Never throws for a business error of one document. */
async function write(action, docs, { testRun = false, requestId, user }) {
    if (!ACTIONS.includes(action)) throw new SapError(`Unknown action ${action}`, 400);
    if (!testRun && !CHECK_ONLY_FREE.has(action) && await checkOnly()) {
        throw new SapError('Check only is switched on: SAP checks run, but nothing is posted. An admin can switch it off under Admin.', 409);
    }
    const s = source();
    if (s === 'mock') return action.startsWith('B2B_') ? require('./b2bmock').write(action, docs, { testRun }) : mock.write(action, docs, { testRun });
    const c = config();
    if (c.writes === 'off') throw new SapError('Creating documents in SAP is switched off on this server (MTCC_SAP_WRITES=off).', 503);
    if (c.writes === 'rfc') return rfcWrite(action, docs, { testRun, requestId });
    // CHANGE_SO: ABAP cannot tell a missing field from an empty one, so the header fields sent are listed ('' = remove a block)
    const sent = action === 'CHANGE_SO' ? docs.map((d) => ({ ...d, fields: CHANGE_SO_FIELDS.filter((k) => d[k] !== undefined) })) : docs;
    const res = await postDocRequest({ RequestId: String(requestId).slice(0, 40), Action: action, TestRun: testRun ? 'X' : '', Payload: JSON.stringify({ docs: sent }), Result: '', Status: '' }, false, user);
    return { results: Array.isArray(res.results) ? res.results : [] };
}

// Read entity sets of ZMT_O2C_SRV (property names = CDS aliases, PascalCase) mapped to the app's camelCase shapes.
const SETS = {
    worklist: 'BopWorklistSet', availability: 'AvailabilitySet', orders: 'SalesOrderSet', deliveries: 'DeliverySet', deliveryItems: 'DeliveryItemSet',
    billing: 'BillingSet', openItems: 'OpenItemSet',
};
const camel = (k) => k.charAt(0).toLowerCase() + k.slice(1);
const toApp = (row, numeric = []) => {
    const o = {};
    for (const [k, v] of Object.entries(row)) o[camel(k)] = numeric.includes(k) ? Number(v) || 0 : v === 'X' ? true : v;
    return o;
};

const NUM_WL = ['RequestedQty', 'ConfirmedQty', 'DeliveredQty', 'PickedQty', 'UnitPrice', 'CasePack'];

async function worklist(where = {}) {
    const s = source();
    if (s === 'mock') return mock.worklist();
    if (s === 'rfc') {
        const r = await rfcCall('LIST_BACKORDERS', { VKORG: where.SalesOrganization?.[0] || '', MAX_ROWS: 5000, DATE_FROM: ymd(new Date(Date.now() - 120 * 86400000).toISOString()), DATE_TO: ymd(new Date().toISOString()) }, `wl-${Date.now()}`);
        return (r.ROWS || []).map((x) => ({ salesOrder: x.VBELN, item: x.POSNR, scheduleLine: '0001', soldTo: x.KUNNR, soldToName: x.NAME1, shipTo: x.KUNNR, plant: x.WERKS,
            material: x.MATNR, materialText: x.MAKTX, requestedQty: Number(x.OPEN_QTY) + 0, confirmedQty: Number(x.OPEN_QTY) || 0, deliveredQty: 0, pickedQty: 0,
            requestedDate: /^\d{8}$/.test(x.EDATU) ? `${x.EDATU.slice(0, 4)}-${x.EDATU.slice(4, 6)}-${x.EDATU.slice(6)}` : null, uom: x.VRKME, unitPrice: Number(x.OPEN_QTY) ? Number(x.OPEN_VALUE) / Number(x.OPEN_QTY) : 0,
            deliveryBlock: x.DELIV_BLOCK || '', source: 'SAP', etag: `${x.VBELN}-${x.POSNR}-${x.OPEN_QTY}`, approximate: true }));
    }
    const c = config();
    return (await readSet(SETS.worklist, { where: { SalesOrg: c.salesOrg, DistChannel: c.distChannel, ...where } })).map((r) => toApp(r, NUM_WL));
}

async function availability(plant, material) {
    if (isMock()) return mock.availability(plant, material);
    if (source() === 'rfc') return [];
    return (await readSet(SETS.availability, { where: { Plant: plant, Material: material } })).map((r) => toApp(r, ['Stock', 'Inbound', 'Committed', 'AtpQty']));
}

// ---------------------------------------------------------------- finished goods stock + material ledger (stock.js shapes)


/** Finished goods + scheme stock of one plant: batch rows, open order qty per material, MRP per batch valid today. */
async function fgStock(plant) {
    if (isMock()) return mock.fgStock(plant);
    if (source() === 'rfc') return null;
    const [stock, orders] = await Promise.all([
        readSet('FgStockSet', { where: { Plant: plant }, top: 5000, max: 40000 }),
        readSet('FgOrderQtySet', { where: { Plant: plant }, top: 5000, max: 20000 }),
    ]);
    // MRP: A974 records of the materials in stock that are valid today (NW 7.50 CDS cannot compare with today)
    const today = new Date().toISOString().slice(0, 10);
    const mats = [...new Set(stock.map((r) => r.Material))];
    const chunks = [];
    for (let i = 0; i < mats.length; i += 40) chunks.push(mats.slice(i, i + 40));
    // chunks in parallel, 4 at a time: a depot with 400 materials = 10 short reads, ~3 rounds instead of 10
    const mrps = [];
    for (let i = 0; i < chunks.length; i += 4) {
        const part = await Promise.all(chunks.slice(i, i + 4).map((c) => readSet('BatchMrpSet', { where: { Material: c, ValidTo: { op: 'since', value: today } },
            select: ['Material', 'Batch', 'ConditionType', 'ValidFrom', 'ValidTo', 'Mrp'], top: 5000, max: 20000 }).catch(() => [])));
        for (const p of part) mrps.push(...p);
    }
    return { stock, orders, mrps };
}

/** Open order schedule lines (C) and open delivery items (J) holding stock of a plant + material. */
async function fgHolders(plant, material) {
    if (isMock()) return mock.fgHolders(plant, material);
    if (source() === 'rfc') return null;
    return readSet('FgReqSet', { where: { Plant: plant, Material: material }, top: 2000, max: 10000 });
}

/** Stock today (all stock types) of a plant + material, optionally one storage location / batch. */
async function stockToday(plant, material, { storageLocation, batch } = {}) {
    if (isMock()) return mock.stockToday(plant, material, { storageLocation, batch });
    if (batch) {
        const rows = await readSet('FgStockSet', { where: { Plant: plant, Material: material, Batch: batch, ...(storageLocation ? { StorageLocation: storageLocation } : {}) }, top: 500, max: 2000 });
        return { qty: rows.reduce((a, r) => a + ['Unrestricted', 'QualityInspection', 'Blocked', 'Restricted', 'InTransfer', 'ReturnsBlocked'].reduce((b, f) => b + (Number(r[f]) || 0), 0), 0),
            materialText: rows[0]?.MaterialText || '', uom: rows[0]?.Uom || '', plantName: rows[0]?.PlantName || '' };
    }
    const rows = await readSet('MatStockSet', { where: { Plant: plant, Material: material, ...(storageLocation ? { StorageLocation: storageLocation } : {}) }, top: 500, max: 2000 });
    return { qty: rows.reduce((a, r) => a + ['Unrestricted', 'QualityInspection', 'Blocked', 'Restricted', 'InTransfer', 'ReturnsBlocked'].reduce((b, f) => b + (Number(r[f]) || 0), 0), 0) };
}

/** Emami's own MARA fields of one finished-goods / scheme material (brand, sales brand, SKU group, CRS SKU group...). */
async function fgMat(material) {
    if (isMock()) return mock.fgMat(material);
    const rows = await readSet('FgMatSet', { where: { Material: material }, top: 1, max: 1 });
    const r = rows[0];
    return r ? { materialType: r.MaterialType || '', zBrandCode: r.ZBrandCode || '', zBrand: r.ZBrand || '', salesBrand: r.SalesBrand || '', subBrand: r.SubBrand || '',
        skuGroupCode: r.SkuGroupCode || '', skuGroup: r.SkuGroup || '', skuGroupCodeCrs: r.SkuGroupCodeCrs || '', skuGroupCrs: r.SkuGroupCrs || '', schemeFlag: r.SchemeFlag || '', business: r.Business || '' } : null;
}

/** Material document lines of a plant + material posted on or after `from` (to today), optionally one storage location / batch. */
async function stockMoves(plant, material, from, { storageLocation, batch } = {}) {
    if (isMock()) return mock.stockMoves(plant, material, from, { storageLocation, batch });
    if (source() === 'rfc') return null;
    const rows = await readSet('StockMoveSet', { where: { Plant: plant, Material: material, PostingDate: { op: 'since', value: from },
        ...(storageLocation ? { StorageLocation: storageLocation } : {}), ...(batch ? { Batch: batch } : {}) }, top: 5000, max: 60000 });
    return rows;
}

/** Batches with free stock of one plant/material (BatchStockSet: MCHB + MCH1 HSDAT / VFDAT + MRP characteristic). null = not available (RFC). */
async function batchStock(plant, material) {
    if (isMock()) return mock.batchStock(plant, material);
    if (source() === 'rfc') return null;
    return (await readSet('BatchStockSet', { where: { Plant: plant, Material: material }, top: 500, max: 2000 })).map((r) => ({
        batch: r.Batch, plant: r.Plant, material: r.Material, qty: Number(r.FreeQty) || 0, mfgDate: r.ManufactureDate || null, expiryDate: r.ShelfLifeExpirationDate || null,
        mrp: Number(r.Mrp) || null, batchStatus: r.StockStatus || 'UNRESTRICTED', storageLocation: r.StorageLocation, manufacturingPlant: r.ManufacturingPlant || '' }));
}
async function lastShipped(soldTo, material) {
    if (isMock()) return mock.lastShipped(soldTo, material);
    if (source() === 'rfc') return null;
    const r = (await readSet('LastShippedBatchSet', { where: { SoldTo: soldTo, Material: material }, top: 1, max: 1 }))[0];
    return r?.ManufactureDate || null;
}

async function list(kind, where = {}) {
    const s = source();
    if (s === 'mock') return ({ orders: mock.orders, deliveries: mock.deliveries, billing: mock.billing, openItems: mock.openItems })[kind]();
    if (s === 'rfc') {
        const action = { orders: 'LIST_ORDERS', deliveries: 'LIST_DELIVERIES', billing: 'LIST_INVOICES', openItems: 'LIST_OPEN_ITEMS' }[kind];
        const r = await rfcCall(action, { MAX_ROWS: 2000, DATE_FROM: ymd(new Date(Date.now() - 90 * 86400000).toISOString()), DATE_TO: ymd(new Date().toISOString()) }, `${kind}-${Date.now()}`);
        return (r.ROWS || []).map((x) => { const o = {}; for (const [k, v] of Object.entries(x)) o[k.toLowerCase()] = v; return o; });
    }
    // Rolling windows (the NW 7.50 views carry no system date; the filter is pushed down to the database).
    const since = (days) => ({ op: 'since', value: new Date(Date.now() - days * 86400000).toISOString().slice(0, 10) });
    // Only the MT sales area (MTCC_SALES_ORG / MTCC_DIST_CHANNEL / MTCC_DIVISION), filtered in the database.
    const c = config();
    const area = { SalesOrg: c.salesOrg, DistChannel: c.distChannel };
    if (kind === 'orders') return shapeOrders(await readSet(SETS.orders, { where: { CreatedOn: since(120), ...area, ...where } }));
    if (kind === 'deliveries') {
        // LIKP has no channel: heads by sales org, items by sales org + channel; a delivery without MT items is dropped
        const [heads, items] = await Promise.all([readSet(SETS.deliveries, { where: { CreatedOn: since(60), SalesOrg: c.salesOrg, ...where } }),
            readSet(SETS.deliveryItems, { where: { CreatedOn: since(60), ...area, ...where } })]);
        const withItems = new Set(items.map((i) => i.Delivery));
        return shapeDeliveries(heads.filter((h) => withItems.has(h.Delivery)), items);
    }
    if (kind === 'billing') return shapeBilling(await readSet(SETS.billing, { where: { BillingDate: since(120), ...area, ...where } }));
    return (await readSet(SETS[kind], { where: { ...area, Division: c.division, ...where } })).map(openItem);
}

/**
 * Service level per order, as the retailer measures it against its PO: every line counts, also the ones we rejected
 * (no MRP stock, not fresh, price ...). Only reasons that are not a supply miss are left out (duplicate order).
 *   case fill = cases delivered / cases on the PO;  line fill = lines delivered in full / lines on the PO
 */
const NOT_A_MISS = new Set(['Z4']);
const SERVICE0 = () => ({ poQty: 0, lines: 0, linesInFull: 0, rejectedLines: 0 });
function serviceLine(o, ordered, delivered, rejection) {
    if (rejection && NOT_A_MISS.has(rejection)) return;
    o.lines++; o.poQty += Number(ordered) || 0;
    if (rejection) { o.rejectedLines++; return; }
    if ((Number(ordered) || 0) > 0 && (Number(delivered) || 0) >= Number(ordered) - 1e-9) o.linesInFull++;
}

/** Open item: due date = baseline date + payment days (ZFBDT + ZBD1T; computed here, NW 7.50 CDS cannot). */
const addDays = (ymd, days) => (ymd ? new Date(Date.parse(`${ymd}T00:00:00Z`) + (Number(days) || 0) * 86400000).toISOString().slice(0, 10) : null);
function openItem(r) {
    const o = toApp(r, NUM);
    if (o.dueDate === undefined) o.dueDate = addDays(o.baselineDate, o.paymentDays);
    return o;
}

// The list sets are item-level CDS views (no string aggregation in CDS on 7.50): grouped here into the app's shapes.
const NUM = ['NetValue', 'Tax', 'Amount', 'OrderedQty', 'ConfirmedQty', 'DeliveredQty', 'Qty', 'Mrp'];
function shapeOrders(rows) {
    const by = new Map();
    for (const r of rows.map((x) => toApp(x, NUM))) {
        const o = by.get(r.salesOrder) || by.set(r.salesOrder, { ...r, netValue: 0, orderedQty: 0, confirmedQty: 0, deliveredQty: 0, plants: [], ...SERVICE0() }).get(r.salesOrder);
        serviceLine(o, r.orderedQty, r.deliveredQty, r.rejection);
        if (r.rejection) continue; // rejected items: counted for service level only, never in values or open quantities
        o.netValue += r.netValue; o.orderedQty += r.orderedQty; o.confirmedQty += r.confirmedQty; o.deliveredQty += r.deliveredQty;
        if (r.plant && !o.plants.includes(r.plant)) o.plants.push(r.plant);
    }
    return [...by.values()].map(({ item, plant, rejection, ...o }) => ({ ...o, // eslint-disable-line no-unused-vars
        status: o.deliveredQty >= o.orderedQty ? 'DELIVERED' : o.deliveredQty > 0 ? 'PARTIAL' : o.confirmedQty >= o.orderedQty ? 'CONFIRMED' : o.confirmedQty > 0 ? 'PART_CONFIRMED' : 'UNCONFIRMED' }));
}
function shapeDeliveries(heads, items) {
    const byDl = new Map();
    for (const i of items.map((x) => toApp(x, NUM))) (byDl.get(i.delivery) || byDl.set(i.delivery, []).get(i.delivery)).push(i);
    return heads.map((h) => toApp(h, NUM)).map((h) => ({ ...h, goodsIssued: !!h.goodsIssued, billed: !!h.billed, items: (byDl.get(h.delivery) || []).map(({ delivery, ...i }) => i) })); // eslint-disable-line no-unused-vars
}
function shapeBilling(rows) {
    const by = new Map();
    for (const r of rows.map((x) => toApp(x, NUM))) {
        const b = by.get(r.billingDoc) || by.set(r.billingDoc, { ...r, netValue: 0, tax: 0, deliveries: [], salesOrders: [] }).get(r.billingDoc);
        b.netValue += r.netValue; b.tax += r.tax;
        if (r.delivery && !b.deliveries.includes(r.delivery)) b.deliveries.push(r.delivery);
        if (r.salesOrder && !b.salesOrders.includes(r.salesOrder)) b.salesOrders.push(r.salesOrder);
    }
    return [...by.values()].map(({ item, delivery, salesOrder, ...b }) => b); // eslint-disable-line no-unused-vars
}

async function docFlow(doc) {
    if (isMock()) return mock.docFlow(doc);
    if (source() === 'rfc') return null;
    // order (or the order behind a delivery / invoice) -> its deliveries, invoices and accounting, each read filtered by key
    let so = doc;
    const viaDl = await readSet(SETS.deliveryItems, { where: { Delivery: doc }, top: 1, max: 1 });
    if (viaDl[0]) so = viaDl[0].SalesOrder;
    else {
        const viaBill = await readSet(SETS.billing, { where: { BillingDoc: doc }, top: 1, max: 1 });
        if (viaBill[0]) so = viaBill[0].SalesOrder;
    }
    const orderRows = await readSet(SETS.orders, { where: { SalesOrder: so }, max: 1000 });
    if (!orderRows.length) return null;
    const [dlItems, billRows] = await Promise.all([readSet(SETS.deliveryItems, { where: { SalesOrder: so }, max: 2000 }), readSet(SETS.billing, { where: { SalesOrder: so }, max: 2000 })]);
    const dlNos = [...new Set(dlItems.map((i) => i.Delivery))].slice(0, 50);
    const heads = dlNos.length ? await readSet(SETS.deliveries, { where: { Delivery: dlNos }, max: 50 }) : [];
    const billing = shapeBilling(billRows);
    const open = billing.length ? (await readSet(SETS.openItems, { where: { SalesOrg: config().salesOrg, DistChannel: config().distChannel, Division: config().division, BillingDoc: billing.map((b) => b.billingDoc).slice(0, 50) }, max: 500 })).map((r) => toApp(r, NUM)) : [];
    return {
        order: shapeOrders(orderRows)[0],
        items: orderRows.map((r) => toApp(r, NUM)).map((r) => ({ item: r.item, material: r.material, materialText: r.materialText, plant: r.plant, qty: r.orderedQty, confirmedQty: r.confirmedQty, deliveredQty: r.deliveredQty, uom: r.uom, rejection: r.rejection || '' })),
        deliveries: shapeDeliveries(heads, dlItems), billing,
        accounting: billing.filter((b) => b.accountingDoc).map((b) => { const o = open.find((x) => x.billingDoc === b.billingDoc);
            return { document: b.accountingDoc, billingDoc: b.billingDoc, amount: o ? o.amount : b.netValue + b.tax, cleared: !o, clearingDoc: null }; }),
    };
}


// ---------------------------------------------------------------- stock transport orders + single-document display (unified ZMT_O2C_SRV)

// STO from ZMT_O2C_SRV: StoItemSet (ZI_MT_StoItem) and StoLaneSet (ZI_MT_StoLane). On by default since 2026-12-23;
// MTCC_STO_IN_SAP=off switches them off again (empty list, never a broken page). MTCC_STO_DAYS = how far back to read (default 120).
const STO_IN_SAP = () => String(process.env.MTCC_STO_IN_SAP || 'on').trim().toLowerCase() !== 'off';
const stoDays = () => Math.min(730, Math.max(15, Number.parseInt(process.env.MTCC_STO_DAYS || '', 10) || 120));
async function stoLanes() {
    if (isMock()) return mock.lanes();
    if (source() === 'rfc') return [];
    if (!STO_IN_SAP()) return [];
    return STO.shapeLanes(await readSet('StoLaneSet', { top: 5000, max: 20000 }));
}
async function stos() {
    if (isMock()) return mock.stos();
    if (source() === 'rfc') return [];
    if (!STO_IN_SAP()) return [];
    const from = new Date(Date.now() - stoDays() * 86400000).toISOString().slice(0, 10);
    const rows = await readSet('StoItemSet', { where: { CreatedOn: { op: 'since', value: from } }, top: 5000, max: 40000 });
    return STO.shapeStos(rows, new Date().toISOString().slice(0, 10));
}
/** Proposals need ATP per plant (computed in the app from the worklist); in SAP mode they come from the same lists. */
async function stoProposals() {
    if (isMock()) return mock.stoProposals();
    return [];
}
/** One document with items: kind = salesDocument | delivery | billing. */
async function document(kind, no) {
    if (isMock()) return ({ salesDocument: mock.salesDocument, delivery: mock.deliveryDocument, billing: mock.billingDocument })[kind](no);
    if (source() === 'rfc') return null;
    // Built from the same item-level CDS sets as the lists, read by document number (key filter, pushed to the database).
    if (kind === 'delivery') {
        const [heads, items] = await Promise.all([readSet(SETS.deliveries, { where: { Delivery: no }, top: 1, max: 1 }), readSet(SETS.deliveryItems, { where: { Delivery: no }, max: 2000 })]);
        const d = shapeDeliveries(heads, items)[0];
        if (!d) return null;
        return { ...d, totalQty: d.items.reduce((a, i) => a + (Number(i.qty) || 0), 0), salesOrders: [...new Set(d.items.map((i) => i.salesOrder).filter(Boolean))],
            status: d.billed ? 'BILLED' : d.goodsIssued ? 'GOODS_ISSUED' : 'PICKED' };
    }
    if (kind === 'billing') {
        const rows = await readSet(SETS.billing, { where: { BillingDoc: no }, max: 2000 });
        const b = shapeBilling(rows)[0];
        return b ? { ...b, items: rows.map((r) => toApp(r, NUM)) } : null;
    }
    const flow = await docFlow(no);
    if (!flow?.order || flow.order.salesOrder !== no) return null; // sales orders (VBTYP C); memo / return requests are not in ZI_MT_SalesOrder
    return { ...flow.order, category: 'ORDER', items: flow.items.map((i) => ({ ...i, openQty: i.rejection ? 0 : Math.max(0, (i.qty || 0) - (i.deliveredQty || 0)) })),
        deliveries: flow.deliveries.map((d) => ({ delivery: d.delivery, createdOn: d.createdOn, goodsIssued: d.goodsIssued, billed: d.billed })),
        invoices: flow.billing.map((x) => ({ billingDoc: x.billingDoc, billingDate: x.billingDate, netValue: x.netValue, cancelled: !!x.cancelled })) };
}

/**
 * What can still be returned on an invoice (return with reference to the billing document).
 * SAP: InvoiceReturnableSet over ZI_MT_InvoiceReturnable (VBRP minus return items VBAP with VGBEL = invoice, VBTYP H).
 */
async function returnable(no) {
    if (isMock()) return mock.returnable(no);
    if (source() === 'rfc') return null;
    const rows = await readSet('InvoiceReturnableSet', { where: { BillingDocument: no }, top: 500, max: 500 });
    if (!rows.length) return null;
    const h = rows[0];
    const lines = rows.map((r) => {
        const inv = Number(r.InvoicedQty) || 0, back = Number(r.ReturnedQty) || 0;
        return { refItem: r.RefItem, material: String(r.Material || '').replace(/^0+(?=\d)/, ''), materialText: r.MaterialText, plant: r.Plant, batch: r.Batch || '', expiryDate: null,
            uom: r.Uom, invoicedQty: inv, returnedQty: back, returnableQty: Math.max(0, inv - back), unitPrice: Number(r.UnitPrice) || 0 };
    });
    const ms = /Date\((\d+)/.exec(String(h.BillingDate || ''));
    const billingDate = ms ? new Date(Number(ms[1])).toISOString().slice(0, 10) : String(h.BillingDate || '').slice(0, 10);
    const by = mock.gstCreditNoteBy(String(billingDate).slice(0, 10));
    const cancelled = !!h.Cancelled;
    return { billingDoc: no, billingType: h.BillingType, billingDate, soldTo: String(h.SoldTo || '').replace(/^0+(?=\d)/, ''), soldToName: h.SoldToName || '', salesOrg: h.SalesOrg,
        distChannel: h.DistChannel, division: h.Division, customerPo: h.CustomerPo || '', gstCreditNoteBy: by, gstLate: new Date().toISOString().slice(0, 10) > by,
        blocked: cancelled ? `Invoice ${no} is cancelled - nothing to return against` : !lines.some((l) => l.returnableQty > 0) ? `Everything on invoice ${no} has already been returned` : '', lines };
}

/**
 * Customer ledger lines for a period + opening balance. SAP: CustomerLedgerSet over ZI_MT_CustomerLedger (BSID open +
 * BSAD cleared line items, signed by SHKZG) and CustomerMonthBalanceSet (ZI_MT_CustomerMonthBalance: per posting month),
 * so the opening balance is months before `from` plus the days of `from`'s own month - never a scan of all history.
 */
async function ledger(customer, from, to) {
    if (isMock()) return mock.ledger(customer, from, to);
    if (source() === 'rfc') return null;
    const kunnr = /^\d+$/.test(customer) ? customer.padStart(10, '0') : customer;
    const ymd8 = (d) => d.replace(/-/g, '');
    const monthStart = `${from.slice(0, 8)}01`;
    const prevDay = new Date(Date.parse(`${from}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
    const [rows, months, head] = await Promise.all([
        readSet('CustomerLedgerSet', { where: { Customer: kunnr, PostingDay: { op: 'between', from: ymd8(from), to: ymd8(to) } }, top: 5000, max: 20000 }),
        readSet('CustomerMonthBalanceSet', { where: { Customer: kunnr, PostingMonth: { op: 'lt', value: ymd8(from).slice(0, 6) } }, top: 1000, max: 5000 }),
        from > monthStart ? readSet('CustomerLedgerSet', { where: { Customer: kunnr, PostingDay: { op: 'between', from: ymd8(monthStart), to: ymd8(prevDay) } }, top: 5000, max: 20000 }) : [],
    ]);
    const day = (v) => (/^\d{8}$/.test(String(v || '')) ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6)}` : null);
    const TEXT = { RV: 'Invoice', DR: 'Debit note', DG: 'Credit note', DZ: 'Payment received', AB: 'Clearing', SA: 'Journal entry' };
    const lines = rows.map((r) => {
        const amount = Number(r.Amount) || 0;
        return { postingDate: day(r.PostingDay), docType: r.DocType, typeText: r.DocType === 'RV' && amount < 0 ? 'Credit note' : TEXT[r.DocType] || r.DocType,
            document: r.AccountingDoc, billingDoc: r.BillingDoc || '', reference: r.Reference || '', amount, dueDate: r.DueDay ? day(r.DueDay) : addDays(day(r.BaselineDay), r.PaymentDays),
            clearingDoc: r.ClearingDoc || null, clearingDate: day(r.ClearingDay), open: !r.ClearingDoc };
    });
    const opening = months.reduce((a, m) => a + (Number(m.Amount) || 0), 0) + head.reduce((a, r) => a + (Number(r.Amount) || 0), 0);
    if (!lines.length && !months.length && !head.length) return null;
    return { customer, customerName: rows[0]?.CustomerName || months[0]?.CustomerName || '', currency: rows[0]?.Currency || 'INR', opening, lines };
}

// ---------------------------------------------------------------- retailer PO conversion (ZB2B staging, engine ZCL_MT_B2B_SO_ENGINE)

/** B2bPoSet (header) + B2bLineSet (line with the engine's last result as JSON in ResultJson) -> the app's PO shape. */
/** Open retailer POs (status blank / R / O) or any entered in the last 45 days. */
/** Open POs (status '' / R / O) plus those that arrived in the last `days` days; days 0 = every PO. */
const b2bWindow = (statusField, days = 45) => (days > 0
    ? { $or: [{ [statusField]: { op: 'oneOf', value: ['', 'R', 'O'] } }, { EntryDate: { op: 'since', value: new Date(Date.now() - days * 86400000).toISOString().slice(0, 10) } }] }
    : {});
/** Header fields a PO must carry before SAP can make an order of it (an EDI file that failed mapping leaves them blank). */
const B2B_REQUIRED = [['salesOrg', 'sales organisation'], ['channel', 'distribution channel'], ['division', 'division'], ['soldTo', 'sold-to party'], ['shipTo', 'ship-to party']];
const withMissing = (p) => ({ ...p, missing: B2B_REQUIRED.filter(([k]) => !String(p[k] || '').trim()).map(([, label]) => label) });
async function b2bPos({ days = 45 } = {}) {
    if (isMock()) return require('./b2bmock').pos().map(withMissing);
    if (source() === 'rfc') return [];
    const [heads, lines] = await Promise.all([readSet('B2bPoSet', { where: b2bWindow('Status', days), top: 2000, max: 5000 }), readSet('B2bLineSet', { where: b2bWindow('HeaderStatus', days), top: 5000, max: 20000 })]);
    const parse = (v) => { try { return v ? JSON.parse(v) : null; } catch { return null; } };
    const byPo = new Map();
    for (const l of lines) {
        const arr = byPo.get(l.PoNo) || [];
        arr.push({ poItem: l.PoItem, article: l.ArticleCode, ean: l.Ean, description: l.ArticleDesc, material: l.Material, materialText: l.MaterialText || '', plant: l.Plant, qty: Number(l.Qty) || 0,
            uom: l.Uom, mrp: Number(l.Mrp) || 0, netValue: Number(l.NetValue) || 0, status: l.Status, remarks: l.Remarks, salesItem: l.SalesItem, result: require('./b2b').normResult(parse(l.ResultJson)), resolution: parse(l.ResolutionJson),
            mrpRecord: Number(l.PoMrpRecord) ? { mrp: Number(l.PoMrpRecord) } : null, orderItem: l.SalesItem ? { material: l.OrderMaterial, rejection: l.OrderRejection, qty: Number(l.OrderQty) || 0, confirmed: Number(l.OrderConfirmed) || 0, inDelivery: l.InDelivery === 'X', zdo5: Number(l.Zdo5) || 0 } : null });
        byPo.set(l.PoNo, arr);
    }
    return heads.map((h) => ({ poNo: h.PoNo, source: h.SourceData, docType: h.DocType, salesOrg: h.SalesOrg, channel: h.DistrChannel, division: h.Division, soldTo: h.SoldTo, soldToName: h.SoldToName,
        shipTo: h.ShipTo, shipToName: h.ShipToName, poDate: h.PoDate, validTo: h.ValidTo, documentName: h.DocumentName, status: h.Status, remarks: h.Remarks, salesOrder: h.SalesDocNo,
        entryAt: h.EntryAt, processedAt: h.ProcessedAt || null, processedBy: h.ProcessedBy || '', rule: parse(h.RuleJson), cust: { freshness: Number(h.Freshness) || 0, transitDays: Number(h.TransitDays) || 0 },
        lines: byPo.get(h.PoNo) || [] })).map(withMissing);
}
async function b2bSubstitutes(poNo, poItem) {
    if (isMock()) return require('./b2bmock').substitutes(poNo, poItem);
    return (await readSet('B2bSubstituteSet', { where: { PoNo: poNo, PoItem: poItem }, top: 50, max: 50 })).map((r) => ({ material: r.Material, text: r.MaterialText, crs: r.Crs, level: r.Level,
        freshQty: Number(r.FreshQty) || 0, enough: r.Enough === 'X', batch: r.Batch, mrp: Number(r.Mrp) || null, remainingPct: Number(r.RemainingPct) || null }));
}
async function b2bRules() {
    if (isMock()) return require('./b2bmock').rules();
    // B2bRuleSet lists every rule of every MT customer (NW 7.50 views carry no system date): keep the rule valid today;
    // a customer with none gets one default row (MRP check on, Emami price final).
    const today = new Date().toISOString().slice(0, 10);
    const iso = (v) => { const t = String(v || ''); return /^\d{8}$/.test(t) ? `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6)}` : t.slice(0, 10) || null; };
    const rows = (await readSet('B2bRuleSet', { top: 2000, max: 5000 })).map((r) => ({ soldTo: r.SoldTo, soldToName: r.SoldToName, hasRule: r.HasRule === 'X', channel: r.DistrChannel, mrpCheck: r.MrpCheck === 'X',
        priceMode: r.PriceMode || 'E', tolPerPc: Number(r.TolPerPc) || 0, poInclGst: r.PoInclGst === 'X', validFrom: iso(r.ValidFrom), validTo: iso(r.ValidTo), freshness: Number(r.Freshness) || null,
        transitDays: Number(r.TransitDays) || null, changedBy: r.ChangedBy, changedOn: r.ChangedOn }));
    const valid = (x) => x.hasRule && (!x.validFrom || x.validFrom <= today) && (!x.validTo || x.validTo >= today);
    const out = rows.filter(valid);
    const withRule = new Set(out.map((x) => x.soldTo));
    const seen = new Set();
    for (const x of rows) {
        if (withRule.has(x.soldTo) || seen.has(x.soldTo)) continue;
        seen.add(x.soldTo);
        out.push({ ...x, hasRule: false, channel: '', mrpCheck: true, priceMode: 'E', tolPerPc: 0, poInclGst: false, validFrom: null, validTo: null, changedBy: '', changedOn: null });
    }
    return out;
}
async function b2bRuns() {
    if (isMock()) return require('./b2bmock').runs();
    return (await readSet('B2bRunSet', { top: 50, max: 50, orderby: 'StartedAt desc' })).map((r) => ({ at: r.StartedAt, by: r.StartedBy, pos: Number(r.Pos) || 0, created: Number(r.Created) || 0, partial: Number(r.PartialOrders) || 0, errors: Number(r.Errors) || 0 }));
}

/** Credit limit of a customer (CreditLimitSet = ZI_MT_CreditLimit over KNKK; credit control area from the sales org). */
async function creditLimit(customer) {
    if (isMock()) return mock.creditLimit(customer);
    if (source() === 'rfc') return null;
    const kunnr = /^\d+$/.test(customer) ? customer.padStart(10, '0') : customer;
    const rows = await readSet('CreditLimitSet', { where: { Customer: kunnr }, top: 20 });
    const r = rows.sort((a, b) => (Number(b.CreditLimit) || 0) - (Number(a.CreditLimit) || 0))[0];
    return r ? { limit: Number(r.CreditLimit) || 0, currency: r.Currency || 'INR', area: r.CreditArea || '', riskCategory: r.RiskCategory || '', blocked: r.Blocked === 'X' || r.Blocked === true } : null;
}

module.exports = { setCheckOnly, fgMat, breakerState, _resetBreaker: breakerOk, fgStock, fgHolders, stockToday, stockMoves, sapSet, clean, creditLimit, ledger, returnable, SERVICE0, serviceLine, b2bPos, b2bSubstitutes, b2bRules, b2bRuns, stoLanes, stos, stoProposals, document, shapeOrders, shapeDeliveries, shapeBilling, batchStock, lastShipped, source, isMock, systemLabel, config, write, worklist, availability, list, docFlow, readSet, filterOf, SapError, ACTIONS, rfcWrite, rfcCall, postDocRequest, _setCsrf: (v) => { csrf = v; } };
