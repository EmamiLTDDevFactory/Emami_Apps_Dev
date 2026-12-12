CLASS zcl_zmm_bom_cost_mpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zmm_bom_cost_mpc
  CREATE PUBLIC .

  PUBLIC SECTION.
    METHODS define REDEFINITION.
    METHODS get_last_modified REDEFINITION.
  PROTECTED SECTION.
  PRIVATE SECTION.
    "Costing dashboard: DashMis entity type / DashMisSet (MIS brand rows, budget vs actual COGM)
    METHODS dash_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_sales_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_pvm_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS matdoc_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS rigid_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS bomplant_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_bridge_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_margin_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_cdrill_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_thresh_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Variance check: PoVarSet (ZMM_PCOST order summary / ZMM_COST component breakup)
    METHODS povar_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Freight analysis: MigoDtlSet (MIGO_BADI_EXAMP2 by material document + year)
    METHODS migo_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Freight analysis: PoConfSet (EKES confirmations + EKKO goods supplier by PO)
    METHODS poconf_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Freight MIS: MatGrpSet (material group by material)
    METHODS matgrp_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Budget > Lane wise shipments: LaneSet (CDS ZC_SHP_LANE)
    METHODS lane_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Budget > Lane wise shipments: LaneCrsSet, LaneShpSet
    METHODS lcrs_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS trk_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS vnd_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS shpbrk_define
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_str
      IMPORTING
        !io_et    TYPE REF TO /iwbep/if_mgw_odata_entity_typ
        !iv_name  TYPE /iwbep/if_mgw_med_odata_types=>ty_e_med_entity_name
        !iv_field TYPE fieldname
        !iv_len   TYPE i
        !iv_key   TYPE abap_bool OPTIONAL
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS dash_dec
      IMPORTING
        !io_et    TYPE REF TO /iwbep/if_mgw_odata_entity_typ
        !iv_name  TYPE /iwbep/if_mgw_med_odata_types=>ty_e_med_entity_name
        !iv_field TYPE fieldname
        !iv_len   TYPE i
        !iv_scale TYPE i
      RAISING
        /iwbep/cx_mgw_med_exception .
    "Packing budget rate: freight / landed / group value fields added on top of the generated PkgItem
    METHODS pkg_add_str
      IMPORTING
        !io_et    TYPE REF TO /iwbep/if_mgw_odata_entity_typ
        !iv_name  TYPE /iwbep/if_mgw_med_odata_types=>ty_e_med_entity_name
        !iv_field TYPE fieldname
        !iv_len   TYPE i
        !iv_mat   TYPE abap_bool OPTIONAL
      RAISING
        /iwbep/cx_mgw_med_exception .
    METHODS pkg_add_dec
      IMPORTING
        !io_et    TYPE REF TO /iwbep/if_mgw_odata_entity_typ
        !iv_name  TYPE /iwbep/if_mgw_med_odata_types=>ty_e_med_entity_name
        !iv_field TYPE fieldname
      RAISING
        /iwbep/cx_mgw_med_exception .
ENDCLASS.



