/*
   DAILY VARIANCE CHECK MAIL (Costing Cockpit > Variance check) - server side. Pure logic in povarMailCore.js.

   Every day at 09:00 Asia/Kolkata each active mail rule reads yesterday's process-order receipts of its plants from SAP (PoVarSet, the
   ZMM_PCOST selection the Variance check sends; receipts posted on that day (DateType P = posting date)), keeps the ones beyond the rule's threshold
   (default 4 %, either way, MBEW or CK13N), reads the ZMM_COST breakup of each (PoVarSet Grain C) and mails one report to the rule's
   To / Cc: a summary table, then per order its header, cost split, the reasons in plain sentences and the components behind it.
   Read-only towards SAP. A day with nothing over the threshold sends a short "nothing to review" mail.

   Mounted at /api/me/povar-mail (rides the existing nginx /api/me rule). Costing Cockpit role Admin (the Variance check is Admin only):
     GET    /rules                       the mail rules (+ last run of each)
     POST   /rules   PUT /rules/:id   DELETE /rules/:id      { name, plants[], to[], cc[], threshold, direction, basis, active }
     POST   /rules/:id/send-now          runs the rule now for yesterday in the background (one per rule per 5 minutes)
     GET    /runs?limit=                 recent runs (status, counts, error)

   Env (shared with the cost watch): WATCH_SCHEDULER=true on the instance that runs the 09:00 job, WATCH_SAP_SYSTEM (NGQ on DEV, NWP on PRD),
   SAP_GATEWAY_HOST, RESEND_API_KEY + RESEND_FROM_EMAIL. POVAR_MAIL_ENABLED=false switches the daily job off (default on).
*/
const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { JWT_SECRET } = require('./sessionAuth');
const { tileAllowed } = require('./appTiles');
const C = require('./povarMailCore');

const APP_ID = 'bom-cost-explorer';
const SCREEN = 'povar';
const ENABLED = String(process.env.POVAR_MAIL_ENABLED || 'true').toLowerCase() !== 'false';
const SCHEDULER = String(process.env.WATCH_SCHEDULER || 'false').toLowerCase() === 'true';
const SYSTEM = (process.env.WATCH_SAP_SYSTEM || 'NGQ').toUpperCase();
const GATEWAY = (process.env.SAP_GATEWAY_HOST || 'https://emdcindpwebapp1-bag2gfhjd9d4gkh6.centralindia-01.azurewebsites.net').replace(/\/+$/, '');
const SEND_AT = '09:00';
const MAX_DETAIL = 30;      // orders with a full breakup in one mail
const SAP_TIMEOUT_MS = 230_000;
const router = express.Router();

/* ---------- schema ---------- */
async function initSchema() {
    await pool.query('CREATE SCHEMA IF NOT EXISTS povar_mail');
    await pool.query(`CREATE TABLE IF NOT EXISTS povar_mail.rule (
        id text PRIMARY KEY, name text NOT NULL, system text NOT NULL, plants text[] NOT NULL, to_list text[] NOT NULL, cc_list text[] NOT NULL DEFAULT '{}',
        threshold numeric NOT NULL DEFAULT 4, direction text NOT NULL DEFAULT 'both', basis text NOT NULL DEFAULT 'either', active boolean NOT NULL DEFAULT true,
        created_by text NOT NULL, updated_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS povar_mail.run (
        id text PRIMARY KEY, rule_id text NOT NULL, run_day date NOT NULL, trigger text NOT NULL, status text NOT NULL, receipts int, flagged int, recipients int,
        ms int, error text, by_user text, at timestamptz NOT NULL DEFAULT now())`);
    await pool.query(`CREATE INDEX IF NOT EXISTS run_rule_at ON povar_mail.run (rule_id, at DESC)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS povar_mail.meta (key text PRIMARY KEY, value text)`);
}
const ready = initSchema().then(() => console.log(`[povar-mail] schema ready (enabled=${ENABLED}, scheduler=${SCHEDULER}, system=${SYSTEM}, ${SEND_AT} IST)`));
ready.catch((e) => console.error('[povar-mail] schema init failed:', e.message));

