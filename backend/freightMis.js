/*
   FREIGHT MIS MAIL (Costing Cockpit > Freight analysis > MIS) - server side.

   The person builds the Transport MIS in the browser (the figures come from SAP there) and presses Send: the browser posts the
   recipients, subject, their text, the MIS tables (as data) and optionally the Excel. This route checks the session and the
   Costing Cockpit grant (screen "freight-analysis"), builds the mail HTML itself (every value escaped; no HTML is taken from the
   browser) and sends it through Resend, From = RESEND_FROM_EMAIL, Reply-To = the signed-in person. Nothing is sent on its own.

   Mounted at /api/me/freight-mis (rides the existing nginx /api/me rule):
     POST /send   { to: string[], cc?: string[], subject, body, tables: [{ title, head[], rows[][], foot?[], note? }], attachment?: { filename, content(base64) } }

   Env: RESEND_API_KEY + RESEND_FROM_EMAIL (required), FREIGHT_MIS_MAIL_DOMAINS (optional, comma separated; when set, every recipient
   must be in one of these domains).
*/
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { JWT_SECRET } = require('./sessionAuth');
const { tileAllowed } = require('./appTiles');

const APP_ID = 'bom-cost-explorer';
const SCREEN = 'freight-analysis';
const MAX_RECIPIENTS = 50;
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024; // the global JSON parser takes 6 MB, base64 adds a third
const MAX_TABLES = 20, MAX_ROWS = 200, MAX_COLS = 12, MAX_CELL = 200;
const PER_HOUR = 20;

const router = express.Router();

const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[A-Za-z]{2,}$/;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const cell = (v) => String(v ?? '').slice(0, MAX_CELL);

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
    if (!email) return res.status(401).json({ success: false, error: 'Your Emami Apps session has expired or is missing. Please sign in again.' });
    try {
        const [grant, user] = await Promise.all([
            pool.query('SELECT role, tiles FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
            pool.query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
        ]);
        if (!grant.rows.length || user.rows[0]?.is_active === false) return res.status(403).json({ success: false, error: 'You do not have access to the Costing Cockpit.' });
        if (!tileAllowed(grant.rows[0].tiles, SCREEN)) return res.status(403).json({ success: false, error: 'Your Costing Cockpit access does not include the Freight analysis.' });
        req.email = email;
        next();
    } catch (e) {
        console.error('[freight-mis]', e.message);
        res.status(500).json({ success: false, error: 'Could not verify your access.' });
    }
}

// simple per-person rate limit (this process)
const sent = new Map();
function allowed(email) {
    const now = Date.now();
    const list = (sent.get(email) || []).filter((t) => now - t < 3600_000);
    if (list.length >= PER_HOUR) { sent.set(email, list); return false; }
    list.push(now);
    sent.set(email, list);
    return true;
}

function addresses(v) {
    if (!Array.isArray(v)) return { ok: [], bad: [] };
    const all = v.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean);
    return { ok: Array.from(new Set(all.filter((x) => EMAIL_RE.test(x)))), bad: all.filter((x) => !EMAIL_RE.test(x)) };
}

