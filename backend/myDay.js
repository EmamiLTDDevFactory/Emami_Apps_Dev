/*
   MY DAY (embedded-apps/my-day) — everything waiting on the signed-in person, on one screen: emails that need their
   reply, meeting invitations they have not answered, today's meetings, Teams chats waiting on them, and their open
   Emami Apps items (unread action notifications). Mounted at /api/me/my-day (rides the existing nginx /api/me rule).

   "Connect Outlook": each person signs in to Microsoft ONCE with their own account (OAuth 2.0 authorization code +
   PKCE, DELEGATED permissions on the existing Emami Apps app registration). The app then reads only that person's
   mailbox, calendar and chats, with that person's own access — never company-wide app-only access to mailboxes.
     GET    /status                 -> { configured, connected, msEmail, connectedAt, scopes, redirectUri }
     POST   /connect                -> { url }  Microsoft sign-in URL (state + PKCE verifier kept server side, 10 min)
     GET    /oauth/callback         Microsoft redirects here (no Emami session on this hop: the one-time state says who)
     POST   /disconnect             forgets the person's Microsoft tokens
     GET    /summary?days=1..7      { mail: { needsReply, fyi }, meetings, invites, teams, emamiApps } each section
                                    independently: { items } or { error, code } so one missing permission does not
                                    blank the page
   Identity: the Emami Apps session (Bearer JWT) gives the VERIFIED e-mail. The Microsoft account connected must be the
   same person (its mail / UPN must equal that e-mail), so nobody can attach somebody else's mailbox.
   Tokens: only the refresh token is stored, AES-256-GCM encrypted with MYDAY_TOKEN_KEY (32 bytes, base64 or hex);
   access tokens live in memory until they expire. No mail, chat or calendar content is stored or logged.

   App registration (IT, once): Web platform redirect URI = <this API>/me/my-day/oauth/callback, e.g.
     https://audit-capa-api.emamiapps.in/dev-api/api/me/my-day/oauth/callback   (dev)
     https://audit-capa-api.emamiapps.in/api/me/my-day/oauth/callback           (prod)
   Delegated Microsoft Graph permissions: openid, profile, email, offline_access, User.Read, Mail.Read,
   Calendars.Read, Chat.Read (user consent, or admin consent on behalf of the organisation).
   Env: GRAPH_TENANT_ID / GRAPH_CLIENT_ID / GRAPH_CLIENT_SECRET (shared), MYDAY_TOKEN_KEY, MYDAY_REDIRECT_URI
   (optional override), HUB_AUTH_FRONTEND_URL (where the callback sends the person back).
*/
const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { JWT_SECRET } = require('./sessionAuth');

const APP_ID = 'my-day';
const TENANT_ID = process.env.GRAPH_TENANT_ID || '0b5a98ee-ffb0-4615-b6c7-17efc911d396';
const CLIENT_ID = process.env.GRAPH_CLIENT_ID || '';
const CLIENT_SECRET = process.env.GRAPH_CLIENT_SECRET || '';
const FRONTEND = (process.env.HUB_AUTH_FRONTEND_URL || 'https://www.emamiapps.in').split(',')[0].trim().replace(/\/+$/, '');
const IS_DEV_API = /dev/i.test(FRONTEND);
const REDIRECT_URI = (process.env.MYDAY_REDIRECT_URI
    || `https://audit-capa-api.emamiapps.in${IS_DEV_API ? '/dev-api/api' : '/api'}/me/my-day/oauth/callback`).trim();
const APP_PAGE = `${FRONTEND}/apps/my-day/`;
const SCOPES = ['openid', 'profile', 'email', 'offline_access', 'User.Read', 'Mail.Read', 'Calendars.Read', 'Chat.Read'];
const GRAPH = 'https://graph.microsoft.com/v1.0';
const LOGIN = `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0`;
const STATE_TTL_MIN = 10;

function tokenKey() {
    const raw = String(process.env.MYDAY_TOKEN_KEY || '').trim();
    if (!raw) return null;
    const buf = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
    return buf.length === 32 ? buf : null;
}
const configured = () => Boolean(CLIENT_ID && CLIENT_SECRET && tokenKey());

function encrypt(text) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', tokenKey(), iv);
    const enc = Buffer.concat([c.update(text, 'utf8'), c.final()]);
    return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}
