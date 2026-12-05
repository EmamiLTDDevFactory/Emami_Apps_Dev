" ZCL_ZMM_BOM_COST_MPC_EXT->poconf_define (protected, called at the end of define after migo_define); model stamp 20261130180000 (20261130200000 with MatGrpSet). EDSK9B0ESV.
  METHOD poconf_define.
    " Freight analysis: PoConfSet = the confirmations of a PO line (EKES, ME23N > Confirmations): inbound delivery (VBELN / VBELP),
    " created on (ERDAT), delivery date (EINDT), confirmation category (EBTYP), quantity, reference, and the goods supplier of the PO
    " (EKKO-LIFNR + LFA1-NAME1). Structure ZPOCONF_S_ROW. Key Ebeln + Ebelp + Etens; one header row per PO (Ebelp 00000, Etens 0000) carries
    " the supplier even when the PO has no confirmation. EDSK9B0ESV. Read only.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'PoConf' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Ebeln' iv_abap_fieldname = 'EBELN' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Ebelp' iv_abap_fieldname = 'EBELP' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 5 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Etens' iv_abap_fieldname = 'ETENS' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Ebtyp' iv_abap_fieldname = 'EBTYP' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Eindt' iv_abap_fieldname = 'EINDT' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Menge' iv_abap_fieldname = 'MENGE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 13 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Xblnr' iv_abap_fieldname = 'XBLNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Erdat' iv_abap_fieldname = 'ERDAT' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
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
    lo_p = lo_et->create_property( iv_property_name = 'Vbelp' iv_abap_fieldname = 'VBELP' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Lifnr' iv_abap_fieldname = 'LIFNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Name1' iv_abap_fieldname = 'NAME1' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZPOCONF_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'PoConfSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.

" ZCL_ZMM_BOM_COST_DPC_EXT->/iwbep/if_mgw_appl_srv_runtime~get_entityset: PoConfSet added to the "own sets" list and this branch next to MigoDtlSet.
    " ---- Freight analysis: PoConfSet, PO line confirmations (EKES): inbound delivery, created on, delivery date. Read only.
    IF iv_entity_set_name = 'PoConfSet'.
      DATA: lr_pcb TYPE RANGE OF ebeln,
            lr_pcp TYPE RANGE OF ebelp,
            lt_pcf TYPE STANDARD TABLE OF zpoconf_s_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_pcf).
        CHECK lines( ls_pcf-select_options ) > 0.
        CASE to_upper( CONV string( ls_pcf-property ) ).
          WHEN 'EBELN'. lr_pcb = CORRESPONDING #( ls_pcf-select_options ).
          WHEN 'EBELP'. lr_pcp = CORRESPONDING #( ls_pcf-select_options ).
        ENDCASE.
      ENDLOOP.
      IF lr_pcb IS INITIAL.
        raise_busi( 'Give the purchase order (Ebeln)' ).
      ENDIF.
      IF lines( lr_pcb ) > 500.
        raise_busi( 'At most 500 purchase orders per call' ).
      ENDIF.
      LOOP AT lr_pcb ASSIGNING FIELD-SYMBOL(<pcb>).
        <pcb>-low = |{ <pcb>-low ALPHA = IN }|.
        IF <pcb>-high IS NOT INITIAL. <pcb>-high = |{ <pcb>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      LOOP AT lr_pcp ASSIGNING FIELD-SYMBOL(<pcp>).
        <pcp>-low = |{ <pcp>-low ALPHA = IN }|.
        IF <pcp>-high IS NOT INITIAL. <pcp>-high = |{ <pcp>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      SELECT e~ebeln, e~ebelp, e~etens, e~ebtyp, e~eindt, e~menge, e~xblnr, e~erdat, e~vbeln, e~vbelp, k~lifnr, l~name1
        FROM ekes AS e
        INNER JOIN ekko AS k ON k~ebeln = e~ebeln
        LEFT OUTER JOIN lfa1 AS l ON l~lifnr = k~lifnr
        WHERE e~ebeln IN @lr_pcb AND e~ebelp IN @lr_pcp
        INTO CORRESPONDING FIELDS OF TABLE @lt_pcf.
      " one header row per PO: the goods supplier, also for a PO without any confirmation
      SELECT k~ebeln, k~lifnr, l~name1
        FROM ekko AS k
        LEFT OUTER JOIN lfa1 AS l ON l~lifnr = k~lifnr
        WHERE k~ebeln IN @lr_pcb
        APPENDING CORRESPONDING FIELDS OF TABLE @lt_pcf.
      LOOP AT lt_pcf ASSIGNING FIELD-SYMBOL(<pch>) WHERE ebelp IS INITIAL.
        <pch>-ebelp = '00000'.
        <pch>-etens = '0000'.
      ENDLOOP.
      SORT lt_pcf BY ebeln ebelp etens.
      copy_data_to_ref( EXPORTING is_data = lt_pcf CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
