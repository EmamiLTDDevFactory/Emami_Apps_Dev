# AsishAI scan — Emami_Apps_V4-20261215 (report generated 2026-12-15 11:46 UTC)

Response to the Executive Summary: 17 findings, all **Info**, one issue: "No Content Security Policy Declared in the Page" (A05:2021, CWE-693).
Status date: **2026-12-15**. **All 17 findings are fixed** and released to DEV (dev.emamiapps.in) and PRD (www.emamiapps.in); no finding is marked False Positive or Accepted risk.

## 1. What the scanner saw

The scanner reads source files, so it cannot see HTTP response headers. Its note says so: "A CSP is usually sent as an HTTP response header, which a local file cannot show - confirm the server sends one."

The server already sends one. Since the V3 response (2026-12-14), every page on www.emamiapps.in and dev.emamiapps.in, including every `/apps/<name>/` page, gets an **enforced** `Content-Security-Policy` response header from `customHttp.yml`, with `object-src 'none'`, `base-uri 'self'` and `frame-ancestors 'self'`. Live crawl after release: 49 pages, 0 violations.

The 17 locations are the only hand-written or Vite-entry `index.html` source files in the repo. The other apps are Next.js or Expo builds, which have no source `index.html` for the scanner to read.

## 2. Fix

Each of the 17 pages now also declares the policy in a `<meta http-equiv="Content-Security-Policy">` tag, placed straight after `<meta charset>` so it covers every stylesheet and script after it:

| App | Files |
|---|---|
| audit-capa | `index.html` |
| dev-tracker | `index.html` + 13 page entries (`admin`, `ccb`, `ccb/governance`, `ccb/insights`, `ccb/meetings`, `ccb/requests`, `change-log`, `dashboard`, `import-center`, `qa-support`, `resource-utilization`, `settings`, `work-log`) |
| rc-portal | `index.html` |
| salescode | `index.html` |

- **Same policy as the header.** The tag is generated from `customHttp.yml` by `scripts/csp-meta.js`. It leaves out only the one directive browsers ignore in a `<meta>` tag, `frame-ancestors`; the header still sends it. When a page carries both, the browser enforces both, so an identical policy changes nothing for users.
- **Kept in sync automatically.** The VAPT gate (`scripts/vapt-gate.js`), which runs on every push and every Amplify build, now fails if any of these pages has no CSP `<meta>` or one that differs from the header. A host added to the header later can't be silently blocked by an out-of-date page tag, and a new page can't ship without one.
- **Local development only:** the Vite dev server (`vite dev`) strips the tag, because local backends such as `localhost:5000` are not in the production policy. Built output, which is what is deployed and what the scanner reads, keeps it.

## 3. Verification

- `node scripts/csp-meta.js`: all 17 tags match `customHttp.yml`.
- All four apps built. The tag is present in every built page.
- **No change in behaviour.** All 17 built pages were served with the production CSP header and loaded in headless Chromium with a signed-in hub session, once with the new `<meta>` tag and once without it (today's production). Both runs: **0 CSP violations**. Every page rendered, with the same failed requests in both runs, all CORS rejections from the real API for the test origin (no data comes back to a local test origin).
- The gate fails on drift: changing one host in a page's tag made `scripts/vapt-gate.js` fail with "CSP <meta> differs from customHttp.yml".
- VAPT gate passed.

## 4. Remark on `'unsafe-inline'`

The report's "How to verify" step also asks for no `'unsafe-inline'` in `script-src`. The site-wide header still allows `'unsafe-inline'` and `'unsafe-eval'` for scripts. Removing them is a separate hardening step for the whole site, not just these 17 pages, because some apps and libraries depend on them. It is not part of this finding (Info, "no CSP declared") and is not claimed as done here.
