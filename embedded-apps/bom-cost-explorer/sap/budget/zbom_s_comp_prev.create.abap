CLASS zcl_ztms_mkt DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
  PRIVATE SECTION.
    METHODS mk IMPORTING iv_tab TYPE tabname iv_text TYPE as4text it_fld TYPE string_table RETURNING VALUE(rv_log) TYPE string.
ENDCLASS.

CLASS zcl_ztms_mkt IMPLEMENTATION.
  METHOD mk.
    DATA: ls_h TYPE dd02v, lt_f TYPE STANDARD TABLE OF dd03p WITH DEFAULT KEY, ls_f TYPE dd03p, lv_rc TYPE sy-subrc, lv_pos TYPE i,
          lv_task TYPE trkorr VALUE 'EDSK9B0F1Y', lt_objs TYPE STANDARD TABLE OF e071 WITH DEFAULT KEY.
    ls_h-tabname = iv_tab. ls_h-ddlanguage = 'E'. ls_h-tabclass = 'INTTAB'. ls_h-ddtext = iv_text. ls_h-contflag = 'A'. ls_h-mainflag = 'X'.
    LOOP AT it_fld INTO DATA(lv_fld).
      SPLIT lv_fld AT '|' INTO DATA(lv_n) DATA(lv_ty) DATA(lv_len) DATA(lv_dec) DATA(lv_key).
      lv_pos = lv_pos + 1. CLEAR ls_f.
      ls_f-tabname = iv_tab. ls_f-fieldname = to_upper( lv_n ). ls_f-position = lv_pos. ls_f-datatype = lv_ty. ls_f-leng = lv_len. ls_f-decimals = lv_dec.
      CASE lv_ty.
        WHEN 'CHAR'. ls_f-inttype = 'C'. ls_f-intlen = ls_f-leng * 2.
        WHEN 'DEC'. ls_f-inttype = 'P'. ls_f-intlen = ( CONV i( lv_len ) + 2 ) / 2.
      ENDCASE.
      APPEND ls_f TO lt_f.
    ENDLOOP.
    CALL FUNCTION 'DDIF_TABL_PUT' EXPORTING name = iv_tab dd02v_wa = ls_h TABLES dd03p_tab = lt_f EXCEPTIONS OTHERS = 6.
    lv_rc = sy-subrc. rv_log = rv_log && |put rc { lv_rc };|. IF lv_rc <> 0. RETURN. ENDIF.
    CALL FUNCTION 'TR_TADIR_INTERFACE' EXPORTING wi_test_modus = space wi_tadir_pgmid = 'R3TR' wi_tadir_object = 'TABL' wi_tadir_obj_name = CONV sobj_name( iv_tab ) wi_tadir_devclass = 'ZEMAMI' EXCEPTIONS OTHERS = 1.
    rv_log = rv_log && |tadir rc { sy-subrc };|.
    APPEND VALUE #( pgmid = 'R3TR' object = 'TABL' obj_name = iv_tab ) TO lt_objs.
    CALL FUNCTION 'TRINT_APPEND_COMM' EXPORTING wi_exclusive = space wi_sel_e071 = 'X' wi_trkorr = lv_task TABLES wt_e071 = lt_objs EXCEPTIONS OTHERS = 1.
    rv_log = rv_log && |append rc { sy-subrc };|.
    CALL FUNCTION 'DDIF_TABL_ACTIVATE' EXPORTING name = iv_tab auth_chk = space prid = 0 IMPORTING rc = lv_rc EXCEPTIONS OTHERS = 3.
    rv_log = rv_log && |activate rc { lv_rc } / { sy-subrc };|.
    COMMIT WORK.
  ENDMETHOD.

  METHOD if_oo_adt_classrun~main.
    out->write( mk( iv_tab = 'ZBOM_S_COMP_PREV' iv_text = 'Budget rate: ZCOMPONENT / ZCOMPONENT_N preview row'
        it_fld = VALUE #(
          ( `matnr|CHAR|18|0|` ) ( `maktx|CHAR|40|0|` ) ( `land1|CHAR|3|0|` ) ( `tabname|CHAR|12|0|` ) ( `werks|CHAR|4|0|` )
          ( `gjahr|CHAR|4|0|` ) ( `valid_from|CHAR|8|0|` ) ( `valid_to|CHAR|8|0|` )
          ( `basic|DEC|15|6|` ) ( `freight|DEC|15|6|` ) ( `landed|DEC|15|6|` ) ( `epein|DEC|15|6|` )
          ( `tgt_year|CHAR|4|0|` ) ( `waers|CHAR|5|0|` ) ( `meins|CHAR|3|0|` ) ( `frt_src|CHAR|4|0|` ) ( `appr_status|CHAR|1|0|` ) ) ) ).
  ENDMETHOD.
ENDCLASS.
