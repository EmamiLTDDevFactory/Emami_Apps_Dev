# AsishAI scan — Emami_Apps_V3-20261214 (report generated 2026-12-14)

Response to the Executive Summary: 74 findings (2 Critical, 10 High, 27 Medium, 18 Low, 17 Info).
Status date: 2026-12-14. Fixes are on DEV (`Emami_Apps_Dev`), not yet committed or released to PRD (`Emami_Apps_New`).

## 1. Summary

| Category | Findings | Status |
|---|---|---|
| Vulnerable dependencies | 13 (2 Critical, 10 Medium, 1 Low) | **Fixed** (all 13) |
| SQL injection (string-built query) | 10 High | **Fixed** (SQL is now fixed text; behaviour verified identical) |
| XSS (unsafe HTML injection) | 16 Medium | **False Positive** (each site verified; `esc()` hardened anyway) |
| Weak hash (SHA-1) | 1 Medium | **False Positive** (non-security fingerprint, stored as a key) |
| Third-party stylesheet without SRI | 16 Low | **Fixed** (fonts self-hosted) |
| Storage write errors silently ignored | 1 Low | **Fixed** |
| No CSP declared in the page | 17 Info | **Fixed**: CSP header now enforced site-wide |

## 2. Detailed status, remarks and explanation

### 2.1 Vulnerable dependencies — Fixed
| Package | App | Severity | Now |
|---|---|---|---|
| tinypool 1.1.1 (CVE-2026-104848/9) | cascade-pricing | Critical x2 | Removed: vitest 4.1.12 uses tinypool 2.x. Test runner only; not in the shipped bundle. 25/25 tests pass. |
| vitest / @vitest/mocker 3.2.7 | cascade-pricing | Medium x3 | 4.1.12 |
| css-what 6.2.2 | dispatch-tracker | Medium x3 | 8.1.0 (override; only reachable via `react-native-svg/css`, which the app does not import) |
| terser 5.50.0 / 5.51.2 | dispatch-tracker, market-rate | Medium x2 | 5.51.4 (build-time minifier) |
| glob 7.2.3 | bom-cost-explorer | Medium | 14.0.9 (override under exceljs/archiver; 1186/1186 tests pass) |
| postcss-selector-parser 6.1.4 | access-tracker | Medium | 6.1.6 (patch on the 6.x line; was "Accepted risk" on Dec 11, now fixed) |
| minimatch 11.0.9 | repo root | Low | 11.0.13 |

The same versions were also patched in apps the scan did not list, so they don't show up in the next scan: vitest 4 in capex-portal and order-to-cash; postcss-selector-parser 6.1.6 in 10 more apps; minimatch 11.0.13 in mouldhealthcheck, po-followup, publicity-expenses and audit-capa/backend; css-what 8.1.0 in mouldhealthcheck; glob 14 in timesheet. Every app builds with the same route count as before, and its test count is unchanged.

### 2.2 Potential SQL Injection — 10 locations — Fixed
`backend/changeControl.js` (8, start-up DDL) and `backend/devTracker.js` (2). None of these took request data, but each built its SQL string at run time. All 10 now send fixed SQL text with nothing built into it:
- **changeControl `initSchema()`:** the `CHECK (… IN (…))` lists in the `CREATE TABLE` / `ALTER TABLE … ADD CONSTRAINT` statements are written out as literal SQL (13 lists). A new `ddlListDrift()` check compares each literal list with the code constant the routes validate against. It logs at start-up and fails a backend test (`test/changeControlDdl.test.js`) if they ever differ.
- **devTracker master-data usage counts:** the column lookup map is replaced by a map of complete, fixed SQL statements per category (`USAGE_SQL`). The value is still bound as `$1`.

**No change in behaviour.** The old and new `changeControl.js` were both loaded against a recording database stub: the same 43 statements, with identical text and parameters, in the same order. All 8 devTracker statements are identical to what the old code produced. Backend tests: 236 pass, 3 fail, the same 3 known mm-mdm failures as before this change. VAPT gate passed.

