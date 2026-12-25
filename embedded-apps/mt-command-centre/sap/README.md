# MT Command Centre: SAP objects (ECC 6.0 EHP8 on HANA, NW 7.50; S/4-ready)

## 0. Status on 22 Dec 2026: built and active in EDS client 900

Every object below was created and activated in **EDS 900**, package **ZEMAMI**, in request **EDSK9B0F8C** (task EDSK9B0F8D). No existing SAP or Z object was changed.
The service **ZMT_O2C_SRV** is registered (model ZMT_O2C_MDL, system alias LOCAL) and answers with live data. The sections below are the original design. Where they differ, this section wins:

- **No SEGW project.** The service is code-based. `ZCL_ZMT_O2C_MPC` exposes the CDS views through SADL, the way SEGW's "Reference data source" does, and adds the code-defined sets. `ZCL_ZMT_O2C_DPC` passes CDS reads to the SADL runtime, serves the table functions and `B2bSubstituteSet` itself, and handles `DocRequestSet` creates. `ZCL_ZMT_O2C_DPC_EXT` is not used.
- **Entity set names.** SADL names a CDS set after its view, for example `ZI_MT_SalesOrder` and `ZI_MT_SalesOrgVH`. The app keeps its own names (`SalesOrderSet` and so on) and maps them in `backend/mtCommandCentre/sap.js` (`sapSet`). The code-defined sets keep their names: `BopWorklistSet`, `AvailabilitySet`, `BatchStockSet`, `LastShippedBatchSet`, `B2bSubstituteSet`, `DocRequestSet`.
- **Numbers.** CDS sets return document, customer and material numbers without leading zeros. Payload JSON is parsed and written with `conversion_exits` (ALPHA in and out), and the app strips zeros from table-function rows too.
- **NW 7.50 limits.** The CDS views carry no system-date filters (no `$session.system_date`), so the app filters on `CreatedOn`, `BillingDate` and `EntryDate`. There is no `upper()` (search uses KNA1 MCOD1/MCOD3 and MAKT MAKTG), no `left outer to one join`, and the credit status is read from VBUK.
- **DDIC.** Domains, data elements, the tables and lock objects, and append `ZAMT_BAPE_VBAPX` (ZZMRP on BAPE_VBAPX) were created by report `ZMT_O2C_DDIC_SETUP`. Reserved words forced the field names RESULT_JSON, PARTIAL_CNT and SP_MODE, and the table name ZMT_SP_BQTY.
- **Not changed, by rule:** the batch FM `ZSD_MODERN_TRADE_ECOMM_BTCH_DT` (the engine has its own FEFO), and the existing `ZABAPE_VBAPX`.
- **The empty package ZMT_O2C** was left in place for you to delete.

Until the dev backend can reach this service, the app runs on **demo data** (`MTCC_SOURCE` not set gives `mock`).

## 1. Why a new service, and not the existing RFC

The existing `Z_SD_O2C_ACTION` belongs to the Order to Cash app. It is reached through SOAP-RFC, creates **one document per call**, and only does sales orders and deliveries. Its LIST_* reads aggregate in ABAP. The MT desk creates hundreds of documents a day and needs goods issue, invoices, batch splits and live value helps.

So we build:

- **Reads:** CDS views and CDS table functions (AMDP).
  - Every read is pushed down to HANA, filtered by key or parameter, and paged by `$top/$skip`.
  - There is no ABAP loop over VBAP/LIPS.
- **Writes:** one entity set `DocRequestSet`.
  - One POST carries up to 25 documents. The app sends at most 2 such POSTs at a time per job, and at most 6 SAP calls run app-wide.
  - Each document is its own LUW, with an idempotency row in the same commit.
- **Fallback:** the old RFC stays as a fallback (`MTCC_SAP_WRITES=rfc`), for sales orders and deliveries only. It is **not modified**.

## 2. Objects

All objects go in package `ZMT_O2C`, under a transport of your choice.

