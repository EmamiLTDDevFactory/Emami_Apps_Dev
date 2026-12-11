'use strict';
/*
   VAPT hardening (2026-12-02) end to end against a running backend (fresh throwaway database): response headers,
   no stack traces, methods, oversized / hostile input, CMDB data scope, self-service privacy, Requester demotion,
   report bounds and the suggest rate limit. See docs/v7/VAPT-READINESS.md.
     SAMADHAN_TEST_ALLOW=1 SAMADHAN_TEST_API=http://localhost:4191/api/samadhan SAMADHAN_TEST_PG=postgres://postgres@localhost:55432/samadhan_test node backend/samadhan/tests/vapt.api.test.js
*/
const path = require('path');
const http = require('http');
const BACKEND = path.join(__dirname, '..', '..');
require(path.join(BACKEND, 'node_modules/dotenv')).config({ path: path.join(BACKEND, '.env'), quiet: true });
const jwt = require(path.join(BACKEND, 'node_modules/jsonwebtoken'));
const { Client } = require(path.join(BACKEND, 'node_modules/pg'));

const T = (name, fallback) => process.env[`SAMADHAN_TEST_${name}`] || fallback;
const API = T('API', 'http://localhost:4191/api/samadhan');
const PG = T('PG', 'postgres://postgres@localhost:55432/samadhan_test');
const SECRET = process.env.HUB_AUTH_JWT_SECRET;
if (T('ALLOW') !== '1' || !/@(localhost|127\.0\.0\.1)[:/]/.test(PG) || !/\/\/(localhost|127\.0\.0\.1)[:/]/.test(API)) {
    console.error('Refusing to run: set SAMADHAN_TEST_ALLOW=1 and point SAMADHAN_TEST_PG / SAMADHAN_TEST_API at localhost only.');
    process.exit(2);
}
if (!SECRET) { console.error('HUB_AUTH_JWT_SECRET must be set - the same value the backend under test uses.'); process.exit(2); }

