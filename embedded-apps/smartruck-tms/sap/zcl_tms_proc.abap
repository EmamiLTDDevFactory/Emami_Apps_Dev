"! Steps of the Ambala to Jaipur style STO process after the PO exists (sap/zcl_tms_sto.abap makes the PO): OBD from the PO, shipment for the OBD(s), invoice from the OBD and a STATUS read
"! of everything (goods receipt, shipment, invoice, shipment cost, SES). Params and result are JSON. TestRun = 'X' runs the BAPI and ROLLS BACK: SAP's own checks, nothing is kept.
"! No custom posting logic: BAPI_OUTB_DELIVERY_CREATE_STO, BAPI_SHIPMENT_CREATE, BAPI_BILLINGDOC_CREATEMULTIPLE. Shipment costing and SES are made by SAP's existing enhancements
"! (ZSD_SHIPMENT_COSTING, ZSD_SHIP_COST_SES_INTEGRATE); this class only reports their result.
CLASS zcl_tms_proc DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    CLASS-METHODS run
      IMPORTING is_in TYPE zcl_tms_ty=>ts_postep
      RETURNING VALUE(rs_out) TYPE zcl_tms_ty=>ts_postep.
  PRIVATE SECTION.
    TYPES: BEGIN OF ty_item,
             item TYPE string,
             qty  TYPE p LENGTH 13 DECIMALS 3,
           END OF ty_item,
           tt_item TYPE STANDARD TABLE OF ty_item WITH DEFAULT KEY,
           BEGIN OF ty_obd_in,
             po         TYPE string,
             ship_point TYPE string,
             items      TYPE tt_item,
           END OF ty_obd_in,
           tt_str TYPE STANDARD TABLE OF string WITH DEFAULT KEY,
           BEGIN OF ty_shp_in,
             deliveries TYPE tt_str,
             carrier    TYPE string,
             vehicle    TYPE string,
             ext1       TYPE string,
             ship_type  TYPE string,
           END OF ty_shp_in,
           BEGIN OF ty_bill_in,
             delivery TYPE string,
           END OF ty_bill_in,
           BEGIN OF ty_open_in,
             plant TYPE string,
             days  TYPE i,
           END OF ty_open_in,
           BEGIN OF ty_load_in,
             deliveries TYPE tt_str,
           END OF ty_load_in,
           BEGIN OF ty_mitem,
             delivery TYPE string,
             item     TYPE string,
             qty_entry TYPE p LENGTH 13 DECIMALS 3,
             qty_note  TYPE p LENGTH 13 DECIMALS 3,
             stge_loc  TYPE string,
           END OF ty_mitem,
           tt_mitem TYPE STANDARD TABLE OF ty_mitem WITH DEFAULT KEY,
           BEGIN OF ty_migo_in,
             po         TYPE string,
             deliveries TYPE tt_str,
             items      TYPE tt_mitem,
           END OF ty_migo_in,
           BEGIN OF ty_rev_in,
             delivery TYPE string,
             billing  TYPE string,
             mat_doc  TYPE string,
             year     TYPE string,
             shipment TYPE string,
             pricing  TYPE string,
             phase    TYPE string,
           END OF ty_rev_in,
           BEGIN OF ty_stat_in,
             po       TYPE string,
             delivery TYPE string,
             shipment TYPE string,
           END OF ty_stat_in.
    CLASS-METHODS obd IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS shipment IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS billing IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS status IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS pgi IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS openobd IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS loadlist IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS migoprep IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS migo IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS revpgi IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS canbill IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS revmigo IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS revship IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS revobd IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS shipcost IMPORTING is_in TYPE zcl_tms_ty=>ts_postep CHANGING cs_out TYPE zcl_tms_ty=>ts_postep.
    CLASS-METHODS js IMPORTING iv TYPE csequence RETURNING VALUE(rv) TYPE string.
    CLASS-METHODS ebeln_of IMPORTING iv TYPE string RETURNING VALUE(rv) TYPE ebeln.
    CLASS-METHODS vbeln_of IMPORTING iv TYPE string RETURNING VALUE(rv) TYPE vbeln.
    CLASS-METHODS errors_of IMPORTING it_ret TYPE bapiret2_t RETURNING VALUE(rv) TYPE string.
ENDCLASS.

