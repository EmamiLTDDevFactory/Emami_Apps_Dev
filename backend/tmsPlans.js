/*
   Saved Distribution Planning plans and the SAP stock transport orders (STOs) made from them.
   A planner saves the plan lines of the Raam Baan / Pinaka sheets (what is to be dispatched); the saved plan lists the POs that follow from it:
   ONE PO per supplying plant -> receiving plant pair, with every planned material of that pair as an item (Unit -> Depot, MWH -> Depot and Depot -> Depot alike).
   Nothing is posted to SAP until a user with plan.po asks for it: "Check" runs SAP's own validation without creating anything, "Create" posts the PO and keeps the PO number.
   Own table emami_apps.tms_dp_plan. Routes (mounted under /api/me/smartruck-tms/planning/plans):
     GET /            list           GET /:id            plan with lines and POs
     POST /           save           POST /:id/sto       { keys?: [poKey], test?: bool }  check or create
     DELETE /:id      only while no PO has been created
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

function create({ pool, getUser, sapSto, mirror, now = () => new Date() }) {
    let ready; const busy = new Set();
    const init = () => ready || (ready = pool.query(`CREATE TABLE IF NOT EXISTS emami_apps.tms_dp_plan (id bigserial PRIMARY KEY, saved_at timestamptz NOT NULL DEFAULT now(), by_user text NOT NULL, plan_date text, name text, division text, lines jsonb NOT NULL, pos jsonb NOT NULL)`).catch((e) => { ready = undefined; throw e; }));
    const need = (u, perm) => { if (!u.roles.includes('Admin') && !(u.perms && u.perms.has(perm))) throw new PlanError('Your role does not have permission to do this.', 403); };
    const user = async (caller, perm) => { const u = await getUser(caller); need(u, perm); return u; };
    const counts = (pos) => ({ pos: pos.length, created: pos.filter((p) => p.status === 'Created').length, failed: pos.filter((p) => p.status === 'Failed').length });
    const load = async (id) => {
        await init(); const n = Number(id); if (!Number.isInteger(n) || n < 1) throw new PlanError('Unknown plan.', 404);
        const r = await pool.query('SELECT * FROM emami_apps.tms_dp_plan WHERE id = $1', [n]); if (!r.rows[0]) throw new PlanError('Unknown plan.', 404); return r.rows[0];
    };
    const view = (r, withLines) => ({ id: Number(r.id), savedAt: r.saved_at, by: r.by_user, planDate: r.plan_date, name: r.name, division: r.division, lineCount: r.lines.length, ...counts(r.pos), pos: r.pos, ...(withLines ? { lines: r.lines } : {}) });
    // the saved plan and its PO outcome are kept in SAP too (ZTMS_TXN, entity DPPLAN); best effort, never blocks the user
    const toSap = (r) => { if (!mirror) return; const pos = r.pos.map((p) => ({ n: p.n, ref: p.ref, from: p.from, to: p.to, kind: p.kind, status: p.status, poNumber: p.poNumber, items: p.items.length, qty: p.items.reduce((a, i) => a + i.qty, 0), message: p.message }));
        Promise.resolve(mirror({ table: 'ZTMS_TXN', key: `DPPLAN|${r.id}`, row: { entity: 'DPPLAN', ekey: String(r.id), payload: JSON.stringify({ id: Number(r.id), savedAt: r.saved_at, by: r.by_user, planDate: r.plan_date, name: r.name, division: r.division, lines: r.lines.length, pos }) } })).catch((e) => console.error('[tms-plans] SAP copy:', e.message)); };

    const api = {
        async list(caller) {
            await user(caller, 'plan.view'); await init();
            const r = await pool.query('SELECT id, saved_at, by_user, plan_date, name, division, jsonb_array_length(lines) AS n, pos FROM emami_apps.tms_dp_plan ORDER BY id DESC LIMIT 100');
            return { plans: r.rows.map((x) => ({ id: Number(x.id), savedAt: x.saved_at, by: x.by_user, planDate: x.plan_date, name: x.name, division: x.division, lineCount: x.n, ...counts(x.pos) })) };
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
                        if (test) { p.check = { ok: true, message: out.message || 'Check passed', at: now().toISOString() }; }
                        else { Object.assign(p, { status: 'Created', poNumber: out.poNumber, existing: !!out.existing, message: out.message, createdAt: now().toISOString(), createdBy: u.email }); delete p.check; }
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
    router.post('/', handle((req) => api.save(req.caller, req.body || {})));
    router.get('/:id', handle((req) => api.get(req.caller, req.params.id)));
    router.delete('/:id', handle((req) => api.remove(req.caller, req.params.id)));
    router.post('/:id/sto', handle((req) => api.sto(req.caller, req.params.id, req.body || {})));
    return { router, api };
}

module.exports = { create, cleanLines, buildPos, PlanError };
