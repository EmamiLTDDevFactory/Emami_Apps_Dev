const { pool } = require('./db');

// Access Tracker: per-day, per-user, per-app open counts for active authorised users, which the Access Tracker
// groups by module tile (the hub's app categories: IT, CPD, Supply Chain, ...) for its Department usage
// view. Same events and scope as /admin/apps. Admin / Super Admin only (requireAccessManager).
function register(apiRouter, { requireAccessManager }) {
    apiRouter.get('/admin/departments', requireAccessManager, async (req, res) => {
        try {
            // One row per day (IST) x user x app, last 400 days: the Access Tracker filters and groups these
            // in the browser (date range, module tile, app, person).
            const { rows } = await pool.query(`
                SELECT to_char((e.occurred_at AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD') AS d,
                       lower(u.email) AS email, e.app_id, COUNT(*) AS opens
                  FROM emami_apps.events e
                  JOIN emami_apps.users u ON u.user_id = e.user_id
                  JOIN emami_apps.authorized_users au ON lower(au.email) = lower(u.email) AND au.is_active = true
                 WHERE e.event_type = 'APP_OPEN' AND e.app_id IS NOT NULL AND e.occurred_at >= now() - interval '400 days'
                 GROUP BY 1, 2, 3
                 ORDER BY 1`);
            res.json({ success: true, usage: rows.map((r) => ({ d: r.d, email: r.email, appId: r.app_id, opens: Number(r.opens) })) });
        } catch (err) {
            console.error('[admin] Failed to load module-wise usage:', err.message);
            res.status(500).json({ success: false, error: 'Could not load department usage.' });
        }
    });
}

module.exports = { register };
