"! Model provider extension. The SEGW model is untouched; the log of POs created through the Service PO upload
"! (table ZSRVPO_LOG) is added here as entity set ZSrvPOLogSet, so regenerating the service never removes it.
CLASS zcl_zmm_po_followup_mpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zmm_po_followup_mpc
  CREATE PUBLIC .

  PUBLIC SECTION.
    TYPES:
      BEGIN OF ts_srvpolog,
        ebeln    TYPE c LENGTH 10,
        guid     TYPE c LENGTH 32,
        email    TYPE c LENGTH 241,
        ernam    TYPE c LENGTH 12,
        erdat    TYPE c LENGTH 8,
        erzet    TYPE c LENGTH 6,
        filename TYPE c LENGTH 128,
        bukrs    TYPE c LENGTH 4,
        lifnr    TYPE c LENGTH 10,
        name1    TYPE c LENGTH 35,
        waers    TYPE c LENGTH 5,
        netwr    TYPE c LENGTH 20,
        itemcnt  TYPE c LENGTH 5,
        relstate TYPE c LENGTH 1,
        reltxt   TYPE c LENGTH 20,
      END OF ts_srvpolog,
      tt_srvpolog TYPE STANDARD TABLE OF ts_srvpolog WITH EMPTY KEY.

    TYPES:
      BEGIN OF ts_pocopy,
        ebeln    TYPE c LENGTH 10,
        mimetype TYPE c LENGTH 30,
        value    TYPE xstring,
      END OF ts_pocopy,
      tt_pocopy TYPE STANDARD TABLE OF ts_pocopy WITH EMPTY KEY.

    METHODS define REDEFINITION.

  PROTECTED SECTION.
  PRIVATE SECTION.
    METHODS prop
      IMPORTING io_type TYPE REF TO /iwbep/if_mgw_odata_entity_typ
                iv_name TYPE string
                iv_len  TYPE i
                iv_key  TYPE abap_bool DEFAULT abap_false.
ENDCLASS.



CLASS ZCL_ZMM_PO_FOLLOWUP_MPC_EXT IMPLEMENTATION.


  METHOD define.
    super->define( ).

    "Posting date is blank until a GR / service entry exists, so it must be nullable (an initial date cannot be sent otherwise)
    TRY.
        model->get_entity_type( 'ZProvisionTrack' )->get_property( 'Budat' )->set_nullable( abap_true ).
      CATCH cx_root ##NO_HANDLER.
    ENDTRY.

    DATA(lo_t) = model->create_entity_type( iv_entity_type_name = 'ZSrvPOLog' iv_def_entity_set = abap_false ).
    lo_t->bind_structure( iv_structure_name = 'ZCL_ZMM_PO_FOLLOWUP_MPC_EXT=>TS_SRVPOLOG' ).
    DATA(lo_s) = lo_t->create_entity_set( 'ZSrvPOLogSet' ).
    lo_s->set_creatable( abap_false ).  lo_s->set_updatable( abap_false ).  lo_s->set_deletable( abap_false ).
    lo_s->set_pageable( abap_false ).  lo_s->set_addressable( abap_true ).  lo_s->set_has_ftxt_search( abap_false ).
    lo_s->set_subscribable( abap_false ).  lo_s->set_filter_required( abap_false ).
    prop( io_type = lo_t iv_name = 'Ebeln' iv_len = 10 iv_key = abap_true ).
    prop( io_type = lo_t iv_name = 'Guid' iv_len = 32 ).
    prop( io_type = lo_t iv_name = 'Email' iv_len = 241 ).
    prop( io_type = lo_t iv_name = 'Ernam' iv_len = 12 ).
    prop( io_type = lo_t iv_name = 'Erdat' iv_len = 8 ).
    prop( io_type = lo_t iv_name = 'Erzet' iv_len = 6 ).
    prop( io_type = lo_t iv_name = 'Filename' iv_len = 128 ).
    prop( io_type = lo_t iv_name = 'Bukrs' iv_len = 4 ).
    prop( io_type = lo_t iv_name = 'Lifnr' iv_len = 10 ).
    prop( io_type = lo_t iv_name = 'Name1' iv_len = 35 ).
    prop( io_type = lo_t iv_name = 'Waers' iv_len = 5 ).
    prop( io_type = lo_t iv_name = 'Netwr' iv_len = 20 ).
    prop( io_type = lo_t iv_name = 'ItemCnt' iv_len = 5 ).
    prop( io_type = lo_t iv_name = 'RelState' iv_len = 1 ).
    prop( io_type = lo_t iv_name = 'RelTxt' iv_len = 20 ).

    "PO copy (the PO Approval printform, draft or final as SAP prints it): read with Ebeln eq '...', Value = PDF
    lo_t = model->create_entity_type( iv_entity_type_name = 'ZPoCopy' iv_def_entity_set = abap_false ).
    lo_t->bind_structure( iv_structure_name = 'ZCL_ZMM_PO_FOLLOWUP_MPC_EXT=>TS_POCOPY' ).
    lo_s = lo_t->create_entity_set( 'ZPoCopySet' ).
    lo_s->set_creatable( abap_false ).  lo_s->set_updatable( abap_false ).  lo_s->set_deletable( abap_false ).
    lo_s->set_pageable( abap_false ).  lo_s->set_addressable( abap_true ).  lo_s->set_has_ftxt_search( abap_false ).
    lo_s->set_subscribable( abap_false ).  lo_s->set_filter_required( abap_false ).
    prop( io_type = lo_t iv_name = 'Ebeln' iv_len = 10 iv_key = abap_true ).
    prop( io_type = lo_t iv_name = 'Mimetype' iv_len = 30 ).
    DATA(lo_v) = lo_t->create_property( iv_property_name = 'Value' iv_abap_fieldname = 'VALUE' ).
    lo_v->set_type_edm_binary( ).
    lo_v->set_creatable( abap_false ).
    lo_v->set_updatable( abap_false ).
    lo_v->set_sortable( abap_false ).
    lo_v->set_nullable( abap_true ).
    lo_v->set_filterable( abap_false ).
  ENDMETHOD.


  METHOD prop.
    DATA(lo_p) = io_type->create_property( iv_property_name = CONV #( iv_name ) iv_abap_fieldname = CONV #( to_upper( iv_name ) ) ).
    IF iv_key = abap_true.
      lo_p->set_is_key( ).
    ENDIF.
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = iv_len ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_true ).
    lo_p->set_nullable( COND #( WHEN iv_key = abap_true THEN abap_false ELSE abap_true ) ).
    lo_p->set_filterable( abap_true ).
  ENDMETHOD.
ENDCLASS.
