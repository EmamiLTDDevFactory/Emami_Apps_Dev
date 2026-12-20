# MT Command Centre

Modern Trade (B2B) order to cash on SAP, in one zero-training app. It covers the whole chain: retailer POs, sales orders, short-stock planning, deliveries with shelf-life batch rules, goods issue, ASN and DC appointments, invoices, payment matching, and claims and deductions. AI insights on the home screen give one-tap actions.

- **Web:** `/apps/mt-command-centre/`. Next.js 15 static export, responsive from 360 px, bottom tabs on phones and a left rail on desktop.
- **API:** `/api/me/mt-command-centre/*`. Router `backend/mtCommandCentre/` on the shared Emami Apps backend.
- **SAP:** new OData service `ZMT_O2C_SRV` (CDS + AMDP reads, bulk `DocRequestSet` writes). See [sap/README.md](sap/README.md).
  - Until that exists the app runs on **demo data** and shows a banner.

## Screens (plain words, no SAP jargon)

| Menu | What people do there |
|---|---|
| **Home** | To-do list, running jobs, 4 KPIs, AI insights. Examples: "12 orders short of stock: decide who gets it", "₹4.2 L of near-expiry stock at 2102", "3 DC slots tomorrow without goods issue". Each has a button that opens the exact list. |
| **Orders** | Customer orders with their full flow (order → delivery → goods issue → invoice → payment). **Upload customer POs** (Excel/CSV from any retailer). The app reads retailer article codes or EAN, finds the DC, checks price and duplicates with SAP, then creates the orders in one go. |
| **Short stock** | Allocation when stock is short (S/4 "BOP" style). **Customer groups** are segments built from live SAP drop-downs. **Priority rules** set the order of groups (win / gain / share / fill / lose). **Plans** are simulated, approved by a second person, then applied to SAP. |
| **Dispatch** | **Ready to ship**: one delivery per DC and plant, checked and created in bulk. **Goods issue**. **ASN & appointments**, through to GRN. **Stock pick rules**: which batches each customer may get, sent to SAP with the delivery. |
| **Money** | **To invoice** (bulk). **Match payments**: bank statement upload, scored matching, four-eyes approval. **Due from customers**. **Claims & deductions**, with an evidence checklist. |
| **Retailer scorecard** | Fill rate, on time, in full and OTIF per chain and DC (judged on the due date), ASN-before-slot %, GRN shortage %, penalties charged, and the reasons for each miss with what to fix. Approvers set targets, GRN tolerance, transit days and chase days per retailer. |
| **People & settings** | Roles (Order desk, Approver/HOD, Finance, Admin) and sales-org or plant scope, an audit trail with a tamper check, and system health. Admins only. |

## Stock pick rules (batch determination owned by the app)

Rules are built by choosing a field from a drop-down, then an operator and values. There are two parts:

- **Applies to:** any order field. Examples: customer, customer group, channel, plant, material group.
- **Batch must:** remaining shelf life (% or days), batch age, expiry or manufacturing date, MRP, stock status, storage location, manufacturing plant, quantity.

Each rule also sets:

- **Sort:** FEFO, FIFO, LEFO or custom.
- **Splitting:** maximum batches, minimum quantity per batch, whole cases, ship-partial or hold.
- **India options:** batch MRP must equal the PO MRP; never older than the last batch shipped to this customer.

How the rules run:

- The first rule (by priority) that fits the order line is used.
- If no rule fits, the default is unrestricted stock that is not expired, FEFO.
- The chosen batches go to SAP as an explicit batch split. SAP rechecks the free stock and the shelf-life floor, so ECC never picks a near-expiry batch automatically.
- **Try it** shows the picks and the skipped batches, with the reasons, for any order line.

## Also built in (from the industry study, 2026-12-20)

- **GRN tolerance:** a shortage at GRN within the retailer's tolerance is written off. Above it, a shortage dispute opens automatically with the ASN, LR and GRN already ticked as proof, and a date to chase by.
- **Penalty register:** claim reasons now include *Fill-rate / OTIF penalty* and *QC reject*, each linked to the retailer PO. A penalty on a PO that we delivered in full and on time is flagged *Can be contested*.
- **Shelf life on arrival:** stock pick rules judge shelf life on the expected GRN date (today + transit days for that retailer), and SAP's recheck uses the same floor.
- **Case-pack rounding:** PO lines in pieces that are not whole cases get one-tap rounding to the nearest full case.
- **Not built yet** (needs new SAP or GSP data, or the retailers' portal terms): e-way bill Part-B, a GSTR-2B match for retailer fee invoices, an RTV/expiry-return register, per-chain settlement-file templates, promotion accrual matching, and portal bots.

## Build and test

```bash
# frontend
cd embedded-apps/mt-command-centre && npm ci && npm run typecheck && npm run lint && npm run build   # -> dist/
# backend (from backend/)
node --test mtCommandCentre/tests/
```

## Backend settings (`.env`)

| Variable | Default | Meaning |
|---|---|---|
| `MTCC_SOURCE` | `mock` | `odata` (ZMT_O2C_SRV), `rfc` (old Z_SD_O2C_ACTION, orders and deliveries only), `mock` |
| `MTCC_SAP_ODATA_BASE`, `MTCC_SAP_AUTH`, `MTCC_SAP_USER`, `MTCC_SAP_PASSWORD`, `MTCC_SAP_CLIENT` | | Gateway access |
| `MTCC_SAP_WRITES` | `odata` | `off` blocks every SAP write (use until UAT), `rfc` uses the fallback |
| `MTCC_SAP_TIMEOUT_MS` | 60000 | Per SAP call |
| `MTCC_SAP_MAX_PARALLEL` / `MTCC_SAP_MAX_QUEUE` | 6 / 200 | App-wide SAP concurrency |
| `MTCC_STORE` | `pg` | `memory` for tests |
| `MTCC_DEMO_SEED` | on with mock | `off` = no demo segments, rules or receipts |
| `MTCC_RATE_*` | see VAPT.md | Rate limits |