function decrypt(blob) {
    const [iv, tag, enc] = String(blob).split('.').map((s) => Buffer.from(s, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', tokenKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
}

// ------------------------------------------------------------------ schema
const ready = (async () => {
    await pool.query('CREATE SCHEMA IF NOT EXISTS my_day');
    await pool.query(`CREATE TABLE IF NOT EXISTS my_day.connections (
        email text PRIMARY KEY,
        ms_email text NOT NULL,
        ms_user_id text,
        refresh_token text NOT NULL,
        scopes text NOT NULL DEFAULT '',
        connected_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS my_day.oauth_state (
        nonce text PRIMARY KEY,
        email text NOT NULL,
        verifier text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now())`);
    console.log('[my-day] schema up to date (my_day.connections, my_day.oauth_state).');
})().catch((e) => console.error('[my-day] schema failed:', e.message));

// ------------------------------------------------------------------ access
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
        await ready;
        const [grant, user] = await Promise.all([
            pool.query('SELECT 1 FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
            pool.query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
        ]);
        if (!grant.rows.length || user.rows[0]?.is_active === false) return res.status(403).json({ error: 'You do not have access to My Day. Ask an Emami Apps admin for it in Admin Center.' });
        req.email = email;
        next();
    } catch (e) {
        console.error('[my-day] access check', e.message);
        res.status(500).json({ error: 'Could not check your access. Please try again.' });
    }
}

// ------------------------------------------------------------------ Microsoft tokens
const accessCache = new Map(); // email -> { token, expiresAt }

async function tokenRequest(params) {
    const res = await fetch(`${LOGIN}/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
        const err = new Error(data.error_description ? String(data.error_description).split('\r\n')[0] : `token request failed (${res.status})`);
        err.code = data.error || 'token_failed';
        throw err;
    }
    return data;
}

class NotConnected extends Error { constructor(m) { super(m); this.code = 'not_connected'; } }

/** A fresh delegated access token for this person, or NotConnected. Saves the rotated refresh token. */
async function accessToken(email) {
    const hit = accessCache.get(email);
    if (hit && Date.now() < hit.expiresAt - 60_000) return hit.token;
    const { rows } = await pool.query('SELECT refresh_token FROM my_day.connections WHERE email = $1', [email]);
    if (!rows[0]) throw new NotConnected('Outlook is not connected.');
    let data;
    try {
        data = await tokenRequest({ grant_type: 'refresh_token', refresh_token: decrypt(rows[0].refresh_token), scope: SCOPES.join(' ') });
    } catch (e) {
        if (e.code === 'invalid_grant') {
            // Password changed, consent withdrawn or the sign-in expired: the person has to connect again.
            await pool.query('DELETE FROM my_day.connections WHERE email = $1', [email]);
            accessCache.delete(email);
            throw new NotConnected('Your Microsoft sign-in has expired. Connect Outlook again.');
        }
        throw e;
    }
    if (data.refresh_token) {
        await pool.query('UPDATE my_day.connections SET refresh_token = $2, scopes = $3, updated_at = now() WHERE email = $1', [email, encrypt(data.refresh_token), String(data.scope || '')]);
    }
    accessCache.set(email, { token: data.access_token, expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000 });
    return data.access_token;
}

async function graph(token, path) {
    const res = await fetch(path.startsWith('http') ? path : `${GRAPH}${path}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', Prefer: 'outlook.timezone="India Standard Time", outlook.body-content-type="text"' },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(data?.error?.message || `Microsoft Graph ${res.status}`);
        err.status = res.status;
        err.code = res.status === 403 ? 'permission' : data?.error?.code || 'graph_error';
        throw err;
    }
    return data;
}

// ------------------------------------------------------------------ routes
const router = express.Router();

// Microsoft redirects the browser here: no Emami Apps session on this hop, the one-time state identifies the person.
router.get('/oauth/callback', async (req, res) => {
    const back = (q) => res.redirect(302, `${APP_PAGE}?${new URLSearchParams(q).toString()}`);
    try {
        await ready;
        if (!configured()) return back({ outlook: 'error', reason: 'My Day is not configured on this server yet.' });
        if (req.query.error) return back({ outlook: 'error', reason: String(req.query.error_description || req.query.error).split('\r\n')[0].slice(0, 300) });
        const nonce = String(req.query.state || '');
        const code = String(req.query.code || '');
        if (!/^[A-Za-z0-9_-]{20,100}$/.test(nonce) || !code) return back({ outlook: 'error', reason: 'The Microsoft sign-in did not complete. Please try again.' });
        const { rows } = await pool.query(
            `DELETE FROM my_day.oauth_state WHERE nonce = $1 RETURNING email, verifier, created_at > now() - make_interval(mins => $2) AS fresh`, [nonce, STATE_TTL_MIN]);
        const st = rows[0];
        if (!st || !st.fresh) return back({ outlook: 'error', reason: 'The sign-in link expired. Please press Connect Outlook again.' });

        const tok = await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI, code_verifier: st.verifier, scope: SCOPES.join(' ') });
        if (!tok.refresh_token) return back({ outlook: 'error', reason: 'Microsoft did not allow offline access. Ask IT to add offline_access to the app.' });
        const me = await graph(tok.access_token, '/me?$select=id,mail,userPrincipalName');
        const msEmails = [me.mail, me.userPrincipalName].filter(Boolean).map((e) => String(e).toLowerCase());
        if (!msEmails.includes(st.email)) {
            return back({ outlook: 'error', reason: `You signed in to Microsoft as ${msEmails[0] || 'another account'}. Sign in with ${st.email}.` });
        }
        await pool.query(
            `INSERT INTO my_day.connections (email, ms_email, ms_user_id, refresh_token, scopes) VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (email) DO UPDATE SET ms_email = EXCLUDED.ms_email, ms_user_id = EXCLUDED.ms_user_id, refresh_token = EXCLUDED.refresh_token,
                 scopes = EXCLUDED.scopes, connected_at = now(), updated_at = now()`,
            [st.email, msEmails[0], me.id || null, encrypt(tok.refresh_token), String(tok.scope || '')]);
        accessCache.set(st.email, { token: tok.access_token, expiresAt: Date.now() + (Number(tok.expires_in) || 3600) * 1000 });
        console.log(`[my-day] ${st.email} connected Outlook`);
        back({ outlook: 'connected' });
    } catch (e) {
        console.error('[my-day] callback', e.code || '', e.message);
        back({ outlook: 'error', reason: 'Microsoft sign-in failed. Please try again; if it keeps failing, ask IT to check the My Day app registration.' });
    }
});

