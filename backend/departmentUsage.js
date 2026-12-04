const { pool } = require('./db');
const { getUserBase } = require('./orgProfile');

// Access Tracker: app usage grouped by department. Department comes from Microsoft Entra ID (the same
// directory data the People page and My Profile use, cached by orgProfile.getUserBase); people the
// directory has no department for are grouped as "Not set". Only active authorised users are counted,
// matching /admin/apps and /admin/overview. Admin / Super Admin only (requireAccessManager).
const NOT_SET = 'Not set';

function register(apiRouter, { requireAccessManager }) {
    apiRouter.get('/admin/departments', requireAccessManager, async (req, res) => {
        try {
            const [{ rows: users }, { rows: opens }, people] = await Promise.all([
                pool.query(`SELECT au.email, COALESCE(NULLIF(u.name, ''), '') AS name
                              FROM emami_apps.authorized_users au
                              LEFT JOIN emami_apps.users u ON lower(u.email) = lower(au.email)
                             WHERE au.is_active = true`),
                pool.query(`SELECT lower(u.email) AS email, e.app_id, COUNT(*) AS opens, MAX(e.occurred_at) AS last_opened
                              FROM emami_apps.events e
                              JOIN emami_apps.users u ON u.user_id = e.user_id
                              JOIN emami_apps.authorized_users au ON lower(au.email) = lower(u.email) AND au.is_active = true
                             WHERE e.event_type = 'APP_OPEN' AND e.app_id IS NOT NULL
                             GROUP BY lower(u.email), e.app_id`),
                getUserBase().catch((err) => { console.error('[admin] Department directory unavailable:', err.message); return []; }),
            ]);
            const deptOf = new Map(people.map((p) => [String(p.email).toLowerCase(), String(p.department || '').trim() || NOT_SET]));
            const opensBy = new Map();
            for (const r of opens) {
                if (!opensBy.has(r.email)) opensBy.set(r.email, []);
                opensBy.get(r.email).push({ appId: r.app_id, opens: Number(r.opens), lastOpened: r.last_opened });
            }
            const depts = new Map();
            for (const u of users) {
                const email = String(u.email).toLowerCase();
                const name = deptOf.get(email) || NOT_SET;
                if (!depts.has(name)) depts.set(name, { department: name, users: [], apps: new Map(), opens: 0, lastOpened: null });
                const d = depts.get(name);
                const mine = opensBy.get(email) || [];
                const total = mine.reduce((s, a) => s + a.opens, 0);
                d.users.push({ email, name: u.name || null, opens: total });
                d.opens += total;
                for (const a of mine) {
                    const cur = d.apps.get(a.appId) || { appId: a.appId, opens: 0, users: 0 };
                    cur.opens += a.opens; cur.users += 1;
                    d.apps.set(a.appId, cur);
                    if (a.lastOpened && (!d.lastOpened || a.lastOpened > d.lastOpened)) d.lastOpened = a.lastOpened;
                }
            }
            const departments = [...depts.values()].map((d) => ({
                department: d.department,
                totalUsers: d.users.length,
                activeUsers: d.users.filter((u) => u.opens > 0).length,
                opens: d.opens,
                lastOpened: d.lastOpened,
                apps: [...d.apps.values()].sort((a, b) => b.opens - a.opens),
                users: d.users.sort((a, b) => b.opens - a.opens),
            })).sort((a, b) => b.opens - a.opens || a.department.localeCompare(b.department));
            res.json({ success: true, departments });
        } catch (err) {
            console.error('[admin] Failed to load department-wise usage:', err.message);
            res.status(500).json({ success: false, error: 'Could not load department-wise usage.' });
        }
    });
}

module.exports = { register };
