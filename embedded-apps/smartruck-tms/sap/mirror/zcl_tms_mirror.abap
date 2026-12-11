"! Trip Trail transaction mirror: writes one JSON row into one of the mirror tables (ZTMS_INDENT, ZTMS_INDENT_IT, ZTMS_INDENT_UN, ZTMS_ORDER, ZTMS_SHIPMENT, ZTMS_FRT_INV, ZTMS_TXN).
"! Whitelisted table names only, upsert (MODIFY) by the table key, no COMMIT here (the OData create commits). Changed-on / changed-by are stamped here, not trusted from the caller.
CLASS zcl_tms_mirror DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    CLASS-METHODS write
      IMPORTING is_in TYPE zcl_tms_ty=>ts_txnsync iv_user TYPE string OPTIONAL
      RETURNING VALUE(rs_out) TYPE zcl_tms_ty=>ts_txnsync.
    CLASS-METHODS allowed
      IMPORTING iv_tab TYPE csequence RETURNING VALUE(rv_ok) TYPE abap_bool.
ENDCLASS.

CLASS zcl_tms_mirror IMPLEMENTATION.

  METHOD allowed.
    rv_ok = xsdbool( to_upper( iv_tab ) = 'ZTMS_INDENT' OR to_upper( iv_tab ) = 'ZTMS_INDENT_IT' OR to_upper( iv_tab ) = 'ZTMS_INDENT_UN' OR to_upper( iv_tab ) = 'ZTMS_ORDER'
                  OR to_upper( iv_tab ) = 'ZTMS_SHIPMENT' OR to_upper( iv_tab ) = 'ZTMS_FRT_INV' OR to_upper( iv_tab ) = 'ZTMS_TXN' OR to_upper( iv_tab ) = 'ZTMS_ACTLOG' ).
  ENDMETHOD.

  METHOD write.
    rs_out = is_in.
    CLEAR: rs_out-ok, rs_out-message.
    DATA(lv_tab) = to_upper( CONV string( is_in-entity ) ).
    IF allowed( lv_tab ) = abap_false.
      rs_out-message = |{ is_in-entity } is not a Trip Trail mirror table.|.
      RETURN.
    ENDIF.
    IF is_in-row IS INITIAL.
      rs_out-message = `Row is empty.`.
      RETURN.
    ENDIF.
    DATA lr_wa TYPE REF TO data.
    CREATE DATA lr_wa TYPE (lv_tab).
    ASSIGN lr_wa->* TO FIELD-SYMBOL(<wa>).
    TRY.
        /ui2/cl_json=>deserialize( EXPORTING json = is_in-row pretty_name = /ui2/cl_json=>pretty_mode-none CHANGING data = <wa> ).
      CATCH cx_root INTO DATA(lx).
        rs_out-message = |Row is not valid JSON: { lx->get_text( ) }|.
        RETURN.
    ENDTRY.
    " every key column must be filled (client is handled by the database interface)
    DATA(lo_t) = CAST cl_abap_structdescr( cl_abap_typedescr=>describe_by_data( <wa> ) ).
    LOOP AT lo_t->get_ddic_field_list( ) INTO DATA(ls_fld) WHERE keyflag = abap_true AND fieldname <> 'MANDT'.
      ASSIGN COMPONENT ls_fld-fieldname OF STRUCTURE <wa> TO FIELD-SYMBOL(<k>).
      IF sy-subrc <> 0 OR <k> IS INITIAL.
        rs_out-message = |Key column { ls_fld-fieldname } is empty.|.
        RETURN.
      ENDIF.
    ENDLOOP.
    ASSIGN COMPONENT 'MANDT' OF STRUCTURE <wa> TO FIELD-SYMBOL(<m>).
    IF sy-subrc = 0.
      <m> = sy-mandt.
    ENDIF.
    ASSIGN COMPONENT 'CHG_TS' OF STRUCTURE <wa> TO FIELD-SYMBOL(<ts>).
    IF sy-subrc = 0.
      GET TIME STAMP FIELD <ts>.
    ENDIF.
    ASSIGN COMPONENT 'CHG_BY' OF STRUCTURE <wa> TO FIELD-SYMBOL(<by>).
    IF sy-subrc = 0.
      <by> = COND string( WHEN iv_user IS NOT INITIAL THEN iv_user ELSE sy-uname ).
    ENDIF.
    MODIFY (lv_tab) FROM <wa>.
    IF sy-subrc <> 0.
      rs_out-message = |Writing { lv_tab } failed (sy-subrc { sy-subrc }).|.
      RETURN.
    ENDIF.
    rs_out-ok = 'X'.
    rs_out-message = |{ lv_tab } saved|.
  ENDMETHOD.

ENDCLASS.
