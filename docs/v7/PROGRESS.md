# Samadhan v7 — Progress

## 2026-12-09 — database housekeeping and performance (migration 7.20-housekeeping)

User asked to cut tables / space (report said 25 GB = typo for 26 MB; measured: 87 tables, 26 MB). Plan and table
catalogue: `docs/v7/Samadhan-DB-Size-and-Performance-Plan.pdf`, `docs/v7/Samadhan-Table-Catalogue-and-Rationale.pdf`.
- 7.20 (automatic, down tested in the db gate): drops the never-used `mr_mappings` and v1 `attachments` when empty
  (87 -> 85; no longer created in db/schema.js / install.sql), autovacuum tuning on growing and churny tables, lz4 on long
  text, statement triggers NOTIFY `samadhan_cache` on settings / workspaces / applications / priority_matrix.
- `lib/cache.js`: settings served from memory; dropped on any change (LISTEN in every backend copy; local writes are
  caught in `db/pool.js`); no caching at all while the listener is down; 30 s TTL guard; deep copies. Catalogue and
  config caches subscribe too.
- `lib/retention.js`, daily from lib/jobs.js: AI insights 30 d, integration call log 180 d, parked mail 90 d, presence,
  idempotency keys, portal codes (setting `retention.days`). Tickets / history / audit never touched.
- `lib/idempotency.js`: the answer is stored before it is sent (a retry that came at once could get 409).
- Deploy script keeps the 3 newest backups of each kind (32 folders + 164 files had piled up).
- Rejected after code review (reasons in the catalogue PDF): merging codes / idempotency / presence, CSAT, audit logs,
  detail tables, link tables, integrations. The plan's lower(legacyRef) index already existed (tickets_legacy_ref_idx).

## 2026-12-08 — mail on: send-only from emamiapps-noreply, test mode for dev (no migration)

User: use `emamiapps-noreply@emamigroup.com` (the hub already sends its notifications from it via Graph, so Mail.Send
exists). Reading a personal or no-reply inbox would turn every mail into a ticket, so mail is split into settings
(`constants.js`, `lib/mail.js`, `lib/mailIngest.js`): `SAMADHAN_MAIL_SENDER` (send-from, default = mailbox),
`SAMADHAN_MAIL_INGEST=false` (send-only: no mailbox read; mails carry a "no-reply, use the link / portal" line),
`SAMADHAN_MAIL_TEST_TO` (dev: every mail only to one tester, `[TEST]` subject, real To/Cc listed, escaped) with
`SAMADHAN_MAIL_TEST_MAX_PER_HOUR` (default 30). If a read mailbox differs from the sender, Reply-To = the mailbox.
Noise filter also treats `*-noreply@` / `noreply.*@` senders as automatic. `/me` adds `mailMode` + `mailTest`; header
badge shows "Mail: test mode" / "Mail: send-only". Unit test `mail modes`. Nothing set = behaviour unchanged.
Dev .env (backed up first): MAIL_ENABLED=true, MAIL_SENDER=emamiapps-noreply, MAIL_INGEST=false, MAIL_TEST_TO=the user.

## 2026-12-08 — go-live cut-over: open tickets from Freshdesk / the ITSM vendor tool (no migration)