| Object | Type | Purpose |
|---|---|---|
| `ZMT_DOC_IDEMP` + data elements, lock object `EZMT_DOC_IDEMP` | Table | Documents already created. A retry returns the stored answer and creates nothing. See `ddic/ZMT_DOC_IDEMP.tabl.txt`. |
| `Z_MT_IDEMP_SAVE` (function group `ZMT_O2C`) | Update module V1 | Writes the idempotency row in the document's own LUW. |
| `ZCL_MT_O2C_DOC` | Class | CREATE_SO / CREATE_DELIVERY (with batch split) / POST_GI / CREATE_BILLING, and customer returns (section 7). Authority checks, simulation, no dumps. |
| `ZCL_MT_O2C_AMDP` | AMDP class | HANA procedures behind the 4 table functions. |
| `ZTF_MT_BopWorklist`, `ZTF_MT_Availability`, `ZTF_MT_BatchStock`, `ZTF_MT_LastShippedBatch` | CDS table functions | Short-stock worklist, ATP buckets, batch stock (shelf life and MRP), last batch shipped to a customer. |
| `ZI_MT_SalesOrder` (+ `ZI_MT_SoConfQty`, `ZI_MT_SoDlvQty`), `ZI_MT_Delivery`, `ZI_MT_DeliveryItem`, `ZI_MT_Billing`, `ZI_MT_OpenItem` | CDS views | Lists, item-level. The app groups them. |
| `ZI_MT_*VH` (17 views) | CDS views | Live drop-downs: code + **name from the SAP text table** in the logon language, plus `SearchText` for type-ahead. |
| `ZI_MT_access.dcls` | DCL roles | Rows limited to the sales organisations of the caller (V_VBAK_VKO / V_VBRK_VKO). |
| `ZCL_ZMT_O2C_MPC`, `ZCL_ZMT_O2C_DPC` | Gateway classes (code-based, no SEGW) | MPC: SADL exposure of the CDS views + code-defined sets. DPC: SADL reads, table functions, `DocRequestSet` create. |
| `ZMT_DOC_IDEMP_CLEANUP` | Report | Weekly job that deletes idempotency rows older than 90 days. |

## 3. SEGW project `ZMT_O2C` → service `ZMT_O2C_SRV`

The app reads these property names exactly: the CDS aliases, in PascalCase.

| Entity set | Map to data source | Keys |
|---|---|---|
| BopWorklistSet | `ZTF_MT_BopWorklist` (params p_vkorg, p_werks; empty = all in scope) | SalesOrder, Item, ScheduleLine |
| AvailabilitySet | `ZTF_MT_Availability` | Plant, Material, Bucket |
| BatchStockSet | `ZTF_MT_BatchStock` | Plant, Material, StorageLocation, Batch, StockStatus |
| LastShippedBatchSet | `ZTF_MT_LastShippedBatch` | SoldTo, Material |
| SalesOrderSet / DeliverySet / DeliveryItemSet / BillingSet / OpenItemSet | the `ZI_MT_*` views | as in the view |
| SalesOrgVHSet … BillingBlockVHSet, CustomerVHSet, ShipToVHSet, MaterialVHSet, StorageLocationVHSet, CustomerMaterialVHSet | the `ZI_MT_*VH` views | Code (+ sales area keys) |
| DocRequestSet | Entity type: RequestId (key, Edm.String 40), Action (20), TestRun (1), Payload (Edm.String, no max), Result (Edm.String), Status (10). Create only. | RequestId |

On the table functions, map the parameters as **filter-only properties**. The app sends `$filter=Plant eq '2102' and Material eq '…'`, and SADL passes them to the parameters.

## 4. Things to check while activating

1. **Batch class characteristics.** `ZCL_MT_O2C_AMDP` reads the MRP from `Z_MRP` and the manufacturing plant from `Z_MFG_PLANT` (class type 023). Replace these with your characteristic names (CT04) if they differ. If the MRP is kept elsewhere (for example a condition record), change `batch_stock` only.
2. **Order types and document categories.** The worklist reads sales documents of category C (orders). If MT uses a special order type that you want to exclude or include, filter in the app's segments. No code change is needed.
3. **Batch split items.** `BAPI_OUTB_DELIVERY_CHANGE` creates sub-items 900001+ under each delivery item. Check the item category has batch split allowed (OVLP / VOV7 "Batch split allowed") and that copy control does **not** run automatic batch determination for these customers (V/C5, LIPS-XCHAR). Otherwise ECC would still choose the batches itself.
4. **Goods issue.** `WS_DELIVERY_UPDATE` with `commit = ' '`: the class commits once, together with the idempotency row.
5. **Gateway user.** The authority checks run for the gateway (technical or principal-propagated) user. Give it roles with V_VBAK_VKO, V_VBAK_AAT, V_LIKP_VST, V_VBRK_VKO, V_VBRK_FKA, and M_MSEG_WWA for goods issue, **only for the MT sales orgs and plants**.