router.use(requireUser);

router.get('/status', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT ms_email, scopes, connected_at FROM my_day.connections WHERE email = $1', [req.email]);
        const c = rows[0];
        res.json({ configured: configured(), connected: !!c, msEmail: c?.ms_email || '', connectedAt: c?.connected_at || null, scopes: c ? c.scopes.split(' ').filter(Boolean) : [], redirectUri: REDIRECT_URI });
    } catch (e) {
        console.error('[my-day] status', e.message);
        res.status(500).json({ error: 'Could not read your connection.' });
    }
});

router.post('/connect', async (req, res) => {
    if (!configured()) return res.status(503).json({ error: 'My Day is not configured on this server yet (Microsoft app settings or token key missing).' });
    try {
        const nonce = crypto.randomBytes(24).toString('base64url');
        const verifier = crypto.randomBytes(48).toString('base64url');
        const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
        await pool.query(`DELETE FROM my_day.oauth_state WHERE created_at < now() - make_interval(mins => $1) OR email = $2`, [STATE_TTL_MIN, req.email]);
        await pool.query('INSERT INTO my_day.oauth_state (nonce, email, verifier) VALUES ($1, $2, $3)', [nonce, req.email, verifier]);
        const url = `${LOGIN}/authorize?${new URLSearchParams({
            client_id: CLIENT_ID, response_type: 'code', redirect_uri: REDIRECT_URI, response_mode: 'query',
            scope: SCOPES.join(' '), state: nonce, code_challenge: challenge, code_challenge_method: 'S256',
            login_hint: req.email, prompt: 'select_account',
        }).toString()}`;
        res.json({ url });
    } catch (e) {
        console.error('[my-day] connect', e.message);
        res.status(500).json({ error: 'Could not start the Microsoft sign-in.' });
    }
});

router.post('/disconnect', async (req, res) => {
    try {
        await pool.query('DELETE FROM my_day.connections WHERE email = $1', [req.email]);
        accessCache.delete(req.email);
        res.json({ ok: true });
    } catch (e) {
        console.error('[my-day] disconnect', e.message);
        res.status(500).json({ error: 'Could not disconnect Outlook.' });
    }
});

// ------------------------------------------------------------------ the summary
const AUTOMATED_FROM = /(^|[._-])(no-?reply|do-?not-?reply|donotreply|notifications?|mailer-daemon|postmaster|alerts?|bounce|system|automated|newsletter)([._-]|@)/i;
const AUTOMATED_SUBJECT = /^(automatic reply|auto(matic)?[- ]?reply|out of (the )?office|undeliverable|delivery status notification|accepted:|declined:|tentative:|canceled:|cancelled:|read:|not read:)/i;
const ASK = /\?|\b(please|pls|plz|kindly|request(ing)?|approv(e|al)|confirm|review|urgent|asap|revert|let me know|required|need(ed)?|sign[- ]?off|action|reply|respond|feedback|advise|can you|could you|would you)\b/i;
const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const addr = (r) => String(r?.emailAddress?.address || '').toLowerCase();
const person = (r) => ({ name: r?.emailAddress?.name || addr(r), email: addr(r) });

