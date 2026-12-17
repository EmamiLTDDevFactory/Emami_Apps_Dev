# CJN/CPE redesign — progress log

Source spec: `C:\Users\Lenovo\Downloads\CAPEX_UI_Handoff_CJN_CPE_Redesign.md` (read this first, in full — this
file only tracks status and architecture notes, it does not repeat the spec).

Repo: `Emami_Apps_Dev` (push target: `origin` remote in a clone, or `emami-apps-dev` remote from the main
checkout — see the main repo's own remote setup). App: `embedded-apps/capex-portal` (Next.js, static export).
Shared backend: `backend/capex.js` + `backend/capexSap.js` (Express, mounted in the hub backend, NOT inside
capex-portal itself).

## Architecture (read this before writing any code)

The backend is a **thin generic SAP passthrough** — this massively shrinks the real scope of this task:

- `backend/capexSap.js` exports generic `read()`, `write()`, `callFunction()`. There are NO per-action
  wrapper functions to write for new actions.
- `backend/capex.js` exposes three generic HTTP routes:
  - `GET /odata/<Set>[(key)][/Nav]` — any entity set in `sap.SETS`.
  - `POST /fn/<Name>` — any function import in `sap.FUNCTIONS`.
  - `POST/PUT /entity/<Set>[(key)]` — any entity set in `sap.SETS`.
- **The single source of truth for what's callable is `backend/capexMeta.json`** (`sets: string[]`,
  `functions: {Name: {method, params: {ParamName: EdmType}}}`). A mirror copy lives at
  `embedded-apps/capex-portal/docs/capexMeta.json` for reference — **keep both in sync, backend/ is the one
  that's actually `require()`d at runtime.**
- Admin-only function names are gated in `backend/capex.js`'s `ADMIN_FUNCTIONS` Set (route layer, in addition
  to SAP's own `zcpxadm` check). Admin-only entity sets are in `ADMIN_SETS`.
- `capexMeta.json`'s `sets` array is just a **name whitelist**, it does NOT carry property lists — so a new
  *property* on an existing set (`Budget.TargetDate`, `CPE.Classification`, etc.) needs **no backend change
  at all**, only frontend code that reads/sends that field name. Only brand-new entity SETS (`ReportDataSet`)
  and brand-new FUNCTION names need a `capexMeta.json` edit.
- **Conclusion: adding a new function import or entity set to the backend is a JSON edit (+ the admin-gate
  Set if needed), not new backend code.** The real work for this redesign is almost entirely frontend
  (screens, fields, validation) plus this one metadata file.

## $metadata is NOT reachable from outside SAP's network

Confirmed live (2026-12-17): `GET .../ZCAPEX_PORTAL_SRV/$metadata` through the public Azure gateway
(`CAPEX_SAP_ODATA_BASE`) returns a 400 — `"System query options '$expand,$filter,...' are not allowed in
the requested URI"` — both with and without the identity query params (`zcpxmail`/`zcpxkey`). This is not an
auth issue, the gateway/SAP Gateway combination just doesn't serve `$metadata` over this route. Plain entity
GETs with `$format=json` work fine through the same gateway — it's specifically `$metadata` that fails.

The existing `docs/metadata.live.xml` (dated 2026-11-30, now **stale** — has none of this redesign's new
fields/entities/functions) was presumably pulled through an internal-network path (VPN or the UI5 dev proxy
against the real SAP host) in the earlier Fiori attempt. No such internal access from here.

**User explicitly chose (2026-12-17, token-budget tradeoff) to proceed WITHOUT live field-name
verification.** The new field names are trusted from the handoff doc as written. If anything behaves oddly
(a write rejected, a field silently missing from a response), check the exact spelling against a live read
first (real user email, `$top=1` on the relevant set) — that's the most likely root cause given it's
unverified. **Do NOT call any of the 7 new function imports just to "test" them** — they mutate real
records and the handoff doc says they've never been run end to end.

## IMPORTANT: a prior session already did part of this (same transport EDSK9B0F51)

Discovered 2026-12-17 by reading the code, not told by the user up front — **check this section before
assuming anything is unstarted.** `components/budget/logic.ts` and `lib/entities.ts` carry comments dated
2026-12-16 for transport `EDSK9B0F51` — the exact transport this handoff doc cites. Whoever did that work
hand-edited `lib/entities.ts` directly (its header says "generated from metadata.live.xml, do not edit by
hand", but it has fields that file doesn't — same `$metadata`-unreachable situation this session hit,
presumably solved the same way: trust the handoff doc). **Follow that same precedent for anything new.**

