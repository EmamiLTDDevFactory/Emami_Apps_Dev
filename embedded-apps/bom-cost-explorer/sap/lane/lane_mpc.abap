  METHOD lane_define.
    " Budget > Lane wise shipments: LaneSet = per lane (shipment route) and shipment date, the shipments, deliveries, cartons and freight value
    " (CDS ZC_SHP_LANE: shipment details of ZMM_SHIPMENT_DTL_TRUCK_DTL + freight cost of ZVTTKJOIN counted once). Structure ZSHP_LANE_S_ROW.
    " Key Route + ShipDate; filters Route and ShipDate (ge / le). Read only. EDSK9B0EUY.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'Lane' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Route' iv_abap_fieldname = 'ROUTE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'ShipDate' iv_abap_fieldname = 'SHIP_DATE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'RouteText' iv_abap_fieldname = 'ROUTE_TEXT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Waers' iv_abap_fieldname = 'WAERS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 5 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Shipments' iv_abap_fieldname = 'SHIPMENTS' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 0 ).
    lo_p->set_maxlength( iv_max_length = 11 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Deliveries' iv_abap_fieldname = 'DELIVERIES' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 0 ).
    lo_p->set_maxlength( iv_max_length = 11 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Cartons' iv_abap_fieldname = 'CARTONS' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 0 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Freight' iv_abap_fieldname = 'FREIGHT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZSHP_LANE_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'LaneSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.
