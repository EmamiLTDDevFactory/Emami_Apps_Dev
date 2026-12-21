# MT Command Centre - design record (rev 2, 20 Dec 2026)

Rev 2 follows the business owner's review: "deep dive into all my documents and my app, follow the hub screen design,
standard names, dashboards with KPI drill-down, reports, stock transport orders, and every SAP document created and
displayed from this app through OData".

## 1. Sources studied (read only)

| Source | What it gave |
|---|---|
| `D:\EmamiApps\Order_to_Cash\Modern_Trade_O2C_Blueprint_Refined.pdf` | Scope, menu groups (Today, Orders & BOP, Cash & Claims, Insights), month-end quality gate, KPI tree (order capture rate, confirmed / delivered fill rate, BOP benefit / harm, OTIF, unapplied cash, deduction recovery, month-end cohort) |
| `...\Modern_Trade_Node_API_and_SAP_OData_Blueprint.pdf` | Customer BOP policies (tier, strategy, max reduction, PO control), 13 cash scenarios with evidence gates and SLAs, write orchestration (lock, re-read, etag, CSRF, BAPI wrapper, reconcile), Node API |
| `...\BOP_Backorder_Processing_Knowledge_and_Process_Design.pdf` | S/4 aATP BOP: Win / Gain / Redistribute / Fill / Lose, segments, variants, daily rhythm, Release for Delivery, STO as a BOP segment, UAT T01-T11 |
| `...\Javis Introduction.pdf` | Vendor scope to match: PO capture, exceptions, SO automation, appointments, delivery, backorders, ASN, GRN reconciliation, invoice delivery, cash application, deductions, disputes |
| `...\Node.js BOP API Starter Project` | Rulebook v1.1 (WIN, GAIN, IMPROVE, REDISTRIBUTE, FILL, LOSE), priority score, fairness cap 20 %, maker-checker state machine |
| `...\mt-command-centre` (owner's reference app) | Full screen set: Today, My work, Stock allocation, Allocation runs, Sales documents (create / deliveries / billing / memo approvals / activity), Stock transfers (suggested, requests, STOs, lanes, STO detail chain), Order trace, Cash & claims, Insights, Reports (17), Policies, Integration & audit. SAP design `sap/eclipse-adt` 01-53 |
| Logistic Hub (`embedded-apps/smartruck-tms`, `backend/tms*.js`, ABAP in `smartruck-tms/sap`) | `ZTMS_SRV` LIVE on EDS 900: StoCreateSet (BAPI_PO_CREATE1, ZUB/ZST), PoStepSet OBD / PGI / SHIPMENT / BILLING (ZBST) / MIGO / reversals / STATUS, DpStockSet, DpLotSet (batch + shelf life), DpStoSet, DpTransitSet, PlantSet, DepotSet, VendorSet, LaneSet |
| publicity-expenses / sap-agent / gate-entry (hub apps) | The hub shell: Emami Apps logo 172x142 at the top of a white sidebar linking to the hub, plum "Back" strip, white title bar, hub UI kit (Kpi, Card, Drawer, Tabs, Table, MultiSelect), charts.tsx, excel.ts |

## 2. What rev 1 got wrong (owner's review)

1. Own consumer-app shell (dark rail, bottom tabs) instead of the hub shell; the logo file was present but never shown.
2. Informal names ("Money", "Short stock", "Dispatch") instead of standard business terms.
3. No dashboard with KPI drill-down, no reports, no stock transport orders, no document display / change.
4. Approved backorder plans could not be written to ECC (no APPLY action in the SAP class).
5. The owner's reference app and its SAP design were not studied.

## 3. Information architecture (standard names, sentence case, one-line hint)

| Group | Menu | Hint |
|---|---|---|
| - | Overview | KPIs at a glance, drill into any figure |
| - | My work | Approvals and tasks waiting for you |
| Order to delivery | Customer POs | Upload, validate and convert retailer POs |
| | Sales orders | Create, change and display orders; order book |
| | Backorder processing | Segments, variants, BOP runs (Win ... Lose) |
| | Outbound deliveries | Create with batch split, post goods issue |
| | ASN & appointments | Advance shipping notices, DC slots, GRN |
| | Billing | Invoices, credit and debit memos, cancellation |
| | Stock transfers | STO to CFA / depot: delivery, GI, invoice, GR |
| | Document flow | Trace any order, delivery, invoice or STO |
| Cash | Cash application | Match bank receipts to invoices |
| | Claims & deductions | Retailer debit notes, disputes, credit notes |
| | Receivables | Open items and ageing by customer |
| Analyse & govern | Retailer scorecard | Fill rate, OTIF, penalties by chain and DC |
| | Reports | Registers and analysis, Excel export |
| | Batch selection rules | Shelf life, MRP, FEFO rules for deliveries |
| | Administration | People and roles, audit trail, SAP status (admins) |

## 4. SAP integration decision

One MT service, `ZMT_O2C_SRV` (OData V2, gateway passes GET and POST), creates AND displays every document:

| Document | Create / change (POST, idempotent, TestRun) | Display |
|---|---|---|
| Sales order (OR / ZMT), credit / debit memo request, return | BAPI_SALESORDER_CREATEFROMDAT2 / BAPI_SALESORDER_CHANGE | SalesOrderSet + items + schedule lines |
| Backorder plan apply (ECC has no BOP) | owner design: BopRunHeaderSet deep insert -> set LPRIO + rescheduling, reconcile per line | BopRunHeaderSet / items |
| Outbound delivery from SO (batch split) | BAPI_OUTB_DELIVERY_CREATE_SLS + BAPI_OUTB_DELIVERY_CHANGE | DeliverySet + items |
| Goods issue / reversal | WS_DELIVERY_UPDATE / WS_REVERSE_GOODS_ISSUE | in delivery |
| ASN and DC appointment | app record + Z table ZMT_APPT (owner design) | AsnSet |
| Invoice (F2), memo billing, cancellation | BAPI_BILLINGDOC_CREATEMULTIPLE / BAPI_BILLINGDOC_CANCEL1 | BillingSet + items, IRN |
| Stock transport order to CFA / depot | REUSE Logistic Hub ABAP: ZCL_TMS_STO (BAPI_PO_CREATE1 ZUB/ZST) | StoSet + items |
| STO delivery, GI, STO invoice (ZBST), GR, reversals | REUSE ZCL_TMS_PROC steps OBD / PGI / BILLING / MIGO / REV* | StoSet status (PoStep STATUS) |
| Document flow | - | DocFlowSet (VBFA) |

Reuse rule: MT calls the Logistic Hub classes as libraries from its own DPC (own contract, own authorisation, own
Extref prefix `MT`), never Logistic Hub's service or its `TMS_SAP_*` settings. Until `ZMT_O2C_SRV` is active the app
runs on demo data (`MTCC_SOURCE` unset).

## 5. Screen design

Hub shell exactly as publicity-expenses (logo, Back strip, title bar with Demo data pill and date). Dashboards: Kpi
tiles that drill into the matching list with the filter applied; charts from charts.tsx; every list has Excel export;
every document number opens a drawer with Header / Items / Flow tabs and the next action.

## 6. Industry-standard additions (research 20 Dec 2026; SAP Fiori sales apps, HighRadius, Esker, APQC, GSTN, CBDT, GS1 India)

Phase 1 (with the rebuild):
1. Stuck orders queue - incomplete (VBUV), delivery / credit / billing block (VBUK), one-tap release with maker-checker (SAP F0029A pattern).
2. PO expiry countdown (VBAK-BNDDT) + retailer PO amendments (version compare, BAPI_SALESORDER_CHANGE).
3. Price / rate-card check of the retailer PO before order creation (BAPI_SALESORDER_SIMULATE vs PO price, MRP, EAN, case pack, GST).
4. Shelf-life acceptance per chain / channel / category (already: batch selection rules; FEFO, MCH1-VFDAT).
5. IRN / e-way bill status on every invoice; alerts "IRN pending", "e-way bill expiring in 24 h" (read only; GSP stays).
6. Deductions with a standard reason set (scheme, rate difference, shortage, damage, expiry/RTV, listing fee, OTIF penalty, TDS, unidentified) and valid / invalid decision; DDO.
7. Credit-note acceptance by the retailer in GST IMS (manual upload of the portal export).
8. TDS u/s 194Q (0.1 %) short payment auto-matched in cash application; TDS receivable vs 26AS report.
9. Credit exposure per chain (KNKK / S066 / S067) and blocked-order release.
10. KPI set with APQC definitions: perfect order, case / line / order fill, OTIF, order cycle time, DSO, ADD, CEI, unapplied cash %, invoice accuracy, lost sales, PO-to-cash; each card states its formula.

Phase 2: promotions / scheme accrual to settlement, terms-of-trade master per chain, returns (RTV) with credit note,
collections (promise-to-pay, statement of account, ledger reconciliation), SSCC / GS1-128 labels with the ASN,
quick-commerce replenishment view, cost-to-serve per chain. Later: EDI, portal robots, customer portal, local ML
predictions, Legal Metrology MRP check at GRN. Nothing here adds running cost (WhatsApp / EDI VAN stay off).

## 7. Patterns taken from Logistic Hub (smartruck-tms), combined with the publicity-expenses shell

Shell = publicity-expenses (CSS-only responsive drawer, logo 172x142, hint line per menu item, data-source footer,
URL state, skeletons, semantic colour variables), plus Logistic Hub's menu GROUP headers, role filtering and a
notification bell. Adopted from Logistic Hub:
1. Every SAP document: "Check in SAP" (test run, nothing saved) -> confirm dialog -> "Create in SAP"; a disabled
   step says why ("Post goods issue first"). Every create also sends an Idempotency-Key (Logistic Hub has none).
2. Document chain checklist worked out on the server (done / next / to do + detail), e.g. STO: PO -> delivery ->
   goods issue -> tax invoice + e-way bill -> goods receipt; sales: order -> delivery -> GI -> invoice -> ASN -> GRN -> cash.
3. Reversal with a reason, test run first, offered only in dependency order ("cancel the invoice first").
4. Bulk create with status per row, "Check all" / "Create all", "already existed", partial failure banner.
5. Dashboard = process step board: KPI tiles done/total with progress bar, watch list (late / at risk) with
   inline actions; EVERY tile drills down (Logistic Hub's main tiles do not).
6. My work = the step waiting for my role, with deep links.
7. In-app confirm / reason dialogs (no window.confirm); error toasts stay longer.
8. Searchable pickers with one "Name (code)" format; KPI tiles that filter the table below.
9. SAP messages shown as a list (type / text), not one flattened string.
Avoided: JS breakpoint, non-clickable KPIs, 12-row client paging, CSV without formula-injection guard, Google Fonts
import, 8-12 tab strips.
