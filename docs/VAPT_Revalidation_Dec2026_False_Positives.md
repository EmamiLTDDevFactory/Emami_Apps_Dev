# AsishAI Revalidation — Emami_Apps_PRD_Revalidation (report generated 2026-12-10)

Response to the Executive Summary: 77 findings (2 Critical, 48 High, 26 Medium, 1 Low).
Status date: 2026-12-11. Fixes are on DEV (`Emami_Apps_Dev` commit `ad60d807`) and PRD (`Emami_Apps_New` commit `15918a06`, pushed to `main`).

## 1. Summary

| Category | Findings | Status |
|---|---|---|
| SQL injection (string-built query) | 41 High | **False Positive** (hardened anyway) |
| Dangerous dynamic code execution | 3 High | **False Positive** |
| XSS (unsafe HTML injection) | 17 Medium | **False Positive** (all sites verified) |
| Insecure random | 1 Medium | **Fixed** |
| Weak hash (SHA-1) | 1 Medium | **False Positive** (non-security use) |
| Vulnerable dependencies | 15 (2 Critical) | 12 **Fixed**, 2 **False Positive** (xlsx), 1 **Accepted risk** (build-time only) |

## 2. Detailed status, remarks and explanation

### 2.1 Potential SQL Injection — 41 locations — False Positive
Files: `backend/accessHistory.js`, `changeControl.js`, `costWatch.js`, `devLog.js`, `devTracker.js`, `notifications.js`.

**Explanation.** Every user-supplied value is passed as a bound parameter (`$1`, `$2`, …) in the second argument of `query()`. The only text placed into the SQL string is code-owned:
- `sqlList(ROLES | IT_AREAS | STATUSES)` in start-up `CREATE TABLE` / `CHECK` DDL: built from hard-coded constant arrays, never request data.
- Column lists in dynamic `INSERT` / `UPDATE ... SET` (`q(k)`): keys come from a fixed allow-list of patchable fields; values are bound.
- `ATTACHMENT_COLS`, `REQUEST_LIST_SQL`, `${SELECT}`, `${EVENT_SELECT}`, `OPEN_MEETING`: module-level constant strings.
- `costWatch.js` alert filter: `where` holds fixed clauses with `$n` placeholders; values go to the args array.
- `devLog.js` `ALTER TABLE ... ADD COLUMN ${col}`: iterates a hard-coded literal array.
- `notifications.js` `LIMIT ${limit}`: integer clamped to 1–100 via `Number()`.

**Defence-in-depth changes made anyway** (so the pattern is safer and scanners may stop flagging it):
- `q()` in `changeControl.js` and `devTracker.js` now throws on any name that is not a plain identifier.
- `sqlList()` now escapes single quotes.
- `devLog.js` column-definition loop validates each entry's format before executing.
- `notifications.js` `LIMIT` is now a bound parameter (`$3`).

**Remark to reviewer.** Please mark as False Positive with the reason "values are parameter-bound; interpolated fragments are code-owned constants / allow-listed identifiers".

### 2.2 Dangerous Dynamic Code Execution — 3 locations — False Positive
- `scripts/vapt-gate.js:116` (2 hits): the text "eval() / new Function()" is the description string of our own scanner rule, not a call.
- `embedded-apps/bom-cost-explorer/evals/golden.json`: the word appears in prose inside a JSON description; nothing executes it.

**Remark.** No `eval`, `exec` or `new Function` call exists at any of the three locations.

### 2.3 Cross-Site Scripting — 17 locations — False Positive (each site reviewed)
| Location | Why it is safe |
|---|---|
| `dispatch-tracker/app/+html.tsx:23` | Static developer-written CSS string; no user data. |
| `gate-entry/src/components/print.ts:27` | Every interpolated value goes through `esc()`. |
| `mouldhealthcheck/.../admindashboard.tsx:1134` | Every value goes through `escapeHtml()`. |
| `salescode/index.html` (14 sites) | Data-derived values use `esc()` / `text()`; the JSON view is HTML-escaped before highlighting; remaining interpolations are static config (labels, keys, icon names). |

