/*
   Saved Distribution Planning plans and the SAP stock transport orders (STOs) made from them.
   A planner saves the plan lines of the Raam Baan / Pinaka sheets (what is to be dispatched); the saved plan lists the POs that follow from it:
   ONE PO per supplying plant -> receiving plant pair, with every planned material of that pair as an item (Unit -> Depot, MWH -> Depot and Depot -> Depot alike).
   Nothing is posted to SAP until a user with plan.po asks for it: "Check" runs SAP's own validation without creating anything, "Create" posts the PO and keeps the PO number.
   Own table emami_apps.tms_dp_plan. Routes (mounted under /api/me/smartruck-tms/planning/plans):
     GET /            list           GET /:id            plan with lines and POs
     POST /           save           POST /:id/sto       { keys?: [poKey], test?: bool }  check or create
     DELETE /:id      only while no PO has been created
     POST /:id/release  HO releases this plan as THE final version of its day (plan.release): every PO must be created; an earlier release of the same day is superseded; each dispatch plant gets its summary mail (PO number + line item numbers)
     GET /:id/tracker where every PO is in the chain: PO -> mail -> indent -> truck -> OBD -> shipment -> invoice + e-way bill -> transit -> POD -> transporter invoice -> costing / SES -> goods receipt
*/
const express = require('express');

class PlanError extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
const str = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);
const LEGS = { 1: 'Unit → depot / MWH', 2: 'MWH → depot', 3: 'Depot → depot' };
const MAX_LINES = 20000;

/** Plan lines -> clean lines (throws on bad input). */
function cleanLines(lines) {
    if (!Array.isArray(lines) || !lines.length) throw new PlanError('The plan has no lines to save.');
    if (lines.length > MAX_LINES) throw new PlanError(`At most ${MAX_LINES} lines per plan.`);
    return lines.map((l, i) => {
        const material = str(l.material, 18).replace(/^0+(?=\d)/, ''), from = str(l.from, 4).toUpperCase(), to = str(l.to, 4).toUpperCase();
        const pcs = Math.round(Number(l.pcs));
        if (!/^[A-Za-z0-9]{1,18}$/.test(material)) throw new PlanError(`Line ${i + 1}: material code is not valid.`);
        if (!/^[A-Z0-9]{2,4}$/.test(from) || !/^[A-Z0-9]{2,4}$/.test(to)) throw new PlanError(`Line ${i + 1}: from / to plant is not valid.`);
        if (from === to) throw new PlanError(`Line ${i + 1}: from and to plant are the same (${from}).`);
        if (!Number.isFinite(pcs) || pcs < 1 || pcs > 1e8) throw new PlanError(`Line ${i + 1}: quantity must be a whole number of pieces above zero.`);
        const leg = [1, 2, 3].includes(Number(l.leg)) ? Number(l.leg) : 0;
        return { material, desc: str(l.desc, 80), from, to, leg, pcs, cases: Math.round((Number(l.cases) || 0) * 100) / 100, truck: str(l.truck, 12), crit: !!l.crit };
    });
}

/** Lines -> POs: one per from -> to pair, materials merged and sorted. ref = TT<planId>-<n> (SAP keeps it in the PO's "your reference", 12 characters). */
function buildPos(lines, planId) {
    const g = new Map();
    for (const l of lines) {
        const k = `${l.from}>${l.to}`, e = g.get(k) || { key: k, from: l.from, to: l.to, legs: new Set(), items: new Map() };
        e.legs.add(l.leg);
        const it = e.items.get(l.material) || { matnr: l.material, desc: l.desc, qty: 0, cases: 0 };
        it.qty += l.pcs; it.cases = Math.round((it.cases + l.cases) * 100) / 100; e.items.set(l.material, it); g.set(k, e);
    }
    return [...g.values()].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)).map((e, i) => ({
        n: i + 1, key: e.key, ref: `TT${planId}-${i + 1}`, from: e.from, to: e.to, kind: [...e.legs].filter(Boolean).sort().map((x) => LEGS[x]).join(' + ') || 'Transfer',
        items: [...e.items.values()].sort((a, b) => a.matnr.localeCompare(b.matnr)), status: 'Pending',
    }));
}

const { ewbOk, senderSteps, receiverSteps, left: tripLeftFlow } = require('./tmsSenderFlow');

/** Who does each step of the PO chain (the role-wise flow): planner = HO dispatch planner, sender / receiver = the supplying / receiving depot, transporter = the carrier. */
const STEP_OWNER = { po: 'planner', mail: 'planner', indent: 'sender', truck: 'transporter', obd: 'sender', shipment: 'sender', invoice: 'sender', transit: 'transporter', delivered: 'receiver', tinv: 'transporter', cost: 'receiver', migo: 'receiver', approve: 'approver' };
const OWNER_LABEL = { planner: 'HO Dispatch Planner', sender: 'Sender depot', receiver: 'Receiver depot', transporter: 'Transporter', approver: 'HO Invoice Approver' };
/** Roles that may act for an owner. Depot User / Depot Head are the older depot roles and keep working for both depot sides. */
const OWNER_ROLES = { planner: ['Distribution Planner', 'HO Logistics'], sender: ['Sender Depot', 'Depot User', 'Depot Head', 'HO Logistics'], receiver: ['Receiver Depot', 'Depot User', 'Depot Head', 'HO Logistics'], transporter: ['Carrier Vendor'], approver: ['HO Invoice Approver', 'HO Logistics'] };
const PLANT_SCOPED = new Set(['Sender Depot', 'Receiver Depot']);