### 2.3 Cross-Site Scripting — 16 locations — False Positive
| Location | Why it is safe |
|---|---|
| `dispatch-tracker/app/+html.tsx:23` | `responsiveBackground` is a static CSS string written in code. |
| `gate-entry/src/components/print.ts:27` | Every value is wrapped by `cell()`/`esc()`. |
| `mouldhealthcheck/.../admindashboard.tsx:1134` | Every cell and the title go through `escapeHtml()`. |
| `salescode/index.html` (13 sites) | SAP data is rendered through `esc()` / `text()` / `cell()`. Everything else interpolated is static config (labels, column keys, icon names, colours) or a number (`shown.length`, `pageRows.length`). |

**Hardening done anyway:** salescode `esc()` now also escapes `'` and accepts non-string values.

### 2.4 Weak Hash (SHA-1) — 1 location — False Positive
`backend/costWatchCore.js:83`: unchanged since Dec 11. A 12-character fingerprint of the cost-watch parameters, stored in `cost_watch.run_snapshot.params_hash` to find the previous run's baseline. It is not used for passwords, tokens, signatures or integrity. Changing it would orphan all stored baselines.

### 2.5 Third-party stylesheet without SRI — 16 locations — Fixed
Google Fonts' CSS changes per browser, so it cannot carry an SRI hash. IBM Plex is now self-hosted instead:
- dev-tracker (14 pages) and rc-portal: `@fontsource/ibm-plex-sans` / `ibm-plex-mono` bundled by Vite (`src/fonts.css`).
- salescode: woff2 files (latin + latin-ext, OFL-1.1) in `assets/fonts/` with a local `fonts.css`.

Verified in a headless browser: every font loads from our own origin (HTTP 200), and there are no requests to fonts.googleapis.com / fonts.gstatic.com.

### 2.6 Storage write errors silently ignored — 1 location — Fixed
`salescode/index.html` `savePrefs()`: on failure the page now shows a toast ("Couldn't save your view settings: browser storage is full" for `QuotaExceededError`).

### 2.7 No CSP declared in the page — 17 locations — Fixed
The scanner reads files, so it cannot see response headers. The site sends its security headers from `customHttp.yml` (Amplify): HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and a Content-Security-Policy. The CSP was report-only until now; it is now **enforced** (`Content-Security-Policy`) with `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'` and an explicit allow-list of API hosts.

Before enforcing, every hub page and every `/apps/<name>/` page (49 pages) was loaded in a headless browser on both www.emamiapps.in and dev.emamiapps.in with the enforced policy applied: **0 violations**, and every API host the apps called was allowed. The test also found three browser-side hosts missing from the old report-only policy, which are now added: Lambda function URLs (expense, rc-portal), `api.groq.com` (Costing Cockpit AI) and `nominatim.openstreetmap.org` (Timesheet location lookup).

**Remark.** Please mark these 17 findings as resolved, with the reason "CSP is delivered as an HTTP response header (customHttp.yml), enforced".

## 3. Deployment status
| Item | State |
|---|---|
| DEV repo | Changes in working tree, not committed. VAPT gate passes on every changed folder. |
| PRD repo (`apps-new/main`) | Not released yet. |
| Back-end | `backend/changeControl.js`, `backend/devTracker.js` (+ new test) changed: needs deploy to 172.17.2.21 (dev, then prod) per the usual backup / scp / `node --check` / `pm2 restart` steps. `audit-capa/backend` lockfile: minimatch. |

## 4. Open items
1. Commit to DEV, then release to PRD.
2. After the Amplify deploy, check that the `Content-Security-Policy` header (not `-Report-Only`) is live on www and dev, and spot-check the main apps.
3. Record the False Positive reasons (2.2–2.4) in AsishAI and re-scan.
