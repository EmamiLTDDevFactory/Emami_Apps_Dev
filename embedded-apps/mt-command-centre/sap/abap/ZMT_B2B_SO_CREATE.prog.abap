*&---------------------------------------------------------------------*
*& Report ZMT_B2B_SO_CREATE - retailer POs (ZB2B staging) to sales orders
*&---------------------------------------------------------------------*
*& Replaces ZB2B_SALES_AUTO. All rules are in ZCL_MT_B2B_SO_ENGINE (same as the app's "Run now").
*& Jobs (SM36, user = a system user with the MT sales-org roles, never a dialog user):
*&   ZMT_B2B_SO_CREATE_HOURLY  every hour 06:00-22:00, variant: P_SWEEP blank
*&   ZMT_B2B_SO_CREATE_SWEEP   daily 00:00,            variant: P_SWEEP = X (also retries POs that got no order)
*& Stop the ZB2B_SALES_AUTO job before the first run: both would read the same staging rows (the lock and the
*& status check stop double orders, but the old program does not take the lock).
*&---------------------------------------------------------------------*
REPORT zmt_b2b_so_create.

TABLES zb2b_po_header.
SELECT-OPTIONS s_po FOR zb2b_po_header-po_no.
PARAMETERS: p_test  AS CHECKBOX DEFAULT ' ',
            p_sweep AS CHECKBOX DEFAULT ' '.

START-OF-SELECTION.
  DATA lt_po TYPE zcl_mt_b2b_so_engine=>tt_po.
  IF s_po[] IS NOT INITIAL.
    SELECT po_no FROM zb2b_po_header WHERE po_no IN @s_po INTO TABLE @lt_po UP TO 2000 ROWS.
    IF lt_po IS INITIAL.
      WRITE / 'No PO in staging for the selection.'. RETURN.
    ENDIF.
  ENDIF.
  DATA(lv_by) = CONV zmt_app_user( COND string( WHEN sy-batch = abap_true THEN |Job ZMT_B2B_SO_CREATE ({ sy-uzeit(2) }:{ sy-uzeit+2(2) })| ELSE sy-uname ) ).
  DATA(lt_res) = zcl_mt_b2b_so_engine=>run( it_po = lt_po iv_test = p_test iv_by = lv_by iv_sweep = p_sweep ).

  " job log: one line per PO and per line not on the order as asked (SM37 spool)
  WRITE: / |{ lines( lt_res ) } PO(s){ COND string( WHEN p_test = abap_true THEN ' - TEST RUN, nothing saved' ) }|.
  ULINE.
  LOOP AT lt_res INTO DATA(ls_po).
    WRITE: / ls_po-po_no, ls_po-status, ls_po-sales_order.
    LOOP AT ls_po-lines INTO DATA(ls_l) WHERE outcome <> 'ON_ORDER'.
      DATA(lv_why) = VALUE string( ls_l-checks[ ok = abap_false ]-detail OPTIONAL ).
      WRITE: /5 ls_l-po_item, ls_l-outcome(12), ls_l-reason-code, lv_why(80).
    ENDLOOP.
    LOOP AT ls_po-messages INTO DATA(lv_m).
      WRITE: /5 lv_m(120).
    ENDLOOP.
  ENDLOOP.
