/*
   Backorder processing (BOP) for Modern Trade: the S/4HANA aATP model (segments -> variant -> run -> approve -> apply)
   with the controls ECC needs on top: four-eyes, a stale check before any SAP write, a fairness cap, invariants.

   Segment   = selection (OR of AND-groups of conditions on order facts) + sort criteria (like Configure BOP Segment).
   Variant   = ordered list of { segment, strategy } (WIN / GAIN / REDISTRIBUTE / FILL / LOSE), first match wins;
               lines in no segment are not touched (as in S/4).
   Strategy  WIN           must be confirmed in full; reported if supply cannot do it
             GAIN          keeps what it has, gets more if possible
             REDISTRIBUTE  may lose (down to the fairness cap of the variant) and may gain
             FILL          may lose (down to the cap), never gains beyond what it had
             LOSE          gives everything back
   Engine    pure + deterministic, per plant|material: cumulative ATP buckets (today, 1-2, 3-7, 8-14 days, later), floors
             placed first (infeasible group = nothing changes, exception), then the remaining supply goes in rank order.
*/
const crypto = require('crypto');

const STRATEGIES = ['WIN', 'GAIN', 'REDISTRIBUTE', 'FILL', 'LOSE'];
const RANK = { WIN: 0, GAIN: 1, REDISTRIBUTE: 2, FILL: 3, LOSE: 4 };
const BUCKETS = ['TODAY', 'D1_2', 'D3_7', 'D8_14', 'LATER'];
const BUCKET_END = [0, 2, 7, 14, Infinity];
const DAY = 86400000;

/** Fields a segment can select on: type drives the operators offered and the value help in the UI. */
const FIELDS = {
    salesOrg: { label: 'Sales organisation', type: 'code', vh: 'salesOrg' },
    distChannel: { label: 'Distribution channel', type: 'code', vh: 'distChannel' },
    division: { label: 'Division', type: 'code', vh: 'division' },
    orderType: { label: 'Sales document type', type: 'code', vh: 'orderType' },
    customerGroup: { label: 'Customer group', type: 'code', vh: 'customerGroup' },
    soldTo: { label: 'Sold-to party', type: 'code', vh: 'soldTo' },
    shipTo: { label: 'Ship-to party', type: 'code', vh: 'shipTo' },
    plant: { label: 'Plant', type: 'code', vh: 'plant' },
    material: { label: 'Material', type: 'code', vh: 'material' },
    materialGroup: { label: 'Material group', type: 'code', vh: 'materialGroup' },
    deliveryPriority: { label: 'Delivery priority', type: 'code', vh: 'deliveryPriority' },
    source: { label: 'Order source', type: 'code', options: ['EDI', 'PORTAL', 'EMAIL', 'MANUAL', 'SAP'] },
    promotion: { label: 'Promotion order', type: 'bool' },
    hasAppointment: { label: 'Has delivery appointment', type: 'bool' },
    hasCustomerPo: { label: 'Has customer PO', type: 'bool' },
    requestedInDays: { label: 'Requested in (days)', type: 'number' },
    orderAgeDays: { label: 'Order age (days)', type: 'number' },
    openQty: { label: 'Open quantity', type: 'number' },
    lineValue: { label: 'Open value (Rs)', type: 'number' },
};
const OPS = { code: ['in', 'notIn', 'startsWith'], bool: ['isTrue', 'isFalse'], number: ['gt', 'gte', 'lt', 'lte', 'between'] };
const SORTABLE = { requestedDate: 'Requested date', createdOn: 'Order date', orderAgeDays: 'Order age', lineValue: 'Open value', score: 'Priority score', customerPoDate: 'PO date', appointmentAt: 'Appointment' };

class InvalidSegment extends Error { constructor(m) { super(m); this.status = 400; } }

// ---------------------------------------------------------------- validation of segments / variants

