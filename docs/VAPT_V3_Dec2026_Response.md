# AsishAI scan — Emami_Apps_V3-20261214 (report generated 2026-12-14)

Response to the Executive Summary: 74 findings (2 Critical, 10 High, 27 Medium, 18 Low, 17 Info).
Status date: **2026-12-15**. **All 74 findings are fixed** and live on DEV (dev.emamiapps.in) and PRD (www.emamiapps.in); no finding is marked False Positive or Accepted risk.

## 1. Summary

| Category | Findings | Status |
|---|---|---|
| Vulnerable dependencies | 13 (2 Critical, 10 Medium, 1 Low) | **Fixed** (all 13) |
| SQL injection (string-built query) | 10 High | **Fixed** (SQL is now fixed text; behaviour verified identical) |
| XSS (unsafe HTML injection) | 16 Medium | **Fixed** (no raw HTML sinks left; output verified identical) |
| Weak hash (SHA-1) | 1 Medium | **Fixed** (SHA-256) |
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

### 2.3 Cross-Site Scripting — 16 locations — Fixed
No `innerHTML`, `document.write` or `dangerouslySetInnerHTML` is left at any of the 16 locations:

| Location | Change |
|---|---|
| `salescode/index.html` (13 sites; 16 assignments in the file) | Every rendered HTML string now goes through one helper, `setHtml()`. It sanitises the string with **DOMPurify 3.5.1** (self-hosted in `assets/vendor/`) and inserts the result as DOM nodes; table sections are parsed inside a `<table>`. The two assignments that only cleared a container now use `replaceChildren()`. `esc()`/`text()` on every SAP value stay as the first layer. |
| `gate-entry/src/components/print.ts:27` | The printable gate pass loads from a Blob URL into the print tab, then prints, instead of `document.write`. |
| `mouldhealthcheck/.../admindashboard.tsx:1134` | Same Blob URL approach for the materials print. |
| `dispatch-tracker/app/+html.tsx:23` | The static background CSS is rendered as the `<style>` element's text instead of `dangerouslySetInnerHTML`. |

**No change in behaviour, verified:**
- **Salescode:** the old and new page were rendered side by side against the same mocked SAP log data (quotes, `<script>`, `&`, ₹, accents, blanks), across 7 views with load, sort, filter, column toggle, page size "All" and JSON view. All 516 container snapshots are identical. DOMPurify only drops stray spaces inside `class` values, which leaves the same set of classes. No page errors.
- **dispatch-tracker:** all 16 exported HTML pages are byte-identical (apart from the bundle hash).
- **Print tabs:** checked in a browser: standards mode, same title, content and styles, and the print dialog is triggered.

### 2.4 Weak Hash (SHA-1) — 1 location — Fixed
`backend/costWatchCore.js:83` `paramsHash()` now uses **SHA-256**. The value is a 12-character key that groups like-for-like cost-watch runs in `cost_watch.run_snapshot.params_hash`; it does not protect passwords, tokens or signatures.

Earlier this change was held back because it would orphan stored baselines. Before switching, both databases (DEV and PRD) were checked read-only: `cost_watch.run_snapshot` holds **0 rows** and `cost_watch.watch_item` holds 0 watches. No stored key depends on the old algorithm, so nothing is lost. Cost-watch tests: 20/20 pass.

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

After going live, the same 49-page check was repeated against the real header on both sites: 0 violations. On 2026-12-15 `blob:` was added to `connect-src` for the Expense document upload, which reads the picked file back via `fetch(blob:…)`. A page load doesn't exercise that path; a file pick does.

**Remark.** The scanner reads source files and cannot see this header, so these 17 findings may be reported again. The header can be confirmed with `curl -I https://www.emamiapps.in/`.

## 3. Deployment status (2026-12-15)
| Item | DEV (dev.emamiapps.in) | PRD (www.emamiapps.in) |
|---|---|---|
| Dependencies, SQL, fonts, CSP, storage message | Commit `74795ce4`, Amplify job 1308 succeeded | Commit `6e2f5704`, Amplify job 528 succeeded |
| XSS (16) | Commit `44cdd29a`, Amplify job 1309 succeeded | Commit `648a9fd8`, Amplify job 529 succeeded |
| SHA-1 to SHA-256 | Commit `dfd6461d`, Amplify job 1338 succeeded | Commit `e760d2fe`, Amplify job 530 succeeded |
| CSP `blob:` for Expense upload | Commit `37f6b485` | Commit `0f8a764d`, Amplify job 530 succeeded |
| Back-end (`changeControl.js`, `devTracker.js`, `costWatchCore.js`) | Deployed to the hub backend (PM2, port 4001); clean start-up | Deployed to the hub backend (PM2, port 4000); clean start-up |

Every push passed the VAPT gate (dependency audit and code rules) in the pre-push hook and in the Amplify build.

**Live checks after deployment:**
- `Content-Security-Policy` (enforced, not `-Report-Only`) is served on both sites.
- 49 pages per site load with 0 CSP violations.
- The live Salescode page uses DOMPurify and renders 360 test records with no CSP violations or page errors.
- Back-end routes return 401 without a session, as expected.

## 4. Requested action
Please re-scan `Emami_Apps_New` (PRD). The CSP findings (2.7) may be reported again because the scanner reads files only; see the remark there.
