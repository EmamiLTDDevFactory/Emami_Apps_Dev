# AsishAI scan — Emami_Apps_V5-20261215 (report generated 2026-12-15 13:26 UTC)

Response to the Executive Summary: 17 findings, all **Medium**, one issue: "Weak Content Security Policy in the Page" (A05:2021, CWE-693).
Status date: **2026-12-15**. **All 17 findings are fixed** and released to DEV (dev.emamiapps.in) and PRD (www.emamiapps.in); no finding is marked False Positive or Accepted risk.

## 1. Finding

The 17 pages are the ones that got a CSP `<meta>` tag for V4. The scanner could now read the policy and flagged its `script-src`: `'unsafe-inline'` (allows injected inline scripts and event handlers) and `'unsafe-eval'` (allows `eval()` / `new Function()`).

## 2. Fix

The `<meta>` policy on all 17 pages now has a strict script policy:

| Directive | Before | Now |
|---|---|---|
| `script-src` | `'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com` | `'self'` |
| `worker-src` | `'self' blob: https://unpkg.com` | `'self'` |

No `'unsafe-inline'`, no `'unsafe-eval'`, no wildcard, no whole scheme (`https:`, `data:`, `blob:`) and no CDN. Only the app's own script files can run. Every other directive is unchanged and still equals the site-wide header, plus `object-src 'none'` and `base-uri 'self'`.

| App | Pages | What was needed |
|---|---|---|
| audit-capa | `index.html` | Nothing: one external module bundle. |
| dev-tracker | `index.html` + 13 page entries | Nothing: external module bundles. |
| rc-portal | `index.html` | Nothing: one external module bundle. |
| salescode | `index.html` | Its one inline `<script>` block (1,228 lines) moved **unchanged** into `assets/app.js`, loaded from the same place in the page. |

None of the four apps uses inline event handlers (`onclick=…`), `javascript:` URLs, `eval`, string timers or web workers. In audit-capa, the data-grid and decimal libraries test for `Function` support inside `try/catch` and use their normal code path when it is blocked, so nothing depends on `'unsafe-eval'`.

**Stays strict automatically.** The VAPT gate (`scripts/vapt-gate.js`, run on every push and every Amplify build) now fails if any of these pages:
- has a CSP `<meta>` that differs from the generated one, or a `script-src` with `'unsafe-inline'`, `'unsafe-eval'`, a wildcard or a whole scheme;
- contains an inline `<script>`, an inline `on…=` event handler or a `javascript:` URL.

A later change cannot quietly weaken the policy or add inline code that the policy would block.

## 3. Verification

- All four apps built. Every built page carries `script-src 'self'`.
- All 17 built pages were served with the production response header and loaded in headless Chromium, once with the strict `<meta>` and once without it (today's production behaviour). API calls were answered with test data. On audit-capa the audit grid was loaded with 12 rows, filtered (4 rows left) and sorted.
  - Strict policy: **0 CSP violations, 0 page errors** on all 17 pages.
  - Every page shows the same content and route with and without the strict policy.
- Salescode: `assets/app.js` is byte-identical to the old inline block, and the rendered page is identical to the old one.
- `node scripts/csp-meta.js`: all 17 pages in sync. VAPT gate passed.

## 4. Scope note

The **site-wide** response header (`customHttp.yml`) still lists `'unsafe-inline'` / `'unsafe-eval'`. The Next.js and Expo apps on the same site need them: they ship inline bootstrap scripts, and a static export cannot add per-request nonces. The scanner does not read response headers, and none of those apps has a source page carrying a policy. On the 17 pages above, the browser applies the stricter `<meta>` policy together with the header, so inline and eval'd scripts are blocked there.
