'use strict';
const express = require('express');
const { ready } = require('./db/ready');
const { initSchema } = require('./db/schema');
const { requireAccess } = require('./middleware/auth');
const { permissionGate } = require('./middleware/permission');
const { rateLimit } = require('./middleware/rateLimit');

/*
   SAMADHAN — Emami service desk (SAP / primary sales, secondary sales apps, digital apps, IT). Frontend: embedded-apps/samadhan. Backend: this folder, mounted at
   /api/samadhan (and on TRANSPORT_PATH below, the route the web server forwards today), with its own `samadhan`
   Postgres schema (db/pool.js) and migrations (db/migrate.js).

     db/          schema.js (tables, indexes), seed.js (base configuration), ready.js (startup promise),
                  pool.js (schema name in one place), migrate.js (v7 migrations with up / down)
     lib/         business logic: business hours, SLA, severity matrix, round robin, automations, tickets,
                  templates and notifications, Microsoft 365 mail, scheduled checks
     middleware/  auth.js (hub session + Samadhan grant + role), rateLimit.js (per-person limits)
     routes/      HTTP endpoints: me & reference data, tickets, board / dashboard / report, admin, scheduler
     tests/       API test suite (runs against a local throwaway Postgres; see tests/README.md)

   Sign-in is the Emami Apps hub session. Access is the Samadhan grant in Manage Access (app id 'samadhan'), and its role decides what a
   person can do: Agent (work tickets), Supervisor (+ daily report), Admin (+ Samadhan configuration).

   Each ticket gets a severity from the Category -> Function matrix (which sets its priority), SLA due dates from
   the policy linked to its group (else the default policy) on business hours where the target says so, round-robin
   assignment in round-robin groups (only agents whose status is Available), and the automations on create, update
   and time. Scheduled work (SLA reminders / violations, time automations, mailbox intake) runs from
   POST /api/samadhan/jobs/run (Admin, or the x-internal-secret header for a scheduler) and also at most every few
   minutes on normal traffic, so it works with no long-running worker. Ticket numbers start at 100000.
*/

const router = express.Router();

// VAPT hardening for every Samadhan API answer (the file download route sets its own, stricter headers later):
// nothing is cached by browsers or proxies, no MIME sniffing, no framing, no referrer, and Express isn't advertised.
router.use((req, res, next) => {
    res.removeHeader('X-Powered-By');
    res.set({
        'Cache-Control': 'no-store',
        Pragma: 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Resource-Policy': 'same-site',
    });
    next();
});
// Only the methods the API uses; TRACE / CONNECT and the like get a plain 405.
const METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
router.use((req, res, next) => (METHODS.has(req.method) ? next() : res.status(405).json({ success: false, error: 'Method not allowed.' })));

// Scheduler entry point - authenticates itself (admin session or internal secret), so it sits before requireAccess.
// 2026-12-06: a POST with an Idempotency-Key runs once; repeats get the first answer (lib/idempotency.js).
router.use(require('./lib/idempotency').idempotent);
router.use(require('./routes/jobs'));
// Requester portal and WhatsApp webhook: no hub sign-in, their own limits (routes/public.js).
router.use(require('./routes/public'));
// Self-service for end users (Requester role): their own tickets only, its own sign-in check (routes/self.js).
router.use(require('./routes/self'));
// Signed 5-minute file links and the portal upload (routes/attachments.js) - checked by their own tokens.
router.use(require('./routes/attachments').publicRouter);
// v7 Phase 9: inbound integrations (Cloud ALM, monitoring) - their own API key / token (routes/integrations.js).
router.use(require('./routes/integrations').publicRouter);
// Every signed-in route also passes the permission gate (middleware/permission.js: one rule per route, v7 Phase 2).
router.use(requireAccess, rateLimit, permissionGate);
router.use(require('./routes/me'));
router.use(require('./routes/tickets'));
router.use(require('./routes/work'));
router.use(require('./routes/reports'));
router.use(require('./routes/insights'));
router.use(require('./routes/attachments').router);
router.use('/admin', require('./routes/admin'));
router.use('/admin/authz', require('./routes/authz'));
// v7 Phase 3: workspaces, applications, priority matrix, mail classification (Admin; routes/workspaces.js).
router.use('/admin', require('./routes/workspaces'));
// v7 Phase 4: SAP details, external references, reference masters (routes/sap.js).
router.use(require('./routes/sap'));
// v7 Phase 5: IT details (routes/it.js).
router.use(require('./routes/it'));
// v7 Phase 6: transports, change planning, approvals, calendar, catalogue, registers (routes/change.js).
router.use(require('./routes/change'));
// v7 Phase 7: major incident, PIR, problem / KEDB, candidates, duplicates, service health (routes/problem.js).
router.use(require('./routes/problem'));
// v7 Phase 8: S/4HANA Programme details, burn-down, KPIs, hypercare (routes/program.js).
router.use(require('./routes/program'));
// v7 Phase 9: Admin > Integrations; analytics extras per desk (routes/integrations.js, routes/analyticsDesks.js).
router.use(require('./routes/integrations').router);
router.use(require('./routes/analyticsDesks'));
// ITSM support model (7.11): Admin > Support model, ticket support vendor / escalations, vendor scorecard, ticket migration.
router.use(require('./routes/itsm'));
// Configuration management (CMDB, 7.12) and the ITSM overview.
router.use(require('./routes/cmdb'));
// Public portal screen: open / closed, approved partners (2026-12-06).
router.use(require('./routes/portalAdmin'));

// ---------- Transport route ----------
// The dev web server forwards only one older route name to this backend until its own /api/samadhan block is added
// (deploy/add-samadhan-nginx-route.sh, needs root). server.js mounts the same router there; the app switches to it
// by itself. Nothing a user sees carries that name. No headers or logging - it is the same API.
// Removed (set to null) once the web server forwards /api/samadhan - see deploy/add-samadhan-nginx-route.sh.
const TRANSPORT_PATH = '/setu';
function transportRoute(req, res, next) { next(); }

// Last stop for errors thrown outside a route's own handling (oversized upload, malformed body, a bug): a short JSON
// message and the right status - never the Express HTML page with a stack trace. The detail goes to the server log.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    const status = Number(err?.status || err?.statusCode) || 500;
    if (status >= 500) console.error('[samadhan] unhandled', req.method, req.path, err?.stack || err);
    if (res.headersSent) return;
    const message = status === 413 ? 'The file or request is too large.' : status < 500 ? 'Bad request.' : 'Something went wrong. Please try again.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ success: false, error: message });
}
router.use(errorHandler);

module.exports = router;
module.exports.TRANSPORT_PATH = TRANSPORT_PATH;
module.exports.legacyAlias = transportRoute; // server.js written by an older deploy script calls this
module.exports.errorHandler = errorHandler; // server.js also mounts it at app level for body-parser errors on Samadhan paths
module.exports.ready = ready;
module.exports.initSchema = initSchema;
