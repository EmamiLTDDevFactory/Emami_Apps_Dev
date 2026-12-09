/*
   Logistic Hub -> SAP mirror (write-behind). Logistic Hub's own database stays the working copy; every transaction (indents with their transporter items and driver / vehicle lines,
   orders, shipments / trips, freight invoices, vouchers, notes) is also written to the Z tables in SAP (sap/mirror/tables.py) through POST TxnSyncSet.

   How: after every command and once a minute the whole state is turned into rows (pure, rowsOf), each row gets a hash, and only rows whose hash differs from the last
   one SAP acknowledged are sent (table emami_apps.tms_sap_mirror). That makes it idempotent, catches every change whichever command made it, and a row SAP refused or
   could not be reached for is retried with a growing delay. Nothing here can fail a user's command. SAP not configured => nothing is sent and nothing is recorded.
   Rows are sent parent first (indent, items, units, orders, shipments, invoices, other). Column names = the SAP table fields (lower case), see sap/mirror/tables.py.
*/
const crypto = require('crypto');

const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
const flag = (b) => (b ? 'X' : '');
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
// tracking noise is left out of the payload and the hash, so a vehicle ping does not resend the shipment
const NOISE = new Set(['events', 'pos', 'log', 'progress', 'delayH', 'anomaly', 'trackToken', 'departPhoto', 'ulipCheck', 'delayFlag']);
const slim = (o) => JSON.stringify(o, (k, v) => (NOISE.has(k) ? undefined : v));
const histTail = (arr, n = 20) => (Array.isArray(arr) ? arr.slice(-n) : arr);

