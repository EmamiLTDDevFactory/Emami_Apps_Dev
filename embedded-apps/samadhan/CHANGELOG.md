# Samadhan changelog

## v7.14 — database load for 1000+ users (2026-11-30)

- Dashboard, Overview, Breakdown and the ticket view counters are made once per data scope and shared between everyone
  with that scope until a ticket changes (`lib/sharedCache.js`; change counter `tickets_gen` kept by a statement
  trigger). Normal loads are always exact; the dashboard's automatic 1-minute refresh may reuse a copy up to 20 s old.
- Dashboard: one pass over the open tickets instead of seven; index reads for today's arrivals / responses /
  resolutions; "Recent activity" now respects the person's data scope.
- Overview backlog trend in one pass (was 3 sub-queries per day); the automatic refresh reloads the Overview every 5 minutes.
- "Watching" view and the "own" data scope read the watch list once per query, not once per ticket.
- Sign-in writes "last seen" at most every 2 minutes (was on every request); escalation check reads contacts once per run.
- Migration `7.14-perf` (with down): change counter, 5 time-window indexes, earlier autovacuum on tickets,
  notifications, agents and ticket presence. No data changes.

## v7.13 — Emami One (2026-11-30)

- The Salescode.AI apps are now Emami One (same codes and references): Emami One - DMS, Emami One Market - B2B, Emami One - Supervisor, Emami One - SFA, Emami One - B2C; vendor "Emami One"; Emami One search keywords added (old ones kept).
- New Secondary Sales apps in the New ticket / portal search: Emami One - Merchandising (EOMER), Emami One - Rural (EORUR), Emami One - D2R (EOD2R).
- The SalesCode Type / Category / L2 agent values are renamed too (e.g. SalesCode DMS → Emami One DMS, Salescode B2B App → Emami One Market B2B App) on the dropdowns, existing tickets, severity rules and saved views / report variants.
- Desk description, the external-system value and two interface masters say Emami One. Migration `7.13-emami-one` with down.

## v7.12.1 — menu grouped, ITSM labels removed (2026-11-30)

- Menu headings Operate / Control / Govern; "ITSM overview" renamed "Service overview"; the "ITSM · …" tags removed everywhere.

## v7.12 — CMDB / IT asset register, ITSM overview, ITSM practice tags (2026-11-27)

- Configuration (CMDB): configuration items with identity, class, lifecycle (stock → in use → repair → retired → disposed),
  user, site, vendor, hosting, warranty; relationships; history (status accounting); "Verified" audit; Excel import;
  CIs linked to tickets with suggestions; repeat incidents per item flagged.
- ITSM overview screen: every ITIL practice in plain words with live numbers and workflows.
- "ITSM · <practice>" tags on the menu, screen headings, ticket cards and Admin sections.
- Migration `7.12-cmdb` with down. Details: `docs/v7/ITSM-NOTES.md`.

## v7.11 — ITSM support model, escalation matrix, vendor scorecard, ticket migration (2026-11-26)

- Admin > Support model: client (Emami), ITSM support vendor (Allied Digital) and hyperscaler (Azure) picked from lists
  of likely candidates; desks the vendor supports; contract and SLA target per vendor; vendor change can move open tickets.
- Escalation matrix (hierarchical escalation): levels emailed when a ticket is overdue by their hours, or by hand with a
  reason; ladder and history on the ticket's new "Support & escalation" card (with the support vendor).
- Analytics > Support vendors: SLA, contract target met / missed, first contact resolution, MTTR, escalations, CSAT;
  Excel report card. Ticket lifecycle strip. Save a resolved ticket's fix as a knowledge article.
- Admin > Ticket migration: Excel templates for the ITSM vendor's open tickets and for Secondary Sales open tickets
  (download, check, import, old number kept and searchable). IT asset master, more hyperscalers / cloud categories.
- Migration `7.11-itsm` with down. Details: `docs/v7/ITSM-NOTES.md`.

## v7.2 — service desks, applications, references, mail classification (Phase 3, schema v10)

- Every ticket has an application (29 seeded, incl. RMSFA, CDMS and SCB2B per the approved mapping) and a readable
  reference such as MSFA-100123, shown wherever a ticket number appears and accepted by every search and the portal.
- Five service desks (Secondary Sales, SAP, S/4HANA Programme, Digital Apps, Infra & IT); only Secondary Sales is on until
  an Admin switches the desks on. Desk switcher, desk-aware fields / statuses / groups / severity / SLA, Impact × Urgency.
- New ticket starts with "Which app or area?"; properties gain Application, Record class, Impact, Urgency; moving a ticket
  to another desk needs the new permission and is audited; bulk "Set application".
- One mailbox: subject tag → sender rule → keywords → AI (optional) → default; "Auto-classified" hint with Confirm /
  Change, "Needs classification" view, keyword suggestions for Admins.
- Data scope by desk / application in the Authorization cockpit. Analytics "By application", Helpdesk "Application wise",
  optional report / export columns (defaults unchanged). Admin: Service desks, Applications, Mail classification.
- Migration `7.2-workspaces` with down; existing tickets backfilled. Details: `docs/v7/PHASE-3-NOTES.md`.

## v7.1 — permissions, Authorization cockpit, data scope, attachments (Phase 2, schema v9)

- Every API route has a permission key (a route without one is refused). Agent / Supervisor / Admin keep exactly
  their old rights through three system profiles; custom role profiles (8 seeded, "Adds" or "Restricts"), per-person
  grant / deny overrides with an end date, and segregation-of-duties warnings.
- Data scope per person: all tickets, my groups' + mine, or only mine - applied to lists, counts, dashboards,
  reports, export, search and the bell; a ticket outside the scope answers 404.
- Admin > Authorization cockpit: overview, role profiles, permission matrix, user access, access review, change log.
  Temporary access ends by itself; reminders go to the hub inbox.
- Attachments stored on an SFTP server (host key pinned): ticket card with upload, preview and download, paperclips
  on messages, files on replies / notes / forwards and new tickets, Ctrl+V paste and drag-and-drop, large screenshots
  compressed in the browser, email attachments saved automatically, portal uploads, list icon + "Has attachments"
  filter, limits in Admin > General. Downloads only through 5-minute signed links. Off until the server settings exist.
- Migrations `7.1-auth` and `7.1-attachments` (both with down). Details: `docs/v7/PHASE-2-NOTES.md`.

## v7.0 — Samadhan (Phase 1, schema v7)

- The app is Samadhan everywhere (folders, `/apps/samadhan`, `/api/samadhan`, schema `samadhan`, `SAMADHAN_*` settings).
- v7 migrations with up / down (`backend/samadhan/db/migrate.js`).
- Test gate: golden daily report and export (byte-identical), API suites, Playwright end-to-end (desktop + 360 px),
  path guard.
- No feature change.

## v6 and earlier

See the README sections "Freshdesk-style features" (v3–v5) and "Configuration, roles and personal settings (schema v6)".
