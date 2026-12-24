# MT Command Centre: SAP requests, objects, OData services and the jobs left for you

22 Dec 2026 · package **ZEMAMI** · nothing in standard SAP or in any existing Z object was changed

## 1. Transport requests

| System | Request | Task | Owner | Goes to | What it carries |
|---|---|---|---|---|---|
| **ECC** EDS 900 (backend) | **EDSK9B0F8C** "MT Command Centre: SAP objects ZMT_O2C (Claude)" | EDSK9B0F8D | 90008780 | EQS 900, then production ECC | 119 entries: the objects in section 2, plus the old package line (see below) and the system-alias row of the EDS test registration |
| **Gateway hub** NGD 100 | **NGDK906191** "MT Command Centre: hub registration ZMT_O2C_SRV (Claude)" | NGDK906192 | IT_FCOMMON | NGQ 101, then production hub NWP | The hub registration of ZMT_O2C_SRV: model `ZMT_O2C_MDL_0001_BE`, service group `ZMT_O2C_SRV_0001`, ICF service `ZMT_O2C_SRV`, and the system-alias row (table contents of /IWFND/I_MGDPIM) |

Import order: **ECC request first, then the hub request.** The hub reads the model from the backend when the service is first called.

Before you release **EDSK9B0F8C**, take out its line `R3TR DEVC ZMT_O2C`, the old empty package you asked me to leave. Otherwise it would create that package in quality and production.

## 2. SAP objects created in EDS 900 (all active, package ZEMAMI)

| Type | Count | Objects |
|---|---|---|
| Gateway service (backend) | 4 | `IWSV ZMT_O2C_SRV` version 1, `IWMO ZMT_O2C_MDL` version 1, `IWOM ZMT_O2C_MDL_0001_BE`, `IWSG ZMT_O2C_SRV_0001` |
| ICF service | 1 | `/sap/opu/odata/sap/ZMT_O2C_SRV` (EDS local registration with alias LOCAL, used for testing) |
| Gateway classes | 2 | `ZCL_ZMT_O2C_MPC` (model), `ZCL_ZMT_O2C_DPC` (data provider) |
| Logic classes | 4 | `ZCL_MT_O2C_DOC` (documents), `ZCL_MT_B2B_SO_ENGINE` (retailer PO to sales order), `ZCL_MT_SUPPLY_PROTECT`, AMDP `ZCL_MT_O2C_AMDP` |
| CDS views | 19 | `ZI_MT_SalesOrder`, `SoConfQty`, `SoDlvQty`, `Delivery`, `DeliveryItem`, `Billing`, `OpenItem`, `CustomerLedger`, `CustomerMonthBalance`, `InvoiceReturnable`, `ReturnedQty`, `CreditLimit`, `MaterialMrp`, `BatchMrp`, `PoMrpRecord`, `B2bPo`, `B2bLine`, `B2bRule`, `B2bRun` |
| CDS views, stock + STO (23 Dec 2026) | 18 | STO: `ZI_MT_StoItem`, `StoLane` and their 6 helpers. Stock: `ZI_MT_FgMat` (FERT + FRT2 with Emami MARA fields ZBRANDCODE / ZSALESBRAND / ZSKUGRCODECRS / ZSKUGROUPCRS ...), `FgStock` (MCHB per batch), `FgDlvQty`, `FgOrderQty`, `FgReq` (VBBE), `StockMove` (MSEG + T156T), `PiDocOfMove` (ISEG), `MatStock` (MARD) |
| CDS value helps | 20 | `ZI_MT_SalesOrgVH`, `DistChannelVH`, `DivisionVH`, `OrderTypeVH`, `OrderReasonVH`, `BillingBlockVH`, `DeliveryBlockVH`, `DeliveryPriorityVH`, `CustomerGroupVH`, `MaterialGroupVH`, `PlantVH`, `ShippingPointVH`, `StorageLocationVH`, `CustomerVH`, `ShipToVH`, `MaterialVH`, `CustomerMaterialVH`, `RejectionReasonVH`, `BillingTypeVH`, `PurchasingDocTypeVH` |
| CDS table functions (HANA) | 4 | `ZTF_MT_Availability`, `ZTF_MT_BatchStock`, `ZTF_MT_BopWorklist`, `ZTF_MT_LastShippedBatch` |
| Access control (DCL) | 11 | `ZI_MT_SALESORDER`, `DELIVERY`, `BILLING`, `OPENITEM`, `CUSTOMERLEDGER`, `CUSTOMERMONTHBALANCE`, `INVOICERETURNABLE`, `CREDITLIMIT`, `CUSTOMERVH`, `B2BPO`, `B2BLINE` (sales-org based: V_VBAK_VKO / V_VBRK_VKO / F_KNKA_KKB); plus 4 plant-based roles added 23 Dec: `ZI_MT_STOITEM`, `FGSTOCK`, `MATSTOCK` (M_MATE_WRK) and `STOCKMOVE` (M_MSEG_WMB) |
| Tables | 9 | `ZMT_DOC_IDEMP`, `ZMT_B2B_RULE`, `ZMT_B2B_RES`, `ZMT_B2B_RUN`, `ZMT_SP_OBJ`, `ZMT_SP_GRP`, `ZMT_SP_CHR`, `ZMT_SP_BQTY`, `ZMT_SP_LOG` |
| Append structure | 1 | `ZAMT_BAPE_VBAPX`: field ZZMRP on the BAPI extension structure BAPE_VBAPX. An append is SAP's own enhancement technique, not a modification |
| Data elements / domains | 18 + 18 | `ZMT_ACTION`, `APP_USER`, `B2B_AMT`, `B2B_OUTCOME`, `B2B_PRICE_MODE`, `B2B_QUEUE`, `B2B_TOL`, `DOC_REF`, `FLAG`, `REQUEST_ID`, `RESULT_JSON`, `SP_BUCKET`, `SP_CHAR`, `SP_ID`, `SP_MODE`, `SP_NAME`, `SP_QTY`, `SP_VALUE` (same name for the domain and the data element) |
| Lock objects | 2 | `EZMT_DOC_IDEMP`, `EZMT_B2B_PO` |
| Function group | 1 | `ZMT_O2C` with update module `Z_MT_IDEMP_SAVE` |
| Reports | 3 | `ZMT_B2B_SO_CREATE` (background job), `ZMT_DOC_IDEMP_CLEANUP` (background job), `ZMT_O2C_DDIC_SETUP` (one-time DDIC generator, already run; it need not run in production because the transport carries the tables) |