/** State document -> [{ table, key, row }] (parents before children). */
function rowsOf(db) {
    const codeOf = new Map((db.carriers || []).map((c) => [c.id, c]));
    const car = (id) => codeOf.get(id) || {};
    const out = { indent: [], item: [], unit: [], order: [], shipment: [], invoice: [], other: [], log: [] };
    for (const i of db.indents || []) {
        const cancel = ((i.remarks || []).filter((r) => /^Cancelled by/.test(r)).pop() || '');
        out.indent.push({ table: 'ZTMS_INDENT', key: i.id, row: {
            indent_id: cut(i.id, 20), unit_id: cut(i.unitId, 4), lane_id: cut(i.laneId, 40), from_loc: cut(i.fromLocId, 20), to_loc: cut(i.toLocId, 20), vehicle_type: cut(i.vehicleType, 20), ship_type: cut(i.shippingType, 2),
            material: cut(i.material, 40), cases: num(i.cases), vehicles: num(i.vehicles), qty: num(i.qty), required_at: cut(i.requiredAt, 25), status: cut(i.status, 20), customer_id: cut(i.customerId, 20),
            created_by: cut(i.createdBy, 80), created_at: cut(i.createdAt, 25), escalated: flag(i.escalated), cancel_reason: cut(cancel.replace(/^Cancelled by [^:]*:?\s*/, ''), 200),
            payload: slim({ ...i, items: undefined }) } });
        for (const it of i.items || []) {
            const c = car(it.carrierId), no = String(it.itemNo).padStart(5, '0');
            out.item.push({ table: 'ZTMS_INDENT_IT', key: `${i.id}-${no}`, row: {
                indent_id: cut(i.id, 20), item_no: no, carrier_code: cut(c.code, 10), carrier_name: cut(c.name, 60), cases: num(it.cases), vehicles: num(it.vehicles), qty: num(it.qty), rate: num(it.rate), per: cut(it.per, 3), currency: cut(it.currency, 5),
                required_at: cut(it.requiredAt, 25), status: cut(it.status, 15), expires_at: cut(it.expiresAt, 25), submitted_at: cut(it.submittedAt, 25), reject_reason: cut(it.rejectReason, 200), order_id: cut(it.orderId, 20),
                replaced_by: it.replacedBy ? String(it.replacedBy).padStart(5, '0') : '', mail_sent: flag(it.mail && it.mail.sent), mail_to: cut(it.mail && it.mail.to, 120),
                payload: slim({ ...it, units: undefined, mail: it.mail && { to: it.mail.to, sent: it.mail.sent, error: it.mail.error } }) } });
            (it.units || []).forEach((u, k) => out.unit.push({ table: 'ZTMS_INDENT_UN', key: `${i.id}-${no}-${k + 1}`, row: {
                indent_id: cut(i.id, 20), item_no: no, unit_no: String(k + 1).padStart(3, '0'), driver: cut(u.driver, 60), phone: cut(u.phone, 20), vehicle_no: cut(u.vehicleNo, 15) } }));
        }
    }
    for (const o of db.orders || []) out.order.push({ table: 'ZTMS_ORDER', key: o.id, row: {
        order_id: cut(o.id, 20), oin: cut(o.oin, 30), unit_id: cut(o.unitId, 4), customer_id: cut(o.customerId, 20), ord_mode: cut(o.mode, 4), vehicle_type: cut(o.vehicleType, 20), vehicles: num(o.vehicles), qty: num(o.qty),
        status: cut(o.status, 20), po: cut(o.po, 20), so: cut(o.so, 20), material: cut(o.material, 40), created_at: cut(o.createdAt, 25), created_by: cut(o.createdBy, 80), payload: slim(o) } });
    for (const s of db.shipments || []) out.shipment.push({ table: 'ZTMS_SHIPMENT', key: s.sin, row: {
        sin: cut(s.sin, 30), order_id: cut(s.orderId, 20), indent_id: cut(s.indentId, 20), item_no: s.indentItem ? String(s.indentItem).padStart(5, '0') : '', carrier_code: cut(car(s.carrierId).code, 10), vehicle_no: cut(s.vehicleNo, 15),
        driver: cut(s.driver, 60), phone: cut(s.phone, 20), status: cut(s.status, 20), from_loc: cut(s.fromLocId, 20), to_loc: cut(s.toLocId, 20), eta: cut(s.etaAt || s.plannedArrival, 25), lr_no: cut(s.lr, 20), unit_id: cut(s.unitId, 4),
        payload: slim(s) } });
    for (const v of db.invoices || []) out.invoice.push({ table: 'ZTMS_FRT_INV', key: v.id, row: {
        inv_id: cut(v.id, 20), sin: cut(v.sin, 30), carrier_code: cut(car(v.carrierId).code, 10), invoice_no: cut(v.invoiceNo, 30), amount: num(v.amount), status: cut(v.status, 25), sap_doc: cut(v.sapDoc, 10), created_at: cut(v.date, 25),
        payload: slim({ ...v, history: histTail(v.history) }) } });
    for (const v of db.vouchers || []) out.other.push({ table: 'ZTMS_TXN', key: `VOUCHER|${v.id}`, row: { entity: 'VOUCHER', ekey: cut(v.id, 60), payload: slim(v) } });
    for (const n of db.notes || []) out.other.push({ table: 'ZTMS_TXN', key: `NOTE|${n.id}`, row: { entity: 'NOTE', ekey: cut(n.id, 60), payload: slim(n) } });
    // action log: who (e-mail) did what, one row per log line of a trip, indent or order
    const logRows = (type, ref, list) => { for (const e of list || []) { const eid = crypto.createHash('sha1').update(`${e.at}|${e.actor}|${e.text}`).digest('hex').slice(0, 12);
        out.log.push({ table: 'ZTMS_ACTLOG', key: `${type}|${ref}|${eid}`, row: { ref_id: cut(ref, 30), entry_id: eid, ref_type: type, logged_at: cut(e.at, 25), by_email: cut(e.email, 80), by_name: cut(e.actor, 60), cmd_type: cut(e.cmd, 30), action_text: cut(e.text, 255), payload: slim(e) } }); } };
    for (const s of db.shipments || []) logRows('SHIPMENT', s.sin, s.log);
    for (const i of db.indents || []) logRows('INDENT', i.id, i.log);
    for (const o of db.orders || []) logRows('ORDER', o.id, o.log);
    return [...out.indent, ...out.item, ...out.unit, ...out.order, ...out.shipment, ...out.invoice, ...out.other, ...out.log]
        .map((r) => ({ ...r, hash: crypto.createHash('sha1').update(JSON.stringify(r.row)).digest('hex') }));
}

