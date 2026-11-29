" ZCL_ZMM_BOM_COST_MPC_EXT->migo_define (called at the end of define, after povar_define); model stamp 20261129120000. EDSK9B0ER0.
  METHOD migo_define.
    " Freight analysis: MigoDtlSet = the extra MIGO header data of a material document (MIGO_BADI_EXAMP2 + append ZAMIGO_BADI_EXAMP2), key Mblnr + Mjahr. Read only.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'MigoDtl' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Mblnr' iv_abap_fieldname = 'MBLNR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Mjahr' iv_abap_fieldname = 'MJAHR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Gtno' iv_abap_fieldname = 'GTNO' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Gtdt' iv_abap_fieldname = 'GTDT' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Permit' iv_abap_fieldname = 'PERMIT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Trno' iv_abap_fieldname = 'TRNO' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Grwt' iv_abap_fieldname = 'GRWT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 13 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Trwt' iv_abap_fieldname = 'TRWT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 13 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Ntwt' iv_abap_fieldname = 'NTWT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 13 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Wtunit' iv_abap_fieldname = 'WTUNIT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Rem' iv_abap_fieldname = 'REM' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 100 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Lrno' iv_abap_fieldname = 'LRNO' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Lrdt' iv_abap_fieldname = 'LRDT' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Llief' iv_abap_fieldname = 'LLIEF' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Trname' iv_abap_fieldname = 'TRNAME' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Are3Prefix' iv_abap_fieldname = 'ARE3_PREFIX' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Are3No' iv_abap_fieldname = 'ARE3_NO' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Are3Year' iv_abap_fieldname = 'ARE3_YEAR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 7 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Vbeln' iv_abap_fieldname = 'VBELN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Country' iv_abap_fieldname = 'COUNTRY' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CountryName' iv_abap_fieldname = 'COUNTRY_NAME' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 15 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CommInvoice' iv_abap_fieldname = 'COMM_INVOICE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 15 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Segment' iv_abap_fieldname = 'SEGMENT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Zpermit' iv_abap_fieldname = 'ZPERMIT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 20 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Kunnr' iv_abap_fieldname = 'KUNNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'DestiFrom' iv_abap_fieldname = 'ZZDESTI_FROM' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 25 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'DestiTo' iv_abap_fieldname = 'ZZDESTI_TO' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 25 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ModeOfTrans' iv_abap_fieldname = 'ZZMODE_OF_TRANS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 25 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'NoOfDays' iv_abap_fieldname = 'ZZNO_OF_DAYS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'SfCompliance' iv_abap_fieldname = 'ZSF_COMPLIANCE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 5 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'MIGO_BADI_EXAMP2' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'MigoDtlSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.

" ZCL_ZMM_BOM_COST_DPC_EXT->/iwbep/if_mgw_appl_srv_runtime~get_entityset: MigoDtlSet added to the "own sets" list and this branch before DashThreshSet.
    " ---- Freight analysis: MigoDtlSet, MIGO header extras (gate entry, truck, LR, transporter, weights...) of material documents. Read only.
    IF iv_entity_set_name = 'MigoDtlSet'.
      DATA: lr_mgb TYPE RANGE OF mblnr,
            lr_mgj TYPE RANGE OF mjahr,
            lt_mgo TYPE STANDARD TABLE OF migo_badi_examp2.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_mgf).
        CHECK lines( ls_mgf-select_options ) > 0.
        CASE to_upper( CONV string( ls_mgf-property ) ).
          WHEN 'MBLNR'. lr_mgb = CORRESPONDING #( ls_mgf-select_options ).
          WHEN 'MJAHR'. lr_mgj = CORRESPONDING #( ls_mgf-select_options ).
        ENDCASE.
      ENDLOOP.
      IF lr_mgb IS INITIAL.
        raise_busi( 'Give the material document (Mblnr)' ).
      ENDIF.
      IF lines( lr_mgb ) > 500.
        raise_busi( 'At most 500 material documents per call' ).
      ENDIF.
      LOOP AT lr_mgb ASSIGNING FIELD-SYMBOL(<mgb>).
        <mgb>-low = |{ <mgb>-low ALPHA = IN }|.
        IF <mgb>-high IS NOT INITIAL. <mgb>-high = |{ <mgb>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      SELECT * FROM migo_badi_examp2 INTO TABLE @lt_mgo WHERE mblnr IN @lr_mgb AND mjahr IN @lr_mgj ORDER BY mjahr, mblnr.
      copy_data_to_ref( EXPORTING is_data = lt_mgo CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
