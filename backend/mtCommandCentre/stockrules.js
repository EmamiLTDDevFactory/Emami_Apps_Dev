/*
   Stock pick rules (batch determination) - which batches may go to which customer, in which order, how split.
   The SAP ECC equivalent is batch determination by condition technique (V/C1 strategy records + selection classes on
   LOBM_RLZ / LOBM_VFDAT / LOBM_HSDAT + sort rules); here business users build it themselves, and the app passes the
   chosen batches to SAP with the delivery (explicit batch split), so SAP's automatic determination never picks a
   batch the rules exclude.

   Rule = {
     name, priority (1 = checked first), active, validFrom/To,
     scope:        OR-groups of AND-conditions on the order line (customer, group, ship-to, plant, material ...); empty = all
     requirements: AND-conditions every batch must meet (remaining shelf life %, days to expiry, MRP, status, sloc ...)
     sort:         FEFO | FIFO | CUSTOM [{field, dir}]
     split:        { maxBatches, minQtyPerBatch, wholeCases, allowPartial }
     options:      { matchPoMrp, noOlderThanLastShipped }
   }
   The first active rule (by priority, then most specific scope) that matches the line applies; no match -> the safe
   default (unrestricted stock only, not expired, FEFO).
*/
const BOP = require('./bop');

const DAY = 86400000;
class BadRule extends Error { constructor(m) { super(m); this.status = 400; } }

/** Order-line fields a rule can be scoped on (dropdown in the UI; codes come from the SAP value helps). */
const SCOPE_FIELDS = {
    soldTo: BOP.FIELDS.soldTo, customerGroup: BOP.FIELDS.customerGroup, shipTo: BOP.FIELDS.shipTo, plant: BOP.FIELDS.plant,
    material: BOP.FIELDS.material, materialGroup: BOP.FIELDS.materialGroup, salesOrg: BOP.FIELDS.salesOrg, distChannel: BOP.FIELDS.distChannel,
    division: BOP.FIELDS.division, orderType: BOP.FIELDS.orderType,
};

/** Batch fields a requirement can test (SAP: MCH1 / MCHA / MCHB + batch classification AUSP). */
const BATCH_FIELDS = {
    remainingShelfLifePct: { label: 'Remaining shelf life (%)', type: 'number', unit: '%', help: 'Days to expiry as a share of the total shelf life' },
    remainingShelfLifeDays: { label: 'Remaining shelf life (days)', type: 'number', unit: 'days' },
    batchAgeDays: { label: 'Batch age (days since manufacture)', type: 'number', unit: 'days' },
    expiryDate: { label: 'Expiry date', type: 'date' },
    mfgDate: { label: 'Manufacturing date', type: 'date' },
    mrp: { label: 'MRP (Rs)', type: 'number', unit: 'Rs' },
    batchStatus: { label: 'Stock status', type: 'code', options: ['UNRESTRICTED', 'QUALITY', 'BLOCKED', 'RESTRICTED'] },
    storageLocation: { label: 'Storage location', type: 'code', vh: 'storageLocation' },
    batch: { label: 'Batch number', type: 'code' },
    manufacturingPlant: { label: 'Made at (plant / factory)', type: 'code', vh: 'plant' },
    availableQty: { label: 'Quantity in the batch', type: 'number' },
};
const OPS = { code: ['in', 'notIn', 'startsWith'], number: ['gt', 'gte', 'lt', 'lte', 'between'], date: ['before', 'after', 'between', 'withinDays', 'notWithinDays'], bool: ['isTrue', 'isFalse'] };
const SORTS = { FEFO: [{ field: 'expiryDate', dir: 'asc' }], FIFO: [{ field: 'mfgDate', dir: 'asc' }], LEFO: [{ field: 'expiryDate', dir: 'desc' }] };
const SORT_FIELDS = { expiryDate: 'Expiry date', mfgDate: 'Manufacturing date', remainingShelfLifePct: 'Remaining shelf life', availableQty: 'Quantity in batch', storageLocation: 'Storage location' };

const DEFAULT_RULE = {
    id: 'DEFAULT', name: 'Safe default (no rule matched)', priority: 9999, active: true, scope: [],
    requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifeDays', op: 'gt', values: [0] }],
    sortMode: 'FEFO', sort: SORTS.FEFO, split: { maxBatches: 5, minQtyPerBatch: 0, wholeCases: false, allowPartial: true }, options: { matchPoMrp: false, noOlderThanLastShipped: false },
};

