# AsishAI scan — Emami_Apps_V6-20261216 (report generated 2026-12-16 08:44 UTC)

Response to the Executive Summary: 2 findings, both **Medium**, both "Vulnerable dependency": `semver` CVE-2026-137201 (GHSA-rfgr-cjwv-66j6, ReDoS in range parsing).
Status date: **2026-12-16**. **Both findings are fixed**, along with every other copy of the vulnerable versions in the repository. No finding is marked False Positive or Accepted risk.

## 1. Findings

| # | Location | In use | Fixed in |
|---|---|---|---|
| 1 | `embedded-apps/dispatch-tracker/package-lock.json` | semver 6.3.1 | 6.3.2 |
| 2 | `backend/package-lock.json` | semver 7.8.5 | 7.8.6 |

Vulnerable ranges: `< 5.7.3`, `>= 6.0.0 < 6.3.2`, `>= 7.0.0 < 7.8.6`.

## 2. Fix

The scanner listed two locations, but the same versions were in more lockfiles. Every `semver` entry in an affected range was moved to the patched release of the same line (6.x → **6.3.2**, 7.x → **7.8.6**), in DEV and PRD:

| Package folder | Entries fixed | Repo |
|---|---|---|
| `backend` (hub backend) | 1 | DEV + PRD |
| `embedded-apps/audit-capa/backend` | 1 | DEV + PRD |
| `embedded-apps/cascade-pricing` | 1 | DEV + PRD |
| `embedded-apps/dispatch-tracker` | 5 | DEV + PRD |
| `embedded-apps/market-rate` | 7 | DEV + PRD |
| `embedded-apps/mouldhealthcheck` | 4 | DEV + PRD |
| `embedded-apps/payment-tracking` | 1 | DEV + PRD |
| `embedded-apps/rate-auction/server` | 1 | DEV + PRD |
| `embedded-apps/timesheet/server` | 1 | DEV + PRD |
| `embedded-apps/expense` | 2 | DEV |
| `embedded-apps/trinetra` (build-time only) | 3 | DEV |
| `embedded-apps/non-ctc-expense` | 4 | PRD |

`semver` has no dependencies of its own, and every package that uses it asks for a caret range (`^6.3.1`, `^7.5.4`, …) that includes the patched version. So only the version, tarball URL and integrity hash of each entry changed. No other package moved.

## 3. Verification

- Scan of all tracked lockfiles (45 in DEV, 33 in PRD): **0** `semver` entries left in a vulnerable range.
- `npm audit` on each changed folder: `semver` no longer reported.
- Clean `npm ci` of the hub backend: `jsonwebtoken → semver@7.8.6`.
- Clean `npm ci` and web build (`expo export -p web`) of dispatch-tracker, the Expo app named in finding 1: installed tree has no vulnerable `semver`, all pages exported.
- VAPT gate (`scripts/vapt-gate.js`) passed on all changed folders.