## 5. Your step-by-step activities

1. **Basis or ABAP developer: create the objects** (about 1–2 days).
   - Create package `ZMT_O2C` and a workbench transport.
   - Create the table, data elements and lock object from `ddic/ZMT_DOC_IDEMP.tabl.txt`.
   - Create function group `ZMT_O2C` and update module `Z_MT_IDEMP_SAVE` (processing type: update module, start immediately).
   - In ADT (Eclipse), create the CDS sources in `cds/`. Do the helper views first (`ZI_MT_SoConfQty`, `ZI_MT_SoDlvQty`), then the views, then the table functions together with `ZCL_MT_O2C_AMDP`.
   - Create one DCL per role in `ZI_MT_access.dcls`.
   - Create `ZCL_MT_O2C_DOC` and the report `ZMT_DOC_IDEMP_CLEANUP`.
2. **SEGW and gateway.**
   - Create project `ZMT_O2C` as in section 3, then generate it.
   - Put the code of `ZCL_ZMT_O2C_DPC_EXT` into the generated DPC_EXT.
   - Register `ZMT_O2C_SRV` in `/IWFND/MAINT_SERVICE` (system alias of ECC).
   - Test in `/IWFND/GW_CLIENT`: `GET /sap/opu/odata/sap/ZMT_O2C_SRV/SalesOrgVHSet?$top=5`.
3. **Roles.**
   - Give the gateway user the role from section 4.5.
   - Schedule `ZMT_DOC_IDEMP_CLEANUP` weekly (SM36).
4. **Azure SAP gateway (the web app that already serves publicity-expenses).**
   - Add the route `/api/ECC/ZMT_O2C_SRV` → `ZMT_O2C_SRV`.
   - Allow GET and POST on `DocRequestSet` and pass through the headers `X-CSRF-Token`, `X-Emami-User` and `Idempotency-Key`.
5. **Backend `.env` (dev first).** Set these:
   - `MTCC_SOURCE=odata`
   - `MTCC_SAP_ODATA_BASE=https://<gateway>/api/ECC/ZMT_O2C_SRV`
   - `MTCC_SAP_AUTH=basic` (or the gateway key, as for publicity-expenses)
   - `MTCC_SAP_USER`, `MTCC_SAP_PASSWORD`, `MTCC_SAP_CLIENT`
   - `MTCC_SAP_WRITES=off` **until UAT signs off the test runs**, then `odata`.
   - `MTCC_DEMO_SEED=off`
   - Restart PM2.
6. **UAT.**
   - In the app: Dispatch → Stock pick rules → set your real rules.
   - Run "Check batches" (test run) on a few deliveries.
   - Then switch `MTCC_SAP_WRITES=odata` and create one real order, delivery, goods issue and invoice end to end.
7. **Emami Apps Admin Center.**
   - Grant `mt-command-centre` to the MT team.
   - In the app, under **People & settings**, give each person a role (Order desk, Approver, Finance) and their sales orgs or plants.

## 6. Retailer POs (EDI / bot / manual) to sales orders: replaces ZB2B_SALES_AUTO

Rules, corrections and the reasons for them: `docs/design/B2B_SO_LOGIC.md`. The app reads everything about these POs from SAP. That includes staging, the engine result per line, the order SAP created and its item status, A840 records, rules and runs. The app keeps only the four-eyes approvals and the "ask retailer" notes, which SAP has no place for.

### 6.1 Objects (package `ZMT_O2C`)