/** May a user with these roles / plants act on a step of this owner at this plant? Sender / Receiver Depot: own plants only; the older depot roles see every plant until plants are set on the user. */
function visible(roles, plants, owner, plant) {
    const mine = roles.filter((r) => OWNER_ROLES[owner].includes(r)); if (!mine.length) return false;
    const open = mine.some((r) => !PLANT_SCOPED.has(r) && !(['Depot User', 'Depot Head'].includes(r) && plants.size));
    return open || !plant || plants.has(plant);
}

/** The trips (shipments) of a PO, through its indent items. */
function tripsOf(po, planId, db) {
    const inds = (db.indents || []).filter((i) => i.poRef && i.poRef.planId === planId && i.poRef.poKey === po.key && i.status !== 'Cancelled');
    const orders = new Set(inds.flatMap((i) => (i.items || []).filter((it) => it.status !== 'Cancelled' && !it.replacedBy).map((it) => it.orderId)).filter(Boolean));
    return (db.shipments || []).filter((s) => orders.has(s.orderId) && s.status !== 'Cancelled');
}

/** Goods in transit: every trip that has left and is not received yet, from created POs of the plans. Planner roles see all; depots only trips from / to their plants. Pure. */
function gitOf(plans, db, user, nowMs = Date.now()) {
    const roles = user.roles || [], admin = roles.includes('Admin'), plants = new Set((user.plants || []).map((x) => String(x).toUpperCase()));
    const out = [];
    for (const plan of plans) for (const po of plan.pos) {
        if (po.status !== 'Created') continue;
        if (!admin && !(visible(roles, plants, 'planner', '') || visible(roles, plants, 'sender', po.from) || visible(roles, plants, 'receiver', po.to))) continue;
        for (const s of tripsOf(po, plan.id, db)) {
            if (!tripLeftFlow(s) || s.receipt || s.status === 'Completed') continue;
            const dep = s.departedAt ? Date.parse(s.departedAt) : NaN, eta = s.etaAt ? Date.parse(s.etaAt) : NaN;
            out.push({ planId: plan.id, poKey: po.key, poNumber: po.poNumber || '', from: po.from, to: po.to, sin: s.sin, vehicleNo: s.vehicleNo || '', status: s.status, departedAt: s.departedAt || '', etaAt: s.etaAt || '',
                hours: Number.isFinite(dep) ? Math.round((nowMs - dep) / 360000) / 10 : null, late: Number.isFinite(eta) && eta < nowMs, delayH: s.delayH || 0 });
        }
    }
    return out.sort((a, b) => (b.hours || 0) - (a.hours || 0));
}

/** The open work of a user: for every created PO the one step that is waiting (the first not done), if this user's role owns it and (depot roles) the plant is theirs. Pure. */
function tasksOf(plans, db, user, nowMs = Date.now()) {
    const roles = user.roles || [], admin = roles.includes('Admin'), plants = new Set((user.plants || []).map((x) => String(x).toUpperCase()));
    const out = [];
    for (const plan of plans) for (const po of plan.pos) {
        if (po.status !== 'Created') continue;
        const step = trackerOf(po, plan.id, db, nowMs).find((x) => x.state === 'active'); if (!step) continue;
        const owner = STEP_OWNER[step.key]; if (owner === 'approver') continue;      // invoice checks are listed from the invoices themselves
        const plant = owner === 'receiver' ? po.to : owner === 'sender' ? po.from : '';
        if (!admin && !visible(roles, plants, owner, plant)) continue;
        const trips = owner === 'sender' || owner === 'receiver' ? tripsOf(po, plan.id, db).map((s) => { const st = (owner === 'sender' ? senderSteps : receiverSteps)(s, nowMs), a = st.find((x) => x.state === 'active'); return { sin: s.sin, vehicleNo: s.vehicleNo || '', done: st.filter((x) => x.state === 'done').length, total: st.length, next: a ? a.label : 'Complete' }; }) : [];
        out.push({ trips, planId: plan.id, planName: plan.name || '', planDate: plan.planDate, poKey: po.key, poNumber: po.poNumber || '', from: po.from, to: po.to, plant, step: step.key, label: step.label, detail: step.detail, owner, ownerLabel: OWNER_LABEL[owner], savedAt: plan.savedAt });
    }
    return out.sort((a, b) => String(b.planDate).localeCompare(String(a.planDate)) || a.plant.localeCompare(b.plant) || a.poKey.localeCompare(b.poKey));
}

