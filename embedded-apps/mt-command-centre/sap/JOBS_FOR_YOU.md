# MT Command Centre: SAP objects created, and the jobs left for you

System **EDS, client 900** · package **ZEMAMI** · request **EDSK9B0F8C** (task EDSK9B0F8D) · 22 Dec 2026

## 1. Where things stand

- Every SAP object the app needs is **created and active** in EDS 900. No standard SAP object or existing Z object was changed.
- The OData service **ZMT_O2C_SRV** is registered and active. All 39 entity sets answer with live data, checked one by one. Examples:
  - real ZOD1 orders of EM01 / 30;
  - BSID open items;
  - the value helps with their SAP text-table names.
- The write path was tested once in **test-run mode** (nothing saved). SAP parsed the request and ran the order BAPI in simulation. It returned a real business message: "Customer 15938 has been assigned order block".
- The app backend is ready for the service and deployed to dev. It still shows **demo data** because the dev server cannot reach EDS 900 yet (job J1).

## 2. Objects created (all active)

| Area | Objects |
|---|---|
| OData service | `ZMT_O2C_SRV` (service), `ZMT_O2C_MDL` (model), classes `ZCL_ZMT_O2C_MPC` and `ZCL_ZMT_O2C_DPC`, ICF node, system alias LOCAL |
| CDS views | `ZI_MT_SalesOrder`, `SoConfQty`, `SoDlvQty`, `Delivery`, `DeliveryItem`, `Billing`, `OpenItem`, `CustomerLedger`, `CustomerMonthBalance`, `InvoiceReturnable`, `ReturnedQty`, `CreditLimit`, `MaterialMrp`, `BatchMrp`, `PoMrpRecord`, `B2bPo`, `B2bLine`, `B2bRule`, `B2bRun` |
| Value helps (20) | `ZI_MT_*VH`: sales org, channel, division, order type, order reason, billing block, delivery block, delivery priority, customer group, material group, plant, shipping point, storage location, customer, ship-to, material, customer material, rejection reason, billing type, purchasing doc type |
| Access control | 10 DCL roles (sales-org based: V_VBAK_VKO / V_VBRK_VKO / F_KNKA_KKB) |
| HANA | Table functions `ZTF_MT_Availability`, `BatchStock`, `BopWorklist`, `LastShippedBatch`; AMDP class `ZCL_MT_O2C_AMDP` |
| DDIC | 18 domains + data elements (`ZMT_*`); tables `ZMT_DOC_IDEMP`, `ZMT_B2B_RULE`, `ZMT_B2B_RES`, `ZMT_B2B_RUN`, `ZMT_SP_OBJ`, `ZMT_SP_GRP`, `ZMT_SP_CHR`, `ZMT_SP_BQTY`, `ZMT_SP_LOG`; lock objects `EZMT_DOC_IDEMP`, `EZMT_B2B_PO`; new append `ZAMT_BAPE_VBAPX` (ZZMRP on BAPE_VBAPX) |
| Logic | Classes `ZCL_MT_O2C_DOC` (documents), `ZCL_MT_B2B_SO_ENGINE` (retailer PO → sales order), `ZCL_MT_SUPPLY_PROTECT`; function group `ZMT_O2C` with update module `Z_MT_IDEMP_SAVE` |
| Reports | `ZMT_B2B_SO_CREATE` (job), `ZMT_DOC_IDEMP_CLEANUP` (job), `ZMT_O2C_DDIC_SETUP` (one-time DDIC generator, already run) |

Left as you asked: the empty package **ZMT_O2C** (yours to delete). Also left alone, by rule:
- `ZSD_MODERN_TRADE_ECOMM_BTCH_DT` (the new engine has its own first-expiry-first-out logic);
- `ZABAPE_VBAPX`;
- your own inactive objects.

## 3. Your jobs, in order

**J1. Connect the dev app to EDS 900.** This is the only thing between the app and live data. Pick one route:
- **Recommended: the company API gateway**, the same route Logistic Hub uses. The app then holds no SAP password, and logon and rate limits stay central.
  - Today the gateway serves landscape `NGD` only.
  - Ask the gateway team for a route to **EDS client 900** for service `ZMT_O2C_SRV`, with methods GET and POST. It must pass the headers `X-CSRF-Token`, `X-Emami-User` and `Idempotency-Key`, plus the SAP cookies.
  - Then set on the dev server: `MTCC_SAP_ODATA_BASE=https://<gateway>/api/<LANDSCAPE>/ZMT_O2C_SRV` and `MTCC_SOURCE=odata`.
- **Alternative: a direct connection.** The server admin must:
  - add a hosts/DNS entry `emamidev.emami.local → 10.17.10.13` on 172.17.2.21;
  - make Node trust the internal certificate authority (`NODE_EXTRA_CA_CERTS`).
  - Then set `MTCC_SAP_ODATA_BASE=https://emamidev.emami.local:4440/sap/opu/odata/sap/ZMT_O2C_SRV`, `MTCC_SAP_CLIENT=900`, `MTCC_SAP_AUTH=basic`, `MTCC_SAP_USER`, `MTCC_SAP_PASSWORD` (you or the admin set the password; I never handle it) and `MTCC_SOURCE=odata`.
- Optional: `MTCC_SAP_WRITES=off` keeps the app read-only while you test the screens.

**J2. Authorisations (PFCG)** for the gateway or technical user, and for the app's users:

| Purpose | Authorisation objects |
|---|---|
| Start the service | S_SERVICE for ZMT_O2C_SRV |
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

**J6. Test end to end in DEV** once J1 is done. Use the app with `MTCC_SAP_WRITES=off` first, then with writes on.

**J7. Transport.** Release **EDSK9B0F8C** after testing. It holds the service registration and the ICF node too. In each target system, check `/IWFND/MAINT_SERVICE` (system alias) and repeat J2–J5 there.

**J8. Delete package ZMT_O2C** (empty) whenever convenient.

## 4. Not built in SAP yet

The app already lists these actions. Until SAP has them, it explains that the action is not available:
- change order (CHANGE_SO);
- reverse goods issue (REVERSE_GI);
- delete delivery (DELETE_DELIVERY);
- cancel billing (CANCEL_BILLING);
- apply allocation (APPLY_ALLOCATION);
- the STO actions (CREATE_STO … STO_RECEIVE).

Say the word and I will build them the same way.

## 5. Decisions taken (as chief architect)

- **Code-based Gateway service, not a SEGW project.** It does what SEGW's "reference data source" generates (SADL over the CDS views), but it can be created and versioned from source. SADL names the CDS sets after their views (`ZI_MT_SalesOrder` …), and the app maps them.
- **NW 7.50 rules applied:**
  - date windows are applied in the reader, not in the views;
  - no `upper()` (search uses SAP's match-code fields);
  - the credit status is read from VBUK.
- **Reserved words** forced the field names RESULT_JSON, PARTIAL_CNT and SP_MODE, and the table name ZMT_SP_BQTY.
- **Numbers** in JSON go through SAP's conversion exits (ALPHA). The app shows document numbers without leading zeros, as SAP GUI does.
- **Access:** only emamigroup.com accounts can use the app. Every SAP call carries the employee's email (`X-Emami-User`) for the audit trail.

## 6. Can I create SAP objects through Chrome?

**Yes.** Everything above was created through ADT (the same REST interface Eclipse uses) and SAP GUI for HTML in your Chrome session, in DEV only. Eclipse was not needed.