Left alone by rule:
- the package **ZMT_O2C** (yours to delete);
- `ZSD_MODERN_TRADE_ECOMM_BTCH_DT`;
- `ZABAPE_VBAPX`;
- your own inactive objects.

## 3. OData services to activate in production

There is **one** OData service. The app needs nothing else from SAP Gateway: every read, value help and document action goes through it.

| Service | Version | Entity sets | Backend class | Hub system alias |
|---|---|---|---|---|
| **ZMT_O2C_SRV** (namespace /SAP/, model ZMT_O2C_MDL) | 0001 | 48: 42 CDS sets (incl. StoItem, StoLane, FgMat, FgStock, FgOrderQty, FgReq, StockMove, MatStock added 23 Dec) + `AvailabilitySet`, `BatchStockSet`, `BopWorklistSet`, `LastShippedBatchSet`, `B2bSubstituteSet`, `DocRequestSet` (the only one that writes) | `ZCL_ZMT_O2C_DPC` / `ZCL_ZMT_O2C_MPC` | the alias that points to production ECC (on NGD: **GW_ECC**, RFC ED1CLIN900) |

Steps after the imports into production:

1. **Production ECC.** The ECC request registers the backend service by itself; nothing needs to be activated there. Check it in `/IWBEP/REG_SERVICE` (ZMT_O2C_SRV shows class ZCL_ZMT_O2C_DPC). Leave the ECC ICF node `ZMT_O2C_SRV` **inactive** in production, because all traffic should come through the hub. Fewer open endpoints is the VAPT standard.
2. **Production hub NWP**, `/IWFND/MAINT_SERVICE`:
   - Check that **ZMT_O2C_SRV** is listed with a system alias pointing to production ECC client 900.
   - If NWP's alias for production ECC is not named GW_ECC, add the right alias under "System Aliases" and remove GW_ECC from the service.
   - Use the alias that ZTMS_SRV / ZLIFE_INS_SRV already use in NWP.