/* ---------- access: Costing Cockpit Admin with the Variance check screen ---------- */
function verifiedEmail(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !JWT_SECRET) return '';
    try {
        const p = jwt.verify(m[1].trim(), JWT_SECRET, { algorithms: ['HS256'] });
        return p && !p.purpose ? String(p.email || '').trim().toLowerCase() : '';
    } catch { return ''; }
}
async function requireAdmin(req, res, next) {
    const email = verifiedEmail(req);
    if (!email) return res.status(401).json({ success: false, error: 'Your Emami Apps session has expired or is missing. Please sign in again.' });
    try {
        await ready;
        const [grant, user] = await Promise.all([
            pool.query('SELECT role, tiles FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
            pool.query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
        ]);
        if (!grant.rows.length || user.rows[0]?.is_active === false) return res.status(403).json({ success: false, error: 'You do not have access to the Costing Cockpit.' });
        if (grant.rows[0].role !== 'Admin' || !tileAllowed(grant.rows[0].tiles, SCREEN)) return res.status(403).json({ success: false, error: 'The daily variance mail is maintained by Costing Cockpit admins with the Variance check screen.' });
        req.email = email;
        next();
    } catch (e) {
        console.error('[povar-mail]', e.message);
        res.status(500).json({ success: false, error: 'Could not verify your access.' });
    }
}

/* ---------- SAP ---------- */
async function sapGet(filter) {
    const url = `${GATEWAY}/api/${SYSTEM}/ZMM_BOM_COST_SRV/PoVarSet?$filter=${encodeURIComponent(filter)}&$format=json`;
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(SAP_TIMEOUT_MS) });
    const text = await res.text();
    let body = null;
    try { body = JSON.parse(text); } catch { /* HTML error page */ }
    if (!res.ok) throw new Error(`SAP ${SYSTEM} PoVarSet ${res.status}: ${body?.error?.message?.value || text.replace(/<[^>]+>/g, ' ').trim().slice(0, 200)}`);
    return body?.d?.results ?? [];
}

/* ---------- mail ---------- */
async function sendMail(to, cc, subject, html) {
    const key = process.env.RESEND_API_KEY; const from = process.env.RESEND_FROM_EMAIL;
    if (!key || !from) throw new Error('Mail is not configured (RESEND_API_KEY / RESEND_FROM_EMAIL).');
    const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, cc: cc.length ? cc : undefined, subject, html }), signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
}

/* ---------- one rule ---------- */
const running = new Set();
async function runRule(rule, trigger, byUser = null, dayIso = C.istYesterday()) {
    if (running.has(rule.id)) return { skipped: true };
    running.add(rule.id);
    const t0 = Date.now();
    const log = { id: crypto.randomUUID(), status: 'ok', receipts: null, flagged: null, recipients: rule.to_list.length + rule.cc_list.length, error: null };
    try {
        const r = { name: rule.name, plants: rule.plants, threshold: Number(rule.threshold), direction: rule.direction, basis: rule.basis };
        const rows = await sapGet(C.ordersFilter(rule.plants, dayIso, 'P'));
        const { receipts, flagged, messages } = C.flaggedReceipts(rows, r);
        log.receipts = receipts.length; log.flagged = flagged.length;
        const breakups = new Map();
        const orders = [...new Set(flagged.slice(0, MAX_DETAIL).map((x) => String(x.Aufnr).replace(/^0+(?=\d)/, '')))];
        for (const a of orders) {
            try { breakups.set(a, C.analyseBreakup(await sapGet(C.breakupFilter(a)))); } catch (e) { breakups.set(a, { error: e.message }); }
        }
        const html = C.mailHtml(r, { day: dayIso, system: SYSTEM, receipts, flagged, messages, breakups, limit: MAX_DETAIL });
        await sendMail(rule.to_list, rule.cc_list, C.subject(r, dayIso, flagged.length), html);
        console.log(`[povar-mail] ${rule.name}: ${dayIso}, ${receipts.length} receipts, ${flagged.length} flagged, sent to ${log.recipients}`);
    } catch (e) {
        log.status = 'error'; log.error = String(e.message || e).slice(0, 500);
        console.error(`[povar-mail] ${rule.name}:`, log.error);
    } finally {
        running.delete(rule.id);
        await pool.query('INSERT INTO povar_mail.run (id, rule_id, run_day, trigger, status, receipts, flagged, recipients, ms, error, by_user) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
            [log.id, rule.id, dayIso, trigger, log.status, log.receipts, log.flagged, log.recipients, Date.now() - t0, log.error, byUser]).catch((e) => console.error('[povar-mail] log:', e.message));
    }
    return log;
}

