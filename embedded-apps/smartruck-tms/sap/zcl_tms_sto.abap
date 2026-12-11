"! Stock transport order (document type ZST by default, purchasing org CSTO / group FGO, supplying plant in EKKO-RESWK, no vendor, item category 7) for ONE supplying plant to ONE receiving
"! plant with many materials, from a saved Distribution Planning plan. Same data as the STOs the depots create today. BAPI_PO_CREATE1; TestRun only checks (nothing is created).
"! Document type: ZUB when supplying and receiving plant are in the SAME state (T001W-REGIO), ZST when they are in different states. TVARVC ZTMS_STO_BSART, when set, forces one type.
"! Idempotent: the external reference (max 12 characters) is stored in EKKO-IHREZ, a repeat returns the existing PO. Other defaults can be overridden in TVARVC (type P):
"! ZTMS_STO_EKORG, ZTMS_STO_EKGRP, ZTMS_BUKRS.
CLASS zcl_tms_sto DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES: BEGIN OF ty_item,
             matnr TYPE string,
             qty   TYPE p LENGTH 13 DECIMALS 3,
           END OF ty_item,
           tt_item TYPE STANDARD TABLE OF ty_item WITH DEFAULT KEY.
    CLASS-METHODS create
      IMPORTING is_in TYPE zcl_tms_ty=>ts_stocreate
      RETURNING VALUE(rs_out) TYPE zcl_tms_ty=>ts_stocreate.
ENDCLASS.