3. **SICF on NWP:** activate the node `/sap/opu/odata/sap/ZMT_O2C_SRV` if it arrived inactive.
4. **Clear the model cache** for this model only:
   - on NWP: `/IWFND/CACHE_CLEANUP`, untick "all models", model `ZMT_O2C_MDL_0001_BE`;
   - on production ECC: `/IWBEP/CACHE_CLEANUP`.
5. **Test in `/IWFND/GW_CLIENT`** on NWP with these calls:
   - `/sap/opu/odata/sap/ZMT_O2C_SRV/ZI_MT_SalesOrgVH?$format=json` should return 200;
   - `/sap/opu/odata/sap/ZMT_O2C_SRV/BopWorklistSet?$top=5&$format=json` should return 200;
   - `/sap/opu/odata/sap/ZMT_O2C_SRV/ZI_MT_FgStock?$top=5&$format=json` and `ZI_MT_StockMove?$top=5&$format=json` should return 200.
   - Users of the stock screens need plant authorisation M_MATE_WRK (display) and M_MSEG_WMB in production ECC; most stores / CFA users already have it.
6. **Company API gateway:** ask the gateway team to allow `/api/NWP/ZMT_O2C_SRV` for GET and POST, the same as `/api/NGD/...` today. Then set on the production server:
   - `MTCC_SAP_ODATA_BASE=<gateway>/api/NWP/ZMT_O2C_SRV`
   - `MTCC_SAP_AUTH=gateway`
   - `MTCC_SOURCE=odata`
7. Repeat J2 (roles), J3 (VOV3), J4 (TVARVC, optional) and J5 (jobs) in production ECC.

## 4. Your jobs, in order

**J1. Connect the dev app to SAP: DONE (22 Dec).** I registered ZMT_O2C_SRV on the NGD hub with alias GW_ECC (pointing to EDS 900), in request NGDK906191.
- The dev backend now reads and writes SAP through the company API gateway (`/api/NGD/ZMT_O2C_SRV`), the same route Logistic Hub uses.
- The app holds no SAP password.
- Set `MTCC_SAP_WRITES=off` on dev if you want the app read-only while you test the screens.

**J2. Authorisations (PFCG)** for the gateway or technical user, and for the app's users:

| Purpose | Authorisation objects |
|---|---|
| Start the service | S_SERVICE for ZMT_O2C_SRV (on the hub and on ECC) |
| Read | V_VBAK_VKO, V_VBRK_VKO, V_LIKP_VST, M_MATE_WRK, F_KNKA_KKB, F_BKPF_BUK (EM01) |
| Write | V_VBAK_AAT (ZOD1, ZRD1, ZCR1, ZDR1), V_VBRK_FKA (ZBI1, ZBRE, ZCR1, ZDR1), M_MSEG_BWA (601 / 651), V_KONH_VKS if you set a memo price condition |
**J3. Rejection reasons (VOV3), one decision and one creation.**
- Reason **12** exists as "Order Cancelled by Sales". The B2B engine uses 12 for "price difference beyond tolerance", as the old ZB2B logic did. Keep 12, or name a new code and I will switch the engine.
- Create **M1** "Material excluded for the customer", **M2** "Material blocked for sales", **M3** "MRP not available in stock" and **M4** "Fresh stock not available". None of them exists yet.

**J4. TVARVC (STVARV).** Nothing is needed for the order and billing types: the code defaults are ZRD1 / ZBRE / ZCR1 / ZDR1. Optional entries:
- `ZMT_SP_ACTIVE = X` switches supply protection on. It is off today.
- `ZMT_MEMO_PRICE_KSCHL = <condition type>` makes credit/debit memo requests carry the claim amount as a manual condition. Blank means SAP prices them itself.

**J5. Background jobs (SM36).** None exists yet.
- `ZMT_B2B_SO_CREATE`: same frequency as ZB2B_SALES_AUTO today. Stop ZB2B_SALES_AUTO only when you switch over.
- `ZMT_DOC_IDEMP_CLEANUP`: weekly.

**J6. Test end to end in DEV.** The app is on live SAP data now. Use it with `MTCC_SAP_WRITES=off` first if you prefer, then with writes on.

**J7. Transport.** After testing, take `R3TR DEVC ZMT_O2C` out of EDSK9B0F8C. Then release **EDSK9B0F8C** (ECC) first and **NGDK906191** (hub) second. Follow section 3 in quality and in production.

**J8. Delete package ZMT_O2C** (empty) whenever convenient.

## 5. Built in SAP, and what is still left

