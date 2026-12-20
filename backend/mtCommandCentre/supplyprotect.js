/*
   Supply protection, as in SAP S/4HANA advanced ATP (app "Manage Supply Protection", F4569), for an ECC system that has none.

   Protection object  = material + plant, a time-bucket type (week / month), a validity, a mode.
   Protection group   = a characteristic combination (sold-to, customer group, sales org, channel; empty = any value),
                        a priority (1 = highest) and a protected quantity per bucket (with per-bucket overrides).
   Rules (same as S/4):
     - An order belongs to the highest-priority group whose combination it matches; no match = unprotected demand.
     - Buckets follow the order's requested delivery date. Unused protection expires at the end of its bucket;
       past buckets protect nothing.
     - Orders of a group consume their own group's protection first. Cancelling / rejecting an order gives it back
       (consumption is recomputed from the open orders every time, there is no separate ledger to drift).
     - An order must leave untouched the remaining protection of every group with a HIGHER priority than its own;
       it may use its own group's and lower groups' protection. Unprotected demand respects all groups.
     - Protection is a minimum reserved for a group, not a cap (product allocation is the cap - not this).
   Mode: LOG = show what would be held back, confirm as today (default, to see the impact first);
         ENFORCE = confirm at most the unprotected quantity.
   The same rules are implemented in SAP for orders keyed in SAP (ZCL_MT_SUPPLY_PROTECT, docs/design/SUPPLY_PROTECTION.md).
*/
const DAY = 86400000;
const MODES = ['LOG', 'ENFORCE', 'OFF'];
const BUCKETS = ['WEEK', 'MONTH'];
const CHARS = ['soldTo', 'customerGroup', 'salesOrg', 'distChannel'];
const CODE = /^[0-9A-Z]{1,18}$/;