CLASS zcl_tms_sto IMPLEMENTATION.

  METHOD create.
    rs_out = is_in.
    CLEAR: rs_out-ok, rs_out-message, rs_out-ponumber, rs_out-existing.
    DATA(lv_ref) = to_upper( condense( CONV string( is_in-extref ) ) ).
    DATA(lv_sup) = to_upper( condense( CONV string( is_in-supplier ) ) ).
    DATA(lv_rec) = to_upper( condense( CONV string( is_in-receiver ) ) ).
    IF lv_ref IS INITIAL OR lv_sup IS INITIAL OR lv_rec IS INITIAL.
      rs_out-message = `Extref, Supplier and Receiver are required.`.
      RETURN.
    ENDIF.
    IF lv_sup = lv_rec.
      rs_out-message = `The supplying and the receiving plant must differ.`.
      RETURN.
    ENDIF.
    SELECT COUNT(*) FROM t001w WHERE werks = @lv_sup.
    IF sy-dbcnt = 0.
      rs_out-message = |Plant { lv_sup } does not exist.|.
      RETURN.
    ENDIF.
    SELECT COUNT(*) FROM t001w WHERE werks = @lv_rec.
    IF sy-dbcnt = 0.
      rs_out-message = |Plant { lv_rec } does not exist.|.
      RETURN.
    ENDIF.
    " document type by region: same state ZUB, different state ZST (a fixed type in TVARVC ZTMS_STO_BSART wins)
    SELECT SINGLE regio FROM t001w WHERE werks = @lv_sup INTO @DATA(lv_reg_s).
    SELECT SINGLE regio FROM t001w WHERE werks = @lv_rec INTO @DATA(lv_reg_r).
    DATA(lv_bsart) = CONV bsart( zcl_tms_core=>get_param( iv_name = 'ZTMS_STO_BSART' iv_default = '' ) ).
    IF lv_bsart IS INITIAL.
      lv_bsart = COND #( WHEN lv_reg_s IS NOT INITIAL AND lv_reg_s = lv_reg_r THEN 'ZUB' ELSE 'ZST' ).
    ENDIF.
    rs_out-doctype = lv_bsart.
    " a repeat of the same request returns the PO that already exists (whichever of the two types it was created with)
    SELECT SINGLE ebeln FROM ekko WHERE ihrez = @lv_ref AND ( bsart = 'ZST' OR bsart = 'ZUB' ) AND reswk = @lv_sup INTO @DATA(lv_exist).
    IF sy-subrc = 0.
      rs_out-ponumber = lv_exist.
      rs_out-existing = 'X'.
      rs_out-ok = 'X'.
      rs_out-message = |PO { lv_exist } already exists for { lv_ref }.|.
      RETURN.
    ENDIF.
    DATA lt_in TYPE tt_item.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-items pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = lt_in ).
      CATCH cx_root INTO DATA(lx).
        rs_out-message = |Items are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    IF lt_in IS INITIAL OR lines( lt_in ) > 200.
      rs_out-message = `Give 1 to 200 items.`.
      RETURN.
    ENDIF.

    DATA: ls_hdr  TYPE bapimepoheader,
          ls_hdrx TYPE bapimepoheaderx,
          lt_item TYPE STANDARD TABLE OF bapimepoitem WITH DEFAULT KEY,
          lt_itx  TYPE STANDARD TABLE OF bapimepoitemx WITH DEFAULT KEY,
          lt_sch  TYPE STANDARD TABLE OF bapimeposchedule WITH DEFAULT KEY,
          lt_scx  TYPE STANDARD TABLE OF bapimeposchedulx WITH DEFAULT KEY,
          lt_ret  TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY,
          lv_no   TYPE ebelp VALUE 0,
          lv_miss TYPE string.
    LOOP AT lt_in INTO DATA(ls_i).
      IF ls_i-qty <= 0.
        rs_out-message = |Material { ls_i-matnr }: quantity must be above zero.|.
        RETURN.
      ENDIF.
      DATA lv_mat TYPE matnr.
      lv_mat = condense( ls_i-matnr ).
      lv_mat = |{ lv_mat ALPHA = IN }|.
      SELECT SINGLE meins FROM mara WHERE matnr = @lv_mat INTO @DATA(lv_uom).
      IF sy-subrc <> 0.
        lv_miss = |{ lv_miss } { ls_i-matnr } (not a material)|.
        CONTINUE.
      ENDIF.
      SELECT COUNT(*) FROM marc WHERE matnr = @lv_mat AND werks = @lv_rec.
      DATA(lv_ok_r) = xsdbool( sy-dbcnt > 0 ).
      SELECT COUNT(*) FROM marc WHERE matnr = @lv_mat AND werks = @lv_sup.
      DATA(lv_ok_s) = xsdbool( sy-dbcnt > 0 ).
      IF lv_ok_r = abap_false OR lv_ok_s = abap_false.
        lv_miss = |{ lv_miss } { ls_i-matnr } (not in plant { COND string( WHEN lv_ok_r = abap_false THEN lv_rec ELSE lv_sup ) })|.
        CONTINUE.
      ENDIF.
      lv_no = lv_no + 10.
      APPEND VALUE #( po_item = lv_no material = lv_mat plant = lv_rec quantity = ls_i-qty po_unit = lv_uom item_cat = '7' ) TO lt_item.
      APPEND VALUE #( po_item = lv_no po_itemx = 'X' material = 'X' plant = 'X' quantity = 'X' po_unit = 'X' item_cat = 'X' ) TO lt_itx.
      APPEND VALUE #( po_item = lv_no sched_line = '0001' delivery_date = sy-datum + 1 quantity = ls_i-qty ) TO lt_sch.
      APPEND VALUE #( po_item = lv_no po_itemx = 'X' sched_line = '0001' sched_linex = 'X' delivery_date = 'X' quantity = 'X' ) TO lt_scx.
    ENDLOOP.
    IF lv_miss IS NOT INITIAL.
      rs_out-message = |Not possible for:{ lv_miss }|.
      RETURN.
    ENDIF.
    ls_hdr = VALUE #( comp_code = zcl_tms_core=>get_param( iv_name = 'ZTMS_BUKRS' iv_default = '1000' ) doc_type = lv_bsart purch_org = zcl_tms_core=>get_param( iv_name = 'ZTMS_STO_EKORG' iv_default = 'CSTO' )
                      pur_group = zcl_tms_core=>get_param( iv_name = 'ZTMS_STO_EKGRP' iv_default = 'FGO' ) suppl_plnt = lv_sup doc_date = sy-datum currency = 'INR' ref_1 = lv_ref ).
    ls_hdrx = VALUE #( comp_code = 'X' doc_type = 'X' purch_org = 'X' pur_group = 'X' suppl_plnt = 'X' doc_date = 'X' currency = 'X' ref_1 = 'X' ).
    DATA lv_po TYPE ebeln.
    CALL FUNCTION 'BAPI_PO_CREATE1'
      EXPORTING poheader = ls_hdr poheaderx = ls_hdrx testrun = is_in-testrun
      IMPORTING exppurchaseorder = lv_po
      TABLES return = lt_ret poitem = lt_item poitemx = lt_itx poschedule = lt_sch poschedulex = lt_scx.
    DATA lv_err TYPE string.
    LOOP AT lt_ret INTO DATA(ls_r) WHERE type = 'E' OR type = 'A'.
      lv_err = |{ lv_err }{ COND string( WHEN lv_err IS NOT INITIAL THEN ' | ' ) }{ ls_r-message }|.
    ENDLOOP.
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      rs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      rs_out-ok = 'X'.
      rs_out-message = |Check passed: { lines( lt_item ) } item(s) as { lv_bsart } ({ COND string( WHEN lv_bsart = 'ZUB' THEN 'same state' ELSE 'different state' ) }), nothing created.|.
      RETURN.
    ENDIF.
    IF lv_po IS INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      rs_out-message = `SAP did not return a PO number.`.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    rs_out-ponumber = lv_po.
    rs_out-ok = 'X'.
    rs_out-message = |PO { lv_po } ({ lv_bsart }) created with { lines( lt_item ) } item(s).|.
  ENDMETHOD.

ENDCLASS.
