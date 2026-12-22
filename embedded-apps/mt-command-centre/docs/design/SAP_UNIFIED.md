# ZMT_O2C_SRV - unified SAP design (rev 2)

Decision: the owner's design (`D:\EmamiApps\Order_to_Cash\mt-command-centre\sap\eclipse-adt`, "A") is the base:
typed entity sets, SHA1 ETag, BOP run log + LPRIO + SDV03V02 rescheduling + reconcile, STO chain, ZMT_DOC_IDEMP
doc-number register, message class ZMT. Rev 1 objects of this app ("B") are folded in. One SEGW project
**ZMT_O2C_SRV**, DPC `ZCL_ZMT_O2C_SRV_DPC_EXT`, package ZMT_O2C. B's project ZMT_O2C, `ZCL_ZMT_O2C_DPC_EXT`
and `ZCL_MT_O2C_DOC` are withdrawn.

Target: ECC 6.0 EHP8, NetWeaver 7.50 syntax at most (no `+=`, no `TO ONE`, no `upper()`, no `define view entity`).
**Check before build:** the database must be HANA for the AMDP / table functions; otherwise rewrite them in Open SQL.
**Check:** CDS view 27 needs India GST tables J_1IG_INVREFNUM and J_1IG_EWAYBILL.

## Faults found in rev 1 (B) - fixed by the merge
1. `lv_sub += 1` (7.54) - use `lv_sub = lv_sub + 1`.
2. CDS `LEFT OUTER TO ONE JOIN`, `upper()` (7.51+) - removed.
3. AMDP read `cmgst` from VBAK - it is in VBUK.
4. Batch split read LIPS before COMMIT - create, commit, then change; delete the delivery if the change fails.
5. `IMPORTING return = lt_commit` table vs structure - type dump.
6. `post_gi` used sy-subrc after LOOP; returned a fake material document - read VBFA 'R'.
7. Missing CAST on `get_dp_facade( )`.
8. Idempotency lookup before the lock - lock first (ENQUEUE_E_TABLE), then look up.
9. DCL roles missing for some views; table functions without authority check.
10. Worklist at item level with schedule line 0001 - A's schedule-line worklist is used.
11. APPLY_ALLOCATION sent by Node but rejected by ABAP - BOP apply now via BopRunHeaderSet (A).

## Faults noted in A - to fix in the unified build
- Billing create without V_VBRK_FKA / V_VBRK_VKO check before posting.
- Several delivery-create BAPIs in one LUW - commit per order.
- Delivery "simulate" consumes numbers - offer delivery check without create.
- Delivery read without Material / Batch / sub-items; STO goods receipt without batch.
- V_V2 re-confirms every order of the material + plant (not only MT) - SD team to decide a variant restricted to MT
  order types, or product allocation.
- SDV03V02 selection names S_MATNR / S_WERKS unverified - check in SE38 before go-live.

## Unified contract (all POST carry IdempotencyKey; SimulateOnly where the BAPI has a test run)

Reads: BopWorklistSet, BopAvailabilitySet + AtpRecheck, DemandBucketSet, CashOpenItemsSet, DocumentFlowSet,
BopRunHeaderSet / BopRunItemSet, StockTransportOrderSet / ItemSet, StoLaneVHSet, SalesOrderListSet,
DeliveryListSet, DeliveryItemListSet (batch, HSDAT, VFDAT, EAN, UECHA), BillingListSet, BatchStockSet,
LastShippedBatchSet, AvailabilityQuickSet, AsnSet, AppointmentSet, 17 value helps (Code, Text from SAP text table,
SearchText): SalesOrg, DistChannel, Division, OrderType, OrderReason, BillingBlock, DeliveryBlock,
DeliveryPriority, CustomerGroup, MaterialGroup, Plant, ShippingPoint, StorageLocation, Customer, ShipTo, Material,
CustomerMaterial.

