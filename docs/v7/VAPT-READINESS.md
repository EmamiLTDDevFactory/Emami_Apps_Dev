# Samadhan VAPT readiness (2026-12-02)

This document prepares Samadhan for an external Vulnerability Assessment and Penetration Test (VAPT). It covers the
web app `/apps/samadhan/` (agent screens, self-service, portal), the API `/api/samadhan/*` and the public links
(approval, CSAT, portal upload, signed file links).

**Standard used:** OWASP Top 10 (2021), OWASP ASVS 4.0 Level 2, and the usual CERT-In empanelled-auditor checklist
(security headers, error handling, session, dependency scan).

**Earlier rounds:** `SECURITY-REVIEW.md` (2026-11-08, 22 items fixed). This round reviewed everything added since then:
- ITSM, CMDB and ticket migration (7.11–7.12)
- shared cache and open set (7.14–7.15)
- intake classifier (7.16)
- self-service (Requester role)
- the frontend dependency stack

**Proof:** the gate stage `vapt` (`backend/samadhan/tests/vapt.api.test.js`) runs every fix below against a real backend.
The auditor's retest can use the same cases.

## 1. Findings in this round, all fixed

| # | Severity | OWASP | Finding | Fix |
|---|---|---|---|---|
| V1 | High | A04 / DoS | **One request could freeze the shared backend.** A ticket subject of a few MB of `<` made the classifier's tag-stripping regex quadratic, blocking every Emami app on the process. | Subjects are cut to 500 characters before intake. The classifier cuts its input (subject 300, text 4,000) and uses a bounded pattern `<[^<>]{0,200}>`. |
| V2 | Critical / High (scanner) | A06 | **`next@14.2.35` and its bundled `postcss`** match 26 advisories, including RCE in the image optimiser. None of them is reachable here, because Samadhan is a static export with no Next.js server. An auditor's SCA scan would still report them. | Upgraded to **Next.js 15.5.29 + React 19.2**. `postcss` pinned to the patched version through `overrides`. Playwright 1.55.1, cross-spawn 7.1.2. **`npm audit --omit=dev`: 0 vulnerabilities** (frontend and backend). |
| V3 | Medium | A01 | **CMDB showed tickets outside the caller's data scope.** CI detail listed subjects of other desks' and confidential tickets; CI list counts were unscoped too. | CI detail, CI list counts and the ITSM overview "awaiting approval" count use the caller's scope, including `NOT confidential`. Non-numeric CI id → 404. |
| V4 | Medium | A01 | **Self-service showed third-party mail to the requester as "You".** A vendor's reply to a forwarded ticket often quotes internal analysis. | Requesters see only replies from the desk and their own messages (their address, or portal / WhatsApp / phone entries). |
| V5 | Medium | A01 | **Demoting an agent to Requester left their agent account live.** They still got round-robin tickets and internal notification mails (including private notes). | Made Requester or access removed (Admin → Roles & access): the account is deactivated at once. Made an agent again: it is reactivated. The 5-minute scheduled check also catches a Requester set in the hub's Manage Access. |
| V6 | Medium | A05 | **No hardening headers on API answers.** No `Cache-Control`, no `nosniff`, and `X-Powered-By: Express` was sent. | Every Samadhan answer sends `Cache-Control: no-store`, `Pragma: no-cache`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` and `Cross-Origin-Resource-Policy: same-site`. `X-Powered-By` is removed. |
| V7 | Medium | A05 | **Express HTML error pages with stack traces.** These came from oversized uploads and malformed JSON. | A Samadhan error handler returns short JSON for each status. It is mounted in the router and, for body-parser errors, at app level on Samadhan's own paths only. |
| V8 | Medium | A04 | **The daily report had no range or row limit.** A 100-year range loaded every ticket into memory. | Range of 1 year or less, `from` ≤ `to`, and at most 20,000 rows (or the Admin's export limit if higher). |
| V9 | Medium | A04 | **Classifier suggestions were in the normal read bucket** (300 a minute). | Own bucket `suggest`: 60 a minute per person. Query terms are capped. |
| V10 | Low | A01 | The classifier learned from confidential tickets. Only labels came back, but their existence could be probed. | Confidential tickets are left out of the training set. |
| V11 | Low | A03 / A04 | `page=1e400` reached `OFFSET` and gave a 500; very deep pages were allowed. | `page` is a whole number from 1 to 1000. |
| V12 | Low | A05 | Raw database text could reach the client: a ticket id above the integer range (`/tickets/9999999999`, bulk ids) gave a 500, plus bulk watch errors, CMDB import rows, and the scheduler's run result. | A ticket id above the integer range, in the path or in a bulk body, is treated as not found (404) and never reaches the database. Bulk ids are limited to that range. Validation messages are shown; internal errors read "Could not …" and go to the server log only. |
| V13 | Low | A03 | Self-service `phone` had no length or format check. | Validated with the same phone rule as agents' new tickets, at most 25 characters. |
| V14 | Low | A04 | A requester could send about 60 replies a minute on one ticket, each one mailing the assignee. | At most 10 replies per ticket in 10 minutes → 429. |
| V15 | Low | A03 | `%` and `_` in ticket and CMDB search acted as wildcards. | Matched literally (escaped), like the other searches. |
| V16 | Low | A03 / XSS | Self-service HTML cleaning was looser than the agent view: forms and buttons survived, and links had no `rel`. | Same rules as the agent view: no forms, inputs, buttons, frames, `meta` / `base` or style; links get `rel="noopener noreferrer"`. |
| V17 | Low | A02 / A09 | The portal upload token was in the URL (`?token=`), so it appeared in proxy logs. | Sent in the `X-Upload-Token` header. The query form still works for portal tabs opened before the change. |
| V18 | Low | A05 / A08 | Google Fonts were loaded without an integrity hash, and visitor IPs went to Google. | Inter is bundled with the app (`@fontsource/inter`). Pages make no third-party requests. |
| V19 | Low | A05 | No Content-Security-Policy on the web pages. | A production-build `<meta>` CSP: scripts, styles and fonts from the site only; `connect-src` limited to the API origin of that build; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. |
| V20 | Low | A05 | TRACE and other unused methods were answered like normal requests. | Methods other than GET, HEAD, POST, PUT, PATCH, DELETE and OPTIONS → 405. |

## 2. OWASP Top 10: how Samadhan meets each item

| OWASP 2021 | Control in Samadhan | Proof |
|---|---|---|
| A01 Broken access control | <ul><li>A permission rule for every route (`middleware/permission.js`).</li><li>Data scope (own / groups / desks / apps / confidential) on lists, detail, counts, caches, CMDB and reports.</li><li>Numeric ids only.</li><li>Ids sent in request bodies are scope-checked.</li><li>Self-service is limited to the signed-in email.</li><li>Admin-only keys can't be granted through profiles.</li></ul> | `permissions.test.js`, `authz.api.test.js`, `api.test.js`, `vapt.api.test.js` |
| A02 Cryptographic failures | <ul><li>Sign-in via the hub JWT (HS256 only, purpose-bound tokens rejected).</li><li>Approval / CSAT / file links are signed, hashed in the DB and expire.</li><li>Integration keys are stored hashed and compared in constant time.</li><li>TLS at nginx (server admin).</li></ul> | `SECURITY-REVIEW.md` #13–14, 21–22 |
| A03 Injection | <ul><li>Parameterised SQL everywhere; identifiers come from fixed lists.</li><li>Excel cells starting with `= + - @` are made text.</li><li>Mail placeholders are HTML-escaped.</li><li>DOMPurify for all HTML in the browser.</li><li>LIKE patterns are escaped.</li></ul> | `api.test.js`, `vapt.api.test.js` |
| A04 Insecure design / DoS | <ul><li>Per-person rate limits (read / write / heavy / ai / suggest).</li><li>Public routes keyed on the proxy-added IP.</li><li>Input length caps.</li><li>Bounded exports and reports.</li><li>An advisory lock on scheduled work.</li></ul> | `vapt.api.test.js` |
| A05 Security misconfiguration | <ul><li>Security headers on every API answer.</li><li>JSON-only errors.</li><li>Method allow-list.</li><li>CSP on pages.</li><li>No source maps.</li><li>No `X-Powered-By`.</li></ul> | `vapt.api.test.js` |
| A06 Vulnerable components | <ul><li>`npm audit --omit=dev` = 0 for the frontend and the Samadhan backend.</li><li>`xlsx` vendored at the patched 0.20.3.</li><li>Exact versions pinned.</li></ul> | Section 3 |
| A07 Identification / authentication | <ul><li>Microsoft sign-in through the hub.</li><li>Samadhan grant checked on each request (cached 60 s).</li><li>Deactivated agents → 403.</li><li>Demotion deactivates the account (V5).</li></ul> | `api.test.js`, `vapt.api.test.js` |
| A08 Software / data integrity | <ul><li>Lock files committed.</li><li>No third-party scripts or fonts at run time.</li><li>Signed, single-use approval links.</li><li>Inbound mail must pass DMARC/SPF to open tickets.</li></ul> | `SECURITY-REVIEW.md` #4 |
| A09 Logging / monitoring | <ul><li>Admin audit log for configuration, access, exports and migrations.</li><li>Internal errors logged on the server, not shown to the client.</li><li>The integration call log.</li></ul> | Admin → Audit log |
| A10 SSRF | <ul><li>Outbound calls only to Microsoft Graph and the Admin-set Teams webhook (host allow-list).</li><li>No fetch of user-supplied URLs.</li></ul> | Code review |

## 3. Dependencies (2026-12-02)

| Package set | `npm audit --omit=dev` | Notes |
|---|---|---|
| `embedded-apps/samadhan` (runtime) | **0** | next 15.5.29, react / react-dom 19.2.0, dompurify 3.x, lucide-react, @fontsource/inter 5.3.0, xlsx 0.20.3 (vendored tarball, SHA-256 in `SECURITY-REVIEW.md`). |
| `backend/samadhan` | **0** | ssh2-sftp-client; express / pg / jsonwebtoken / cors are the shared hub's. |
| Frontend dev tools only | 6 moderate | All from `minimatch` inside the ESLint TypeScript plugin (`eslint-config-next`). It runs on the developer PC at build time and is not shipped. **Accepted.** |

## 4. Residual items, with the owner and the reason

| Item | Owner | Status / reason |
|---|---|---|
| HTTP `Content-Security-Policy` header with `frame-ancestors 'none'`, plus HSTS, on `dev.emamiapps.in` / `emamiapps.in` | Hub owner (AWS Amplify custom headers) | Ready-to-paste values in `backend/samadhan/deploy/SERVER-HARDENING.md` §3. A `<meta>` CSP can't set `frame-ancestors`, so scanners look for the header. |
| nginx: HSTS, `server_tokens off`, TLS 1.2+ only, edge rate limits on public paths | Server admin (root) | `SERVER-HARDENING.md` §2. Samadhan already sends its own API headers. |
| `NODE_ENV=production` for the pm2 backend | Server admin / hub owner | Hides Express error pages for every app. Samadhan's own paths are already covered (V7). |
| `/api/setu` transport alias (same API on a second path) | Server admin | Removed once nginx forwards `/api/samadhan` (`add-samadhan-nginx-route.sh`). Tell the auditors both paths are the same API. |
| Hub session token in same-origin `localStorage` | Hub owner | Shared by all apps. Mitigated by DOMPurify and the CSP. The hub team decides on moving it to an HttpOnly cookie. |
| Teams webhook allow-list includes `*.logic.azure.com` | Accepted | Needed for Teams "Workflows" webhooks. Only an Admin can set it, and it is audited. |
| Signed 5-minute file links carry the token in the path | Accepted | Standard pre-signed URL pattern: single file, 5 minutes, no session. |
| Passwords shared in chat during the build | Owner | Rotate them before go-live (`SECURITY-REVIEW.md`). |

## 5. For the auditors

- **Test on dev / UAT only**, never on production data. Use test accounts with each role: Admin, Supervisor, Agent, an Agent with a narrowed scope, and Requester.
- **Checklist:** `SERVER-HARDENING.md` §7.
- **Automated proof:** `node backend/samadhan/tests/gate.js --stages=vapt` (local throwaway database).
- **Report findings** to the Samadhan owner, then retest after the fixes.