const iso = (d) => new Date(d).toISOString().slice(0, 10);
/** Today in India (IST, UTC+5:30): a UTC date would still say yesterday until 05:30 IST. */
const todayIst = () => iso(Date.now() + 330 * 60000);
/** Start (ISO date) of the bucket holding a date: Monday of the week, or the 1st of the month. */
function bucketOf(date, type) {
    const d = new Date(`${String(date).slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return null;
    if (type === 'MONTH') return `${iso(d).slice(0, 7)}-01`;
    return iso(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY);
}
const bucketEnd = (start, type) => (type === 'MONTH' ? iso(Date.UTC(+start.slice(0, 4), +start.slice(5, 7), 0)) : iso(Date.parse(`${start}T00:00:00Z`) + 6 * DAY));

const strip0 = (s) => String(s ?? '').trim().toUpperCase().replace(/^0+(?=\d)/, '');
function matches(group, c) {
    for (const k of CHARS) {
        const list = group.match?.[k] || [];
        if (list.length && !list.map(strip0).includes(strip0(c[k]))) return false;
    }
    return true;
}
/** Objects in force for a material / plant on a date (validity on the requested date, not OFF). */
const objectsFor = (objects, material, plant, date) => (objects || []).filter((o) => o.mode !== 'OFF' && strip0(o.material) === strip0(material)
    && String(o.plant).toUpperCase() === String(plant).toUpperCase() && (!o.validFrom || date >= o.validFrom) && (!o.validTo || date <= o.validTo));
const groupOf = (obj, c) => [...(obj.groups || [])].sort((a, b) => a.priority - b.priority).find((g) => matches(g, c)) || null;
const protectedQty = (g, bucket) => Math.max(0, Number(g.byBucket?.[bucket] ?? g.qty) || 0);

/**
 * Remaining protection per group of one object in one bucket. Consumption comes from order lines
 * { soldTo, customerGroup, salesOrg, distChannel, material, plant, requestedDate, qty (confirmed + delivered) }.
 */
function remaining(obj, bucket, lines, skip) {
    const used = new Map();
    for (const l of lines || []) {
        if (skip && skip(l)) continue;
        if (strip0(l.material) !== strip0(obj.material) || String(l.plant).toUpperCase() !== String(obj.plant).toUpperCase()) continue;
        if (bucketOf(l.requestedDate, obj.bucket) !== bucket) continue;
        const g = groupOf(obj, l);
        if (g) used.set(g.id, (used.get(g.id) || 0) + (Number(l.qty) || 0));
    }
    return (obj.groups || []).map((g) => {
        const prot = protectedQty(g, bucket);
        const consumed = Math.min(prot, used.get(g.id) || 0);
        return { id: g.id, name: g.name, priority: g.priority, protected: prot, consumed, remaining: prot - consumed, demand: used.get(g.id) || 0 };
    });
}

/**
 * How much of a requirement may be confirmed out of `free` stock.
 * req = { material, plant, requestedDate, qty, soldTo, customerGroup, salesOrg, distChannel, ref? }
 * -> { confirmable, held, group, mode, enforce, object, bucket, holders:[{name, qty}] }  (held = protection of higher groups it must leave)
 */
function check({ objects, lines, req, free, today = todayIst() }) {
    const qty = Math.max(0, Number(req.qty) || 0);
    const avail = Math.max(0, Number(free) || 0);
    const none = { confirmable: Math.min(qty, avail), held: 0, group: null, mode: null, enforce: false, object: null, bucket: null, holders: [] };
    const date = String(req.requestedDate || today).slice(0, 10);
    const obj = objectsFor(objects, req.material, req.plant, date)[0];
    if (!obj) return none;
    const bucket = bucketOf(date, obj.bucket);
    if (bucketEnd(bucket, obj.bucket) < today) return { ...none, object: obj.id, bucket };
    const own = groupOf(obj, req);
    const rows = remaining(obj, bucket, lines, req.ref ? (l) => l.ref === req.ref : null);
    const holders = rows.filter((r) => r.remaining > 0 && (!own || r.priority < own.priority)).map((r) => ({ name: r.name, priority: r.priority, qty: r.remaining }));
    const held = holders.reduce((a, h) => a + h.qty, 0);
    const confirmable = Math.min(qty, Math.max(0, avail - held));
    const enforce = obj.mode === 'ENFORCE';
    return { confirmable: enforce ? confirmable : Math.min(qty, avail), wouldConfirm: confirmable, held: Math.min(held, avail), group: own ? own.name : null, mode: obj.mode, enforce, object: obj.id, bucket, holders };
}

/** Overview for the screen: every object, current + next bucket, protected / consumed / remaining per group, alerts. */
function overview({ objects, lines, today = todayIst() }) {
    return (objects || []).map((o) => {
        const cur = bucketOf(today, o.bucket);
        const next = bucketOf(iso(Date.parse(`${bucketEnd(cur, o.bucket)}T00:00:00Z`) + DAY), o.bucket);
        const buckets = [cur, next].map((b) => ({ bucket: b, ends: bucketEnd(b, o.bucket), groups: remaining(o, b, lines) }));
        const alerts = [];
        for (const g of buckets[0].groups) {
            if (g.protected > 0 && g.remaining === 0) alerts.push({ tone: 'bad', text: `${g.name}: protection for this ${o.bucket === 'WEEK' ? 'week' : 'month'} is used up (${g.demand} ordered against ${g.protected})` });
            else if (g.protected > 0 && g.consumed / g.protected >= 0.8) alerts.push({ tone: 'warn', text: `${g.name}: ${Math.round((g.consumed / g.protected) * 100)}% of the protection used` });
            else if (g.protected > 0 && g.consumed === 0 && buckets[0].ends <= iso(Date.parse(`${today}T00:00:00Z`) + 2 * DAY)) alerts.push({ tone: 'info', text: `${g.name}: ${g.protected} protected but nothing ordered; it expires on ${buckets[0].ends}` });
        }
        return { ...o, active: (!o.validFrom || today >= o.validFrom) && (!o.validTo || today <= o.validTo) && o.mode !== 'OFF', buckets, alerts };
    });
}

class InvalidProtection extends Error { constructor(m) { super(m); this.status = 400; } }
const date = (v) => (v === undefined || v === null || v === '' ? '' : /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : (() => { throw new InvalidProtection('Dates are YYYY-MM-DD.'); })());
const list = (v, k) => (Array.isArray(v) ? v : []).map((x) => strip0(x)).filter(Boolean).slice(0, 200).map((x) => { if (!CODE.test(x)) throw new InvalidProtection(`${k}: ${x} is not a valid code.`); return x; });

/** Validate and normalise one protection object from the screen. */
function validate(o, idOf) {
    if (!o || typeof o !== 'object') throw new InvalidProtection('Protection object missing.');
    const material = strip0(o.material);
    const plant = String(o.plant ?? '').trim().toUpperCase();
    if (!CODE.test(material)) throw new InvalidProtection('Choose the material.');
    if (!/^[0-9A-Z]{4}$/.test(plant)) throw new InvalidProtection('Choose the plant.');
    const bucket = BUCKETS.includes(o.bucket) ? o.bucket : 'WEEK';
    const mode = MODES.includes(o.mode) ? o.mode : 'LOG';
    const validFrom = date(o.validFrom);
    const validTo = date(o.validTo);
    if (validFrom && validTo && validTo < validFrom) throw new InvalidProtection('Valid to is before valid from.');
    const groups = (Array.isArray(o.groups) ? o.groups : []).slice(0, 20).map((g, i) => {
        const name = String(g?.name ?? '').trim().slice(0, 40);
        if (!name) throw new InvalidProtection(`Group ${i + 1} needs a name.`);
        const qty = Number(g.qty);
        if (!(qty >= 0) || qty > 1e9) throw new InvalidProtection(`${name}: protected quantity must be 0 or more.`);
        const match = Object.fromEntries(CHARS.map((k) => [k, list(g.match?.[k], k)]));
        if (!CHARS.some((k) => match[k].length)) throw new InvalidProtection(`${name}: choose at least one customer, customer group, sales org or channel.`);
        const byBucket = {};
        for (const [b, q] of Object.entries(g.byBucket || {}).slice(0, 60)) { if (bucketOf(b, bucket) !== b) throw new InvalidProtection(`${name}: ${b} is not the start of a ${bucket.toLowerCase()}.`); if (!(Number(q) >= 0)) throw new InvalidProtection(`${name}: quantity for ${b}.`); byBucket[b] = Number(q); }
        return { id: String(g.id || '').slice(0, 40) || idOf(), name, priority: i + 1, qty, match, byBucket };
    });
    if (!groups.length) throw new InvalidProtection('Add at least one protection group.');
    return { id: String(o.id || '').slice(0, 40) || idOf(), material, plant, bucket, mode, validFrom, validTo, groups, note: String(o.note ?? '').slice(0, 200) };
}

/** Order lines -> consumption lines (confirmed open quantity plus what is already delivered). */
const consumptionOf = (worklist) => (worklist || []).map((l) => ({ ref: `${l.salesOrder}/${l.item}`, soldTo: l.soldTo, customerGroup: l.customerGroup, salesOrg: l.salesOrg, distChannel: l.distChannel,
    material: l.material, plant: l.plant, requestedDate: l.requestedDate, qty: Math.max(Number(l.confirmedQty) || 0, Number(l.deliveredQty) || 0) }));

/* The demo engine (b2bmock) runs synchronously: the route primes it with the objects and the consumption it just read.
   In SAP mode the engine in SAP (ZCL_MT_B2B_SO_ENGINE) calls ZCL_MT_SUPPLY_PROTECT itself. */
let primed = null;
const prime = (objects, lines) => { primed = { objects: objects || [], lines: lines || [] }; };
const current = () => primed;

module.exports = { todayIst, objectsFor, groupOf, protectedQty, prime, current, check, overview, validate, remaining, bucketOf, bucketEnd, consumptionOf, MODES, BUCKETS, CHARS, InvalidProtection };