CLASS zcl_tms_proc IMPLEMENTATION.

  METHOD ebeln_of.
    rv = condense( iv ).
    rv = |{ rv ALPHA = IN }|.
  ENDMETHOD.

  METHOD vbeln_of.
    rv = condense( iv ).
    rv = |{ rv ALPHA = IN }|.
  ENDMETHOD.

  METHOD errors_of.
    LOOP AT it_ret INTO DATA(ls_r) WHERE type = 'E' OR type = 'A'.
      rv = |{ rv }{ COND string( WHEN rv IS NOT INITIAL THEN ' | ' ) }{ ls_r-message }|.
    ENDLOOP.
  ENDMETHOD.

  METHOD run.
    rs_out = is_in.
    CLEAR: rs_out-ok, rs_out-message, rs_out-result.
    TRY.
        CASE to_upper( condense( CONV string( is_in-step ) ) ).
          WHEN 'OBD'.
            obd( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'SHIPMENT'.
            shipment( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'BILLING'.
            billing( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'STATUS'.
            status( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'PGI'.
            pgi( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'OPENOBD'.
            openobd( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'LOADLIST'.
            loadlist( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'MIGOPREP'.
            migoprep( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'MIGO'.
            migo( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'REVPGI'.
            revpgi( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'CANBILL'.
            canbill( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'REVMIGO'.
            revmigo( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'SHIPCOST'.
            shipcost( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'REVSHIP'.
            revship( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN 'REVOBD'.
            revobd( EXPORTING is_in = is_in CHANGING cs_out = rs_out ).
          WHEN OTHERS.
            rs_out-message = |Unknown step { is_in-step }. Use OBD, SHIPMENT, PGI, BILLING, STATUS, OPENOBD, LOADLIST, MIGOPREP, MIGO, REVPGI, CANBILL, REVMIGO, REVSHIP, REVOBD or SHIPCOST.|.
        ENDCASE.
      CATCH cx_root INTO DATA(lx).
        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
        CLEAR rs_out-ok.
        rs_out-message = |SAP stopped this step: { lx->get_text( ) }|.
    ENDTRY.
  ENDMETHOD.

  METHOD migoprep.
    " What the goods receipt screen needs, per delivery item: the PGI quantity (default for both quantities) and the storage locations of the receiving plant.
    " Params: { "deliveries": [ "81365219" ] }. The delivery must have its goods issue posted.
    DATA ls_in TYPE ty_migo_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    IF ls_in-deliveries IS INITIAL.
      cs_out-message = `Give the delivery (OBD) of the trip.`.
      RETURN.
    ENDIF.
    DATA(lv_lines) = ``.
    DATA(lv_plant) = CONV werks_d( space ).
    LOOP AT ls_in-deliveries INTO DATA(lv_d0).
      DATA(lv_d) = vbeln_of( lv_d0 ).
      SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_d INTO @DATA(lv_wa).
      IF sy-subrc <> 0.
        cs_out-message = |Delivery { lv_d0 } was not found.|.
        RETURN.
      ENDIF.
      IF lv_wa IS INITIAL OR lv_wa = '00000000'.
        cs_out-message = |Goods issue of delivery { lv_d0 } is not posted yet.|.
        RETURN.
      ENDIF.
      SELECT posnr, matnr, arktx, lfimg, vrkme, vgbel, vgpos FROM lips WHERE vbeln = @lv_d AND lfimg > 0 ORDER BY posnr INTO TABLE @DATA(lt_l).
      LOOP AT lt_l INTO DATA(ls_l).
        DATA(lv_po) = ls_l-vgbel.
        DATA(lv_pi) = CONV ebelp( ls_l-vgpos ).
        SELECT SINGLE werks, lgort FROM ekpo WHERE ebeln = @lv_po AND ebelp = @lv_pi INTO @DATA(ls_e).
        IF sy-subrc <> 0.
          CONTINUE.
        ENDIF.
        lv_plant = ls_e-werks.
        lv_lines = |{ lv_lines }{ COND string( WHEN lv_lines IS NOT INITIAL THEN ',' ) }\{"delivery":"{ js( |{ lv_d ALPHA = OUT }| ) }","item":"{ js( |{ ls_l-posnr ALPHA = OUT }| ) }","matnr":"{ js( |{ ls_l-matnr ALPHA = OUT }| ) }",|.
        lv_lines = |{ lv_lines }"desc":"{ js( ls_l-arktx ) }","pgiQty":{ ls_l-lfimg },"uom":"{ js( ls_l-vrkme ) }","plant":"{ ls_e-werks }","stgeLoc":"{ ls_e-lgort }"\}|.
      ENDLOOP.
    ENDLOOP.
    IF lv_lines IS INITIAL.
      cs_out-message = `The delivery has no items that belong to a purchase order.`.
      RETURN.
    ENDIF.
    SELECT lgort, lgobe FROM t001l WHERE werks = @lv_plant ORDER BY lgort INTO TABLE @DATA(lt_sl).
    DATA(lv_sl) = ``.
    LOOP AT lt_sl INTO DATA(ls_sl).
      lv_sl = |{ lv_sl }{ COND string( WHEN lv_sl IS NOT INITIAL THEN ',' ) }\{"code":"{ ls_sl-lgort }","name":"{ js( ls_sl-lgobe ) }"\}|.
    ENDLOOP.
    cs_out-ok = 'X'.
    cs_out-result = |\{"plant":"{ lv_plant }","lines":[{ lv_lines }],"storageLocations":[{ lv_sl }]\}|.
    cs_out-message = `Goods receipt data read.`.
  ENDMETHOD.

  METHOD migo.
    " Goods receipt (MIGO, movement 101) with reference to the outbound delivery (OBD) of the STO, after the invoice. The depot gives, per delivery item, the quantity in unit
    " of entry and the quantity in delivery note (both default to the PGI quantity in the app) and the storage location. Standard BAPI_GOODSMVT_CREATE; TestRun = 'X' checks and rolls back.
    " Params: { "po": "55000...", "deliveries": [ "81365219" ], "items": [ { "delivery": "81365219", "item": "10", "qty_entry": 48, "qty_note": 48, "stge_loc": "FG01" } ] }
    DATA ls_in TYPE ty_migo_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    IF ls_in-items IS INITIAL.
      cs_out-message = `Give the delivery items with their quantities and storage location.`.
      RETURN.
    ENDIF.
    DATA: lt_gi  TYPE STANDARD TABLE OF bapi2017_gm_item_create WITH DEFAULT KEY,
          lt_ext TYPE STANDARD TABLE OF bapiparex WITH DEFAULT KEY,
          lt_rt  TYPE bapiret2_t.
    LOOP AT ls_in-items INTO DATA(ls_it).
      DATA(lv_d) = vbeln_of( ls_it-delivery ).
      DATA(lv_p) = CONV posnr_vl( |{ ls_it-item ALPHA = IN }| ).
      SELECT SINGLE vgbel, vgpos, matnr, vrkme, lfimg, charg FROM lips WHERE vbeln = @lv_d AND posnr = @lv_p INTO @DATA(ls_l).
      IF sy-subrc <> 0.
        cs_out-message = |Delivery { ls_it-delivery } item { ls_it-item } was not found.|.
        RETURN.
      ENDIF.
      SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_d INTO @DATA(lv_wa).
      IF lv_wa IS INITIAL OR lv_wa = '00000000'.
        cs_out-message = |Goods issue of delivery { ls_it-delivery } is not posted yet.|.
        RETURN.
      ENDIF.
      DATA(lv_po) = ls_l-vgbel.
      DATA(lv_pi) = CONV ebelp( ls_l-vgpos ).
      SELECT SINGLE werks, lgort FROM ekpo WHERE ebeln = @lv_po AND ebelp = @lv_pi INTO @DATA(ls_e).
      IF sy-subrc <> 0.
        cs_out-message = |Delivery { ls_it-delivery } item { ls_it-item } is not linked to a purchase order item.|.
        RETURN.
      ENDIF.
      IF ls_it-qty_entry <= 0.
        CONTINUE.
      ENDIF.
      DATA(lv_sl) = COND lgort_d( WHEN ls_it-stge_loc IS NOT INITIAL THEN CONV lgort_d( to_upper( condense( ls_it-stge_loc ) ) ) ELSE ls_e-lgort ).
      IF lv_sl IS INITIAL.
        cs_out-message = |Choose a storage location for delivery { ls_it-delivery } item { ls_it-item }.|.
        RETURN.
      ENDIF.
      SELECT SINGLE lgort FROM t001l WHERE werks = @ls_e-werks AND lgort = @lv_sl INTO @DATA(lv_chk).
      IF sy-subrc <> 0.
        cs_out-message = |Storage location { lv_sl } does not exist in plant { ls_e-werks }.|.
        RETURN.
      ENDIF.
      DATA(ls_gi) = VALUE bapi2017_gm_item_create( move_type = '101' mvt_ind = 'B' po_number = lv_po po_item = lv_pi plant = ls_e-werks stge_loc = lv_sl
                                                   material_long = ls_l-matnr entry_qnt = ls_it-qty_entry entry_uom = ls_l-vrkme
                                                   deliv_numb = lv_d deliv_item = lv_p ).
      " batch of the delivery item, with its production and expiry date (shelf-life materials need the date of production in MIGO)
      IF ls_l-charg IS NOT INITIAL.
        ls_gi-batch = ls_l-charg.
        SELECT SINGLE hsdat, vfdat FROM mch1 WHERE matnr = @ls_l-matnr AND charg = @ls_l-charg INTO @DATA(ls_b).
        IF sy-subrc = 0.
          IF ls_b-hsdat IS NOT INITIAL AND ls_b-hsdat <> '00000000'.
            ls_gi-prod_date = ls_b-hsdat.
          ENDIF.
          IF ls_b-vfdat IS NOT INITIAL AND ls_b-vfdat <> '00000000'.
            ls_gi-expirydate = ls_b-vfdat.
          ENDIF.
        ENDIF.
      ENDIF.
      APPEND ls_gi TO lt_gi.
      " quantity in delivery note (MSEG-LSMNG): the BAPI has no field for it, BAdI implementation ZTMS_GM_LSMNG (class ZCL_IM_TMS_GM_LSMNG, BAdI MB_BAPI_GOODSMVT_CREATE)
      " reads it from EXTENSIONIN: item number in this call, material, quantity, unit
      APPEND VALUE bapiparex( structure = 'ZTMS_LSMNG'
                              valuepart1 = |{ lines( lt_gi ) }\|{ ls_l-matnr ALPHA = OUT }\|{ ls_it-qty_note NUMBER = RAW }\|{ ls_l-vrkme }| ) TO lt_ext.
    ENDLOOP.
    IF lt_gi IS INITIAL.
      cs_out-message = `No item has a quantity to receive.`.
      RETURN.
    ENDIF.
    DATA(ls_head) = VALUE bapi2017_gm_head_01( pstng_date = sy-datum doc_date = sy-datum ref_doc_no = |{ lv_d ALPHA = OUT }| ).
    DATA lv_mat TYPE bapi2017_gm_head_ret-mat_doc.
    DATA lv_yr TYPE bapi2017_gm_head_ret-doc_year.
    CALL FUNCTION 'BAPI_GOODSMVT_CREATE'
      EXPORTING goodsmvt_header = ls_head goodsmvt_code = VALUE bapi2017_gm_code( gm_code = '01' ) testrun = is_in-testrun
      IMPORTING materialdocument = lv_mat matdocumentyear = lv_yr
      TABLES goodsmvt_item = lt_gi extensionin = lt_ext return = lt_rt.
    DATA(lv_err) = errors_of( lt_rt ).
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: goods receipt for { lines( lt_gi ) } delivery item(s) can be posted. Nothing was kept.|.
      RETURN.
    ENDIF.
    IF lv_mat IS INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = `SAP returned no material document for the goods receipt.`.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    cs_out-ok = 'X'.
    cs_out-result = |\{"materialDocument":"{ lv_mat }","year":"{ lv_yr }","items":{ lines( lt_gi ) }\}|.
    cs_out-message = |Goods receipt { lv_mat }/{ lv_yr } posted.|.
  ENDMETHOD.

  METHOD js.
    rv = escape( val = condense( CONV string( iv ) ) format = cl_abap_format=>e_json_string ).
  ENDMETHOD.

  METHOD revpgi.
    "! Reverse the goods issue of a delivery (VL09). Refused by SAP while a live invoice exists, so cancel the invoice first.
    DATA ls_in TYPE ty_rev_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_dl) = vbeln_of( ls_in-delivery ).
    SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_dl INTO @DATA(lv_wa).
    IF sy-subrc <> 0.
      cs_out-message = |Delivery { ls_in-delivery } was not found.|.
      RETURN.
    ENDIF.
    IF lv_wa IS INITIAL OR lv_wa = '00000000'.
      cs_out-ok = 'X'.
      cs_out-message = |Goods issue of delivery { ls_in-delivery } is not posted (nothing to reverse).|.
      RETURN.
    ENDIF.
    SELECT f~vbeln FROM vbfa AS f INNER JOIN vbrk AS k ON k~vbeln = f~vbeln
      WHERE f~vbelv = @lv_dl AND f~vbtyp_n = 'M' AND k~fksto = @space
      INTO TABLE @DATA(lt_live).
    IF lt_live IS NOT INITIAL.
      cs_out-message = |Invoice { lt_live[ 1 ]-vbeln ALPHA = OUT } exists for delivery { ls_in-delivery }: cancel the invoice first.|.
      RETURN.
    ENDIF.
    SELECT vbeln, mjahr FROM vbfa WHERE vbelv = @lv_dl AND vbtyp_n = 'R' AND plmin = '+' ORDER BY erdat DESCENDING, erzet DESCENDING INTO TABLE @DATA(lt_gi) UP TO 1 ROWS.
    IF lt_gi IS INITIAL.
      cs_out-message = |The goods issue material document of delivery { ls_in-delivery } was not found.|.
      RETURN.
    ENDIF.
    DATA lt_mesg TYPE STANDARD TABLE OF mesg WITH DEFAULT KEY.
    CALL FUNCTION 'WS_REVERSE_GOODS_ISSUE'
      EXPORTING i_vbeln = lv_dl i_budat = sy-datum i_count = 1 i_mblnr = CONV mblnr( lt_gi[ 1 ]-vbeln ) i_mjahr = CONV mjahr( lt_gi[ 1 ]-mjahr ) i_tcode = 'VL09' i_vbtyp = 'J'
      TABLES t_mesg = lt_mesg
      EXCEPTIONS error_reverse_goods_issue = 1 error_message = 2 OTHERS = 3.
    DATA(lv_rc) = sy-subrc.
    DATA(lv_err) = ``.
    LOOP AT lt_mesg INTO DATA(ls_m) WHERE msgty = 'E' OR msgty = 'A'.
      MESSAGE ID ls_m-arbgb TYPE 'S' NUMBER ls_m-txtnr WITH ls_m-msgv1 ls_m-msgv2 ls_m-msgv3 ls_m-msgv4 INTO DATA(lv_t).
      lv_err = |{ lv_err }{ COND string( WHEN lv_err IS NOT INITIAL THEN ' | ' ) }{ lv_t }|.
    ENDLOOP.
    IF lv_err IS INITIAL AND lv_rc <> 0.
      MESSAGE ID sy-msgid TYPE 'S' NUMBER sy-msgno WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4 INTO lv_t.
      lv_err = COND #( WHEN lv_t IS NOT INITIAL THEN lv_t ELSE `SAP could not reverse the goods issue (see VL09 / the delivery log).` ).
    ENDIF.
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: the goods issue of delivery { ls_in-delivery } can be reversed. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_dl INTO @lv_wa.
    IF lv_wa IS NOT INITIAL AND lv_wa <> '00000000'.
      cs_out-message = `The reversal was sent but the goods issue still shows as posted; check the delivery in VL02N.`.
      RETURN.
    ENDIF.
    cs_out-ok = 'X'.
    cs_out-result = |\{"delivery":"{ js( |{ lv_dl ALPHA = OUT }| ) }","reversed":true\}|.
    cs_out-message = |Goods issue of delivery { ls_in-delivery } reversed.|.
  ENDMETHOD.

  METHOD canbill.
    "! Cancel the live invoice(s) of a delivery (VF11, BAPI_BILLINGDOC_CANCEL1). Give the billing document, or the delivery to find it.
    DATA ls_in TYPE ty_rev_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA lt_bill TYPE STANDARD TABLE OF vbrk-vbeln WITH DEFAULT KEY.
    IF ls_in-billing IS NOT INITIAL.
      APPEND vbeln_of( ls_in-billing ) TO lt_bill.
    ELSE.
      DATA(lv_dl) = vbeln_of( ls_in-delivery ).
      SELECT f~vbeln FROM vbfa AS f INNER JOIN vbrk AS k ON k~vbeln = f~vbeln
        WHERE f~vbelv = @lv_dl AND f~vbtyp_n = 'M' AND k~fksto = @space
        INTO TABLE @DATA(lt_f).
      LOOP AT lt_f INTO DATA(ls_f).
        APPEND ls_f-vbeln TO lt_bill.
      ENDLOOP.
    ENDIF.
    IF lt_bill IS INITIAL.
      cs_out-ok = 'X'.
      cs_out-message = `There is no live invoice to cancel.`.
      RETURN.
    ENDIF.
    DATA lv_done TYPE string.
    LOOP AT lt_bill INTO DATA(lv_b).
      SELECT SINGLE fksto FROM vbrk WHERE vbeln = @lv_b INTO @DATA(lv_st).
      IF sy-subrc <> 0.
        cs_out-message = |Billing document { lv_b ALPHA = OUT } was not found.|.
        RETURN.
      ENDIF.
      IF lv_st = 'X'.
        CONTINUE.
      ENDIF.
      DATA: lt_ret TYPE STANDARD TABLE OF bapireturn1 WITH DEFAULT KEY,
            lt_suc TYPE STANDARD TABLE OF bapivbrksuccess WITH DEFAULT KEY.
      CLEAR: lt_ret, lt_suc.
      CALL FUNCTION 'BAPI_BILLINGDOC_CANCEL1'
        EXPORTING billingdocument = lv_b billingdate = sy-datum testrun = COND #( WHEN is_in-testrun = 'X' THEN 'X' ELSE space )
        TABLES return = lt_ret success = lt_suc.
      DATA(lv_err) = ``.
      LOOP AT lt_ret INTO DATA(ls_r) WHERE type = 'E' OR type = 'A'.
        lv_err = |{ lv_err }{ COND string( WHEN lv_err IS NOT INITIAL THEN ' | ' ) }{ ls_r-message }|.
      ENDLOOP.
      IF lv_err IS INITIAL AND lt_suc IS INITIAL AND is_in-testrun <> 'X'.
        lv_err = `SAP did not cancel the invoice.`.
      ENDIF.
      IF lv_err IS NOT INITIAL.
        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
        cs_out-message = |Invoice { lv_b ALPHA = OUT }: { lv_err }|.
        RETURN.
      ENDIF.
      IF is_in-testrun = 'X'.
        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      ELSE.
        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
        lv_done = |{ lv_done }{ COND string( WHEN lv_done IS NOT INITIAL THEN ',' ) }{ lv_b ALPHA = OUT }|.
      ENDIF.
    ENDLOOP.
    cs_out-ok = 'X'.
    IF is_in-testrun = 'X'.
      cs_out-message = `Check passed: the invoice can be cancelled. Nothing was kept.`.
    ELSE.
      cs_out-result = |\{"cancelled":"{ js( lv_done ) }"\}|.
      cs_out-message = |Invoice { lv_done } cancelled.|.
    ENDIF.
  ENDMETHOD.

  METHOD revmigo.
    "! Reverse a goods receipt (MIGO, BAPI_GOODSMVT_CANCEL) by its material document.
    DATA ls_in TYPE ty_rev_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA lv_mb TYPE mblnr.
    lv_mb = condense( ls_in-mat_doc ).
    lv_mb = |{ lv_mb ALPHA = IN }|.
    DATA(lv_yr) = CONV mjahr( condense( ls_in-year ) ).
    IF lv_mb IS INITIAL OR lv_yr IS INITIAL.
      cs_out-message = `Give the material document and its year.`.
      RETURN.
    ENDIF.
    DATA: lt_ret TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY,
          ls_head TYPE bapi2017_gm_head_ret.
    CALL FUNCTION 'BAPI_GOODSMVT_CANCEL'
      EXPORTING materialdocument = lv_mb matdocumentyear = lv_yr goodsmvt_pstng_date = sy-datum
      IMPORTING goodsmvt_headret = ls_head
      TABLES return = lt_ret.
    DATA(lv_err) = errors_of( lt_ret ).
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: goods receipt { ls_in-mat_doc }/{ ls_in-year } can be reversed. Nothing was kept.|.
      RETURN.
    ENDIF.
    IF ls_head-mat_doc IS INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = `SAP did not return a reversal document.`.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    cs_out-ok = 'X'.
    cs_out-result = |\{"reversalDocument":"{ js( CONV string( ls_head-mat_doc ) ) }","year":"{ js( CONV string( ls_head-doc_year ) ) }"\}|.
    cs_out-message = |Goods receipt { ls_in-mat_doc }/{ ls_in-year } reversed with document { ls_head-mat_doc }/{ ls_head-doc_year }.|.
  ENDMETHOD.

  METHOD revship.
    "! Take the deliveries off a shipment (VT02N, BAPI_SHIPMENT_CHANGE). The shipment is left empty: SAP has no standard BAPI to delete one.
    DATA ls_in TYPE ty_rev_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA lv_tk TYPE tknum.
    lv_tk = condense( ls_in-shipment ).
    lv_tk = |{ lv_tk ALPHA = IN }|.
    SELECT SINGLE tknum FROM vttk WHERE tknum = @lv_tk INTO @DATA(lv_ex).
    IF sy-subrc <> 0.
      cs_out-message = |Shipment { ls_in-shipment } was not found.|.
      RETURN.
    ENDIF.
    SELECT vbeln, tpnum FROM vttp WHERE tknum = @lv_tk INTO TABLE @DATA(lt_d).
    IF lt_d IS INITIAL.
      cs_out-ok = 'X'.
      cs_out-message = |Shipment { ls_in-shipment } has no deliveries (nothing to take off).|.
      RETURN.
    ENDIF.
    SELECT vbeln FROM likp FOR ALL ENTRIES IN @lt_d WHERE vbeln = @lt_d-vbeln AND wadat_ist <> '00000000' INTO TABLE @DATA(lt_gi).
    IF lt_gi IS NOT INITIAL.
      cs_out-message = |Delivery { lt_gi[ 1 ]-vbeln ALPHA = OUT } has its goods issue posted: reverse the goods issue first.|.
      RETURN.
    ENDIF.
    DATA: lt_item TYPE STANDARD TABLE OF bapishipmentitem WITH DEFAULT KEY,
          lt_act  TYPE STANDARD TABLE OF bapishipmentitemaction WITH DEFAULT KEY,
          lt_ret  TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY.
    LOOP AT lt_d INTO DATA(ls_d).
      APPEND VALUE #( delivery = ls_d-vbeln itenerary = ls_d-tpnum ) TO lt_item.
      APPEND VALUE #( delivery = 'D' itenerary = 'D' ) TO lt_act.
    ENDLOOP.
    CALL FUNCTION 'BAPI_SHIPMENT_CHANGE'
      EXPORTING headerdata = VALUE bapishipmentheader( shipment_num = lv_tk ) headerdataaction = VALUE bapishipmentheaderaction( )
      TABLES itemdata = lt_item itemdataaction = lt_act return = lt_ret.
    DATA(lv_err) = errors_of( lt_ret ).
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: { lines( lt_d ) } delivery(ies) can be taken off shipment { ls_in-shipment }. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    SELECT COUNT(*) FROM vttp WHERE tknum = @lv_tk INTO @DATA(lv_left).
    IF lv_left > 0.
      cs_out-message = |The deliveries are still on shipment { ls_in-shipment }; check it in VT02N.|.
      RETURN.
    ENDIF.
    cs_out-ok = 'X'.
    cs_out-result = |\{"shipment":"{ js( |{ lv_tk ALPHA = OUT }| ) }","emptied":true\}|.
    cs_out-message = |Deliveries taken off shipment { ls_in-shipment }. The empty shipment stays in SAP (delete it in VT02N if you want it gone).|.
  ENDMETHOD.

  METHOD revobd.
    "! Delete an outbound delivery (VL02N, delivery deletion through WS_DELIVERY_UPDATE). Not allowed once it is on a shipment, issued or invoiced.
    DATA ls_in TYPE ty_rev_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_dl) = vbeln_of( ls_in-delivery ).
    SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_dl INTO @DATA(lv_wa).
    IF sy-subrc <> 0.
      cs_out-ok = 'X'.
      cs_out-message = |Delivery { ls_in-delivery } does not exist (already deleted).|.
      RETURN.
    ENDIF.
    IF lv_wa IS NOT INITIAL AND lv_wa <> '00000000'.
      cs_out-message = |Delivery { ls_in-delivery } has its goods issue posted: reverse the goods issue first.|.
      RETURN.
    ENDIF.
    SELECT SINGLE tknum FROM vttp WHERE vbeln = @lv_dl INTO @DATA(lv_tk).
    IF sy-subrc = 0.
      cs_out-message = |Delivery { ls_in-delivery } is on shipment { lv_tk ALPHA = OUT }: take it off the shipment first.|.
      RETURN.
    ENDIF.
    SELECT f~vbeln FROM vbfa AS f INNER JOIN vbrk AS k ON k~vbeln = f~vbeln
      WHERE f~vbelv = @lv_dl AND f~vbtyp_n = 'M' AND k~fksto = @space
      INTO TABLE @DATA(lt_live).
    IF lt_live IS NOT INITIAL.
      cs_out-message = |Invoice { lt_live[ 1 ]-vbeln ALPHA = OUT } exists for delivery { ls_in-delivery }: cancel the invoice first.|.
      RETURN.
    ENDIF.
    DATA: lt_pk   TYPE STANDARD TABLE OF vbpok WITH DEFAULT KEY,
          lt_prot TYPE STANDARD TABLE OF prott WITH DEFAULT KEY,
          lv_e0   TYPE xfeld.
    CALL FUNCTION 'WS_DELIVERY_UPDATE'
      EXPORTING vbkok_wa = VALUE vbkok( vbeln_vl = lv_dl vbtyp_vl = 'J' likp_del = 'X' ) delivery = lv_dl synchron = 'X' nicht_sperren = 'X' commit = space
      IMPORTING ef_error_any_0 = lv_e0
      TABLES vbpok_tab = lt_pk prot = lt_prot
      EXCEPTIONS error_message = 1 OTHERS = 2.
    DATA(lv_rc) = sy-subrc.
    DATA(lv_err) = ``.
    IF lv_rc = 1.
      MESSAGE ID sy-msgid TYPE 'S' NUMBER sy-msgno WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4 INTO DATA(lv_m0).
      lv_err = lv_m0.
    ENDIF.
    LOOP AT lt_prot INTO DATA(ls_p) WHERE msgty = 'E' OR msgty = 'A'.
      MESSAGE ID ls_p-msgid TYPE 'S' NUMBER ls_p-msgno WITH ls_p-msgv1 ls_p-msgv2 ls_p-msgv3 ls_p-msgv4 INTO DATA(lv_m1).
      lv_err = |{ lv_err }{ COND string( WHEN lv_err IS NOT INITIAL THEN ' | ' ) }{ lv_m1 }|.
    ENDLOOP.
    IF lv_err IS INITIAL AND ( lv_rc <> 0 OR lv_e0 = 'X' ).
      lv_err = `SAP could not delete the delivery (see the delivery log in VL02N).`.
    ENDIF.
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: delivery { ls_in-delivery } can be deleted. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    SELECT SINGLE vbeln FROM likp WHERE vbeln = @lv_dl INTO @DATA(lv_still).
    IF sy-subrc = 0.
      cs_out-message = |The delete was sent but delivery { ls_in-delivery } still exists; check it in VL02N.|.
      RETURN.
    ENDIF.
    cs_out-ok = 'X'.
    cs_out-result = |\{"delivery":"{ js( |{ lv_dl ALPHA = OUT }| ) }","deleted":true\}|.
    cs_out-message = |Delivery { ls_in-delivery } deleted.|.
  ENDMETHOD.

  METHOD shipcost.
    "! Shipment costing and shipment processing status (VT02N): the pricing procedure is given, then the shipment is taken through planning, check-in, loading start, loading end,
    "! shipment completion and shipment start (BAPI_SHIPMENT_CHANGE). SAP's shipment cost customizing creates the shipment cost document; its number is read back and returned.
    DATA ls_in TYPE ty_rev_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA lv_tk TYPE tknum.
    lv_tk = condense( ls_in-shipment ).
    lv_tk = |{ lv_tk ALPHA = IN }|.
    SELECT SINGLE tknum, kkalsm, stdis, streg, stlbg, stlad, stabf, sttbg FROM vttk WHERE tknum = @lv_tk INTO @DATA(ls_k).
    IF sy-subrc <> 0.
      cs_out-message = |Shipment { ls_in-shipment } was not found.|.
      RETURN.
    ENDIF.
    DATA(lv_pp) = CONV t683-kalsm( to_upper( condense( ls_in-pricing ) ) ).
    IF lv_pp IS INITIAL.
      lv_pp = ls_k-kkalsm.
    ENDIF.
    IF lv_pp IS INITIAL AND to_upper( condense( ls_in-phase ) ) <> 'POST'.
      cs_out-message = `Give the pricing procedure for the shipment costing.`.
      RETURN.
    ENDIF.
    IF lv_pp IS NOT INITIAL.
      SELECT SINGLE kalsm FROM t683 WHERE kvewe = 'A' AND kappl = 'F' AND kalsm = @lv_pp INTO @DATA(lv_chk).
      IF sy-subrc <> 0.
        cs_out-message = |Pricing procedure { lv_pp } is not a shipment cost pricing procedure.|.
        RETURN.
      ENDIF.
    ENDIF.
    SELECT vbeln FROM vttp WHERE tknum = @lv_tk INTO TABLE @DATA(lt_d).
    IF lt_d IS INITIAL.
      cs_out-message = |Shipment { ls_in-shipment } has no deliveries.|.
      RETURN.
    ENDIF.
    DATA(lv_phase) = to_upper( condense( ls_in-phase ) ).
    DATA(lv_post) = xsdbool( lv_phase = 'POST' OR lv_phase = 'UNDOPOST' ).
    DATA(lv_undo) = xsdbool( lv_phase = 'UNDOPOST' OR lv_phase = 'UNDOPRE' ).
    DATA: ls_head TYPE bapishipmentheader,
          ls_act  TYPE bapishipmentheaderaction,
          lt_ret  TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY.
    ls_head-shipment_num = lv_tk.
    IF lv_undo = abap_true.
      " reset the statuses of this phase (the status cannot be reset while a later status is set or the shipment cost is settled; SAP says so)
      IF lv_post = abap_true.
        IF ls_k-sttbg IS NOT INITIAL.
          ls_act-status_shpmnt_start = 'C'.
        ENDIF.
        IF ls_k-stabf IS NOT INITIAL.
          ls_act-status_compl = 'C'.
        ENDIF.
        IF ls_k-stlad IS NOT INITIAL.
          ls_act-status_load_end = 'C'.
        ENDIF.
      ELSE.
        IF ls_k-stlbg IS NOT INITIAL.
          ls_act-status_load_start = 'C'.
        ENDIF.
        IF ls_k-streg IS NOT INITIAL.
          ls_act-status_checkin = 'C'.
        ENDIF.
        IF ls_k-stdis IS NOT INITIAL.
          ls_act-status_plan = 'C'.
        ENDIF.
      ENDIF.
    ELSEIF lv_post = abap_false.
      " before the goods issue: pricing procedure, planning, check-in, loading start
      ls_head-pricing_procedure = lv_pp. ls_head-shpmnt_cost_rel = 'X'. ls_act-pricing_procedure = 'C'. ls_act-shpmnt_cost_rel = 'C'.
      IF ls_k-stdis IS INITIAL.
        ls_head-status_plan = 'X'. ls_act-status_plan = 'C'.
      ENDIF.
      IF ls_k-streg IS INITIAL.
        ls_head-status_checkin = 'X'. ls_act-status_checkin = 'C'.
      ENDIF.
      IF ls_k-stlbg IS INITIAL.
        ls_head-status_load_start = 'X'. ls_act-status_load_start = 'C'.
      ENDIF.
    ELSE.
      " after the goods issue (SAP posts it from the loading end only when the delivery is already saved): loading end, completion, shipment start
      SELECT p~vbeln FROM vttp AS p INNER JOIN likp AS l ON l~vbeln = p~vbeln WHERE p~tknum = @lv_tk AND l~wadat_ist = '00000000' INTO TABLE @DATA(lt_open).
      IF lt_open IS NOT INITIAL.
        cs_out-message = |Delivery { lt_open[ 1 ]-vbeln ALPHA = OUT } has no goods issue yet: post the goods issue first.|.
        RETURN.
      ENDIF.
      IF ls_k-stlad IS INITIAL.
        ls_head-status_load_end = 'X'. ls_act-status_load_end = 'C'.
      ENDIF.
      IF ls_k-stabf IS INITIAL.
        ls_head-status_compl = 'X'. ls_act-status_compl = 'C'.
      ENDIF.
      IF ls_k-sttbg IS INITIAL.
        ls_head-status_shpmnt_start = 'X'. ls_act-status_shpmnt_start = 'C'.
      ENDIF.
    ENDIF.
    " nothing to change (SAP already set these statuses, e.g. from the goods issue): not an error, go on to read the cost back
    IF ls_act IS NOT INITIAL.
      CALL FUNCTION 'BAPI_SHIPMENT_CHANGE'
        EXPORTING headerdata = ls_head headerdataaction = ls_act
        TABLES return = lt_ret.
    ENDIF.
    DATA(lv_err) = errors_of( lt_ret ).
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      DATA(lv_what) = COND string( WHEN lv_undo = abap_true THEN `can have its statuses reset` WHEN lv_post = abap_true THEN `can be taken to loading end, completion and shipment start` ELSE |can be costed with { lv_pp } and taken to loading start| ).
      cs_out-message = |Check passed: shipment { ls_in-shipment } { lv_what }. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    SELECT SINGLE kkalsm, stdis, streg, stlbg, stlad, stabf, sttbg, dtabf, uzabf, dtdis, uzdis, dareg, uareg, dalbg, ualbg, dalen, ualen, datbg, uatbg FROM vttk WHERE tknum = @lv_tk INTO @DATA(ls_n).
    SELECT SINGLE fknum, netwr FROM vfkp WHERE rebel = @lv_tk INTO @DATA(ls_c).
    DATA(lv_cost) = COND string( WHEN sy-subrc = 0 THEN |"cost":\{"no":"{ ls_c-fknum }","net":{ ls_c-netwr }\},| ELSE `` ).
    cs_out-ok = 'X'.
    cs_out-result = |\{{ lv_cost }"shipment":"{ js( |{ lv_tk ALPHA = OUT }| ) }","pricing":"{ js( CONV string( ls_n-kkalsm ) ) }","planned":"{ ls_n-stdis }","checkIn":"{ ls_n-streg }","loadStart":"{ ls_n-stlbg }",| &&
                     |"loadEnd":"{ ls_n-stlad }","completed":"{ ls_n-stabf }","started":"{ ls_n-sttbg }","startDate":"{ ls_n-datbg }"\}|.
    cs_out-message = COND #( WHEN ls_c-fknum IS NOT INITIAL THEN |Shipment { ls_in-shipment } costed: shipment cost { ls_c-fknum ALPHA = OUT }.|
                             ELSE |Shipment { ls_in-shipment } updated with pricing procedure { lv_pp }; SAP has not made a shipment cost document yet.| ).
  ENDMETHOD.

  METHOD pgi.
    DATA ls_in TYPE ty_bill_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_dl) = vbeln_of( ls_in-delivery ).
    SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_dl INTO @DATA(lv_wa).
    IF sy-subrc <> 0.
      cs_out-message = |Delivery { ls_in-delivery } was not found.|.
      RETURN.
    ENDIF.
    IF lv_wa IS NOT INITIAL AND lv_wa <> '00000000'.
      cs_out-ok = 'X'.
      cs_out-result = |\{"delivery":"{ js( |{ lv_dl ALPHA = OUT }| ) }","goodsIssueDate":"{ lv_wa }","existing":true\}|.
      cs_out-message = |Goods issue of delivery { ls_in-delivery } is already posted ({ lv_wa }).|.
      RETURN.
    ENDIF.
    SELECT posnr, matnr, charg, werks, lfimg, lgmng, vrkme, meins FROM lips WHERE vbeln = @lv_dl AND lfimg > 0 ORDER BY posnr INTO TABLE @DATA(lt_i).
    IF lt_i IS INITIAL.
      cs_out-message = |Delivery { ls_in-delivery } has no items with a quantity.|.
      RETURN.
    ENDIF.
    DATA: ls_ok   TYPE vbkok,
          lt_pk   TYPE STANDARD TABLE OF vbpok WITH DEFAULT KEY,
          lt_prot TYPE STANDARD TABLE OF prott WITH DEFAULT KEY,
          lv_e0   TYPE xfeld,
          lv_egi  TYPE xfeld.
    LOOP AT lt_i INTO DATA(ls_i).
      APPEND VALUE #( vbeln_vl = lv_dl posnr_vl = ls_i-posnr vbeln = lv_dl posnn = ls_i-posnr matnr = ls_i-matnr charg = ls_i-charg werks = ls_i-werks
                      lfimg = ls_i-lfimg lgmng = ls_i-lgmng pikmg = ls_i-lfimg vrkme = ls_i-vrkme meins = ls_i-meins ) TO lt_pk.
    ENDLOOP.
    ls_ok = VALUE #( vbeln_vl = lv_dl vbtyp_vl = 'J' wabuc = 'X' wadat_ist = sy-datum ).
    CALL FUNCTION 'WS_DELIVERY_UPDATE'
      EXPORTING vbkok_wa = ls_ok delivery = lv_dl synchron = 'X' update_picking = 'X' nicht_sperren = 'X' commit = space
      IMPORTING ef_error_any_0 = lv_e0 ef_error_in_goods_issue_0 = lv_egi
      TABLES vbpok_tab = lt_pk prot = lt_prot
      EXCEPTIONS error_message = 1 OTHERS = 2.
    DATA(lv_rc) = sy-subrc.
    DATA(lv_err) = ``.
    IF lv_rc = 1.
      MESSAGE ID sy-msgid TYPE 'S' NUMBER sy-msgno WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4 INTO DATA(lv_m0).
      lv_err = lv_m0.
    ENDIF.
    LOOP AT lt_prot INTO DATA(ls_p) WHERE msgty = 'E' OR msgty = 'A'.
      MESSAGE ID ls_p-msgid TYPE 'S' NUMBER ls_p-msgno WITH ls_p-msgv1 ls_p-msgv2 ls_p-msgv3 ls_p-msgv4 INTO DATA(lv_m1).
      lv_err = |{ lv_err }{ COND string( WHEN lv_err IS NOT INITIAL THEN ' | ' ) }{ lv_m1 }|.
    ENDLOOP.
    IF lv_err IS INITIAL AND ( lv_rc <> 0 OR lv_e0 = 'X' OR lv_egi = 'X' ).
      lv_err = `SAP could not post the goods issue (see the delivery log in VL02N).`.
    ENDIF.
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: goods issue of delivery { ls_in-delivery } ({ lines( lt_pk ) } item(s)) can be posted. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    SELECT SINGLE wadat_ist FROM likp WHERE vbeln = @lv_dl INTO @lv_wa.
    IF lv_wa IS INITIAL OR lv_wa = '00000000'.
      cs_out-message = `The goods issue was sent but is not posted yet; check the delivery in VL02N.`.
      RETURN.
    ENDIF.
    cs_out-ok = 'X'.
    cs_out-result = |\{"delivery":"{ js( |{ lv_dl ALPHA = OUT }| ) }","goodsIssueDate":"{ lv_wa }"\}|.
    cs_out-message = |Goods issue posted for delivery { ls_in-delivery } on { lv_wa }.|.
  ENDMETHOD.

  METHOD openobd.
    DATA ls_in TYPE ty_open_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_plant) = CONV vstel( to_upper( condense( ls_in-plant ) ) ).
    IF lv_plant IS INITIAL.
      cs_out-message = `Give the dispatch plant (shipping point).`.
      RETURN.
    ENDIF.
    DATA lv_since TYPE d.
    lv_since = sy-datum - COND i( WHEN ls_in-days > 0 AND ls_in-days <= 60 THEN ls_in-days ELSE 14 ).
    SELECT vbeln, werks, route, erdat, wadat_ist FROM likp WHERE vstel = @lv_plant AND erdat >= @lv_since
      ORDER BY vbeln DESCENDING INTO TABLE @DATA(lt_l) UP TO 300 ROWS.
    DATA(lv_json) = ``.
    DATA(lv_n) = 0.
    LOOP AT lt_l INTO DATA(ls_l).
      " only OBDs that are not on a shipment yet and whose goods have not left
      IF ls_l-wadat_ist IS NOT INITIAL AND ls_l-wadat_ist <> '00000000'.
        CONTINUE.
      ENDIF.
      SELECT SINGLE tknum FROM vttp WHERE vbeln = @ls_l-vbeln INTO @DATA(lv_on).
      IF sy-subrc = 0.
        CONTINUE.
      ENDIF.
      SELECT SUM( lfimg ) AS qty, COUNT( * ) AS lines FROM lips WHERE vbeln = @ls_l-vbeln AND lfimg > 0 INTO @DATA(ls_s).
      IF ls_s-lines = 0.
        CONTINUE.
      ENDIF.
      SELECT SINGLE vgbel FROM lips WHERE vbeln = @ls_l-vbeln AND vgbel <> @space INTO @DATA(lv_po).
      lv_n = lv_n + 1.
      lv_json = |{ lv_json }{ COND string( WHEN lv_json IS NOT INITIAL THEN ',' ) }\{"delivery":"{ js( |{ ls_l-vbeln ALPHA = OUT }| ) }",|.
      lv_json = |{ lv_json }"to":"{ ls_l-werks }","route":"{ ls_l-route }","created":"{ ls_l-erdat }","lines":{ ls_s-lines },"qty":{ ls_s-qty },"po":"{ lv_po }"\}|.
      IF lv_n >= 100.
        EXIT.
      ENDIF.
    ENDLOOP.
    cs_out-ok = 'X'.
    cs_out-result = |\{"plant":"{ lv_plant }","deliveries":[{ lv_json }]\}|.
    cs_out-message = |{ lv_n } open delivery(ies) at { lv_plant }.|.
  ENDMETHOD.

  METHOD loadlist.
    DATA ls_in TYPE ty_load_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    IF ls_in-deliveries IS INITIAL.
      cs_out-message = `Give the delivery number(s).`.
      RETURN.
    ENDIF.
    DATA(lv_json) = ``.
    LOOP AT ls_in-deliveries INTO DATA(lv_d0).
      DATA(lv_d) = vbeln_of( lv_d0 ).
      SELECT p~posnr, p~matnr, p~charg, p~lfimg, p~vrkme, p~brgew, p~gewei, t~maktx
        FROM lips AS p LEFT OUTER JOIN makt AS t ON t~matnr = p~matnr AND t~spras = 'E'
        WHERE p~vbeln = @lv_d AND p~lfimg > 0 ORDER BY p~posnr INTO TABLE @DATA(lt_i).
      LOOP AT lt_i INTO DATA(ls_i).
        DATA(lv_cases) = CONV decfloat34( 0 ).
        SELECT SINGLE umrez, umren FROM marm WHERE matnr = @ls_i-matnr AND meinh = 'KAR' INTO @DATA(ls_m).
        IF sy-subrc = 0 AND ls_m-umrez > 0.
          lv_cases = ls_i-lfimg * ls_m-umren / ls_m-umrez.
        ENDIF.
        DATA(lv_kg) = COND decfloat34( WHEN ls_i-gewei = 'G' THEN ls_i-brgew / 1000 ELSE ls_i-brgew ).
        lv_json = |{ lv_json }{ COND string( WHEN lv_json IS NOT INITIAL THEN ',' ) }\{"delivery":"{ js( |{ lv_d ALPHA = OUT }| ) }","item":"{ ls_i-posnr }","matnr":"{ js( |{ ls_i-matnr ALPHA = OUT }| ) }",|.
        lv_json = |{ lv_json }"desc":"{ js( ls_i-maktx ) }","batch":"{ js( ls_i-charg ) }","qty":{ ls_i-lfimg },"uom":"{ ls_i-vrkme }","cases":{ lv_cases },"kg":{ lv_kg }\}|.
      ENDLOOP.
    ENDLOOP.
    cs_out-ok = 'X'.
    cs_out-result = |\{"lines":[{ lv_json }]\}|.
    cs_out-message = `Loading list read.`.
  ENDMETHOD.

  METHOD obd.
    DATA ls_in TYPE ty_obd_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_po) = ebeln_of( ls_in-po ).
    SELECT SINGLE reswk, bsakz FROM ekko WHERE ebeln = @lv_po INTO @DATA(ls_h).
    IF sy-subrc <> 0 OR ls_h-bsakz <> 'T'.
      cs_out-message = |{ ls_in-po } is not a stock transport order.|.
      RETURN.
    ENDIF.
    IF ls_in-items IS INITIAL.
      cs_out-message = `Give the PO items and quantities for the delivery.`.
      RETURN.
    ENDIF.
    " shipping point: the supplying plant's (same code as the plant in this company), else its first assigned one
    DATA(lv_vstel) = CONV vstel( to_upper( condense( ls_in-ship_point ) ) ).
    IF lv_vstel IS INITIAL.
      SELECT SINGLE vstel FROM tvswz WHERE werks = @ls_h-reswk AND vstel = @ls_h-reswk INTO @lv_vstel.
      IF sy-subrc <> 0.
        SELECT SINGLE vstel FROM tvswz WHERE werks = @ls_h-reswk INTO @lv_vstel.
      ENDIF.
    ENDIF.
    IF lv_vstel IS INITIAL.
      cs_out-message = |No shipping point is assigned to plant { ls_h-reswk }.|.
      RETURN.
    ENDIF.
    DATA lt_sto TYPE STANDARD TABLE OF bapidlvreftosto WITH DEFAULT KEY.
    LOOP AT ls_in-items INTO DATA(ls_i).
      DATA(lv_item) = CONV ebelp( ls_i-item ).
      lv_item = |{ lv_item ALPHA = IN }|.
      SELECT SINGLE meins FROM ekpo WHERE ebeln = @lv_po AND ebelp = @lv_item INTO @DATA(lv_uom).
      IF sy-subrc <> 0.
        cs_out-message = |PO { lv_po } has no item { lv_item }.|.
        RETURN.
      ENDIF.
      SELECT SUM( menge ) AS menge, SUM( glmng ) AS glmng FROM eket WHERE ebeln = @lv_po AND ebelp = @lv_item INTO @DATA(ls_q).
      IF ls_i-qty <= 0 OR ls_i-qty > ls_q-menge - ls_q-glmng.
        cs_out-message = |Item { lv_item }: { ls_i-qty } is not within the quantity still to be delivered ({ ls_q-menge - ls_q-glmng }).|.
        RETURN.
      ENDIF.
      APPEND VALUE #( ref_doc = lv_po ref_item = lv_item dlv_qty = ls_i-qty sales_unit = lv_uom ) TO lt_sto.
    ENDLOOP.
    DATA: lt_ret  TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY,
          lt_dlv  TYPE STANDARD TABLE OF bapishpdelivnumb WITH DEFAULT KEY,
          lt_crt  TYPE STANDARD TABLE OF bapidlvitemcreated WITH DEFAULT KEY,
          lv_deliv TYPE bapishpdelivnumb-deliv_numb,
          lv_num  TYPE bapidlvcreateheader-num_deliveries,
          lv_due  TYPE bapidlvcreateheader-due_date.
    lv_due = sy-datum + 30.
    CALL FUNCTION 'BAPI_OUTB_DELIVERY_CREATE_STO'
      EXPORTING ship_point = lv_vstel due_date = lv_due
      IMPORTING delivery = lv_deliv num_deliveries = lv_num
      TABLES stock_trans_items = lt_sto deliveries = lt_dlv created_items = lt_crt return = lt_ret.
    DATA(lv_err) = errors_of( lt_ret ).
    IF lv_err IS NOT INITIAL OR lv_deliv IS INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = COND #( WHEN lv_err IS NOT INITIAL THEN lv_err ELSE `SAP did not create a delivery (nothing is due for the given items).` ).
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: a delivery with { lines( lt_crt ) } item(s) would be created from shipping point { lv_vstel }. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    cs_out-ok = 'X'.
    cs_out-result = |\{"delivery":"{ lv_deliv ALPHA = OUT }","shipPoint":"{ lv_vstel }","items":{ lines( lt_crt ) }\}|.
    cs_out-message = |Delivery { lv_deliv ALPHA = OUT } created.|.
  ENDMETHOD.

  METHOD shipment.
    DATA ls_in TYPE ty_shp_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    IF ls_in-deliveries IS INITIAL.
      cs_out-message = `Give the delivery number(s) for the shipment.`.
      RETURN.
    ENDIF.
    DATA: ls_head TYPE bapishipmentheader,
          lt_item TYPE STANDARD TABLE OF bapishipmentitem WITH DEFAULT KEY,
          lt_ret  TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY,
          lv_vstel TYPE vstel,
          lv_route TYPE route,
          lv_tknum TYPE bapishipmentids-shipmentnum.
    LOOP AT ls_in-deliveries INTO DATA(lv_d).
      DATA(lv_dl) = vbeln_of( lv_d ).
      SELECT SINGLE vstel, route FROM likp WHERE vbeln = @lv_dl INTO @DATA(ls_l).
      IF sy-subrc <> 0.
        cs_out-message = |Delivery { lv_d } was not found.|.
        RETURN.
      ENDIF.
      SELECT SINGLE tknum FROM vttp WHERE vbeln = @lv_dl INTO @DATA(lv_on).
      IF sy-subrc = 0.
        cs_out-message = |Delivery { lv_d } is already on shipment { lv_on ALPHA = OUT }.|.
        RETURN.
      ENDIF.
      IF lv_vstel IS INITIAL.
        lv_vstel = ls_l-vstel.
        lv_route = ls_l-route.
      ENDIF.
      APPEND VALUE #( delivery = lv_dl ) TO lt_item.
    ENDLOOP.
    DATA(lv_carrier) = CONV lifnr( condense( ls_in-carrier ) ).
    lv_carrier = |{ lv_carrier ALPHA = IN }|.
    ls_head = VALUE #( shipment_type = COND #( WHEN ls_in-ship_type IS NOT INITIAL THEN ls_in-ship_type ELSE 'ZSD1' ) trans_plan_pt = lv_vstel shipment_route = lv_route
                       service_agent_id = lv_carrier container_id = to_upper( condense( ls_in-vehicle ) ) external_id_1 = ls_in-ext1 shipping_type = '01' ).
    CALL FUNCTION 'BAPI_SHIPMENT_CREATE'
      EXPORTING headerdata = ls_head
      IMPORTING transport = lv_tknum
      TABLES itemdata = lt_item return = lt_ret.
    DATA(lv_err) = errors_of( lt_ret ).
    IF lv_err IS NOT INITIAL OR lv_tknum IS INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = COND #( WHEN lv_err IS NOT INITIAL THEN lv_err ELSE `SAP did not create a shipment.` ).
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: a { ls_head-shipment_type } shipment on route { lv_route } with { lines( lt_item ) } delivery(ies) would be created. Nothing was kept.|.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    cs_out-ok = 'X'.
    cs_out-result = |\{"shipment":"{ lv_tknum ALPHA = OUT }","route":"{ lv_route }","planningPoint":"{ lv_vstel }"\}|.
    cs_out-message = |Shipment { lv_tknum ALPHA = OUT } created.|.
  ENDMETHOD.

  METHOD billing.
    DATA ls_in TYPE ty_bill_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_dl) = vbeln_of( ls_in-delivery ).
    SELECT SINGLE lfart, wadat_ist FROM likp WHERE vbeln = @lv_dl INTO @DATA(ls_l).
    IF sy-subrc <> 0.
      cs_out-message = |Delivery { ls_in-delivery } was not found.|.
      RETURN.
    ENDIF.
    SELECT SINGLE vbeln FROM vbfa WHERE vbelv = @lv_dl AND vbtyp_n = 'M' INTO @DATA(lv_bill).
    IF sy-subrc = 0.
      cs_out-ok = 'X'.
      cs_out-result = |\{"billing":"{ lv_bill ALPHA = OUT }","existing":true\}|.
      cs_out-message = |Delivery { ls_in-delivery } is already billed: { lv_bill ALPHA = OUT }.|.
      RETURN.
    ENDIF.
    IF ls_l-wadat_ist IS INITIAL OR ls_l-wadat_ist = '00000000'.
      cs_out-message = |Delivery { ls_in-delivery } has no goods issue yet; the invoice follows the goods issue.|.
      RETURN.
    ENDIF.
    " billing type of a stock transfer delivery (what the depots bill with today: ZBST); TVARVC ZTMS_STO_FKART overrides
    DATA(lv_fkart) = CONV fkart( zcl_tms_core=>get_param( iv_name = 'ZTMS_STO_FKART' iv_default = 'ZBST' ) ).
    DATA: lt_bill TYPE STANDARD TABLE OF bapivbrk WITH DEFAULT KEY,
          lt_ok   TYPE STANDARD TABLE OF bapivbrksuccess WITH DEFAULT KEY,
          lt_ret  TYPE STANDARD TABLE OF bapiret1 WITH DEFAULT KEY,
          lt_er   TYPE STANDARD TABLE OF bapivbrkerrors WITH DEFAULT KEY.
    APPEND VALUE #( ref_doc = lv_dl ref_doc_ca = 'J' doc_type = lv_fkart bill_date = sy-datum ) TO lt_bill.
    CALL FUNCTION 'BAPI_BILLINGDOC_CREATEMULTIPLE'
      EXPORTING testrun = is_in-testrun
      TABLES billingdatain = lt_bill return = lt_ret errors = lt_er success = lt_ok.
    DATA lv_err TYPE string.
    LOOP AT lt_ret INTO DATA(ls_r) WHERE type = 'E' OR type = 'A'.
      lv_err = |{ lv_err }{ COND string( WHEN lv_err IS NOT INITIAL THEN ' | ' ) }{ ls_r-message }|.
    ENDLOOP.
    IF lv_err IS INITIAL AND lt_er IS NOT INITIAL.
      lv_err = `The billing document could not be created (see SAP's billing log for the delivery).`.
    ENDIF.
    IF lv_err IS NOT INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = lv_err.
      RETURN.
    ENDIF.
    IF is_in-testrun = 'X'.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-ok = 'X'.
      cs_out-message = |Check passed: delivery { ls_in-delivery } can be billed as { lv_fkart }. Nothing was kept.|.
      RETURN.
    ENDIF.
    READ TABLE lt_ok INTO DATA(ls_ok) INDEX 1.
    IF sy-subrc <> 0 OR ls_ok-bill_doc IS INITIAL.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      cs_out-message = `SAP did not return a billing document.`.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
    cs_out-ok = 'X'.
    cs_out-result = |\{"billing":"{ ls_ok-bill_doc ALPHA = OUT }","billingType":"{ lv_fkart }"\}|.
    cs_out-message = |Billing document { ls_ok-bill_doc ALPHA = OUT } created. The e-way bill follows in ZEWAY_BILL_LOG.|.
  ENDMETHOD.

  METHOD status.
    DATA ls_in TYPE ty_stat_in.
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-params pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = ls_in ).
      CATCH cx_root INTO DATA(lx).
        cs_out-message = |Params are not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    DATA(lv_json) = ``.
    " goods receipt on the PO (MIGO at the receiving depot)
    IF ls_in-po IS NOT INITIAL.
      DATA(lv_po) = ebeln_of( ls_in-po ).
      SELECT SUM( menge ) AS ordered, SUM( glmng ) AS on_delivery, SUM( wemng ) AS received FROM eket WHERE ebeln = @lv_po INTO @DATA(ls_q).
      DATA(lv_all) = COND string( WHEN ls_q-received >= ls_q-ordered AND ls_q-ordered > 0 THEN 'true' ELSE 'false' ).
      lv_json = |"po":\{"ordered":{ ls_q-ordered },"onDelivery":{ ls_q-on_delivery },"received":{ ls_q-received },|.
      lv_json = |{ lv_json }"receivedAll":{ lv_all }\}|.
    ENDIF.
    DATA(lv_d) = vbeln_of( ls_in-delivery ).
    IF ls_in-delivery IS NOT INITIAL.
      SELECT SINGLE wadat_ist, route, vstel FROM likp WHERE vbeln = @lv_d INTO @DATA(ls_l).
      IF sy-subrc = 0.
        " batches picked: every delivery line with a quantity has its batch (batch-managed materials only)
        DATA(lv_bp) = abap_true.
        DATA(lv_nl) = 0.
        SELECT p~charg, p~lfimg, m~xchpf FROM lips AS p INNER JOIN mara AS m ON m~matnr = p~matnr
          WHERE p~vbeln = @lv_d AND p~lfimg > 0 INTO TABLE @DATA(lt_li).
        LOOP AT lt_li INTO DATA(ls_li).
          lv_nl = lv_nl + 1.
          IF ls_li-xchpf = 'X' AND ls_li-charg IS INITIAL.
            lv_bp = abap_false.
          ENDIF.
        ENDLOOP.
        IF lv_nl = 0.
          lv_bp = abap_false.
        ENDIF.
        DATA(lv_gi) = COND string( WHEN ls_l-wadat_ist IS NOT INITIAL AND ls_l-wadat_ist <> '00000000' THEN 'true' ELSE 'false' ).
        lv_json = |{ lv_json }{ COND string( WHEN lv_json IS NOT INITIAL THEN ',' ) }"delivery":\{"no":"{ lv_d ALPHA = OUT }","goodsIssued":{ lv_gi },|.
        lv_json = |{ lv_json }"goodsIssueDate":"{ ls_l-wadat_ist }","route":"{ ls_l-route }",|.
        lv_json = |{ lv_json }"batchPicked":{ COND string( WHEN lv_bp = abap_true THEN 'true' ELSE 'false' ) },"lines":{ lv_nl }\}|.
        SELECT SINGLE vbeln FROM vbfa WHERE vbelv = @lv_d AND vbtyp_n = 'M' INTO @DATA(lv_bill).
        IF sy-subrc = 0.
          SELECT SINGLE fkart, xblnr, netwr, fksto FROM vbrk WHERE vbeln = @lv_bill INTO @DATA(ls_b).
          lv_json = |{ lv_json },"billing":\{"no":"{ lv_bill ALPHA = OUT }","type":"{ ls_b-fkart }","odn":"{ ls_b-xblnr }","value":{ ls_b-netwr },"cancelled":{ COND string( WHEN ls_b-fksto IS NOT INITIAL THEN 'true' ELSE 'false' ) }\}|.
        ENDIF.
        SELECT SINGLE lblni FROM essr WHERE lblne = @lv_d AND loekz = @space INTO @DATA(lv_ses).
        IF sy-subrc = 0.
          lv_json = |{ lv_json },"ses":\{"no":"{ lv_ses }"\}|.
        ENDIF.
      ENDIF.
    ENDIF.
    IF ls_in-shipment IS NOT INITIAL.
      DATA(lv_t) = CONV tknum( condense( ls_in-shipment ) ).
      lv_t = |{ lv_t ALPHA = IN }|.
      SELECT SINGLE tdlnr, route, sttrg, signi FROM vttk WHERE tknum = @lv_t INTO @DATA(ls_s).
      IF sy-subrc = 0.
        lv_json = |{ lv_json }{ COND string( WHEN lv_json IS NOT INITIAL THEN ',' ) }"shipment":\{"no":"{ lv_t ALPHA = OUT }","route":"{ ls_s-route }","carrier":"{ ls_s-tdlnr }","stage":"{ ls_s-sttrg }"\}|.
        SELECT SINGLE fknum, netwr, stabr, lblni, ebeln FROM vfkp WHERE rebel = @lv_t INTO @DATA(ls_c).
        IF sy-subrc = 0.
          lv_json = |{ lv_json },"cost":\{"no":"{ ls_c-fknum }","net":{ ls_c-netwr },"settled":"{ ls_c-stabr }","servicePo":"{ ls_c-ebeln }","entrySheet":"{ ls_c-lblni }"\}|.
        ENDIF.
      ENDIF.
    ENDIF.
    cs_out-ok = 'X'.
    cs_out-result = |\{{ lv_json }\}|.
    cs_out-message = `Status read.`.
  ENDMETHOD.

ENDCLASS.
