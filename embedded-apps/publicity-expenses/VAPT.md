# Marketing Spend Analysis (Publicity Expenses) – VAPT readiness (2026-12-02, NSV and brand access 2026-12-12)

This covers the web app `/apps/publicity-expenses/` and its API `/api/me/publicity-expenses/*`, the router in `backend/publicityExpenses/` on the shared Emami Apps backend.

**Standard:**
- OWASP Top 10 (2021)
- OWASP ASVS 4.0 Level 2, where it applies to a read-mostly reporting app
- The usual CERT-In empanelled-auditor checklist: headers, error handling, session, dependency scan

**Automated proof:** the VAPT cases in `backend/publicityExpenses/tests/guard.test.js` and the e2e test "VAPT: …" in `e2e/app.spec.ts`. The production-build run sets `E2E_PROD=1`.

## 1. Fixed in this round

| # | Severity | OWASP | Finding | Fix |
|---|---|---|---|---|
| P1 | Medium | A05 / A08 | Inter was loaded from Google Fonts at run time, with no integrity check, and every visit went to a third party. | Inter is bundled with the app (`@fontsource/inter` 5.3.0, pinned). The pages make no third-party requests (e2e checks this). |
| P2 | Medium | A05 | The web pages had no Content-Security-Policy. | A production-build `<meta>` CSP (in `src/app/layout.tsx`):<ul><li>Scripts, styles, fonts and images only from the site.</li><li>`connect-src` limited to the Emami Apps API.</li><li>`frame-src 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.</li></ul>The whole e2e suite runs on the production build with no CSP violation. |
| P3 | Low | A05 | TRACE and other unused methods were answered like normal requests (404 after the session check). | Only GET, HEAD, POST, PUT, DELETE and OPTIONS are allowed. Every other method gets 405 JSON with an `Allow` header, before any other work, signed in or not. |
| P4 | Low | A05 | An error that no route caught would reach Express's default HTML page, which shows a stack trace and server paths while `NODE_ENV` is unset. | The router has an error handler that returns short JSON (`Bad request.` / `Request too large.` / `Internal server error.`) and keeps the status. The detail goes only to the server log. |
| P5 | Low | A05 | API answers lacked `Pragma: no-cache` and a resource policy. | Added `Pragma: no-cache` and `Cross-Origin-Resource-Policy: same-site`. These join the existing nosniff, `X-Frame-Options: DENY`, `CSP default-src 'none'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer` and `Cache-Control: no-store`. `X-Powered-By` is removed. |
| P6 | Low | A03 / A04 | A rule or budget-version id above the Postgres integer range reached the database (logged 500), and a budget fiscal year like `99999` started a SAP read. | Ids must be 1 to 2,147,483,647. Fiscal years must be 2000 to 2099. Anything else gets 400 before the database or SAP. |
| P7 | Low | A01 / A05 | `/health` showed SAP read counters and the internal switches to every user. | These are now shown to Publicity Expenses admins only. Users see only status, source and system. |
| P8 | Low (dev tool) | A06 | `cross-spawn` 7.0.x in the build tool chain (critical advisory). | Pinned to 7.1.2 through `overrides`. **`npm audit`: 0 vulnerabilities**, dev tools included. |

## 2. Already in place (earlier rounds, `guard.js` and the router)

| OWASP 2021 | Control |
|---|---|
| A01 Broken access control | <ul><li>Every route checks the Manage Access grant for `publicity-expenses` on each request, and an inactive user gets 403.</li><li>Settings, exclusions, budget, mapping and the audit log are Admin-only (`requireAdmin`).</li><li>The tests cover 401, 403 and the admin routes.</li></ul> |
| A02 Cryptographic failures | <ul><li>The hub JWT is checked with HS256 only; purpose-bound tokens (reset links) are refused.</li><li>SAP is reached through the gateway; no SAP credentials are in the app.</li><li>TLS is handled by nginx / Amplify.</li></ul> |
| A03 Injection | <ul><li>Every input is checked:<ul><li>fiscal year: `20xx`</li><li>periods: 1–12</li><li>company codes: 4 letters or digits, at most 50</li><li>reporting keys: a fixed pattern, at most 5,000</li><li>G/L accounts: digits</li></ul></li><li>SAP `$filter` fields are allow-listed and their values quoted.</li><li>SQL is parameterised.</li><li>Excel is written as typed cells (strings stay text, never formulas).</li><li>React escapes all output. There is no `dangerouslySetInnerHTML`.</li></ul> |
| A04 Insecure design / DoS | <ul><li>Rate limits per IP and per user: all requests, Refresh, drill-downs and changes. Over the limit, 429 with `Retry-After`.</li><li>At most 8 requests in flight per user.</li><li>At most 6 SAP reads at once for the whole app; when the queue is full, 503.</li><li>A drill-down is capped at 25,000 lines.</li><li>Uploads are capped: budget 20,000 lines, rules 500 rows, patterns 1,000 characters.</li><li>The wildcard matcher runs in linear time (no regex, so no ReDoS).</li></ul> |
| A05 Security misconfiguration | <ul><li>Security headers on every answer, including 401, 403, 404, 405 and 429.</li><li>JSON-only errors.</li><li>SAP's own error text stays in the server log.</li><li>No source maps in the build.</li><li>Methods are allow-listed (P3).</li></ul> |
| A06 Vulnerable components | <ul><li>Next.js 15.5.29 and React 19 (main's de405f18).</li><li>`xlsx` 0.20.3 vendored.</li><li>`npm audit` reports 0 vulnerabilities.</li></ul> |
| A07 Identification / authentication | Microsoft sign-in through the hub. The grant is checked on each request. |
| A08 Software / data integrity | <ul><li>Lock file committed.</li><li>No third-party scripts or fonts at run time.</li><li>Budget versions are kept, and can be activated or rolled back.</li></ul> |
| A09 Logging / monitoring | <ul><li>An audit log (Settings → Audit) records each change to exclusions, budget uploads, activation and mapping: who, when, and before / after.</li><li>Server errors are logged on the server only.</li></ul> |
| A10 SSRF | <ul><li>Outbound calls go only to the SAP gateway URLs set in the server `.env`.</li><li>No user-supplied URL is ever fetched.</li><li>Field names in `$select` / `$filter` are validated.</li></ul> |

## 2a. Net sales value and brand access (2026-12-12)

New routes: `GET /nsv`, `GET|POST /nsv/detail` (every user with the grant), `GET|PUT /access` (Admin only).

| OWASP 2021 | Control |
|---|---|
| A01 Broken access control | <ul><li>**Row-level brand access** is enforced in the router on every data route (summary, drill-down, trend, breakdown, NSV, NSV drill-down) before the answer is built; the browser never receives rows outside the user's brands, so hiding is not left to the UI.</li><li>**Fails closed**: if the access setting cannot be read, a non-admin gets 503, never unfiltered data.</li><li>Company totals used as share denominators are sent as aggregate figures only (no row, key or name of another brand).</li><li>For a restricted user the exclusion banner carries no amounts (excluded lines could belong to other brands).</li><li>`/access` read and change are Admin-only (`requireAdmin`); a user gets 403 (tested).</li></ul> |
| A03 Injection | <ul><li>NSV: reporting keys `^[A-Za-z0-9 _\-/&.()]{1,30}$`, at most 5,000; channels, sales orgs and mapping status checked against allow-lists / patterns; 400 otherwise.</li><li>Brand access: e-mail validated and lower-cased; at most 300 values per user, each 1-120 characters without `< > { } \`; a single brand must be "family › brand"; note at most 200 characters. Stored as JSON through a parameterised query.</li><li>The user list for the cockpit is a parameterised SQL query (`$1` = app id).</li></ul> |
| A04 Insecure design / DoS | <ul><li>`/nsv/detail` counts as a drill-down for the per-user limit (90/min) and is capped at 25,000 lines.</li><li>NSV reads go through the same SAP queue (max 6 parallel); one cached read per fiscal year and view, shared by all users.</li><li>If the detail service is missing in SAP, the drill-down uses the cached summary and retries SAP only every 10 minutes (no SAP call per click).</li></ul> |
| A05 Security misconfiguration | Same headers, JSON-only errors and method allow-list as the other routes; SAP's error text (service names) goes only to the server log. |
| A06 Vulnerable components | No new dependency. VAPT gate passed (`scripts/vapt-gate.js`). |
| A09 Logging / monitoring | Every brand-access change is audited (`access.save`: who, when, user, before / after); the cockpit exports an access review (Excel) for periodic recertification. |
| A10 SSRF | NSV service URLs come only from the server `.env` (or the configured summary base); nothing user-supplied is fetched. |

**Added 2026-12-14:** per-user excluded G/L accounts (with chosen brands only) and a Sales org multi-select. G/Ls are validated as 1-10 digits, at most 500 per user, stored with the brand scope (same parameterised JSON setting, audited `access.save`), read on every request and applied on the server (fails closed like the scope). The server refuses G/Ls for a user on all brands or an Admin (400). Sales orgs go through the existing pattern check (`^[A-Z0-9]{1,4}$`, at most 100); the URL value is checked the same way in the browser. No new dependency.

**Added 2026-12-16 (budget):** Fiscal year column in the budget template. The year of each row is parsed on the server (`fyCell`, integers 2000-2099 only, anything else is a row error), at most 3 years and 20,000 lines per file, Admin-only as before; each year is validated with the same rules and saved as its own version, audited. No new dependency, no new table or column.

**Added 2026-12-21 (simple budget template):** the file is read in the browser with the pinned SheetJS 0.20.3 (8 MB cap); the server never parses a file. `POST /budget/upload` with `layout: simple` and `GET / PUT /budget/brands`, `GET /budget/simple` are Admin-only (403 for users, tested). Brand names are checked against an allow-list pattern (1-80 characters, no `< > { } \\`), reporting keys with the existing key pattern, at most 3,000 names, duplicates refused; the list save is all-or-nothing, has a dry run and is audited (`budget.brands.save`, with the links changed). The upload keeps every existing budget check (20,000 lines, 3 years, numbers only, no negatives, same identity twice refused) and forces the unit to crore. Written cells are data, not formulas. No new dependency, no new table or column (one `setting` row).

**Added 2026-12-22 (budget brand names on screen, new products, negatives):** same Admin-only routes, no new route. New-product keys are made on the server only (`NEW-` + letters / digits of the name, max 30, unique); a changed link moves budget lines only in a new, audited version (`budget.relink` with the changes), shown in a dry run first and optional (`moveBudget: false`); old versions are never changed. Negative amounts are made positive on the server, listed in the check and counted in the audit. No new dependency, table or column.

**Added 2026-12-16:** brand access Excel template and upload. `POST /access/bulk` is Admin-only (403 for users, tested), takes at most 2,000 rows, validates every value with the same rules as the single edit (e-mail, scope values, G/Ls), refuses users without the app and Admin-role restrictions, is all-or-nothing and audited (`access.bulk`: file name, counts, before / after). The file is read in the browser with the pinned SheetJS 0.20.3 (8 MB cap); the server never parses a file. Cells are written to the template as data (no formulas). No new dependency.

**Added 2026-12-17:** product-wise authorization (products of ZNET_SALE_MASTER, brand families, categories; earlier brand grants honoured) and **Add user**. `POST /access/users` and bulk new-user rows are Admin-only (403 for users, tested) and least privilege: this app only, role `User` only, `ON CONFLICT DO NOTHING` (never upgrades or changes an existing role), deactivated logins refused, new logins only for allow-listed company domains (`PUBEXP_NEW_LOGIN_DOMAINS`, default emamigroup.com), names checked against a letters-only pattern (60 chars), e-mail validated, bound SQL parameters, one transaction with `SELECT … FOR UPDATE`; the product scope is saved before the grant (no window with unrestricted access); audited `access.user.add`. No new dependency, table or column.

**Automated proof:** `backend/publicityExpenses/tests/access.test.js` (403 for users, bulk upload check / save / idempotent re-upload / errors save nothing, excluded G/Ls out of summary / drill-down / trend / breakdown with budget kept and net sales unchanged, 400 without chosen brands, sales org filter on NSV and company totals, scoped user sees only their brands on every route, no unallocated sales, admins and unscoped users unchanged, audit), `tests/nsv.test.js` (input checks, totals, fallback on a missing detail service, spend unchanged), e2e `e2e/nsv.spec.ts` (admin restricts a user to one product in the cockpit; that user sees only it; add user with a new login; Excel template / upload).

## 3. Residual items: owner and reason

| Item | Owner | Status / reason |
|---|---|---|
| HTTP `Content-Security-Policy` header with `frame-ancestors 'none'`, plus HSTS, on `dev.emamiapps.in` / `emamiapps.in` | Hub owner (AWS Amplify custom headers) | Same item as Samadhan (`backend/samadhan/deploy/SERVER-HARDENING.md` §3). A `<meta>` CSP can't set `frame-ancestors`. |
| nginx: HSTS, `server_tokens off`, TLS 1.2+ only, `gzip_types application/json` | Server admin (root) | Server-wide. The API already sends its own headers and compression. |
| `NODE_ENV=production` for the pm2 backend | Server admin / hub owner | This router already answers JSON-only errors (P4). Body-parser errors are covered by the hub's app-level handler on main. |
| Hub session token in same-origin `localStorage` | Hub owner | All apps share it. CSP (P2) and React escaping mitigate it. |
| `'unsafe-inline'` for scripts in the CSP | Accepted | The Next.js static export inlines its page data. There is no user HTML anywhere in the app. |

## 4. For the auditors

- Test on **dev** (`dev.emamiapps.in/apps/publicity-expenses/`) with an **Admin** and a **User** grant. Never test on production.
- SAP data is read-only: the app never writes to SAP. Settings changes go to the app's own Postgres schema `publicity_expenses`.
- Report findings to the app owner, then retest after the fixes.