**Stock transport orders (built 23 Dec 2026, class `ZCL_MT_O2C_DOC`, task EDSK9B0F8D):** all eight STO actions now run in SAP through `DocRequestSet`, with the same idempotency, test-run and authorisation rules as the sales actions.

| Action | SAP | Checks before anything is posted |
|---|---|---|
| CREATE_STO | `BAPI_PO_CREATE1` | two different plants; order type, purchasing org and group copied from the last STO of the same lane (else TVARVC `ZMT_STO_BSART` ZST, `ZMT_STO_EKORG` CSTO, `ZMT_STO_EKGRP` FGO); company code of the receiving plant; header text "MT Command Centre - user: note" |
| CHANGE_STO | `BAPI_PO_CHANGE` | quantity / delivery date per item, or delete (refused while a delivery exists) |
| STO_DELIVERY | `BAPI_OUTB_DELIVERY_CREATE_STO` | only the open quantity (ordered less already on deliveries, PO history 8) |
| STO_DELETE_DELIVERY | `BAPI_OUTB_DELIVERY_CHANGE` (DLV_DEL) | only a delivery whose goods issue is not posted |
| STO_GI | `WS_DELIVERY_UPDATE` (641) | the delivery waiting for goods issue |
| STO_REVERSE_GI | `WS_REVERSE_GOODS_ISSUE` (VL09) | refused once goods are received or the delivery is invoiced |
| STO_INVOICE | `BAPI_BILLINGDOC_CREATEMULTIPLE` | issued deliveries that still need billing |
| STO_RECEIVE | `BAPI_GOODSMVT_CREATE` (101, per batch, against the delivery item) | quantity ≤ what is in transit per batch (PO history 6 less 1); storage location = STO item's, else the batch's code if the receiving plant has it, else TVARVC `ZMT_STO_GR_LGORT`; close short = PO item "delivery completed", the rest is reported as transit loss |

