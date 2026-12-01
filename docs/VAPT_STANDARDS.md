# VAPT standards for Emami Apps

Every change pushed to **DEV** (`Emami_Apps_Dev`) or **PRD** (`Emami_Apps_New`) must meet these
standards, whoever pushes it. They come from the Nov 2026 VAPT (AsishAI scan, 214 findings), which
was fully remediated and released on 1 Dec 2026. The checks are automatic:

| Where | When | Effect |
|---|---|---|
| Amplify build (DEV and PRD) | Every deploy | hub-next and every embedded app being rebuilt are gated. **A failing app is not built or deployed.** |
| GitHub Actions `VAPT gate` | Every push and pull request | Red ✗ on the commit. Make it required under Settings → Branches to block merges. |
| Git `pre-push` hook | Every `git push` from a clone where `npm install` was run at the repo root | Push stops before it leaves your machine. |
| Claude Code skill `vapt-standards` | Any Claude session in this repo | Claude runs the gate and follows these rules before pushing. |

Run it yourself any time:

```
node scripts/vapt-gate.js --changed origin/main   # what your branch changes (DEV)
node scripts/vapt-gate.js --changed apps-new/main # what your branch changes (PRD)
node scripts/vapt-gate.js --dirs embedded-apps/my-app
npm run vapt                                      # the whole repo
```

## 1. Dependencies

- `npm audit --omit=dev` on every package folder you change must show **no critical or high**
  advisory. Moderate and low are reported; fix them when you touch the package.
- Commit `package-lock.json` for every package folder. Install with the same command the build uses:
  `npm install --legacy-peer-deps` for embedded apps, plain `npm install` for hub-next.
- Fix within the release line you are on (e.g. Next 15.5.x, Express 4.22.x) before considering a
  major upgrade. Ignore scanner "fix versions" that are lower than what is installed.
- To bump one transitive package, use an `overrides` entry in package.json, or edit just that
  package's `version` / `resolved` / `integrity` in the lockfile. **Never** run
  `npm install --package-lock-only --legacy-peer-deps` to tweak a lockfile: it silently prunes
  packages the build needs (Babel presets, Metro).
- Versions known to be clean as of 1 Dec 2026: next **15.5.29** (not 16), react/react-dom 19.2.9+,
  postcss ≥ 8.5.23, axios ≥ 1.21.1, follow-redirects ≥ 1.16.3, express 4.22.3 / 5.2.1 with
  body-parser 1.20.9 / 2.4.0, qs ≥ 6.16.2, proxy-addr 2.0.8, multer 2.5.0, nodemailer ≥ 10.6.1,
  react-router 7.18.7, cross-spawn 7.1.2, Expo SDK 57 (with the decode-uri-component shim below),
  Vite 8.
- **xlsx**: never the npm package (stops at 0.18.5). Use
  `"xlsx": "https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz"` or a vendored copy of that tarball.
- **Expo apps**: `"decode-uri-component": "^0.5.1"`, `"minimatch": "^11.0.9"`,
  `"cross-spawn": "^7.1.2"`, `"expo-router": "$expo-router"` in overrides, plus `metro.config.js` and
  the `shims/decode-uri-component.js` file (copy from `embedded-apps/market-rate`).
- Create React App is deprecated and fails the audit: new apps use Vite or Next.js.

### Accepted exceptions

Only for an advisory that cannot be fixed yet, with a mitigation in place: add it to
`.vapt-allowlist.json` with `package`, `advisory` (GHSA id), `paths`, `reason`, `mitigation`,
`approvedBy` and `expires`. Expired entries stop being accepted automatically. The only current
entry is pdfjs-dist 3.11.174 in Payment Tracking and Expense (CVE-2024-4367, mitigated by
`isEvalSupported: false`), expiring 30 Jun 2027.

## 2. Code rules

Hard rules (the gate fails):

| Rule | Do this instead |
|---|---|
| No secrets in the repo: private keys, AWS keys, API keys, `.env` files | Amplify environment variables, the server's `.env` (not committed). `.env.example` is fine. Rotate anything that was committed. |
| No shell commands built from strings (`exec`/`execSync` with `${}` or `+`) | `execFileSync('git', ['log', '-1', '--', path])` or `spawn` with an argument array. |
| No `eval()` / `new Function()` on dynamic input | Parse data (JSON.parse); never execute it. |
| No request data in SQL text (`` `...${req.body.x}...` ``) | Bound parameters `$1, $2...`. Only constant identifiers (schema, column lists from code) may be interpolated. |
| pdf.js below 4.2.67 must call `getDocument({ ..., isEvalSupported: false })` | As in `payment-tracking/src/lib/pdfAttachment.ts`. |
| xlsx from npm, missing `package-lock.json` | See section 1. |

Review items (reported, not blocking): raw HTML from variables (`innerHTML`,
`document.write`, `dangerouslySetInnerHTML`) — escape `& < > " '` on every value, or sanitise with
DOMPurify.

If a hit is a genuine false positive, add on that line (or the line above):
`// vapt-ignore <rule-id>: <why it is safe>`. Reviewers should check every such comment.

## 3. Servers (Express)

- End the middleware chain with an error handler that returns a generic JSON message and keeps the
  status code (`400` bad JSON, `413` too large, `500` otherwise) — never Express's default HTML
  page, which shows stack traces and server paths when `NODE_ENV` is unset. See the end of
  `backend/server.js`.
- Set a body size limit on `express.json()`; validate every input; check the signed-in user's
  role on the server for every route, not only in the UI.
- Deploying to 172.17.2.21: back up `package.json`, `package-lock.json`, `node_modules` (and any file
  you replace) as `*.bak-<date>-<reason>`, run `npm ci --omit=dev`, `npm audit --omit=dev`,
  restart under PM2, check the health route. Note that `rate-auction-api` keeps auctions in memory:
  a restart clears them.

## 4. Front ends

- No source maps in production builds (CRA: `GENERATE_SOURCEMAP=false`; Vite: default off).
- Escape or sanitise anything rendered as HTML, including print previews.
- No API keys in front-end code; anything secret goes through a server.

## 5. Releasing to PRD

- PRD builds from `Emami_Apps_New` (remote `apps-new`) with its own history. Apply changes per file
  or by patch onto `apps-new/main`; never copy whole app folders from DEV (DEV has unreleased work).
- PRD already has some hardening DEV may lack (e.g. axios floor `^1.20.0`) — keep the stronger of
  the two.
- Build every changed app from the PRD tree before pushing, then run
  `node scripts/vapt-gate.js --changed apps-new/main`.

## When the gate blocks a deploy

1. Read the Amplify log: the VAPT report lists each ✗ item with what to do.
2. Fix it (section 1 or 2) and push again.
3. Only if production is down and the fix needs longer: an Amplify admin sets `VAPT_GATE=warn` in the
   app's environment variables, deploys, and **removes it again** right after. Tell the Security
   Team.