/* ---------- 09:00 scheduler (the instance with WATCH_SCHEDULER=true) ---------- */
function startScheduler() {
    if (!ENABLED || !SCHEDULER) return;
    setInterval(async () => {
        try {
            const now = new Date();
            const hm = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
            if (hm < SEND_AT) return;
            const today = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
            const last = (await pool.query(`SELECT value FROM povar_mail.meta WHERE key = 'last_run_date'`)).rows[0]?.value;
            if (last === today) return;
            await pool.query(`INSERT INTO povar_mail.meta (key, value) VALUES ('last_run_date', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [today]);
            const rules = (await pool.query('SELECT * FROM povar_mail.rule WHERE active AND system = $1 ORDER BY name', [SYSTEM])).rows;
            console.log(`[povar-mail] daily run: ${rules.length} rule(s)`);
            for (const rule of rules) await runRule(rule, 'schedule');
        } catch (e) { console.error('[povar-mail] scheduler:', e.message); }
    }, 60_000).unref();
    console.log(`[povar-mail] scheduler on (${SEND_AT} Asia/Kolkata)`);
}
ready.then(startScheduler).catch(() => {});

/* ---------- routes ---------- */
router.use(requireAdmin);

function ruleFields(b) {
    const name = String(b.name || '').trim().slice(0, 80);
    const plants = [...new Set((Array.isArray(b.plants) ? b.plants : String(b.plants || '').split(/[\s,;]+/)).map((x) => String(x).trim().toUpperCase()).filter(Boolean))];
    const to = C.emails(b.to), cc = C.emails(b.cc);
    const threshold = Number(b.threshold ?? 4);
    const direction = ['both', 'costlier', 'cheaper'].includes(b.direction) ? b.direction : 'both';
    const basis = ['either', 'mbew', 'ck'].includes(b.basis) ? b.basis : 'either';
    if (!name) return { error: 'Give the rule a name.' };
    if (!plants.length || plants.length > 50 || plants.some((p) => !/^[A-Z0-9]{4}$/.test(p))) return { error: 'Give one or more plants (4 characters each).' };
    if (!to.ok.length) return { error: 'Give at least one recipient (To).' };
    if (to.bad.length || cc.bad.length) return { error: `Not an e-mail address: ${[...to.bad, ...cc.bad].slice(0, 5).join(', ')}` };
    if (to.ok.length + cc.ok.length > 50) return { error: 'At most 50 recipients.' };
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) return { error: 'The threshold is a % between 0 and 100.' };
    return { v: { name, plants, to: to.ok, cc: cc.ok, threshold, direction, basis, active: b.active !== false } };
}

router.get('/rules', async (req, res) => {
    try {
        const rules = (await pool.query(`SELECT r.*, (SELECT row_to_json(x) FROM (SELECT run_day, trigger, status, receipts, flagged, error, at FROM povar_mail.run WHERE rule_id = r.id ORDER BY at DESC LIMIT 1) x) AS last_run
            FROM povar_mail.rule r WHERE system = $1 ORDER BY name`, [SYSTEM])).rows;
        res.json({ success: true, rules, system: SYSTEM, sendAt: SEND_AT, scheduler: ENABLED && SCHEDULER });
    } catch (e) { console.error('[povar-mail]', e.message); res.status(500).json({ success: false, error: 'Could not read the mail rules.' }); }
});
router.post('/rules', async (req, res) => {
    const f = ruleFields(req.body || {});
    if (f.error) return res.status(400).json({ success: false, error: f.error });
    const v = f.v; const id = crypto.randomUUID();
    try {
        await pool.query(`INSERT INTO povar_mail.rule (id, name, system, plants, to_list, cc_list, threshold, direction, basis, active, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
            [id, v.name, SYSTEM, v.plants, v.to, v.cc, v.threshold, v.direction, v.basis, v.active, req.email]);
        res.json({ success: true, id });
    } catch (e) { console.error('[povar-mail]', e.message); res.status(500).json({ success: false, error: 'Could not save the rule.' }); }
});
router.put('/rules/:id', async (req, res) => {
    const f = ruleFields(req.body || {});
    if (f.error) return res.status(400).json({ success: false, error: f.error });
    const v = f.v;
    try {
        const r = await pool.query(`UPDATE povar_mail.rule SET name=$2, plants=$3, to_list=$4, cc_list=$5, threshold=$6, direction=$7, basis=$8, active=$9, updated_by=$10, updated_at=now() WHERE id=$1 AND system=$11`,
            [req.params.id, v.name, v.plants, v.to, v.cc, v.threshold, v.direction, v.basis, v.active, req.email, SYSTEM]);
        if (!r.rowCount) return res.status(404).json({ success: false, error: 'Rule not found.' });
        res.json({ success: true });
    } catch (e) { console.error('[povar-mail]', e.message); res.status(500).json({ success: false, error: 'Could not save the rule.' }); }
});
router.delete('/rules/:id', async (req, res) => {
    try {
        const r = await pool.query('DELETE FROM povar_mail.rule WHERE id = $1 AND system = $2', [req.params.id, SYSTEM]);
        if (!r.rowCount) return res.status(404).json({ success: false, error: 'Rule not found.' });
        console.log(`[povar-mail] rule ${req.params.id} deleted by ${req.email}`);
        res.json({ success: true });
    } catch (e) { console.error('[povar-mail]', e.message); res.status(500).json({ success: false, error: 'Could not delete the rule.' }); }
});
const lastManual = new Map();
router.post('/rules/:id/send-now', async (req, res) => {
    try {
        const rule = (await pool.query('SELECT * FROM povar_mail.rule WHERE id = $1 AND system = $2', [req.params.id, SYSTEM])).rows[0];
        if (!rule) return res.status(404).json({ success: false, error: 'Rule not found.' });
        if (running.has(rule.id)) return res.status(409).json({ success: false, error: 'This rule is running already.' });
        if (Date.now() - (lastManual.get(rule.id) || 0) < 5 * 60_000) return res.status(429).json({ success: false, error: 'This rule was sent less than 5 minutes ago. Please wait.' });
        lastManual.set(rule.id, Date.now());
        void runRule(rule, 'manual', req.email);
        res.status(202).json({ success: true, message: 'Started: the mail goes out when SAP has answered (usually within a few minutes). See the run log.' });
    } catch (e) { console.error('[povar-mail]', e.message); res.status(500).json({ success: false, error: 'Could not start the run.' }); }
});
router.get('/runs', async (req, res) => {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    try {
        const runs = (await pool.query(`SELECT u.id, u.rule_id, r.name, u.run_day, u.trigger, u.status, u.receipts, u.flagged, u.recipients, u.ms, u.error, u.by_user, u.at
            FROM povar_mail.run u LEFT JOIN povar_mail.rule r ON r.id = u.rule_id WHERE r.system = $1 OR r.id IS NULL ORDER BY u.at DESC LIMIT $2`, [SYSTEM, limit])).rows;
        res.json({ success: true, runs });
    } catch (e) { console.error('[povar-mail]', e.message); res.status(500).json({ success: false, error: 'Could not read the runs.' }); }
});

module.exports = router;
module.exports._test = { ruleFields };
