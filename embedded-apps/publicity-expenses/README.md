# Marketing Spend Analysis (formerly Publicity Expenses)

> Display name changed on 2026-12-07 from "Publicity Expenses" (briefly "Marketing Spend Analytics") to **Marketing Spend Analysis**. Technical names are unchanged: folder `embedded-apps/publicity-expenses`, route `/apps/publicity-expenses`, API `/api/me/publicity-expenses`, the Manage Access grant key and the SAP objects `ZC_ATLBTL_*`.

ATL / BTL advertisement expenses MIS for Emami on the SAP CDS views from
`Publicity MIS Automation/AMDP and ABAP CDS Views` (`ZC_ATLBTL_EXP_SUMMARY`, `ZC_ATLBTL_EXP_DETAIL`), with A&P dashboards,
and net sales value from `ZC_ATLBTL_NSV` / `ZC_ATLBTL_NSV_DETAIL` (folder `NSV`) for A&P as a % of net sales.

- Frontend: this folder. Next.js 14 static export at `/apps/publicity-expenses`, Tailwind with the hub palette (the same
  look as Samadhan: `src/components/ui.tsx` is a copy of Samadhan's), lucide icons, SVG / CSS charts (no chart library).
- Backend: `backend/publicityExpenses/`, mounted at `/api/me/publicity-expenses` (rides the existing nginx `/api/me` rule).
  It reads SAP server side; the browser never sees SAP or its credentials. Read-only.
- Access: hub session (Bearer JWT) + a **Publicity Expenses** grant in Admin Center → Manage Access.

## Screens

| Screen | What it shows |
|---|---|
| Overview | Total A&P (GR Total LR) and MIS spend YTD with YoY, ATL : BTL ratio and its shift, budget utilisation (CY / RB YTD), month spend vs same month PY, full-year run-rate vs RB FY, monthly CY vs PY trend, header groups, top 10 brands, watch list; a row of net sales tiles below the spend tiles (NSV with growth, A&P % of NSV with the change in pp, A&P growth vs NSV growth) |
| MIS report | The summary layout of the sheet (RB FY, RB YTD, OB FY, OB YTD, CY HO, CY Units, CY Total, PY Total per header group, GR Total MIS, DSR, GR Total LR); click a group heading (or "All G/L columns") for the drill-down layout's G/L columns; click **any** figure - a report row, a sub-total (brand, range, category), the grand total, GR Total MIS / LR - for the drill-down (below); compact layout with **Variance (CY - PY)** and **% Var** per header group and GR Total MIS / LR: a chip with a direction icon and RAG colour (red = more than 10 % above PY, amber = up to 10 % above, green = lower or the same, blue **New** = no spend in PY at all, counted as +100 %; **Stopped** = spend in PY, none now, -100 %), legend above the grid, Excel adds the status in words; Excel export; **Show NSV** (off by default, so the agreed layout is unchanged) adds NSV CY / PY, NSV growth, A&P % of NSV CY / PY and the change in pp after GR Total LR - NSV figures drill to their sales lines |
| Spend vs sales | Net sales next to the spend (see *Net sales value* below): NSV, A&P % of NSV, ATL and BTL % of NSV, working media % of NSV, A&P growth vs NSV growth, incremental A&P ratio, rolling 12-month A&P %, full-year NSV run-rate and the A&P % the RB implies on it; NSV and A&P % by month; a quadrant (NSV growth vs A&P % NSV, dot size = NSV) and share of A&P vs share of NSV by category / family / brand / report row; an effectiveness table with the investment index and Excel export; NSV by channel and sales org; mapped vs unallocated sales with the reasons |
| Brands | Category / brand family / brand: share of spend and its shift (pp), YoY, Pareto (how many brands make 80 %), top-5 share, ATL : BTL mix per brand, RB used |
| Media mix | ATL media split (TV, digital, print, radio, cinema, sponsorship) and digital share of ATL, BTL activity split (free issue & sampling, visibility, consumer & trade promotion, e-commerce, research), mix shift vs PY, top G/L accounts |
| Budget vs actual | OB / RB, utilisation, OB → RB revision, projected full year vs RB FY, PY RB (year n-1, same periods) with budget growth and PY utilisation, over-running and under-utilised brands |
| Cost centres | HO vs Units, cost-centre type, mapping rule, top cost centres, segments, non-brand and unmapped spend, excluded by rule, G/L = report + excluded |
| Settings (Admin) | Exclusion rules, budget upload (OB / RB versions), mapping overrides, **product access** (product-wise authorization, add user), audit log - see below |

## Settings (Manage Access role Admin; role User only views)

Stored in Postgres schema `publicity_expenses` (created on first use, additive only): `exclusion_rule`, `budget_version`,
`budget_line`, `setting`, `audit`. Every change applies to every user at once and is written to the audit log.

- **Exclusion rules** - take items out of the report: G/L account, cost centre, segment, cost-centre type (KOSAR),
  company code, product group, mapping rule.
  - Values are **picked from the CDS / AMDP results** of the selected period (multi-select with search, names, CY / PY
    amounts, "already excluded by rule #"); an optional **pattern** (range `508000-508099`, wildcard `EH19*`, lists) catches
    codes that come later. Picked values are exact - never read as a range.
  - Each rule has a **reason** (shown in the report banner) and an **effective period**: it applies to reports whose
    selected period lies in [from, to] and then removes the item from CY and PY alike (like-for-like), on every screen,
    the drill-down, the trend and the reconciliation. A line matched by two rules counts once (first rule).
  - **Impact preview** before saving; rules can be switched off, edited, deleted, uploaded / exported in Excel.
  - Every screen shows what the rules remove; **Show without** displays the report without them (URL `x=0`).
  - G/L rules act on the summary; cost-centre / profit-centre / type / mapping-rule rules use the detail view and are
    subtracted at the summary grain, so G/L = report + excluded always holds (checked on the Cost centres screen).
- **Budget upload** - OB and RB per reporting row x report header (x site, optional), annual or by month (else
  straight-line). Template prefilled with every report line, PY / CY actuals for reference and the active version (for
  round-trip edits); the file is checked first (dry run: unknown headers, months not adding up, duplicates, negatives,
  unknown keys as warnings, totals vs the active version), then saved as a **new version**; earlier versions can be made
  active again (rollback) or switched off (back to mock / SAP). Budget lines show as budget-only rows, so a budget
  appears even where nothing has been spent yet. Exclusions do not change budgets.
- **Fiscal year column and PY budget (added 2026-12-16)** - the template's first column is *Fiscal year* (e.g. 2026 =
  FY'27, April 2026 - March 2027; "2026-27", "FY 2026-27" and "FY'27" are read too; blank = the selected year). *Years
  in template* = the selected year, or the year before + the selected year: each prefilled with the active version of
  that year, so budgets uploaded earlier come back with their year (the version download carries the year as well).
  One file may hold up to 3 years; each year is checked and saved as its own version (audit `budget.upload` per year,
  with the years of the file); a year with no amounts is not saved and its active budget stays. The screens always use
  the active (latest, unless rolled back) version of each year. **PY budget** = the active upload of fiscal year n-1
  for the same periods, worked out by the server from its months (`PYOBAnnualAmount`, `PYRBAnnualAmount`,
  `PYOBYTDAmount`, `PYRBYTDAmount`): nobody types a PY YTD. Until year n-1 is uploaded the PY budget is **dummy**
  (seeded from the PY spend; `meta.pyBudget = 'mock'`) and Budget vs actual says so (user decision 2026-12-16).
  Budget vs actual shows *PY RB* (same periods), *Budget growth* and PY utilisation. Existing data needed no change:
  every stored version already carries its fiscal year (dev, checked 2026-12-16: OB FY'27 v1, 146 lines, active).
- **Simple budget template (added 2026-12-21, user request: the code-based template was too hard for the teams)** - the
  main budget upload. Users' file: *Start here* (fiscal year, OB / RB) + one sheet per budget head as the teams keep it
  today - ATL, BTL Research, BTL Others, Visibility MT, Visibility E-com, Model, Creative - brand names down, Apr - Mar
  across, **Rs crore** (the teams' unit; the server converts with `unit = crore`, every screen and the MIS report stay
  in lakh). No codes, no in-between total rows (NR RANGE, OTC Total ...), no H1 / H2 / TOTAL / UPTO / PY columns.
  Sheets map to report headers: ATL -> ATL; BTL Research, BTL Others, Visibility MT, Visibility E-com -> BTL; Model ->
  Modelling; Creative -> Creative. Brand names become report rows through the **brand-name list** IT keeps (setting
  `budgetBrands`: name, reporting key or *total row*, sheets; IT file down / up under Settings > Budget > *IT / advanced*;
  `GET / PUT /budget/brands`, audit `budget.brands.save`). A brand name with no key is **not loaded**: the check lists it
  with its amount in crore and an admin links it there once (added to the list with its sheet). Each line keeps its
  sheet and brand name (`labels.sheet / name`, part of the line identity), so BTL Research and BTL Others of the same
  brand are two lines added up on the screens, and the template download (`GET /budget/simple`) gives the teams their
  own sheets back, filled. **One team may upload only its sheet**: the other sheets of the active version are kept and
  a new version is made (said in the check). Code: `backend/publicityExpenses/budgetSimple.js`,
  `src/components/settings/BudgetSimple.tsx`; tests `tests/budgetSimple.test.js`, e2e *simple budget*. The code-based
  template (reporting key x header) is still there under *IT / advanced*. Files for the teams and IT (FY 2026-27 OB,
  filled from the teams' files of 21-Dec-2026) are in the *Budget manual template* folder of the project share.
- **Budget upload, 2026-12-22 (user decisions)** - negative amounts in the teams' file are made **positive** (absolute) on
  upload and listed in the check (audit `budget.upload` counts them). Admins keep the brand-name list **on screen**
  (*Edit on screen*: find, link to an SAP product, *New product - not in SAP yet*, *Total row*, sheets, add, remove) - no
  Excel and no IT change needed for a new product. A new product gets key `NEW-<NAME>` and loads as its own budget
  row (category *NEW PRODUCTS (not in SAP yet)*). When SAP has it, the admin picks the SAP product; the save shows
  which active budgets carry the old link and moves them (a new version each, audit `budget.relink`, roll-back as any
  version). The link list offers SAP rows with postings this year or last year. Step-by-step guide for the teams:
  *Budget upload - step-by-step guide.pdf* in the *Budget manual template* folder.
- **Film sheet (user 2026-12-24)** - the simple template has a Film sheet (after ATL): Film = report header FILM PROD,
  the existing MIS column. Read also when spelt "Flim" / "Film Prod". The PL sheet of the function's file (business-level
  DSR / IMD figures, not by brand) is not read - pending the user's decision.
- **Budget in force = latest version (user decision 2026-12-22)** - RB is the revised budget that replaces OB as a whole,
  like versioning. Per fiscal year the server decides once (`effectiveBudget` / `basisOf` in budget.js, called at the
  end of `reportRows`): the year has an active RB upload (or, on SAP / mock budget, any RB amount) -> RB everywhere, a
  row the RB leaves at zero stays zero; else OB. The RB fields carry the budget in force (annual, YTD, deviation; PY
  the same for year n-1), the OB fields keep the opening budget as loaded, `meta.budgetBasis = { cy, py }`. Screens
  show one budget only, labelled RB or OB as in force (MIS report: no OB columns; Budget vs actual: no OB column, card
  *Budget in force* instead of the OB -> RB revision). The first RB of a year starts from the OB: a simple-template RB
  upload keeps the other sheets of the active OB, and both templates (simple and code-based) of RB come filled with
  the OB until an RB exists. Total Generics / Total Ethical Existing are total rows (user decision 2026-12-22).
- **Mappings** - spend class (ATL / BTL / other) and GR Total MIS membership of each header group, a group for report
  headers SAP sends that the app does not know, and the media / activity bucket of any G/L.
- **Product access** - which products each user sees, and adding a person to the app (see *Product access* below).
- **Audit log** - who changed what, when.

## Filters (one row above every screen, kept in the URL)

Fiscal year and unit (₹ lakh default, crore, rupees) pick one value; every other filter picks any number of values.
The unit applies everywhere - tables, KPI tiles, notes and exports, spend and net sales alike (since 2026-12-14 the tiles no
longer switch to crore by themselves: NSV shows in ₹ lakh like the spend):

- **Periods** (`pp=1-8`, `pp=4-6,9`): tick any periods of the fiscal year, or a quick pick (this period, YTD, last
  closed, Q1-Q4, full year). Figures are the picked periods **added up**, against the same periods of the previous year;
  P01..Pn is the MIS YTD. The app opens on **YTD up to the previous period** (P01..Pn-1, the last closed month; in
  April the whole previous fiscal year; one SAP read). SAP is read as few times as
  possible (`backend/publicityExpenses/selection.js`): a run P01..Pn is one read (YTD n), a run Pa..Pb is YTD b - YTD a-1,
  a single period is that period's amount - so a YTD always equals SAP's own YTD. Since the SAP change of 2026-11-26 the
  views also carry each period alone (`CYP01Amount`..`CYP12Amount`, `PYP01Amount`..`PYP12Amount`): then **one read of
  P12 per fiscal year** serves every period selection, the monthly trend and the drill-down period columns (YTD n =
  P01 + .. + Pn, exactly SAP's YTD). The server notices the fields in SAP's answers by itself and falls back to the reads
  above without them (`PUBEXP_SAP_MONTHS=off` forces the fall-back; `/health` shows `monthFields`). Budget "YTD" = the budget of the
  picked months; projections = average of the picked periods x 12. Exclusion rules in force for the latest picked
  period apply. Links from before (`p=7`) still open as YTD up to P07.
- **Company codes** (`cc=1000|EM01`, `cc=all`): default **1000 + EM01** (with YTD up to the previous period). SAP is read once per period for all companies and
  filtered on the server, so switching companies does not read SAP again; the list offers every company with data.
- Site, report header, category, brand family, **G/L account** (new; budget-only lines have no G/L, so a G/L filter
  leaves them out).
- **Sales org** (`so=EM01|EM03`, `so=all`, added 2026-12-14): default **EM01 + EM02**; any number of sales organisations
  (names from SAP TVKOT; empty = all, kept in the URL as `so=all`; not touched by Clear). Applies to
  **net sales** on every screen (Spend vs sales, Overview tiles, MIS report NSV columns, every NSV drill-down) and to the
  company NSV used for shares. SAP spend carries no sales organisation, so the A&P stays the spend of the company codes
  picked (Spend vs sales says so).

## Drill-down (the basis behind a figure)

`POST /detail` with the report rows under the figure (one key, or all keys of a sub-total), the header group(s), site and
G/L of the column and the filters in force. One line per G/L x cost centre x segment (ZC_ATLBTL_EXP_DETAIL):
G/L and name, cost centre and description, **company code**, **profit centre** (the posting's FAGLFLEXT-PRCTR, which the mapping rules test)
and **segment** (the posting's FAGLFLEXT-SEGMENT: UN* = CY Actual Units, else HO), site, report row, mapping rule / lookup
field, **one column per picked period** (that period alone) and the CY / PY total of the selection. The drawer checks
that the lines add up to the figure clicked (and flags a difference between the period columns and the SAP YTD, e.g.
special periods 13-16); views: posting lines, by G/L, by cost centre, by report row; search; Excel with the selection,
the source and how SAP was read (sheets: lines, by G/L, by cost centre, by report row, SKUs). Each picked period is one
whole-period SAP read the first time (~5 s on NWP), cached 10 minutes. To make the first click fast, the server starts
those reads in the background as soon as the report is read, and asks SAP only for the fields the app uses (`$select`:
~4 MB a period instead of ~12 MB; it falls back to every field if SAP refuses, `PUBEXP_SAP_SELECT=off` /
`PUBEXP_WARM_DETAIL=off` switch these off). The table scrolls in its own box: header row frozen at the top, total row
at the bottom, arrow keys / Page Up / Page Down scroll it (it takes the focus when the lines arrive). The Excel file
holds the lines on the screen: with a search, only the matching lines and their total (file name ends `-filtered`).

**ZNET_SALE_MASTER columns** at the end of every posting line (screen and Excel): ZSKUGRCODECRS (`SkuGroupCode`),
Product, Prd_Typ (`ProductType`), Prd_Rng (`ProductRange`), Item_Cat (`ItemCategory`) of the line's SKU group; the
arrow on a line lists its SKUs (material, size, unit, code). The server reads the whole master once (entity set
`ZI_ATLBTL_NETSALEMASTER` of the detail service, ~1,600 rows on NWP; `PUBEXP_SAP_SKU_SET` overrides the name), keeps it
an hour and joins it on the SKU group key (first 9 characters of ZSKUGRCODECRS = `SkuGroupKey` of the line), like the
association `to_NetSaleMaster`. This replaced one SAP call per line (~3 s each through the gateway), so every
drill-down, also of a sub-total, has its SKUs with the lines. If the master cannot be read, the lines still come and
the drawer says so (`skuError`). Older clients sending `skus: true` get the SKUs on each line as before.

## Net sales value (backend/publicityExpenses/nsv.js)

- **Source**: SAP table `ZFI_NSV` through AMDP `ZCL_ATLBTL_NSV_AMDP` and the CDS views `ZC_ATLBTL_NSV` (summary: company x
  sales org x channel x report row, service `ZC_ATLBTL_NSV_CDS`) and `ZC_ATLBTL_NSV_DETAIL` (drill-down: one line per
  PRODHA, service `ZC_ATLBTL_NSV_DETAIL_CDS`). Objects, logic and steps: `AMDP and ABAP CDS Views/NSV/` and its PDF.
- **Mapping (SAP, PRODHA only)**: `ZFI_NSV-PRODHA` -> `ZPROD_HIERARCHY` -> SKU group key -> `ZNET_SALE_MASTER` -> first T3,
  the same route and order as the expense AMDP, so NSV and spend land on the same report row. Sales that cannot be
  mapped go to one row, `UNALLOCATED` "Unallocated sales", with the reason per PRODHA (`NO_PRODHA`, `NOT_IN_PH`,
  `NO_SKUGRP`). Unallocated sales count in the NSV total (= ZFI_NSV), never in a brand's figures or ratios.
- **Reads**: one read of period 012 per fiscal year and view gives every month of CY and PY; the selected periods,
  companies, channels and sales orgs are added up in the backend. Cached 10 minutes for the current fiscal year, a day
  for a closed one; identical reads share one SAP call; `$select` sends only the fields used. A summary read on NWP
  takes about 3.5-5 s (2,500 rows), the detail 3.5-7 s; the spend screens never wait for it (NSV loads separately and shows a skeleton).
- **Drill-down**: any NSV figure opens its sales lines (sales org, channel, PRODHA, report row, reason) with a check that
  they add up to the figure clicked and how to verify a line in SE16N (`ZFI_NSV`: PRODHA + VKORG + VTWEG + FISCPER).
  If the detail service is not available in SAP (HTTP 404, e.g. not registered yet), the drill-down shows the summary
  lines (sales org x channel x report row) with a note, and the detail service is tried again after 10 minutes.
- **Live on NWP (checked 2026-12-14)**: both services registered and active; summary 2,502 rows, detail 3,359 PRODHA
  lines; summary = detail for every company x sales org x channel x report row (0 differences) and in total
  (CY P01-P08 Rs 20,98,55,46,844.92; user-confirmed on dev). Sales org and channel names come from SAP on both views.
  Unallocated sales 2.14 % of NSV: SKU group not in `ZNET_SALE_MASTER` 1.98 % (almost all EM03 export SKU groups),
  PRODHA not in `ZPROD_HIERARCHY` 0.16 %, PRODHA blank Rs 4. Kesh Pari Oil and Z. Papaya are mapped but have no sales
  in P01-P08 (spend without sales, not a mapping gap).
- **Names**: channel and sales org names come from SAP (`TVTWT` / `TVKOT` through the CDS), never from the app. Where the
  service sends none, the code is shown.
- **Ratios (industry practice)**:
  - A&P = GR Total MIS heads. A&P % of NSV = sum of A&P / sum of NSV (a ratio of sums, never an average of ratios).
  - "n/m" (not meaningful) when NSV is below Rs 1 lakh or not positive.
  - Working media = MIS heads other than FILM PROD, MODELLING and CREATIVE.
  - Investment index = share of A&P / share of NSV x 100 (above 100 = more support than the brand's sales weight).
  - Quadrant zones are relative to the company total.
  - Rolling 12 months = CY P01..Pn + PY P(n+1)..P12.
  - Changes of a ratio are in percentage points (pp).
- **Shares use company totals**: a brand's share of sales, share of spend and the investment index are measured
  against the company-wide totals for every user, whatever their brand access (`/summary` `meta.company`, `/nsv`
  `company`: aggregate figures only, no row of another brand). Ratios such as A&P % of NSV use the user's own brands.
- **Not yet shown**: gross-to-net % - the CDS has gross sales only as the YTD figure of the period read, not by month.
- **Spend is not affected**: no expense object, route or figure changes; the tests check that `/summary` is identical
  before and after NSV reads.

## Product access (backend/publicityExpenses/access.js, users.js)

Row-level access by product (product-wise authorization), for users who look after some products only. Replaced brand
access on 2026-12-17.

- **Hierarchy** (ZNET_SALE_MASTER, CDS 03_ZI_ATLBTL_NETSALEMASTER): `ITEM_CAT` category > `PRD_RNG` **brand family** >
  `PRD_TYP` product type > `PRODUCT` product. Everywhere the app showed "Brand" (the product type level) it now shows
  **Product**: the Products page (levels category / brand family / product), the Product filter (after Brand family;
  URL `pr=`), Spend vs sales, Overview top 10 and watch list, Budget (by product), MIS report tab "Products".
- **Who**: users get the app in Admin Center -> Manage Access, or with **Add user** here (below). In Settings -> Product
  access an Admin picks the user's **products**; the category, brand family and product type of each are assigned
  automatically and shown. Optionally a whole **brand family** or **category** (covers new products too). No entry =
  all products (as before); Admins always see all.
- **Earlier brand grants** (product type within a family, saved before 2026-12-17) keep working unchanged and are shown
  as such; *Convert to products* replaces them with the products under them today.
- **Add user** (added 2026-12-17, `POST /access/users`, Admin only): e-mail, products (or all products), G/Ls in one
  step. The person gets this app only, role **User** (never Admin; `ON CONFLICT DO NOTHING`, an existing role is never
  changed). A person with an Emami Apps login gets the app; a deactivated login is refused; a person without a login gets
  one like Admin Center *Add user* (first name required, letters only) - only for addresses in `PUBEXP_NEW_LOGIN_DOMAINS`
  (default `emamigroup.com`), others are added in Admin Center first. The product scope is saved **before** the app is
  granted, so nobody ever has the app without the intended restriction. One transaction; audited `access.user.add`.
- **Where it applies**: on the server, before any answer - Overview, MIS report, every drill-down, trend, Brands, Media
  mix, Budget, Cost centres, Spend vs sales, NSV and NSV drill-down, and every Excel export (which is built from those
  answers). Unallocated sales and spend on non-brand rows are not shown to a restricted user. The exclusion banner shows
  no amounts to them.
- **Fails closed**: if the access setting cannot be read, a non-admin gets 503 instead of unfiltered data.
- **Cockpit**: users with role and status, a search, the access of each user with its coverage (% of spend and of NSV
  of the selected year), copy access from a colleague, a preview of what the user will see, a note (why, approved by),
  an access review export (Excel), and a notice for entries of users who no longer have the app.
- **Excel template (added 2026-12-16)**: *Template (Excel)* downloads everyone's current access (sheet "Product access":
  Email, Access "All products" / "Chosen products", Products, Brand families, Categories, Earlier brand grants
  "FAMILY > TYPE", Excluded G/L, Note, First name / Last name (new users); several values separated by `;`), the valid
  values found in the data (sheet "Lists": each product with its category, brand family and type) and instructions
  ("Read me"). A row for a person without the app adds them (role User) when Access is given; older brand files are read too.
  *Upload (Excel)* reads the file (or the access review export), matches values to the known ones case-insensitively
  (unknown values are warned, not refused), and `POST /access/bulk` checks every row first (`dryRun`): user must have
  the app (or is added, as above), one row per user, no Admin restrictions, G/Ls only with chosen products. The screen
  shows per user new user / new / changed / back to all products / unchanged; Save applies all of it or nothing (any error = nothing saved). Users not in
  the file keep their access; the same file twice changes nothing. Audited as `access.bulk` (file, counts, before /
  after per changed user). At most 2,000 rows.
- **Audit**: every change is in the audit log (`access.save`, before / after). Stored in `publicity_expenses.setting`
  (key `brandAccess`); takes effect on the user's next screen.
- Matching: category = `ItemCategory`, brand family = `ProductRange`, product = `Product`, earlier brand grant = family +
  `ProductType`, case-insensitive.
- **Excluded G/L accounts** (added 2026-12-14): part of a chosen-brands scope, for brand team members who must not see
  provisional spend. The G/Ls picked are taken out of that user's **spend** on the server, before any answer: MIS
  report, Overview, every drill-down, trend, Brands, Media mix, Cost centres, **Spend vs sales** (A&P, A&P % of NSV,
  shares, quadrant, effectiveness table) and the company totals used as share denominators (same basis). Net sales are
  not touched. A row that also carries budget keeps the budget with its actuals at zero. Users on all brands and Admins
  always see spend including the provisions (the server refuses G/Ls without chosen brands). The user sees a line under
  the filters with what was left out (`/summary` `meta.glExcluded`); the cockpit shows the G/Ls per user and in the
  access review export. Saving brands without sending `excludeGls` keeps the saved G/Ls.

## Security and performance (backend/publicityExpenses/guard.js)

All inside this app's router; the shared `server.js` is not changed. Limits are per process (PM2 runs one instance).

- **Access**: hub session (JWT HS256) + Manage Access grant on every route; settings routes need role Admin; every
  change is in the audit log. Input is validated (fiscal year, periods, company codes, reporting keys, G/L, header
  groups, sizes); SQL is parameterised; SAP is read only (GET), its URLs and sign-in never reach the browser.
- **VAPT** (2026-12-02): see [VAPT.md](VAPT.md) for findings P1-P8, the OWASP Top 10 mapping and the items left to the
  hub / server owners. In short: a `<meta>` CSP in production builds; Inter bundled (no third-party requests); methods
  other than GET / HEAD / POST / PUT / DELETE / OPTIONS get 405; an uncaught error gets short JSON; ids are capped at
  the integer range and fiscal years at 2000-2099; `/health` read counters are admin-only; `npm audit` reports 0.
- **Headers** on every answer (also 401 / 403 / 404 / 405 / 429): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer`,
  `Cache-Control: no-store`, `Pragma: no-cache`, `Cross-Origin-Resource-Policy: same-site`; `X-Powered-By` removed.
- **Rate limits** (429 + `Retry-After`; env `PUBEXP_RATE_*`): per client IP before the session check 3,000/min (an
  office behind one address shares it); per user 300 requests/min, 90 drill-downs/min, 60 changes/min, 30 Refresh
  reads per 5 min, at most 8 requests at the same time.
- **SAP protection**: at most 6 SAP reads at once for the whole app (`PUBEXP_SAP_MAX_PARALLEL`), the rest queue; a
  full queue (200) answers 503 "SAP is busy". Identical reads share one SAP call (the cache keeps the promise).
- **Errors**: SAP's own error text (program names, dumps) only goes to the server log; the browser gets a plain message.
- **Exclusion patterns**: `*` / `?` are matched in linear time (no regular expression), so a crafted pattern cannot
  hang the server (the old regex took 7.5 s for 8 wildcards and grew exponentially - the whole hub backend would stall).
- **Compression**: JSON over 1 KB is sent brotli or gzip (nginx here compresses HTML only); the summary sends only the
  fields the report uses. A one-period summary went from ~0.8 MB to a fraction of that on the wire.
- **Frontend**: static export (no Next.js server, so the Next.js server advisories - Image Optimizer, Server Actions,
  middleware, rewrites - do not apply); SheetJS 0.20.3 (patched prototype-pollution / ReDoS versions); React escapes
  all text; Excel exports write text cells, never formulas.
- **Left to the server admin (needs root, affects every app on the box)**: nginx `gzip_types application/json`,
  `limit_req` per IP, HSTS, `server_tokens off`; PM2 cluster mode for load balancing (then a shared cache such as Redis
  would be needed for the cache and the limits to be shared).

## Decisions

- **Report header → ATL / BTL** (`backend/publicityExpenses/config.js`): the layout's groups ATL, MODELLING, FILM PROD,
  BTL, BTL SALES, CREATIVE make GR Total MIS; DSR AND OTHER EXP is added for GR Total LR. Spend class: ATL, Modelling,
  Film Prod, Creative = ATL; BTL, BTL Sales = BTL; DSR = other (outside the ATL : BTL ratio). Matching ignores case,
  spaces and punctuation; an unknown header stays visible as its own group and still counts in GR Total LR.
- **Budget (OB / RB)**: mock until the budget table is joined in the AMDP (phase 2). Seeded per reporting row × header
  from the run-rate, phased straight-line. `PUBEXP_BUDGET_SOURCE=sap` switches to the CDS values; nothing changes in the app.
- **A&P as % of net sales**: shown since 2026-12-12 (Spend vs sales, MIS report "Show NSV", Overview tiles).
- Fiscal year April–March: FY 2026 = FY'27, period 7 = Oct'26.
- The MIS report opens with rows down to **Ranges** (MIS layout columns); Brands / All rows are one tap away.
- **Product grouping lives in SAP** (AMDP `ZCL_ATLBTL_EXPENSE_AMDP`, spec folder `07_CHANGE_2026-11-26_STEPS.md`); the
  app shows `ProductGroup` / `ReportingKey` / `MappingRule` as SAP sends them. Change E (2026-12-02): MKTG_ (R06: 1000,
  EH*, type H) and PROV-MKTG_ (R07: 1000, EMUM, type H) cost centres are "Misc - HO non Brand" (`NB-HO`) instead of a
  KOSTL lookup in the product hierarchy. Change F (2026-12-03): every criterion tests the posting's segment
  (FAGLFLEXT-SEGMENT) instead of the profit centre (CSKS-PRCTR / FAGLFLEXT-PRCTR), and the site follows the segment:
  `UN*` = **CY Actual Units**, anything else = **CY Actual HO**. No CDS change: the segment comes in the existing
  `ProfitCenter` field, which the app labels "Segment" (drill-down, Excel, Cost centres dashboard, exclusion dimension;
  the stored dimension key stays `PROFIT_CENTER`). The mock data uses the same rule codes and segments.
  Change K (2026-12-05, sheet "Brand Cost center derivation logic"): the rules test only the posting company code
  (FAGLFLEXT-RBUKRS), the segment (UN* / EH* / EMUM* / DP*), the cost-centre type (CSKS-KOSAR) and text (CSKT-KTEXT);
  no profit centre in the logic. The brand number follows the cost-centre code format (BD1521 -> 21 under every
  segment). `CostCenterProfitCenter` (FAGLFLEXT-PRCTR) is a CDS key of the drill-down.
  Change L (2026-12-05, revised sheet): the rules test the posting profit centre FAGLFLEXT-PRCTR (UN* / EH* / EMUM* /
  DP*) instead of the segment; the segment decides only CY Actual HO / Units. Company code EM01 + EH* + type H stays
  "Misc - HO non Brand"; IBD = 1000 / EM01 + EH* + type H + CORP04 / PCORP04 / LA* / CA*.

## Configuration (server `.env`, see `backend/.env.example`)

`PUBEXP_SAP_ODATA_ROOT` (or `PUBEXP_SAP_SUMMARY_BASE` + `PUBEXP_SAP_DETAIL_BASE`), `PUBEXP_SAP_CLIENT` (900),
`PUBEXP_SAP_SYSTEM` (EDS), `PUBEXP_SAP_USER` / `PUBEXP_SAP_PASSWORD`, `PUBEXP_SOURCE` (mock | sap),
`PUBEXP_BUDGET_SOURCE`, `PUBEXP_SAP_NSV_BASE` / `PUBEXP_SAP_NSV_DETAIL_BASE` (optional: by default the summary base with
the service name replaced by `ZC_ATLBTL_NSV_CDS` / `ZC_ATLBTL_NSV_DETAIL_CDS`), `PUBEXP_WARM_DETAIL=off` (do not read the NSV
detail in the background after a summary read). With no SAP base set, the backend serves **mock data** (the app shows a "Mock data" badge):
structure from the layout sheet (labels only), synthetic amounts, two company codes (1000 and a smaller EM01); mock NSV
uses mock sales orgs / channels and a few unallocated lines.

## Develop and test

```bash
npm install
node e2e/mock-server.js 4195            # local backend: mock data, in-memory settings; prints TOKEN= (admin) and VIEWER_TOKEN= (user)
NEXT_PUBLIC_PUBEXP_API_URL=http://127.0.0.1:4195/api/me/publicity-expenses npm run dev   # http://localhost:3260/apps/publicity-expenses/
npm run typecheck && npm run lint
npm run test:unit                       # backend: mapping, OData client, mock, budget, routes (no DB, no SAP)
E2E_TOKEN=<token> E2E_VIEWER_TOKEN=<token> npm run test:e2e   # Edge, desktop + 360 px; E2E_BASE_URL to test a production build
npm run build                           # static export -> dist/
```

Do not run `next build` while `next dev` is running in this folder (both use `.next/`).

Deploy the backend before the frontend: the backend still answers the older requests (`period=n`, `company=`,
`GET /detail?key=`), but the frontend sends `periods` / `companies` and `POST /detail`, which an older backend refuses.
