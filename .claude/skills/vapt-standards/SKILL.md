---
name: vapt-standards
description: VAPT security standards for the Emami Apps repos (DEV Emami_Apps_Dev and PRD Emami_Apps_New). Use BEFORE any git commit or push to origin or apps-new, when adding or upgrading npm dependencies, when writing server/API, SQL, shell, HTML-rendering or PDF/Excel code, when releasing to PRD, or when a build fails with "VAPT gate FAILED".
---

# VAPT standards (Emami Apps)

Every push to DEV (`origin`, Emami_Apps_Dev) or PRD (`apps-new`, Emami_Apps_New) must pass the VAPT
gate. The full standard is in `docs/VAPT_STANDARDS.md` — read it the first time this skill loads in a
session. The gate also runs in the Amplify build (it will not deploy a failing app), in GitHub
Actions and in the git pre-push hook, so skipping it only moves the failure later.

## Before every commit/push

1. Run the gate on what you are about to push:
   - DEV: `node scripts/vapt-gate.js --changed origin/main`
   - PRD: `node scripts/vapt-gate.js --changed apps-new/main` (from the PRD worktree)
   - New/changed package folder: `node scripts/vapt-gate.js --dirs <folder>`
2. Any ✗ line = fix it before pushing. Do not push a failing gate, do not use `--no-verify`, and do
   not set `VAPT_GATE=warn` or `VAPT_AUDIT=off` yourself. Those are for an Amplify admin in an outage.
3. Report the gate result to the user: passed, or what failed and what you changed.
4. If the hook is not enabled in this clone (`git config core.hooksPath` is empty), mention that
   `npm install` at the repo root (or `git config core.hooksPath .githooks`) turns it on.

## Fixing dependency findings (no behaviour change allowed)

- Patch within the current release line first (Next 15.5.29 — not 16; Express 4.22.3 / 5.2.1;
  react-router 7.18.7; Expo SDK 57). Never take a scanner "fix version" lower than what is installed.
- One transitive package: an `overrides` entry, or hand-edit just that package's lock entry
  (`version`, `resolved`, `integrity` from `npm view <pkg>@<v> dist.integrity dist.tarball`).
  NEVER `npm install --package-lock-only --legacy-peer-deps` — it prunes Babel presets/Metro.
- Install like the build does: `npm install --legacy-peer-deps` in embedded apps, plain
  `npm install` in hub-next. Use a private `--cache` dir if several installs run in parallel.
- xlsx only from `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`.
- Expo apps: overrides `decode-uri-component ^0.5.1`, `minimatch ^11.0.9`, `cross-spawn ^7.1.2`,
  `expo-router "$expo-router"`, plus `metro.config.js` + `shims/decode-uri-component.js` (copy from
  `embedded-apps/market-rate`).
- Major upgrades (Next 14→15, Expo, CRA→Vite): build the old and new versions and compare every
  page (route, visible text, console errors, navigation incl. Back/reload) before keeping it. Tell
  the user about any difference instead of deciding silently.
- Cannot fix yet and mitigated → `.vapt-allowlist.json` entry (reason, mitigation, approvedBy,
  expires) — only with the user's agreement.

## Code you write

- Shell: `execFileSync(cmd, [args])` / `spawn` with an argument array — never a command string.
- SQL: bound parameters for every value; interpolate only constant identifiers from code.
- HTML: escape `& < > " '` on every value (print previews included) or DOMPurify; no
  `dangerouslySetInnerHTML` with unsanitised data.
- No `eval` / `new Function` on data. No secrets in code or committed `.env` files.
- pdf.js: use >= 4.2.67 (CVE-2024-4367). payment-tracking is on 4.10.38 with the worker self-hosted as
  `public/pdf.worker.min.mjs` (ES module; re-copy it from `node_modules/pdfjs-dist/legacy/build/` on every
  upgrade, and the server must serve `.mjs` as `text/javascript`). Keep `isEvalSupported: false`.
- Dynamic SQL identifiers (column lists in INSERT/UPDATE, `ALTER ... ${col}`): validate with
  `/^[A-Za-z_][A-Za-z0-9_]*$/` (see `q()` in `backend/changeControl.js`, `devTracker.js`), quote-escape
  anything put into DDL lists (`sqlList`), and bind `LIMIT`/`OFFSET` as parameters.
- Randomness for ids/tokens: `crypto.randomUUID` / `crypto.getRandomValues` — never `Math.random`, not
  even in a fallback.
- Express: keep the final generic-JSON error handler (end of `backend/server.js`), body size limits,
  server-side role checks.

## PRD releases

PRD (`apps-new`) has its own history: apply per-file changes onto `apps-new/main` in a scratch
worktree, keep PRD's stronger settings where they differ (e.g. axios `^1.20.0`), build every changed
app there, run the gate with `--changed apps-new/main`, then push only when the user asked for PRD.

## Handling an AsishAI report (lessons from the Dec 2026 revalidation, 77 findings)

Triage before fixing: roughly 60 of 77 were false positives. Open each cited line and decide **Fixed**,
**False Positive** (with a one-line reason) or **Accepted risk** (build-time only / no fix available).
Reply document: `docs/VAPT_Revalidation_Dec2026_False_Positives.md` (+ PDF) is the template.

- **"Potential SQL injection" on template literals** is a false positive when every value is a `$n`
  parameter and only code-owned constants/allow-listed identifiers are interpolated. Still harden the
  pattern (identifier regex, bound LIMIT) so the scanner stops flagging it.
- **"Dynamic code execution"** also matches the word `eval` in strings, JSON prose and our own
  `scripts/vapt-gate.js` rule text — check there is an actual call.
- **innerHTML / document.write**: confirm each interpolated value goes through `esc()`/`escapeHtml()` or
  is static config before marking False Positive.
- **SHA-1/MD5**: only change it when it protects something. If the hash is stored and used as a key
  (e.g. `cost_watch.run_snapshot.params_hash`), changing it orphans stored data — leave it and explain.
- **xlsx 0.20.3 from cdn.sheetjs.com is the patched build**; the advisory DB tracks the old npm copy
  (0.18.5), so it stays flagged → False Positive.
- **vitest 3 → 4 pulls vite 8** (clears tinypool/vite/@vitest/mocker findings). With Vite 8 add
  `oxc: { jsx: { runtime: 'automatic' } }` to `vitest.config.ts` if tsconfig has `jsx: preserve`, or
  `.tsx` tests fail to parse.
- **Build-time transitives** (e.g. `postcss-selector-parser` under Tailwind 3) are Accepted risk until the
  parent is upgraded; do not force-override a major.
- **PRD diverges from DEV**: PRD files (e.g. `backend/*.js` using `verifiedHubEmail` from `sessionAuth`,
  self-hosted pdf worker) differ. Cherry-pick into the PRD worktree, resolve toward PRD's version, and
  deploy to the server from the PRD worktree — never copy DEV files over prod. Hash the server file
  against `apps-new/main` first; if they match, the deploy is exactly your diff.
- **Backend deploy** (172.17.2.21, VPN): back up each file as `<file>.bak-vapt-dec`, `scp`, `node --check`,
  `pm2 restart emami-hub-backend-dev`, verify start-up logs and a 401 from the public URL, then prod.
- Backend test suite has 3 known failing mm-mdm tests (Dec 2026) — compare against a stash before
  blaming your change.
