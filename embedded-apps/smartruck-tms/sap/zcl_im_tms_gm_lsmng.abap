"! BAdI MB_BAPI_GOODSMVT_CREATE (enhancement spot MB_GOODSMOVEMENT): Trip Trail posts the goods receipt against the OBD with BAPI_GOODSMVT_CREATE, which has no field for the
"! quantity in the delivery note (MSEG-LSMNG, MIGO tab Quantity). ZCL_TMS_PROC passes it in EXTENSIONIN, one row per goods movement item, structure ZTMS_LSMNG:
"! VALUEPART1 = item number in the BAPI call, material, quantity in delivery note and unit, separated by a vertical bar. Rows of any other structure, and calls without such rows, are not touched.
CLASS zcl_im_tms_gm_lsmng DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_ex_mb_bapi_goodsmvt_create.
ENDCLASS.

CLASS zcl_im_tms_gm_lsmng IMPLEMENTATION.
  METHOD if_ex_mb_bapi_goodsmvt_create~extensionin_to_matdoc.
    CONSTANTS lc_struc TYPE bapiparex-structure VALUE 'ZTMS_LSMNG'.
    LOOP AT extension_in INTO DATA(ls_ext) WHERE structure = lc_struc.
      SPLIT ls_ext-valuepart1 AT '|' INTO DATA(lv_n) DATA(lv_matnr) DATA(lv_qty) DATA(lv_uom).
      DATA(lv_i) = CONV i( condense( lv_n ) ).
      IF lv_i < 1 OR lv_i > lines( ct_imseg ).
        CONTINUE.
      ENDIF.
      ASSIGN ct_imseg[ lv_i ] TO FIELD-SYMBOL(<ls_seg>).
      " the n-th item of the call must be the same material, otherwise this row is not for it
      IF condense( |{ <ls_seg>-matnr ALPHA = OUT }| ) <> condense( |{ lv_matnr ALPHA = OUT }| ).
        CONTINUE.
      ENDIF.
      <ls_seg>-lsmng = CONV lsmng( condense( lv_qty ) ).
      <ls_seg>-lsmeh = COND lsmeh( WHEN lv_uom IS NOT INITIAL THEN CONV lsmeh( condense( lv_uom ) ) ELSE <ls_seg>-erfme ).
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
