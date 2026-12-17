/*
   Users of Marketing Spend Analysis (added 2026-12-17): the people with the app in Manage Access, and adding a person
   from the product-wise authorization cockpit, so an app admin can give access and products in one step.

   Least privilege (VAPT): an app admin can add a person to THIS app only and only as role User - never Admin, never
   another app; an existing role is never changed (ON CONFLICT DO NOTHING). A person with an Emami Apps login gets the
   app; a deactivated login is refused (reactivate in Admin Center > People, as the hub does). A person without a login
   gets one the way Admin Center's Add User creates it (Viewer, names given), only for the company e-mail domains
   (PUBEXP_NEW_LOGIN_DOMAINS, default emamigroup.com); other addresses go through Admin Center. One transaction,
   bound parameters only; the caller audits it.
*/
const NAME_RE = /^[\p{L}][\p{L} .'-]{0,59}$/u;

const newLoginDomains = () => (process.env.PUBEXP_NEW_LOGIN_DOMAINS || 'emamigroup.com').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean);
const domainOk = (email) => newLoginDomains().includes(String(email).split('@')[1] || '');

class AccessError extends Error {
    constructor(message, status = 400) { super(message); this.status = status; }
}

/** Users with the app in Manage Access, with role and active flag (cockpit and template upload). */
const appUsers = (pool, appId) => pool.query('SELECT a.email, a.role, u.is_active FROM emami_apps.authorized_user_apps a LEFT JOIN emami_apps.authorized_users u ON u.email = a.email WHERE a.app_id = $1 ORDER BY a.email', [appId]);

/** Emami Apps logins of these e-mails (lower case): Map email -> { active }. */
async function logins(pool, emails) {
    if (!emails.length) return new Map();
    const { rows } = await pool.query('SELECT lower(email) AS email, is_active FROM emami_apps.authorized_users WHERE lower(email) = ANY($1::text[])', [emails]);
    return new Map(rows.map((r) => [r.email, { active: r.is_active !== false }]));
}

/** Names for a new login: first name required, last name optional. Returns { firstName, lastName } or { error }. */
function checkNames(firstName, lastName) {
    const f = String(firstName ?? '').trim().replace(/\s+/g, ' '); const l = String(lastName ?? '').trim().replace(/\s+/g, ' ');
    if (!f) return { error: 'First name is needed for a person who has no Emami Apps login yet.' };
    if (!NAME_RE.test(f) || (l && !NAME_RE.test(l))) return { error: 'Names may contain letters, spaces, dot, apostrophe and hyphen only (at most 60).' };
    return { firstName: f, lastName: l };
}

/**
 * What adding this person would do, without changing anything: 'has-app' | 'grant' (login exists) | 'new-login' | error.
 * login = { active } or undefined; names only needed for a new login.
 */
function planAdd(email, login, hasApp, names) {
    if (hasApp) return { action: 'has-app' };
    if (login && !login.active) return { error: `${email} has a deactivated Emami Apps login - reactivate it in Admin Center > People first.` };
    if (login) return { action: 'grant' };
    if (!domainOk(email)) return { error: `${email} has no Emami Apps login and is not a company address (${newLoginDomains().join(', ')}) - add the person in Admin Center first.` };
    const n = checkNames(names?.firstName, names?.lastName);
    if (n.error) return { error: `${email}: ${n.error}` };
    return { action: 'new-login', ...n };
}

/** Run fn(client) in one transaction. */
async function tx(pool, fn) {
    const c = await pool.connect();
    try { await c.query('BEGIN'); const out = await fn(c); await c.query('COMMIT'); return out; } catch (e) { await c.query('ROLLBACK').catch(() => null); throw e; } finally { c.release(); }
}

/** Give the app (role User) to the people planned; creates the logins planned as new. Returns the e-mails changed. */
async function grantUsers(pool, appId, plans) {
    const todo = plans.filter((p) => p.action === 'grant' || p.action === 'new-login');
    if (!todo.length) return [];
    return tx(pool, async (c) => {
        const done = [];
        for (const p of todo) {
            const cur = (await c.query('SELECT is_active FROM emami_apps.authorized_users WHERE lower(email) = $1 FOR UPDATE', [p.email])).rows[0];
            if (cur && cur.is_active === false) throw new AccessError(`${p.email} has a deactivated Emami Apps login - reactivate it in Admin Center > People first.`, 409);
            if (!cur) {
                if (p.action !== 'new-login') throw new AccessError(`${p.email} has no Emami Apps login any more - check again.`, 409);
                await c.query('INSERT INTO emami_apps.authorized_users (email, first_name, last_name) VALUES ($1,$2,$3)', [p.email, p.firstName, p.lastName || null]);
            }
            await c.query("INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ($1,$2,'User') ON CONFLICT (email, app_id) DO NOTHING", [p.email, appId]);
            done.push(p.email);
        }
        return done;
    });
}

module.exports = { appUsers, logins, planAdd, grantUsers, checkNames, domainOk, newLoginDomains, AccessError };