User ask: before go-live, upload only the open incidents as at a cut-off, for Secondary Sales (Freshdesk) and IT &
Infra (Allied Digital's tool). Admin > Ticket migration already had both templates, dry run, import, re-import skip,
old-number search and the old -> new mapping. Added (backend `lib/ticketImport.js`, `routes/itsm.js`, frontend
`admin/Migration.tsx`), following help-desk cut-over practice (freeze, final export, rehearsal, reconcile):
- **Cut-off** (go-live date-time, IST): rows logged after it are counted, not moved. **Resolved / closed / cancelled**
  rows are counted, not moved (before: an error each), so the old tool's full export can be uploaded as it is.
- **Old tools' column names** recognised (Ticket ID, Created time, Full name, Group, Agent, Assignment group, ...).
- **Old-number prefix** (FD- / AD- by default): Freshdesk 1045 and the ITSM tool's 1045 never clash; re-import skip
  checks the prefixed and the raw number.
- **Warnings instead of errors** for an old group / agent / type / category / sub-category / source / status with no
  Samadhan match (and an unknown sales app -> SS): the ticket moves, the old value is kept in its history note.
- **Reconciliation**: counts per desk and per status before importing; warnings list + Excel.
- **Batches**: every import has a batch id; Admin sees "Previous imports" (GET /admin/migration/batches, created vs
  still live) and can **Undo** one (POST /admin/migration/batches/:batch/undo -> tickets to the Trash, restorable,
  audited `tickets_migration_undone`) - for the rehearsal. Both routes `admin.migration`.
- Import confirm is now a Modal; a 7-step go-live cut-over plan card on the screen.
Tests: itsm.api.test.js (Freshdesk-style export, cut-off, prefix, warnings, batches, undo, re-import after undo; a
second test Admin because upload checks are limited to 10 / min per person); e2e checks the new fields.

## 2026-12-08 — "Which app or area?" redesign + UI review fixes (frontend only)

User idea: drop-down of desks, then drop-down of apps, then the catalogue. Evaluated against service-portal practice:
kept "area first, then app" (progressive disclosure); replaced drop-downs with visible one-click tiles (5 desks) and
the desk's apps as chips, plus search over all apps, recent apps, and a folded one-line "Area > App · Change" summary.
One shared `DeskAppChooser` (ApplicationPicker.tsx) for New ticket and the public portal. Nothing removed.

Whole-UI review (low-risk items applied): Modal focus in/out + accessible name; no double padding in 7 dialogs; ticket
filters 1 column at 360 px; sticky bulk-action bar; "Clear filters" in the empty list; Save view / Export labels from
sm; self-service: labelled phone menu, 36 px Back targets, sticky submit with the reason it is not ready, "Raise a
request" wording, article "No" -> Raise a request, skeleton loading, "email" spelling; portal: skeleton loading,
full-width submit on phones + reason; New ticket: shorter intro, sticky action column, "Needs ..." hint; ticket view:
private-note warning line + theme colours, subject edit wraps at 360 px, larger edit pencil; agent status error as a
notice instead of alert(). Deferred: mobile ticket search (medium risk), font-size token consolidation, confirm() -> Modal.

## 2026-12-07 — New ticket: catalogue follows "What would you like to log?" (frontend only)

User: after "What would you like to log?" the next step should be "Which app or area?", and "Pick a request" should
open by itself from those two choices. `NewTicket.tsx`: the app card moved up (before Requester and issue); for
"I need something" / "Access" / "A change" the desk's catalogue requests of that kind open automatically on every desk
(Secondary sales included; its "Request something from the catalogue" link stays for the other needs); with no app
chosen yet a one-line hint says to pick it. e2e: order + MSFA requests open after "I need something". Nothing removed.
Also fixed: dev deploy script now always writes the full Samadhan role list (Requester was missing on dev).

## 2026-12-07 — distributor MRs on the public portal (migration 7.19-portal-partners)

User: ~3,000 marketing representatives (MRs) on distributors' payroll, own Gmail / Outlook addresses, need portal
access. They hold no Samadhan role (Agent / Supervisor / Admin are service-desk roles). Two doors, one rule:

- **Bulk (recommended for MRs):** Public portal → Registered partners → Import from Excel (Email, Name, Mobile,
  Distributor code, Type, Company, Valid to, Active; headings matched loosely). Preview first (duplicates, bad
  mobiles, distributor codes missing from the master), then one transaction; re-import updates, blank cells keep the
  stored value, Active = No pauses a leaver. Export (up to 50,000) for the monthly round trip. Server-side search
  (email, name, mobile, DB code, company; LIKE wildcards escaped), type / status filters, 100 per page.
- **One-off:** the hub's existing Request access (login page) → Super Admin approves "Samadhan / Requester". New:
  `portalAccess.hubGranted` - an active hub user with any Samadhan grant also passes the approved-only portal check;
  deactivating them in Manage Access closes the portal too. The "not registered" mail / message points to Request access.
- A registered MR's portal ticket takes the registered distributor code (region / depot / ASM from the master).
- Portal page prefill from a link: `?email=&name=&mobile=&db=` (for the sales-force app).
- Migration 7.19 (additive): portal_access "partnerType", "personName", mobile, "distributorCode", "updatedBy" + 2
  indexes; down drops them (gate runs 7.19 down/up and 7.18 down/up with 7.19 rolled first). Code works without 7.19.
- New route `POST /portal-admin/import` (portal.manage; audited). Tests: ITSM suite (import preview/real, re-import,
  search, % literal, MR ticket distributor, hub Requester accepted / deactivated refused), permissions OLD_MIN.
- Shared files: none.

## 2026-12-06 — AI second opinion, public portal access, access control menu, idempotency, nginx edge (migration 7.18-ai-portal)
User request: Claude as a second opinion on incoming tickets without raising running cost (a user KRA); a visible menu
for the public portal for non-employees, access by authorisation; every menu and feature by authorisation, with a menu
for it. Also asked for: nginx proxy, load balancing and rate limits for about 1,000 users, and a decision on Redis,
idempotency, Kafka and quantum encryption. The user asked for no approval wait; dev deploy only.

**Migration 7.18-ai-portal** (additive; down tested in the gate). It adds four tables and one permission backfill:
- `ai_intake`: suggestion, applied, tokens.
- `portal_access`: approved emails and domains.
- `portal_codes`: shared portal email codes.
- `idempotency_keys`.
- Profile and override backfill for the new per-menu keys.

**AI second opinion** (`lib/aiIntake.js`):
- **When it runs:** only when the free local classifier was unsure, after the ticket is saved.
- **Model and limits:** Claude Haiku 5.5 with thinking off and low effort, 300 output tokens at most.
- **Cost controls:** identical text within 24 h reuses the earlier answer, there is a daily cap (default 200), and it is off without a key.
- **Applying the answer:** it is set automatically only when both opinions agree. Otherwise the ticket shows "AI suggests", which an agent applies with one click.
- **Admin:** Admin > Settings shows this month's calls and cost. `GET /admin/ai-usage` needs `admin.general`.

**Public portal screen** ("Public portal" in Control, `screen.portal`; changes need `portal.manage`; Supervisor and up by default):
- the link to share, open or closed, tickets in the last 30 days;
- access "Anyone with a verified email" or "Registered partners only", with company domains and exact emails that can expire or be paused. Public mail domains and Emami domains are refused.
- Enforced on the server for email-code, new ticket and status. The email-code step does not reveal whether an address is registered: unregistered addresses get an "ask your Emami contact" mail.

**Access control menu** ("Access control" in Govern, `admin.authorization`): People & roles plus the Authorization cockpit, brought to the front.
- Every menu now has its own key: `screen.itsm`, `screen.cmdb`, `screen.programme`, `screen.registers`, `screen.portal`.
- `/itsm/overview`, `/program/overview` and `/registers` use those keys. Nobody gains or loses a menu, which the permissions test proves.

**Idempotency** (`lib/idempotency.js`):
- **Covered:** new ticket, reply, child tickets, self-service ticket and reply, portal ticket, receive stock.
- **How:** the pages send an `Idempotency-Key`. A repeat from the same caller gets the first answer back, and a request still running gets 409, which the page retries once.
- **Scale:** it is shared through Postgres, so it works across backend copies.

**Load-balancer readiness:** portal email codes moved from process memory to Postgres.

**nginx:** `backend/samadhan/deploy/nginx/*` holds the upstream pool, rate-limit zones, gzip, security headers and post-quantum hybrid TLS (OpenSSL 3.5+). Install steps are in `SERVER-HARDENING.md` section 8, for the server admin, since we have no sudo.

**Decisions:**
- Redis and Kafka are not needed at this size; the triggers for adding them are documented.
- Post-quantum protection belongs at the TLS layer.

**Shared files:** none changed.

## 2026-12-06 — IT asset management (migration 7.17-assets; dev migration approved by the user)
- Menu "Configuration (CMDB)" → **Assets & CMDB** (tabs Register / Who has what / Reports); ITSM overview tile renamed.
- Unique asset tags: `<prefix>-<class code>-<00001>` (setting `assets.tagPrefix`, default EML; class codes in
  `lib/cmdbSeed.js` CLASS_CODE). Generated for **Receive stock** (`POST /cmdb/receive`, up to 500 items of one purchase
  with serials, cost, vendor, invoice, PO), for items added without a code and for import rows without a code. Advisory
  lock + retry on a clash. Labels with a Code 39 barcode (printed from a sandboxed srcdoc frame, every value escaped).
- Custody: table `asset_assignments` (one open handover per asset, unique partial index). `POST /cmdb/:cid/assign`
  (handover / transfer), `POST /cmdb/:cid/return` (condition, goes to stock / repair / retired / disposed). Changing the
  user on the CMDB form or import keeps the history in step (`assets.syncUser`). Existing users backfilled at migration.
- Visibility: `GET /assets/people` (who has what), `/assets/person` (one employee + leaver clearance), `/assets/summary`
  (by class / department / company / site / age, value, data-quality checks), `/assets/handovers` (register, ≤ 400 days).
  Register filters (assigned, department, company, quality flags), Excel export of everything (safeCell), list cap 5,000.
- Self-service: **My assets** (`GET /self/assets`), "I received it" (`POST /self/assets/:id/acknowledge`), "Report a
  problem" raises a ticket with `assetId` (own open handover only) and links the asset.
- New CMDB columns: employeeCode, company, assignedAt, costAmount, vendorName, invoiceNo, poNumber, condition,
  accessories, costCentre. Classes added: Accessory, Projector / Display, UPS / Power, Biometric / CCTV.
- Permissions: reads `ticket.view`, writes and tag prefix `cmdb.manage` (Supervisor and up); OLD_MIN updated.
- Also: visible **Add child** button on the ticket toolbar (still under More); catalogue cards smaller (2:1, up to 4 per
  row), SVGs minified + `accessory.svg`; uploaded catalogue pictures capped at 500 KB (was 1 MB), image cache ≤ 8 MB.
- Main menu: every screen is a button in the section row (Control / Govern are small group labels, no drop-downs);
  badges on Tickets (my open tickets) and My approvals (waiting for me), refreshed every 2 min / on navigation.
- Parent / child (mass outage, the common ITSM pattern): resolving a parent resolves its open children with the
  parent's root cause / resolution code / RCA (`lib/family.js`, called from updateTicket); one reply on the parent can
  go to every child's requester (`toChildren` on POST /tickets/:id/messages); existing tickets can be made children
  (`POST /tickets/:id/children`, permission ticket.child); "This affects me too" in self-service makes the requester's
  ticket a child of the known issue. Change requests keep "children first" (tasks); setting
  `tickets.parentResolvesChildren` = false restores the old rule everywhere. No migration.
- Gate: down / up of 7.17 added (gate.js). Tests: `itsm.api.test.js` asset section, e2e tabs + custody panel.
- Shared files: none changed (Samadhan-owned paths only).

## 2026-12-01 — centralised service desk (migrations 7.15-open-set, 7.16-intake)
- Scale: open working set (isOpen / isActive by triggers, covering partial indexes, REINDEX CONCURRENTLY after commit
  via the new `afterCommit` hook in db/migrate.js), history counter `tickets_hist_gen`, capped list totals, one-pass
  Breakdown, leaderboard from small aggregates, SLA check only for tickets with something to do, escalation only for
  tickets that can climb. Benchmark on 3 lakh tickets (local, scratchpad bench/): see the session summary.
- Intake: `lib/classifier.js` (TF-IDF k-NN on confirmed tickets), `lib/intake.js` (applied in createTicket before
  severity / routing / SLA / acknowledgement), `GET /tickets/suggest`, Item level, categorySource / categoryConfidence.
- UI: top navigation (`components/AppShell.tsx`), "+ New" by record type, simplified New ticket, Item in TicketFields.
- Self-service: `routes/self.js` (mounted before requireAccess), `components/SelfService.tsx`, role Requester.
- Training data: `deploy/demo/extract-infra-training.js` + `load-infra-training.js` (run.sh load-/remove-infra-training).
- **Shared files** (Samadhan lines only): `backend/server.js` VALID_ROLES_BY_APP.samadhan + 'Requester';
  `hub-next/src/components/admin/adminShared.tsx` samadhan roles + 'Requester'.

## 2026-11-30 — database load for 1000+ users (migration 7.14-perf)
- Measured on dev: Samadhan did ~9x the buffer traffic of every other Devhubfactory schema combined (correlated
  sub-queries, per-request writes, per-ticket lookups). Fixed in two commits: Overview backlog in one pass, watching /
  own scope via IN, last-seen write every 2 min, escalation contacts once per run; then a shared read cache per data
  scope (`lib/sharedCache.js`, change counter `tickets_gen` from 7.14-perf) for dashboard, overview, breakdown and view
  counts, a one-pass dashboard, 5 time-window indexes and earlier autovacuum on busy tables. Dashboard polls `?poll=1`.
- Shared files: none changed (Samadhan-owned paths only).

## 2026-11-26 — ITSM support model (migration 7.11-itsm)
- Branch `feature/samadhan-itsm`. Support model, escalation matrix, vendor scorecard, ticket migration templates, asset master. Details: `ITSM-NOTES.md`.
- Shared files: none changed (Samadhan-owned paths only).

Resume here in a new session: read this file and `docs/SAMADHAN_MASTER_PROMPT_FINAL.md`, then continue at **Next**.

## Status

| Phase | State |
|---|---|
| C (working agreement) | done |
| 0 (discovery, baseline, plan) | done — **approved 2026-11-05** ("approved", no individual answers) |
| 1 (rename + harness) | done, pushed to main, deployed to dev |
| 2 (permissions, cockpit, data scope, attachments) | done, pushed to main, deployed to dev |
| 3 (service desks, applications, references, mail classification) | done, pushed to main, deployed to dev |
| 4 (SAP & Primary Sales desk) | **done 2026-11-07**, gate green in parts, pushed to main (0a577a7); deployed to dev; see PHASE-4-NOTES.md |
| 5 (Digital Apps, Infra & IT, IT details, portal application picker) | **done 2026-11-07**, gate green in parts, pushed to main; see PHASE-5-NOTES.md |
| 6 (change & access: catalogue, approvals, SoD, transports, change calendar, registers) | **done 2026-11-07**, gate green in parts, pushed to main; see PHASE-6-NOTES.md |
| 7 (major incident, PIR, problem / KEDB, detection, service health) | **done 2026-11-07**, gate green in parts, pushed to main, deployed to dev; see PHASE-7-NOTES.md |
| 8 (S/4HANA Programme: details, defect tracker, burn-down, hypercare) | **done 2026-11-08**, gate green in parts, pushed to main, deployed to dev; see PHASE-8-NOTES.md |
| 9 (integrations: Cloud ALM, monitoring, Teams, SolMan import; Assist upgrade; analytics extras) | **done 2026-11-08**, gate green in parts, pushed to main; see PHASE-9-NOTES.md (includes the final report) |

### Decisions taken at the Phase-0 STOP (approval without individual answers → recommended options)
- Q-R1 **Option A** (app id `samadhan`, `setu` kept as alias; one line in access-tracker). Q-R2 redirect stub
  `embedded-apps/setu/` (Amplify rule optional, follow-up). Q-R3 alias «6 months».
- Q-G1 `main` only (no `dev`). Q-G2 direct `--no-ff` merge (no `gh`). Q-G4 quoted camelCase columns.
- Q-B1 remaining baseline builds re-run one at a time, without `CI=true` (Amplify-like plain env), for before/after comparison.
- Q-E1 solved without your password: a separate throwaway Postgres cluster (`initdb`, trust auth, localhost only,
  port 55432) in `%LOCALAPPDATA%\samadhan-test-pg`, using the installed PostgreSQL 18 binaries. The existing service on 5432 is not touched.
- **Q-D1 answered 2026-11-05:** the user confirmed `Devhubfactory` @ `10.17.12.4` is the *Development Environment* DB.
  The read-only APP-MAPPING SELECTs ran from the dev server (this machine is not in `pg_hba.conf`); the counts are in
  APP-MAPPING §2. No credentials were stored anywhere new (they are already in `backend/.env` and the SSH helpers). The
  first **migration** on dev still needs its own "approved" (§C.5).
- **Still open** (needed later, not for Phase 1): Q-S1 storage (Phase 2),
  Q-G3 (does Amplify publish prod from `main`? asked again before the first merge), Q-M1–M6 (Phase 3), Q-P1 (Phase 2).
- Pushes: still asked for every time (standing rule).

Branch: `feature/samadhan-v7` (local only, not pushed; created from `origin/main` @ `4e8a551`; upstream unset on purpose).
Commits (local only, nothing pushed): `43f8640` Phase 0 docs · `9090e09` golden files from v6 code · `3075d8a` pure `git mv` of both folders · next commit = Phase 1 wiring (see `git log`).

## Phase 1 status (2026-11-05)

Done (details: `PHASE-1-NOTES.md`, follow-ups for you: `RENAME-FOLLOWUPS.md`):
- Rename with compatibility layer: `/api/samadhan` + `/api/setu` alias (Deprecation/Sunset/Link headers), schema name in
  `db/pool.js` with legacy `setu` fallback, explicit `db/migrate.js` step `7.0-rename` (up/down, transactional), grants on
  `samadhan` or `setu` (`lib/access.js`), `SAMADHAN_*` → `SETU_*` fallback, frontend `/apps/samadhan` + API-prefix
  fallback, `/apps/setu` redirect stub, deploy/demo/mock scripts, READMEs, `.env.example` names.
- Test harness: throwaway Postgres on localhost:55432 (`%LOCALAPPDATA%\samadhan-test-pg`), golden files, `rename.test.js`,
  parametrised API suite, Playwright E2E (Edge, desktop + 360 px), ESLint, gate runner `backend/samadhan/tests/gate.js`.

Verified by hand during the work (not yet as one gate run):
- API suite **130/130** on `/api/samadhan` (samadhan grants) and **130/130** on `/api/setu` (setu grants).
- Golden daily report (2222 bytes) and export **byte-identical** on: a real v6 DB in fallback mode, after `migrate up`,
  after `migrate down`, and on a fresh DB. Golden files re-captured from the v6 code (worktree of `9090e09`) after a
  fixture fix (rows made by the app always have `lastActivityAt`).
- Unit 9/9, rename tests 6/6, frontend typecheck 0 errors, lint 0 errors (2 pre-existing warnings = baseline budget),
  deploy-script `server.js` patch tested on the v6 server.js, today's server.js (no-op) and one without a Setu block.
- Lockfile: only additions (308 packages: eslint 8.57.1, eslint-config-next 14.2.35, @playwright/test 1.49.1).

**Gate run 2 (2026-11-05 ~20:30, stopped by Claude Code for low memory during E2E, 2.5 of 15.7 GB free):**
- PASS: typecheck, lint, production build, backend syntax (53 files), unit 15/15, shared backend 40/40, golden
  byte-identical ×5 (new DB; v6 DB before rename; after up; after down; after up again), migrate up/down ×4, zero-impact
  no-DB smoke (all routes = baseline, `/api/samadhan` = `/api/setu`), E2E build, stub build.
- FAIL (fixed): API suites 129/130 ×3 — the only failure was `jobs/run via internal secret`: the gate started the backend
  with a different scheduler secret than the documented `localtest` the suite sends. Gate config bug, not a Samadhan
  bug; fixed in `gate.js`, the test itself unchanged (verified 130/130 by hand earlier with `localtest`).
- E2E: the first test stopped on the loading spinner while the test Postgres was being killed (backend log: DB
  connection timeouts; Postgres: shared memory segment gone; trace truncated). Environmental — E2E still unproven.

**Gate run 3 (2026-11-05 ~20:45):** interrupted by a network drop of the Claude session after the first API suite
(green). The test Postgres was stopped uncleanly, so `gate.js` now waits up to 5 min for crash recovery (uncommitted
until run 4; in the next commit).

**Gate run 4 (2026-11-05, after resume): every step before E2E PASSED, then Claude Code stopped the gate and the test
Postgres for low memory during the Playwright run (the session was idle at the time).**
- PASS (21): typecheck, lint, production build (94 s), backend syntax 53 files, unit 15/15, shared backend 40/40,
  API suite **130/130 ×3** (new path + samadhan grants; old `/api/setu` path + setu grants; legacy schema `setu` + old
  grants). The run-2 scheduler-secret fix is confirmed. Golden byte-identical ×5, migrate up/down ×4, zero-impact smoke,
  E2E build (284 s), stub build.
- E2E: no result. The run was stopped while Playwright was running. It left 3 headless Edge processes (≈1.1 GB) behind.
  Stopping them was refused to Claude by the permission classifier, so the user stops them, or a reboot clears them.
- Cause in both runs: the machine has 15.7 GB and only ≈3.5–4.5 GB free with the user's normal apps open. The E2E step
  (Next build + backend + Postgres + Edge) does not fit alongside them.

**Gate run 5 (2026-11-06): GREEN, 23 of 23 in 14 min** — E2E 19 passed, 1 skipped by design (keyboard test on the
360 px layout). Gate changes (hung-Postgres restart, backend warm-up before E2E, every result printed) committed in
`a864fc7`. Details: `TEST-REPORT.md`.

**Zero-impact rebuild (2026-11-06):** one app at a time, no `CI=true`. 14 of 26 done, all match the baseline or build
cleanly (hub-next +2 files, expected: `apps/samadhan/` page). `expense` fails to install with the same remote-`xlsx`
EALLOWREMOTE as `cascade-pricing` (environment). Stopped by Claude Code for low memory during `market-rate` (Expo).

**Decision (user, 2026-11-06): do not install, build or otherwise touch other apps — not even git-ignored folders.**
Only Samadhan is tested. Other-app safety = path guard + no-DB route smoke (both in the gate). The partial rebuild was
stopped and every generated folder it left in other apps / hub-next was deleted (TEST-REPORT §2). Never run
`baseline-builds.js` / `zero-impact-builds.js` again.

## Done (Phase 0)

- §C.1 Located code (DISCOVERY §1). No `backend/setu.js`; mount is inline in `backend/server.js`.
- §C.2 Git: clean tree; no `dev` branch; `feature/samadhan-v7` created.
- §C.3 `docs/v7/PROGRESS.md` (this file) and `embedded-apps/setu/CLAUDE.md` (app-local conventions; moves with the folder in Phase 1).
- §G.1 Read the backend (`backend/setu/**`) and the frontend structure, mail ingest/threading, jobs, SLA, severity,
  automations, export, daily report, insights, portal, WhatsApp, guards, storage.
- §G.2 Baseline: `docs/v7/BASELINE.md`.
- §G.3 `docs/v7/DISCOVERY.md`. §G.4 `docs/v7/RENAME-INVENTORY.md`. §G.5 `docs/v7/APP-MAPPING.md` (counts pending Q-D1).
  §G.6 `docs/v7/TEST-PLAN.md`, `docs/v7/PLAN.md`.

## Deviations from the prompt (and why)

- Prompt file is at `docs/SAMADHAN_MASTER_PROMPT_FINAL.md` (not `docs/SAMADHAN_V7_PROMPT.md`); used as is.
- `CLAUDE.md` is app-local (`embedded-apps/setu/CLAUDE.md`), following `embedded-apps/bom-cost-explorer/CLAUDE.md`,
  so other apps' sessions are not affected. No root `CLAUDE.md` exists.
- Baseline installs use `npm ci` (never rewrites lockfiles) instead of the build script's `npm install`, so the working tree stays clean.
- Backend start-up smoke runs with the DB pointed at a closed local port, so no database was touched in Phase 0.
- New v7 columns will use the existing quoted camelCase convention, not §I's snake_case (PLAN §4, Q-G4).
- App-mapping counts not yet computed: needs a read-only query on the dev DB (Q-D1).

## Open questions (answer at this STOP)

**Environment**
- **Q-D1** May I run **read-only SELECTs** on the dev DB `10.17.12.4` / `Devhubfactory` (from `backend/.env`;
  `backend/db.js` calls it the "Development Environment DB") to get the live category tree and the APP-MAPPING counts?
  Please confirm it is not production. (No migration — that needs its own approval later.)
- **Q-E1** Local test DB: PostgreSQL 18 runs on `localhost:5432` but needs a password. Please add one for a local
  superuser in `%APPDATA%\postgresql\pgpass.conf` (format `localhost:5432:*:postgres:<password>`) — or tell me another
  local role/DB to use. I will only create/drop `samadhan_test` there.
- **Q-E2** Hosting: is the backend server 172.17.2.21 (`emdcindpawebser`) in the Emami data centre, AWS or Azure? (Affects the storage choice.)

**Git / CI**
- **Q-G1** No `dev` branch exists — merge to `main` only? (Recommended: yes.)
- **Q-G2** `gh` is not installed. Direct `--no-ff` merge to `main` (§T3.4 "otherwise"), or will you install `gh` for PRs?
- **Q-G3** Does the Amplify app build **production** (not just dev.emamiapps.in) from `main`? If yes, I push the feature
  branch only and stop before `main` (§T3.2).
- **Q-G4** OK to use quoted camelCase for new columns (matches the existing schema) instead of §I snake_case?

**Rename**
- **Q-R1** App id: **Option A** (rename to `samadhan`, copy grants, keep `setu` alias; touches one line in
  `embedded-apps/access-tracker/src/lib/apps.ts`) or **Option B** (keep app id `setu`)? See RENAME-INVENTORY §9. Recommended: A.
- **Q-R2** Old `/apps/setu/…` links: static redirect stub `embedded-apps/setu/` (in repo, recommended) — and do you also
  want an Amplify Console 301 rule (manual follow-up)?
- **Q-R3** `/api/setu` alias period: «6 months» from the Phase-1 release?

**Storage (blocks Phase 2 attachments — §L STOP item)**
- **Q-S1** No object storage exists. Choose: **A** AWS S3 (recommended), **B** Azure Blob, **C** server filesystem.
  A/B need a private bucket/container and credentials set on the server by your team (PLAN §6).

**Application mapping** — Q-M1 … Q-M6 in APP-MAPPING.md §3 (mSecSales = MSFA? Rural mSFA, CDMS, SalesCode SFA /
Manager / Portal / B2B, backfill classification source).

**Permissions**
- **Q-P1** Defaults for the *new* permission keys (PLAN §7, rows marked *new*), and the two added keys `company.create`, `insights.refresh`.

**Baseline**
- **Q-B1** The baseline build run was stopped by Claude Code (machine low on memory) after 7 of 28 projects. May I re-run
  the remaining 21 one at a time? Should the comparison run without `CI=true` (audit-capa fails only with it)? And
  cascade-pricing needs npm to allow its remote `xlsx` tarball. Should I leave it as a known baseline failure?

**Defaults («»)** — confirm or change: S/4 Programme on from «Jan 2027»; AI confidence threshold «0.8»; major-incident
update reminder «30» min; problem detection «3» incidents / 7 days; external-ref nudge «2» business days; `/api/setu` alias «6 months».

## Next

**2026-12-06: service catalogue with pictures (user request after the dev check).**
- Admin > Service catalogue: a picture per item (PNG / JPG / WebP, max 1 MB, checked by content on the server; SVG / GIF refused),
  thumbnails in the list. Picture cards (category chips, search, icon on a gradient when there is no picture) in New ticket,
  the portal and self-service. Self-service: "Popular requests" on the help home, "See all", and "Is it one of these?" in the
  raise form; a picked item asks its questions (and the manager's email when its approval needs one), like the portal.
- New routes: `GET /catalog/image/:id` (no sign-in, the portal shows pictures; active items only; stored type, nosniff,
  `default-src 'none'; sandbox`, cacheable by `?v=`), `POST|DELETE /admin/catalog/:iid/image` (admin.catalog, audited),
  `GET /self/catalog`; `POST /self/tickets` takes `catalogItemId` / `catalogAnswers` / `managerEmail`.
  No migration, no new table: picture references in `settings` `catalog.images`, bytes in the attachment storage (SFTP). No shared-file change.

**2026-12-05: ease of use (video study of the common ITSM tool + Jira / Freshservice / Zendesk patterns, `SERVICENOW-UX-STUDY.md` §5).**
- Self-service redesign (search for answers, known issues with "This affects me too", files, labelled tracker, waiting for you / "Yes, it works");
  agent: Assign to me, SLA bars, filter chips, Go to menu, activity filter. Problem-candidate job: no rewrite of unchanged rows.
- New routes: `/self/tickets/:id/attachments|confirm`, `/self/notices[/:id/affected]`, `/self/articles/:id[/feedback]`, `GET|PUT /tickets/:id/major/notice`.
  No migration, no new table (notices in `settings`), no shared-file change.
- Gate on the merge with main f740a082: all Samadhan stages green (55 E2E, VAPT 44/44, repo `vapt-gate` passed). Shared backend
  tests 197/200: the 3 failures are MM-MDM tests in `backend/test/mmMdmPhCrs.test.js` (expect `CrsValidate?Mode=...`, the code sends
  it %-encoded since 6cbe4152). They fail on main as it is, independent of Samadhan; pushed with the user's OK (2026-12-05) - for the MM-MDM owner.

**2026-11-06:** merged latest `origin/main` twice (7 commits, no conflicts), gate GREEN 23/23 on the merged code (shared
backend tests 51/51), pushed `Feature/Animesh` (fast-forward `d3d2d72..9cda884`) and `main` (`--no-ff`, `4b5a1f3..51e246e`).
Dev backend deployed (RENAME-FOLLOWUPS §1, first box): `/api/samadhan` and `/api/setu` both live on port 4001, legacy
schema `setu` in use, only `emami-hub-backend-dev` restarted. Production untouched (user: "do not push production").

Dev DB schema rename `7.0-rename` applied 2026-11-06 (approved): schema `samadhan`, 1333 tickets intact.
nginx route: not done — `emamiadmin` has no sudo rights; the server admin runs `sudo bash /home/emamiadmin/add-samadhan-nginx-route.sh`
(public `/dev-api/api/samadhan/` is 404 until then; the app falls back to `/api/setu`).
Master prompt `docs/SAMADHAN_MASTER_PROMPT_FINAL.md` added to git (user).

**Phase 2 (2026-11-06 → 07; Q-P1 = PLAN §7 defaults; Q-S1 = SFTP server, host-to-host): code done, gate GREEN.**
- Commits (local): `8675596` permissions + cockpit + scope, `926637d` attachments WIP, `9d23b4e` SFTP adapter +
  Samadhan-only `package.json` (user chose option 1), `3957f01` attachments UI, `3d70706` gate `--stages`, then docs.
- Notes: `PHASE-2-NOTES.md`. Test report: `TEST-REPORT.md` (Phase 2, 31/31).
- Next: merge the latest `origin/main`, re-run the gate parts touched by the merge, **ask** before pushing
  `Feature/Animesh` then `main` (never production); then the dev backend deploy (ask). Attachments stay off on dev until
  the admin team sets `SAMADHAN_STORAGE=sftp` and the `SAMADHAN_SFTP_*` values on the server.
- Still with the server admin: nginx route (Phase 1). User: rotate the `emamiadmin` password.
- After Phase 2: STOP for review.

**Phase 3 (started 2026-11-07, user: "start phase 3"): code done, gate GREEN.**
- Mapping answers (user, 2026-11-07): Q-M1 mSecSales → MSFA; Q-M2 Rural mSFA → own RMSFA; Q-M3 CDMS → own CDMS;
  Q-M4 SFA → MR, Manager → SUP, Portal → DMS; Q-M5 B2B stays in Secondary Sales as SCB2B; Q-M6 recommendation
  ('backfill', not in Needs classification). Recorded in `APP-MAPPING.md` §0.
- Notes: `PHASE-3-NOTES.md`. Test report: `TEST-REPORT.md` (Phase 3). Demo: `run.sh load-v7-apps`.
- Next: merge the latest `origin/main`, **ask** before pushing `Feature/Animesh` then `main`; then ask before the dev
  deploy (migration 7.2 runs at start-up: backfill of every dev ticket) and the demo load. Desks stay OFF on dev until
  the user decides to switch them on for UAT. Then STOP for review (Phase 4 = SAP workspace).

Earlier plan (kept for reference):

1. On "approved" (with answers): commit Phase 0 docs (`samadhan(v7-phase0): discovery, baseline, rename inventory, plan`),
   run Q-D1 queries if allowed and fill APP-MAPPING counts.
2. Phase 1: golden daily-report file from the unchanged v6 code on `samadhan_test`; test harness; then the rename.

## How to verify Phase 0
- Read the docs in `docs/v7/`. `git status` shows only new docs + `embedded-apps/setu/CLAUDE.md`; no code changed.

## Test status
Phase 1: full gate green (run 5, 2026-11-06) — `TEST-REPORT.md`.

## Shared-file changes (Phase 1, Samadhan lines only)
- `backend/server.js`: the Setu mount block → Samadhan mount at `/samadhan` + `/setu` alias (12 lines); `VALID_ROLES_BY_APP` gains `'samadhan'` (keeps `'setu'`).
- `backend/notifications.js`: `APP_NAMES` gains `samadhan: 'Samadhan'`.
- `backend/.env.example`: 13 new lines, `SAMADHAN_*` names with empty values.
- `hub-next/src/data/mockData.ts`: `setu: '/apps/setu'` → `setu: '/apps/samadhan'` (tile id unchanged).
- `hub-next/src/components/admin/adminShared.tsx`: role list also for app id `samadhan`.
- `backend/server.js` (2026-12-02, VAPT): 4 lines inside the Samadhan mount block - `app.use('/api/samadhan', samadhan.errorHandler)` and the same for the transport path, so a malformed / oversized JSON body on a Samadhan path gets a short JSON error instead of the Express stack page. Other apps' paths are not touched.
- Not changed (needs your OK at the app-id switch): `embedded-apps/access-tracker/src/lib/apps.ts`.