function create({ pool, readDb, sapWrite, sapReady, now = () => Date.now() }) {
    let ready, running = false, last = null, pausedUntil = 0;
    const init = () => ready || (ready = pool.query(`CREATE TABLE IF NOT EXISTS emami_apps.tms_sap_mirror (tbl text NOT NULL, ekey text NOT NULL, hash text NOT NULL, state text NOT NULL, error text, attempts integer NOT NULL DEFAULT 0, sent_at timestamptz, next_try timestamptz, PRIMARY KEY (tbl, ekey))`).catch((e) => { ready = undefined; throw e; }));

    /** One cycle: send what changed (at most `max` rows). Never throws. */
    async function sync({ max = 150 } = {}) {
        if (running) return { skipped: 'running' };
        if (!sapReady()) return { skipped: 'sap-simulated' };
        if (now() < pausedUntil) return { skipped: 'paused' };
        running = true;
        const res = { sent: 0, failed: 0, pending: 0, total: 0, error: '' };
        try {
            await init();
            const rows = rowsOf(await readDb());
            res.total = rows.length;
            const have = new Map((await pool.query('SELECT tbl, ekey, hash, state, next_try FROM emami_apps.tms_sap_mirror')).rows.map((r) => [`${r.tbl}|${r.ekey}`, r]));
            const t = now();
            const todo = rows.filter((r) => { const h = have.get(`${r.table}|${r.key}`); return !h || h.hash !== r.hash || (h.state === 'failed' && (!h.next_try || new Date(h.next_try).getTime() <= t)); });
            res.pending = todo.length;
            let streak = 0;
            for (const r of todo.slice(0, max)) {
                try {
                    const w = await sapWrite({ table: r.table, key: r.key, row: r.row });
                    if (w && w.ok === false) throw new Error(w.message || 'SAP refused the row');
                    await pool.query(`INSERT INTO emami_apps.tms_sap_mirror(tbl, ekey, hash, state, error, attempts, sent_at, next_try) VALUES ($1,$2,$3,'ok',NULL,0,now(),NULL)
                        ON CONFLICT (tbl, ekey) DO UPDATE SET hash = $3, state = 'ok', error = NULL, attempts = 0, sent_at = now(), next_try = NULL`, [r.table, r.key, r.hash]);
                    res.sent++; streak = 0;
                } catch (e) {
                    res.failed++; streak++; res.error = e.message;
                    const att = (have.get(`${r.table}|${r.key}`) || {}).attempts || 0;
                    await pool.query(`INSERT INTO emami_apps.tms_sap_mirror(tbl, ekey, hash, state, error, attempts, next_try) VALUES ($1,$2,$3,'failed',$4,1, now() + interval '30 seconds')
                        ON CONFLICT (tbl, ekey) DO UPDATE SET hash = $3, state = 'failed', error = $4, attempts = emami_apps.tms_sap_mirror.attempts + 1,
                        next_try = now() + (LEAST(3600, 30 * power(2, LEAST(emami_apps.tms_sap_mirror.attempts, 7))) || ' seconds')::interval`, [r.table, r.key, r.hash, String(e.message).slice(0, 500)]).catch(() => null);
                    void att;
                    if (streak >= 3) { pausedUntil = now() + (process.env.NODE_ENV === 'test' ? 0 : 5 * 60_000); break; }      // SAP is down or the gateway is not ready: rest 5 minutes, then retry
                }
            }
        } catch (e) { res.error = e.message; console.error('[tms-mirror]', e.message); } finally { running = false; last = { ...res, at: new Date().toISOString() }; }
        if (res.sent || res.failed) console.info(`[tms-mirror] sent ${res.sent}, failed ${res.failed}, waiting ${Math.max(0, res.pending - res.sent - res.failed)}${res.error ? ` (last error: ${res.error})` : ''}`);
        return res;
    }

    return {
        sync, rowsOf,
        /** Debounced "something changed": runs a cycle soon, off the request path. */
        kick() { if (kickTimer) return; kickTimer = setTimeout(() => { kickTimer = null; sync().catch(() => null); }, 1500); if (kickTimer.unref) kickTimer.unref(); },
        async status() {
            await init();
            const [sum, bad] = await Promise.all([
                pool.query(`SELECT tbl, state, count(*)::int AS n, max(sent_at) AS last_sent FROM emami_apps.tms_sap_mirror GROUP BY tbl, state ORDER BY tbl`),
                pool.query(`SELECT tbl, ekey, error, attempts, next_try FROM emami_apps.tms_sap_mirror WHERE state = 'failed' ORDER BY next_try LIMIT 20`)]);
            const rows = rowsOf(await readDb()), byTbl = {}; rows.forEach((r) => { byTbl[r.table] = (byTbl[r.table] || 0) + 1; });
            return { sapConnected: sapReady(), tables: byTbl, acknowledged: sum.rows, failed: bad.rows, last };
        },
        /** Admin: forget what SAP acknowledged (all, or only failed rows) so the next cycle sends it again. */
        async resend({ failedOnly = true } = {}) { await init(); const r = await pool.query(failedOnly ? `UPDATE emami_apps.tms_sap_mirror SET next_try = now() WHERE state = 'failed'` : `DELETE FROM emami_apps.tms_sap_mirror`); return { rows: r.rowCount }; },
    };
}
let kickTimer = null;
module.exports = { rowsOf, create };