| Object | Type | Purpose |
|---|---|---|
| `ZMT_B2B_RULE`, `ZMT_B2B_RES`, `ZMT_B2B_RUN`, lock `EZMT_B2B_PO`, field `ZZMRP` on `BAPE_VBAPX` | DDIC | See `ddic/ZMT_B2B.tabl.txt`. VBAP-ZZMRP and all other B2B order fields already exist (checked in EDS 900 on 22-12-2026). |
| `ZCL_MT_B2B_SO_ENGINE` | Class | The engine. It is used by the job, by "Run now" and line decisions (DocRequestSet), and by the batch FM. |
| `ZMT_B2B_SO_CREATE` | Report | The job. Run it hourly from 06:00 to 22:00, plus a 00:00 sweep with `P_SWEEP = X`. |
| `ZSD_MODERN_TRADE_ECOMM_BTCH_DT` | FM (existing, **corrected**) | Fixes the freshness bug. Adds freshness at arrival and the MRP filter. The interface is kept and only optional parameters are added. |
| `ZI_MT_B2bPo`, `ZI_MT_B2bLine`, `ZI_MT_B2bRule`, `ZI_MT_B2bRun` | CDS | The B2bPoSet, B2bLineSet, B2bRuleSet and B2bRunSet entity sets, mapped in SEGW. |
| `ZI_MT_PoMrpRecord` (A840), `ZI_MT_MaterialMrp` (A926), `ZI_MT_BatchMrp` (A974) | CDS | ZMRP and ZNMR values valid today. The engine and the line view use them. |
| DCL `ZI_MT_B2BPO`, `ZI_MT_B2BLINE` | DCL | Restrict rows by sales org (V_VBAK_VKO). |

### 6.2 SEGW additions to `ZMT_O2C`

| Entity set | Source | Keys |
|---|---|---|
| B2bPoSet | `ZI_MT_B2bPo` | PoNo |
| B2bLineSet | `ZI_MT_B2bLine` | PoNo, PoItem |
| B2bRuleSet | `ZI_MT_B2bRule` | SoldTo, DistrChannel, ValidTo |
| B2bRunSet | `ZI_MT_B2bRun` | RunId |
| B2bSubstituteSet | Code in DPC_EXT (`B2BSUBSTITUTESET_GET_ENTITYSET`). Entity type: PoNo, PoItem, Material (keys), MaterialText, Crs, Level, FreshQty, Enough, Batch, Mrp, RemainingPct | PoNo, PoItem, Material |

DocRequestSet takes three new actions:
- `B2B_RUN` (payload `{docs:[{ref, poNos:[...], user}]}`, TestRun allowed);
- `B2B_LINE` (`type` = MAP_ARTICLE / ACCEPT_PO_PRICE / SUBSTITUTE / REMOVE_REJECTION);
- `B2B_RULE_SAVE`.

### 6.3 Activities, in this order