const CODE_RE = /^[A-Za-z0-9_\-/.]{1,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const clamp = (x, lo, hi, d) => { const n = Number(x); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function validateRequirement(c) {
    const f = BATCH_FIELDS[c?.field];
    if (!f) throw new BadRule(`Unknown batch field ${String(c?.field).slice(0, 30)}`);
    const ops = OPS[f.type];
    if (!ops.includes(c.op)) throw new BadRule(`Condition "${String(c.op).slice(0, 15)}" is not allowed for ${f.label}`);
    const vals = Array.isArray(c.values) ? c.values : [];
    if (f.type === 'code') {
        const v = vals.map((x) => String(x).trim().toUpperCase()).filter(Boolean);
        if (!v.length || v.length > 500 || v.some((x) => !CODE_RE.test(x))) throw new BadRule(`${f.label}: give 1-500 valid values`);
        return { field: c.field, op: c.op, values: [...new Set(v)] };
    }
    if (f.type === 'number' || ['withinDays', 'notWithinDays'].includes(c.op)) {
        const a = Number(vals[0]); const b = Number(vals[1]);
        if (!Number.isFinite(a) || (c.op === 'between' && (!Number.isFinite(b) || b < a))) throw new BadRule(`${f.label}: give a number${c.op === 'between' ? ' range' : ''}`);
        return { field: c.field, op: c.op, values: c.op === 'between' ? [a, b] : [a] };
    }
    const d = vals.map(String);
    if (!DATE_RE.test(d[0] || '') || (c.op === 'between' && (!DATE_RE.test(d[1] || '') || d[1] < d[0]))) throw new BadRule(`${f.label}: give a date as YYYY-MM-DD`);
    return { field: c.field, op: c.op, values: c.op === 'between' ? [d[0], d[1]] : [d[0]] };
}

function validateRule(r) {
    const name = String(r?.name || '').trim();
    if (name.length < 3 || name.length > 80) throw new BadRule('Rule name: 3-80 characters');
    const scopeGroups = (Array.isArray(r.scope) ? r.scope : []).filter((g) => Array.isArray(g) && g.length);
    if (scopeGroups.length > 10 || scopeGroups.some((g) => g.length > 12)) throw new BadRule('At most 10 "applies to" groups of 12 conditions');
    const scope = scopeGroups.map((g) => g.map((c) => {
        if (!SCOPE_FIELDS[c?.field]) throw new BadRule(`Unknown field ${String(c?.field).slice(0, 30)}`);
        return BOP.validateSegment({ name: 'scope', groups: [[c]] }).groups[0][0];
    }));
    const requirements = (Array.isArray(r.requirements) ? r.requirements : []).slice(0, 20).map(validateRequirement);
    const sortMode = ['FEFO', 'FIFO', 'LEFO', 'CUSTOM'].includes(r.sortMode) ? r.sortMode : 'FEFO';
    const sort = sortMode === 'CUSTOM'
        ? (Array.isArray(r.sort) ? r.sort : []).slice(0, 4).map((s) => { if (!SORT_FIELDS[s?.field]) throw new BadRule('Unknown sort field'); return { field: s.field, dir: s.dir === 'desc' ? 'desc' : 'asc' }; })
        : SORTS[sortMode];
    if (!sort.length) throw new BadRule('Choose at least one sort field');
    const validFrom = DATE_RE.test(r.validFrom || '') ? r.validFrom : '';
    const validTo = DATE_RE.test(r.validTo || '') ? r.validTo : '';
    if (validFrom && validTo && validTo < validFrom) throw new BadRule('Valid-to is before valid-from');
    return {
        name, description: String(r.description || '').trim().slice(0, 300), priority: Math.round(clamp(r.priority, 1, 999, 100)), active: r.active !== false, validFrom, validTo,
        scope, requirements, sortMode, sort,
        split: { maxBatches: Math.round(clamp(r.split?.maxBatches, 1, 20, 3)), minQtyPerBatch: clamp(r.split?.minQtyPerBatch, 0, 1e6, 0), wholeCases: !!r.split?.wholeCases, allowPartial: r.split?.allowPartial !== false },
        options: { matchPoMrp: !!r.options?.matchPoMrp, noOlderThanLastShipped: !!r.options?.noOlderThanLastShipped },
    };
}

// ---------------------------------------------------------------- evaluation

const dayNo = (d) => Math.floor(new Date(d).getTime() / DAY);

/** Batch facts derived for the key date. */
function batchFacts(b, keyDay) {
    const exp = b.expiryDate ? dayNo(b.expiryDate) : null;
    const mfg = b.mfgDate ? dayNo(b.mfgDate) : null;
    const total = exp !== null && mfg !== null ? Math.max(1, exp - mfg) : null;
    const left = exp !== null ? exp - keyDay : null;
    return { ...b, remainingShelfLifeDays: left ?? 99999, remainingShelfLifePct: total && left !== null ? Math.round((left / total) * 1000) / 10 : 100,
        batchAgeDays: mfg !== null ? keyDay - mfg : 0, availableQty: Number(b.qty) || 0 };
}

function reqOk(c, f, keyDay) {
    const v = f[c.field];
    const def = BATCH_FIELDS[c.field];
    if (def.type === 'code') {
        const s = String(v ?? '').toUpperCase();
        if (c.op === 'in') return c.values.includes(s);
        if (c.op === 'notIn') return !c.values.includes(s);
        return c.values.some((x) => s.startsWith(x));
    }
    if (def.type === 'date') {
        if (!v) return false;
        const d = dayNo(v);
        if (c.op === 'before') return d < dayNo(c.values[0]);
        if (c.op === 'after') return d > dayNo(c.values[0]);
        if (c.op === 'between') return d >= dayNo(c.values[0]) && d <= dayNo(c.values[1]);
        if (c.op === 'withinDays') return Math.abs(d - keyDay) <= c.values[0];
        if (c.op === 'notWithinDays') return Math.abs(d - keyDay) > c.values[0];
        return false;
    }
    const n = Number(v);
    switch (c.op) {
        case 'gt': return n > c.values[0];
        case 'gte': return n >= c.values[0];
        case 'lt': return n < c.values[0];
        case 'lte': return n <= c.values[0];
        case 'between': return n >= c.values[0] && n <= c.values[1];
        default: return false;
    }
}

const OP_TEXT = { gt: 'more than', gte: 'at least', lt: 'less than', lte: 'at most', between: 'between', in: 'one of', notIn: 'not', startsWith: 'starting with', before: 'before', after: 'after', withinDays: 'within days', notWithinDays: 'not within days' };
const describe = (c) => `${BATCH_FIELDS[c.field].label} ${OP_TEXT[c.op] || c.op} ${c.values.join(c.op === 'between' ? ' and ' : ', ')}`;

function ruleApplies(rule, lineFacts, today) {
    if (!rule.active) return false;
    if (rule.validFrom && today < rule.validFrom) return false;
    if (rule.validTo && today > rule.validTo) return false;
    return !rule.scope.length || BOP.segmentMatches({ groups: rule.scope }, lineFacts);
}
const specificity = (r) => r.scope.reduce((a, g) => Math.max(a, g.length), 0);

/** The rule for one order line (first by priority, then the more specific scope). */
function ruleFor(line, rules, keyDate) {
    const today = keyDate || new Date().toISOString().slice(0, 10);
    const facts = BOP.facts({ requestedQty: line.qty, deliveredQty: 0, confirmedQty: line.qty, unitPrice: 0, ...line }, dayNo(today));
    const hit = rules.filter((r) => ruleApplies(r, facts, today)).sort((a, b) => a.priority - b.priority || specificity(b) - specificity(a) || String(a.id).localeCompare(String(b.id)))[0];
    return hit || DEFAULT_RULE;
}

function sorter(sort) {
    return (a, b) => {
        for (const s of sort) {
            const x = a[s.field]; const y = b[s.field];
            if (x === y) continue;
            if (x === undefined || x === null || x === '') return 1;
            if (y === undefined || y === null || y === '') return -1;
            const r = x < y ? -1 : 1;
            return s.dir === 'desc' ? -r : r;
        }
        return String(a.batch).localeCompare(String(b.batch));
    };
}

/**
 * Pick batches for one line. line: { qty, casePack, poMrp?, lastShippedMfgDate? ... }, batches: [{ batch, qty, mfgDate,
 * expiryDate, mrp, batchStatus, storageLocation, manufacturingPlant }]. -> { rule, picks, excluded, pickedQty, shortQty, ok, explanation }
 */
function pickBatches(line, batches, rule, { keyDate, used = {} } = {}) {
    const keyDay = dayNo(keyDate || new Date().toISOString().slice(0, 10));
    const excluded = [];
    const eligible = [];
    for (const raw of batches) {
        const f = batchFacts({ ...raw, qty: Math.max(0, (Number(raw.qty) || 0) - (used[raw.batch] || 0)) }, keyDay);
        const why = rule.requirements.filter((c) => !reqOk(c, f, keyDay)).map(describe);
        if (rule.options.matchPoMrp && line.poMrp && Math.abs(Number(f.mrp) - Number(line.poMrp)) > 0.009) why.push(`MRP ${f.mrp} is not the PO MRP ${line.poMrp}`);
        if (rule.options.noOlderThanLastShipped && line.lastShippedMfgDate && f.mfgDate && f.mfgDate < line.lastShippedMfgDate) why.push(`Older than the batch last shipped to this customer (${line.lastShippedMfgDate})`);
        if (f.availableQty <= 0) why.push('No free quantity');
        if (why.length) excluded.push({ batch: f.batch, expiryDate: f.expiryDate, remainingShelfLifePct: f.remainingShelfLifePct, qty: f.availableQty, reasons: why });
        else eligible.push(f);
    }
    eligible.sort(sorter(rule.sort));
    const picks = [];
    let need = Number(line.qty) || 0;
    const pack = rule.split.wholeCases && Number(line.casePack) > 1 ? Number(line.casePack) : 1;
    for (const b of eligible) {
        if (need <= 0 || picks.length >= rule.split.maxBatches) break;
        let q = Math.min(need, b.availableQty);
        if (pack > 1) q = Math.floor(q / pack) * pack;
        if (q <= 0 || (rule.split.minQtyPerBatch && q < rule.split.minQtyPerBatch && q < need)) {
            excluded.push({ batch: b.batch, expiryDate: b.expiryDate, remainingShelfLifePct: b.remainingShelfLifePct, qty: b.availableQty, reasons: [`Below the minimum ${rule.split.minQtyPerBatch} per batch`] });
            continue;
        }
        picks.push({ batch: b.batch, qty: q, expiryDate: b.expiryDate, mfgDate: b.mfgDate, mrp: b.mrp, remainingShelfLifePct: b.remainingShelfLifePct, storageLocation: b.storageLocation });
        need -= q;
    }
    const pickedQty = picks.reduce((a, p) => a + p.qty, 0);
    const shortQty = Math.max(0, (Number(line.qty) || 0) - pickedQty);
    const ok = shortQty === 0 || (rule.split.allowPartial && pickedQty > 0);
    const explanation = `${rule.name}: ${picks.length ? `${picks.map((p) => `${p.qty} from ${p.batch} (${p.remainingShelfLifePct}% life)`).join(', ')}` : 'no batch qualifies'}`
        + `${shortQty ? `; ${shortQty} short${rule.split.allowPartial ? ' - ship what qualifies' : ' - line held'}` : ''}${excluded.length ? `; ${excluded.length} batch${excluded.length > 1 ? 'es' : ''} skipped` : ''}.`;
    return { ruleId: rule.id, ruleName: rule.name, picks, excluded, pickedQty, shortQty, ok, explanation };
}

/**
 * Shelf-life floor (days to expiry) that SAP rechecks for a picked batch: the strictest of the rule's
 * day and % requirements, the % converted with that batch's own total shelf life. 0 = no floor.
 */
function minShelfLifeDays(rule, b) {
    let min = 0;
    const total = b.mfgDate && b.expiryDate ? Math.round((Date.parse(b.expiryDate) - Date.parse(b.mfgDate)) / 86400000) : 0;
    for (const c of rule.requirements || []) {
        const v = Number(c.values?.[0]);
        if (!Number.isFinite(v) || !['gte', 'gt'].includes(c.op)) continue;
        const extra = c.op === 'gt' ? 1 : 0;
        if (c.field === 'remainingShelfLifeDays') min = Math.max(min, v + extra);
        if (c.field === 'remainingShelfLifePct' && total > 0) min = Math.max(min, Math.ceil((v / 100) * total) + extra);
    }
    return min;
}

module.exports = { minShelfLifeDays, validateRule, ruleFor, pickBatches, batchFacts, SCOPE_FIELDS, BATCH_FIELDS, OPS, SORTS, SORT_FIELDS, DEFAULT_RULE, BadRule };