const CODE_RE = /^[A-Za-z0-9_\-/.]{1,18}$/;
function validateCondition(c) {
    const f = FIELDS[c?.field];
    if (!f) throw new InvalidSegment(`Unknown field ${String(c?.field).slice(0, 30)}`);
    if (!OPS[f.type].includes(c.op)) throw new InvalidSegment(`Operator ${String(c.op).slice(0, 12)} is not allowed for ${f.label}`);
    if (f.type === 'code') {
        const vals = (Array.isArray(c.values) ? c.values : []).map((v) => String(v).trim()).filter(Boolean);
        if (!vals.length || vals.length > 200 || vals.some((v) => !CODE_RE.test(v))) throw new InvalidSegment(`${f.label}: give 1-200 valid codes`);
        return { field: c.field, op: c.op, values: [...new Set(vals)] };
    }
    if (f.type === 'number') {
        const a = Number(c.values?.[0]);
        const b = c.op === 'between' ? Number(c.values?.[1]) : undefined;
        if (!Number.isFinite(a) || (c.op === 'between' && (!Number.isFinite(b) || b < a))) throw new InvalidSegment(`${f.label}: give a valid number${c.op === 'between' ? ' range' : ''}`);
        return { field: c.field, op: c.op, values: c.op === 'between' ? [a, b] : [a] };
    }
    return { field: c.field, op: c.op, values: [] };
}

function validateSegment(s) {
    const name = String(s?.name || '').trim();
    if (name.length < 3 || name.length > 60) throw new InvalidSegment('Segment name: 3-60 characters');
    const groups = (Array.isArray(s.groups) ? s.groups : []).filter((g) => Array.isArray(g) && g.length);
    if (!groups.length || groups.length > 10) throw new InvalidSegment('A segment needs 1-10 condition groups');
    if (groups.some((g) => g.length > 12)) throw new InvalidSegment('At most 12 conditions per group');
    const sort = (Array.isArray(s.sort) ? s.sort : []).slice(0, 5).map((x) => {
        if (!SORTABLE[x?.field]) throw new InvalidSegment(`Cannot sort by ${String(x?.field).slice(0, 20)}`);
        return { field: x.field, dir: x.dir === 'desc' ? 'desc' : 'asc' };
    });
    return { name, description: String(s.description || '').trim().slice(0, 200), groups: groups.map((g) => g.map(validateCondition)), sort };
}