**Remark.** Content-Security-Policy is already enforced as defence in depth (earlier VAPT rounds). The in-repo VAPT gate also reports these sites for review on every push.

### 2.4 Insecure Random Number Generation — 1 location — Fixed
`embedded-apps/payment-tracking/src/lib/paymentTrackingApi.ts:1209`. This was only the fallback of `uuid()`, used when `crypto.randomUUID` is unavailable. It now uses `crypto.getRandomValues`.

### 2.5 Weak Hash (SHA-1) — 1 location — False Positive
`backend/costWatchCore.js:83`. A 12-character fingerprint of the cost-watch parameters, stored in `cost_watch.run_snapshot.params_hash` to find the previous day's baseline. It is not used for passwords, signatures, tokens or integrity protection. Changing the algorithm would orphan every stored baseline and silently reset change detection for all watches, so it is deliberately retained.

### 2.6 Vulnerable dependencies
| Package | App | Severity | Status | Remark |
|---|---|---|---|---|
| tinypool 1.1.1 (CVE-2026-10484/9) | auditee-response | Critical x2 | **Fixed** | Now 2.x via vitest 4.1.12. Test-runner dependency, not in the shipped bundle. |
| vitest 3.2.7, @vitest/mocker 3.2.7 | auditee-response | Medium x3 | **Fixed** | vitest 4.1.12 / mocker 4.1.12. |
| vite 7.3.6 (CVE-2026-11294/x) | bom-cost-explorer | High x1, Medium x3, Low x1 | **Fixed** | vite 8.4.2 via vitest 4.1.12; the app's own build is Next.js. Test config adjusted, 1182/1182 tests pass. |
| pdfjs-dist 3.11.174 (CVE-2024-4367) | payment-tracking | High | **Fixed** | Upgraded to 4.10.38; worker self-hosted (`pdf.worker.min.mjs`). `isEvalSupported:false` retained. |
| xlsx 0.20.3 (CVE-2023-30533, CVE-2024-22363) | cascade-pricing | High x2 | **False Positive** | 0.20.3 installed from cdn.sheetjs.com IS the patched release; the advisory database tracks the stale npm-registry copy (0.18.5). |
| postcss-selector-parser 6.1.4 (CVE-2026-10484/4) | access-tracker | Medium | **Accepted risk** | Build-time transitive dependency of Tailwind 3; never ships to the browser. Forcing 7.x risks breaking Tailwind; will clear with the Tailwind upgrade. |

## 3. Deployment status
| Item | State |
|---|---|
| DEV repo (`origin/main`) | Pushed, `ad60d807`. VAPT gate passed. |
| PRD repo (`apps-new/main`) | Pushed, `15918a06`. VAPT gate passed. |
| Back-end, DEV (`emami-hub-backend-dev`) | **Deployed 2026-12-11.** 4 files copied (originals kept as `*.bak-vapt-dec`), PM2 restarted, schema start-up (CCB, dev-tracker) clean, endpoints respond 401 unauthenticated. |
| Back-end, PRD (`emami-hub-backend`) | **Deployed 2026-12-11.** Same 4 files, taken from the PRD repo (the server already matched `apps-new/main` byte-for-byte, so the change is exactly the 5 hardening lines). PM2 restarted, start-up clean, endpoints respond 401 unauthenticated. |
| Front-end builds on PRD | Amplify build triggered by the push; completion not yet confirmed by us. |
| Backend test suite | 213 pass / 3 fail. The 3 failures (mm-mdm tests) fail identically without these changes. |

Rollback: on the server, copy each `*.bak-vapt-dec` file over its original and run `pm2 restart emami-hub-backend[-dev]`.

## 4. Open items
1. Confirm the Amplify build for `15918a06` is green.
2. After that build, open `/apps/payment-tracking/pdf.worker.min.mjs` on www to confirm it is served as JavaScript, then attach one large invoice to confirm PDF compression works.
3. Enter the False Positive reasons above in AsishAI and re-run the scan.