let fails = 0;
const check = (cond, label, extra) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 260) : ''}`); if (!cond) fails++; };
const tok = (email) => jwt.sign({ email }, SECRET, { expiresIn: '1h' });
async function call(email, method, url, body, headers = {}) {
    const r = await fetch(API + url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(email ? { Authorization: `Bearer ${tok(email)}` } : {}), ...headers },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
    });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: r.status, body: json, text, headers: r.headers };
}
/** fetch() refuses TRACE, so a raw request. */
function rawMethod(method, url, email) {
    return new Promise((resolve, reject) => {
        const u = new URL(API + url);
        const req = http.request({ host: u.hostname, port: u.port, path: u.pathname, method, headers: { Authorization: `Bearer ${tok(email)}` } }, (res) => {
            let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => resolve({ status: res.statusCode, text: d }));
        });
        req.on('error', reject); req.end();
    });
}
const ADMIN = 'v.admin@emamigroup.com';
const SUP = 'v.sup@emamigroup.com';
const A1 = 'v.agent1@emamigroup.com';
const A2 = 'v.agent2@emamigroup.com';
const REQ = 'v.requester@emamigroup.com';
const noStack = (r) => !/\bat [\w.<>]+ \(|node_modules|<!DOCTYPE|<pre>/i.test(r.text);

(async () => {
    const db = new Client({ connectionString: PG });
    await db.connect();
    // The hub's user list (Manage Access) - created by the hub in real environments; a minimal copy on this throwaway DB.
    await db.query('CREATE TABLE IF NOT EXISTS emami_apps.authorized_users (email text PRIMARY KEY, first_name text, last_name text)');
    for (const [email, role] of [[ADMIN, 'Admin'], [SUP, 'Supervisor'], [A1, 'Agent'], [A2, 'Agent'], [REQ, 'Requester']]) {
        await db.query('INSERT INTO emami_apps.authorized_users (email, first_name, last_name) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [email, 'Test', role]);
        await db.query("INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ($1, 'samadhan', $2) ON CONFLICT DO NOTHING", [email, role]);
    }
    for (const who of [ADMIN, SUP, A1, A2]) await call(who, 'GET', '/me');

    // ---- 1. Response headers on every Samadhan answer ----
    let r = await call(A1, 'GET', '/me');
    const h = r.headers;
    check(r.status === 200 && h.get('cache-control') === 'no-store', 'headers: Cache-Control no-store on signed-in JSON', h.get('cache-control'));
    check(h.get('x-content-type-options') === 'nosniff' && h.get('x-frame-options') === 'DENY' && h.get('referrer-policy') === 'no-referrer', 'headers: nosniff, X-Frame-Options DENY, Referrer-Policy');
    check(!h.get('x-powered-by'), 'headers: no X-Powered-By');
    r = await call(null, 'GET', '/portal/config');
    check(r.headers.get('x-content-type-options') === 'nosniff' && !r.headers.get('x-powered-by'), 'headers: also on public routes');
    r = await call(null, 'GET', '/tickets');
    check(r.status === 401 && r.headers.get('cache-control') === 'no-store', 'headers: also on 401 answers');

    // ---- 2. Errors never show a stack trace or the Express HTML page ----
    r = await call(A1, 'POST', '/tickets', '{"subject": ');
    check(r.status === 400 && r.body?.success === false && noStack(r), 'malformed JSON -> 400 JSON, no stack', r.text.slice(0, 120));
    r = await call(A1, 'POST', '/tickets', JSON.stringify({ subject: 'x'.repeat(7 * 1024 * 1024) }));
    check(r.status === 413 && r.body?.success === false && noStack(r), 'body over the limit -> 413 JSON, no stack', r.text.slice(0, 120));
    r = await call(A1, 'GET', '/no-such-route');
    check(r.status >= 400 && r.status < 500 && r.body?.success === false && noStack(r), 'unknown route -> JSON 4xx');

    // ---- 3. HTTP methods ----
    r = await rawMethod('TRACE', '/me', A1);
    check(r.status === 405 && !/Authorization|Bearer/i.test(r.text), 'TRACE -> 405, nothing echoed', r.status);

    // ---- 4. Hostile input (classifier, paging, ids) ----
    let t0 = Date.now();
    r = await call(A1, 'POST', '/tickets', { subject: '<'.repeat(2 * 1024 * 1024), requesterName: 'Office User', requesterEmail: 'office.user@example.com' });
    check(r.status === 201 && Date.now() - t0 < 15000, 'subject of 2 MB of "<" is cut and classified quickly (no ReDoS)', { status: r.status, ms: Date.now() - t0 });
    const bigId = r.body?.ticket?.id ?? r.body?.id;
    if (bigId) { const s = (await db.query('SELECT length(subject) AS n FROM samadhan.tickets WHERE id = $1', [bigId])).rows[0]; check(s.n <= 500, 'stored subject at most 500 characters', s); }
    t0 = Date.now();
    r = await call(A1, 'POST', `/tickets/${bigId}/attachments`, 'x'.repeat(27 * 1024 * 1024), { 'Content-Type': 'application/octet-stream', 'X-File-Name': 'big.txt' });
    check(r.status === 413 && r.body?.success === false && noStack(r), 'upload over the limit -> 413 JSON, no stack', r.text.slice(0, 120));
    r = await call(A1, 'GET', '/tickets/9999999999');
    check(r.status === 404 && noStack(r), 'ticket id beyond the integer range -> 404', r.body);
    t0 = Date.now();
    r = await call(A1, 'GET', `/tickets/suggest?subject=${encodeURIComponent('<a '.repeat(150))}`);
    check(r.status === 200 && Date.now() - t0 < 5000, 'suggest with tag-like input answers quickly');
    for (const p of ['1e400', '-5', 'abc', '99999999']) {
        r = await call(A1, 'GET', `/tickets?page=${p}`);
        check(r.status === 200 && r.body.page >= 1 && r.body.page <= 1000, `ticket list: page=${p} is clamped`, r.body?.page);
    }
    r = await call(A1, 'POST', '/tickets/bulk', { ids: [99999999999], action: 'watch' });
    check(r.status === 400 && noStack(r) && !/out of range|integer/i.test(r.text), 'bulk: out-of-range id refused without database text', r.body);
    r = await call(A1, 'GET', `/tickets?q=${encodeURIComponent('%')}`);
    check(r.status === 200, 'search for a literal % works');

    // ---- 5. CMDB: ticket lists and counts follow the caller's data scope ----
    r = await call(SUP, 'POST', '/tickets', { subject: 'Payroll server disk failure - confidential', requesterName: 'HR Head', requesterEmail: 'hr.head@example.com' });
    const conf = r.body?.ticket?.id ?? r.body?.id;
    r = await call(SUP, 'PATCH', `/tickets/${conf}`, { confidential: true });
    check(r.status === 200, 'supervisor marks a ticket confidential', r.body);
    r = await call(SUP, 'POST', '/cmdb', { code: 'VAPT-SRV-01', name: 'Payroll DB server', ciClass: 'Server (physical)', status: 'In use' });
    const ciId = r.body?.id;
    check(r.status === 200 && ciId, 'supervisor adds a CI', r.body);
    r = await call(SUP, 'POST', `/tickets/${conf}/cis`, { ciId });
    check(r.status === 200, 'confidential ticket linked to the CI', r.body);
    r = await call(SUP, 'GET', `/cmdb/${ciId}`);
    check(r.status === 200 && r.body.tickets.some((t) => t.id === conf), 'CMDB: supervisor (may see confidential) sees the linked ticket');
    r = await call(A1, 'GET', `/cmdb/${ciId}`);
    check(r.status === 200 && !r.body.tickets.some((t) => t.id === conf), 'CMDB: agent without confidential access does not see it (IDOR fix)', r.body?.tickets);
    r = await call(A1, 'GET', '/cmdb?q=VAPT-SRV');
    const row = r.body?.items?.find((c) => c.id === ciId);
    check(row && row.openTickets === 0 && row.tickets30d === 0, 'CMDB list: counts leave out tickets the agent cannot see', row);
    r = await call(A1, 'GET', '/cmdb/1e3');
    check(r.status === 404, 'CMDB: non-digit id -> 404');
    r = await call(A1, 'GET', `/cmdb?q=${encodeURIComponent('_')}`);
    check(r.status === 200 && !r.body.items.some((c) => c.id === ciId), 'CMDB search: _ is matched literally');

    // ---- 6. Self-service: only the requester's own messages; phone checked ----
    r = await call(REQ, 'POST', '/self/tickets', { subject: 'VPN not connecting from home', phone: '<script>' });
    check(r.status === 400, 'self-service: invalid phone -> 400');
    r = await call(REQ, 'POST', '/self/tickets', { subject: 'VPN not connecting from home', phone: '+91 98300 12345' });
    check(r.status === 201, 'self-service: raise with a valid phone', r.body);
    const sid = r.body?.ticket?.id;
    await db.query(`INSERT INTO samadhan.conversations ("ticketId", kind, "bodyHtml", "bodyText", "fromEmail") VALUES
        ($1, 'INCOMING', '<p>VENDOR-INTERNAL analysis</p>', 'VENDOR-INTERNAL analysis', 'engineer@vendor.example'),
        ($1, 'INCOMING', '<p>MY-OWN follow up</p>', 'MY-OWN follow up', $2)`, [sid, REQ.toUpperCase()]);
    r = await call(REQ, 'GET', `/self/tickets/${sid}`);
    check(r.status === 200 && r.body.conversation.some((c) => /MY-OWN/.test(c.html)), 'self-service: the requester sees their own mail');
    check(!r.body.conversation.some((c) => /VENDOR-INTERNAL/.test(c.html)), 'self-service: third-party mail on the thread is not shown');
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await call(REQ, 'POST', `/self/tickets/${sid}/reply`, { text: `update ${i}` })).status;
    check(last === 429, 'self-service: reply flood on one ticket -> 429', last);

    // ---- 7. Requester demotion switches the agent account off; promotion brings it back ----
    const active = async (e) => (await db.query('SELECT active FROM samadhan.agents WHERE lower(email) = $1', [e])).rows[0]?.active;
    check(await active(A2) === true, 'agent 2 is an active agent');
    r = await call(ADMIN, 'PUT', `/admin/access/${encodeURIComponent(A2)}`, { role: 'Requester' });
    check(r.status === 200 && await active(A2) === false, 'made a Requester -> agent account inactive (no tickets, no internal mail)', r.body);
    r = await call(ADMIN, 'PUT', `/admin/access/${encodeURIComponent(A2)}`, { role: 'Agent' });
    check(r.status === 200 && await active(A2) === true, 'made an Agent again -> account active again');
    r = await call(A2, 'GET', '/me');
    check(r.status === 200, 'agent 2 can sign in again');
    r = await call(ADMIN, 'DELETE', `/admin/access/${encodeURIComponent(A2)}`);
    check(r.status === 200 && await active(A2) === false, 'access removed -> agent account inactive');
    // Hub Manage Access path: grant set to Requester outside Samadhan, the scheduled check catches it.
    await db.query(`UPDATE samadhan.agents SET active = true WHERE lower(email) = $1`, [A2]);
    await db.query(`INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ($1, 'samadhan', 'Requester') ON CONFLICT (email, app_id) DO UPDATE SET role = 'Requester'`, [A2]);
    r = await call(ADMIN, 'POST', '/jobs/run?force=1');
    check(r.status === 200 && await active(A2) === false, 'scheduled check: Requester grant from the hub -> agent account inactive', r.body?.result ?? r.body);

    // ---- 8. Daily report bounds ----
    r = await call(SUP, 'GET', '/reports/daily?from=2026-12-02&to=2026-01-01');
    check(r.status === 400, 'report: from after to -> 400');
    r = await call(SUP, 'GET', '/reports/daily?from=2020-01-01&to=2026-12-31');
    check(r.status === 400 && /one year/.test(r.body?.error || ''), 'report: range over a year -> 400');
    r = await call(SUP, 'GET', '/reports/daily?from=2026-01-01&to=2026-12-31');
    check(r.status === 200, 'report: one year is allowed');

    // ---- 9. Suggest has its own limit (classifier CPU) ----
    let limited = false;
    for (let i = 0; i < 65 && !limited; i++) limited = (await call(SUP, 'GET', '/tickets/suggest?subject=printer%20not%20working')).status === 429;
    check(limited, 'suggest: more than 60 a minute -> 429');
    r = await call(SUP, 'GET', '/me');
    check(r.status === 200, 'other screens still work for that person (separate bucket)');

    await db.end();
    console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
    process.exit(fails ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
