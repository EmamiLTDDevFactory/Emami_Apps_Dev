FUNCTION zsd_modern_trade_ecomm_btch_dt.
*"----------------------------------------------------------------------
*" CORRECTED VERSION (MT Command Centre, 2026-12-20) - replaces the source in function group of the same name.
*" Interface: unchanged, plus two OPTIONAL parameters, so every caller keeps working.
*"  IMPORTING
*"     VALUE(IV_MATNR) TYPE  MATNR
*"     VALUE(IV_WERKS) TYPE  WERKS_D
*"     VALUE(IV_KUNNR) TYPE  KUNNR
*"     VALUE(IV_BUKRS) TYPE  BUKRS
*"     VALUE(IV_VTWEG) TYPE  VTWEG
*"     VALUE(IV_CHARG) TYPE  CHARG_D OPTIONAL
*"     VALUE(IV_BLDAT) TYPE  BLDAT OPTIONAL
*"     VALUE(IV_MRP)   TYPE  ZMT_PO_MRP OPTIONAL      <- NEW: only batches with this MRP (VBAP-ZZMRP)
*"  EXPORTING
*"     VALUE(EV_REM_QTY) TYPE  MENGE_D
*"     VALUE(ET_BATCHES) TYPE  ZCL_MT_B2B_SO_ENGINE=>TT_BATCH   <- NEW: the fresh batches, FEFO order
*"----------------------------------------------------------------------
*" What was wrong in the old source (read in SE37, EDS 900):
*"  1. Since the change of 23-09-2026 the freshness check calls HR_99S_INTERVAL_BETWEEN_DATES with
*"     BEGDA = VFDAT (expiry) and ENDDA = SY-DATUM. For every batch that has not expired yet the FM returns a
*"     NEGATIVE number of days, so "remaining shelf life %" comes out above 100 and EVERY batch passes, even
*"     near-expiry ones; expired batches pass too. The customer's ZMT_CUST-ZFRSHN is therefore never applied.
*"  2. Freshness was measured today, not on the day the goods reach the retailer (ZMT_CUST-ZTRANS_DY ignored).
*"  3. The IV_CHARG branch did not read HSDAT (manufacture date), so the % could not be computed for it.
*"  4. No MRP filter: a batch with another MRP could be picked for a PO printed with the old MRP.
*"  5. BAPI_MATERIAL_STOCK_REQ_LIST was called for every line just to find open deliveries (slow).
*" Now: one rule set, shared with the B2B engine (ZCL_MT_B2B_SO_ENGINE=>FRESH_BATCHES):
*"     remaining % = (expiry - arrival) / (expiry - manufacture) x 100, arrival = today + transit days,
*"     >= ZMT_CUST-ZFRSHN, at the PO MRP when given, FEFO; open delivery quantities read from LIPS in one SELECT;
*"     the storage-location rules (ED01, ZSD_ECOM_SLOC, ZMT_BATCH, MT01 / ME01) are kept exactly as they were.
*"----------------------------------------------------------------------
  CLEAR: ev_rem_qty, et_batches.
  DATA(lv_today) = COND d( WHEN iv_bldat IS NOT INITIAL AND iv_bldat > sy-datum THEN iv_bldat ELSE sy-datum ).
  et_batches = zcl_mt_b2b_so_engine=>fresh_batches( iv_matnr = iv_matnr iv_werks = iv_werks iv_kunnr = iv_kunnr
                                                     iv_bukrs = iv_bukrs iv_vtweg = iv_vtweg iv_mrp = iv_mrp iv_today = lv_today ).
  IF iv_charg IS NOT INITIAL.
    DELETE et_batches WHERE batch <> iv_charg.
  ENDIF.
  LOOP AT et_batches INTO DATA(ls_b).
    ev_rem_qty = ev_rem_qty + ls_b-free_qty.
  ENDLOOP.
ENDFUNCTION.