| Area | Operation | ECC object |
|---|---|---|
| Sales order | SalesDocumentSet POST (ORDER / CREDIT_REQ / DEBIT_REQ / RETURN via ZMT_DOCTYPE_MAP; + PoValidTo, Source) | BAPI_SALESORDER_CREATEFROMDAT2 |
| | SalesDocumentChangeSet POST (header, items I/U/D, ABGRU, schedule lines, conditions, partners; ExpectedEtag) | BAPI_SALESORDER_CHANGE |
| | ReleaseBillingBlock, ReleaseCredit | BAPI_SALESORDER_CHANGE / credit release FM |
| | GET SalesDocumentSet $expand=Items,ScheduleLines,Partners,Messages | VBAK/VBAP/VBEP/VBPA |
| Delivery | OutboundDeliverySet POST, items with Batches[] (batch split after commit, SAP rechecks stock + shelf life) | BAPI_OUTB_DELIVERY_CREATE_SLS + BAPI_OUTB_DELIVERY_CHANGE |
| | DeliveryChangeSet, PickDelivery, PostGoodsIssue, ReverseGoodsIssue, DeleteDelivery | BAPI_OUTB_DELIVERY_CHANGE, WS_DELIVERY_UPDATE, WS_REVERSE_GOODS_ISSUE |
| ASN / appointment | AppointmentSet (ZMT_APPT, + VBELN_VL, DC_SLOT, GATE), AsnSet (new ZMT_ASN; after PGI; items from LIPS; optional DESADV output) | Z tables, NAST |
| Billing | BillingDocumentSet POST/GET (with V_VBRK checks), CancelBillingDocument | BAPI_BILLINGDOC_CREATEMULTIPLE / _CANCEL1 |
| Customer ledger | CustomerLedgerSet (ZI_MT_CustomerLedger: BSID + BSAD, signed) and CustomerMonthBalanceSet for the opening balance; T format / date-wise statement, read only | CDS over BSID / BSAD, DCL F_BKPF_BUK |
| Customer return | Return with reference to an invoice: InvoiceReturnableSet (ZI_MT_InvoiceReturnable: invoiced - already returned), CREATE_MEMO RETURN (copy from invoice, billing block 08), RECEIVE_RETURN (returns delivery LR + goods receipt 651), BILL_MEMO (credit for received quantity only) | BAPI_CUSTOMERRETURN_CREATE, BAPI_DELIVERYPROCESSING_EXEC + WS_DELIVERY_UPDATE, BAPI_BILLINGDOC_CREATEMULTIPLE |
| STO | StockTransportOrderSet POST/GET, StoChangeSet, CreateStoDelivery, PostGoodsIssue, BillingDocumentSet (STO_INV), ReceiveStockTransportOrder (+Batch), ReverseStoReceipt | BAPI_PO_CREATE1 / _CHANGE, BAPI_OUTB_DELIVERY_CREATE_STO, BAPI_GOODSMVT_CREATE / _CANCEL |
| BOP | BopRunHeaderSet deep insert (LPRIO + SDV03V02 job + reconcile), app auth object ZMT_BOP (16) | BAPI_SALESORDER_CHANGE, SDV03V02 |
| Bulk | DocRequestSet (B's envelope) dispatching to the typed services: CREATE_SO, CHANGE_SO, CREATE_DELIVERY, CHANGE_DELIVERY, PICK, POST_GI, REVERSE_GI, CREATE_BILLING, CANCEL_BILLING, CREATE_STO, STO_DELIVERY, STO_RECEIVE, APPLY_ALLOCATION, ASN | ZCL_MT_DOC_REQUEST |

Only GET / POST / PUT (the Azure gateway blocks MERGE, DELETE and $batch).

## Reuse of Logistic Hub (ZTMS_SRV, live on EDS 900)
- ZCL_TMS_STO / ZCL_TMS_PROC already implement STO create (ZUB same state, ZST inter-state), OBD from STO, PGI,
  shipment, STO billing ZBST, MIGO, reversals and STATUS. ZCL_MT_STO_SERVICE should call them where their behaviour
  fits (document type by state, purchasing org CSTO / group FGO via TVARVC) and add what MT needs (lane table,
  storage location, batch on receipt, delivery date).
- Until ZMT_O2C_SRV exists, the app may READ live ZTMS_SRV sets through its own settings (MTCC_TMS_ODATA_BASE):
  PlantSet, DepotSet, DpStockSet, DpLotSet (batch shelf life), DpStoSet, DpTransitSet, OutDeliverySet,
  VendorSet. Writes stay off.

## Unified DDIC
ZMT_BOP_RUNLOG, ZMT_BOP_RUNITEM, ZMT_APPT (extended), ZMT_ASN (new), ZMT_BOP_LOCK + EZMT_BOP, ZMT_DOC_IDEMP
(keys IDEMP_KEY, OBJECT_TYPE, DOC_NUMBER; non-key REF, APP_USER, CREATED_BY, CREATED_AT, RESULT; object types VBAK,
VBCH, RELB, LIKP, LKCH, PICK, PGI, PGIR, LKDL, VBRK, CANC, STO, STCH, STDL, STGR, GRRV, APPT, ASN),
ZMT_DOCTYPE_MAP, ZMT_STO_LANE, message class ZMT.

## Live SAP services in the hub (inventory 20 Dec 2026)
No live service gives sales orders / deliveries / invoices at document level - the app stays on demo data for those
until ZMT_O2C_SRV is active. Usable later, read-only, through the app's OWN settings (MTCC_*), never another app's env:
- ZMM_BOM_COST_SRV (NGD/NGQ/NWP, BOM Cost Explorer): SoPriceSet (latest selling price, MRP, net price per material /
  sales area / customer), SoPricingSet (condition lines), SoAreaVHSet (sales org + channel texts), SoFilterVHSet
  (customer group texts) -> PO price check and MRP check.
- ZIT_DISP_INTL_ANALYTICS_SRV (NGD, Dispatch Tracker): invoice dispatch / proof of delivery / turnaround (needs its
  LoginSet priming POST) -> POD and delivery delay on the invoice.
- Publicity Expenses NSV views ZC_ATLBTL_NSV (NWP): monthly net sales by sales org / channel -> MT channel trend.
- Logistic Hub ZTMS_SRV (EDS 900): PlantSet, DpLotSet (batch shelf life), DpStoSet, DpTransitSet; STO writes via
  ZCL_TMS_STO / ZCL_TMS_PROC classes reused inside ZMT_O2C_SRV.
- Order to Cash RFC Z_SD_O2C_ACTION (SOAP, EDS): not proven live, one document per call, no GI / billing - fallback only.

## Reuse check of other apps' SAP services (20 Dec 2026)
Rule: reuse a service another app already has before adding anything to ZMT_O2C_SRV. Read only, through this app's own
MTCC_* settings. Checked in the sources of every hub app:

| Need | Already in another app | Used here |
|---|---|---|
| Customer master (KNA1 + KNVV sales area) | Order to Cash RFC Z_SD_O2C_ACTION, CUSTOMER_SEARCH (number, name, GSTIN, sort term; max 100) | Yes: sold-to search in RFC mode (valuehelp.js) |
| Retailer article (KNMT) and material / EAN | Z_SD_O2C_ACTION, MATERIAL_SEARCH | Yes: material and retailer-article search in RFC mode |
| Orders, deliveries, invoices, open items | Z_SD_O2C_ACTION, LIST_ORDERS / LIST_DELIVERIES / LIST_INVOICES / LIST_OPEN_ITEMS / LIST_BACKORDERS | Yes, already (sap.js list / worklist) |
| SO and delivery create | Z_SD_O2C_ACTION, CREATE_SO / CREATE_DELIVERY | Yes, already (rfcWrite) |
| Customer list for transport | ZTMS_SRV CustomerSet | No: KNA1 only (no sales area, customer group or ship-to), first 5000 numbers, one Kunnr filter |
| Batch stock with dates, plant stock, stock in transit, STO, IRN / e-way bill | ZTMS_SRV DpLotSet, DpStockSet, DpTransitSet, DpStoSet, StoCreate / PoStep, OutDeliverySet, TripInvoiceSet | Next, when ZTMS_SRV is reachable from the hub (tmsSap.js marks it not yet created on every system) |
| Selling price / MRP history | ZMM_BOM_COST_SRV SoPriceSet (from past orders, not condition records) | Hint only; the B2B engine needs A926 / A974 / ZP12, so ZI_MT_* stays |
| Credit limit / exposure (KNKK) | ZCREDIT_ADV_SRV CustomerSet (needs SalesOrg) | Next, once confirmed deployed |
| Proof of delivery, transit time | ZIT_DISP_INTL_ANALYTICS_SRV (Dispatch Tracker) | Next |

Not found anywhere, so still built in ZMT_O2C_SRV: ship-to partners (KNVP WE), customer group (KNVV KDGRP),
sales status (MVKE VMSTA), storage-location stock, shipping points, condition-record MRP / price (A926, A974, ZP12).
