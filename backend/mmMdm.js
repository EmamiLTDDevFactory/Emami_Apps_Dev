/*
   Material master requests (embedded-apps/mm-mdm) -> SAP Gateway service ZMM_MDM_SRV, server side. Mounted at
   /api/me/mm-mdm (rides the existing nginx /api/me rule). The app is a static export, so these routes are its "BFF":

     GET  /health                      { ok, system } | 502
     GET  /session                     user, department, roles (SAP GetSession)
     GET  /requests?scope&status&materialType&text        list      POST /requests   start a request
     GET  /requests/:id   PUT /requests/:id (save draft)  DELETE /requests/:id (delete draft)
     POST /requests/:id/{validate|submit|approve|sendback|reject|forward}
     GET  /bom/search?usage&plant&material&bomNumber&validFrom&validTo   Bill of materials: BOMSearchSet(six keys)?$expand=NAV_SearchToList -> rows
     GET  /bom/create?usage&material&plant   Create the BOM: CreateSelSet(Usage,Material,Plant) -> { ok, type (MsgType), message, alternative }
     GET  /bom/f4/{material|plant|usage|bomno|uom|itemcat|component|costrel|sparepart|storloc}?plant&usage&material   F4 lists of the BOM service (MaterialF4Set, PlantF4Set, UsageF4Set, BomNoF4Set) -> [{ key, text }]
     GET  /fieldcontrol?type&level     GET /valuehelp/:name?...     POST /duplicates   POST /description   GET /hsn?text

   Every call needs a hub session (Bearer token, same check as the rest of /api/me) and a Material master grant in Manage
   Access. No business rule lives here or in the browser: validation, field control, workflow and posting are decided by
   SAP; this file only maps the screen model to the OData service (embedded-apps/mm-mdm/odata/service-contract.md).
   The client never sends status, routing keys, initiator or work item: they are read-only on the SAP side and are never
   written from here. Logs: user, route, timing - never payload values or credentials.
*/
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { JWT_SECRET } = require('./sessionAuth');
const sap = require('./mmMdmSap');
const phRoutes = require('./mmMdmPh');
const FORM = require('./mmMdmFields.json');
const NUMERIC = require('./mmMdmNumeric.json');   // numeric properties per entity (from the service metadata)

const APP_ID = 'mm-mdm';
const router = express.Router();

// ------------------------------------------------------------------ names of the OData service (contract.ts of the app)
const SET = { request: 'RequestSet', viewSelection: 'ViewSelectionSet' };
const ENTITY_SETS = {
    Material: { set: 'MaterialSet', keys: ['TransId'], multi: false },
    Description: { set: 'DescriptionSet', keys: ['TransId'], multi: false },
    Plant: { set: 'PlantSet', keys: ['TransId'], multi: false },
    SalesOrg: { set: 'SalesOrgSet', keys: ['TransId'], multi: false },
    Valuation: { set: 'ValuationSet', keys: ['TransId'], multi: false },
    StorageLocation: { set: 'StorageLocationSet', keys: ['TransId'], multi: false },
    WarehouseData: { set: 'WarehouseDataSet', keys: ['TransId'], multi: false },
    StorageTypeData: { set: 'StorageTypeDataSet', keys: ['TransId'], multi: false },
    EanData: { set: 'EanDataSet', keys: ['TransId'], multi: false },
    ForecastParameter: { set: 'ForecastParameterSet', keys: ['TransId'], multi: false },
    UnitOfMeasure: { set: 'UnitOfMeasureSet', keys: ['TransId', 'Meinh'], multi: true },
    TaxClassification: { set: 'TaxClassificationSet', keys: ['TransId', 'Aland'], multi: true },
    SalesTaxData: { set: 'SalesTaxDataSet', keys: ['TransId', 'SrNo'], multi: true },
    InspectionType: { set: 'InspectionTypeSet', keys: ['TransId', 'SerialNo'], multi: true },
    ClassCharacteristic: { set: 'ClassCharacteristicSet', keys: ['TransId', 'SrNo'], multi: true },
    ProductionVersion: { set: 'ProductionVersionSet', keys: ['TransId', 'Slno'], multi: true },
    ConsumptionData: { set: 'ConsumptionDataSet', keys: ['TransId', 'Priod'], multi: true },
    LongText: { set: 'LongTextSet', keys: ['TransId', 'Matnr', 'Fid'], multi: true },
};
const FN = { startChange: 'StartChange', startExtension: 'StartExtension', startRequest: 'StartRequest', validate: 'Validate', saveDraft: 'SaveDraft', submit: 'Submit', approve: 'Approve', sendBack: 'SendBack', reject: 'Reject', forward: 'Forward', deleteDraft: 'DeleteDraft', checkDuplicate: 'CheckDuplicate', buildDescription: 'BuildDescription', relatedHsn: 'GetRelatedHsn', fieldControl: 'GetFieldControl', session: 'GetSession' };
const VALUE_HELP_SETS = { MTART: 'MaterialTypeVhSet', MGRP: 'MainGroupSet', SGRP: 'SubGroupSet', SSGR: 'SubSubGroupSet' };
const GENERIC_VALUE_HELP = 'GenericValueHelpSet';
const STATUS_TEXT = { '00': 'Saved as draft', '01': 'Requested', '02': 'In progress', '03': 'Completed', '04': 'Sent back', '05': 'Rejected' };
// ---- attachments and comments (OData: AttachmentSet media resource, CommentSet; SAP implements them, see odata/service-contract.md)
/** Transport guards of the BFF. SAP decides what it accepts in the end. */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_COMMENT_LENGTH = 1000;
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'png', 'jpg', 'jpeg', 'gif', 'msg', 'eml', 'zip'];
const WORKFLOW = { approve: FN.approve, sendback: FN.sendBack, reject: FN.reject, forward: FN.forward };

// ------------------------------------------------------------------ name and value conversion
const toProp = (name) => name.toLowerCase().split('_').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('');
const toName = (prop) => prop.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
const isDate = (entity, name) => (FORM.fields[`${entity}.${name}`] || {}).type === 'DATS';

