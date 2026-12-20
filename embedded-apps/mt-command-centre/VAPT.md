# MT Command Centre: VAPT readiness (2026-12-20)

This covers the web app `/apps/mt-command-centre/`, its API `/api/me/mt-command-centre/*` (`backend/mtCommandCentre/`) and the SAP objects in `sap/`.

**Standard:**
- OWASP Top 10 (2021)
- OWASP ASVS 4.0 L2, for an app that **creates financial documents in SAP**
- The CERT-In auditor checklist

The app was built to this standard from the first line. There is no earlier round to fix.

| OWASP 2021 | Control |
|---|---|
| A01 Broken access control | <ul><li>Every request checks the hub grant for `mt-command-centre` (inactive users get 403).</li><li>App roles:<ul><li>viewer</li><li>operator ("Order desk")</li><li>approver</li><li>finance</li><li>admin</li></ul>Each route needs its role.</li><li>**Data scope** by sales org and plant is applied to every list and to every document before it goes to SAP (403 if outside scope).</li><li>**Four-eyes:**<ul><li>A short-stock plan cannot be approved by its maker.</li><li>A payment match cannot be approved by its proposer.</li><li>A rejection needs a note.</li></ul></li><li>In SAP:<ul><li>AUTHORITY-CHECK for each document (V_VBAK_VKO, V_VBAK_AAT, V_LIKP_VST, V_VBRK_VKO, V_VBRK_FKA).</li><li>DCL roles on the list views.</li></ul></li></ul> |
| A02 Cryptographic failures | <ul><li>Hub JWT (HS256 only).</li><li>No SAP credentials in the browser; gateway credentials only in the server `.env`.</li><li>TLS at nginx / Amplify.</li><li>The audit trail is **hash-chained** (canonical JSON, SHA-256), and admins can verify it from the app.</li></ul> |
| A03 Injection | <ul><li>Every input is bounded and pattern-checked: document numbers digits ≤10, codes ≤10, quantities > 0, ≤500 documents per job, ≤100 lines per PO, ≤2 MB body.</li><li>OData `$filter` field names are allow-listed and values quoted with `'` doubled.</li><li>Postgres is fully parameterised.</li><li>Uploaded Excel is parsed in the browser and sent as plain values. Cells starting with `= + - @` are never evaluated.</li><li>React escapes all output, and there is no `dangerouslySetInnerHTML`.</li><li>ABAP:<ul><li>no dynamic SQL, `SUBMIT` or generic table access</li><li>AMDP reads only through parameters</li><li>JSON parsed into typed structures</li></ul></li></ul> |
| A04 Insecure design / DoS | <ul><li>Rate limits:<ul><li>per IP 3000/min</li><li>per user 300/min</li><li>refresh 30/5 min</li><li>detail 90/min</li><li>changes 60/min</li><li>8 in flight per user</li></ul></li><li>**App-wide SAP gate:** 6 parallel and a queue of 200; above that, 503 with `Retry-After`.</li><li>Bulk jobs run in chunks of 25, 2 chunks at a time.</li><li>**Idempotency everywhere:**<ul><li>`Idempotency-Key` on every create.</li><li>SAP keeps `ZMT_DOC_IDEMP` in the same LUW as the document, so a retry after a timeout never makes a second order, delivery or invoice.</li><li>"SAP did not answer" results are flagged as *unknown*, not failed.</li></ul></li><li>**Optimistic versions** on every change (409 on conflict).</li><li>A **stale check** stops applying a short-stock plan if SAP changed since the simulation; approvals expire after 8 h.</li></ul> |
| A05 Security misconfiguration | <ul><li>Security headers on every answer, including errors: nosniff, `X-Frame-Options: DENY`, CSP `default-src 'none'`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, `Pragma`, CORP.</li><li>Method allow-list (TRACE/PATCH and others get 405).</li><li>JSON-only errors; SAP and stack detail go to the server log only.</li><li>The web app has a production `<meta>` CSP (`connect-src` only the Emami Apps API, `frame-src 'none'`, `object-src 'none'`).</li><li>No source maps.</li></ul> |
| A06 Vulnerable components | <ul><li>Next.js 15.5.29, React 19, `xlsx` 0.20.3 vendored (not the npm 0.18 with known CVEs).</li><li>`npm audit --omit=dev`: **0 vulnerabilities**.</li><li>Dev tools: 5 moderate, all in eslint's cache helper (glob ≤14.0.5). They are build-time only, never shipped, and the same as the other apps; they clear when eslint 10 is adopted repo-wide.</li></ul> |
| A07 Identification / authentication | Microsoft sign-in through the hub; the grant is checked on each request. |
| A08 Software / data integrity | <ul><li>Lock files committed.</li><li>No third-party scripts or fonts at run time.</li><li>Documents are created only from validated server-side payloads, and batches are chosen by the server, never by the browser.</li></ul> |
| A09 Logging / monitoring | <ul><li>A hash-chained audit trail covers every change and every SAP job: who, when, what and before/after.</li><li>The `/admin/health` SAP counters are for admins only.</li></ul> |
| A10 SSRF | <ul><li>Outbound calls go only to the gateway URL in `.env`.</li><li>No user-supplied URL is ever fetched.</li></ul> |

## Edge (about 1000 users, PAN-India)

`backend/mtCommandCentre/deploy/nginx-mt-command-centre.conf` is a drop-in location block for the server admin. It sets:

- a per-IP request rate
- body size 2 MB
- timeouts that suit 25-document SAP chunks
- no buffering of `/docs/batches/:id` polling

`emamiadmin` has no sudo, so the admin installs it.

## Automated proof

`backend/mtCommandCentre/tests/api.test.js` has 15 tests:

- 401/403/405
- scope refusal
- idempotent replay
- four-eyes
- audit verify
- OData filter quoting
- batch rule enforcement
- OData shaping
- scorecard and retailer-terms authorisation and bounds
- GRN dispute

`scripts/vapt-gate.js` runs on every commit.