CLASS ZCL_ZMM_BOM_COST_MPC_EXT IMPLEMENTATION.


  METHOD bomplant_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'BomPlant' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Stlal' iv_abap_fieldname = 'STLAL' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Name1' iv_abap_fieldname = 'NAME1' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 30 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Stlan' iv_abap_fieldname = 'STLAN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Stlnr' iv_abap_fieldname = 'STLNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 8 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Stlst' iv_abap_fieldname = 'STLST' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZMM_S_BOMPLANT' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'BomPlantSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
    lo_es->set_subscribable( abap_false ).
    lo_es->set_filter_required( abap_false ).
  ENDMETHOD.


  METHOD dash_bridge_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashBridge' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Zbrand' iv_field = 'ZBRAND' iv_len = 10 iv_key = abap_true ).
    dash_str( io_et = lo_et iv_name = 'Effect' iv_field = 'EFFECT' iv_len = 12 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'SortNo' iv_abap_fieldname = 'SORT_NO' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_dec( io_et = lo_et iv_name = 'Value' iv_field = 'VALUE' iv_len = 23 iv_scale = 6 ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 200 ).
    lo_et->bind_structure( iv_structure_name = 'ZDASH_S_BRIDGE' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashBridgeSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
    lo_es->set_subscribable( abap_false ).
    lo_es->set_filter_required( abap_false ).
  ENDMETHOD.


  METHOD dash_cdrill_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashCdrill' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Grain' iv_field = 'GRAIN' iv_len = 1 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_conversion_exit( 'MATN1' ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Charg' iv_field = 'CHARG' iv_len = 10 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Idnrk' iv_abap_fieldname = 'IDNRK' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_conversion_exit( 'MATN1' ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    dash_str( io_et = lo_et iv_name = 'Maktx' iv_field = 'MAKTX' iv_len = 40 ).
    dash_str( io_et = lo_et iv_name = 'Mtart' iv_field = 'MTART' iv_len = 4 ).
    dash_str( io_et = lo_et iv_name = 'Matkl' iv_field = 'MATKL' iv_len = 9 ).
    dash_str( io_et = lo_et iv_name = 'Cat' iv_field = 'CAT' iv_len = 1 ).
    dash_str( io_et = lo_et iv_name = 'Meins' iv_field = 'MEINS' iv_len = 3 ).
    dash_str( io_et = lo_et iv_name = 'Flag' iv_field = 'FLAG' iv_len = 10 ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 120 ).
    lo_p = lo_et->create_property( iv_property_name = 'Orders' iv_abap_fieldname = 'ORDERS' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vkorg' iv_abap_fieldname = 'VKORG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vtweg' iv_abap_fieldname = 'VTWEG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vbeln' iv_abap_fieldname = 'VBELN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateFrom' iv_abap_fieldname = 'DATE_FROM' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_dec( io_et = lo_et iv_name = 'SoldQty' iv_field = 'SOLD_QTY' iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'ProdQty' iv_field = 'PROD_QTY' iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'Qty' iv_field = 'QTY' iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'Val' iv_field = 'VAL' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'AvgQtyPc' iv_field = 'AVG_QTY_PC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'AvgCostPc' iv_field = 'AVG_COST_PC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'RmPc' iv_field = 'RM_PC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'PmPc' iv_field = 'PM_PC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'PfPc' iv_field = 'PF_PC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'OthPc' iv_field = 'OTH_PC' iv_len = 23 iv_scale = 6 ).
    lo_et->bind_structure( iv_structure_name = 'ZDASH_S_CDRILL' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashCdrillSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD dash_dec.
    DATA lo_p TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_p = io_et->create_property( iv_property_name = iv_name iv_abap_fieldname = iv_field ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = iv_scale ).
    lo_p->set_maxlength( iv_max_length = iv_len ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
  ENDMETHOD.


  METHOD dash_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashMis' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Zbrand'    iv_field = 'ZBRAND'    iv_len = 10 iv_key = abap_true ).
    " filter-only properties (the page sends them in $filter)
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Gjahr'   iv_field = 'GJAHR'   iv_len = 4 ).
    dash_str( io_et = lo_et iv_name = 'Version' iv_field = 'VERSION' iv_len = 2 ).
    lo_p = lo_et->create_property( iv_property_name = 'FgCnt' iv_abap_fieldname = 'FG_CNT' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'FgNobud' iv_abap_fieldname = 'FG_NOBUD' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    dash_dec( io_et = lo_et iv_name = 'FtmQty'       iv_field = 'FTM_QTY'        iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'FtmBudget'    iv_field = 'FTM_BUDGET'     iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'FtmActual'    iv_field = 'FTM_ACTUAL'     iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'FtmActualCmp' iv_field = 'FTM_ACTUAL_CMP' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'YtmQty'       iv_field = 'YTM_QTY'        iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'YtmBudget'    iv_field = 'YTM_BUDGET'     iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'YtmActual'    iv_field = 'YTM_ACTUAL'     iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'YtmActualCmp' iv_field = 'YTM_ACTUAL_CMP' iv_len = 23 iv_scale = 6 ).
    dash_str( io_et = lo_et iv_name = 'Msg'      iv_field = 'MSG'      iv_len = 120 ).
    lo_p = lo_et->create_property( iv_property_name = 'Grain' iv_abap_fieldname = 'GRAIN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Matnr'   iv_field = 'MATNR'   iv_len = 18 ).
    dash_str( io_et = lo_et iv_name = 'Maktx'   iv_field = 'MAKTX'   iv_len = 40 ).
    dash_dec( io_et = lo_et iv_name = 'BudPc'   iv_field = 'BUD_PC'  iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ActPc'   iv_field = 'ACT_PC'  iv_len = 23 iv_scale = 6 ).
    dash_str( io_et = lo_et iv_name = 'BudSrc'  iv_field = 'BUD_SRC' iv_len = 160 ).
    dash_str( io_et = lo_et iv_name = 'Prodha' iv_field = 'PRODHA' iv_len = 10 ).
    dash_str( io_et = lo_et iv_name = 'Zscheme' iv_field = 'ZSCHEME' iv_len = 4 ).
    dash_dec( io_et = lo_et iv_name = 'BudRm' iv_field = 'BUD_RM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudPm' iv_field = 'BUD_PM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudPf' iv_field = 'BUD_PF' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudOh' iv_field = 'BUD_OH' iv_len = 23 iv_scale = 6 ).
    lo_et->bind_structure( iv_structure_name = 'ZDASH_S_MIS' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashMisSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
    lo_es->set_subscribable( abap_false ).
    lo_es->set_filter_required( abap_false ).
  ENDMETHOD.


  METHOD dash_margin_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashMargin' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Grain' iv_field = 'GRAIN' iv_len = 1 iv_key = abap_true ).
    dash_str( io_et = lo_et iv_name = 'Zbrand' iv_field = 'ZBRAND' iv_len = 10 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_conversion_exit( 'MATN1' ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Bwtar' iv_field = 'BWTAR' iv_len = 10 iv_key = abap_true ).
    dash_str( io_et = lo_et iv_name = 'Kunag' iv_field = 'KUNAG' iv_len = 10 iv_key = abap_true ).
    dash_str( io_et = lo_et iv_name = 'Maktx' iv_field = 'MAKTX' iv_len = 40 ).
    dash_str( io_et = lo_et iv_name = 'Matkl' iv_field = 'MATKL' iv_len = 9 ).
    dash_str( io_et = lo_et iv_name = 'KunagTxt' iv_field = 'KUNAG_TXT' iv_len = 35 ).
    dash_str( io_et = lo_et iv_name = 'Zscheme' iv_field = 'ZSCHEME' iv_len = 1 ).
    dash_str( io_et = lo_et iv_name = 'Mtart' iv_field = 'MTART' iv_len = 4 ).
    dash_str( io_et = lo_et iv_name = 'Crssku' iv_field = 'CRSSKU' iv_len = 30 ).
    lo_p = lo_et->get_property( 'Crssku' ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Zbusiness' iv_field = 'ZBUSINESS' iv_len = 6 ).
    dash_str( io_et = lo_et iv_name = 'BudVer' iv_field = 'BUD_VER' iv_len = 2 ).
    dash_str( io_et = lo_et iv_name = 'BudFlag' iv_field = 'BUD_FLAG' iv_len = 10 ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 120 ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vkorg' iv_abap_fieldname = 'VKORG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vbeln' iv_abap_fieldname = 'VBELN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vtweg' iv_abap_fieldname = 'VTWEG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateFrom' iv_abap_fieldname = 'DATE_FROM' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_dec( io_et = lo_et iv_name = 'Qty' iv_field = 'QTY' iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'Mrp' iv_field = 'MRP' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Sp' iv_field = 'SP' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ChRet' iv_field = 'CH_RET' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ChDis' iv_field = 'CH_DIS' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ChSs' iv_field = 'CH_SS' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Gst' iv_field = 'GST' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Rm' iv_field = 'RM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Pm' iv_field = 'PM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Pf' iv_field = 'PF' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Oh' iv_field = 'OH' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CRm' iv_field = 'C_RM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CPm' iv_field = 'C_PM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CPf' iv_field = 'C_PF' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'COh' iv_field = 'C_OH' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TRm' iv_field = 'T_RM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TPm' iv_field = 'T_PM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TPf' iv_field = 'T_PF' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TOh' iv_field = 'T_OH' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudRm' iv_field = 'BUD_RM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudPm' iv_field = 'BUD_PM' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudPf' iv_field = 'BUD_PF' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BudOh' iv_field = 'BUD_OH' iv_len = 23 iv_scale = 6 ).
    dash_str( io_et = lo_et iv_name = 'Prodha' iv_field = 'PRODHA' iv_len = 10 ).
    lo_et->bind_structure( iv_structure_name = 'ZDASH_S_MARGIN' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashMarginSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD dash_pvm_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashPvm' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Effect' iv_field = 'EFFECT' iv_len = 24 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'SortNo' iv_abap_fieldname = 'SORT_NO' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateFrom' iv_abap_fieldname = 'DATE_FROM' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_dec( io_et = lo_et iv_name = 'Value' iv_field = 'VALUE' iv_len = 23 iv_scale = 6 ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 120 ).
    lo_et->bind_structure( iv_structure_name = 'ZDASH_S_PVM' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashPvmSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
    lo_es->set_subscribable( abap_false ).
    lo_es->set_filter_required( abap_false ).
  ENDMETHOD.


  METHOD dash_sales_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashSales' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Grain'  iv_field = 'GRAIN'  iv_len = 1 iv_key = abap_true ).
    dash_str( io_et = lo_et iv_name = 'Zbrand' iv_field = 'ZBRAND' iv_len = 10 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_conversion_exit( 'MATN1' ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Maktx'     iv_field = 'MAKTX'     iv_len = 40 ).
    dash_str( io_et = lo_et iv_name = 'Matkl'     iv_field = 'MATKL'     iv_len = 9 ).
    lo_p = lo_et->create_property( iv_property_name = 'Vtweg' iv_abap_fieldname = 'VTWEG' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'VtwegTxt'  iv_field = 'VTWEG_TXT' iv_len = 20 ).
    lo_p = lo_et->create_property( iv_property_name = 'Vkorg' iv_abap_fieldname = 'VKORG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateFrom' iv_abap_fieldname = 'DATE_FROM' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    dash_dec( io_et = lo_et iv_name = 'SoldQty'    iv_field = 'SOLD_QTY'   iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'Gsv'        iv_field = 'GSV'        iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Deductions' iv_field = 'DEDUCTIONS' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Nsv'        iv_field = 'NSV'        iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CogmQty'    iv_field = 'COGM_QTY'   iv_len = 23 iv_scale = 3 ).
    dash_dec( io_et = lo_et iv_name = 'NsvCmp'     iv_field = 'NSV_CMP'    iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Cogm'       iv_field = 'COGM'       iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CogmPc'     iv_field = 'COGM_PC'    iv_len = 23 iv_scale = 6 ).
    lo_p = lo_et->create_property( iv_property_name = 'SkuCnt' iv_abap_fieldname = 'SKU_CNT' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'SkuNocogm' iv_abap_fieldname = 'SKU_NOCOGM' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 120 ).
    lo_p = lo_et->get_property( 'Grain' ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Prodha' iv_field = 'PRODHA' iv_len = 10 ).
    lo_p = lo_et->create_property( iv_property_name = 'Vbeln' iv_abap_fieldname = 'VBELN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Fkdat' iv_abap_fieldname = 'FKDAT' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZDASH_S_SALES' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashSalesSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
    lo_es->set_subscribable( abap_false ).
    lo_es->set_filter_required( abap_false ).
  ENDMETHOD.


  METHOD dash_str.
    DATA lo_p TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_p = io_et->create_property( iv_property_name = iv_name iv_abap_fieldname = iv_field ).
    IF iv_key = abap_true. lo_p->set_is_key( ). ENDIF.
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = iv_len ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
  ENDMETHOD.


  METHOD dash_thresh_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set.
    lo_et = model->create_entity_type( iv_entity_type_name = 'DashThresh' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Metric'   iv_field = 'METRIC'   iv_len = 6 iv_key = abap_true ).
    dash_str( io_et = lo_et iv_name = 'Category' iv_field = 'CATEGORY' iv_len = 9 iv_key = abap_true ).
    dash_dec( io_et = lo_et iv_name = 'RedPct'   iv_field = 'RED_PCT'   iv_len = 7 iv_scale = 2 ).
    dash_dec( io_et = lo_et iv_name = 'AmberPct' iv_field = 'AMBER_PCT' iv_len = 7 iv_scale = 2 ).
    dash_str( io_et = lo_et iv_name = 'HighBad'  iv_field = 'HIGH_BAD'  iv_len = 1 ).
    lo_et->bind_structure( iv_structure_name = 'ZMIS_ALERT_THR' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'DashThreshSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
    lo_es->set_subscribable( abap_false ).
    lo_es->set_filter_required( abap_false ).
  ENDMETHOD.


  METHOD define.
    DATA lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ.
    super->define( ).
    " Average base price breakup: vendor name next to the vendor code (LFA1-NAME1), 27.11.2026
    " Budget rate: what an approval saves to ZCOMPONENT / ZCOMPONENT_N, per material and plant, read only (11.12.2026)
    DATA: lo_cpe TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_cps TYPE REF TO /iwbep/if_mgw_odata_entity_set.
    lo_cpe = model->create_entity_type( iv_entity_type_name = 'BudCompPrev' iv_def_entity_set = abap_false ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Matnr'      iv_field = 'MATNR'       iv_len = 18 iv_mat = abap_true ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Maktx'      iv_field = 'MAKTX'       iv_len = 40 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Land1'      iv_field = 'LAND1'       iv_len = 3 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Tabname'    iv_field = 'TABNAME'     iv_len = 12 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Werks'      iv_field = 'WERKS'       iv_len = 4 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Gjahr'      iv_field = 'GJAHR'       iv_len = 4 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'ValidFrom'  iv_field = 'VALID_FROM'  iv_len = 8 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'ValidTo'    iv_field = 'VALID_TO'    iv_len = 8 ).
    pkg_add_dec( io_et = lo_cpe iv_name = 'Basic'      iv_field = 'BASIC' ).
    pkg_add_dec( io_et = lo_cpe iv_name = 'Freight'    iv_field = 'FREIGHT' ).
    pkg_add_dec( io_et = lo_cpe iv_name = 'Landed'     iv_field = 'LANDED' ).
    pkg_add_dec( io_et = lo_cpe iv_name = 'Epein'      iv_field = 'EPEIN' ).
    pkg_add_str( io_et = lo_cpe iv_name = 'TgtYear'    iv_field = 'TGT_YEAR'    iv_len = 4 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Waers'      iv_field = 'WAERS'       iv_len = 5 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'Meins'      iv_field = 'MEINS'       iv_len = 3 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'FrtSrc'     iv_field = 'FRT_SRC'     iv_len = 4 ).
    pkg_add_str( io_et = lo_cpe iv_name = 'ApprStatus' iv_field = 'APPR_STATUS' iv_len = 1 ).
    lo_cpe->get_property( iv_property_name = 'Matnr' )->set_is_key( ).
    lo_cpe->get_property( iv_property_name = 'Land1' )->set_is_key( ).
    lo_cpe->get_property( iv_property_name = 'Tabname' )->set_is_key( ).
    lo_cpe->get_property( iv_property_name = 'Werks' )->set_is_key( ).
    LOOP AT VALUE string_table( ( `Matnr` ) ( `Land1` ) ( `Gjahr` ) ( `ValidFrom` ) ( `ValidTo` ) ( `TgtYear` ) ( `ApprStatus` ) ( `Werks` ) ) INTO DATA(lv_cpn).
      lo_cpe->get_property( iv_property_name = CONV #( lv_cpn ) )->set_filterable( abap_true ).
    ENDLOOP.
    lo_cpe->bind_structure( iv_structure_name = 'ZBOM_S_COMP_PREV' iv_bind_conversions = 'X' ).
    lo_cps = lo_cpe->create_entity_set( 'BudCompPrevSet' ).
    lo_cps->set_creatable( abap_false ).
    lo_cps->set_updatable( abap_false ).
    lo_cps->set_deletable( abap_false ).
    lo_cps->set_pageable( abap_false ).
    lo_cps->set_addressable( abap_true ).
    lo_cps->set_has_ftxt_search( abap_false ).
    lo_cps->set_subscribable( abap_false ).
    lo_cps->set_filter_required( abap_false ).
    " Budget rate: delivery charges of a material by plant, read only (11.12.2026)
    DATA: lo_fpe TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_fps TYPE REF TO /iwbep/if_mgw_odata_entity_set.
    lo_fpe = model->create_entity_type( iv_entity_type_name = 'BudFrtPlnt' iv_def_entity_set = abap_false ).
    pkg_add_str( io_et = lo_fpe iv_name = 'Matnr'    iv_field = 'MATNR'     iv_len = 18 iv_mat = abap_true ).
    pkg_add_str( io_et = lo_fpe iv_name = 'Land1'    iv_field = 'LAND1'     iv_len = 3 ).
    pkg_add_str( io_et = lo_fpe iv_name = 'Werks'    iv_field = 'WERKS'     iv_len = 4 ).
    pkg_add_dec( io_et = lo_fpe iv_name = 'Total'    iv_field = 'TOTAL' ).
    pkg_add_str( io_et = lo_fpe iv_name = 'Curr'     iv_field = 'CURR'      iv_len = 5 ).
    pkg_add_str( io_et = lo_fpe iv_name = 'Conds'    iv_field = 'CONDS'     iv_len = 120 ).
    pkg_add_str( io_et = lo_fpe iv_name = 'Excl'     iv_field = 'EXCL'      iv_len = 1 ).
    pkg_add_str( io_et = lo_fpe iv_name = 'HistFrom' iv_field = 'HIST_FROM' iv_len = 8 ).
    pkg_add_str( io_et = lo_fpe iv_name = 'HistTo'   iv_field = 'HIST_TO'   iv_len = 8 ).
    lo_fpe->get_property( iv_property_name = 'Matnr' )->set_is_key( ).
    lo_fpe->get_property( iv_property_name = 'Land1' )->set_is_key( ).
    lo_fpe->get_property( iv_property_name = 'Werks' )->set_is_key( ).
    LOOP AT VALUE string_table( ( `Matnr` ) ( `Land1` ) ( `HistFrom` ) ( `HistTo` ) ) INTO DATA(lv_fpn).
      lo_fpe->get_property( iv_property_name = CONV #( lv_fpn ) )->set_filterable( abap_true ).
    ENDLOOP.
    lo_fpe->bind_structure( iv_structure_name = 'ZBOM_S_FRT_PLNT' iv_bind_conversions = 'X' ).
    lo_fps = lo_fpe->create_entity_set( 'BudFrtPlntSet' ).
    lo_fps->set_creatable( abap_false ).
    lo_fps->set_updatable( abap_false ).
    lo_fps->set_deletable( abap_false ).
    lo_fps->set_pageable( abap_false ).
    lo_fps->set_addressable( abap_true ).
    lo_fps->set_has_ftxt_search( abap_false ).
    lo_fps->set_subscribable( abap_false ).
    lo_fps->set_filter_required( abap_false ).
    lo_et = model->get_entity_type( iv_entity_name = 'BasePrcDet' ).
    pkg_add_str( io_et = lo_et iv_name = 'Vendname' iv_field = 'VENDNAME' iv_len = 35 ).
    " which document the average is built on: filter Basis eq 'MIRO' = invoice lines, else goods receipts (07.12.2026)
    pkg_add_str( io_et = lo_et iv_name = 'Basis' iv_field = 'BASIS' iv_len = 4 ).
    lo_et->get_property( iv_property_name = 'Basis' )->set_filterable( abap_true ).
    lo_et = model->get_entity_type( iv_entity_name = 'PkgItem' ).
    pkg_add_str( io_et = lo_et iv_name = 'OriginGrp'   iv_field = 'ORIGIN_GRP'   iv_len = 4 ).
    pkg_add_str( io_et = lo_et iv_name = 'ZbudMatnr'   iv_field = 'ZBUD_MATNR'   iv_len = 18 iv_mat = abap_true ).
    pkg_add_str( io_et = lo_et iv_name = 'AltBomUsed'  iv_field = 'ALT_BOM_USED' iv_len = 2 ).
    pkg_add_str( io_et = lo_et iv_name = 'GroupCurr'   iv_field = 'GROUP_CURR'   iv_len = 5 ).
    pkg_add_dec( io_et = lo_et iv_name = 'GroupValue'  iv_field = 'GROUP_VALUE' ).
    pkg_add_str( io_et = lo_et iv_name = 'FrtCond1'    iv_field = 'FRT_COND1'    iv_len = 4 ).
    pkg_add_str( io_et = lo_et iv_name = 'FrtCond2'    iv_field = 'FRT_COND2'    iv_len = 4 ).
    pkg_add_str( io_et = lo_et iv_name = 'FrtCond3'    iv_field = 'FRT_COND3'    iv_len = 4 ).
    pkg_add_str( io_et = lo_et iv_name = 'FrtCond4'    iv_field = 'FRT_COND4'    iv_len = 4 ).
    pkg_add_dec( io_et = lo_et iv_name = 'FrtRate1'    iv_field = 'FRT_RATE1' ).
    pkg_add_dec( io_et = lo_et iv_name = 'FrtRate2'    iv_field = 'FRT_RATE2' ).
    pkg_add_dec( io_et = lo_et iv_name = 'FrtRate3'    iv_field = 'FRT_RATE3' ).
    pkg_add_dec( io_et = lo_et iv_name = 'FrtRate4'    iv_field = 'FRT_RATE4' ).
    pkg_add_dec( io_et = lo_et iv_name = 'FrtTotal'    iv_field = 'FRT_TOTAL' ).
    pkg_add_str( io_et = lo_et iv_name = 'FrtCurr'     iv_field = 'FRT_CURR'     iv_len = 5 ).
    pkg_add_dec( io_et = lo_et iv_name = 'NetQty'      iv_field = 'NET_QTY' ).
    pkg_add_dec( io_et = lo_et iv_name = 'NetValue'    iv_field = 'NET_VALUE' ).
    pkg_add_dec( io_et = lo_et iv_name = 'LandedRate'  iv_field = 'LANDED_RATE' ).
    pkg_add_str( io_et = lo_et iv_name = 'LandedCurr'  iv_field = 'LANDED_CURR'  iv_len = 5 ).
    " Plant production summary: conversion split per piece and activity quantities per piece (EDSK9B0EU6, 02.12.2026)
    lo_et = model->get_entity_type( iv_entity_name = 'WacRow' ).
    pkg_add_dec( io_et = lo_et iv_name = 'ActMach'  iv_field = 'ACT_MACH' ).
    pkg_add_dec( io_et = lo_et iv_name = 'ActLab'   iv_field = 'ACT_LAB' ).
    pkg_add_dec( io_et = lo_et iv_name = 'ActPow'   iv_field = 'ACT_POW' ).
    pkg_add_dec( io_et = lo_et iv_name = 'ActStm'   iv_field = 'ACT_STM' ).
    pkg_add_dec( io_et = lo_et iv_name = 'ActCvel'  iv_field = 'ACT_CVEL' ).
    pkg_add_dec( io_et = lo_et iv_name = 'ActOth'   iv_field = 'ACT_OTH' ).
    pkg_add_dec( io_et = lo_et iv_name = 'QpcMach'  iv_field = 'QPC_MACH' ).
    pkg_add_dec( io_et = lo_et iv_name = 'QpcLab'   iv_field = 'QPC_LAB' ).
    pkg_add_dec( io_et = lo_et iv_name = 'QpcPow'   iv_field = 'QPC_POW' ).
    pkg_add_dec( io_et = lo_et iv_name = 'QpcStm'   iv_field = 'QPC_STM' ).
    pkg_add_dec( io_et = lo_et iv_name = 'QpcCvel'  iv_field = 'QPC_CVEL' ).
    pkg_add_str( io_et = lo_et iv_name = 'UMach'    iv_field = 'U_MACH'    iv_len = 3 ).
    pkg_add_str( io_et = lo_et iv_name = 'ULab'     iv_field = 'U_LAB'     iv_len = 3 ).
    pkg_add_str( io_et = lo_et iv_name = 'UPow'     iv_field = 'U_POW'     iv_len = 3 ).
    pkg_add_str( io_et = lo_et iv_name = 'UStm'     iv_field = 'U_STM'     iv_len = 3 ).
    pkg_add_str( io_et = lo_et iv_name = 'UCvel'    iv_field = 'U_CVEL'    iv_len = 3 ).
    pkg_add_str( io_et = lo_et iv_name = 'InclUtil' iv_field = 'INCL_UTIL' iv_len = 1 ).
    pkg_add_str( io_et = lo_et iv_name = 'UtilState' iv_field = 'UTIL_STATE' iv_len = 1 ).
    dash_define( ).
    dash_sales_define( ).
    dash_pvm_define( ).
    bomplant_define( ).
    rigid_define( ).
    matdoc_define( ).
    dash_bridge_define( ).
    dash_thresh_define( ).
    dash_cdrill_define( ).
    dash_margin_define( ).
    povar_define( ).
    migo_define( ).
    poconf_define( ).
    matgrp_define( ).
    lane_define( ).
    lcrs_define( ).
    shpbrk_define( ).
    trk_define( ).
    vnd_define( ).
  ENDMETHOD.


  METHOD get_last_modified.
    " Bump this stamp on every model change: the gateway then rebuilds its cached model on all servers (no manual cache cleanup).
    CONSTANTS lc_model_ts TYPE timestamp VALUE '20261207103000'.
    rv_last_modified = super->get_last_modified( ).
    IF rv_last_modified < lc_model_ts.
      rv_last_modified = lc_model_ts.
    ENDIF.
  ENDMETHOD.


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
    lo_p->set_precison( iv_precision = 3 ).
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


  METHOD lcrs_define.
    " Budget > Lane wise shipments: LaneCrsSet = month, lane type (MFG2MG / MG2DEP / OTHER), route, plants and CRS: shipments, deliveries, cartons, freight (CDS ZC_SHP_LNCRS). Read only. EDSK9B0EVV.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'LaneCrs' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ShipMonth' iv_abap_fieldname = 'SHIP_MONTH' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'LaneType' iv_abap_fieldname = 'LANE_TYPE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 7 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Route' iv_abap_fieldname = 'ROUTE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'FromPlant' iv_abap_fieldname = 'FROM_PLANT' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'ToPlant' iv_abap_fieldname = 'TO_PLANT' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Crs' iv_abap_fieldname = 'CRS' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 30 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'CrsText' iv_abap_fieldname = 'CRS_TEXT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 50 ).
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
    lo_p->set_precison( iv_precision = 3 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'StdTransit' iv_abap_fieldname = 'STD_TRANSIT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 0 ).
    lo_p->set_maxlength( iv_max_length = 11 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysCtn' iv_abap_fieldname = 'ACT_DAYS_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysBase' iv_abap_fieldname = 'ACT_DAYS_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'FromCity' iv_abap_fieldname = 'FROM_CITY' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ToCity' iv_abap_fieldname = 'TO_CITY' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Business' iv_abap_fieldname = 'BUSINESS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'BusinessText' iv_abap_fieldname = 'BUSINESS_TEXT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'OntimeCtn' iv_abap_fieldname = 'ONTIME_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'OntimeBase' iv_abap_fieldname = 'ONTIME_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'WtKg' iv_abap_fieldname = 'WT_KG' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZSHP_LCRS_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'LaneCrsSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD trk_define.
    " Budget > Lane wise shipments > Dashboard: LaneTruckSet = month, lane, business line and truck type (CDS ZC_SHP_TRK). Read only.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'LaneTruck' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ShipMonth' iv_abap_fieldname = 'SHIP_MONTH' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'LaneType' iv_abap_fieldname = 'LANE_TYPE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 7 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Business' iv_abap_fieldname = 'BUSINESS' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'BusinessText' iv_abap_fieldname = 'BUSINESS_TEXT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'TruckType' iv_abap_fieldname = 'TRUCK_TYPE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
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
    lo_p = lo_et->create_property( iv_property_name = 'Cartons' iv_abap_fieldname = 'CARTONS' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysCtn' iv_abap_fieldname = 'ACT_DAYS_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysBase' iv_abap_fieldname = 'ACT_DAYS_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'OntimeCtn' iv_abap_fieldname = 'ONTIME_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'OntimeBase' iv_abap_fieldname = 'ONTIME_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'WtKg' iv_abap_fieldname = 'WT_KG' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'VolFill' iv_abap_fieldname = 'VOL_FILL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'TruckVol' iv_abap_fieldname = 'TRUCK_VOL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZSHP_DSHT_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'LaneTruckSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD vnd_define.
    " Dashboard vendor wise analysis: LaneVendorSet = month, lane, business line and transporter (CDS ZC_SHP_VND). Read only.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'LaneVendor' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ShipMonth' iv_abap_fieldname = 'SHIP_MONTH' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'LaneType' iv_abap_fieldname = 'LANE_TYPE' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 7 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Business' iv_abap_fieldname = 'BUSINESS' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Vendor' iv_abap_fieldname = 'VENDOR' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'VendorText' iv_abap_fieldname = 'VENDOR_TEXT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'Cartons' iv_abap_fieldname = 'CARTONS' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysCtn' iv_abap_fieldname = 'ACT_DAYS_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysBase' iv_abap_fieldname = 'ACT_DAYS_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'OntimeCtn' iv_abap_fieldname = 'ONTIME_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'OntimeBase' iv_abap_fieldname = 'ONTIME_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'WtKg' iv_abap_fieldname = 'WT_KG' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'VolFill' iv_abap_fieldname = 'VOL_FILL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'TruckVol' iv_abap_fieldname = 'TRUCK_VOL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZSHP_VNDS_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'LaneVendorSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD matdoc_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'MatDoc' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Rowid' iv_field = 'ROWID' iv_len = 12 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Mode' iv_abap_fieldname = 'MODE' ).
    lo_p->set_type_edm_string( ). lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_type_edm_string( ). lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Maktx' iv_field = 'MAKTX' iv_len = 40 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Mtart' iv_field = 'MTART' iv_len = 4 iv_key = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'DocType' iv_abap_fieldname = 'DOC_TYPE' ).
    lo_p->set_type_edm_string( ). lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DocId' iv_abap_fieldname = 'DOC_ID' ).
    lo_p->set_type_edm_string( ). lo_p->set_maxlength( iv_max_length = 46 ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Title' iv_field = 'TITLE' iv_len = 50 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'FileExt' iv_field = 'FILE_EXT' iv_len = 10 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'CreatedBy' iv_field = 'CREATED_BY' iv_len = 12 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'AttTs' iv_field = 'ATT_TS' iv_len = 14 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 120 iv_key = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Crdat' iv_abap_fieldname = 'CRDAT' ).
    lo_p->set_type_edm_datetime( ). lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_true ). lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'DocSize' iv_abap_fieldname = 'DOC_SIZE' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Versions' iv_abap_fieldname = 'VERSIONS' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Chunk' iv_abap_fieldname = 'CHUNK' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Chunks' iv_abap_fieldname = 'CHUNKS' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Content' iv_abap_fieldname = 'CONTENT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_creatable( abap_false ). lo_p->set_updatable( abap_false ). lo_p->set_sortable( abap_false ). lo_p->set_nullable( abap_false ). lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZMATDOC_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'MatDocSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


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


  METHOD pkg_add_dec.
    DATA lo_p TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_p = io_et->create_property( iv_property_name = iv_name iv_abap_fieldname = iv_field ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 15 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
  ENDMETHOD.


  METHOD pkg_add_str.
    DATA lo_p TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_p = io_et->create_property( iv_property_name = iv_name iv_abap_fieldname = iv_field ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = iv_len ).
    IF iv_mat = abap_true.
      lo_p->set_conversion_exit( 'MATN1' ).
    ENDIF.
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
  ENDMETHOD.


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


  METHOD povar_define.
    " Variance check (ZMM_PCOST / ZMM_COST): PoVarSet, rows of ZPOVAR_S_ROW (ZCL_MM_PO_VARIANCE). Generated by sap/povar/gen_povar.py.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'PoVar' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Rowid' iv_abap_fieldname = 'ROWID' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Grain' iv_abap_fieldname = 'GRAIN' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Aufnr' iv_abap_fieldname = 'AUFNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 12 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_conversion_exit( 'MATN1' ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Maktx' iv_abap_fieldname = 'MAKTX' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Mtart' iv_abap_fieldname = 'MTART' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Matkl' iv_abap_fieldname = 'MATKL' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 9 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Cat' iv_abap_fieldname = 'CAT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Charg' iv_abap_fieldname = 'CHARG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'PostType' iv_abap_fieldname = 'POST_TYPE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Mblnr' iv_abap_fieldname = 'MBLNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Mjahr' iv_abap_fieldname = 'MJAHR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Budat' iv_abap_fieldname = 'BUDAT' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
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
    lo_p = lo_et->create_property( iv_property_name = 'Zbusiness' iv_abap_fieldname = 'ZBUSINESS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Crssku' iv_abap_fieldname = 'CRSSKU' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 40 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Level' iv_abap_fieldname = 'LEVEL' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Parent' iv_abap_fieldname = 'PARENT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_conversion_exit( 'MATN1' ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'IsWip' iv_abap_fieldname = 'IS_WIP' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Menge' iv_abap_fieldname = 'MENGE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Meins' iv_abap_fieldname = 'MEINS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'BaseUom' iv_abap_fieldname = 'BASE_UOM' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 3 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'FgQty' iv_abap_fieldname = 'FG_QTY' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Rm' iv_abap_fieldname = 'RM' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Pm' iv_abap_fieldname = 'PM' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Perf' iv_abap_fieldname = 'PERF' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Oth' iv_abap_fieldname = 'OTH' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Conv' iv_abap_fieldname = 'CONV' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Cons' iv_abap_fieldname = 'CONS' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Trd' iv_abap_fieldname = 'TRD' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Total' iv_abap_fieldname = 'TOTAL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActPc' iv_abap_fieldname = 'ACT_PC' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Bwtar' iv_abap_fieldname = 'BWTAR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Vprsv' iv_abap_fieldname = 'VPRSV' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Peinh' iv_abap_fieldname = 'PEINH' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 0 ).
    lo_p->set_maxlength( iv_max_length = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Stprs' iv_abap_fieldname = 'STPRS' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Verpr' iv_abap_fieldname = 'VERPR' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'StdPc' iv_abap_fieldname = 'STD_PC' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'StdVal' iv_abap_fieldname = 'STD_VAL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'VarVal' iv_abap_fieldname = 'VAR_VAL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'VarFgPc' iv_abap_fieldname = 'VAR_FG_PC' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'DiffPct' iv_abap_fieldname = 'DIFF_PCT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 4 ).
    lo_p->set_maxlength( iv_max_length = 15 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CkPc' iv_abap_fieldname = 'CK_PC' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 6 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CkKadky' iv_abap_fieldname = 'CK_KADKY' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CkStatus' iv_abap_fieldname = 'CK_STATUS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CkKlvar' iv_abap_fieldname = 'CK_KLVAR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CkDiffPct' iv_abap_fieldname = 'CK_DIFF_PCT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 4 ).
    lo_p->set_maxlength( iv_max_length = 15 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CkVarVal' iv_abap_fieldname = 'CK_VAR_VAL' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 2 ).
    lo_p->set_maxlength( iv_max_length = 23 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Flag' iv_abap_fieldname = 'FLAG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Msg' iv_abap_fieldname = 'MSG' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 120 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'DateFrom' iv_abap_fieldname = 'DATE_FROM' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateTo' iv_abap_fieldname = 'DATE_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'DateType' iv_abap_fieldname = 'DATE_TYPE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Sobsl' iv_abap_fieldname = 'SOBSL' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 2 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZPOVAR_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'PoVarSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD rigid_define.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'Rigid' iv_def_entity_set = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Grain' iv_field = 'GRAIN' iv_len = 1 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Rowid' iv_field = 'ROWID' iv_len = 12 iv_key = abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Matnr' iv_abap_fieldname = 'MATNR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 18 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Maktx' iv_field = 'MAKTX' iv_len = 40 iv_key = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Werks' iv_abap_fieldname = 'WERKS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Mould' iv_field = 'MOULD' iv_len = 18 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'MouldTxt' iv_field = 'MOULD_TXT' iv_len = 40 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Mds' iv_field = 'MDS' iv_len = 10 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Design' iv_field = 'DESIGN' iv_len = 40 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Mcat' iv_field = 'MCAT' iv_len = 4 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'McatTxt' iv_field = 'MCAT_TXT' iv_len = 40 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Lifnr' iv_field = 'LIFNR' iv_len = 10 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Vendor' iv_field = 'VENDOR' iv_len = 35 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Mach' iv_field = 'MACH' iv_len = 4 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'MachTxt' iv_field = 'MACH_TXT' iv_len = 40 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Flag' iv_field = 'FLAG' iv_len = 10 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Msg' iv_field = 'MSG' iv_len = 120 iv_key = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Gjahr' iv_abap_fieldname = 'GJAHR' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    dash_str( io_et = lo_et iv_name = 'Uname' iv_field = 'UNAME' iv_len = 12 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Infnr' iv_field = 'INFNR' iv_len = 10 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Comp' iv_field = 'COMP' iv_len = 18 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'CompTxt' iv_field = 'COMP_TXT' iv_len = 40 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Gewei' iv_field = 'GEWEI' iv_len = 3 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Origin' iv_field = 'ORIGIN' iv_len = 10 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Meins' iv_field = 'MEINS' iv_len = 3 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Waers' iv_field = 'WAERS' iv_len = 5 iv_key = abap_false ).
    dash_str( io_et = lo_et iv_name = 'Category' iv_field = 'CATEGORY' iv_len = 10 iv_key = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Mode' iv_abap_fieldname = 'MODE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 1 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'ValidFrom' iv_abap_fieldname = 'VALID_FROM' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ValidTo' iv_abap_fieldname = 'VALID_TO' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'CrtDate' iv_abap_fieldname = 'CRT_DATE' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Nmould' iv_abap_fieldname = 'NMOULD' ).
    lo_p->set_type_edm_int32( ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_filterable( abap_false ).
    dash_dec( io_et = lo_et iv_name = 'Ntgew' iv_field = 'NTGEW' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'RunCavity' iv_field = 'RUN_CAVITY' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CycTime' iv_field = 'CYC_TIME' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'HoursDay' iv_field = 'HOURS_DAY' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'FacProd' iv_field = 'FAC_PROD' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TotOut' iv_field = 'TOT_OUT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TotOutMon' iv_field = 'TOT_OUT_MON' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Kansw' iv_field = 'KANSW' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Nafag' iv_field = 'NAFAG' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zujhr' iv_field = 'ZUJHR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'OpenPr' iv_field = 'OPEN_PR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmrt' iv_field = 'ZMRT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ConvCost' iv_field = 'CONV_COST' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'MatCost' iv_field = 'MAT_COST' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmbx' iv_field = 'ZMBX' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmpb' iv_field = 'ZMPB' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmtp' iv_field = 'ZMTP' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zppb' iv_field = 'ZPPB' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ZppbT' iv_field = 'ZPPB_T' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmac' iv_field = 'ZMAC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmat' iv_field = 'ZMAT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zitc' iv_field = 'ZITC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmar' iv_field = 'ZMAR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zehp' iv_field = 'ZEHP' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zwad' iv_field = 'ZWAD' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zdaj' iv_field = 'ZDAJ' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmfg' iv_field = 'ZMFG' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'LandRate' iv_field = 'LAND_RATE' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CompQty' iv_field = 'COMP_QTY' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'BomQty' iv_field = 'BOM_QTY' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'DosPerc' iv_field = 'DOS_PERC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'DosPercS' iv_field = 'DOS_PERC_S' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'ScrapPct' iv_field = 'SCRAP_PCT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zpbr' iv_field = 'ZPBR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmds' iv_field = 'ZMDS' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Zmfr' iv_field = 'ZMFR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'CompCost' iv_field = 'COMP_COST' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Budqty' iv_field = 'BUDQTY' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Basic' iv_field = 'BASIC' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'DiscAmt' iv_field = 'DISC_AMT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'TaxAmt' iv_field = 'TAX_AMT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'FrgAmt' iv_field = 'FRG_AMT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Freight' iv_field = 'FREIGHT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Landed' iv_field = 'LANDED' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Total' iv_field = 'TOTAL' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'RSap' iv_field = 'R_SAP' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'RUsed' iv_field = 'R_USED' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'FUsed' iv_field = 'F_USED' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Cbr' iv_field = 'CBR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Cbud' iv_field = 'CBUD' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'Br' iv_field = 'BR' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'VarPct' iv_field = 'VAR_PCT' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'LandedRate' iv_field = 'LANDED_RATE' iv_len = 23 iv_scale = 6 ).
    dash_dec( io_et = lo_et iv_name = 'FrtTotal' iv_field = 'FRT_TOTAL' iv_len = 23 iv_scale = 6 ).
    lo_et->bind_structure( iv_structure_name = 'ZRIGID_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'RigidSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.


  METHOD shpbrk_define.
    " Budget > Lane wise shipments > Shipment breakup: LaneShpSet = one row per shipment, delivery and plants with cartons and freight (CDS ZC_SHP_BRK). Read only. EDSK9B0EVV.
    DATA: lo_et TYPE REF TO /iwbep/if_mgw_odata_entity_typ,
          lo_es TYPE REF TO /iwbep/if_mgw_odata_entity_set,
          lo_p  TYPE REF TO /iwbep/if_mgw_odata_property.
    lo_et = model->create_entity_type( iv_entity_type_name = 'LaneShp' iv_def_entity_set = abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Shipment' iv_abap_fieldname = 'SHIPMENT' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Delivery' iv_abap_fieldname = 'DELIVERY' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'FromPlant' iv_abap_fieldname = 'FROM_PLANT' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'ToPlant' iv_abap_fieldname = 'TO_PLANT' ).
    lo_p->set_is_key( ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 4 ).
    lo_p->set_nullable( abap_false ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'ShipDate' iv_abap_fieldname = 'SHIP_DATE' ).
    lo_p->set_type_edm_datetime( ).
    lo_p->set_precison( iv_precision = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'LaneType' iv_abap_fieldname = 'LANE_TYPE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 7 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'Route' iv_abap_fieldname = 'ROUTE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_true ).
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
    lo_p = lo_et->create_property( iv_property_name = 'TruckType' iv_abap_fieldname = 'TRUCK_TYPE' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'Items' iv_abap_fieldname = 'ITEMS' ).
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
    lo_p->set_precison( iv_precision = 3 ).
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
    lo_p = lo_et->create_property( iv_property_name = 'StdTransit' iv_abap_fieldname = 'STD_TRANSIT' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 0 ).
    lo_p->set_maxlength( iv_max_length = 11 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysCtn' iv_abap_fieldname = 'ACT_DAYS_CTN' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ActDaysBase' iv_abap_fieldname = 'ACT_DAYS_BASE' ).
    lo_p->set_type_edm_decimal( ).
    lo_p->set_precison( iv_precision = 3 ).
    lo_p->set_maxlength( iv_max_length = 17 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'FromCity' iv_abap_fieldname = 'FROM_CITY' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'ToCity' iv_abap_fieldname = 'TO_CITY' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 35 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_p = lo_et->create_property( iv_property_name = 'Business' iv_abap_fieldname = 'BUSINESS' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 6 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_true ).
    lo_p = lo_et->create_property( iv_property_name = 'BusinessText' iv_abap_fieldname = 'BUSINESS_TEXT' ).
    lo_p->set_type_edm_string( ).
    lo_p->set_maxlength( iv_max_length = 10 ).
    lo_p->set_nullable( abap_true ).
    lo_p->set_creatable( abap_false ).
    lo_p->set_updatable( abap_false ).
    lo_p->set_sortable( abap_false ).
    lo_p->set_filterable( abap_false ).
    lo_et->bind_structure( iv_structure_name = 'ZSHP_BRK_S_ROW' iv_bind_conversions = 'X' ).
    lo_es = lo_et->create_entity_set( 'LaneShpSet' ).
    lo_es->set_creatable( abap_false ).
    lo_es->set_updatable( abap_false ).
    lo_es->set_deletable( abap_false ).
    lo_es->set_pageable( abap_false ).
    lo_es->set_addressable( abap_true ).
    lo_es->set_has_ftxt_search( abap_false ).
  ENDMETHOD.
ENDCLASS.