/** One PO -> its steps (pure; db = the Logistic Hub state). Each step: { key, label, state: done | active | todo, detail }. The first step not done is the active one. */
function trackerOf(po, planId, db, nowMs = Date.now()) {
    const inds = (db.indents || []).filter((i) => i.poRef && i.poRef.planId === planId && i.poRef.poKey === po.key && i.status !== 'Cancelled');
    const items = inds.flatMap((i) => (i.items || []).filter((it) => it.status !== 'Cancelled' && !it.replacedBy).map((it) => ({ i, it })));
    const asked = items.reduce((a, x) => a + (x.it.vehicles || 0), 0), given = items.filter((x) => x.it.status === 'Submitted').reduce((a, x) => a + (x.it.units || []).length, 0);
    const orders = new Set(items.map((x) => x.it.orderId).filter(Boolean));
    const ships = (db.shipments || []).filter((s) => orders.has(s.orderId) && s.status !== 'Cancelled');
    const sins = new Set(ships.map((s) => s.sin)), tinv = (db.invoices || []).filter((v) => sins.has(v.sin));
    const invs = ships.flatMap((s) => s.invoices || []), withBill = invs.filter((i) => ewbOk(i, nowMs));
    const obd = [...new Set(ships.flatMap((s) => (s.obd ? [s.obd.number] : (s.deliveries || []).map((d) => d.no))))].join(', ');
    const shipNo = [...new Set(ships.map((s) => (s.sapShipment && s.sapShipment.number) || s.eccShipmentNo).filter(Boolean))].join(', ');
    const st = ships.map((s) => s.sapStatus).filter(Boolean), bills = [...new Set(ships.map((s) => s.billing && s.billing.number).filter(Boolean))];
    const steps = [
        { key: 'po', label: 'STO PO in SAP', done: po.status === 'Created', detail: po.status === 'Created' ? `PO ${po.poNumber} (${po.docType || '?'}) ${po.from} → ${po.to}` : po.status === 'Failed' ? `Failed: ${po.message}` : 'Not created yet' },
        { key: 'mail', label: 'Mail to supplying and receiving depot', done: !!(po.mail && po.mail.some((m) => m.sent || m.simulated)), detail: !po.mail ? 'After the PO is created' : po.mail.map((m) => `${m.role}${m.to ? ` ${m.to}` : ''}: ${m.sent ? 'sent' : m.simulated ? 'prepared (simulated, not sent)' : m.error || 'not sent'}`).join(' · ') },
        { key: 'indent', label: 'Indent (truck placement) sent to transporters', done: inds.length > 0, detail: inds.length ? inds.map((i) => `${i.id} ${i.status}`).join(', ') : 'No indent raised for this PO yet' },
        { key: 'truck', label: 'Truck allocated by the transporter', done: asked > 0 && given >= asked, detail: asked ? `${given} of ${asked} vehicle(s) given` : '—' },
        { key: 'obd', label: 'OBD by the supplying depot', done: ships.length > 0 && ships.every((s) => (s.obd && s.obd.number) || (s.deliveries || []).length), detail: obd || 'Not created yet' },
        { key: 'shipment', label: 'Shipment against the OBD', done: ships.length > 0 && ships.every((s) => (s.sapShipment && s.sapShipment.number) || s.eccShipmentNo), detail: shipNo || 'Not created yet' },
        { key: 'invoice', label: 'Invoice and e-way bill on the vehicle', done: ships.length > 0 && ships.every((s) => (s.invoices || []).length && s.invoices.every((i) => ewbOk(i, nowMs))), detail: ships.length ? `${bills.length ? `Billing ${bills.join(', ')}. ` : ''}${invs.length} invoice(s) on the vehicle, ${withBill.length} with an active e-way bill` : '—' },
        { key: 'transit', label: 'In transit (tracking)', done: ships.length > 0 && ships.every((s) => ['In Transit', 'At Delivery', 'Completed'].includes(s.status)), detail: ships.length ? ships.map((s) => `${s.vehicleNo} ${s.status}`).join(', ') : '—' },
        { key: 'delivered', label: 'Delivered: LR receipt, POD, expenses', done: ships.length > 0 && ships.every((s) => s.receipt && s.pod), detail: ships.length ? `${ships.filter((s) => s.receipt).length}/${ships.length} received, ${ships.filter((s) => s.pod).length}/${ships.length} POD` : '—' },
        { key: 'tinv', label: 'Transporter invoice against the POD', done: ships.length > 0 && ships.every((s) => tinv.some((v) => v.sin === s.sin && v.invoiceNo)), detail: tinv.length ? tinv.map((v) => `${v.invoiceNo || '—'} ${v.status}`).join(', ') : '—' },
        { key: 'cost', label: 'Shipment costing and SES (POD attached)', done: st.length > 0 && ships.every((s) => s.sapStatus && s.sapStatus.cost && s.sapStatus.cost.entrySheet) || (ships.length > 0 && ships.every((s) => s.eccCost && s.eccCost.status)), detail: st.some((x) => x.cost) ? st.filter((x) => x.cost).map((x) => `cost ${x.cost.no}${x.cost.entrySheet ? `, SES ${x.cost.entrySheet}` : ', no SES yet'}`).join(' · ') : ships.some((s) => s.eccCost) ? ships.filter((s) => s.eccCost).map((s) => `${s.sin} ${s.eccCost.status}`).join(', ') : 'Not done yet (SAP makes the cost and the SES; press Refresh status)' },
        { key: 'approve', label: 'Invoice checked and mail to P2P prepared', done: tinv.length > 0 && tinv.every((v) => v.check && v.check.decision === 'Approved' && v.p2p), detail: tinv.length ? tinv.map((v) => `${v.invoiceNo || '—'} ${v.check ? `checked (${v.check.decision.toLowerCase()})` : 'not checked'}${v.p2p ? ', mail to P2P prepared' : ''}`).join(', ') : '—' },
        { key: 'migo', label: 'Goods receipt (MIGO) at the receiving depot', done: st.some((x) => x.po && x.po.receivedAll), detail: st.some((x) => x.po) ? `Received ${st.map((x) => x.po && x.po.received).filter((x) => x != null).slice(-1)[0] ?? 0} of ${st.map((x) => x.po && x.po.ordered).filter((x) => x != null).slice(-1)[0] ?? 0} pcs` : 'Not read from SAP yet' },
    ];
    let active = false;
    // the SAP actions the planner can run from this tracker, one row per trip (same rules as the trip's SAP steps card)
    const hasObd = (s) => !!(s.obd || (s.deliveries || []).length);
    const act = (s, type, label, done, can, why) => ({ sin: s.sin, vehicleNo: s.vehicleNo, type, label, done, can: !done && can, why: done ? '' : can ? '' : why });
    const actions = {
        obd: ships.map((s) => act(s, 'createObd', 'OBD', hasObd(s), s.status === 'Assigned', 'After the truck is allocated')),
        shipment: ships.map((s) => act(s, 'createSapShipment', 'Shipment', !!((s.sapShipment && s.sapShipment.number) || s.eccShipmentNo), hasObd(s), 'Needs the OBD')),
        invoice: ships.flatMap((s) => [act(s, 'postPgi', 'Goods issue (PGI)', !!((s.pgi && s.pgi.complete) || (s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.goodsIssued)), hasObd(s) && !s.departedAt, 'Needs the OBD, before the truck leaves'), act(s, 'createBilling', 'Invoice', !!(s.billing && s.billing.number), !!s.obd, 'Needs the OBD (after goods issue)')]),
    };
    return steps.map((x) => { const state = x.done ? 'done' : !active ? (active = true, 'active') : 'todo'; const o = { key: x.key, label: x.label, state, detail: x.detail, owner: STEP_OWNER[x.key] }; if (actions[x.key] && actions[x.key].length) o.actions = actions[x.key]; return o; });
}