/** Pure: which inbox messages need my reply, and which are FYI. Exported for tests. */
function classifyMail(inbox, sent, me) {
    const myLastReply = new Map(); // conversationId -> latest sent time
    for (const s of sent) {
        const t = Date.parse(s.sentDateTime || s.createdDateTime || 0);
        if (s.conversationId && t > (myLastReply.get(s.conversationId) || 0)) myLastReply.set(s.conversationId, t);
    }
    const needsReply = [];
    const fyi = [];
    const seenConversation = new Set();
    for (const m of inbox) {
        if (m['@odata.type'] === '#microsoft.graph.eventMessage' || m.meetingMessageType) continue; // invitations: see invites
        const from = addr(m.from) || addr(m.sender);
        if (!from || from === me) continue;
        const received = Date.parse(m.receivedDateTime);
        const to = (m.toRecipients || []).map(addr);
        const cc = (m.ccRecipients || []).map(addr);
        const item = {
            id: m.id, subject: m.subject || '(no subject)', from: person(m.from || m.sender), received: m.receivedDateTime,
            preview: strip(m.bodyPreview).slice(0, 220), link: m.webLink || '', importance: m.importance || 'normal',
            flagged: m.flag?.flagStatus === 'flagged', isRead: !!m.isRead, toMe: to.includes(me), ccOnly: !to.includes(me) && cc.includes(me),
            recipients: to.length + cc.length,
        };
        const replied = m.conversationId && (myLastReply.get(m.conversationId) || 0) > received;
        const automated = AUTOMATED_FROM.test(from) || AUTOMATED_SUBJECT.test(item.subject) || m.inferenceClassification === 'other';
        // One entry per conversation: the newest message (the list is newest first).
        if (m.conversationId) {
            if (seenConversation.has(m.conversationId)) continue;
            seenConversation.add(m.conversationId);
        }
        if (replied) continue;
        let why = '';
        if (item.flagged) why = 'You flagged it';
        else if (!automated && item.toMe) {
            if (item.importance === 'high') why = 'Marked high importance';
            else if (to.length === 1 && item.recipients <= 3) why = ASK.test(`${item.subject} ${item.preview}`) ? 'Sent to you with a question or request' : 'Sent only to you';
            else if (to.length <= 10 && ASK.test(`${item.subject} ${item.preview}`)) why = 'Addressed to you with a question or request';
        }
        if (why) needsReply.push({ ...item, why });
        else if (!automated) fyi.push(item);
    }
    return { needsReply, fyi: fyi.slice(0, 40) };
}

const isoDaysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();
/** Start of today and of day+N in IST, as ISO strings Graph accepts. */
function istDay(offsetDays = 0) {
    const ist = new Date(Date.now() + 5.5 * 3600000);
    const ymd = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + offsetDays));
    return new Date(ymd.getTime() - 5.5 * 3600000).toISOString();
}

async function collect(fn) {
    try { return { items: await fn() }; } catch (e) {
        if (e instanceof NotConnected) return { error: e.message, code: 'not_connected' };
        if (e.code === 'permission') return { error: 'Microsoft refused this part: the permission was not granted. Connect Outlook again and accept all permissions, or ask IT.', code: 'permission' };
        console.error('[my-day] section failed:', e.code || '', e.message);
        return { error: 'Could not load this part just now.', code: 'failed' };
    }
}

async function mailSection(token, me, days) {
    const since = isoDaysAgo(days);
    const sel = '$select=id,subject,from,sender,toRecipients,ccRecipients,receivedDateTime,sentDateTime,conversationId,bodyPreview,importance,flag,isRead,webLink,inferenceClassification';
    const [inbox, sent] = await Promise.all([
        graph(token, `/me/mailFolders/inbox/messages?${sel}&$filter=receivedDateTime ge ${since}&$orderby=receivedDateTime desc&$top=100`),
        graph(token, `/me/mailFolders/sentitems/messages?$select=conversationId,sentDateTime&$filter=sentDateTime ge ${since}&$orderby=sentDateTime desc&$top=200`),
    ]);
    return classifyMail(inbox.value || [], sent.value || [], me);
}

