/*
   Local backend for the e2e tests and for running the app on this PC without a database or SAP: the real
   backend/publicityExpenses router (mock data source, in-memory store for rules / budget / mapping) with the Manage
   Access check stubbed: e2e.user@ = Admin, e2e.viewer@ = User. Never used on a server.
   Usage: node e2e/mock-server.js [port]  (default 4195; prints TOKEN= (admin) and VIEWER_TOKEN= for the browser)
*/
process.env.HUB_AUTH_JWT_SECRET = process.env.HUB_AUTH_JWT_SECRET || 'local-e2e-secret';
process.env.PUBEXP_SOURCE = 'mock';
process.env.PUBEXP_STORE = 'memory';
// One test user drives every screen back to back: the per-user limits are for real users, not this local test server.
process.env.PUBEXP_RATE_USER_PER_MIN = process.env.PUBEXP_RATE_USER_PER_MIN || '5000';
process.env.PUBEXP_RATE_DETAIL_PER_MIN = process.env.PUBEXP_RATE_DETAIL_PER_MIN || '1000';
process.env.PUBEXP_RATE_CHANGE_PER_MIN = process.env.PUBEXP_RATE_CHANGE_PER_MIN || '1000';
const path = require('path');
const backend = path.join(__dirname, '..', '..', '..', 'backend');
const express = require(path.join(backend, 'node_modules', 'express'));
const jwt = require(path.join(backend, 'node_modules', 'jsonwebtoken'));
const db = require(path.join(backend, 'db'));
const ROLES = { 'e2e.user@emamigroup.com': 'Admin', 'e2e.viewer@emamigroup.com': 'User' };
// Emami Apps logins + app roles in memory, so "Add user" in product-wise authorization works end to end.
const LOGINS = { 'e2e.user@emamigroup.com': true, 'e2e.viewer@emamigroup.com': true };
const stub = async (sql, args) => {
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return { rows: [] };
    if (sql.includes('INSERT INTO emami_apps.authorized_users')) { LOGINS[args[0]] = true; return { rows: [] }; }
    if (sql.includes('INSERT INTO emami_apps.authorized_user_apps')) { if (!ROLES[args[0]]) ROLES[args[0]] = 'User'; return { rows: [] }; }
    if (sql.includes('LEFT JOIN')) return { rows: Object.entries(ROLES).map(([email, role]) => ({ email, role, is_active: true })) }; // access cockpit
    if (sql.includes('= ANY(')) return { rows: args[0].filter((e) => e in LOGINS).map((e) => ({ email: e, is_active: LOGINS[e] })) };
    if (sql.includes('FOR UPDATE')) return { rows: args[0] in LOGINS ? [{ is_active: LOGINS[args[0]] }] : [] };
    return sql.includes('authorized_user_apps') ? { rows: ROLES[args[0]] ? [{ role: ROLES[args[0]] }] : [] } : { rows: [{ is_active: true }] };
};
db.pool.query = stub;
db.pool.connect = async () => ({ query: stub, release: () => {} });
const router = require(path.join(backend, 'publicityExpenses'));

const app = express();
app.use((req, res, next) => {
    res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS' });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});
app.use(express.json({ limit: '6mb' }));
app.use('/api/me/publicity-expenses', router);
const port = Number(process.argv[2]) || 4195;
app.listen(port, '127.0.0.1', () => {
    const sign = (email) => jwt.sign({ email }, process.env.HUB_AUTH_JWT_SECRET, { expiresIn: '12h' });
    console.log(`publicity-expenses mock backend on http://127.0.0.1:${port}/api/me/publicity-expenses`);
    console.log(`TOKEN=${sign('e2e.user@emamigroup.com')}`);
    console.log(`VIEWER_TOKEN=${sign('e2e.viewer@emamigroup.com')}`);
});