Tested in EDS 900 with test runs only (nothing kept): create, change, delivery, delete delivery, goods issue, reverse goods issue and goods receipt (SAP's own posting simulation) pass; over-receipt, reversal of an invoiced delivery and same-plant STOs are refused with clear messages. **No real STO document has been created yet** - the first real one should be made by a user on dev.

Authorisations the STO users need in ECC: `M_BEST_WRK`, `M_BEST_BSA`, `M_BEST_EKO` (create / change), `V_LIKP_VST` (deliveries), `M_MSEG_BWA` 101 + `M_MSEG_WMB` (goods receipt), `V_VBRK_VKO` / `V_VBRK_FKA` (STO invoice).

**Sales document actions (built 23 Dec 2026, same class and task):** every action the app offers now runs in SAP.

| Action | SAP | Checks before anything is posted |
|---|---|---|
| CHANGE_SO | `BAPI_SALESORDER_CHANGE` (simulation in a test run) | customer PO, PO valid to (Emami field VBAK-PO_VAL_DATE), delivery / billing block (not once billed), item quantity (never below delivered), date, delivery priority, rejection (not once delivered), new items |
| CHANGE_SO credit release | `SD_ORDER_CREDIT_RELEASE` (as VKM3) | only a credit-blocked order, on its own, with `V_KNKK_FRE` for the order's credit area |
| REVERSE_GI | `WS_REVERSE_GOODS_ISSUE` (SAP's own simulation in a test run) | goods issue posted, delivery not invoiced (names the invoice to cancel first) |
| DELETE_DELIVERY | `BAPI_OUTB_DELIVERY_CHANGE` (DLV_DEL) | goods issue not posted |
| CANCEL_BILLING | `BAPI_BILLINGDOC_CANCEL1` | not itself a cancellation; no return / memo request refers to it; receivable not cleared; already cancelled = answers with the existing cancellation |
| APPLY_ALLOCATION | `BAPI_SALESORDER_CHANGE` | refused if SAP's confirmed quantity is no longer the one the plan was made on; sets the item's delivery priority; where the plan gives more, SAP re-checks availability of the order. ECC has no BAPI that takes a confirmation away: a lower plan sets the priority and SAP keeps the confirmation until the next rescheduling run (V_V2) - the app says so on the line |

Also fixed: the sales goods issue (POST_GI) read the return code after a loop instead of after the SAP call, so a clean goods issue with no messages could be reported as failed. The allocation worklist now reads the retailer PO validity from VBAK-PO_VAL_DATE / VAL_EXT_DATE (it read BNDDT, which Emami leaves empty).

Tested in EDS 900 with test runs only (nothing kept): order change, delivery deletion, goods issue reversal and allocation pass; wrong states are refused with clear messages. **Invoice cancellation could not be test-run in EDS:** SAP answers "Accumulation table is locked for same Buyer ID" (an Emami enhancement, looks like the TCS accumulation) and "Document 7895124764 is currently being processed" - please have Basis check SM12 for old locks on DEV; the app shows SAP's message as it is.

Additional authorisations: `V_VBAK_AAT` (order type), `V_KNKK_FRE` (credit release, finance only).

## 6. Decisions taken (as chief architect)

- **Code-based Gateway service, not a SEGW project.** It does what SEGW's "reference data source" generates (SADL over the CDS views), but it can be created and versioned from source. SADL names the CDS sets after their views (`ZI_MT_SalesOrder` …), and the app maps them.
- **NW 7.50 rules applied:**
  - date windows are applied in the reader, not in the views;
  - no `upper()` (search uses SAP's match-code fields);
  - the credit status is read from VBUK.
- **Reserved words** forced the field names RESULT_JSON, PARTIAL_CNT and SP_MODE, and the table name ZMT_SP_BQTY.
- **Numbers** in JSON go through SAP's conversion exits (ALPHA). The app shows document numbers without leading zeros, as SAP GUI does.
- **MT sales area only:** orders, deliveries, billing and open items are filtered to EM01 / 30 / 10 inside the database. Open items join the customer's sales area (KNVV): 3,968 rows in 1.2 s instead of 38,751 rows in 9.5 s.
- **Hub route:** ECC stays behind the NGD hub and the company API gateway. No SAP password sits on the app server.
- **Access:** only emamigroup.com accounts can use the app. Every SAP call carries the employee's email (`X-Emami-User`) for the audit trail.

## 7. Can I create SAP objects through Chrome?

**Yes.** Everything above was created through ADT (the same REST interface Eclipse uses) and SAP GUI for HTML in your Chrome session, in DEV only. Eclipse was not needed.

## 8. Leftovers removed (23 Dec 2026)

Two unused, never-activated DDL sources from a first attempt, `ZI_MT_BATCHMRPROW` and `ZI_MT_BATCHMRPNOW`, were deleted with your OK (NW 7.50 does not know `$session.system_date`; the MRP is read through `ZI_MT_BatchMrp`). Their deletion is recorded in task EDSK9B0F8D of EDSK9B0F8C (TADIR delete flag X until the request is released); nothing else changed.

## 9. Simulation for testing in production (24 Dec 2026)

`ZCL_MT_B2B_SO_ENGINE` changed in EDS (request EDSK9B0F8C, active). No OData model change, so nothing to do on NGD.

- **Simulate a retailer PO in SAP.** New DocRequestSet action `B2B_SIMULATE`: any PO, including converted ones, all its lines, as if it were a new order. It applies the same rules as the job, then `BAPI_SALESORDER_SIMULATE` (price, tax, confirmed quantity and date, SAP messages). It never saves, never locks and never changes staging. In the app, use "Simulate in SAP" on a PO.
- **PO check ("Run now").** For up to 20 POs, the check now also shows SAP's own order simulation. Rejected lines are priced "as if accepted" but are not counted in the order total.
- **Fixed (was already there):**
  - The staging loader writes customer numbers without leading zeros (`28418`). The engine now converts them (ALPHA) when it reads a PO. Before this, the customer's freshness (ZMT_CUST), the customer rule (ZMT_B2B_RULE) and the duplicate-order check silently missed these POs.
  - The ZSLP price check sent an empty ship-to partner, which SAP rejected ("Specify either address number or address handle").
- **Tested in EDS (nothing saved):** converted PO 4061993894, line 1: ₹494.70 + ₹24.74 tax, 120 confirmed on 24 Dec. POs without a customer, or with a customer that has no KNA1 record in EDS (28418, 30904), show SAP's message instead.
- **"Check only" switch (app, Admin > System).** An admin with a reason switches it on while people test with real data. Every check and simulation still runs; every posting is refused by the server and the buttons are disabled. Recommended: on in production until UAT sign-off. The server default can be set with `MTCC_CHECK_ONLY=on`.