const eventOut = (e) => ({
    id: e.id, subject: e.subject || '(no subject)', start: e.start?.dateTime, end: e.end?.dateTime, isAllDay: !!e.isAllDay,
    organizer: person(e.organizer), location: e.location?.displayName || '', joinUrl: e.onlineMeeting?.joinUrl || '',
    link: e.webLink || '', response: e.responseStatus?.response || 'none', isOrganizer: !!e.isOrganizer, isCancelled: !!e.isCancelled,
});

async function calendarSection(token) {
    const sel = '$select=id,subject,start,end,isAllDay,organizer,location,onlineMeeting,webLink,responseStatus,isOrganizer,isCancelled,showAs';
    const [today, ahead] = await Promise.all([
        graph(token, `/me/calendarView?startDateTime=${istDay(0)}&endDateTime=${istDay(1)}&${sel}&$orderby=start/dateTime&$top=50`),
        graph(token, `/me/calendarView?startDateTime=${new Date().toISOString()}&endDateTime=${istDay(15)}&${sel}&$orderby=start/dateTime&$top=150`),
    ]);
    return {
        meetings: (today.value || []).filter((e) => !e.isCancelled).map(eventOut),
        invites: (ahead.value || []).filter((e) => !e.isOrganizer && !e.isCancelled && e.responseStatus?.response === 'notResponded').map(eventOut),
    };
}

async function teamsSection(token, myId, days) {
    const data = await graph(token, '/me/chats?$expand=lastMessagePreview&$orderby=lastMessagePreview/createdDateTime desc&$top=50');
    const since = Date.now() - days * 86400000;
    const out = [];
    for (const c of data.value || []) {
        const lm = c.lastMessagePreview;
        if (!lm || lm.isDeleted || lm.messageType !== 'message') continue;
        const at = Date.parse(lm.createdDateTime);
        if (!(at >= since)) continue;
        const fromId = lm.from?.user?.id;
        if (!fromId || fromId === myId) continue; // the last word is mine (or a bot / system event)
        const readAt = Date.parse(c.viewpoint?.lastMessageReadDateTime || 0);
        out.push({
            id: c.id, topic: c.topic || (c.chatType === 'oneOnOne' ? lm.from?.user?.displayName : 'Group chat') || 'Chat',
            chatType: c.chatType, from: lm.from?.user?.displayName || '', at: lm.createdDateTime, preview: strip(lm.body?.content).slice(0, 200),
            unread: !(readAt >= at), link: c.webUrl || '',
        });
    }
    return out;
}

async function emamiAppsSection(email) {
    const { rows } = await pool.query(
        `SELECT id, app_id, kind, title, body, link, created_at FROM emami_apps.notifications
          WHERE email = $1 AND read_at IS NULL AND kind IN ('action', 'bad') AND created_at > now() - interval '30 days'
          ORDER BY created_at DESC LIMIT 50`, [email]);
    return rows.map((r) => ({ id: String(r.id), app: r.app_id, kind: r.kind, title: r.title, body: r.body, link: r.link, at: r.created_at }));
}

router.get('/summary', async (req, res) => {
    const days = Math.min(7, Math.max(1, Number.parseInt(req.query.days, 10) || 2));
    const emamiApps = await collect(() => emamiAppsSection(req.email));
    let token = '';
    let me = { email: req.email, id: '' };
    const conn = (await pool.query('SELECT ms_email, ms_user_id FROM my_day.connections WHERE email = $1', [req.email]).catch(() => ({ rows: [] }))).rows[0];
    if (conn) me = { email: conn.ms_email, id: conn.ms_user_id || '' };
    const notConnected = { error: 'Outlook is not connected.', code: 'not_connected' };
    if (!conn || !configured()) return res.json({ connected: false, days, mail: notConnected, calendar: notConnected, teams: notConnected, emamiApps });
    try { token = await accessToken(req.email); } catch (e) {
        const err = e instanceof NotConnected ? { error: e.message, code: 'not_connected' } : { error: 'Microsoft sign-in could not be refreshed just now.', code: 'failed' };
        if (!(e instanceof NotConnected)) console.error('[my-day] token', e.code || '', e.message);
        return res.json({ connected: !(e instanceof NotConnected), days, mail: err, calendar: err, teams: err, emamiApps });
    }
    const [mail, calendar, teams] = await Promise.all([
        collect(() => mailSection(token, me.email, days)),
        collect(() => calendarSection(token)),
        collect(() => teamsSection(token, me.id, days)),
    ]);
    res.json({ connected: true, days, generatedAt: new Date().toISOString(), mail, calendar, teams, emamiApps });
});

module.exports = router;
module.exports._test = { classifyMail, encrypt, decrypt, istDay };