1. **SD customising:** create rejection reasons M1–M4 in VOV3. Check that 12 exists and what its text is. (TVAG is CHAR 2, so the logic file's "012" is 12.)
2. **DDIC:** create the objects in `ddic/ZMT_B2B.tabl.txt`. On the order side only **BAPE_VBAPX-ZZMRP** (CHAR 1) is new; the rest exists.
3. **Read-only checks while activating:**
   - the key fields of KOTG502;
   - the field names of ZMT_BATCH and ZSD_ECOM_SLOC (copied from the old FM);
   - account key Z13 on ZDO5, with Finance.
4. **CDS:** create the CDS views, then the class, then the corrected FM, then the report. Then do the SEGW changes and regenerate.
5. **Enhancement `ZB2B_MRP_NET_VAL_CHECK`** (message 711, in the order save): skip it for orders the engine creates. Use `IF sy-cprog = 'ZMT_B2B_SO_CREATE' OR zcl_mt_b2b_so_engine=>...` or, simpler, a memory flag set by the engine around the BAPI call. The engine has already checked MRP and price by the agreed rules, and 711 would refuse the lines it deliberately keeps as rejected.
6. **Test in DEV** with `P_TEST = X` on a copy of real POs. Compare the job log with the app's "Run now" check on the same POs. They must agree, because both use the same class.
7. **Cut-over:**
   - Stop the `ZB2B_SALES_AUTO` job.
   - Schedule `ZMT_B2B_SO_CREATE_HOURLY` and `ZMT_B2B_SO_CREATE_SWEEP` under a system user that has the MT roles and V_KONH_VKS for ZMRP.

## 7. Customer returns with reference to an invoice

This is the SAP standard return: VA01, Emami order type **ZRD1** (a copy of standard RE), "Create with reference" to the billing document. In S/4HANA the same steps are the Fiori app *Manage Customer Returns*. The app runs every step in one place:

1. **Return order.** It is created from the invoice. Customer, sales area, material, plant, batch and price are copied from the invoice. Each line can return at most what was invoiced, minus what earlier returns already took back. The order is saved with **billing block 08**.
2. **Goods received.** The returns delivery (**ZLR1**) and the goods receipt (movement **651**, blocked returns stock) are posted in one step. The quantity is what physically arrived, so a partial receipt is fine and the rest can follow later.
3. **Credit approved.** A second person (finance) releases billing block 08. This is four-eyes: never the person who created the return.
4. **Credit note.** The returns credit (billing type **ZBRE**) covers only the cases received and not yet credited, and gets its IRN.

GST: a credit note must be issued by **30 November after the end of the financial year** of the invoice (CGST Act, section 34). The app shows this date on every return and warns when it has passed.

### 7.1 Objects (package `ZMT_O2C`)

| Object | Type | Purpose |
|---|---|---|
| `ZI_MT_ReturnedQty` | CDS view | Return items (VBAK-VBTYP H) per invoice item (VBAP-VGBEL / VGPOS, VGTYP M). Rejected items do not count. |
| `ZI_MT_InvoiceReturnable` + DCL role `ZI_MT_INVOICERETURNABLE` | CDS view | Per invoice item: invoiced, already returned, unit price as invoiced, batch, plant. Rows are limited to the caller's sales orgs (V_VBRK_VKO). |
| `ZCL_MT_O2C_DOC` | Class (changed) | `CREATE_MEMO` with category RETURN uses `BAPI_CUSTOMERRETURN_CREATE`. `RECEIVE_RETURN` uses `BAPI_DELIVERYPROCESSING_EXEC` plus `WS_DELIVERY_UPDATE` (goods receipt). `BILL_MEMO` of a return uses `BAPI_BILLINGDOC_CREATEMULTIPLE` on the received returns deliveries. |

### 7.2 SEGW addition

| Entity set | Map to data source | Keys |
|---|---|---|
| InvoiceReturnableSet | `ZI_MT_InvoiceReturnable` | BillingDocument, RefItem |

The app always reads it with `$filter=BillingDocument eq '…'`.

### 7.3 Settings to confirm in the system (display only, change by your normal transport)

1. **Order type** for MT returns: **ZRD1** (TVARVC parameter `ZMT_RETURN_AUART` only if it ever changes). Billing type of the returns credit: **ZBRE** (passed to the billing BAPI; TVARVC `ZMT_RETURN_FKART` only if it changes). Check in VOV8 for ZRD1:
   - VOV8: billing block **08**;
   - document category H;
   - delivery type **ZLR1** (Returns Delivery) - confirmed in EDS 900;
   - order reason mandatory.
2. **Copy control billing → order** (VTAF, ZBI1 → ZRD1; and VTFL, ZLR1 → ZBRE):
   - item: copy quantity, pricing type **D** (copy prices unchanged) so the credit is at the invoice price;
   - batch copied;
   - "Update document flow" on, so ZI_MT_ReturnedQty sees the reference.
3. **Item category** for MT returns (REN or a copy):
   - billing relevance **A (delivery-related)**, so the credit equals the quantity received. Standard REN is B (order-related), which credits the ordered quantity even if fewer cases came back.
   - returns flag set.
4. **Delivery type ZLR1 / the MT return item category:**
   - movement type **651** (blocked returns stock);
   - storage location for returns per plant. The app sends `RT01` unless a plant-specific one is set later.
5. **Return reasons** (TVAU, texts TVAUT): R01 damaged in transit, R02 expired or near expiry, R03 wrong article or MRP, R04 excess over PO, R05 quality complaint, R06 recall. Use your own codes if they differ; the app reads the names from TVAUT.
6. **Signatures** (SE37): check `BAPI_CUSTOMERRETURN_CREATE` (RETURN_ITEMS_IN-REF_DOC / REF_DOC_IT / REF_DOC_CA, RETURN_TEXT) and `BAPI_DELIVERYPROCESSING_EXEC` (structures BAPIDELICIOUSREQUEST / BAPIDELICIOUSCREATEDITEMS) on your release. Neither BAPI may commit inside, because the class commits once, together with the idempotency row.
7. **Roles for the gateway user:** V_VBAK_AAT for the return order type, V_LIKP_VST (create) for the plants' shipping points, V_VBRK_FKA for ZBRE. MT sales orgs and plants only.

### 7.4 After the goods receipt (outside the app for now)

Returned stock stays in **blocked returns stock** until quality decides: to unrestricted (453) or scrapped (551). This is done in MIGO by the plant. A quality decision step in the app is a possible later addition.

## 8. Customer ledger in T format (statement of account)

The app shows each customer's ledger for a period: opening balance, then every invoice, debit note, receipt, credit note, returns credit and cancellation, then the closing balance. Two views are offered: T format (Dr / Cr, balance b/d and c/d) and date-wise with a running balance. Both download as PDF and Excel. This is the FBL5N view with open and cleared items, and it reads only.

| Object | Type | Purpose |
|---|---|---|
| `ZI_MT_CustomerLedger` + DCL role `ZI_MT_CUSTOMERLEDGER` | CDS view | BSID (open) UNION ALL BSAD (cleared) line items. Normal items only (UMSKZ blank). Amount is signed by SHKZG. Rows are limited to the caller's company codes (F_BKPF_BUK). |
| `ZI_MT_CustomerMonthBalance` + DCL role | CDS view | Balance per customer and posting month, used for the opening balance without scanning all history. |

**SEGW:** CustomerLedgerSet → `ZI_MT_CustomerLedger` (keys CompanyCode, Customer, FiscalYear, AccountingDoc, Item). CustomerMonthBalanceSet → `ZI_MT_CustomerMonthBalance`.

**To confirm:**
1. **Indexes:** BSID / BSAD have the index KUNNR + BUDAT (standard index 1 on BUKRS, KUNNR, …). The app always filters by customer and posting date.
2. **Document types:** RV (billing), DZ (payment), DG / DR (manual credit / debit notes), AB (clearing). The app names them; other types show their code.
3. **Special G/L items** (UMSKZ, for example down payments A) are left out. Add them as a separate block if finance wants them on the statement.
4. **Gateway user:** F_BKPF_BUK display (03) for the MT company codes only.

## 9. Credit position before a credit release, and credit / debit memo requests

Emami SD types (EDS 900, sales area EM01 / 30 / 10, confirmed by SD on 22-12-2026):

| Flow | Order type | Delivery | Billing | Billing block |
|---|---|---|---|---|
| MT sales order | ZOD1 Depot Sales | ZLF1 | ZBI1 Domestic Invoice (cancel S1) | - |
| Credit memo request | ZCR1 Cr Req Norm w ref | - | ZCR1 Credit Memo (cancel S2) | 08 Check Credit Memo |
| Debit memo request | ZDR1 Dr Req Norm w ref | - | ZDR1 Debit Memo | 09 Check Debit Memo |
| Customer return | ZRD1 Depot Rtrns | ZLR1 Returns Delivery | ZBRE Credit for Returns (cancel S2) | 08 |

| Object | Type | Purpose |
|---|---|---|
| `ZI_MT_CreditLimit` + DCL role `ZI_MT_CREDITLIMIT` | CDS view | KNKK credit limit per customer and credit control area (F_KNKA_KKB). Entity set **CreditLimitSet**, keys Customer, CreditArea. |
| `ZCL_MT_O2C_DOC` | Class (changed) | `CREATE_MEMO` CREDIT_REQ / DEBIT_REQ creates ZCR1 / ZDR1 with `BAPI_SALESDOCUMENT_CREATE` (with reference to the invoice when given); `BILL_MEMO` bills them order-related with the order type's billing type. Types can be overridden by TVARVC parameters `ZMT_CREDIT_AUART`, `ZMT_DEBIT_AUART`, `ZMT_RETURN_AUART`, `ZMT_RETURN_FKART`; the claim price goes into the condition named in `ZMT_MEMO_PRICE_KSCHL` (leave empty to let SAP price it). |

The exposure the app shows = open items (BSID) + delivered not billed + ordered not delivered, from the existing sets; only the limit is new.

