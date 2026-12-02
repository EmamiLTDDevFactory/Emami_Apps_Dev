" ZCL_ZMM_BOM_COST_MPC_EXT->matgrp_define (protected, called at the end of define after poconf_define); model stamp 20261130200000. EDSK9B0ESV.
  METHOD matgrp_define.
    " Freight MIS: MatGrpSet = material group of a material (MARA-MATKL + T023T-WGBEZ) and its type, key Matnr. Read only.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'MatGrp' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Mtart' iv_abap_fieldname = 'MTART' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Matkl' iv_abap_fieldname = 'MATKL' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 9 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Wgbez' iv_abap_fieldname = 'WGBEZ' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 20 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZMATGRP_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'MatGrpSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.

" ZCL_ZMM_BOM_COST_DPC_EXT->/iwbep/if_mgw_appl_srv_runtime~get_entityset: MatGrpSet added to the "own sets" list and this branch next to PoConfSet.
    " ---- Freight MIS: MatGrpSet, material group of materials (MARA-MATKL + T023T text). Read only.
    IF iv_entity_set_name = 'MatGrpSet'.
      DATA: lr_mgm TYPE RANGE OF matnr,
            lt_mgr TYPE STANDARD TABLE OF zmatgrp_s_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_mgr).
        CHECK lines( ls_mgr-select_options ) > 0.
        IF to_upper( CONV string( ls_mgr-property ) ) = 'MATNR'.
          lr_mgm = CORRESPONDING #( ls_mgr-select_options ).
        ENDIF.
      ENDLOOP.
      IF lr_mgm IS INITIAL.
        raise_busi( 'Give the material (Matnr)' ).
      ENDIF.
      IF lines( lr_mgm ) > 500.
        raise_busi( 'At most 500 materials per call' ).
      ENDIF.
      LOOP AT lr_mgm ASSIGNING FIELD-SYMBOL(<mgm>).
        <mgm>-low = |{ <mgm>-low ALPHA = IN }|.
        IF <mgm>-high IS NOT INITIAL. <mgm>-high = |{ <mgm>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      SELECT m~matnr, m~mtart, m~matkl, t~wgbez
        FROM mara AS m
        LEFT OUTER JOIN t023t AS t ON t~matkl = m~matkl AND t~spras = @sy-langu
        WHERE m~matnr IN @lr_mgm
        ORDER BY m~matnr
        INTO CORRESPONDING FIELDS OF TABLE @lt_mgr.
      copy_data_to_ref( EXPORTING is_data = lt_mgr CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