function validateVariant(v, segmentIds) {
    const name = String(v?.name || '').trim();
    if (name.length < 3 || name.length > 60) throw new InvalidSegment('Variant name: 3-60 characters');
    const steps = (Array.isArray(v.steps) ? v.steps : []).map((x) => {
        if (!segmentIds.has(x?.segmentId)) throw new InvalidSegment('A variant step points to a segment that does not exist');
        if (!STRATEGIES.includes(x.strategy)) throw new InvalidSegment(`Unknown strategy ${String(x.strategy).slice(0, 15)}`);
        return { segmentId: x.segmentId, strategy: x.strategy };
    });
    if (!steps.length || steps.length > 30) throw new InvalidSegment('A variant needs 1-30 segment steps');
    if (new Set(steps.map((x) => x.segmentId)).size !== steps.length) throw new InvalidSegment('A segment can be used once per variant');
    const num = (x, d, lo, hi) => { const n = Number(x); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
    return {
        name, description: String(v.description || '').trim().slice(0, 200), steps,
        settings: {
            maxReductionPct: num(v.settings?.maxReductionPct, 100, 0, 100),
            fairnessCapPct: num(v.settings?.fairnessCapPct, 20, 0, 100),
            highValueImpact: num(v.settings?.highValueImpact, 200000, 0, 1e10),
            protectAppointmentHours: num(v.settings?.protectAppointmentHours, 24, 0, 168),
            freezeExpiredPo: v.settings?.freezeExpiredPo !== false,
        },
    };
}

// ---------------------------------------------------------------- facts + matching

const dayNo = (d) => (d ? Math.floor(new Date(d).getTime() / DAY) : null);

function facts(l, keyDay) {
    const open = Math.max(0, l.requestedQty - l.deliveredQty);
    return {
        ...l,
        hasAppointment: !!l.appointmentAt, hasCustomerPo: !!l.customerPo,
        requestedInDays: l.requestedDate ? dayNo(l.requestedDate) - keyDay : 0,
        orderAgeDays: l.createdOn ? keyDay - dayNo(l.createdOn) : 0,
        openQty: open, lineValue: Math.round(open * (l.unitPrice || 0)),
    };
}

function condOk(c, f) {
    const v = f[c.field];
    switch (c.op) {
        case 'in': return c.values.some((x) => String(x).toUpperCase() === String(v ?? '').toUpperCase());
        case 'notIn': return !c.values.some((x) => String(x).toUpperCase() === String(v ?? '').toUpperCase());
        case 'startsWith': return c.values.some((x) => String(v ?? '').toUpperCase().startsWith(String(x).toUpperCase()));
        case 'isTrue': return v === true;
        case 'isFalse': return v !== true;
        case 'gt': return Number(v) > c.values[0];
        case 'gte': return Number(v) >= c.values[0];
        case 'lt': return Number(v) < c.values[0];
        case 'lte': return Number(v) <= c.values[0];
        case 'between': return Number(v) >= c.values[0] && Number(v) <= c.values[1];
        default: return false;
    }
}
const segmentMatches = (seg, f) => seg.groups.some((g) => g.every((c) => condOk(c, f)));

// ---------------------------------------------------------------- engine

function bucketOf(date, keyDay) {
    const d = (dayNo(date) ?? keyDay) - keyDay;
    return BUCKET_END.findIndex((end) => d <= end);
}

class Ledger {
    constructor(cap) { this.cap = cap; this.placed = BUCKETS.map(() => 0); }
    used(k) { let s = 0; for (let i = 0; i <= k; i++) s += this.placed[i]; return s; }
    headroom(b) { let h = Infinity; for (let k = b; k < BUCKETS.length; k++) h = Math.min(h, this.cap[k] - this.used(k)); return h; }
    place(b, q) { this.placed[b] += q; }
    violations() { return BUCKETS.map((_, k) => k).filter((k) => this.used(k) > this.cap[k] + 1e-9); }
}

const roundPack = (q, pack) => (pack > 1 ? Math.floor(q / pack) * pack : Math.floor(q));

function score(f, maxPrice, keyDay) {
    const tier = ({ Z1: 1, Z4: 0.8, Z2: 0.6, Z3: 0.2 })[f.customerGroup] ?? 0.4;
    const urgentDay = Math.min(...[f.appointmentAt, f.poValidTo, f.requestedDate].filter(Boolean).map(dayNo), keyDay + 14);
    const urgency = Math.max(0, Math.min(1, 1 - (urgentDay - keyDay) / 14));
    const age = Math.max(0, Math.min(1, f.orderAgeDays / 30));
    const promo = f.promotion ? 1 : 0;
    const demand = f.openQty;
    const base = Math.max(0, Math.min(demand, f.confirmedQty - f.deliveredQty));
    const deficit = demand > 0 ? 1 - base / demand : 0;
    const margin = maxPrice > 0 ? (f.unitPrice || 0) / maxPrice : 0;
    const s = 30 * tier + 20 * urgency + 15 * age + 15 * promo + 10 * deficit + 10 * margin;
    return Math.round(Math.max(0, Math.min(100, s)) * 10) / 10;
}

function sortBy(criteria) {
    return (a, b) => {
        for (const c of criteria || []) {
            const x = a.f[c.field]; const y = b.f[c.field];
            if (x === y) continue;
            if (x === undefined || x === null || x === '') return 1;
            if (y === undefined || y === null || y === '') return -1;
            const r = x < y ? -1 : 1;
            return c.dir === 'desc' ? -r : r;
        }
        return 0;
    };
}

/**
 * lines: worklist rows; supply: { 'plant|material': [{bucket, atpQty}] }; variant: validated; segments: {id: segment}.
 * -> { lines:[...], groups:[...], totals }
 */
function runAllocation({ lines, supply, variant, segments, keyDate, protection }) {
    const SP = require('./supplyprotect');
    const keyIso = keyDate || SP.todayIst(); // India date: a UTC date is still yesterday until 05:30 IST
    const keyDay = dayNo(keyIso);
    const st = variant.settings;
    const byGroup = new Map();
    for (const l of lines) {
        const k = `${l.plant}|${l.material}`;
        if (!byGroup.has(k)) byGroup.set(k, []);
        byGroup.get(k).push(l);
    }
    const outLines = [];
    const groups = [];
    for (const gk of [...byGroup.keys()].sort()) {
        const raw = byGroup.get(gk);
        const maxPrice = Math.max(0, ...raw.map((l) => l.unitPrice || 0));
        const items = raw.map((l) => {
            const f = facts(l, keyDay);
            const demand = f.openQty;
            const baseline = Math.max(0, Math.min(demand, f.confirmedQty - f.deliveredQty));
            const pack = Math.max(1, Number(l.casePack) || 1);
            let stepIdx = -1;
            for (let i = 0; i < variant.steps.length; i++) { const seg = segments[variant.steps[i].segmentId]; if (seg && segmentMatches(seg, f)) { stepIdx = i; break; } }
            const strategy = stepIdx >= 0 ? variant.steps[stepIdx].strategy : null;
            let status = 'ELIGIBLE'; let reason = '';
            if (demand <= 0) { status = 'EXCLUDED'; reason = 'Fully delivered'; }
            else if (!strategy) { status = 'NOT_IN_SEGMENT'; reason = 'In no segment of the variant'; }
            else if (f.pickedQty > 0) { status = 'FROZEN'; reason = 'Picking started'; }
            else if (f.fixedDateQty) { status = 'FROZEN'; reason = 'Fixed date and quantity'; }
            else if (f.deliveryBlock) { status = 'FROZEN'; reason = `Delivery block ${f.deliveryBlock}`; }
            else if (f.creditBlocked) { status = 'FROZEN'; reason = 'Credit block'; }
            else if (st.freezeExpiredPo && f.poValidTo && dayNo(f.poValidTo) < keyDay) { status = 'FROZEN'; reason = 'Customer PO expired'; }
            else if (f.appointmentAt && st.protectAppointmentHours > 0 && new Date(f.appointmentAt).getTime() - Date.now() < st.protectAppointmentHours * 3600000) { status = 'FROZEN'; reason = `Appointment within ${st.protectAppointmentHours} h`; }
            let floor = baseline; let ceiling = baseline;
            if (status === 'ELIGIBLE') {
                const cut = roundPack(baseline * st.maxReductionPct / 100, pack);
                if (strategy === 'WIN' || strategy === 'GAIN') { floor = baseline; ceiling = demand; }
                else if (strategy === 'REDISTRIBUTE') { floor = baseline - cut; ceiling = demand; }
                else if (strategy === 'FILL') { floor = baseline - cut; ceiling = baseline; }
                else { floor = 0; ceiling = 0; }
            }
            const seg = stepIdx >= 0 ? segments[variant.steps[stepIdx].segmentId] : null;
            return { l, f: { ...f, score: score(f, maxPrice, keyDay) }, key: `${l.salesOrder}/${l.item}/${l.scheduleLine || '0001'}`, demand, baseline, floor, ceiling, pack, strategy,
                stepIdx, segmentName: seg?.name || '', status, reason, proposed: floor,
                reqBucket: bucketOf(l.requestedDate, keyDay), floorBucket: Math.max(bucketOf(l.requestedDate, keyDay), bucketOf(l.confirmedDate || l.requestedDate, keyDay)) };
        });
        // supply protection (S/4: BOP runs the ATP check, so it respects protection): a line may only GAIN stock that is not
        // kept for a higher-priority protection group; that group's own proposed lines consume its protection first.
        const [gPlant, gMaterial] = gk.split('|');
        const spObj = protection?.objects?.length ? SP.objectsFor(protection.objects, gMaterial, gPlant, keyIso)[0] : null;
        if (spObj) for (const d of items) { const b = SP.bucketOf(d.l.requestedDate || keyIso, spObj.bucket); d.sp = { g: SP.groupOf(spObj, d.l), bucket: SP.bucketEnd(b, spObj.bucket) < keyIso ? null : b }; }
        const keptFor = (d) => {
            if (!spObj || !d.sp.bucket) return { held: 0, who: [] };
            let held = 0; const who = [];
            for (const g of spObj.groups) {
                if (d.sp.g && g.priority >= d.sp.g.priority) continue;
                const used = items.filter((x) => x.sp.g?.id === g.id && x.sp.bucket === d.sp.bucket).reduce((a, x) => a + x.proposed, 0);
                const rem = Math.max(0, SP.protectedQty(g, d.sp.bucket) - used);
                if (rem > 0) { held += rem; who.push(`${g.name} ${rem}`); }
            }
            return { held, who };
        };
        // supply: cumulative free ATP per bucket (missing bucket inherits the previous one) + what the lines hold today
        const rows = supply[gk] || [];
        const free = []; let last = 0;
        for (const b of BUCKETS) { const r = rows.find((x) => x.bucket === b); if (r) last = Number(r.atpQty) || 0; free.push(last); }
        const cap = BUCKETS.map((_, k) => free[k] + items.filter((d) => bucketOf(d.l.confirmedDate || d.l.requestedDate, keyDay) <= k).reduce((a, d) => a + d.baseline, 0));
        const ledger = new Ledger(cap);
        const fixed = items.filter((d) => d.status !== 'ELIGIBLE');
        for (const d of fixed) ledger.place(d.floorBucket, d.baseline);
        const elig = items.filter((d) => d.status === 'ELIGIBLE');
        for (const d of elig) ledger.place(d.floorBucket, d.floor);
        let groupStatus = 'OK'; const exceptions = [];
        if (ledger.violations().length) {
            groupStatus = 'INFEASIBLE';
            exceptions.push('Protected quantities exceed the supply - nothing is changed in this group');
            for (const d of elig) d.proposed = d.baseline;
        } else {
            const order = elig.filter((d) => d.ceiling > d.proposed).sort((a, b) => RANK[a.strategy] - RANK[b.strategy] || a.stepIdx - b.stepIdx
                || sortBy(segments[variant.steps[a.stepIdx].segmentId]?.sort)(a, b) || b.f.score - a.f.score
                || String(a.l.requestedDate).localeCompare(String(b.l.requestedDate)) || a.key.localeCompare(b.key));
            order.forEach((d, i) => { d.rank = i + 1; });
            for (const d of order) {
                const room = ledger.headroom(d.reqBucket);
                let q = Math.min(d.ceiling - d.proposed, Math.max(0, room));
                if (spObj && q > 0) {
                    const k = keptFor(d);
                    const allowed = Math.max(0, Math.min(q, room - k.held));
                    if (allowed < q) {
                        d.spNote = `${spObj.mode === 'ENFORCE' ? 'Supply protection' : 'Supply protection (log only)'}: ${q - allowed} ${spObj.mode === 'ENFORCE' ? 'kept' : 'would be kept'} for ${k.who.join(', ')}`;
                        if (spObj.mode === 'ENFORCE') q = allowed;
                    }
                }
                if (d.proposed + q < d.demand) q = roundPack(q, d.pack);
                if (q > 0) { d.proposed += q; ledger.place(d.reqBucket, q); }
            }
            for (const d of elig) if (d.strategy === 'WIN' && d.proposed < d.demand) exceptions.push(`WIN not met for ${d.key}: ${d.proposed} of ${d.demand}`);
        }
        // approvals + explanations
        let benefit = 0; let harm = 0;
        for (const d of items) {
            const delta = d.proposed - d.baseline;
            const value = Math.round(Math.abs(delta) * (d.l.unitPrice || 0));
            const flags = [];
            if (delta < 0) { flags.push('DECONFIRMATION'); harm += value; } else if (delta > 0) benefit += value;
            if (delta < 0 && d.baseline > 0 && (-delta / d.baseline) * 100 > st.fairnessCapPct) flags.push('ABOVE_FAIRNESS_CAP');
            if (delta < 0 && value > st.highValueImpact) flags.push('HIGH_VALUE_IMPACT');
            const approval = flags.includes('ABOVE_FAIRNESS_CAP') || flags.includes('HIGH_VALUE_IMPACT') ? 'ELEVATED' : delta !== 0 ? 'CHECKER' : 'NONE';
            const why = d.status !== 'ELIGIBLE' ? `${d.status === 'NOT_IN_SEGMENT' ? 'Not processed' : 'Unchanged'}: ${d.reason}.`
                : groupStatus !== 'OK' ? 'Unchanged: the group is infeasible.'
                    : `${d.strategy} via segment "${d.segmentName}" (rank ${d.rank || '-'}, score ${d.f.score}). ${delta > 0 ? `Gains ${delta}` : delta < 0 ? `Gives back ${-delta}` : 'No change'} - confirmed ${d.proposed} of ${d.demand} open.${d.spNote ? ` ${d.spNote}.` : ''}`;
            outLines.push({
                key: d.key, salesOrder: d.l.salesOrder, item: d.l.item, scheduleLine: d.l.scheduleLine || '0001', plant: d.l.plant, material: d.l.material, materialText: d.l.materialText,
                soldTo: d.l.soldTo, soldToName: d.l.soldToName, shipTo: d.l.shipTo, customerGroup: d.l.customerGroup, requestedDate: d.l.requestedDate, uom: d.l.uom, unitPrice: d.l.unitPrice,
                demand: d.demand, baseline: d.baseline, floor: d.floor, proposed: d.proposed, delta, strategy: d.strategy, segment: d.segmentName, rank: d.rank || null, score: d.f.score,
                status: d.status, reason: d.reason, approval, flags, explanation: why, protection: d.spNote || null, etag: d.l.etag, group: gk,
                targetPriority: d.strategy && d.status === 'ELIGIBLE' ? String((RANK[d.strategy] + 1) * 10 + Math.min(9, Math.max(0, (d.rank || 1) - 1))).padStart(2, '0').slice(-2) : null,
            });
        }
        const sum = (k) => items.reduce((a, d) => a + d[k], 0);
        groups.push({ key: gk, plant: gk.split('|')[0], material: gk.split('|')[1], materialText: raw[0].materialText, status: groupStatus, exceptions, freeAtp: free[4], pool: cap[4],
            demand: sum('demand'), baseline: sum('baseline'), proposed: sum('proposed'), lines: items.length, changed: items.filter((d) => d.proposed !== d.baseline).length,
            fillBefore: sum('demand') ? Math.round((sum('baseline') / sum('demand')) * 1000) / 10 : 100, fillAfter: sum('demand') ? Math.round((sum('proposed') / sum('demand')) * 1000) / 10 : 100,
            benefit, harm });
        assertInvariants(items, groupStatus, ledger);
    }
    const changed = outLines.filter((l) => l.delta !== 0);
    const totals = {
        lines: outLines.length, groups: groups.length, changed: changed.length,
        gained: changed.filter((l) => l.delta > 0).reduce((a, l) => a + l.delta, 0), lost: changed.filter((l) => l.delta < 0).reduce((a, l) => a - l.delta, 0),
        infeasible: groups.filter((g) => g.status !== 'OK').length, elevated: outLines.filter((l) => l.approval === 'ELEVATED').length,
        approval: outLines.some((l) => l.approval === 'ELEVATED') ? 'ELEVATED' : changed.length ? 'CHECKER' : 'NONE',
        benefit: groups.reduce((a, g) => a + g.benefit, 0), harm: groups.reduce((a, g) => a + g.harm, 0),
    };
    return { lines: outLines, groups, totals };
}

function assertInvariants(items, groupStatus, ledger) {
    for (const d of items) {
        const bad = !Number.isInteger(d.proposed) || d.proposed < 0 || d.proposed > d.demand
            || (d.status !== 'ELIGIBLE' && d.proposed !== d.baseline)
            || (groupStatus === 'OK' && d.status === 'ELIGIBLE' && d.proposed < d.floor);
        if (bad) throw Object.assign(new Error(`Allocation invariant broken for ${d.key}`), { status: 500 });
    }
    if (groupStatus === 'OK' && ledger.violations().length) throw Object.assign(new Error('Allocation exceeds supply'), { status: 500 });
}

const hashOf = (x) => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

module.exports = { runAllocation, validateSegment, validateVariant, segmentMatches, facts, FIELDS, OPS, SORTABLE, STRATEGIES, BUCKETS, InvalidSegment, hashOf };