const IST_MS = 330 * 60000;
const istParts = (ms) => { const d = new Date(ms + IST_MS); return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
const DISPATCH_STEPS = [['po', 'PO identified'], ['obd', 'OBD created (VL10B)'], ['picked', 'Batches picked'], ['loaded', 'Loaded (PGI)'], ['invoiced', 'Invoice and e-way bill on trip'], ['left', 'Truck left']];
const tripLeft = (s) => !!s.departedAt || ['In Transit', 'At Delivery', 'Completed'].includes(s.status);

/** The released plan of a day, seen from the dispatch plants: per plant and lane (one PO each) how many trucks have passed each step. Pure. */
function dashboardOf(plan, db, nowMs = Date.now(), cutoffMin = 21 * 60) {
    const ist = istParts(nowMs), past = plan.planDate === ist.date ? ist.min >= cutoffMin : plan.planDate < ist.date, atRisk = !past && plan.planDate === ist.date && ist.min >= cutoffMin - 180;
    const rows = plan.pos.filter((p) => p.status === 'Created').map((po) => {
        const inds = (db.indents || []).filter((i) => i.poRef && i.poRef.planId === plan.id && i.poRef.poKey === po.key && i.status !== 'Cancelled');
        const items = inds.flatMap((i) => (i.items || []).filter((it) => it.status !== 'Cancelled' && !it.replacedBy));
        const orders = new Set(items.map((it) => it.orderId).filter(Boolean)), ships = (db.shipments || []).filter((s) => orders.has(s.orderId) && s.status !== 'Cancelled');
        const planned = items.reduce((a, it) => a + (it.vehicles || 0), 0), n = Math.max(planned, ships.length);
        const c = { po: 1, obd: ships.filter((s) => s.obd || (s.deliveries || []).length).length, picked: ships.filter((s) => s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.batchPicked).length,
            loaded: ships.filter((s) => s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.goodsIssued).length, invoiced: ships.filter((s) => (s.invoices || []).length && s.invoices.every((i) => ewbOk(i, nowMs))).length, left: ships.filter(tripLeft).length };
        const state = n === 0 ? 'no-indent' : c.left >= n ? 'done' : past ? 'late' : 'running';
        const trips = ships.map((s) => ({ sin: s.sin, vehicleNo: s.vehicleNo, status: s.status, obd: !!(s.obd || (s.deliveries || []).length), picked: !!(s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.batchPicked), loaded: !!(s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.goodsIssued), invoiced: !!((s.invoices || []).length && s.invoices.every((i) => ewbOk(i, nowMs))), left: tripLeft(s), detention: s.detention ? s.detention.status : '' }));
        return { key: po.key, from: po.from, to: po.to, poNumber: po.poNumber, docType: po.docType || '', trucks: n, planned, assigned: ships.length, counts: c, totals: { po: 1, obd: n, picked: n, loaded: n, invoiced: n, left: n }, state, trips };
    });
    const by = new Map(); for (const r of rows) { const l = by.get(r.from) || []; l.push(r); by.set(r.from, l); }
    const plants = [...by.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([plant, lanes]) => {
        const sum = (k) => lanes.reduce((a, r) => a + r.counts[k], 0), tot = (k) => lanes.reduce((a, r) => a + r.totals[k], 0);
        return { plant, lanes: lanes.sort((a, b) => a.to.localeCompare(b.to)), counts: Object.fromEntries(DISPATCH_STEPS.map(([k]) => [k, sum(k)])), totals: Object.fromEntries(DISPATCH_STEPS.map(([k]) => [k, tot(k)])), late: lanes.filter((r) => r.state === 'late').length };
    });
    const all = (k) => plants.reduce((a, p) => a + p.counts[k], 0), tot = (k) => plants.reduce((a, p) => a + p.totals[k], 0);
    return { planId: plan.id, planDate: plan.planDate, name: plan.name || '', steps: DISPATCH_STEPS.map(([key, label]) => ({ key, label })), pastCutoff: past, atRisk, cutoff: `${String(Math.floor(cutoffMin / 60)).padStart(2, '0')}:${String(cutoffMin % 60).padStart(2, '0')}`,
        kpi: Object.fromEntries(DISPATCH_STEPS.map(([k]) => [k, { done: all(k), total: tot(k) }])), late: rows.filter((r) => r.state === 'late').length, plants };
}

function create({ pool, getUser, sapSto, mirror, readDb, sendMail, plantEmails, now = () => new Date() }) {
    const cutoffMin = () => cutoffMinutes();
    let ready; const busy = new Set();
    const init = () => ready || (ready = pool.query(`CREATE TABLE IF NOT EXISTS emami_apps.tms_dp_plan (id bigserial PRIMARY KEY, saved_at timestamptz NOT NULL DEFAULT now(), by_user text NOT NULL, plan_date text, name text, division text, lines jsonb NOT NULL, pos jsonb NOT NULL)`).then(() => pool.query(`ALTER TABLE emami_apps.tms_dp_plan ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Draft', ADD COLUMN IF NOT EXISTS released_at timestamptz, ADD COLUMN IF NOT EXISTS released_by text, ADD COLUMN IF NOT EXISTS dispatch_mail jsonb`)).catch((e) => { ready = undefined; throw e; }));
    const need = (u, perm) => { if (!u.roles.includes('Admin') && !(u.perms && u.perms.has(perm))) throw new PlanError('Your role does not have permission to do this.', 403); };
    const user = async (caller, perm) => { const u = await getUser(caller); need(u, perm); return u; };
    const counts = (pos) => ({ pos: pos.length, created: pos.filter((p) => p.status === 'Created').length, failed: pos.filter((p) => p.status === 'Failed').length });
    const load = async (id) => {
        await init(); const n = Number(id); if (!Number.isInteger(n) || n < 1) throw new PlanError('Unknown plan.', 404);
        const r = await pool.query('SELECT * FROM emami_apps.tms_dp_plan WHERE id = $1', [n]); if (!r.rows[0]) throw new PlanError('Unknown plan.', 404); return r.rows[0];
    };
    const view = (r, withLines) => ({ id: Number(r.id), savedAt: r.saved_at, by: r.by_user, planDate: r.plan_date, name: r.name, division: r.division, status: r.status || 'Draft', releasedAt: r.released_at || null, releasedBy: r.released_by || '', dispatchMail: r.dispatch_mail || [], lineCount: r.lines.length, ...counts(r.pos), pos: r.pos, ...(withLines ? { lines: r.lines } : {}) });
    // the saved plan and its PO outcome are kept in SAP too (ZTMS_TXN, entity DPPLAN); best effort, never blocks the user
    const toSap = (r) => { if (!mirror) return; const pos = r.pos.map((p) => ({ n: p.n, ref: p.ref, from: p.from, to: p.to, kind: p.kind, status: p.status, poNumber: p.poNumber, items: p.items.length, qty: p.items.reduce((a, i) => a + i.qty, 0), message: p.message }));
        Promise.resolve(mirror({ table: 'ZTMS_TXN', key: `DPPLAN|${r.id}`, row: { entity: 'DPPLAN', ekey: String(r.id), payload: JSON.stringify({ id: Number(r.id), savedAt: r.saved_at, by: r.by_user, planDate: r.plan_date, name: r.name, division: r.division, status: r.status || 'Draft', releasedAt: r.released_at || null, releasedBy: r.released_by || '', lines: r.lines.length, pos }) } })).catch((e) => console.error('[tms-plans] SAP copy:', e.message)); };

    /** Mail to the supplying and the receiving depot for a created PO. Prepared and recorded, but sent only when TMS_PO_MAIL=on (and the mail gateway is set); otherwise it stays "prepared (simulated)". */
    async function mailPo(po, plan) {
        try {
            const live = String(process.env.TMS_PO_MAIL || '').toLowerCase() === 'on' && typeof sendMail === 'function';
            const emails = (plantEmails ? await plantEmails([po.from, po.to]).catch(() => ({})) : {}) || {};
            const qty = po.items.reduce((a, i) => a + i.qty, 0);
            const text = (role, other) => `STO ${po.poNumber} (${po.docType || ''}) has been created for dispatch planning #${plan.id}${plan.plan_date ? ` (${plan.plan_date})` : ''}.\n\nSupplying depot: ${po.from}\nReceiving depot: ${po.to}\nMaterials: ${po.items.length}, ${qty.toLocaleString('en-IN')} pieces\n\n${po.items.slice(0, 25).map((i) => `${i.matnr}  ${i.desc}  ${i.qty.toLocaleString('en-IN')} pcs`).join('\n')}${po.items.length > 25 ? `\n... and ${po.items.length - 25} more` : ''}\n\n${role === 'Supplying depot' ? `Please prepare the dispatch to ${other}; the truck request goes to the transporter next.` : `Goods are expected from ${other}; the receipt (MIGO) is done against the delivery.`}`;
            po.mail = [];
            for (const [role, code, other] of [['Supplying depot', po.from, po.to], ['Receiving depot', po.to, po.from]]) {
                const to = String(emails[code] || '').trim().toLowerCase(), m = { role, plant: code, to, subject: `STO ${po.poNumber} ${po.from} → ${po.to}`, at: now().toISOString() };
                if (!to) { po.mail.push({ ...m, sent: false, error: `No e-mail address for plant ${code}` }); continue; }
                if (!live) { po.mail.push({ ...m, sent: false, simulated: true }); continue; }
                const r = await sendMail({ to, subject: m.subject, text: text(role, other) }).catch((e) => ({ sent: false, error: e.message }));
                po.mail.push({ ...m, sent: !!r.sent, ...(r.simulated ? { simulated: true } : {}), ...(r.error ? { error: r.error } : {}) });
            }
        } catch (e) { po.mail = [{ role: 'Mail', sent: false, error: e.message }]; }
    }

    /** The line item number of a PO item as SAP has it: the plan creates items 10, 20, 30 ... in the order of po.items. */
    const itemNo = (k) => String((k + 1) * 10).padStart(5, '0');
    /** One summary per dispatch (supplying) plant: its POs of the day with receiving plant, PO type and every line item (PO + item number, material, quantity). Sent only when TMS_PO_MAIL=on. */
    async function dispatchSummaries(plan) {
        const live = String(process.env.TMS_PO_MAIL || '').toLowerCase() === 'on' && typeof sendMail === 'function';
        const byPlant = new Map(); for (const p of plan.pos) { const l = byPlant.get(p.from) || []; l.push(p); byPlant.set(p.from, l); }
        const emails = (plantEmails ? await plantEmails([...byPlant.keys()]).catch(() => ({})) : {}) || {};
        const out = [];
        for (const [plant, pos] of [...byPlant.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
            const pcs = pos.reduce((a, p) => a + p.items.reduce((x, i) => x + i.qty, 0), 0);
            const text = `Dispatch plan ${plan.plan_date || ''}${plan.name ? ` - ${plan.name}` : ''} (final, released by HO)\nDispatch plant: ${plant}\nPOs: ${pos.length}   Pieces: ${pcs.toLocaleString('en-IN')}\n\n`
                + pos.map((p) => `PO ${p.poNumber} (${p.docType || ''})  ${p.from} -> ${p.to}\n${p.items.map((i, k) => `   Item ${itemNo(k)}  ${i.matnr}  ${i.desc}  ${i.qty.toLocaleString('en-IN')} pcs`).join('\n')}`).join('\n\n');
            const to = String(emails[plant] || '').trim().toLowerCase(), m = { plant, to, pos: pos.length, pieces: pcs, subject: `Dispatch plan ${plan.plan_date || ''}: ${pos.length} PO(s) from ${plant}`, text, at: now().toISOString() };
            if (!to) { out.push({ ...m, sent: false, error: `No e-mail address for plant ${plant}` }); continue; }
            if (!live) { out.push({ ...m, sent: false, simulated: true }); continue; }
            const r = await sendMail({ to, subject: m.subject, text }).catch((e) => ({ sent: false, error: e.message }));
            out.push({ ...m, sent: !!r.sent, ...(r.simulated ? { simulated: true } : {}), ...(r.error ? { error: r.error } : {}) });
        }
        return out;
    }

    const api = {
        /** Internal (no caller): one PO of a saved plan, for the SAP steps of a trip (tmsTrips.js). */
        async getPo(planId, poKey) { const r = await load(planId); return r.pos.find((p) => p.key === poKey) || null; },
        /** Internal: the saved-plan PO that SAP knows under this PO number -> { planId, po } or null. */
        async findPo(poNumber) {
            await init(); const no = String(poNumber || '').replace(/\D/g, ''); if (!no) return null;
            const r = await pool.query('SELECT id, pos FROM emami_apps.tms_dp_plan WHERE pos @> $1::jsonb ORDER BY id DESC LIMIT 1', [JSON.stringify([{ poNumber: no }])]);
            return r.rows[0] ? { planId: Number(r.rows[0].id), po: r.rows[0].pos.find((p) => p.poNumber === no) } : null;
        },
        async list(caller) {
            await user(caller, 'plan.view'); await init();
            const r = await pool.query('SELECT id, saved_at, by_user, plan_date, name, division, status, released_at, jsonb_array_length(lines) AS n, pos FROM emami_apps.tms_dp_plan ORDER BY id DESC LIMIT 100');
            return { plans: r.rows.map((x) => ({ id: Number(x.id), savedAt: x.saved_at, by: x.by_user, planDate: x.plan_date, name: x.name, division: x.division, status: x.status || 'Draft', releasedAt: x.released_at || null, lineCount: x.n, ...counts(x.pos) })) };
        },
        async get(caller, id) { await user(caller, 'plan.view'); return view(await load(id), true); },
        async save(caller, body) {
            const u = await user(caller, 'plan.save'); await init();
            const lines = cleanLines(body && body.lines);
            const ins = await pool.query('INSERT INTO emami_apps.tms_dp_plan(by_user, plan_date, name, division, lines, pos) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [u.email, str(body.planDate, 10), str(body.name, 80), str(body.division, 8), JSON.stringify(lines), '[]']);
            const id = ins.rows[0].id, pos = buildPos(lines, id);
            if (pos.length > 600) { await pool.query('DELETE FROM emami_apps.tms_dp_plan WHERE id = $1', [id]); throw new PlanError('That plan makes more than 600 POs; split it by division or source.'); }
            await pool.query('UPDATE emami_apps.tms_dp_plan SET pos = $2 WHERE id = $1', [id, JSON.stringify(pos)]);
            const r = await load(id); toSap(r); return view(r, false);
        },
        /** HO releases a saved plan as the final version of its day. */
        async release(caller, id) {
            const u = await user(caller, 'plan.release'); const r = await load(id);
            if (r.status === 'Released') throw new PlanError('This plan is already released.', 409);
            if (r.status === 'Superseded') throw new PlanError('A newer plan of that day was released; this one is superseded.', 409);
            if (!r.pos.length) throw new PlanError('The plan has no POs.', 409);
            const open = r.pos.filter((p) => p.status !== 'Created');
            if (open.length) throw new PlanError(`Create the ${open.length} remaining PO(s) in SAP first: the dispatch mail carries the PO numbers.`, 409);
            await pool.query(`UPDATE emami_apps.tms_dp_plan SET status = 'Superseded' WHERE status = 'Released' AND plan_date IS NOT DISTINCT FROM $1 AND id <> $2`, [r.plan_date, r.id]);
            const mail = await dispatchSummaries(r);
            await pool.query(`UPDATE emami_apps.tms_dp_plan SET status = 'Released', released_at = now(), released_by = $2, dispatch_mail = $3 WHERE id = $1`, [r.id, u.email, JSON.stringify(mail)]);
            const fresh = await load(r.id); toSap(fresh); return view(fresh, false);
        },
        /** Internal: the released plan of a date (the one the dashboard and the 9 pm watch list follow) with its saved lines left out. */
        async releasedFor(planDate) {
            await init(); const r = await pool.query(`SELECT * FROM emami_apps.tms_dp_plan WHERE status = 'Released' AND plan_date IS NOT DISTINCT FROM $1 ORDER BY id DESC LIMIT 1`, [planDate]);
            return r.rows[0] ? { id: Number(r.rows[0].id), planDate: r.rows[0].plan_date, name: r.rows[0].name, pos: r.rows[0].pos } : null;
        },
        /** Plan dates that have a released plan (newest first): what the dashboard's date selector offers. */
        async releasedDates(caller) {
            await user(caller, 'plan.view'); await init();
            const r = await pool.query(`SELECT id, plan_date, name, released_at, status FROM emami_apps.tms_dp_plan WHERE plan_date IS NOT NULL ORDER BY plan_date DESC, id DESC LIMIT 120`);
            return { today: istParts(now().getTime()).date, dates: r.rows.map((x) => ({ date: x.plan_date, planId: Number(x.id), name: x.name || '', releasedAt: x.released_at, status: x.status || 'Draft' })) };
        },
        /** Dashboard of the day's released plan (plan.view). date = YYYY-MM-DD, default today (IST). */
        async dashboard(caller, date, planId, onlyReleased) {
            await user(caller, 'plan.view'); const d = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? String(date) : istParts(now().getTime()).date;
            // a plan picked by id (any saved plan), else the released plan of the day, else the latest saved plan of that day (shown as not released)
            let plan = null, status = 'Released';
            if (!onlyReleased && Number(planId) > 0) { const r = await pool.query('SELECT * FROM emami_apps.tms_dp_plan WHERE id = $1', [Number(planId)]); if (r.rows[0]) { plan = { id: Number(r.rows[0].id), planDate: r.rows[0].plan_date, name: r.rows[0].name, pos: r.rows[0].pos }; status = r.rows[0].status || 'Draft'; } }
            if (!plan) plan = await api.releasedFor(d);
            if (!plan && !onlyReleased) { await init(); const r = await pool.query(`SELECT * FROM emami_apps.tms_dp_plan WHERE plan_date IS NOT DISTINCT FROM $1 ORDER BY (status = 'Superseded'), id DESC LIMIT 1`, [d]); if (r.rows[0]) { plan = { id: Number(r.rows[0].id), planDate: r.rows[0].plan_date, name: r.rows[0].name, pos: r.rows[0].pos }; status = r.rows[0].status || 'Draft'; } }
            if (!plan) return { released: false, found: false, date: d };
            const db = readDb ? await readDb() : {};
            return { released: status === 'Released', found: true, planStatus: status, ...dashboardOf(plan, db, now().getTime(), cutoffMin()) };
        },
        /** HO watch list of the day's released plan (plan.view). */
        async watchlist(caller, date) { const d = await api.dashboard(caller, date, 0, true); return d.released ? { released: true, date: d.date, pastCutoff: d.pastCutoff, atRisk: d.atRisk, cutoff: d.cutoff, ...watchItems(d) } : { released: false, date: d.date, items: [] }; },
        async tracker(caller, id) {
            await user(caller, 'plan.view'); const r = await load(id); const db = readDb ? await readDb() : {};
            return { id: Number(r.id), pos: r.pos.map((p) => ({ key: p.key, from: p.from, to: p.to, poNumber: p.poNumber || '', docType: p.docType || '', steps: trackerOf(p, Number(r.id), db) })) };
        },
        /** My tasks (tasks.view): the waiting step of every created PO of the last 14 days that this user's role owns, limited to their plants for depot roles. */
        async tasks(caller) {
            const u = await user(caller, 'tasks.view'); await init();
            const r = await pool.query(`SELECT id, saved_at, plan_date, name, pos FROM emami_apps.tms_dp_plan WHERE saved_at > now() - interval '14 days' ORDER BY id DESC LIMIT 60`);
            const plans = r.rows.map((x) => ({ id: Number(x.id), savedAt: x.saved_at, planDate: x.plan_date, name: x.name, pos: x.pos }));
            const db = readDb ? await readDb() : {};
            const mine = (db.users || []).find((x) => String(x.email || '').toLowerCase() === String(u.email).toLowerCase());
            const tasks = tasksOf(plans, db, { roles: u.roles, plants: u.plants && u.plants.length ? u.plants : (mine && mine.plants) || [] });
            const by = {}; for (const t of tasks) by[t.step] = (by[t.step] || 0) + 1;
            return { tasks, total: tasks.length, byStep: by, roles: u.roles, plants: (mine && mine.plants) || u.plants || [] };
        },
        /** Sender depot checklist of one trip (tasks.view or trip.manage). */
        async tripSteps(caller, sin) {
            const u = await getUser(caller); if (!u.roles.includes('Admin') && !(u.perms && (u.perms.has('tasks.view') || u.perms.has('trip.manage')))) throw new PlanError('Your role does not have permission to do this.', 403);
            const db = readDb ? await readDb() : {}; const s = (db.shipments || []).find((x) => x.sin === String(sin));
            if (!s) throw new PlanError('Trip not found.', 404);
            return { sin: s.sin, steps: senderSteps(s, now().getTime()), receiver: receiverSteps(s, now().getTime()) };
        },
        /** Goods in transit (tasks.view or plan.view). */
        async git(caller) {
            const u = await getUser(caller); if (!u.roles.includes('Admin') && !(u.perms && (u.perms.has('tasks.view') || u.perms.has('plan.view')))) throw new PlanError('Your role does not have permission to do this.', 403);
            await init(); const r = await pool.query(`SELECT id, saved_at, plan_date, name, pos FROM emami_apps.tms_dp_plan WHERE saved_at > now() - interval '30 days' ORDER BY id DESC LIMIT 100`);
            const plans = r.rows.map((x) => ({ id: Number(x.id), pos: x.pos })); const db = readDb ? await readDb() : {};
            const mine = (db.users || []).find((x) => String(x.email || '').toLowerCase() === String(u.email).toLowerCase());
            const rows = gitOf(plans, db, { roles: u.roles, plants: u.plants && u.plants.length ? u.plants : (mine && mine.plants) || [] }, now().getTime());
            return { rows, total: rows.length, late: rows.filter((x) => x.late).length };
        },
        async remove(caller, id) {
            await user(caller, 'plan.save'); const r = await load(id);
            if (r.pos.some((p) => p.status === 'Created')) throw new PlanError('POs were already created in SAP from this plan, so it cannot be deleted.', 409);
            await pool.query('DELETE FROM emami_apps.tms_dp_plan WHERE id = $1', [r.id]); return { deleted: Number(r.id) };
        },
        /** Check (test = true: SAP validates, nothing is created) or create the selected POs (default: every PO not created yet), one after the other. */
        async sto(caller, id, body = {}) {
            const u = await user(caller, 'plan.po'); const r = await load(id);
            const test = !!body.test, want = Array.isArray(body.keys) && body.keys.length ? new Set(body.keys.map(String)) : null;
            const bk = `${r.id}`; if (busy.has(bk)) throw new PlanError('POs of this plan are being created right now.', 409);
            busy.add(bk);
            try {
                const pos = r.pos; let did = 0;
                for (const p of pos) {
                    if (p.status === 'Created' || (want && !want.has(p.key))) continue;
                    try {
                        const out = await sapSto({ ref: p.ref, supplier: p.from, receiver: p.to, items: p.items.map((i) => ({ matnr: i.matnr, qty: i.qty })), test });
                        if (test) { p.check = { ok: true, message: out.message || 'Check passed', docType: out.docType, at: now().toISOString() }; }
                        else { Object.assign(p, { status: 'Created', poNumber: out.poNumber, docType: out.docType || p.docType, existing: !!out.existing, message: out.message, createdAt: now().toISOString(), createdBy: u.email }); delete p.check; await mailPo(p, r); }
                    } catch (e) {
                        if (test) p.check = { ok: false, message: e.message, at: now().toISOString() };
                        else Object.assign(p, { status: 'Failed', message: e.message, failedAt: now().toISOString() });
                    }
                    did++;
                    await pool.query('UPDATE emami_apps.tms_dp_plan SET pos = $2 WHERE id = $1', [r.id, JSON.stringify(pos)]);
                }
                const fresh = await load(r.id); if (!test) toSap(fresh);
                return { ...view(fresh, false), processed: did, test };
            } finally { busy.delete(bk); }
        },
    };

    const handle = (fn) => async (req, res) => {
        try { res.json(await fn(req)); } catch (e) { if (!(e instanceof PlanError)) console.error('[tms-plans]', e.message); res.status(e.status || 500).json({ error: e.status && e.status < 500 ? e.message : e.status ? e.message : 'The planning service could not complete this request.' }); }
    };
    const router = express.Router();
    router.use(express.json({ limit: '12mb' }));
    router.get('/', handle((req) => api.list(req.caller)));
    router.get('/dashboard/dates', handle((req) => api.releasedDates(req.caller)));
    router.get('/dashboard', handle((req) => api.dashboard(req.caller, req.query.date, req.query.planId)));
    router.get('/watchlist', handle((req) => api.watchlist(req.caller, req.query.date)));
    router.post('/', handle((req) => api.save(req.caller, req.body || {})));
    router.get('/trip/:sin/steps', handle((req) => api.tripSteps(req.caller, req.params.sin)));
    router.get('/git', handle((req) => api.git(req.caller)));
    router.get('/tasks', handle((req) => api.tasks(req.caller)));
    router.get('/:id', handle((req) => api.get(req.caller, req.params.id)));
    router.post('/:id/release', handle((req) => api.release(req.caller, req.params.id)));
    router.get('/:id/tracker', handle((req) => api.tracker(req.caller, req.params.id)));
    router.delete('/:id', handle((req) => api.remove(req.caller, req.params.id)));
    router.post('/:id/sto', handle((req) => api.sto(req.caller, req.params.id, req.body || {})));
    return { router, api };
}

/** The dispatch cutoff in minutes after midnight IST (TMS_DISPATCH_CUTOFF=HH:MM, default 21:00). */
const cutoffMinutes = () => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(process.env.TMS_DISPATCH_CUTOFF || '21:00')); return m ? Number(m[1]) * 60 + Number(m[2]) : 21 * 60; };
/** The HO watch list of a dashboard: lanes without a truck, trips not left after the cutoff, and trips at risk (cutoff within 3 h and not loaded yet). Pure. */
function watchItems(dash) {
    const out = [], risk = !dash.pastCutoff;
    for (const p of dash.plants || []) for (const l of p.lanes) {
        if (l.state === 'done') continue;
        if (!l.trips.length) { if (dash.pastCutoff || dash.atRisk) out.push({ level: dash.pastCutoff ? 'late' : 'risk', plant: p.plant, lane: `${l.from} → ${l.to}`, poNumber: l.poNumber, problem: l.planned ? `${l.planned} truck(s) planned, none allocated` : 'No indent raised for this PO' }); continue; }
        for (const t of l.trips) {
            if (t.left) continue;
            if (dash.pastCutoff) out.push({ level: 'late', plant: p.plant, lane: `${l.from} → ${l.to}`, poNumber: l.poNumber, sin: t.sin, vehicleNo: t.vehicleNo, problem: `Not left after the ${dash.cutoff} cutoff${t.loaded ? ' (loaded)' : ''}`, detention: t.detention });
            else if (dash.atRisk && !t.loaded) out.push({ level: 'risk', plant: p.plant, lane: `${l.from} → ${l.to}`, poNumber: l.poNumber, sin: t.sin, vehicleNo: t.vehicleNo, problem: `Not loaded yet, cutoff ${dash.cutoff} is close`, detention: t.detention });
        }
    }
    return { risk, items: out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'late' ? -1 : 1) || a.plant.localeCompare(b.plant)) };
}

module.exports = { create, cleanLines, buildPos, trackerOf, tasksOf, gitOf, tripsOf, STEP_OWNER, dashboardOf, watchItems, cutoffMinutes, istParts, PlanError };
