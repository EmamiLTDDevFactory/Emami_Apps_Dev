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
- [x] **Two more docs arrived from the backend team** (2026-12-17): `CAPEX_UI_GAP_REPORT_2026-12-17.md`
      and `CAPEX_UI_HANDOFF_2026-12-17.md` (Downloads folder) — an independent code audit confirming
      this session's `capexMeta.json` work is exactly correct against live DEV, and flagging
      `TargetDate` as a **live blocker**: DEV now refuses Submit on both Budget and CPE without it
      ("400 Target completion date is required"). Read these before anything else if picking this up
      fresh — they supersede guesswork on field names with values independently verified live.
- [x] `TargetDate` on Budget: type (`lib/entities.ts`), `BudgetDraft.targetDate`, create-form date
      input (`BudgetCreate.tsx`, with `min={todayIso()}`), validation (required + not in the past),
      payload (`'<date>T00:00:00'` literal, per the doc - NOT `toSapDate()`'s `/Date(ms)/` format),
      edit-mode population, Excel-import path (`draftFromParsed`, always '' - no Target Date column
      in the template, so an imported row's own form still blocks Submit until filled in), and display
      on `BudgetDetail.tsx`. Also fixed a second stale `v !== 'PROJECTS'` check in `BudgetCreate.tsx`
      (clearing the pool reference when switching type) that should have used `usesPoolReference`.
- [x] `TargetDate` on CPE: same, mirrored exactly - `CpeDraft.targetDate`, `CpeCreate.tsx` date input,
      `validateDraft`/`fieldErrors`, payload, `draftFromCpe` edit-mode population, display on
      `CpeDetail.tsx`. `todayIso()` moved to `lib/format.ts` as a shared utility (budget's `logic.ts`
      re-exports it so nothing else needed to change) so Budget and CPE share one definition of
      "today" instead of duplicating it.
      Tests: 4 new (budget) + 3 new (CPE) covering required/not-in-past/payload-format/round-trip;
      **26 + 35 = 61 tests in those two files, 214/214 across the whole suite.**
- [x] `AmtBlocked` displayed read-only on `BudgetDetail.tsx` for pool-type budgets (gap report #5) -
      done alongside TargetDate since it was a one-line addition in the same file/same spot.
- [x] **Re-checked gap report #6 (auto-COMMONPOOL notice) against the actual code - it's NOT missing.**
      `BudgetCreate.tsx`'s `capextypeChanged`/`finalCapextype` state (set after create/update, read
      back from SAP's response) already implements exactly this, just under a generic name the
      external code audit didn't think to search for. No action needed; flagging here so this isn't
      redone or doubted next time without checking first.
- [x] Types added to `lib/entities.ts` per the 2026-12-17 handoff's §2 table: `CPE.Classification`,
      `CPE.Department` (both optional, same "may be absent on an old response" convention as Budget's
      own Classification/Department), `DoaRule.Doctype`, and new `ReportData`/`AdminData` interfaces.
      `CPE.TargetDate` added as part of the TargetDate work above. **Types only** - no screen reads or
      sends any of these five yet except TargetDate.
- [x] CPE side of §1.6: added `cpeFieldsEditable(budgetCapexType)` (true for COMMONPOOL/ADDITIONAL/
      PROJECTS) to `components/cpe/logic.ts`; `CpeDraft.classification`/`department`; `applyBudget` in
      `CpeCreate.tsx` now also prefills them from the budget; the form renders Capex type/Category/
      Classification/Department as editable `Select`s (reusing `useBudgetOptions()`, the same
      value-help hook Budget already had) when `cpeFieldsEditable` is true, read-only `Input`s
      otherwise - unchanged from before. Added to `buildCpePayload` and `draftFromCpe`. Tests: 2 new
      (`cpeFieldsEditable` true/false cases, payload Classification/Department) + round-trip assertion
      added to the existing `draftFromCpe` test.
- [x] Vendor creation link (§1.7): `config.VENDOR_CREATE_URL` is already loaded globally by
      `useSession()` (no new data-loading code needed) - added a conditional link next to "+ Add
      vendor quote" on `CpeCreate.tsx`'s Vendor Comparison card, hidden entirely when the config row
      is empty/unset.
- [x] All 7 new function imports, frontend wiring:
      - `BulkApproveDocument`: replaced the old `runBudgetBulk` one-at-a-time loop in
        `app/approvals/page.tsx` with a single batch call (CPE's own `BulkApprove` already did this
        correctly). Updated the confirm dialog's copy to match (no longer "stops at the first
        failure" - each document is independent now). Left `runBudgetBulk` and its test in
        `components/approvals/logic.ts`/`tests/approvals-logic.test.ts` in place but unused, rather
        than deleting a working, tested function as a side effect of this change.
      - `RollbackDocument`/`RollbackCPE`: new `components/approvals/RollbackDialog.tsx` (target-level
        select built from the real approval chain via new `rollbackLevelOptions()` + mandatory
        comment), wired onto both `BudgetApproval.tsx` and `CpeApproval.tsx` next to the existing
        Approve/Reject decision bar. CPE uses its own dedicated `RollbackCPE` action, not
        `RollbackDocument` + `DocType='CPE'` - the handoff doc lists them as two separate function
        imports, not one generic one covering both.
      - `CancelDocument`: new `components/admin/CancelDocumentDialog.tsx` (reason mandatory), wired on
        both `BudgetDetail.tsx` and `CpeDetail.tsx` - visible to the document's own initiator only
        while it's a DRAFT (compares `SubmittedBy`/`CreatedBy` to the signed-in email), or to an admin
        (`s.hubAdmin` - the Emami Apps "Admin role for this app" grant the backend's own `needAdmin()`
        checks, not SAP's own `IsAdmin` flag which means something different elsewhere in this app) on
        anything not already CANCELLED.
      - `ChangeBudgetValue`: new `components/admin/ChangeBudgetValueDialog.tsx` (new amount + reason,
        both validated client-side before the call), wired on `BudgetDetail.tsx` only, admin + APPROVED
        budgets only.
      - `AdminEditDocument`: new `components/admin/AdminEditDocumentDialog.tsx`, one shared component
        for both doc types (shows BUD-only or CPE-only fields based on a `docType` prop), only sends
        JSON keys that actually changed from their starting value (per the doc's "only filled JSON
        fields change"), wired on both detail screens, admin-only.
      - `UploadCommonPool`: new `components/admin/CommonPoolUploadCard.tsx` + pure
        `components/admin/commonPoolLogic.ts` (Excel template download/parse, mirrors
        `components/budget/logic.ts`'s own Excel pattern exactly, including reusing its `guardRow`
        formula-injection guard), added to the Maintenance page (`app/admin/doa/page.tsx`). Shows
        SAP's own per-row result message as is.
      5 new tests (`rollbackLevelOptions` x2, `common-pool-logic.test.ts` x5 across template/parse/
      upload-JSON-building) on top of everything already covered by existing tests for the screens
      these were added to.
- [x] The three reports (handoff §4), all on `ReportDataSet` via new `components/reports/reportData.ts`
      (`fetchCjnReport`/`fetchCpeReport`/`fetchScorecard`, always with a `$filter` per the doc's own
      examples; a plain `JSON.parse` of the `Json` column, typed by new `CjnReport`/`CpeReport`/
      `ScorecardReport` interfaces local to that file - these are ad-hoc JSON shapes, not real OData
      entity properties, so they don't belong in `lib/entities.ts`):
      - **CJN print**: new route `app/reports/cjn/?id=<budgetId>` (`components/reports/CjnPrint.tsx`).
        Title, header fields, amount (₹ + lakh + words), EBITDA impact, payback, brief description,
        justification, target completion date, approvals table. "Target Date of Order Placement" and
        "Other Remarks" are left out entirely (not shown blank) - the doc says they're not held
        anywhere in SAP. Linked from `BudgetDetail.tsx` ("Print Justification Note").
      - **CPE sanction print**: new route `app/reports/cpe/?id=<cpeId>` (`components/reports/CpePrint.tsx`).
        Same pattern; proposed-expenditure table (Capital/Revenue="N/A"/Total); "Project Start-up
        Date" and "EPCG" shown as "N/A" (not left out) since the doc describes a fixed printed field
        for them, unlike CJN's two hidden-entirely fields. Linked from `CpeDetail.tsx` ("Print
        Sanction Form").
      - **Scorecard**: new `components/reports/ScorecardCard.tsx`, added to the existing
        `components/reports/Reports.tsx` (the old report catalogue screen the gap report found - not
        replaced, this is a new card on the same page). Fiscal year + calendar month (1-12,
        independent of fiscal year numbering per the doc's own "Jan 2027 is FiscalYear 2026, Month 1"
        example) pickers, a unit table + total row, "Export to Excel" building the .xlsx client-side
        with the `xlsx` library (same one Budget's own Excel template/upload already uses).
      - Both print pages reuse the existing `.no-print` CSS class (`components/Shell.tsx` already
        hides the sidebar/header on `window.print()` for the Budget/CPE detail screens' own existing
        Print button) rather than needing any new print-layout plumbing.
      - New `printDate()` in `reportData.ts`: the report JSON's own `"YYYY-MM-DD"` strings reformatted
        to `DD-MMM-YYYY` per the doc's §4.4 ("format dates as DD-MMM-YYYY on paper") - a plain
        reformat, NOT `parseSapDate`/`toSapDate`, since these are JSON strings SAP already built for
        print, not the OData wire `/Date(ms)/` format every other date field in this app uses.
      - 2 new tests (`printDate`, valid + unrecognised/blank cases).
      **This was the last item on the handoff's checklist - nothing from the doc or the gap report is
      left unbuilt**, except the three items explicitly flagged as out of scope for the UI (QA/PRD
      config rows not transported, the two SAP-side fields with no data to show, the IO/PR/PO push
      that can't be tested on DEV).

## Everything from the handoff doc and gap report is now built

Total this session: 36 files changed/added across three commits, 225/225 tests passing, `npx tsc
--noEmit` clean, VAPT gate passed on every commit. **Not yet done, deliberately, pending explicit
confirmation**: deploying `backend/capex.js`/`backend/capexMeta.json` to the live server process (the
code is pushed to the dev repo; the live Node process behind the CAPEX Portal still runs the old
version until it's redeployed and restarted there, same two-step pattern as every other app in this
project - git push updates the repo, a separate manual step updates the running server).

## For a fresh Claude (or continuation) picking this up

1. Read the handoff doc (path above) in full — it's the spec.
2. Read the Status section above - if every item is checked, the UI work is done; check the section
   just above this one for what's still pending before anything is actually *live*.
3. Don't re-verify `$metadata` reachability or re-litigate the token-budget decision — both already settled
   above. Do re-check a live read (real user email) before trusting an exact field spelling if something
   behaves oddly.
4. Update the Status checklist in the same commit as the code change it describes — keep this file in sync
   or the next session repeats work or misses a gap.