Already done (budget side only) before this session started:
- `BudgetItem`/item grid removed; one budget = one row, one amount (handoff §1.1).
- `Capextype` dropdown infra, `RefBudgetid` pool reference + validation (required when `PROJECTS`) +
  payload wiring (handoff §1.2/§1.3).
- `CarryFwd` checkbox + payload (handoff §1.4).
- `CfFromBudgetid`/`CfToBudgetid` carry-forward trail, shown as links on `BudgetDetail.tsx` (handoff §1.4).
- `Classification`/`Department` on Budget (type + create form + optional-until-configured validation) —
  budget side of handoff §1.6 only.
- `AmtBlocked` is typed on `Budget` (`lib/entities.ts`) but was not displayed anywhere yet.

## Status (this session, in order)

- [x] Read the handoff doc in full; surveyed the existing architecture (see above sections).
- [x] Confirmed `$metadata` is unreachable from here; user chose to proceed without live verification.
- [x] Backend: added `ReportDataSet` to `capexMeta.json` `sets` (both copies); added all 7 new function
      imports to `functions` (all `Edm.String` params per the handoff doc, method POST); added
      `UploadCommonPool`/`ChangeBudgetValue`/`AdminEditDocument` to `capex.js`'s `ADMIN_FUNCTIONS`.
      `node --check` + `require()` clean on both files.
- [x] **Bug found & fixed**: `isProjectsType()` in `components/budget/logic.ts` only matched `'PROJECTS'`,
      so `ADDITIONAL` budgets got none of the pool-reference validation/payload logic despite the handoff
      doc stating `ADDITIONAL` "behaves exactly like PROJECTS" (§1.2). Renamed to `usesPoolReference()`,
      now matches both types. Updated: the caller in `BudgetCreate.tsx`, doc comments on `BudgetDraft`,
      `validateDraft`'s error text (now "...for a Projects or Additional budget."), `buildBudgetPayload`'s
      comment, and `tests/budget-logic.test.ts` (added an `ADDITIONAL` case to both the `usesPoolReference`
      unit test and a new "Additional type without a reference budget is rejected too" test, mirroring the
      existing Projects one). `npx vitest run tests/budget-logic.test.ts`: **24/24 passed.**
      `npx tsc --noEmit`: clean across the whole app.
- [ ] `TargetDate` on Budget: type, create-form field, mandatory-on-submit validation (not empty, not in
      the past), payload wiring. **Not started.**
- [ ] `TargetDate` on CPE: same, CPE side. **Not started.**
- [ ] `AmtBlocked` displayed read-only on `BudgetDetail.tsx` for pool-type budgets. **Not started.**
- [ ] Auto-COMMONPOOL notice on budget create/edit (§1.2 — "the UI only shows the result"). **Not started.**
- [ ] CPE side of §1.6: `Classification`/`Department` added to the `CPE` interface; all four fields
      (`Capextype`/`Category`/`Classification`/`Department`) editable on the CPE form under
      COMMONPOOL/ADDITIONAL/PROJECTS budgets, read-only under BUDGETED. **Not started.**
- [ ] Vendor creation link (§1.7, `VENDOR_CREATE_URL` via `ConfigSet`). **Not started.**
- [ ] All 7 new function imports: frontend wiring (bulk-select + Bulk Approve on the approval inbox;
      Rollback dialogs with mandatory comment; Cancel/Admin-edit/Change-value on document detail for
      admins; Common Pool upload admin page). Backend side is done (see above). **Not started.**
- [ ] `ReportDataSet` + the `ReportData` TypeScript type, and all three reports (CJN print, CPE sanction
      print, scorecard + Excel export) — handoff §4. **Not started.**

## For a fresh Claude (or continuation) picking this up

1. Read the handoff doc (path above) in full — it's the spec.
2. Read the Status section above — only the unchecked items are left.
3. Don't re-verify `$metadata` reachability or re-litigate the token-budget decision — both already settled
   above. Do re-check a live read (real user email) before trusting an exact field spelling if something
   behaves oddly.
4. Update the Status checklist in the same commit as the code change it describes — keep this file in sync
   or the next session repeats work or misses a gap.
