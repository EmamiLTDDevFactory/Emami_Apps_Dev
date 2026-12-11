# AsishAI PRD Revalidation (2026-12-10) — False Positive reasons

Enter these in AsishAI when marking findings False Positive.

## Potential SQL Injection (41 locations) — backend/*.js
All user values are bound as `$n` parameters. Only code-owned fragments are interpolated:
- `changeControl.js` startup DDL / CHECK constraints: `sqlList(ROLES|IT_AREAS|STATUSES)` over hard-coded constant arrays (now also quote-escaped).
- `changeControl.js`, `devTracker.js` dynamic `SET`/`INSERT` column lists: column names come from a fixed allow-list of patchable fields; `q()` now additionally rejects any non-identifier name (throws).
- `ATTACHMENT_COLS`, `REQUEST_LIST_SQL`, `${SELECT}`, `${EVENT_SELECT}`, `OPEN_MEETING`: module-level constant strings.
- `costWatch.js` alert list: `where` holds only fixed clauses with `$n` placeholders (`add()` pushes values to args).
- `devLog.js` `ALTER TABLE … ADD COLUMN ${col}`: iterates a hard-coded literal array (now also format-checked).
- `notifications.js` `LIMIT`: fixed — now a bound parameter ($3), previously clamped integer.

## Dangerous Dynamic Code Execution (3)
- `scripts/vapt-gate.js:116` ×2: the text "eval() / new Function()" is the rule description of our own scanner, not a call.
- `bom-cost-explorer/evals/golden.json`: the word "Runner" in prose; no execution.

## Weak hash SHA-1 (1) — backend/costWatchCore.js:83
Non-security: 12-char fingerprint of watch parameters, stored in `cost_watch.run_snapshot.params_hash` to find the previous baseline. Not a password/signature/token. Changing the algorithm would orphan every stored baseline.

## XSS (17)
- `dispatch-tracker/app/+html.tsx`: static, developer-authored CSS string.
- `gate-entry/print.ts`: every interpolated value goes through `esc()`.
- `mouldhealthcheck admindashboard.tsx`: every value goes through `escapeHtml()`.
- `salescode/index.html` (14): data-derived values go through `esc()` / `text()`; remaining interpolations are static config (labels, keys, icon names). JSON view is HTML-escaped before highlighting.

## xlsx 0.20.3 (cascade-pricing, CVE-2023-30533 / CVE-2024-22363)
0.20.3 (installed from cdn.sheetjs.com) is the patched release; the npm registry copy (0.18.5) is the unpatched one the advisory database tracks.

## Fixed in code
- payment-tracking: `pdfjs-dist` 3.11.174 → 4.10.38 (CVE-2024-4367); `Math.random` UUID fallback → `crypto.getRandomValues`.
- bom-cost-explorer, auditee-response: `vitest` 3 → 4.1.12 (pulls vite 8.4.2, tinypool 2.x, @vitest/mocker 4.1.12). access-tracker `postcss-selector-parser` 6.1.4 left: build-time transitive of tailwindcss 3 (never ships to the browser); forcing 7.x risks breaking Tailwind.