/** Mail HTML from the person's text and the tables (data only), everything escaped. */
function buildHtml(body, tables, sender) {
    const td = 'border:1px solid #c9d1e0;padding:4px 8px;font:12px Arial,sans-serif';
    const para = String(body || '').slice(0, 20000).split(/\n{2,}/).map((p) => `<p style="font:13px Arial,sans-serif;margin:0 0 10px">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
    const tbl = tables.map((t) => `<p style="font:bold 13px Arial,sans-serif;margin:16px 0 6px">${esc(t.title)}</p>`
        + `<table style="border-collapse:collapse"><tr>${t.head.map((h) => `<th style="${td};background:#e8ecf4;text-align:left">${esc(h)}</th>`).join('')}</tr>`
        + t.rows.map((r) => `<tr>${r.map((c, i) => `<td style="${td}${i ? ';text-align:right' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')
        + (t.foot ? `<tr>${t.foot.map((c, i) => `<td style="${td};font-weight:bold${i ? ';text-align:right' : ''}">${esc(c)}</td>`).join('')}</tr>` : '')
        + `</table>${t.note ? `<p style="font:italic 12px Arial,sans-serif">${esc(t.note)}</p>` : ''}`).join('');
    const foot = `<p style="font:11px Arial,sans-serif;color:#667085;margin-top:18px">Sent by ${esc(sender)} from Emami Apps (Costing Cockpit &gt; Freight analysis &gt; MIS). Figures from SAP freight postings.</p>`;
    return `<div>${para}${tbl}${foot}</div>`;
}

function cleanTables(v) {
    if (!Array.isArray(v)) return [];
    return v.slice(0, MAX_TABLES).map((t) => ({
        title: cell(t && t.title),
        head: (Array.isArray(t && t.head) ? t.head : []).slice(0, MAX_COLS).map(cell),
        rows: (Array.isArray(t && t.rows) ? t.rows : []).slice(0, MAX_ROWS).map((r) => (Array.isArray(r) ? r : []).slice(0, MAX_COLS).map(cell)),
        foot: Array.isArray(t && t.foot) ? t.foot.slice(0, MAX_COLS).map(cell) : null,
        note: t && t.note ? cell(t.note) : '',
    }));
}

router.post('/send', requireUser, async (req, res) => {
    const key = process.env.RESEND_API_KEY; const from = process.env.RESEND_FROM_EMAIL;
    if (!key || !from) return res.status(503).json({ success: false, error: 'Mail is not configured on this server (RESEND_API_KEY / RESEND_FROM_EMAIL).' });
    const b = req.body || {};
    const to = addresses(b.to), cc = addresses(b.cc);
    if (!to.ok.length) return res.status(400).json({ success: false, error: 'Give at least one recipient.' });
    if (to.bad.length || cc.bad.length) return res.status(400).json({ success: false, error: `Not an e-mail address: ${[...to.bad, ...cc.bad].slice(0, 5).join(', ')}` });
    if (to.ok.length + cc.ok.length > MAX_RECIPIENTS) return res.status(400).json({ success: false, error: `At most ${MAX_RECIPIENTS} recipients.` });
    const domains = String(process.env.FREIGHT_MIS_MAIL_DOMAINS || '').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean);
    if (domains.length) {
        const outside = [...to.ok, ...cc.ok].filter((a) => !domains.includes(a.split('@')[1]));
        if (outside.length) return res.status(400).json({ success: false, error: `Only addresses in ${domains.join(', ')} can receive the MIS: ${outside.slice(0, 5).join(', ')}` });
    }
    const subject = String(b.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
    if (!subject) return res.status(400).json({ success: false, error: 'Give a subject.' });
    const tables = cleanTables(b.tables);
    let attachments;
    if (b.attachment && b.attachment.content) {
        const name = String(b.attachment.filename || 'freight-mis.xlsx').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 80);
        const content = String(b.attachment.content);
        if (!/\.xlsx$/i.test(name) || !/^[A-Za-z0-9+/=]+$/.test(content)) return res.status(400).json({ success: false, error: 'The attachment must be the MIS Excel (.xlsx).' });
        if (Math.floor(content.length * 3 / 4) > MAX_ATTACHMENT_BYTES) return res.status(400).json({ success: false, error: 'The Excel is too large to attach (max 4 MB).' });
        attachments = [{ filename: name, content }];
    }
    if (!allowed(req.email)) return res.status(429).json({ success: false, error: `At most ${PER_HOUR} MIS mails per hour. Please try again later.` });
    try {
        const r = await fetch('https://api.resend.com/emails', {
            method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from, to: to.ok, cc: cc.ok.length ? cc.ok : undefined, reply_to: req.email, subject, html: buildHtml(b.body, tables, req.email), text: String(b.body || '').slice(0, 20000), attachments }),
            signal: AbortSignal.timeout(30000),
        });
        if (!r.ok) {
            const t = (await r.text().catch(() => '')).slice(0, 300);
            console.error('[freight-mis] resend', r.status, t);
            return res.status(502).json({ success: false, error: `The mail service refused the mail (${r.status}).` });
        }
        console.log(`[freight-mis] sent by ${req.email} to ${to.ok.length} + cc ${cc.ok.length}, attachment ${attachments ? 'yes' : 'no'}`);
        res.json({ success: true });
    } catch (e) {
        console.error('[freight-mis]', e.message);
        res.status(502).json({ success: false, error: 'The mail service could not be reached. Please try again.' });
    }
});

module.exports = router;
module.exports._test = { buildHtml, addresses, cleanTables };