const sapDate = (v) => {
    const m = typeof v === 'string' ? /\/Date\((-?\d+)/.exec(v) : null;
    return m ? new Date(Number(m[1])).toISOString().slice(0, 10) : '';
};
const toSapDate = (v) => `/Date(${Date.parse(`${v}T00:00:00Z`)})/`;

function fromOData(entity, o) {
    const row = {};
    for (const [prop, v] of Object.entries(o)) {
        if (prop === '__metadata' || prop === 'TransId' || (v && typeof v === 'object' && '__deferred' in v)) continue;
        const name = toName(prop);
        row[name] = isDate(entity, name) ? sapDate(v) : unitFromSap(name, v);
    }
    return row;
}

function toOData(entity, row) {
    const o = {};
    for (const [name, v] of Object.entries(row)) {
        if (name === 'TRANSID') continue;
        const nk = (NUMERIC[entity] || {})[toProp(name)];
        // a cleared number is 0 for SAP ('' is an invalid value for a decimal / integer property: "Property 'Vrvez' ... has invalid value ''")
        if (nk && (v === '' || v === null || v === undefined)) { o[toProp(name)] = nk === 'dec' ? '0' : 0; continue; }
        o[toProp(name)] = isDate(entity, name) ? (typeof v === 'string' && v ? toSapDate(v) : null) : unitToSap(name, v);   // an empty date is null: SAP rejects ''
    }
    return o;
}

// The Gateway converts every unit property (sap:semantics="unit-of-measure") to the ISO code on the way out (PC -> PCE) and expects the
// ISO code on the way in. The screens work with the SAP unit (PC, KAR, G), so the unit fields are converted here, both ways, with the
// ISO table of SAP (T006). Without it a unit typed as PC was not understood by the Gateway and the field stayed empty.
const UNIT_FIELDS = new Set(['AUSME', 'BEZME', 'BSTME', 'ERGEI', 'ERVOE', 'FRTME', 'GEWEI', 'LHME1', 'LHME2', 'LHME3', 'LVSME', 'LZEIH', 'MEABM', 'MEINH', 'MEINS', 'MESUB', 'SCHME', 'VOLEH', 'VPBME', 'VRKME']);
let unitMaps = null;
let unitLoad = null;
async function loadUnits(c) {
    if (unitMaps) return unitMaps;
    if (!unitLoad) {
        unitLoad = sap.odata.get(c, `${GENERIC_VALUE_HELP}?$filter=${encodeURIComponent("Name eq 'UNITISO'")}`).then((json) => {
            const toIso = new Map();
            const toInt = new Map();
            for (const o of sap.results(json)) { const k = String(o.Key ?? ''); const iso = String(o.Text ?? ''); if (k && iso) { toIso.set(k, iso); if (!toInt.has(iso)) toInt.set(iso, k); } }
            if (toIso.size) unitMaps = { toIso, toInt };
            return unitMaps;
        }).catch((e) => { console.error('[mm-mdm] unit ISO table not read:', e.message); return null; }).finally(() => { unitLoad = null; });
    }
    return unitLoad;
}
const unitFromSap = (name, v) => (UNIT_FIELDS.has(name) && unitMaps && typeof v === 'string' && v ? (unitMaps.toInt.get(v) ?? v) : v);
const unitToSap = (name, v) => (UNIT_FIELDS.has(name) && unitMaps && typeof v === 'string' && v ? (unitMaps.toIso.get(v) ?? v) : v);

const enc = (s) => `'${String(s).replace(/'/g, "''")}'`;
function key(entity, transId, row) {
    const cfg = ENTITY_SETS[entity];
    const parts = cfg.keys.map((k) => (k === 'TransId' ? `TransId=${enc(transId)}` : `${k}=${enc(unitToSap(toName(k), (row && row[toName(k)]) ?? ''))}`));
    return `${cfg.set}(${parts.join(',')})`;
}

function header(o, extra = {}) {
    const st = String(o.Status ?? '00');
    return {
        transId: String(o.TransId ?? ''), appId: String(o.AppId ?? ''), objValue: String(o.ObjValue ?? ''), status: st, statusText: STATUS_TEXT[st] ?? st,
        initiator: String(o.Initiator ?? ''), startDate: sapDate(o.StartDate), endDate: sapDate(o.EndDate), workItemId: String(o.WorkItemId ?? ''), isDuplicate: Boolean(o.IsDuplicate),
        genType: String(o.GenType ?? ''), genField: String(o.GenField ?? ''), genField2: String(o.GenField2 ?? ''), genField3: String(o.GenField3 ?? ''),
        materialType: extra.materialType ?? String(o.MaterialType ?? ''), description: extra.description ?? String(o.MaterialDescription ?? ''),
    };
}

const EXPAND = [...Object.keys(ENTITY_SETS), 'History', 'ViewSelection'].join(',');

// The allowed actions are SAP's answer for this request and this user; nothing is inferred from the status.
const asAllowed = (o) => ({ edit: !!o.CanEdit, validate: !!o.CanValidate, saveDraft: !!o.CanSaveDraft, submit: !!o.CanSubmit, approve: !!o.CanApprove, sendBack: !!o.CanSendBack, reject: !!o.CanReject, forward: !!o.CanForward, deleteDraft: !!o.CanDeleteDraft, attach: o.CanAttach !== undefined ? !!o.CanAttach : !!(o.CanEdit || o.CanApprove || o.CanSendBack), comment: o.CanComment !== undefined ? !!o.CanComment : !!(o.CanEdit || o.CanApprove || o.CanSendBack || o.CanReject) });

function fnResults(json) {
    const r = sap.results(json);
    if (r.length) return r;
    const d = json && json.d;
    const first = d ? Object.values(d).find((v) => v && typeof v === 'object' && 'results' in v) : undefined;
    return first ? first.results : [];
}
function fnSingle(json) {
    const d = (json && json.d) || {};
    const inner = Object.values(d).find((v) => v && typeof v === 'object' && !('__metadata' in v) && !('results' in v));
    return inner || d;
}
const toMessages = (rows) => rows.map((m) => ({ code: String(m.Code ?? ''), message: String(m.Message ?? ''), severity: String(m.Severity ?? 'E').toUpperCase()[0] || 'E', target: String(m.Target ?? '') }));

// ------------------------------------------------------------------ the service (screen model <-> OData)
async function load(c, id) {
    await loadUnits(c);
    // One collection read per entity set instead of a single $expand: key reads and $expand over the 20 sets are rejected by the
    // service on the dev system, collection reads with $filter are not, and they run side by side.
    const json = await sap.odata.get(c, `${SET.request}?$filter=TransId eq ${enc(id)}`);
    const o = sap.results(json)[0];
    if (!o) throw new sap.SapError(`Request ${id} not found`, 404);
    const byId = `?$filter=TransId eq ${enc(o.TransId || id)}`;
    const parts = await Promise.all([
        ...Object.entries(ENTITY_SETS).map(async ([entity, cfg]) => [entity, sap.results(await sap.odata.get(c, `${cfg.set}${byId}`))]),
        (async () => ['History', sap.results(await sap.odata.get(c, `RequestHistorySet${byId}`))])(),
        (async () => ['ViewSelection', sap.results(await sap.odata.get(c, `${SET.viewSelection}${byId}`))])(),
    ]);
    for (const [name, rows] of parts) {
        if (name === 'History') o.History = { results: rows };
        else if (name === 'ViewSelection') o.ViewSelection = rows[0];
        else o[name] = ENTITY_SETS[name].multi ? { results: rows } : rows[0];
    }
    const data = { single: {}, multi: {}, views: [] };
    for (const [entity, cfg] of Object.entries(ENTITY_SETS)) {
        const part = o[entity];
        if (!part) continue;
        if (cfg.multi) data.multi[entity] = (part.results || []).map((r) => fromOData(entity, r));
        else data.single[entity] = fromOData(entity, part);
    }
    const vs = o.ViewSelection || {};
    data.views = FORM.views.filter((v) => vs[toProp(v)] === true || vs[toProp(v)] === 'X');
    const history = ((o.History && o.History.results) || []).map((h) => ({
        serialNo: Number(h.SerialNo ?? 0), level: String(h.Lvl ?? ''), typeLevel: String(h.TypeLvl ?? 'R'), role: String(h.Role ?? ''), user: String(h.UserId ?? ''),
        status: String(h.Status ?? 'I'), date: sapDate(h.EndDate), comment: String(h.Comment ?? ''),
    })).sort((a, b) => a.serialNo - b.serialNo);
    const mat = data.single.Material || {};
    const desc = data.single.Description || {};
    return { header: header(o, { materialType: String(mat.MTART ?? ''), description: String(desc.MAKTX ?? '') }), data, history, allowed: asAllowed(o), level: String(o.Level ?? 'L0') };
}

/**
 * The base snapshot of a change request (MX): the live values the request started from, kept by SAP under transid + 5,000,000,000.
 * The screen compares it with the request to mark the fields that were changed. Only the data rows (no header, no history).
 */
async function loadBase(c, id) {
    await loadUnits(c);
    const baseId = String(Number(id) + 5000000000).padStart(10, '0');
    const byId = `?$filter=TransId eq ${enc(baseId)}`;
    const parts = await Promise.all(Object.entries(ENTITY_SETS).map(async ([entity, cfg]) => [entity, cfg, sap.results(await sap.odata.get(c, `${cfg.set}${byId}`))]));
    const data = { single: {}, multi: {} };
    for (const [entity, cfg, rows] of parts) {
        if (cfg.multi) data.multi[entity] = rows.map((r) => fromOData(entity, r));
        else if (rows[0]) data.single[entity] = fromOData(entity, rows[0]);
    }
    return { baseId, data, exists: Object.keys(data.single).length > 0 };
}

// The Gateway entities are written whole: a field left out of the body comes back blank. A single-row entity is therefore sent as the row
// SAP holds now with the changed fields on top (the app sends only what the user changed; Material type / industry sector were wiped).
function writeOps(transId, data, existing) {
    const ops = [];
    for (const [entity, row] of Object.entries(data.single || {})) if (ENTITY_SETS[entity]) ops.push({ method: 'MERGE', path: key(entity, transId), body: toOData(entity, { ...((existing && existing.single && existing.single[entity]) || {}), ...row }) });
    for (const [entity, rows] of Object.entries(data.multi || {})) {
        const cfg = ENTITY_SETS[entity];
        if (!cfg) continue;
        const ident = (r) => cfg.keys.filter((k) => k !== 'TransId').map((k) => String(r[toName(k)] ?? '')).join('|');
        const before = new Map(((existing && existing.multi[entity]) || []).map((r) => [ident(r), r]));
        const now = new Set();
        for (const r of rows) {
            const id = ident(r);
            now.add(id);
            if (before.has(id)) ops.push({ method: 'MERGE', path: key(entity, transId, r), body: toOData(entity, r) });
            else ops.push({ method: 'POST', path: cfg.set, body: { TransId: transId, ...toOData(entity, r) } });
        }
        for (const [id, r] of before) if (!now.has(id)) ops.push({ method: 'DELETE', path: key(entity, transId, r) });
    }
    const flags = {};
    for (const v of FORM.views) flags[toProp(v)] = ((data.views) || []).includes(v);
    ops.push({ method: 'MERGE', path: `${SET.viewSelection}(TransId=${enc(transId)})`, body: flags });
    return ops;
}

async function withWrites(c, id, data, fn, extra = {}, validateOnly = false) {
    const cur = await load(c, id);
    const ops = data ? writeOps(id, data, cur.data) : [];
    const q = Object.entries({ TransId: id, AppId: cur.header.appId, ...extra }).map(([k, v]) => `${k}=${typeof v === 'string' ? enc(v) : v}`).join('&');
    ops.push({ method: 'POST', path: `${fn}?${q}` });
    const res = await sap.runWrites(c, ops, validateOnly ? { 'X-MM-Validate-Only': 'true' } : {});
    return res[res.length - 1] && res[res.length - 1].json;
}

const isoOf = (v) => {
    const m = typeof v === 'string' ? /\/Date\((-?\d+)/.exec(v) : null;
    return m ? new Date(Number(m[1])).toISOString() : typeof v === 'string' ? v : '';
};
const toAttachment = (o) => ({ attachId: String(o.AttachId ?? ''), fileName: String(o.FileName ?? ''), mimeType: String(o.MimeType ?? ''), docType: String(o.DocType ?? ''), size: Number(o.Size ?? 0), uploadedBy: String(o.UploadedBy ?? ''), uploadedAt: isoOf(o.UploadedAt), level: String(o.Lvl ?? '') });
const toComment = (o) => ({ commentId: String(o.CommentId ?? ''), text: String(o.Text ?? ''), user: String(o.UserId ?? ''), createdAt: isoOf(o.CreatedAt), level: String(o.Lvl ?? '') });
const extOf = (n) => (n.lastIndexOf('.') < 0 ? '' : n.slice(n.lastIndexOf('.') + 1).toLowerCase());
const safeName = (n) => String(n || '').replace(/[\u0000-\u001f]/g, '').trim();
/** null = the upload may go to SAP; otherwise the SapError to answer with (400 / 413 / 415). */
function checkUpload(fileName, size) {
    if (!fileName || /[\\/:*?"<>|]/.test(fileName) || fileName.length > 255) return new sap.SapError('The file name is not valid.', 400);
    if (!size) return new sap.SapError('The file is empty.', 400);
    if (size > MAX_UPLOAD_BYTES) return new sap.SapError(`The file is larger than ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.`, 413);
    if (!ALLOWED_EXTENSIONS.includes(extOf(fileName))) return new sap.SapError(`This file type is not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}.`, 415);
    return null;
}

async function appIdOf(c, id) {
    const o = sap.results(await sap.odata.get(c, `${SET.request}?$filter=TransId eq ${enc(id)}&$select=TransId,AppId`))[0];
    if (!o) throw new sap.SapError(`Request ${id} not found`, 404);
    return String(o.AppId ?? '');
}

// ---- Bill of materials search (ZMDM_BOM), service ZMDM_BOM_APP_SRV:
//      BOMSearchSet(Usage='1',Material='',Plant='UN13',BomNo='',ValidFrom='',ValidTo='')?$expand=NAV_SearchToList -> the rows of NAV_SearchToList.
// All six search values are keys of BOMSearch; an empty one is sent as ''.
const BOM_SET = 'BOMSearchSet';
const BOM_NAV = 'NAV_SearchToList';
/**
 * The BOM search is its own OData service on the same gateway (ZMDM_BOM_APP_SRV). Its URL is MM_BOM_SAP_ODATA_BASE
 * (e.g. https://<azure gateway>/api/NGD/ZMDM_BOM_APP_SRV); when that is not set it is the Material master URL with the service name swapped.
 */
const BOM_SERVICE = 'ZMDM_BOM_APP_SRV';
function bomServiceBase(explicit, mmBase) {
    const own = String(explicit || '').trim().replace(/\/+$/, '');
    if (own) return own;
    const mm = String(mmBase || '').trim().replace(/\/+$/, '');
    return mm ? mm.replace(/\/[^/]+$/, `/${BOM_SERVICE}`) : '';
}
/** URL of the BOM service on this server (MM_BOM_SAP_ODATA_BASE, else the Material master URL with the service name swapped) */
function bomBase() {
    const base = bomServiceBase(process.env.MM_BOM_SAP_ODATA_BASE, process.env.MM_SAP_ODATA_BASE);
    if (!base) throw new sap.SapError('The SAP connection for Bill of materials is not configured on the server (MM_BOM_SAP_ODATA_BASE).', 503);
    return base;
}
/** The rows of the expanded navigation property (matched whatever the case, SAP answers it as the service defines it) */
function bomNavRows(json) {
    const d = (json && json.d) || {};
    const k = Object.keys(d).find((n) => n.toUpperCase() === BOM_NAV.toUpperCase());
    const nav = k ? d[k] : undefined;
    return Array.isArray(nav) ? nav : (nav && nav.results) || [];
}
/** SAP date (/Date(ms)/, YYYYMMDD or YYYY-MM-DD) -> dd.mm.yyyy as the SAP list shows it; empty for a blank or initial date */
function bomDateText(v) {
    if (v === null || v === undefined || v === '') return '';
    const t = String(v);
    let m = /^\/Date\((-?\d+)/.exec(t);
    if (m) { const d = new Date(Number(m[1])); return Number.isNaN(d.getTime()) || d.getUTCFullYear() < 1900 ? '' : `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`; }
    m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(t);
    if (m) return m[1] === '0000' || m[2] === '00' ? '' : `${m[3]}.${m[2]}.${m[1]}`;
    return t;
}
const noZeros = (v) => String(v ?? '').replace(/^0+(?=.)/, '');
/**
 * ValidFrom / ValidTo are Edm.DateTime keys, written as a datetime literal with date and time, without quotes around it:
 * ValidFrom=datetime'1900-01-01T00:00:00',ValidTo=datetime'9999-12-31T00:00:00'. An empty Valid from means "from the beginning" and an empty
 * Valid to "without end": 1900-01-01 and 9999-12-31.
 */
const BOM_OPEN_FROM = '1900-01-01';
const BOM_OPEN_TO = '9999-12-31';
const bomDateKey = (iso) => `datetime'${iso}T00:00:00'`;
/** The request URL of a BOM search: the six keys of BOMSearch (Usage and Plant required; Material and BOM number '' when empty; the dates as datetime literals) and the list expanded. */
function bomUrl(q = {}) {
    const val = (v, max) => {
        const t = String(v ?? '').trim();
        if (t.length > max || /[\u0000-\u001f]/.test(t)) throw new sap.SapError('A search value is too long or has invalid characters.', 400);
        return t;
    };
    const usage = val(q.usage, 1), plant = val(q.plant, 4);
    if (!usage || !plant) throw new sap.SapError('Plant and Usage are required.', 400);
    const iso = (v) => { const t = val(v, 10); if (t && !/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new sap.SapError('Dates must be YYYY-MM-DD.', 400); return t; };
    const from = iso(q.validFrom) || BOM_OPEN_FROM, to = iso(q.validTo) || BOM_OPEN_TO;
    if (from > to) throw new sap.SapError('Valid from is after valid to.', 400);
    const keys = [`Usage=${enc(usage)}`, `Material=${enc(val(q.material, 18))}`, `Plant=${enc(plant)}`, `BomNo=${enc(val(q.bomNumber, 8))}`, `ValidFrom=${bomDateKey(from)}`, `ValidTo=${bomDateKey(to)}`];
    return `${BOM_SET}(${keys.join(',')})?$expand=${BOM_NAV}`;
}
/** One row of NAV_SearchToList -> the row of the screen's table */
const toBomRow = (o) => ({
    material: noZeros(o.Matnr), description: String(o.Maktx ?? ''), plant: String(o.Werks ?? ''), plantText: String(o.Name1 ?? ''), usage: String(o.Stlan ?? ''),
    bomNumber: noZeros(o.Stlnr), alternative: noZeros(o.Stlal), createdOn: bomDateText(o.Andat), createdBy: String(o.Annam ?? ''), extMatlGroup: String(o.Extwg ?? ''),
});

/**
 * F4 lists of the BOM service: material (MaterialF4Set: Matnr, Werks, Maktx), plant (PlantF4Set: Werks, Name1), usage (UsageF4Set: Stlan, Antxt)
 * and BOM number (BomNoF4Set: Matnr, Werks, Stlan, Stlnr). The lists can be narrowed with the plant, the usage and the material (a material list narrowed to one material gives its description).
 * SAP reads a material number in its 18-digit form, so the material is padded with zeros when it is all digits.
 */
const BOM_F4 = {
    material: { set: 'MaterialF4Set' },
    plant: { set: 'PlantF4Set' },
    usage: { set: 'UsageF4Set' },
    bomno: { set: 'BomNoF4Set' },
    uom: { set: 'UOMF4Set' },
    itemcat: { set: 'ItemCatF4Set' },
    component: { set: 'ComponentF4Set' },
    costrel: { set: 'CostRelF4Set' },
    sparepart: { set: 'SparepartF4Set' },
    storloc: { set: 'StorLocF4Set' },
};
const padMatnr = (v) => (/^\d+$/.test(v) ? v.padStart(18, '0') : v);
function bomF4Url(name, q = {}) {
    const cfg = Object.prototype.hasOwnProperty.call(BOM_F4, name) ? BOM_F4[name] : null;
    if (!cfg) throw new sap.SapError('Unknown list.', 404);
    const val = (v, max) => {
        const t = String(v ?? '').trim().toUpperCase();
        if (t.length > max || /[\u0000-\u001f]/.test(t)) throw new sap.SapError('A search value is too long or has invalid characters.', 400);
        return t;
    };
    const plant = val(q.plant, 4), usage = val(q.usage, 1), material = val(q.material, 18);
    const f = [];
    if ((name === 'material' || name === 'bomno' || name === 'component') && plant) f.push(`Werks eq ${enc(plant)}`);
    if (name === 'bomno' && usage) f.push(`Stlan eq ${enc(usage)}`);
    if ((name === 'material' || name === 'bomno' || name === 'uom' || name === 'component') && material) f.push(`Matnr eq ${enc(padMatnr(material))}`);
    return f.length ? `${cfg.set}?$filter=${encodeURIComponent(f.join(' and '))}` : cfg.set;
}
/** F4 rows -> [{ key, text }] (a value listed once): the code that goes into the field and the text shown beside it in the list */
function toBomF4(name, rows) {
    const seen = new Set();
    const out = [];
    for (const o of rows) {
        let item;
        if (name === 'material' || name === 'component') item = { key: noZeros(o.Matnr), text: String(o.Maktx ?? '') };
        else if (name === 'plant') item = { key: String(o.Werks ?? ''), text: String(o.Name1 ?? '') };
        else if (name === 'usage') item = { key: String(o.Stlan ?? ''), text: String(o.Antxt ?? '') };
        // unit of measure (UOMF4Set: Msehi internal unit, Mseh3 the 3-character unit shown on screens, Msehl its text): the box takes the shown unit
        // item category (ItemCatF4Set: Postp the category, Ptext its text)
        else if (name === 'itemcat') item = { key: String(o.Postp ?? '').trim(), text: String(o.Ptext ?? '').trim() };
        // cost relevancy (CostRelF4Set: Sanka, Text), spare part indicator (SparepartF4Set: Erskz, Text), storage location (StorLocF4Set: Lgort, Lgobe)
        else if (name === 'costrel') item = { key: String(o.Sanka ?? '').trim(), text: String(o.Text ?? '').trim() };
        else if (name === 'sparepart') item = { key: String(o.Erskz ?? '').trim(), text: String(o.Text ?? '').trim() };
        else if (name === 'storloc') item = { key: String(o.Lgort ?? '').trim(), text: String(o.Lgobe ?? '').trim() };
        else if (name === 'uom') item = { key: String(o.Mseh3 ?? o.Msehi ?? '').trim(), text: String(o.Msehl ?? '').trim(), cols: [String(o.Msehi ?? '').trim(), String(o.Mseh3 ?? '').trim(), String(o.Msehl ?? '').trim()] };
        else item = { key: noZeros(o.Stlnr), text: `Material ${noZeros(o.Matnr)} / Plant ${String(o.Werks ?? '')} / Usage ${String(o.Stlan ?? '')}` };
        const id = `${item.key}|${item.text}`;
        if (!item.key || seen.has(id)) continue;
        seen.add(id);
        out.push(item);
    }
    return out;
}

/**
 * Create BOM (the Create button): GET CreateSelSet(Usage='1',Material='100000016',Plant='UN02'). The three values are the keys; the material goes as typed;
 * Brand and Ext. Material Group are not sent. This GET CREATES the bill of material in SAP, and SAP answers in MsgType / Message
 * (E error, A abort, W warning, I information, S success), which is what the screen shows.
 */
function bomCreateUrl(q = {}) {
    const val = (v, max) => {
        const t = String(v ?? '').trim();
        if (t.length > max || /[\u0000-\u001f]/.test(t)) throw new sap.SapError('A value is too long or has invalid characters.', 400);
        return t;
    };
    const usage = val(q.usage, 1), material = val(q.material, 18), plant = val(q.plant, 4);
    if (!usage || !material || !plant) throw new sap.SapError('Material, Plant and Usage are required.', 400);
    return `CreateSelSet(Usage=${enc(usage)},Material=${enc(material)},Plant=${enc(plant)})`;
}
/**
 * SAP's answer of the create call -> { ok, kind, type, message, ... }. `kind` tells the screen which dialog to open:
 *   success  (S)  the BOM was created                         -> confirmation, then the next page
 *   warning  (W)  created, with a note                        -> confirmation with SAP's text
 *   question (I)  information: SAP asks something to confirm  -> information dialog with Yes / No
 *   error    (E, A, anything else or no answer)               -> error dialog with OK
 * An old-style question (type E whose text asks "Are you sure ...?") is also treated as a question. `ok` is true only when the BOM was created.
 */
function toBomCreateResult(json, q = {}) {
    const o = (json && json.d) || {};
    const type = String(o.MsgType ?? '').trim().toUpperCase();
    const text = String(o.Message ?? '').trim();
    let kind = 'error';
    if (type === 'S') kind = 'success';
    else if (type === 'W') kind = 'warning';
    else if (type === 'I' || ((type === 'E' || type === 'A') && /are you sure/i.test(text))) kind = 'question';
    const ok = kind === 'success' || kind === 'warning';
    const message = text || (ok || kind === 'question' ? '' : 'SAP returned no message.');
    return {
        ok, kind, type, message,
        alternative: noZeros(o.Alternative), material: String(o.Material ?? q.material ?? '').trim(), plant: String(o.Plant ?? q.plant ?? '').trim(), usage: String(o.Usage ?? q.usage ?? '').trim(),
    };
}

const service = {
    async session(c) {
        const o = fnSingle(await sap.odata.fn(c, FN.session, {}));
        return { user: String(o.User ?? c.user), displayName: String(o.DisplayName ?? c.user), department: String(o.Department ?? ''), roles: String(o.Roles ?? 'initiator').split(',').map((r) => r.trim()), mode: 'live' };
    },
    async list(c, q) {
        const f = [];
        if (q.scope) f.push(`Scope eq ${enc(q.scope)}`);
        if (q.status) f.push(`Status eq ${enc(q.status)}`);
        if (q.materialType) f.push(`MaterialType eq ${enc(q.materialType)}`);
        if (q.text) f.push(`substringof(${enc(q.text)},Search) eq true`);
        const url = `${SET.request}?$orderby=TransId desc&$top=200${f.length ? `&$filter=${encodeURIComponent(f.join(' and '))}` : ''}`;
        return sap.results(await sap.odata.get(c, url)).map((o) => header(o));
    },
    get: (c, id) => load(c, id),
    /** Posted materials to change or extend; `busy` = an open change or extension request exists */
    async searchPosted(c, q = {}) {
        const f = [];
        if (q.text) f.push(`Maktx eq ${enc(String(q.text).slice(0, 40))}`);
        if (q.materialType) f.push(`Mtart eq ${enc(String(q.materialType).slice(0, 4))}`);
        const top = Math.min(Math.max(parseInt(q.top, 10) || 50, 1), 100);
        const url = `PostedMaterialSet?$top=${top}${f.length ? `&$filter=${encodeURIComponent(f.join(' and '))}` : ''}`;
        return sap.results(await sap.odata.get(c, url)).map((o) => ({
            matnr: String(o.Matnr ?? '').replace(/^0+/, ''), description: String(o.Maktx ?? ''), materialType: String(o.Mtart ?? ''),
            materialGroup: String(o.Matkl ?? ''), unit: String(o.Meins ?? ''), busy: o.Busy === 'X',
        }));
    },
    /** Bills of material matching the criteria (BOMSearchSet with the six keys, rows from NAV_SearchToList) */
    async searchBoms(c, q = {}) {
        return bomNavRows(await sap.getFrom(c, bomBase(), bomUrl(q))).map(toBomRow);
    },
    /** Creates the bill of material (GET CreateSelSet with Usage, Material, Plant) and returns SAP's message type and text. No retry: a repeat could create twice. */
    async bomCreate(c, q = {}) {
        return toBomCreateResult(await sap.getFrom(c, bomBase(), bomCreateUrl(q)), q);
    },
    /** F4 list of the BOM screen (GET <F4 set>): material, plant, usage or bomno, narrowed by the plant / usage / material given */
    async bomF4(c, name, q = {}) {
        return toBomF4(name, sap.results(await sap.getFrom(c, bomBase(), bomF4Url(name, q))));
    },
    /** Plants with storage locations and sales areas the material exists in */
    async scope(c, matnr) {
        const rows = sap.results(await sap.odata.get(c, `ChangeScopeSet?$filter=${encodeURIComponent(`Matnr eq ${enc(matnr)}`)}`));
        return rows.map((o) => ({
            kind: String(o.Kind ?? ''), plant: String(o.Werks ?? ''), plantText: String(o.WerksTxt ?? ''), storageLocation: String(o.Lgort ?? ''), storageLocationText: String(o.LgortTxt ?? ''),
            salesOrg: String(o.Vkorg ?? ''), salesOrgText: String(o.VkorgTxt ?? ''), distributionChannel: String(o.Vtweg ?? ''), distributionChannelText: String(o.VtwegTxt ?? ''),
        }));
    },
    async startChange(c, i) {
        const o = fnSingle(await sap.odata.fn(c, FN.startChange, {
            Matnr: i.matnr, Plant: i.plant || '', StorageLocation: i.storageLocation || '', SalesOrg: i.salesOrg || '', DistributionChannel: i.distributionChannel || '',
        }));
        return load(c, String(o.TransId));
    },
    /** type P new plant or storage location, S new sales area, V new valuation type */
    async startExtension(c, i) {
        const o = fnSingle(await sap.odata.fn(c, FN.startExtension, {
            Matnr: i.matnr, ExtType: i.type, Plant: i.plant || '', StorageLocation: i.storageLocation || '', SalesOrg: i.salesOrg || '', DistributionChannel: i.distributionChannel || '',
            ValuationType: i.valuationType || '', SourcePlant: i.sourcePlant || '', SourceSalesOrg: i.sourceSalesOrg || '', SourceDistributionChannel: i.sourceDistributionChannel || '',
        }));
        return load(c, String(o.TransId));
    },
    async start(c, i) {
        // Business rule of the description (maintained per business vertical); the vertical is sent along for this check only
        const problem = i.businessVertical ? await phRoutes.descRuleProblem(c, i.businessVertical, i.description) : '';
        if (problem) throw new sap.SapError(problem, 400);
        const o = fnSingle(await sap.odata.fn(c, FN.startRequest, {
            MaterialType: i.materialType || '', IndustrySector: 'F', Description: i.description || '', MainGroup: i.mainGroup || '', SubGroup: i.subGroup || '', SubSubGroup: i.subSubGroup || '',
            ManufacturerPart: i.manufacturerPart || '', Plant: i.plant || '', StorageLocation: i.storageLocation || '', SalesOrg: i.salesOrg || '', DistributionChannel: i.distributionChannel || '',
            Views: (i.views || []).join(','), Draft: !!i.draft,
        }));
        return load(c, String(o.TransId));
    },
    async save(c, id, data) {
        const json = await withWrites(c, id, data, FN.saveDraft);
        return { request: await load(c, id), messages: toMessages(fnResults(json)) };
    },
    async validate(c, id, data) {
        return toMessages(fnResults(await withWrites(c, id, data, FN.validate, {}, true)));
    },
    async submit(c, id, data, comment) {
        const json = await withWrites(c, id, data, FN.submit);
        // Submit has no comment parameter in SAP: the comment is kept as a request comment (a failure here never undoes the submit)
        const text = String(comment || '').trim().slice(0, 1000);
        if (text) { try { await sap.odata.post(c, 'CommentSet', { TransId: id, Text: text }); } catch (e) { console.error('[mm-mdm] submit comment not stored:', e.message); } }
        return { request: await load(c, id), messages: toMessages(fnResults(json)) };
    },
    async act(c, id, action, body) {
        const json = await withWrites(c, id, body.data, WORKFLOW[action], { Comment: body.comment || '', Agent: body.agent || '' });
        return { request: await load(c, id), messages: toMessages(fnResults(json)) };
    },
    async deleteDraft(c, id) {
        const cur = await load(c, id);
        await sap.odata.fn(c, FN.deleteDraft, { TransId: id, AppId: cur.header.appId });
    },
    async fieldControl(c, materialType, level, transId) {
        // the request id rides in Level ('L1|0000026733'): SAP then limits the views to those of Workflow maintenance for that level
        const tid = /^\d{1,10}$/.test(String(transId || '')) ? String(transId).padStart(10, '0') : '';
        const rows = fnResults(await sap.odata.fn(c, FN.fieldControl, { MaterialType: materialType, Level: tid ? `${level}|${tid}` : level }));
        const out = {};
        for (const r of rows) {
            const v = String(r.ViewName ?? '');
            (out[v] = out[v] || []).push({ field: `${String(r.Entity ?? '')}.${toName(String(r.Field ?? ''))}`, shown: !!r.Shown, displayOnly: !!r.DisplayOnly, required: !!r.Required, column: String(r.Column ?? ''), source: String(r.Source ?? 'view') });
        }
        return out;
    },
    async valueHelp(c, name, params) {
        const set = VALUE_HELP_SETS[name.toUpperCase()];
        const f = Object.entries(params).map(([k, v]) => `${k[0].toUpperCase()}${k.slice(1)} eq ${enc(v)}`);
        // The generic list entity has only Name, Key and Text: the values of the fields it depends on (WERKS, VKORG ...) travel inside the name
        const generic = [name.toUpperCase(), Object.entries(params).map(([k, v]) => `${k.toUpperCase()}=${String(v).replace(/[|;=]/g, '')}`).join(';')].filter(Boolean).join('|');
        const url = set
            ? `${set}${f.length ? `?$filter=${encodeURIComponent(f.join(' and '))}` : ''}`
            : `${GENERIC_VALUE_HELP}?$filter=${encodeURIComponent(`Name eq ${enc(generic)}`)}`;
        return sap.results(await sap.odata.get(c, url)).map((o) => ({ key: String(o.Key ?? ''), text: String(o.Text ?? '') }));
    },
    async duplicates(c, i) {
        return fnResults(await sap.odata.fn(c, FN.checkDuplicate, { Description: i.description || '', MaterialType: i.materialType || '' }))
            .map((o) => ({ matnr: String(o.Matnr ?? ''), description: String(o.Description ?? ''), materialType: String(o.MaterialType ?? ''), score: Number(o.Score ?? 0) }));
    },
    async buildDescription(c, i) {
        const o = fnSingle(await sap.odata.fn(c, FN.buildDescription, { MainGroup: i.mainGroup || '', SubGroup: i.subGroup || '', SubSubGroup: i.subSubGroup || '', Description: i.description || '', ManufacturerPart: i.manufacturerPart || '' }));
        return { text: String(o.Text ?? ''), truncated: !!o.Truncated };
    },
    async listAttachments(c, id) {
        return sap.results(await sap.odata.get(c, `AttachmentSet?$filter=TransId eq ${enc(id)}&$orderby=AttachId`)).map(toAttachment);
    },
    async addAttachment(c, id, bytes, fileName, mimeType, docType) {
        const bad = checkUpload(fileName, bytes.length);
        if (bad) throw bad;
        // TransId travels in the path of the navigation, never the uploader / time / level: SAP sets those.
        // the request number travels in the slug (SAP reads <request number>|<file name>); the uploader, date and level are SAP's
        // The proxy in front of the Gateway passes JSON entities but drops raw request bodies, the Slug header and $value: the file travels
        // as base64 text of the AttachmentFileSet entity, and the metadata (size, uploader, level) is read back from AttachmentSet.
        const made = await sap.odata.post(c, 'AttachmentFileSet', { TransId: String(id), FileName: String(fileName), MimeType: String(mimeType || 'application/octet-stream'), DocType: String(docType || '').slice(0, 50), Content: Buffer.from(bytes).toString('base64') });
        const attachId = String(((made && made.d) || {}).AttachId || '');
        const meta = attachId ? sap.results(await sap.odata.get(c, `AttachmentSet?$filter=TransId eq ${enc(id)} and AttachId eq ${enc(attachId)}`))[0] : undefined;
        const json = { d: meta || { TransId: String(id), AttachId: attachId, FileName: String(fileName), MimeType: String(mimeType || '') } };
        return toAttachment((json && json.d) || {});
    },
    async base(c, id) {
        const r = await load(c, id);          // the caller may only read a request it can open
        if (String(r.header.appId) !== 'MX') return { exists: false, data: { single: {}, multi: {} } };
        return loadBase(c, id);
    },
    async readAttachment(c, id, attachId) {
        const meta = sap.results(await sap.odata.get(c, `AttachmentSet?$filter=TransId eq ${enc(id)} and AttachId eq ${enc(attachId)}`))[0];
        if (!meta) throw new sap.SapError('Attachment not found', 404);
        const got = sap.results(await sap.odata.get(c, `AttachmentFileSet?$filter=TransId eq ${enc(id)} and AttachId eq ${enc(attachId)}`))[0];
        if (!got) throw new sap.SapError('Attachment not found', 404);
        return { fileName: String(meta.FileName ?? 'attachment'), mimeType: String(meta.MimeType || got.MimeType || 'application/octet-stream'), bytes: Buffer.from(String(got.Content || ''), 'base64') };
    },
    async deleteAttachment(c, id, attachId) {
        // the Gateway in front passes no DELETE: removal is a function import
        await sap.odata.fn(c, 'DeleteAttachment', { TransId: String(id), AttachId: String(attachId) });
    },
    async listComments(c, id) {
        return sap.results(await sap.odata.get(c, `CommentSet?$filter=TransId eq ${enc(id)}&$orderby=CommentId`)).map(toComment);
    },
    async addComment(c, id, text) {
        const t = String(text || '').trim();
        if (!t) throw new sap.SapError('The comment is empty.', 400);
        if (t.length > MAX_COMMENT_LENGTH) throw new sap.SapError(`The comment is longer than ${MAX_COMMENT_LENGTH} characters.`, 400);
        const json = await sap.odata.post(c, 'CommentSet', { TransId: id, Text: t });
        return toComment((json && json.d) || {});
    },
    async relatedHsn(c, text) {
        return fnResults(await sap.odata.fn(c, FN.relatedHsn, { Text: text || '' })).map((o) => ({ code: String(o.Code ?? ''), text: String(o.Text ?? ''), count: Number(o.Count ?? 0) }));
    },
};

// ------------------------------------------------------------------ hub session and grant
function verifiedEmail(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !JWT_SECRET) return '';
    try {
        const p = jwt.verify(m[1].trim(), JWT_SECRET, { algorithms: ['HS256'] });
        return p && !p.purpose ? String(p.email || '').trim().toLowerCase() : '';
    } catch { return ''; }
}

async function requireUser(req, res, next) {
    const email = verifiedEmail(req);
    if (!email) return res.status(401).json({ error: 'Your Emami Apps session has expired or is missing. Please sign in again.' });
    try {
        const [grant, user] = await Promise.all([
            pool.query('SELECT role FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
            pool.query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
        ]);
        if (!grant.rows.length || (user.rows[0] && user.rows[0].is_active === false)) return res.status(403).json({ error: 'You do not have access to Material master. Ask an Emami Apps admin for it in Admin Center.' });
        req.caller = { user: email };
        next();
    } catch (e) {
        console.error('[mm-mdm] access check', e.message);
        res.status(500).json({ error: 'Could not verify your access.' });
    }
}

router.use(requireUser);
router.use(express.json({ limit: '6mb' }));

/** Wraps a handler: SAP errors keep their status and ALL their messages, anything else is a 500 without details. */
const handle = (name, fn) => async (req, res) => {
    const t0 = Date.now();
    try {
        const out = await fn(req);
        console.info(`[mm-mdm] ${req.caller.user} ${name} ms=${Date.now() - t0}`);
        res.status(out && out.__status ? out.__status : 200).json(out && out.__status ? out.body : out);
    } catch (e) {
        const status = e instanceof sap.SapError ? e.status : 500;
        console.error(`[mm-mdm] ${req.caller.user} ${name} failed: ${e.message}`);
        res.status(status).json({ error: status === 500 && !(e instanceof sap.SapError) ? 'Unexpected error.' : e.message, messages: e.messages || [] });
    }
};

router.get('/health', handle('health', async () => {
    if (!sap.isConfigured()) throw new sap.SapError('The SAP connection for Material master is not configured on the server.', 502);
    return { ok: true, system: sap.sapSystem() };
}));
router.get('/session', handle('session', (req) => service.session(req.caller)));
router.get('/requests', handle('list', (req) => service.list(req.caller, { scope: req.query.scope, status: req.query.status, materialType: req.query.materialType, text: req.query.text })));
const matnrOf = (v) => { const m = String(v || '').trim(); if (!/^[0-9A-Za-z]{1,18}$/.test(m)) throw new sap.SapError('matnr must be a material number (up to 18 letters or digits)', 400); return m; };
router.get('/posted', handle('posted', (req) => service.searchPosted(req.caller, req.query || {})));
// Query values only: a repeated parameter (an array) is not a search value and is dropped
const bomQuery = (q = {}) => Object.fromEntries(['usage', 'plant', 'material', 'bomNumber', 'validFrom', 'validTo'].map((k) => [k, typeof q[k] === 'string' ? q[k] : '']));
router.get('/bom/f4/:name', handle('bom-f4', (req) => {
    const one = (k) => (typeof req.query[k] === 'string' ? req.query[k] : '');
    return service.bomF4(req.caller, String(req.params.name), { plant: one('plant'), usage: one('usage'), material: one('material') });
}));
router.get('/bom/create', handle('bom-create', (req) => service.bomCreate(req.caller, bomQuery(req.query))));
router.get('/bom/search', handle('bom-search', (req) => service.searchBoms(req.caller, bomQuery(req.query))));
router.get('/posted/:matnr/scope', handle('scope', (req) => service.scope(req.caller, matnrOf(req.params.matnr))));
router.post('/change', handle('change-start', async (req) => ({ __status: 201, body: await service.startChange(req.caller, { ...(req.body || {}), matnr: matnrOf((req.body || {}).matnr) }) })));
router.post('/extension', handle('extension-start', async (req) => {
    const b = req.body || {};
    if (!['P', 'S', 'V'].includes(String(b.type))) throw new sap.SapError('type must be P (plant or storage location), S (sales area) or V (valuation type)', 400);
    return { __status: 201, body: await service.startExtension(req.caller, { ...b, matnr: matnrOf(b.matnr) }) };
}));
router.post('/requests', handle('start', async (req) => ({ __status: 201, body: await service.start(req.caller, req.body || {}) })));
router.get('/requests/:id', handle('get', (req) => service.get(req.caller, req.params.id)));
router.get('/requests/:id/base', handle('base', (req) => service.base(req.caller, req.params.id)));
router.put('/requests/:id', handle('save', (req) => service.save(req.caller, req.params.id, (req.body || {}).data)));
router.delete('/requests/:id', handle('delete', async (req) => { await service.deleteDraft(req.caller, req.params.id); return { ok: true }; }));
// Attachments: the file travels as the raw request body (Slug = URL-encoded file name, Content-Type = MIME type), like the OData media resource.
// File contents are never logged. Express's JSON parser skips these bodies; express.raw reads them up to the limit + 1 byte (so 413 is ours, not a crash).
router.get('/requests/:id/attachments', handle('attachments', (req) => service.listAttachments(req.caller, req.params.id)));
router.post('/requests/:id/attachments', express.raw({ type: () => true, limit: MAX_UPLOAD_BYTES + 1 }), handle('attachment-add', async (req) => {
    const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const name = safeName((() => { try { return decodeURIComponent(req.get('slug') || ''); } catch { return ''; } })());
    return { __status: 201, body: await service.addAttachment(req.caller, req.params.id, bytes, name, req.get('content-type') || 'application/octet-stream', String(req.query.docType || '')) };
}));
router.get('/requests/:id/attachments/:attId', async (req, res) => {
    const t0 = Date.now();
    try {
        const f = await service.readAttachment(req.caller, req.params.id, req.params.attId);
        console.info(`[mm-mdm] ${req.caller.user} attachment-get ms=${Date.now() - t0}`);
        res.set({ 'Content-Type': f.mimeType, 'Content-Length': String(f.bytes.length), 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.fileName)}`, 'X-Content-Type-Options': 'nosniff' });
        res.send(f.bytes);
    } catch (e) {
        const status = e instanceof sap.SapError ? e.status : 500;
        console.error(`[mm-mdm] ${req.caller.user} attachment-get failed: ${e.message}`);
        res.status(status).json({ error: status === 500 && !(e instanceof sap.SapError) ? 'Unexpected error.' : e.message, messages: e.messages || [] });
    }
});
router.delete('/requests/:id/attachments/:attId', handle('attachment-delete', async (req) => { await service.deleteAttachment(req.caller, req.params.id, req.params.attId); return { ok: true }; }));
router.get('/requests/:id/comments', handle('comments', (req) => service.listComments(req.caller, req.params.id)));
router.post('/requests/:id/comments', handle('comment-add', async (req) => ({ __status: 201, body: await service.addComment(req.caller, req.params.id, (req.body || {}).text) })));
router.post('/requests/:id/:action', handle('action', async (req) => {
    const { id, action } = req.params;
    const body = req.body || {};
    if (action === 'validate') {
        if (!body.data) throw new sap.SapError('data is required', 400);
        return { messages: await service.validate(req.caller, id, body.data) };
    }
    if (action === 'submit') {
        if (!body.data) throw new sap.SapError('data is required', 400);
        return service.submit(req.caller, id, body.data, body.comment);
    }
    if (WORKFLOW[action]) return service.act(req.caller, id, action, body);
    throw new sap.SapError(`Unknown action ${action}`, 404);
}));
router.get('/fieldcontrol', handle('fieldcontrol', (req) => service.fieldControl(req.caller, String(req.query.type || ''), String(req.query.level || 'L0'), req.query.transId)));
router.get('/valuehelp/:name', handle('valuehelp', (req) => service.valueHelp(req.caller, req.params.name, Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, String(v)])))));
router.post('/duplicates', handle('duplicates', (req) => service.duplicates(req.caller, req.body || {})));
router.post('/description', handle('description', (req) => service.buildDescription(req.caller, req.body || {})));
router.get('/hsn', handle('hsn', (req) => service.relatedHsn(req.caller, String(req.query.text || ''))));

module.exports = router;
module.exports._test = { bomCreateUrl, toBomCreateResult, bomF4Url, toBomF4, bomQuery, bomServiceBase, bomNavRows, bomUrl, toBomRow, bomDateText, asAllowed, service, toAttachment, toComment, checkUpload, MAX_UPLOAD_BYTES, ALLOWED_EXTENSIONS, toProp, toName, fromOData, toOData, key, writeOps, header, toMessages, EXPAND };
