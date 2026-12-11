CLASS zcl_zmm_bom_cost_dpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zmm_bom_cost_dpc
  CREATE PUBLIC .

  PUBLIC SECTION.

    METHODS /iwbep/if_mgw_appl_srv_runtime~create_deep_entity
        REDEFINITION .
    METHODS /iwbep/if_mgw_appl_srv_runtime~get_expanded_entityset
        REDEFINITION .
    "Costing dashboard: DashMisSet is not a generated entity set, so its GET is handled here; every other set goes to the generated base
    METHODS /iwbep/if_mgw_appl_srv_runtime~get_entityset
        REDEFINITION .
  PROTECTED SECTION.

    METHODS activitycostset_get_entityset
        REDEFINITION .
    METHODS baseprcdetset_get_entityset
        REDEFINITION .
    METHODS budcompnset_get_entityset
        REDEFINITION .
    METHODS budcompset_get_entityset
        REDEFINITION .
    METHODS budgetapproveset_create_entity
        REDEFINITION .
    METHODS budgetchkset_get_entityset
        REDEFINITION .
    METHODS budgetinitset_create_entity
        REDEFINITION .
    METHODS budgetpenddetset_get_entityset
        REDEFINITION .
    METHODS budgetpendset_get_entityset
        REDEFINITION .
    METHODS budgetsplitset_get_entityset
        REDEFINITION .
    METHODS budgetsumset_get_entityset
        REDEFINITION .
    METHODS budhistset_get_entityset
        REDEFINITION .
    METHODS budrateactionset_create_entity
        REDEFINITION .
    METHODS budrateset_get_entityset
        REDEFINITION .
    METHODS budrateset_update_entity
        REDEFINITION .
    METHODS budratesrcdtlset_get_entityset
        REDEFINITION .
    METHODS budratesrcset_get_entityset
        REDEFINITION .
    METHODS buduploadset_create_entity
        REDEFINITION .
    METHODS ckcompset_get_entityset
        REDEFINITION .
    METHODS ckheaderset_get_entityset
        REDEFINITION .
    METHODS ckitemset_get_entityset
        REDEFINITION .
    METHODS cklistset_get_entityset
        REDEFINITION .
    METHODS cogmalertset_get_entityset
        REDEFINITION .
    METHODS cogmboardset_get_entityset
        REDEFINITION .
    METHODS cogmbudgetset_get_entityset
        REDEFINITION .
    METHODS cogmdriverset_get_entityset
        REDEFINITION .
    METHODS cogmhistoryset_get_entityset
        REDEFINITION .
    METHODS cogmpriceset_get_entityset
        REDEFINITION .
    METHODS cogmrowset_get_entityset
        REDEFINITION .
    METHODS cogmruleset_get_entityset
        REDEFINITION .
    METHODS cogmsimset_get_entityset
        REDEFINITION .
    METHODS cogmtargetset_get_entityset
        REDEFINITION .
    METHODS cogmvolumeset_get_entityset
        REDEFINITION .
    METHODS configitemset_get_entityset
        REDEFINITION .
    METHODS costlineset_get_entityset
        REDEFINITION .
    METHODS freightrowset_get_entityset
        REDEFINITION .
    METHODS hiervhset_get_entityset
        REDEFINITION .
    METHODS materialvhset_get_entityset
        REDEFINITION .
    METHODS pkgactionset_create_entity
        REDEFINITION .
    METHODS pkgactionset_get_entityset
        REDEFINITION .
    METHODS pkgitemset_get_entityset
        REDEFINITION .
    METHODS pkgovrset_get_entityset
        REDEFINITION .
    METHODS pkgscenset_get_entityset
        REDEFINITION .
    METHODS plancheckset_get_entityset
        REDEFINITION .
    METHODS planentryset_delete_entity
        REDEFINITION .
    METHODS planentryset_get_entityset
        REDEFINITION .
    METHODS planentryset_update_entity
        REDEFINITION .
    METHODS planheadset_get_entityset
        REDEFINITION .
    METHODS plansummaryset_get_entityset
        REDEFINITION .
    METHODS plantvhset_get_entityset
        REDEFINITION .
    METHODS planwipset_get_entityset
        REDEFINITION .
    METHODS rateoptionset_get_entityset
        REDEFINITION .
    METHODS raterowset_get_entityset
        REDEFINITION .
    METHODS rmpmrowset_get_entityset
        REDEFINITION .
    METHODS soareavhset_get_entityset
        REDEFINITION .
    METHODS socondset_get_entityset
        REDEFINITION .
    METHODS sofiltervhset_get_entityset
        REDEFINITION .
    METHODS sopriceset_get_entityset
        REDEFINITION .
    METHODS sopricingset_get_entityset
        REDEFINITION .
    METHODS soprocset_get_entityset
        REDEFINITION .
    METHODS waccompareset_get_entityset
        REDEFINITION .
    METHODS waccompset_get_entityset
        REDEFINITION .
    METHODS wacdocset_get_entityset
        REDEFINITION .
    METHODS wacrowset_get_entityset
        REDEFINITION .
    METHODS frtdtlset_get_entityset
        REDEFINITION .
  PRIVATE SECTION.

    TYPES:
      " PRIVATE SECTION
      BEGIN OF ty_upload_deep.
        INCLUDE TYPE zmm_cost_bom_s_planupload.
        TYPES:   entries TYPE zmm_cost_bom_tt_plan,
      END OF ty_upload_deep .
    TYPES:
      " cost line + nested rate options; the component name RATEOPTIONS must be
      " identical to the navigation property name of CostLine in SEGW
      BEGIN OF ty_costline_exp.
        INCLUDE TYPE zmm_cost_bom_s_costline.
        TYPES:   rateoptions TYPE STANDARD TABLE OF zmm_cost_bom_s_rateopt WITH DEFAULT KEY,
      END OF ty_costline_exp .
    TYPES:
      tt_costline_exp TYPE STANDARD TABLE OF ty_costline_exp WITH DEFAULT KEY .

    TYPES: BEGIN OF ty_cogm_deep.
             INCLUDE TYPE zmm_cogm_s_upload.
             TYPES:   uploadrows TYPE zmm_cogm_tt_uprow,
           END OF ty_cogm_deep.

    DATA mt_opts_buf TYPE zmm_bom_tt_rateopt .

    METHODS cogm_par
      IMPORTING it_filter     TYPE /iwbep/t_mgw_select_option
      RETURNING VALUE(rs_par) TYPE zif_mm_cogm_types=>ty_par.
    METHODS cogm_msgs
      IMPORTING it_msg TYPE string_table.
    METHODS so_in
      IMPORTING it_filter    TYPE /iwbep/t_mgw_select_option
      RETURNING VALUE(rs_in) TYPE zcl_mm_cogm_soprice=>ty_in.
    METHODS ck_par
      IMPORTING it_filter     TYPE /iwbep/t_mgw_select_option
      RETURNING VALUE(rs_par) TYPE zif_mm_ck_types=>ty_par.
    METHODS wac_par
      IMPORTING it_filter     TYPE /iwbep/t_mgw_select_option
      RETURNING VALUE(rs_par) TYPE zif_mm_wac_types=>ty_par.
    METHODS build_params
      IMPORTING
        !it_filter    TYPE /iwbep/t_mgw_select_option
        !iv_mode      TYPE c
      RETURNING
        VALUE(rs_par) TYPE zif_mm_bom_cost_types=>ty_params
      RAISING
        /iwbep/cx_mgw_busi_exception .
    METHODS raise_busi
      IMPORTING
        !iv_text TYPE csequence
      RAISING
        /iwbep/cx_mgw_busi_exception .
    METHODS get_vh_mtart
      RETURNING
        VALUE(rr_mtart) TYPE zif_mm_bom_cost_types=>ty_r_mtart .
    METHODS cache_key
      IMPORTING
        !it_filter   TYPE /iwbep/t_mgw_select_option
      RETURNING
        VALUE(rv_id) TYPE indx-srtfd .
    METHODS cache_put
      IMPORTING
        !iv_id   TYPE indx-srtfd
        !it_opts TYPE zmm_bom_tt_rateopt .
    METHODS cache_get
      IMPORTING
        !iv_id   TYPE indx-srtfd
      EXPORTING
        !et_opts TYPE zmm_bom_tt_rateopt
        !ev_hit  TYPE abap_bool .
    TYPES ty_r_id TYPE RANGE OF zpkg_bud_scen-scen_id.
    METHODS pkg_filter IMPORTING io_ctx TYPE REF TO /iwbep/if_mgw_req_entityset
                       EXPORTING ev_email TYPE ad_smtpadr er_id TYPE ty_r_id.
    METHODS pkg_raise  IMPORTING iv_text TYPE string
                       RAISING   /iwbep/cx_mgw_busi_exception.
ENDCLASS.



CLASS ZCL_ZMM_BOM_COST_DPC_EXT IMPLEMENTATION.


  METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.
    DATA: ls_deep TYPE ty_upload_deep,
          ls_head TYPE zmm_cost_bom_s_planupload.

    IF iv_entity_set_name = 'PlanUploadSet'.
      io_data_provider->read_entry_data( IMPORTING es_data = ls_deep ).
      MOVE-CORRESPONDING ls_deep TO ls_head.

      TRY.
          DATA(ls_par) = build_params( it_filter = VALUE #( ) iv_mode = 'P' ).
          DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
          lo_srv->plan_upload( CHANGING cs_head = ls_head ct_entries = ls_deep-entries ).
*        CATCH zcx_mm_bom_cost INTO DATA(lx).
*          raise_busi( lx->get_text( ) ).
      ENDTRY.

      MOVE-CORRESPONDING ls_head TO ls_deep.
      copy_data_to_ref( EXPORTING is_data = ls_deep
                        CHANGING  cr_data = er_deep_entity ).
      RETURN.
    ENDIF.

    " any other set: the call SE24 generated when you redefined the method
    " super->/iwbep/if_mgw_appl_srv_runtime~create_deep_entity( ... ).
  ENDMETHOD.


  METHOD /iwbep/if_mgw_appl_srv_runtime~get_entityset.
    DATA: lt_mis TYPE zcl_mm_dash_mis=>tt_mis,
          lt_sal TYPE zcl_mm_dash_sales=>tt_sales,
          lt_pvm TYPE zcl_sales_pvm_bridge=>tt_pvm,
          lt_mgn TYPE zcl_mm_dash_margin=>tt_margin,
          lt_cdr TYPE zcl_mm_dash_cdrill=>tt_cdrill,
          lt_thr TYPE STANDARD TABLE OF zmis_alert_thr,
          ls_par TYPE zif_mm_wac_types=>ty_par.
    IF iv_entity_set_name <> 'DashMisSet' AND iv_entity_set_name <> 'DashSalesSet' AND iv_entity_set_name <> 'DashPvmSet' AND iv_entity_set_name <> 'DashThreshSet'
       AND iv_entity_set_name <> 'DashMarginSet' AND iv_entity_set_name <> 'DashCdrillSet'
       AND iv_entity_set_name <> 'DashBridgeSet'
       AND iv_entity_set_name <> 'BomPlantSet' AND iv_entity_set_name <> 'RigidSet'
       AND iv_entity_set_name <> 'MatDocSet'
       AND iv_entity_set_name <> 'PoVarSet'
       AND iv_entity_set_name <> 'MigoDtlSet'
       AND iv_entity_set_name <> 'PoConfSet'
       AND iv_entity_set_name <> 'MatGrpSet'
       AND iv_entity_set_name <> 'BudCompPrevSet'
       AND iv_entity_set_name <> 'BudFrtPlntSet'
       AND iv_entity_set_name <> 'LaneSet'
       AND iv_entity_set_name <> 'LaneCrsSet'
       AND iv_entity_set_name <> 'LaneShpSet'
       AND iv_entity_set_name <> 'LaneTruckSet'
       AND iv_entity_set_name <> 'LaneVendorSet'.
      super->/iwbep/if_mgw_appl_srv_runtime~get_entityset(
        EXPORTING
          iv_entity_name           = iv_entity_name
          iv_entity_set_name       = iv_entity_set_name
          iv_source_name           = iv_source_name
          it_filter_select_options = it_filter_select_options
          it_order                 = it_order
          is_paging                = is_paging
          it_navigation_path       = it_navigation_path
          it_key_tab               = it_key_tab
          iv_filter_string         = iv_filter_string
          iv_search_string         = iv_search_string
          io_tech_request_context  = io_tech_request_context
        IMPORTING
          er_entityset             = er_entityset
          es_response_context      = es_response_context ).
      RETURN.
    ENDIF.
    " ---- Budget > Lane wise shipments: LaneCrsSet (CDS ZC_SHP_LNCRS) and LaneShpSet (CDS ZC_SHP_BRK). Read only. EDSK9B0EVV.
    IF iv_entity_set_name = 'LaneCrsSet' OR iv_entity_set_name = 'LaneShpSet' OR iv_entity_set_name = 'LaneTruckSet' OR iv_entity_set_name = 'LaneVendorSet'.
      DATA: lr_lcm TYPE RANGE OF zshp_lcrs_s_row-ship_month,
            lr_lcd TYPE RANGE OF dats,
            lr_lcl TYPE RANGE OF zshp_lcrs_s_row-lane_type,
            lr_lcr TYPE RANGE OF routr,
            lr_lcf TYPE RANGE OF werks_d,
            lr_lct TYPE RANGE OF werks_d,
            lr_lcc TYPE RANGE OF zshp_lcrs_s_row-crs,
            lr_lcs TYPE RANGE OF tknum,
            lr_lcb TYPE RANGE OF zshp_lcrs_s_row-business,
            lt_lct TYPE STANDARD TABLE OF zshp_dsht_s_row,
            lt_lcv TYPE STANDARD TABLE OF zshp_vnds_s_row,
            lt_lcr TYPE STANDARD TABLE OF zshp_lcrs_s_row,
            lt_lcb TYPE STANDARD TABLE OF zshp_brk_s_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_lcf).
        CHECK lines( ls_lcf-select_options ) > 0.
        DATA(lv_lcp) = to_upper( CONV string( ls_lcf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_lcp WITH ''.
        CASE lv_lcp.
          WHEN 'SHIPMONTH'. lr_lcm = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'SHIPDATE'.  lr_lcd = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'LANETYPE'.  lr_lcl = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'ROUTE'.     lr_lcr = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'FROMPLANT'. lr_lcf = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'TOPLANT'.   lr_lct = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'CRS'.       lr_lcc = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'SHIPMENT'.  lr_lcs = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'BUSINESS'. lr_lcb = CORRESPONDING #( ls_lcf-select_options ).
        ENDCASE.
      ENDLOOP.
      " the date literal arrives as YYYYMMDD or YYYY-MM-DDT00:00:00: keep the first eight digits
      LOOP AT lr_lcd ASSIGNING FIELD-SYMBOL(<lcd>).
        DATA(lv_lcl) = <lcd>-low.
        REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lcl WITH ''.
        <lcd>-low = lv_lcl(8).
        IF <lcd>-high IS NOT INITIAL.
          DATA(lv_lch) = <lcd>-high.
          REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lch WITH ''.
          <lcd>-high = lv_lch(8).
        ENDIF.
      ENDLOOP.
      LOOP AT lr_lcs ASSIGNING FIELD-SYMBOL(<lcs>).
        <lcs>-low = |{ <lcs>-low ALPHA = IN }|.
        IF <lcs>-high IS NOT INITIAL. <lcs>-high = |{ <lcs>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      IF iv_entity_set_name = 'LaneCrsSet' OR iv_entity_set_name = 'LaneTruckSet' OR iv_entity_set_name = 'LaneVendorSet'.
        IF lr_lcm IS INITIAL.
          raise_busi( 'Give the shipment months (ShipMonth ge ... and ShipMonth le ..., YYYYMM)' ).
        ENDIF.
        " (04.12.2026) the months as a date range, so the view can use its shipment date before grouping (a filter on the derived month alone cannot)
        DATA(lv_cdf) = CONV dats( '99991231' ).
        DATA(lv_cdt) = CONV dats( '00000000' ).
        LOOP AT lr_lcm INTO DATA(ls_cm).
          DATA(lv_cl) = CONV string( ls_cm-low ).
          DATA(lv_ch) = CONV string( COND #( WHEN ls_cm-high IS NOT INITIAL THEN ls_cm-high ELSE ls_cm-low ) ).
          IF strlen( lv_cl ) >= 6 AND ls_cm-option <> 'LE' AND ls_cm-option <> 'LT'.
            DATA(lv_x) = CONV dats( |{ lv_cl(6) }01| ). IF lv_x < lv_cdf. lv_cdf = lv_x. ENDIF.
          ELSEIF ls_cm-option = 'LE' OR ls_cm-option = 'LT'.
            lv_cdf = '00000000'.
          ENDIF.
          IF strlen( lv_ch ) >= 6 AND ls_cm-option <> 'GE' AND ls_cm-option <> 'GT'.
            DATA(lv_y) = CONV dats( |{ lv_ch(6) }31| ). IF lv_y > lv_cdt. lv_cdt = lv_y. ENDIF.
          ELSEIF ls_cm-option = 'GE' OR ls_cm-option = 'GT'.
            lv_cdt = '99991231'.
          ENDIF.
        ENDLOOP.
        IF lv_cdt < lv_cdf. lv_cdf = '00000000'. lv_cdt = '99991231'. ENDIF.
        IF iv_entity_set_name = 'LaneVendorSet'.
          SELECT ship_month, lane_type, business, vendor,
                 MAX( vendor_text ) AS vendor_text, MAX( currency ) AS waers,
                 SUM( shipments ) AS shipments, SUM( cartons ) AS cartons, SUM( freight ) AS freight,
                 SUM( act_days_ctn ) AS act_days_ctn, SUM( act_days_base ) AS act_days_base, SUM( ontime_ctn ) AS ontime_ctn, SUM( ontime_base ) AS ontime_base,
                 SUM( wt_kg ) AS wt_kg, SUM( vol_fill ) AS vol_fill, SUM( truck_vol ) AS truck_vol
            FROM zc_shp_vnd
            WHERE ship_month IN @lr_lcm AND shipment_date BETWEEN @lv_cdf AND @lv_cdt AND lane_type IN @lr_lcl AND business IN @lr_lcb
            GROUP BY ship_month, lane_type, business, vendor
            ORDER BY ship_month, lane_type, business, vendor
            INTO CORRESPONDING FIELDS OF TABLE @lt_lcv.
          copy_data_to_ref( EXPORTING is_data = lt_lcv CHANGING cr_data = er_entityset ).
          RETURN.
        ENDIF.
        IF iv_entity_set_name = 'LaneTruckSet'.
          SELECT ship_month, lane_type, business, truck_type,
                 MAX( business_text ) AS business_text, MAX( currency ) AS waers,
                 SUM( shipments ) AS shipments, SUM( cartons ) AS cartons, SUM( freight ) AS freight,
                 SUM( act_days_ctn ) AS act_days_ctn, SUM( act_days_base ) AS act_days_base, SUM( ontime_ctn ) AS ontime_ctn, SUM( ontime_base ) AS ontime_base,
                 SUM( wt_kg ) AS wt_kg, SUM( vol_fill ) AS vol_fill, SUM( truck_vol ) AS truck_vol
            FROM zc_shp_trk
            WHERE ship_month IN @lr_lcm AND shipment_date BETWEEN @lv_cdf AND @lv_cdt AND lane_type IN @lr_lcl AND business IN @lr_lcb
            GROUP BY ship_month, lane_type, business, truck_type
            ORDER BY ship_month, lane_type, business, truck_type
            INTO CORRESPONDING FIELDS OF TABLE @lt_lct.
          copy_data_to_ref( EXPORTING is_data = lt_lct CHANGING cr_data = er_entityset ).
          RETURN.
        ENDIF.
        SELECT ship_month, lane_type, route, from_plant, to_plant, crs, business,
               MAX( route_text ) AS route_text, MAX( crs_text ) AS crs_text, MAX( business_text ) AS business_text, MAX( currency ) AS waers,
               SUM( shipments ) AS shipments, SUM( deliveries ) AS deliveries, SUM( cartons ) AS cartons, SUM( freight ) AS freight,
               MIN( std_transit ) AS std_transit, SUM( act_days_ctn ) AS act_days_ctn, SUM( act_days_base ) AS act_days_base,
               MIN( from_city ) AS from_city, MIN( to_city ) AS to_city,
               SUM( ontime_ctn ) AS ontime_ctn, SUM( ontime_base ) AS ontime_base, SUM( wt_kg ) AS wt_kg
          FROM zc_shp_lncrs
          WHERE ship_month IN @lr_lcm AND shipment_date BETWEEN @lv_cdf AND @lv_cdt AND lane_type IN @lr_lcl AND route IN @lr_lcr
            AND from_plant IN @lr_lcf AND to_plant IN @lr_lct AND crs IN @lr_lcc AND business IN @lr_lcb
          GROUP BY ship_month, lane_type, route, from_plant, to_plant, crs, business
          ORDER BY ship_month, lane_type, route, from_plant, to_plant, crs, business
          INTO CORRESPONDING FIELDS OF TABLE @lt_lcr.
        copy_data_to_ref( EXPORTING is_data = lt_lcr CHANGING cr_data = er_entityset ).
        RETURN.
      ENDIF.
      IF lr_lcd IS INITIAL.
        raise_busi( 'Give the shipment date range (ShipDate ge ... and ShipDate le ...)' ).
      ENDIF.
      " the breakup of a lane can be long: newest first, at most 20000 rows (the screen says when it was cut)
      SELECT shipment, delivery, from_plant, to_plant, business,
             MAX( business_text ) AS business_text, MAX( shipment_date ) AS ship_date, MAX( lane_type ) AS lane_type, MAX( route ) AS route, MAX( route_text ) AS route_text,
             MAX( truck_type ) AS truck_type, MAX( currency ) AS waers,
             SUM( items ) AS items, SUM( cartons ) AS cartons, SUM( freight ) AS freight,
             MIN( std_transit ) AS std_transit, SUM( act_days_ctn ) AS act_days_ctn, SUM( act_days_base ) AS act_days_base,
             MIN( from_city ) AS from_city, MIN( to_city ) AS to_city
        FROM zc_shp_brk
        WHERE shipment_date IN @lr_lcd AND lane_type IN @lr_lcl AND route IN @lr_lcr
          AND from_plant IN @lr_lcf AND to_plant IN @lr_lct AND shipment IN @lr_lcs AND business IN @lr_lcb
        GROUP BY shipment, delivery, from_plant, to_plant, business
        ORDER BY shipment DESCENDING, delivery, business
        INTO CORRESPONDING FIELDS OF TABLE @lt_lcb
        UP TO 20000 ROWS.
      copy_data_to_ref( EXPORTING is_data = lt_lcb CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    " ---- Budget > Lane wise shipments: LaneSet (CDS ZC_SHP_LANE). One row per lane (shipment route) and shipment date. Filters: Route, ShipDate (ge / le). Read only. EDSK9B0EUY.
    IF iv_entity_set_name = 'LaneSet'.
      DATA: lr_lnr TYPE RANGE OF routr,
            lr_lnd TYPE RANGE OF dats,
            lt_lns TYPE STANDARD TABLE OF zshp_lane_s_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_lnf).
        CHECK lines( ls_lnf-select_options ) > 0.
        DATA(lv_lnp) = to_upper( CONV string( ls_lnf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_lnp WITH ''.
        CASE lv_lnp.
          WHEN 'ROUTE'.    lr_lnr = CORRESPONDING #( ls_lnf-select_options ).
          WHEN 'SHIPDATE'. lr_lnd = CORRESPONDING #( ls_lnf-select_options ).
        ENDCASE.
      ENDLOOP.
      " the date literal arrives as YYYYMMDD or YYYY-MM-DDT00:00:00: keep the first eight digits
      LOOP AT lr_lnd ASSIGNING FIELD-SYMBOL(<lnd>).
        DATA(lv_lnl) = <lnd>-low.
        REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lnl WITH ''.
        <lnd>-low = lv_lnl(8).
        IF <lnd>-high IS NOT INITIAL.
          DATA(lv_lnh) = <lnd>-high.
          REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lnh WITH ''.
          <lnd>-high = lv_lnh(8).
        ENDIF.
      ENDLOOP.
      IF lr_lnd IS INITIAL.
        raise_busi( 'Give the shipment date range (ShipDate ge ... and ShipDate le ...)' ).
      ENDIF.
      SELECT route, MAX( route_text ) AS route_text, shipment_date AS ship_date, MAX( currency ) AS waers,
             SUM( shipments ) AS shipments, SUM( deliveries ) AS deliveries, SUM( cartons ) AS cartons, SUM( freight_value ) AS freight
        FROM zc_shp_lane
        WHERE route IN @lr_lnr AND shipment_date IN @lr_lnd
        GROUP BY route, shipment_date
        ORDER BY route, shipment_date
        INTO CORRESPONDING FIELDS OF TABLE @lt_lns.
      copy_data_to_ref( EXPORTING is_data = lt_lns CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    " ---- Budget rate: BudFrtPlntSet, delivery charges of a material by plant over a window. Read only.
    IF iv_entity_set_name = 'BudFrtPlntSet'.
      DATA: lv_fpm TYPE string, lv_fpl TYPE land1, lv_fpf TYPE dats, lv_fpt TYPE dats.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_fpq).
        CHECK lines( ls_fpq-select_options ) > 0.
        DATA(lv_fpv) = CONV string( ls_fpq-select_options[ 1 ]-low ).
        DATA(lv_fpp) = to_upper( CONV string( ls_fpq-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_fpp WITH ''.
        CASE lv_fpp.
          WHEN 'LAND1'. lv_fpl = lv_fpv.
          WHEN 'MATNR'.
            LOOP AT ls_fpq-select_options INTO DATA(ls_fpo).
              lv_fpm = COND #( WHEN lv_fpm IS INITIAL THEN ls_fpo-low ELSE |{ lv_fpm },{ ls_fpo-low }| ).
            ENDLOOP.
          WHEN 'HISTFROM'. REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_fpv WITH ''. IF strlen( lv_fpv ) >= 8. lv_fpf = lv_fpv(8). ENDIF.
          WHEN 'HISTTO'.   REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_fpv WITH ''. IF strlen( lv_fpv ) >= 8. lv_fpt = lv_fpv(8). ENDIF.
        ENDCASE.
      ENDLOOP.
      IF lv_fpm IS INITIAL OR lv_fpl IS INITIAL.
        raise_busi( 'Give Matnr and Land1' ).
      ENDIF.
      DATA(lt_fpr) = zcl_bom_bud_approval=>frt_plants( iv_matnr_csv = lv_fpm iv_land1 = lv_fpl iv_from = lv_fpf iv_to = lv_fpt ).
      copy_data_to_ref( EXPORTING is_data = lt_fpr CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    " ---- Budget rate: BudCompPrevSet, what an approval saves to ZCOMPONENT / ZCOMPONENT_N per material and plant. Read only.
    IF iv_entity_set_name = 'BudCompPrevSet'.
      DATA: lv_cpg TYPE gjahr, lv_cpl TYPE land1, lv_cps TYPE c LENGTH 1, lv_cpm TYPE string,
            lv_cpf TYPE dats, lv_cpt TYPE dats, lv_cpy TYPE gjahr.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_cpq).
        CHECK lines( ls_cpq-select_options ) > 0.
        DATA(lv_cpv) = CONV string( ls_cpq-select_options[ 1 ]-low ).
        DATA(lv_cpp) = to_upper( CONV string( ls_cpq-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_cpp WITH ''.
        CASE lv_cpp.
          WHEN 'GJAHR'.      lv_cpg = lv_cpv.
          WHEN 'LAND1'.      lv_cpl = lv_cpv.
          WHEN 'APPRSTATUS'. lv_cps = lv_cpv.
          WHEN 'MATNR'.
            LOOP AT ls_cpq-select_options INTO DATA(ls_cpo).
              lv_cpm = COND #( WHEN lv_cpm IS INITIAL THEN ls_cpo-low ELSE |{ lv_cpm },{ ls_cpo-low }| ).
            ENDLOOP.
          WHEN 'VALIDFROM'.  REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_cpv WITH ''. IF strlen( lv_cpv ) >= 8. lv_cpf = lv_cpv(8). ENDIF.
          WHEN 'VALIDTO'.    REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_cpv WITH ''. IF strlen( lv_cpv ) >= 8. lv_cpt = lv_cpv(8). ENDIF.
          WHEN 'TGTYEAR'.    lv_cpy = lv_cpv.
        ENDCASE.
      ENDLOOP.
      IF lv_cpg IS INITIAL OR lv_cpl IS INITIAL OR lv_cps IS INITIAL.
        raise_busi( 'Give Gjahr, Land1 and ApprStatus' ).
      ENDIF.
      DATA(lt_cpr) = zcl_bom_bud_approval=>preview( iv_gjahr = lv_cpg iv_land1 = lv_cpl iv_status = lv_cps iv_matnr_csv = lv_cpm
                                                    iv_from = lv_cpf iv_to = lv_cpt iv_year = lv_cpy ).
      copy_data_to_ref( EXPORTING is_data = lt_cpr CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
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
    IF iv_entity_set_name = 'DashThreshSet'.
      SELECT * FROM zmis_alert_thr INTO TABLE lt_thr.
      copy_data_to_ref( EXPORTING is_data = lt_thr CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF iv_entity_set_name = 'MatDocSet'.
      DATA: lr_dm   TYPE zcl_mm_mat_docs=>ty_r_matnr,
            lv_dmod TYPE c LENGTH 1,
            lv_dtyp TYPE c LENGTH 4,
            lv_did  TYPE string,
            lv_dch  TYPE i,
            lt_mdoc TYPE zcl_mm_mat_docs=>tt_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_dsf).
        CHECK lines( ls_dsf-select_options ) > 0.
        DATA(lv_dsp) = to_upper( CONV string( ls_dsf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_dsp WITH ''.
        CASE lv_dsp.
          WHEN 'MATNR'.   lr_dm = CORRESPONDING #( ls_dsf-select_options ).
          WHEN 'MODE'.    lv_dmod = ls_dsf-select_options[ 1 ]-low.
          WHEN 'DOCTYPE'. lv_dtyp = ls_dsf-select_options[ 1 ]-low.
          WHEN 'DOCID'.   lv_did = ls_dsf-select_options[ 1 ]-low.
          WHEN 'CHUNK'.   lv_dch = ls_dsf-select_options[ 1 ]-low.
        ENDCASE.
      ENDLOOP.
      IF lr_dm IS INITIAL.
        raise_busi( 'Give the material (Matnr)' ).
      ENDIF.
      IF lines( lr_dm ) > 200.
        raise_busi( 'At most 200 materials per call' ).
      ENDIF.
      TRY.
          DATA(lo_mdoc) = NEW zcl_mm_mat_docs( it_matnr = lr_dm iv_type = lv_dtyp ).
          CASE lv_dmod.
            WHEN 'V'. lt_mdoc = lo_mdoc->versions( ).
            WHEN 'C'. lt_mdoc = lo_mdoc->chunk( iv_doc_id = lv_did iv_chunk = lv_dch ).
            WHEN OTHERS. lt_mdoc = lo_mdoc->latest( ).
          ENDCASE.
        CATCH cx_root INTO DATA(lx_mdoc).
          raise_busi( |Material documents failed: { lx_mdoc->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_mdoc CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF iv_entity_set_name = 'RigidSet'.
      DATA: lr_gm   TYPE zcl_mm_rigid_cost=>ty_r_matnr,
            lr_gw   TYPE zcl_mm_rigid_cost=>ty_r_werks,
            lv_gmod TYPE c LENGTH 1,
            lv_ggj  TYPE gjahr,
            lt_rig  TYPE zcl_mm_rigid_cost=>tt_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_rgf).
        CHECK lines( ls_rgf-select_options ) > 0.
        DATA(lv_rgp) = to_upper( CONV string( ls_rgf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_rgp WITH ''.
        CASE lv_rgp.
          WHEN 'MATNR'. lr_gm = CORRESPONDING #( ls_rgf-select_options ).
          WHEN 'WERKS'. lr_gw = CORRESPONDING #( ls_rgf-select_options ).
          WHEN 'MODE'.  lv_gmod = ls_rgf-select_options[ 1 ]-low.
          WHEN 'GJAHR'. lv_ggj = ls_rgf-select_options[ 1 ]-low.
        ENDCASE.
      ENDLOOP.
      IF lr_gm IS INITIAL.
        raise_busi( 'Give the packing item (Matnr)' ).
      ENDIF.
      TRY.
          DATA(lo_rig) = NEW zcl_mm_rigid_cost( it_matnr = lr_gm it_werks = lr_gw iv_gjahr = lv_ggj ).
          CASE lv_gmod.
            WHEN 'F'. lt_rig = lo_rig->flags( ).
            WHEN 'B'. lt_rig = lo_rig->budget( ).
            WHEN 'H'. lt_rig = lo_rig->history( ).
            WHEN 'U'. lt_rig = lo_rig->usage( ).
            WHEN 'G'. lt_rig = lo_rig->fgsplit( ).
            WHEN OTHERS. lt_rig = lo_rig->calc( ).
          ENDCASE.
        CATCH cx_root INTO DATA(lx_rig).
          raise_busi( |Rigid cost failed: { lx_rig->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_rig CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    " ---- Variance check (ZMM_PCOST / ZMM_COST): PoVarSet. Placed before `ls_par = wac_par(` in get_entityset; 'PoVarSet' is in the "other sets" exclusion.
    IF iv_entity_set_name = 'PoVarSet'.
      DATA: lr_vw   TYPE zcl_mm_po_variance=>ty_r_werks,
            lr_vm   TYPE zcl_mm_po_variance=>ty_r_matnr,
            lr_va   TYPE zcl_mm_po_variance=>ty_r_aufnr,
            lr_vp   TYPE zcl_mm_po_variance=>ty_r_ptype,
            lv_vfr  TYPE dats,
            lv_vto  TYPE dats,
            lv_vdt  TYPE char1,
            lv_vgr  TYPE char1,
            lt_pov  TYPE zcl_mm_po_variance=>tt_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_pvf).
        CHECK lines( ls_pvf-select_options ) > 0.
        DATA(lv_pvp) = to_upper( CONV string( ls_pvf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_pvp WITH ''.
        CASE lv_pvp.
          WHEN 'WERKS'.    lr_vw = CORRESPONDING #( ls_pvf-select_options ).
          WHEN 'MATNR'.    lr_vm = CORRESPONDING #( ls_pvf-select_options ).
          WHEN 'AUFNR'.    lr_va = CORRESPONDING #( ls_pvf-select_options ).
          WHEN 'POSTTYPE'. lr_vp = CORRESPONDING #( ls_pvf-select_options ).
          WHEN 'DATEFROM'. lv_vfr = ls_pvf-select_options[ 1 ]-low.
          WHEN 'DATETO'.   lv_vto = ls_pvf-select_options[ 1 ]-low.
          WHEN 'DATETYPE'. lv_vdt = ls_pvf-select_options[ 1 ]-low.
          WHEN 'GRAIN'.    lv_vgr = to_upper( CONV string( ls_pvf-select_options[ 1 ]-low ) ).
        ENDCASE.
      ENDLOOP.
      LOOP AT lr_vm ASSIGNING FIELD-SYMBOL(<pvm>).
        <pvm>-low = |{ <pvm>-low ALPHA = IN }|.
        IF <pvm>-high IS NOT INITIAL. <pvm>-high = |{ <pvm>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      LOOP AT lr_va ASSIGNING FIELD-SYMBOL(<pva>).
        <pva>-low = |{ <pva>-low ALPHA = IN }|.
        IF <pva>-high IS NOT INITIAL. <pva>-high = |{ <pva>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      TRY.
          DATA(lo_pov) = NEW zcl_mm_po_variance( it_werks = lr_vw it_matnr = lr_vm it_aufnr = lr_va it_ptype = lr_vp
                                                 iv_date_from = lv_vfr iv_date_to = lv_vto iv_date_type = lv_vdt ).
          IF lv_vgr = 'C'.
            IF lines( lr_va ) <> 1.
              raise_busi( 'Give one process order (Aufnr) for the component breakup' ).
            ENDIF.
            lt_pov = lo_pov->components( lr_va[ 1 ]-low ).
          ELSE.
            lt_pov = lo_pov->orders( ).
          ENDIF.
        CATCH /iwbep/cx_mgw_busi_exception INTO DATA(lx_povb).
          RAISE EXCEPTION lx_povb.
        CATCH cx_root INTO DATA(lx_pov).
          raise_busi( |Variance check failed: { lx_pov->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_pov CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    ls_par = wac_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    IF iv_entity_set_name = 'BomPlantSet'.
      DATA lt_bp TYPE STANDARD TABLE OF zmm_s_bomplant WITH DEFAULT KEY.
      LOOP AT ls_par-matnr ASSIGNING FIELD-SYMBOL(<bpm>).
        <bpm>-low = |{ <bpm>-low ALPHA = IN }|.
        IF <bpm>-high IS NOT INITIAL. <bpm>-high = |{ <bpm>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      IF ls_par-matnr IS INITIAL.
        raise_busi( 'Give at least one material' ).
      ENDIF.
      " the plants that have a BOM of the materials (MAST + STKO, not deleted), limited to the plants the user may see
      SELECT m~matnr, m~werks, m~stlal, w~name1, m~stlan, m~stlnr, k~stlst
        FROM mast AS m
          INNER JOIN stko AS k ON k~stlty = 'M' AND k~stlnr = m~stlnr AND k~stlal = m~stlal
          INNER JOIN t001w AS w ON w~werks = m~werks
        WHERE m~matnr IN @ls_par-matnr AND m~werks IN @ls_par-werks AND k~lkenz = @space
        ORDER BY m~werks, m~matnr, m~stlal
        INTO CORRESPONDING FIELDS OF TABLE @lt_bp
        UP TO 5000 ROWS.
      DATA lt_ok TYPE SORTED TABLE OF werks_d WITH UNIQUE KEY table_line.
      DATA lt_no TYPE SORTED TABLE OF werks_d WITH UNIQUE KEY table_line.
      LOOP AT lt_bp ASSIGNING FIELD-SYMBOL(<bp>).
        IF line_exists( lt_ok[ table_line = <bp>-werks ] ). CONTINUE. ENDIF.
        IF line_exists( lt_no[ table_line = <bp>-werks ] ). CONTINUE. ENDIF.
        IF zcl_mm_bom_cost_auth=>check_plant( <bp>-werks ) = abap_true.
          INSERT <bp>-werks INTO TABLE lt_ok.
        ELSE.
          INSERT <bp>-werks INTO TABLE lt_no.
        ENDIF.
      ENDLOOP.
      LOOP AT lt_no INTO DATA(lv_nw).
        DELETE lt_bp WHERE werks = lv_nw.
      ENDLOOP.
      copy_data_to_ref( EXPORTING is_data = lt_bp CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF iv_entity_set_name = 'DashBridgeSet'.
      IF ls_par-werks IS INITIAL.
        raise_busi( 'Select at least one plant' ).
      ENDIF.
      TRY.
          DATA(lt_brg) = NEW zcl_mm_cogm_bridge( ls_par )->run( ).
        CATCH cx_root INTO DATA(lx_br).
          raise_busi( |Variance bridge failed: { lx_br->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_brg CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF iv_entity_set_name = 'DashCdrillSet'.
      DATA: lr_dkorg TYPE zcl_mm_dash_cdrill=>ty_r_vkorg,
            lr_dtweg TYPE zcl_mm_dash_cdrill=>ty_r_vtweg,
            lr_dbeln TYPE zcl_mm_dash_cdrill=>ty_r_vbeln.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_cf).
        CHECK lines( ls_cf-select_options ) > 0.
        DATA(lv_cp) = to_upper( CONV string( ls_cf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_cp WITH ''.
        CASE lv_cp.
          WHEN 'VKORG'. lr_dkorg = CORRESPONDING #( ls_cf-select_options ).
          WHEN 'VTWEG'. lr_dtweg = CORRESPONDING #( ls_cf-select_options ).
          WHEN 'VBELN'. lr_dbeln = CORRESPONDING #( ls_cf-select_options ).
        ENDCASE.
      ENDLOOP.
      LOOP AT lr_dbeln ASSIGNING FIELD-SYMBOL(<cv>).
        <cv>-low = |{ <cv>-low ALPHA = IN }|.
        IF <cv>-high IS NOT INITIAL. <cv>-high = |{ <cv>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      IF ls_par-matnr IS INITIAL.
        raise_busi( 'Give the finished good (Matnr)' ).
      ENDIF.
      TRY.
          lt_cdr = NEW zcl_mm_dash_cdrill( is_par = ls_par iv_matnr = ls_par-matnr[ 1 ]-low it_vkorg = lr_dkorg it_vtweg = lr_dtweg it_vbeln = lr_dbeln )->run( ).
        CATCH cx_root INTO DATA(lx5).
          raise_busi( |Cost drill-down failed: { lx5->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_cdr CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF iv_entity_set_name = 'DashMarginSet'.
      DATA: lr_vkorg  TYPE zcl_mm_dash_margin=>ty_r_vkorg,
            lr_vtweg  TYPE zcl_mm_dash_margin=>ty_r_vtweg,
            lr_crssku TYPE zcl_mm_dash_margin=>ty_r_crssku,
            lr_vbeln  TYPE zcl_mm_dash_margin=>ty_r_vbeln.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_mf).
        CHECK lines( ls_mf-select_options ) > 0.
        DATA(lv_mp) = to_upper( CONV string( ls_mf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_mp WITH ''.
        CASE lv_mp.
          WHEN 'VKORG'.  lr_vkorg  = CORRESPONDING #( ls_mf-select_options ).
          WHEN 'VTWEG'.  lr_vtweg  = CORRESPONDING #( ls_mf-select_options ).
          WHEN 'CRSSKU'. lr_crssku = CORRESPONDING #( ls_mf-select_options ).
          WHEN 'VBELN'.  lr_vbeln  = CORRESPONDING #( ls_mf-select_options ).
        ENDCASE.
      ENDLOOP.
      LOOP AT lr_vbeln ASSIGNING FIELD-SYMBOL(<mv>).
        <mv>-low = |{ <mv>-low ALPHA = IN }|.
        IF <mv>-high IS NOT INITIAL. <mv>-high = |{ <mv>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      IF ls_par-werks IS INITIAL AND ls_par-matnr IS INITIAL AND lr_vkorg IS INITIAL AND lr_crssku IS INITIAL AND lr_vbeln IS INITIAL.
        raise_busi( 'Select materials, a plant, a sales organisation, a CRSSKU or an invoice number' ).
      ENDIF.
      TRY.
          lt_mgn = NEW zcl_mm_dash_margin( is_par = ls_par it_vkorg = lr_vkorg it_vtweg = lr_vtweg it_crssku = lr_crssku it_vbeln = lr_vbeln )->run( ).
        CATCH cx_root INTO DATA(lx4).
          raise_busi( |Margin analysis failed: { lx4->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_mgn CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF ls_par-werks IS INITIAL AND iv_entity_set_name <> 'DashSalesSet'.
      raise_busi( 'Select at least one plant' ).
    ENDIF.
    IF iv_entity_set_name = 'DashPvmSet'.
      TRY.
          lt_pvm = NEW zcl_sales_pvm_bridge( ls_par )->run( ).
        CATCH cx_root INTO DATA(lx3).
          raise_busi( |PVM bridge failed: { lx3->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_pvm CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    IF iv_entity_set_name = 'DashSalesSet'.
      DATA: lr_skorg TYPE zcl_mm_dash_sales=>ty_r_vkorg,
            lr_stweg TYPE zcl_mm_dash_sales=>ty_r_vtweg,
            lr_svbeln TYPE zcl_mm_dash_sales=>ty_r_vbeln,
            lv_sgrain TYPE string.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_sf).
        CHECK lines( ls_sf-select_options ) > 0.
        DATA(lv_sp) = to_upper( CONV string( ls_sf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_sp WITH ''.
        CASE lv_sp.
          WHEN 'VKORG'. lr_skorg = CORRESPONDING #( ls_sf-select_options ).
          WHEN 'VTWEG'. lr_stweg = CORRESPONDING #( ls_sf-select_options ).
          WHEN 'VBELN'. lr_svbeln = CORRESPONDING #( ls_sf-select_options ).
          WHEN 'GRAIN'. lv_sgrain = to_upper( CONV string( ls_sf-select_options[ 1 ]-low ) ).
        ENDCASE.
      ENDLOOP.
      LOOP AT lr_svbeln ASSIGNING FIELD-SYMBOL(<sv>).
        <sv>-low = |{ <sv>-low ALPHA = IN }|.
        IF <sv>-high IS NOT INITIAL. <sv>-high = |{ <sv>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      TRY.
          lt_sal = NEW zcl_mm_dash_sales( is_par = ls_par it_vkorg = lr_skorg it_vtweg = lr_stweg it_vbeln = lr_svbeln iv_invoices = xsdbool( lv_sgrain = 'I' ) )->run( ).
        CATCH cx_root INTO DATA(lx2).
          raise_busi( |Sales view failed: { lx2->get_text( ) }| ).
      ENDTRY.
      copy_data_to_ref( EXPORTING is_data = lt_sal CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
    DATA(lv_grain) = ``.
    LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_gf).
      IF to_upper( CONV string( ls_gf-property ) ) = 'GRAIN' AND lines( ls_gf-select_options ) > 0. lv_grain = to_upper( CONV string( ls_gf-select_options[ 1 ]-low ) ). ENDIF.
    ENDLOOP.
    TRY.
        lt_mis = NEW zcl_mm_dash_mis( is_par = ls_par iv_detail = xsdbool( lv_grain = 'F' ) )->run( ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |MIS dashboard failed: { lx->get_text( ) }| ).
    ENDTRY.
    copy_data_to_ref( EXPORTING is_data = lt_mis CHANGING cr_data = er_entityset ).
  ENDMETHOD.


  METHOD /iwbep/if_mgw_appl_srv_runtime~get_expanded_entityset.
    DATA: lt_lines  TYPE zmm_bom_tt_costline,
          lt_opts   TYPE zmm_bom_tt_rateopt,
          lt_exp    TYPE tt_costline_exp,
          lt_opts_s TYPE SORTED TABLE OF zmm_cost_bom_s_rateopt
                         WITH NON-UNIQUE KEY seqnr hwerks headmat.

    " any other set: standard behaviour
    IF iv_entity_set_name <> 'CostLineSet'.
      super->/iwbep/if_mgw_appl_srv_runtime~get_expanded_entityset(
        EXPORTING
          iv_entity_name           = iv_entity_name
          iv_entity_set_name       = iv_entity_set_name
          iv_source_name           = iv_source_name
          it_filter_select_options = it_filter_select_options
          is_paging                = is_paging
          it_key_tab               = it_key_tab
          it_navigation_path       = it_navigation_path
          it_order                 = it_order
          iv_filter_string         = iv_filter_string
          iv_search_string         = iv_search_string
          io_tech_request_context  = io_tech_request_context
        IMPORTING
          er_entityset             = er_entityset
          es_response_context      = es_response_context ).
      RETURN.
    ENDIF.

    TRY.
        DATA(ls_par) = build_params( it_filter = it_filter_select_options
                                     iv_mode   = 'B' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_costing( IMPORTING et_lines = lt_lines
                                       et_opts  = lt_opts ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.

    " attach the options to their line (grouped once, not a scan per line)
    INSERT LINES OF lt_opts INTO TABLE lt_opts_s.

    LOOP AT lt_lines INTO DATA(ls_l).
      APPEND INITIAL LINE TO lt_exp ASSIGNING FIELD-SYMBOL(<e>).
      MOVE-CORRESPONDING ls_l TO <e>.
      LOOP AT lt_opts_s INTO DATA(ls_o)
           WHERE seqnr   = ls_l-seqnr
             AND hwerks  = ls_l-hwerks
             AND headmat = ls_l-headmat.
        APPEND ls_o TO <e>-rateoptions.
      ENDLOOP.
    ENDLOOP.

    copy_data_to_ref( EXPORTING is_data = lt_exp
                      CHANGING  cr_data = er_entityset ).
  ENDMETHOD.


  METHOD activitycostset_get_entityset.
    DATA: ls_par TYPE zcl_mm_bom_cost_act=>ty_par,
          lv_p   TYPE string,
          lv_low TYPE string.

    ls_par-date = sy-datum.
    LOOP AT it_filter_select_options INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      lv_p = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      lv_low = ls_f-select_options[ 1 ]-low.
      CASE lv_p.
        WHEN 'MATNR'.    ls_par-matnr = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.    ls_par-werks = CORRESPONDING #( ls_f-select_options ).
        WHEN 'POPER'.    ls_par-poper = CORRESPONDING #( ls_f-select_options ).
        WHEN 'LSTAR'.    ls_par-lstar = CORRESPONDING #( ls_f-select_options ).
        WHEN 'GJAHR'.    ls_par-gjahr = lv_low.
        WHEN 'VERSN'.    ls_par-versn = lv_low.
        WHEN 'ASOFDATE'. ls_par-date  = lv_low.
      ENDCASE.
    ENDLOOP.

    LOOP AT ls_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
      IF <m>-high IS NOT INITIAL.
        <m>-high = |{ <m>-high ALPHA = IN }|.
      ENDIF.
    ENDLOOP.

    " never read the activity data of every material in every plant
    IF ls_par-matnr IS INITIAL AND ls_par-werks IS INITIAL.
      raise_busi( 'Material or plant is required' ).
    ENDIF.

    TRY.
        DATA(lo_act) = NEW zcl_mm_bom_cost_act( NEW zcl_mm_bom_cost_util( ) ).
        et_entityset = lo_act->read( ls_par ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Activity costs failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD baseprcdetset_get_entityset.
    DATA: lv_matnr     TYPE matnr,
          lv_bukrs     TYPE bukrs,
          lv_land1     TYPE land1,
          lv_hist_from TYPE dats,
          lv_hist_to   TYPE dats,
          lv_basis     TYPE string.

    DATA(lt_f) =
      io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string(
        WHEN lines( ls_f-select_options ) > 0
        THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'MATNR'.
          CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
            EXPORTING
              input  = lv_low
            IMPORTING
              output = lv_matnr
            EXCEPTIONS
              OTHERS = 1.
        WHEN 'BUKRS'.                   lv_bukrs     = lv_low.
        WHEN 'LAND1'.                   lv_land1     = lv_low.
        WHEN 'HISTFROM' OR 'HIST_FROM'. lv_hist_from = lv_low.
        WHEN 'HISTTO'   OR 'HIST_TO'.   lv_hist_to   = lv_low.
        WHEN 'BASIS'.                   lv_basis     = to_upper( lv_low ).
      ENDCASE.
    ENDLOOP.

    IF lv_matnr IS INITIAL OR lv_bukrs IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'Matnr and Bukrs are required'.
    ENDIF.

    IF lv_hist_from IS INITIAL. lv_hist_from = |{ sy-datum(4) - 1 }0401|. ENDIF.
    IF lv_hist_to   IS INITIAL. lv_hist_to   = sy-datum. ENDIF.

    "Read PO item detail from ZI_BASPRC_ITEM
    TYPES: BEGIN OF ty_det,
             purchaseorder       TYPE ebeln,
             purchaseorderitem   TYPE ebelp,
             podate              TYPE dats,
             grdate              TYPE dats,
             vendor              TYPE lifnr,
             companycode         TYPE bukrs,
             plant               TYPE werks_d,
             country             TYPE land1,
             material            TYPE matnr,
             materialdescription TYPE maktx,
             baseunit            TYPE meins,
             qtybase             TYPE p LENGTH 15 DECIMALS 3,
             doccurrency         TYPE waers,
             valuedoc            TYPE p LENGTH 16 DECIMALS 2,
             localcurrency       TYPE waers,
             valuelocal          TYPE p LENGTH 16 DECIMALS 2,
             valuegroup          TYPE p LENGTH 16 DECIMALS 2,
           END OF ty_det.
    DATA lt_det TYPE STANDARD TABLE OF ty_det.
    DATA ls_det TYPE ty_det.

    IF lv_basis = 'MIRO'.
      "(07.12.2026) weighted average on the INVOICED quantity and amount (MIRO, EKBE VGABE 2, debit plus / credit minus)
    SELECT
        purchaseorder,
        purchaseorderitem,
        podate,
        grdate,
        vendor,
        companycode,
        plant,
        country,
        material,
        materialdescription,
        baseunit,
        qtybase,
        doccurrency,
        valuedoc,
        localcurrency,
        valuelocal,
        valuegroup
      FROM zi_basprc_ir_grp
      WHERE material    = @lv_matnr
        AND companycode = @lv_bukrs
        AND grdate BETWEEN @lv_hist_from AND @lv_hist_to   "(04.12.2026) goods receipt posting date, not the PO creation date
        AND qtybase <> 0                              "(07.12.2026) invoice lines: a credit memo is a negative line
      ORDER BY grdate DESCENDING
      INTO CORRESPONDING FIELDS OF TABLE @lt_det.
    ELSE.
    SELECT
        purchaseorder,
        purchaseorderitem,
        podate,
        grdate,
        vendor,
        companycode,
        plant,
        country,
        material,
        materialdescription,
        baseunit,
        qtybase,
        doccurrency,
        valuedoc,
        localcurrency,
        valuelocal,
        valuegroup
      FROM zi_basprc_item_grp
      WHERE material    = @lv_matnr
        AND companycode = @lv_bukrs
        AND grdate BETWEEN @lv_hist_from AND @lv_hist_to   "(04.12.2026) goods receipt posting date, not the PO creation date
        AND qtybase <> 0                              "(04.12.2026) GR documents: a reversal (102) is a negative line
      ORDER BY grdate DESCENDING
      INTO CORRESPONDING FIELDS OF TABLE @lt_det.
    ENDIF.

    "Vendor names (LFA1-NAME1) for the breakup, 27.11.2026
    IF lt_det IS NOT INITIAL.
      SELECT lifnr, name1 FROM lfa1 FOR ALL ENTRIES IN @lt_det WHERE lifnr = @lt_det-vendor INTO TABLE @DATA(lt_vname).
      SORT lt_vname BY lifnr.
    ENDIF.

    "Build detail rows
    DATA lv_rowid      TYPE i.
    DATA ls_out        TYPE zbom_s_basprc_dtl.
    DATA lv_tot_qty    TYPE p LENGTH 15 DECIMALS 3.
    DATA lv_tot_local  TYPE p LENGTH 16 DECIMALS 2.
    DATA lv_tot_group  TYPE p LENGTH 16 DECIMALS 2.

    LOOP AT lt_det INTO ls_det.
      lv_rowid = lv_rowid + 1.
      CLEAR ls_out.
      ls_out-rowid      = lv_rowid.
      ls_out-matnr      = lv_matnr.
      ls_out-bukrs      = lv_bukrs.
      ls_out-land1      = lv_land1.
      ls_out-ebeln      = ls_det-purchaseorder.
      ls_out-ebelp      = ls_det-purchaseorderitem.
      ls_out-podate     = ls_det-grdate.   "(04.12.2026) the date field now carries the GR posting date (the PO date no longer drives the window)
      ls_out-vendor     = ls_det-vendor.
      READ TABLE lt_vname INTO DATA(ls_vname) WITH KEY lifnr = ls_det-vendor BINARY SEARCH.
      IF sy-subrc = 0. ls_out-vendname = ls_vname-name1. ENDIF.
      ls_out-plant      = ls_det-plant.
      ls_out-matdesc    = ls_det-materialdescription.
      ls_out-baseunit   = ls_det-baseunit.
      ls_out-qtybase    = ls_det-qtybase.
      ls_out-doccurr    = ls_det-doccurrency.
      ls_out-valuedoc   = ls_det-valuedoc.
      ls_out-localcurr  = ls_det-localcurrency.
      ls_out-valuelocal = ls_det-valuelocal.
      ls_out-valuegroup = ls_det-valuegroup.
      ls_out-rowtype    = 'D'.    "Detail row
      APPEND ls_out TO et_entityset.

      "Accumulate for summary
      lv_tot_qty   = lv_tot_qty   + ls_det-qtybase.
      lv_tot_local = lv_tot_local + ls_det-valuelocal.
      lv_tot_group = lv_tot_group + ls_det-valuegroup.
    ENDLOOP.

    "Append summary row — weighted average
    IF lv_tot_qty > 0.
      lv_rowid = lv_rowid + 1.
      CLEAR ls_out.
      ls_out-rowid       = lv_rowid.
      ls_out-matnr       = lv_matnr.
      ls_out-bukrs       = lv_bukrs.
      ls_out-land1       = lv_land1.
      ls_out-qtybase     = lv_tot_qty.
      ls_out-valuelocal  = lv_tot_local.
      ls_out-valuegroup  = lv_tot_group.
      ls_out-wtdavglocal = lv_tot_local / lv_tot_qty.
      ls_out-wtdavggroup = lv_tot_group / lv_tot_qty.
      ls_out-rowtype     = 'S'.   "Summary row
      APPEND ls_out TO et_entityset.
    ENDIF.

    /iwbep/cl_mgw_data_util=>paging(
      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD budcompnset_get_entityset.
    DATA(lt_f) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA: ls_par  TYPE zif_mm_bom_cost_types=>ty_params,
          lt_land TYPE RANGE OF land1.

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string( WHEN lines( ls_f-select_options ) > 0
                                  THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'MATNR'.    ls_par-matnr     = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.    ls_par-werks     = CORRESPONDING #( ls_f-select_options ).
        WHEN 'BUDGETYR'. ls_par-budget_yr = lv_low.
        WHEN 'LAND1'.    lt_land          = CORRESPONDING #( ls_f-select_options ).
      ENDCASE.
    ENDLOOP.

    LOOP AT ls_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
    ENDLOOP.

    SELECT matnr, werks, gjahr, valid_from, valid_to, land1, ayu_cos, category, maktx,
           meins, epein, waers, basic, assesable_value_p, assesable_value_amt,
           basic_customs_p, basic_customs_amt, eic_p, eic_amt, pal_p, pal_amt,
           l_imp_cess_p, l_imp_cess_amt, l_nbt_4p01_p, l_nbt_4p01_amt,
           vat_p, vat_amt, freight, cf_charges, landed, b_rate, b_uom, b_qty,
           contingency, freight_amt, imp_duty_dubai_p, imp_duty_dubai_amt,
           dubai_freight, dubai_clr_chrg, erdat, ernam, discount,
           regular_duty_p, regular_duty_amt, supplimentary_duty_p, supplimentary_duty_amt,
           adv_income_tax_p, adv_income_tax_amt, atv_base_p, atv_base_amt,
           global_tax_p, global_tax_amt, loading_p, atv_actual_p, preshipment_inspect,
           cf_charges_p, entry_tax, others_clearing_chgs, ins, oth_chgs, oth_chgs_val, oth_exp
      FROM zcomponent_n
      WHERE matnr IN @ls_par-matnr
        AND werks IN @ls_par-werks
        AND gjahr  = @ls_par-budget_yr
        AND land1  IN @lt_land
      ORDER BY matnr, werks, land1, ayu_cos
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).
  ENDMETHOD.


  METHOD budcompset_get_entityset.
    " Filterable: Matnr (range), Werks (range), Gjahr, MtartFilter
    DATA(lt_f) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA ls_par TYPE zif_mm_bom_cost_types=>ty_params.

    " Reuse build_params for MATNR/WERKS/GJAHR extraction
    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string( WHEN lines( ls_f-select_options ) > 0
                                  THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'MATNR'.    ls_par-matnr      = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.    ls_par-werks      = CORRESPONDING #( ls_f-select_options ).
        WHEN 'BUDGETYR'. ls_par-budget_yr  = lv_low.
      ENDCASE.
    ENDLOOP.

    " Alpha-convert matnr
    LOOP AT ls_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
    ENDLOOP.

    " Build dynamic WHERE — matnr IN range, werks IN range, gjahr = budget_yr
    SELECT matnr, werks, gjahr, valid_from, valid_to, category, maktx,
           meins, epein, waers, basic, discount_p, discount_amt, discount_basic,
           excise_p, excise_amt, excise_fix, cess_p, cess_amt, hscess_p, hscess_amt,
           tax_p, tax_amt, vat_p, vat_amt, frg_amt,
           igst_rate, igst_amount, cgst_rate, cgst_amount,
           sgst_utgst_rate, sgst_utgst_amount,
           freight, landed, total, stat, budqty, buduom, cenvat,
           contingency, erdat, ernam
      FROM zcomponent
      WHERE matnr IN @ls_par-matnr
        AND werks IN @ls_par-werks
        AND gjahr  = @ls_par-budget_yr
      ORDER BY matnr, werks
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

    " Paging
    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).
  ENDMETHOD.


  METHOD budgetapproveset_create_entity.
    DATA ls_in TYPE zmm_s_bud_approve.

    io_data_provider->read_entry_data( IMPORTING es_data = ls_in ).

    TRY.
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        DATA(ls_res) = lo_cost->approve(
                         iv_app_user = ls_in-app_user
                         iv_gjahr    = ls_in-gjahr
                         iv_version  = ls_in-version
                         iv_remarks  = CONV #( ls_in-remarks1 ) ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    MOVE-CORRESPONDING ls_in TO er_entity.
    er_entity-status   = ls_res-status.
    er_entity-approved = ls_res-approved.
    er_entity-msg_txt  = ls_res-msg_txt.
  ENDMETHOD.


  METHOD budgetchkset_get_entityset.
    DATA lt_chk TYPE zif_mm_budget_types=>ty_fg_bom_t.

    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).

    TRY.
        DATA(ls_sel) = zcl_mm_budget_odata=>to_sel( lt_filter ).
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        lt_chk = lo_cost->run_check(
                   is_sel      = ls_sel
                   iv_app_user = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'APP_USER' ) ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    LOOP AT lt_chk ASSIGNING FIELD-SYMBOL(<c>).
      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<e>).
      MOVE-CORRESPONDING <c> TO <e>.
      <e>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.


  METHOD budgetinitset_create_entity.
    DATA ls_in TYPE zmm_s_bud_init.

    io_data_provider->read_entry_data( IMPORTING es_data = ls_in ).

    TRY.
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        DATA(ls_res) = lo_cost->initiate(
                         iv_app_user = ls_in-app_user
                         iv_run_ids  = ls_in-run_ids
                         iv_remarks  = CONV #( ls_in-remarks )
                         iv_excl_div = xsdbool( ls_in-excl_div = 'X' ) ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    MOVE-CORRESPONDING ls_in TO er_entity.
    er_entity-gjahr     = ls_res-gjahr.
    er_entity-monat     = ls_res-monat.
    er_entity-version   = ls_res-version.
    er_entity-status    = ls_res-status.
    er_entity-saved_sum = ls_res-saved_sum.
    er_entity-saved_det = ls_res-saved_det.
    er_entity-msg_txt   = ls_res-msg_txt.
  ENDMETHOD.


  METHOD budgetpenddetset_get_entityset.
    DATA: lv_gjahr   TYPE gjahr,
          lv_version TYPE zcostversion.

    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).

    lv_gjahr   = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'GJAHR' ).
    lv_version = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'VERSION' ).

    TRY.
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        DATA(lt_det) = lo_cost->get_pending_det(
                         iv_app_user = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'APP_USER' )
                         iv_gjahr    = lv_gjahr
                         iv_version  = lv_version ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    LOOP AT lt_det ASSIGNING FIELD-SYMBOL(<d>).
      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<e>).
      MOVE-CORRESPONDING <d> TO <e>.
      <e>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.


  METHOD budgetpendset_get_entityset.
    DATA: lv_gjahr   TYPE gjahr,
          lv_version TYPE zcostversion.

    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).

    lv_gjahr   = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'GJAHR' ).
    lv_version = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'VERSION' ).

    TRY.
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        DATA(lt_sum) = lo_cost->get_pending(
                         iv_app_user = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'APP_USER' )
                         iv_gjahr    = lv_gjahr
                         iv_version  = lv_version ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    LOOP AT lt_sum ASSIGNING FIELD-SYMBOL(<s>).
      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<e>).
      MOVE-CORRESPONDING <s> TO <e>.
      <e>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.


  METHOD budgetsplitset_get_entityset.
    DATA: lt_split TYPE zif_mm_budget_types=>ty_split_t,
          lt_msg   TYPE zcl_mm_budget_cost=>ty_msg_t.

    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).

    TRY.
        DATA(ls_sel) = zcl_mm_budget_odata=>to_sel( lt_filter ).
        IF ls_sel-matnr IS INITIAL.
*        RAISE EXCEPTION TYPE zcx_mm_budget
*          EXPORTING iv_text = |The split needs one finished good (Matnr).|.
        ENDIF.
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        lo_cost->run(
          EXPORTING is_sel      = ls_sel
                    iv_app_user = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'APP_USER' )
                    iv_store    = abap_false
          IMPORTING et_split    = lt_split
                    et_messages = lt_msg ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    LOOP AT lt_split ASSIGNING FIELD-SYMBOL(<s>).
      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<e>).
      MOVE-CORRESPONDING <s> TO <e>.
      <e>-matnr = <s>-matnr_fg.      " the app filters with Matnr, the split row carries MATNR_FG
      <e>-rowid = sy-tabix.
    ENDLOOP.

    zcl_mm_budget_odata=>add_messages( io_container = mo_context->get_message_container( )
                                       it_msg       = lt_msg ).
  ENDMETHOD.


  METHOD budgetsumset_get_entityset.
    DATA: lt_summ TYPE zif_mm_budget_types=>ty_summ_t,
          lt_msg  TYPE zcl_mm_budget_cost=>ty_msg_t,
          lv_run  TYPE zmm_budrun-runid.

    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).

    TRY.
        DATA(ls_sel) = zcl_mm_budget_odata=>to_sel( lt_filter ).
        DATA(lo_cost) = NEW zcl_mm_budget_cost( ).
        lo_cost->run(
          EXPORTING is_sel      = ls_sel
                    iv_app_user = zcl_mm_budget_odata=>single( it_filter = lt_filter iv_property = 'APP_USER' )
                    iv_store    = abap_true
          IMPORTING et_summ     = lt_summ
                    ev_run_id   = lv_run
                    et_messages = lt_msg ).
      CATCH zcx_mm_budget INTO DATA(lx).
        zcl_mm_budget_odata=>raise( lx ).
    ENDTRY.

    LOOP AT lt_summ ASSIGNING FIELD-SYMBOL(<s>).
      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<e>).
      MOVE-CORRESPONDING <s> TO <e>.
      <e>-rowid  = sy-tabix.
      <e>-run_id = lv_run.
    ENDLOOP.

    zcl_mm_budget_odata=>add_messages( io_container = mo_context->get_message_container( )
                                       it_msg       = lt_msg ).
  ENDMETHOD.


  METHOD budhistset_get_entityset.
    DATA: lv_land1     TYPE land1,
          lv_gjahr     TYPE gjahr,
          lv_hist_from TYPE dats,
          lv_hist_to   TYPE dats,
          lv_mtart     TYPE mtart,
          lv_cat_a     TYPE p LENGTH 15 DECIMALS 2,
          lv_cat_b     TYPE p LENGTH 15 DECIMALS 2,
          lv_bukrs     TYPE bukrs.

    DATA(lt_f) =
      io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string(
        WHEN lines( ls_f-select_options ) > 0
        THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'LAND1'.    lv_land1     = lv_low.
        WHEN 'GJAHR'.    lv_gjahr     = lv_low.
        WHEN 'BUKRS'.    lv_bukrs     = lv_low.    "← add
        WHEN 'HIST_FROM'. lv_hist_from = lv_low.
        WHEN 'HIST_TO'.   lv_hist_to   = lv_low.
        WHEN 'CAT_A_FROM'. lv_cat_a     = lv_low.
        WHEN 'CAT_B_FROM'. lv_cat_b     = lv_low.
        WHEN 'MTART'.       lv_mtart     = lv_low.
      ENDCASE.
    ENDLOOP.

    IF lv_land1 IS INITIAL OR lv_gjahr IS INITIAL
       OR lv_hist_from IS INITIAL OR lv_hist_to IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited =
                              'Land1, Gjahr, HistFrom and HistTo filters are required'.
    ENDIF.

    TRY.
        DATA(ls_sel) = VALUE zcl_bom_rate_deriv=>ty_sel(
          land1       = lv_land1
          gjahr       = lv_gjahr
          bukrs       = lv_bukrs            "← add
          mtart       = lv_mtart
          hist_from   = lv_hist_from
          hist_to     = lv_hist_to
          cat_a_from  = COND #( WHEN lv_cat_a > 0 THEN lv_cat_a ELSE 8000000 )
          cat_b_from  = COND #( WHEN lv_cat_b > 0 THEN lv_cat_b ELSE 4000000 )
          thresh_curr = 'INR' ).

        DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
          is_sel  = ls_sel
          io_util = NEW zcl_mm_bom_cost_util( ) ).

        lo_deriv->load_history( IMPORTING et_hist = et_entityset ).

*    CATCH zcx_bom_cost INTO DATA(lx).
*      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
*        EXPORTING
*          textid            = /iwbep/cx_mgw_busi_exception=>business_error
*          message_unlimited = lx->get_text( ).
    ENDTRY.

    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging(
      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD budrateactionset_create_entity.
    DATA ls_in TYPE zbom_s_bud_action.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_in ).

    TRY.
        DATA(ls_result) = zcl_bom_bud_approval=>execute( ls_in ).

        er_entity-action     = ls_in-action.
        er_entity-gjahr      = ls_in-gjahr.
        er_entity-land1      = ls_in-land1.
        er_entity-rows_acted = ls_result-rows_acted.
        er_entity-message    = ls_result-message.

      CATCH cx_root INTO DATA(lx).
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid            = /iwbep/cx_mgw_busi_exception=>business_error
            message_unlimited = lx->get_text( ).
    ENDTRY.
  ENDMETHOD.


  METHOD budrateset_get_entityset.
    DATA: lv_gjahr  TYPE gjahr,
          lv_land1  TYPE land1,
          lv_status TYPE c LENGTH 1,
          lt_matnr  TYPE zif_mm_bom_cost_types=>ty_r_matnr,
          lt_werks  TYPE zif_mm_bom_cost_types=>ty_r_werks.

    DATA(lt_f) =
      io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string(
        WHEN lines( ls_f-select_options ) > 0
        THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'GJAHR'.      lv_gjahr = lv_low.
        WHEN 'LAND1'.      lv_land1 = lv_low.
        WHEN 'APPR_STATUS'. lv_status = lv_low.
        WHEN 'MATNR'.
          lt_matnr = CORRESPONDING #( ls_f-select_options ).
          LOOP AT lt_matnr ASSIGNING FIELD-SYMBOL(<m>).
            CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
              EXPORTING
                input  = <m>-low
              IMPORTING
                output = <m>-low
              EXCEPTIONS
                OTHERS = 1.
          ENDLOOP.
        WHEN 'WERKS'.
          lt_werks = CORRESPONDING #( ls_f-select_options ).
      ENDCASE.
    ENDLOOP.

    IF lt_matnr IS INITIAL.
      APPEND VALUE #( sign = 'I' option = 'NE' low = '' ) TO lt_matnr.
    ENDIF.
    IF lt_werks IS INITIAL.
      APPEND VALUE #( sign = 'I' option = 'NE' low = '' ) TO lt_werks.
    ENDIF.

    SELECT *
      FROM zbom_bud_rate
      WHERE gjahr       = @lv_gjahr
        AND land1       = @lv_land1
        AND matnr IN @lt_matnr
        AND werks IN @lt_werks
        AND appr_status = @lv_status
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<r>).
      CALL FUNCTION 'CONVERSION_EXIT_MATN1_OUTPUT'
        EXPORTING
          input  = <r>-matnr
        IMPORTING
          output = <r>-matnr
        EXCEPTIONS
          OTHERS = 1.
    ENDLOOP.

    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging(
      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD budrateset_update_entity.
    DATA ls_in TYPE zbom_bud_rate.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_in ).

    CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
      EXPORTING
        input  = ls_in-matnr
      IMPORTING
        output = ls_in-matnr
      EXCEPTIONS
        OTHERS = 1.

    SELECT SINGLE * FROM zbom_bud_rate
      WHERE gjahr      = @ls_in-gjahr
        AND land1      = @ls_in-land1
        AND matnr      = @ls_in-matnr
        AND werks      = @ls_in-werks
        AND valid_from = @ls_in-valid_from
      INTO @DATA(ls_db).

    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'Rate record not found'.
    ENDIF.

    IF ls_db-appr_status <> 'D' AND ls_db-appr_status <> 'V'.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'Only Draft (D) or Revised (V) rates may be edited'.
    ENDIF.

    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
      is_sel  = VALUE #( land1 = ls_db-land1 )
      io_util = lo_util ).

    DATA lv_base_rate     TYPE zcl_bom_rate_deriv=>ty_rate.
    DATA lv_adj_value     TYPE zcl_bom_rate_deriv=>ty_rate.
    DATA lv_override_rate TYPE zcl_bom_rate_deriv=>ty_rate.
    DATA ls_db_s          TYPE zbom_bud_rate.

    IF ls_in-adj_type IS NOT INITIAL AND ls_in-adj_type <> 'N'.
      TRY.
          lv_base_rate = ls_db-derived_rate.
          lv_adj_value = ls_in-adj_value.
          ls_db-adj_type    = ls_in-adj_type.
          ls_db-adj_value   = ls_in-adj_value.
          ls_db-final_basic = lo_deriv->apply_adjustment(
            iv_base_rate = lv_base_rate
            iv_adj_type  = ls_in-adj_type
            iv_adj_value = lv_adj_value ).
        CATCH cx_root INTO DATA(lx_adj).
          RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
            EXPORTING
              textid            = /iwbep/cx_mgw_busi_exception=>business_error
              message_unlimited = lx_adj->get_text( ).
      ENDTRY.
    ENDIF.

    IF ls_in-override_rate > 0.
      TRY.
          lv_override_rate = ls_in-override_rate.
          MOVE-CORRESPONDING ls_db TO ls_db_s.

          CALL METHOD lo_deriv->apply_override
            EXPORTING
              iv_override_rate = lv_override_rate
              iv_override_rsn  = ls_in-override_rsn
            CHANGING
              cs_rate          = ls_db_s.

          MOVE-CORRESPONDING ls_db_s TO ls_db.
        CATCH cx_root INTO DATA(lx_ov).
          RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
            EXPORTING
              textid            = /iwbep/cx_mgw_busi_exception=>business_error
              message_unlimited = lx_ov->get_text( ).
      ENDTRY.
    ENDIF.

    ls_db-landed_rate = ls_db-final_basic + ls_db-frt_total.
    ls_db-changed_by  = sy-uname.
    ls_db-changed_on  = sy-datum.
    ls_db-changed_tm  = sy-uzeit.

    UPDATE zbom_bud_rate FROM @ls_db.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'DB update failed'.
    ENDIF.

    CALL FUNCTION 'CONVERSION_EXIT_MATN1_OUTPUT'
      EXPORTING
        input  = ls_db-matnr
      IMPORTING
        output = ls_db-matnr
      EXCEPTIONS
        OTHERS = 1.

    MOVE-CORRESPONDING ls_db TO er_entity.
  ENDMETHOD.


  METHOD budratesrcdtlset_get_entityset.
    DATA: lv_matnr     TYPE matnr,
          lv_bukrs     TYPE bukrs,
          lv_land1     TYPE land1,
          lv_hist_from TYPE dats,
          lv_hist_to   TYPE dats.

    DATA(lt_f) =
      io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string(
        WHEN lines( ls_f-select_options ) > 0
        THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'MATNR'.
          CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
            EXPORTING
              input  = lv_low
            IMPORTING
              output = lv_matnr
            EXCEPTIONS
              OTHERS = 1.
        WHEN 'BUKRS'.                   lv_bukrs     = lv_low.
        WHEN 'LAND1'.                   lv_land1     = lv_low.
        WHEN 'HISTFROM' OR 'HIST_FROM'. lv_hist_from = lv_low.
        WHEN 'HISTTO'   OR 'HIST_TO'.   lv_hist_to   = lv_low.
      ENDCASE.
    ENDLOOP.

    IF lv_matnr IS INITIAL OR lv_bukrs IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'Matnr and Bukrs are required'.
    ENDIF.

    IF lv_hist_from IS INITIAL.
      DATA(lv_yr) = sy-datum(4) - 1.
      lv_hist_from = |{ lv_yr }0401|.
    ENDIF.
    IF lv_hist_to IS INITIAL.
      lv_hist_to = sy-datum.
    ENDIF.

    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
      is_sel  = VALUE zcl_bom_rate_deriv=>ty_sel(
                  land1     = lv_land1
                  bukrs     = lv_bukrs
                  hist_from = lv_hist_from
                  hist_to   = lv_hist_to )
      io_util = lo_util ).

    DATA lv_rowid    TYPE i.
    DATA ls_out      TYPE zbom_s_bud_srcdtl.
    DATA ls_rate_row TYPE zbom_bud_rate.

    DATA lt_sources TYPE TABLE OF char10.
    APPEND 'CONTRACT'  TO lt_sources.
    APPEND 'INFOREC'   TO lt_sources.
    APPEND 'BASEPRICE' TO lt_sources.

    LOOP AT lt_sources INTO DATA(lv_src).

      "Get rate using WKURS-based conversion
      DATA(ls_rate) = lo_deriv->get_rate_by_source(
        iv_matnr  = lv_matnr
        iv_bukrs  = lv_bukrs
        iv_land1  = lv_land1
        iv_source = lv_src ).

      IF ls_rate-rate_pc = 0. CONTINUE. ENDIF.

      "Prepare rate row for attach_freight
      CLEAR ls_rate_row.
      ls_rate_row-matnr       = lv_matnr.
      ls_rate_row-final_basic = ls_rate-rate_pc.
      ls_rate_row-final_curr  = lo_util->mv_group_curr.

      "Attach material-level freight
      "attach_freight resolves plants via ms_sel_int-bukrs internally
      CALL METHOD lo_deriv->attach_freight
        EXPORTING
          iv_matnr    = lv_matnr
          iv_werks    = space
          iv_rate_src = lv_src "ls_rate-rate_src
        CHANGING
          cs_rate     = ls_rate_row.

      "Build output row
      lv_rowid = lv_rowid + 1.
      CLEAR ls_out.
      ls_out-rowid       = lv_rowid.
      ls_out-matnr       = lv_matnr.
      ls_out-bukrs       = lv_bukrs.
      ls_out-land1       = lv_land1.
      ls_out-rate_src    = ls_rate-rate_src.
      ls_out-vendor      = ls_rate-vendor.
      ls_out-vendname    = ls_rate-vendname.
      ls_out-cond_type   = ls_rate-cond_type.
      ls_out-valid_from  = ls_rate-valid_from.
      ls_out-valid_to    = ls_rate-valid_to.
      ls_out-rate        = ls_rate-rate.
      ls_out-currency    = ls_rate-currency.
      ls_out-price_unit  = ls_rate-price_unit.
      ls_out-cond_unit   = ls_rate-cond_unit.
      ls_out-rate_pc     = ls_rate-rate_pc.
      ls_out-frt_cond1   = ls_rate_row-frt_cond1.
      ls_out-frt_rate1   = ls_rate_row-frt_rate1.
      ls_out-frt_cond2   = ls_rate_row-frt_cond2.
      ls_out-frt_rate2   = ls_rate_row-frt_rate2.
      ls_out-frt_cond3   = ls_rate_row-frt_cond3.
      ls_out-frt_rate3   = ls_rate_row-frt_rate3.
      ls_out-frt_cond4   = ls_rate_row-frt_cond4.
      ls_out-frt_rate4   = ls_rate_row-frt_rate4.
      ls_out-frt_total   = ls_rate_row-frt_total.
      ls_out-frt_curr    = ls_rate_row-frt_curr.
      ls_out-landed_rate = ls_rate_row-landed_rate.
      ls_out-landed_curr = ls_rate_row-landed_curr.
      APPEND ls_out TO et_entityset.
    ENDLOOP.

    /iwbep/cl_mgw_data_util=>paging(
      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).


**METHOD budratesrcdtlset_get_entityset.
**  DATA: lv_matnr     TYPE matnr,
**        lv_bukrs     TYPE bukrs,
**        lv_land1     TYPE land1,
**        lv_hist_from TYPE dats,
**        lv_hist_to   TYPE dats.
**
**  DATA(lt_f) =
**    io_tech_request_context->get_filter( )->get_filter_select_options( ).
**
**  LOOP AT lt_f INTO DATA(ls_f).
**    DATA(lv_low) = COND string(
**      WHEN lines( ls_f-select_options ) > 0
**      THEN ls_f-select_options[ 1 ]-low ).
**    CASE ls_f-property.
**      WHEN 'MATNR'.
**        CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
**          EXPORTING
**            input  = lv_low
**          IMPORTING
**            output = lv_matnr
**          EXCEPTIONS
**            OTHERS = 1.
**      WHEN 'BUKRS'.                   lv_bukrs     = lv_low.
**      WHEN 'LAND1'.                   lv_land1     = lv_low.
**      WHEN 'HISTFROM' OR 'HIST_FROM'. lv_hist_from = lv_low.
**      WHEN 'HISTTO'   OR 'HIST_TO'.   lv_hist_to   = lv_low.
**    ENDCASE.
**  ENDLOOP.
**
**  IF lv_matnr IS INITIAL OR lv_bukrs IS INITIAL.
**    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
**      EXPORTING
**        textid            = /iwbep/cx_mgw_busi_exception=>business_error
**        message_unlimited = 'Matnr and Bukrs are required'.
**  ENDIF.
**
**  "Default hist dates if not provided
**  IF lv_hist_from IS INITIAL.
**    DATA(lv_yr) = sy-datum(4) - 1.
**    lv_hist_from = |{ lv_yr }0401|.
**  ENDIF.
**  IF lv_hist_to IS INITIAL.
**    lv_hist_to = sy-datum.
**  ENDIF.
**
**  DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
**  DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
**    is_sel  = VALUE zcl_bom_rate_deriv=>ty_sel(
**                land1     = lv_land1
**                bukrs     = lv_bukrs
**                hist_from = lv_hist_from
**                hist_to   = lv_hist_to )
**    io_util = lo_util ).
**
**  DATA lv_rowid TYPE i.
**  DATA ls_out   TYPE zbom_s_bud_srcdtl.
**
**  "We need a zbom_bud_rate work structure for attach_freight
**  "attach_freight uses CHANGING cs_rate TYPE zbom_bud_rate
**  DATA ls_rate_row TYPE zbom_bud_rate.
**
**  DATA lt_sources TYPE TABLE OF char10.
**  APPEND 'CONTRACT'  TO lt_sources.
**  APPEND 'INFOREC'   TO lt_sources.
**  APPEND 'BASEPRICE' TO lt_sources.
**
**  LOOP AT lt_sources INTO DATA(lv_src).
**
**    "Get rate for this source
**    DATA(ls_rate) = lo_deriv->get_rate_by_source(
**      iv_matnr  = lv_matnr
**      iv_bukrs  = lv_bukrs
**      iv_land1  = lv_land1
**      iv_source = lv_src ).
**
**    IF ls_rate-rate_pc = 0. CONTINUE. ENDIF.
**
**    "Prepare rate row for attach_freight
**    "attach_freight reads final_basic to compute landed_rate
**    CLEAR ls_rate_row.
**    ls_rate_row-matnr       = lv_matnr.
**    ls_rate_row-final_basic = ls_rate-rate_pc.
**    ls_rate_row-final_curr  = lo_util->mv_group_curr.
**
**    "Attach freight at material level (iv_werks = space)
**    "attach_freight will aggregate across all plants under ms_sel_int-bukrs
**    CALL METHOD lo_deriv->attach_freight
**      EXPORTING
**        iv_matnr    = lv_matnr
**        iv_werks    = space             "material level — all plants
**        iv_rate_src = lv_src "ls_rate-rate_src
**      CHANGING
**        cs_rate     = ls_rate_row.
**
**    "Build output row
**    lv_rowid = lv_rowid + 1.
**    CLEAR ls_out.
**    ls_out-rowid       = lv_rowid.
**    ls_out-matnr       = lv_matnr.
**    ls_out-bukrs       = lv_bukrs.
**    ls_out-land1       = lv_land1.
**    ls_out-rate_src    = ls_rate-rate_src.
**    ls_out-vendor      = ls_rate-vendor.
**    ls_out-vendname    = ls_rate-vendname.
**    ls_out-cond_type   = ls_rate-cond_type.
**    ls_out-valid_from  = ls_rate-valid_from.
**    ls_out-valid_to    = ls_rate-valid_to.
**    ls_out-rate        = ls_rate-rate.
**    ls_out-currency    = ls_rate-currency.
**    ls_out-price_unit  = ls_rate-price_unit.
**    ls_out-cond_unit   = ls_rate-cond_unit.
**    ls_out-rate_pc     = ls_rate-rate_pc.
**
**    "Freight from attach_freight result
**    ls_out-frt_cond1   = ls_rate_row-frt_cond1.
**    ls_out-frt_rate1   = ls_rate_row-frt_rate1.
**    ls_out-frt_cond2   = ls_rate_row-frt_cond2.
**    ls_out-frt_rate2   = ls_rate_row-frt_rate2.
**    ls_out-frt_cond3   = ls_rate_row-frt_cond3.
**    ls_out-frt_rate3   = ls_rate_row-frt_rate3.
**    ls_out-frt_cond4   = ls_rate_row-frt_cond4.
**    ls_out-frt_rate4   = ls_rate_row-frt_rate4.
**    ls_out-frt_total   = ls_rate_row-frt_total.
**    ls_out-frt_curr    = ls_rate_row-frt_curr.
**    ls_out-landed_rate = ls_rate_row-landed_rate.
**    ls_out-landed_curr = ls_rate_row-landed_curr.
**
**    APPEND ls_out TO et_entityset.
**  ENDLOOP.
**
**  /iwbep/cl_mgw_data_util=>paging(
**    EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
**ENDMETHOD.
  ENDMETHOD.


  METHOD budratesrcset_get_entityset.
    DATA: lv_matnr TYPE matnr,
          lv_bukrs TYPE bukrs,
          lv_werks TYPE werks_d,
          lv_land1 TYPE land1.

    DATA(lt_f) =
      io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string(
        WHEN lines( ls_f-select_options ) > 0
        THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'MATNR'.
          CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
            EXPORTING
              input  = lv_low
            IMPORTING
              output = lv_matnr
            EXCEPTIONS
              OTHERS = 1.
        WHEN 'BUKRS'. lv_bukrs = lv_low.
        WHEN 'WERKS'. lv_werks = lv_low.
        WHEN 'LAND1'. lv_land1 = lv_low.
      ENDCASE.
    ENDLOOP.

    IF lv_matnr IS INITIAL OR lv_bukrs IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'Matnr and Bukrs filters are required'.
    ENDIF.

    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
      is_sel  = VALUE #( land1 = lv_land1 )
      io_util = lo_util ).

    et_entityset = lo_deriv->get_rate_sources(
      iv_matnr = lv_matnr
      iv_bukrs  = lv_bukrs
      iv_werks  = lv_werks ).

    /iwbep/cl_mgw_data_util=>paging(
      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).

*  METHOD budratesrcset_get_entityset.
*    DATA: lv_matnr TYPE matnr,
*          lv_werks TYPE werks_d,
*          lv_land1 TYPE land1.
*
*    DATA(lt_f) =
*      io_tech_request_context->get_filter( )->get_filter_select_options( ).
*
*    LOOP AT lt_f INTO DATA(ls_f).
*      DATA(lv_low) = COND string(
*        WHEN lines( ls_f-select_options ) > 0
*        THEN ls_f-select_options[ 1 ]-low ).
*      CASE ls_f-property.
*        WHEN 'MATNR'.
*          CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
*            EXPORTING
*              input  = lv_low
*            IMPORTING
*              output = lv_matnr
*            EXCEPTIONS
*              OTHERS = 1.
*        WHEN 'WERKS'. lv_werks = lv_low.
*        WHEN 'LAND1'. lv_land1 = lv_low.
*      ENDCASE.
*    ENDLOOP.
*
*    IF lv_matnr IS INITIAL OR lv_werks IS INITIAL.
*      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
*        EXPORTING
*          textid            = /iwbep/cx_mgw_busi_exception=>business_error
*          message_unlimited = 'Matnr and Werks filters are required'.
*    ENDIF.
*
*    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
*    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
*      is_sel  = VALUE #( land1 = lv_land1 )
*      io_util = lo_util ).
*    et_entityset = lo_deriv->get_rate_sources(
*      iv_matnr = lv_matnr iv_werks = lv_werks ).
*
*    /iwbep/cl_mgw_data_util=>paging(
*      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
*  ENDMETHOD.
  ENDMETHOD.


  METHOD buduploadset_create_entity.

    " Read the posted flat entity
    DATA ls_in TYPE zbom_s_budupload.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_in ).

    DATA ls_result TYPE zbom_s_budupload.
    ls_result-table_type = ls_in-table_type.

    TRY.
        CASE ls_in-table_type.

            " ── Domestic upload ───────────────────────────────────────────
          WHEN 'DOM'.
            DATA lt_dom TYPE zbom_t_budcomp.

            " Deserialise JSON payload into internal table
            /ui2/cl_json=>deserialize(
              EXPORTING json = ls_in-payload
              CHANGING  data = lt_dom ).

            " Stamp audit + fiscal year on every row
            LOOP AT lt_dom ASSIGNING FIELD-SYMBOL(<d>).
              <d>-gjahr   = ls_in-gjahr.
              <d>-erdat   = sy-datum.
              <d>-ernam   = sy-uname.
              <d>-chgdate = sy-datum.
              <d>-chguser = sy-uname.
              <d>-matnr   = |{ <d>-matnr ALPHA = IN }|.
            ENDLOOP.

            " Calculate landed costs
            DATA(lt_dom_calc) = zcl_mm_bud_calc=>calc_domestic( lt_dom ).

            " Validate — remove rows with missing key fields
            DATA lt_errors TYPE STANDARD TABLE OF string.
            LOOP AT lt_dom_calc ASSIGNING FIELD-SYMBOL(<dc>).
              IF <dc>-matnr IS INITIAL OR <dc>-werks IS INITIAL.
                APPEND |Row { sy-tabix }: MATNR or WERKS missing| TO lt_errors.
                DELETE lt_dom_calc.
              ENDIF.
            ENDLOOP.

            IF lt_dom_calc IS NOT INITIAL.
              MODIFY zcomponent FROM TABLE lt_dom_calc.
              IF sy-subrc = 0.
                COMMIT WORK AND WAIT.
                ls_result-rows_saved = lines( lt_dom_calc ).
              ELSE.
                ROLLBACK WORK.
                raise_busi( |MODIFY ZCOMPONENT failed| ).
              ENDIF.
            ENDIF.

            ls_result-rows_failed = lines( lt_errors ).
            ls_result-errors      = concat_lines_of( table = lt_errors sep = '|' ).
            ls_result-message     = |{ ls_result-rows_saved } rows saved, { ls_result-rows_failed } failed|.

            " ── International upload ──────────────────────────────────────
          WHEN 'INTL'.
            DATA lt_intl TYPE zbom_t_budcomp_n.

            /ui2/cl_json=>deserialize(
              EXPORTING json = ls_in-payload
              CHANGING  data = lt_intl ).

            LOOP AT lt_intl ASSIGNING FIELD-SYMBOL(<i>).
              <i>-gjahr  = ls_in-gjahr.
              <i>-land1  = COND #( WHEN <i>-land1 IS INITIAL
                                   THEN ls_in-land1
                                   ELSE <i>-land1 ).
              <i>-erdat  = sy-datum.
              <i>-ernam  = sy-uname.
              <i>-matnr  = |{ <i>-matnr ALPHA = IN }|.
            ENDLOOP.

            DATA(lt_intl_calc) = zcl_mm_bud_calc=>calc_intl( lt_intl ).

            DATA lt_err_i TYPE STANDARD TABLE OF string.
            LOOP AT lt_intl_calc ASSIGNING FIELD-SYMBOL(<ic>).
              IF <ic>-matnr IS INITIAL OR <ic>-werks IS INITIAL OR <ic>-land1 IS INITIAL.
                APPEND |Row { sy-tabix }: MATNR, WERKS or LAND1 missing| TO lt_err_i.
                DELETE lt_intl_calc.
              ENDIF.
            ENDLOOP.

            DATA lt_zcomp_n TYPE STANDARD TABLE OF zcomponent_n.
            lt_zcomp_n = CORRESPONDING #( lt_intl_calc ).


            IF lt_zcomp_n IS NOT INITIAL.
              MODIFY zcomponent_n FROM TABLE lt_zcomp_n.
              IF sy-subrc = 0.
                COMMIT WORK AND WAIT.
                ls_result-rows_saved = lines( lt_intl_calc ).
              ELSE.
                ROLLBACK WORK.
                raise_busi( |MODIFY ZCOMPONENT_N failed| ).
              ENDIF.
            ENDIF.

            ls_result-rows_failed = lines( lt_err_i ).
            ls_result-errors      = concat_lines_of( table = lt_err_i sep = '|' ).
            ls_result-message     = |{ ls_result-rows_saved } rows saved ({ ls_in-land1 }), { ls_result-rows_failed } failed|.

            " ── Recalculate existing rows (no Excel) ─────────────────────
          WHEN 'RECALC'.
            " Build ranges from CSV inputs
            DATA lt_werks_r TYPE RANGE OF werks_d.
            DATA lt_matnr_r TYPE RANGE OF matnr.

            IF ls_in-werks_csv IS NOT INITIAL.
              SPLIT ls_in-werks_csv AT ',' INTO TABLE DATA(lt_w).
              LOOP AT lt_w INTO DATA(lv_w).
                CONDENSE lv_w.
                CHECK lv_w IS NOT INITIAL.
                APPEND VALUE #( sign = 'I' option = 'EQ' low = lv_w ) TO lt_werks_r.
              ENDLOOP.
            ENDIF.

            IF ls_in-matnr_csv IS NOT INITIAL.
              SPLIT ls_in-matnr_csv AT ',' INTO TABLE DATA(lt_m).
              LOOP AT lt_m INTO DATA(lv_m).
                CONDENSE lv_m.
                CHECK lv_m IS NOT INITIAL.
                APPEND VALUE #( sign   = 'I' option = 'EQ'
                                low    = |{ lv_m ALPHA = IN }| ) TO lt_matnr_r.
              ENDLOOP.
            ENDIF.

            IF ls_in-land1 IS INITIAL.
              " Domestic recalc
              SELECT * FROM zcomponent
                WHERE gjahr = @ls_in-gjahr
                  AND werks IN @lt_werks_r
                  AND matnr IN @lt_matnr_r
                INTO TABLE @DATA(lt_exist_dom).

              DATA(lt_dom_recalc) = zcl_mm_bud_calc=>calc_domestic( lt_exist_dom ).
              MODIFY zcomponent FROM TABLE lt_dom_recalc.
              IF sy-subrc = 0.
                COMMIT WORK AND WAIT.
                ls_result-rows_saved = lines( lt_dom_recalc ).
              ELSE.
                ROLLBACK WORK.
                raise_busi( |RECALC ZCOMPONENT failed| ).
              ENDIF.

            ELSE.
              " International recalc
              DATA lt_land_r TYPE RANGE OF land1.
              APPEND VALUE #( sign = 'I' option = 'EQ'
                              low  = ls_in-land1 ) TO lt_land_r.

              SELECT * FROM zcomponent_n
                WHERE gjahr = @ls_in-gjahr
                  AND werks IN @lt_werks_r
                  AND matnr IN @lt_matnr_r
                  AND land1 IN @lt_land_r
                INTO TABLE @DATA(lt_exist_intl).

              DATA(lt_intl_recalc) = zcl_mm_bud_calc=>calc_intl( lt_exist_intl ).
              DATA lt_zcomp_n2 TYPE STANDARD TABLE OF zcomponent_n.
              lt_zcomp_n2 = CORRESPONDING #( lt_intl_recalc ).
              MODIFY zcomponent_n FROM TABLE lt_zcomp_n2.
              IF sy-subrc = 0.
                COMMIT WORK AND WAIT.
                ls_result-rows_saved = lines( lt_intl_recalc ).
              ELSE.
                ROLLBACK WORK.
                raise_busi( |RECALC ZCOMPONENT_N failed| ).
              ENDIF.
            ENDIF.

            ls_result-message = |{ ls_result-rows_saved } rows recalculated|.

          WHEN OTHERS.
            raise_busi( |Unknown TABLE_TYPE: { ls_in-table_type }| ).

        ENDCASE.

      CATCH cx_root INTO DATA(lx).
        ROLLBACK WORK.
        raise_busi( lx->get_text( ) ).
    ENDTRY.

    " Return the result as the created entity
    er_entity = ls_result.

  ENDMETHOD.


  METHOD build_params.
    DATA: lv_bfrom TYPE d,
          lv_bto   TYPE d,
          lv_prop  TYPE string.

    " defaults = the report's selection-screen defaults
    rs_par = VALUE #( mode = iv_mode lookback = 365 freight_days = 365 qty = 1
                      max_level = 99 capid = 'PP01'
                      prio = 'CONTRACT,INFOREC,CONSUMP,MBEW'
                      incl_frt = abap_true incl_budget = abap_true
                      incl_cover = abap_true latest_only = abap_true
                      budget_yr = sy-datum(4) hor1 = 30 hor2 = 60 hor3 = 90
                      mtart_filter = 'A' ).

    LOOP AT it_filter INTO DATA(ls_f).
      DATA(lv_low) = COND string( WHEN lines( ls_f-select_options ) > 0
                                  THEN ls_f-select_options[ 1 ]-low ).
      " Edm.Boolean arrives as 'X' (CHAR1 mapping) or 'true'
      DATA(lv_bool) = xsdbool( lv_low = 'X' OR lv_low = 'true' ).

      " accept both 'ExplQty' and 'EXPL_QTY'
      lv_prop = ls_f-property.
      REPLACE ALL OCCURRENCES OF '_' IN lv_prop WITH ''.
      TRANSLATE lv_prop TO UPPER CASE.

      CASE lv_prop.
        WHEN 'MODE'.
          IF lv_low IS NOT INITIAL.
            rs_par-mode = lv_low.
          ENDIF.
        WHEN 'MATNR'.       rs_par-matnr = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.       rs_par-werks = CORRESPONDING #( ls_f-select_options ).
        WHEN 'CPLNT'.       rs_par-cplnt = CORRESPONDING #( ls_f-select_options ).
        WHEN 'LOOKBACK'.    rs_par-lookback     = lv_low.
        WHEN 'FREIGHTDAYS'. rs_par-freight_days = lv_low.
        WHEN 'EXPLQTY'.     rs_par-qty          = lv_low.
        WHEN 'MAXLEVEL'.    rs_par-max_level    = lv_low.
        WHEN 'CAPID'.       rs_par-capid        = lv_low.
        WHEN 'PRIO'.        rs_par-prio         = lv_low.
        WHEN 'DONORPLANT'.  rs_par-donor_plant  = lv_low.
        WHEN 'ASOFDATE'.    rs_par-asof_date    = lv_low.
        WHEN 'USEASOF'.     rs_par-use_asof     = lv_bool.
        WHEN 'INCLFRT'.     rs_par-incl_frt     = lv_bool.
        WHEN 'STDFRT'.      rs_par-std_frt      = lv_bool.
        WHEN 'LATESTONLY'.  rs_par-latest_only  = lv_bool.
        WHEN 'INCLBUDGET'.  rs_par-incl_budget  = lv_bool.
        WHEN 'INCLCOVER'.   rs_par-incl_cover   = lv_bool.
        WHEN 'BUDGETYR'.    rs_par-budget_yr    = lv_low.
        WHEN 'HOR1'.        rs_par-hor1         = lv_low.
        WHEN 'HOR2'.        rs_par-hor2         = lv_low.
        WHEN 'HOR3'.        rs_par-hor3         = lv_low.
        WHEN 'BUDATFROM'.   lv_bfrom            = lv_low.
        WHEN 'BUDATTO'.     lv_bto              = lv_low.
        WHEN 'PLAN1'.
          rs_par-plan1 = CORRESPONDING #( ls_f-select_options ).
        WHEN 'BASEPLANT'.
          rs_par-base_plant = lv_low.
        WHEN 'ALLBOMS'.
          rs_par-all_boms = lv_bool.
        WHEN 'ALLITEMS'.
          rs_par-all_items = lv_bool.
        WHEN 'MTARTFILTER'.
          IF lv_low IS NOT INITIAL.
            rs_par-mtart_filter = lv_low.
          ENDIF.
        WHEN 'SCRAP'.
          rs_par-scrap = lv_bool.
        WHEN 'FALLBACK'.
          rs_par-fallback = lv_bool.
        WHEN 'ITEMCHECK'.
          rs_par-item_check = lv_bool.
        WHEN 'FGMATNR'.
          rs_par-fg_matnr = |{ lv_low ALPHA = IN }|.
      ENDCASE.
    ENDLOOP.

    " actual-quantity window (old S_BUDAT) from the two date properties
    IF lv_bfrom IS NOT INITIAL OR lv_bto IS NOT INITIAL.
      rs_par-budat = VALUE #( ( sign   = 'I'
                                option = 'BT'
                                low    = lv_bfrom
                                high   = COND #( WHEN lv_bto IS INITIAL
                                                 THEN sy-datum ELSE lv_bto ) ) ).
    ENDIF.

    " internal material number format (idempotent)
    LOOP AT rs_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
      IF <m>-high IS NOT INITIAL.
        <m>-high = |{ <m>-high ALPHA = IN }|.
      ENDIF.
    ENDLOOP.

*    IF rs_par-matnr IS INITIAL OR rs_par-werks IS INITIAL.
*      raise_busi( 'Material and plant selection are required' ).
*    ENDIF.
    CASE rs_par-mode.
      WHEN 'M' OR 'F'.
        IF rs_par-matnr IS INITIAL AND rs_par-werks IS INITIAL.
          raise_busi( 'Select a plant or at least one material' ).
        ENDIF.
      WHEN 'P'.
        " no guard needed
      WHEN OTHERS.
        IF rs_par-matnr IS INITIAL OR rs_par-werks IS INITIAL.
          raise_busi( 'Material and plant selection are required' ).
        ENDIF.
    ENDCASE.
  ENDMETHOD.


  METHOD cache_get.
    DATA: ls_ix  TYPE indx,
          lv_ts  TYPE timestamp,
          lv_now TYPE timestamp.
    CLEAR: et_opts, ev_hit.
    IMPORT ts = lv_ts opts = et_opts
      FROM SHARED BUFFER indx(zc) TO ls_ix ID iv_id.
    CHECK sy-subrc = 0.
    GET TIME STAMP FIELD lv_now.
    TRY.
        IF cl_abap_tstmp=>subtract( tstmp1 = lv_now tstmp2 = lv_ts ) <= 900.   " 15 minutes
          ev_hit = abap_true.
        ENDIF.
      CATCH cx_parameter_invalid_range cx_parameter_invalid_type.
        CLEAR et_opts.
    ENDTRY.
  ENDMETHOD.


  METHOD cache_key.
*  METHOD cache_key.
    DATA: lt_parts TYPE STANDARD TABLE OF string WITH DEFAULT KEY,
          lv_s     TYPE string,
          lv_p     TYPE string,
          lv_low   TYPE string,
          lv_hash  TYPE string.

    LOOP AT it_filter INTO DATA(ls_f).
      lv_p = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      LOOP AT ls_f-select_options INTO DATA(ls_o).
        lv_low = ls_o-low.
        IF lv_low = 'true'.
          lv_low = 'X'.
        ELSEIF lv_low = 'false'.
          CLEAR lv_low.
        ENDIF.
        APPEND |{ lv_p }{ ls_o-sign }{ ls_o-option }{ lv_low }{ ls_o-high }| TO lt_parts.
      ENDLOOP.
    ENDLOOP.
    SORT lt_parts.

    lv_s = sy-uname.
    LOOP AT lt_parts INTO DATA(lv_part).
      lv_s = |{ lv_s }\|{ lv_part }|.
    ENDLOOP.

    cl_abap_message_digest=>calculate_hash_for_char(
      EXPORTING if_algorithm  = 'MD5'
                if_data       = lv_s
      IMPORTING ef_hashstring = lv_hash ).
    rv_id = lv_hash(22).
*    DATA: lv_s    TYPE string,
*          lv_hash TYPE string.
*    lv_s = sy-uname.
*    LOOP AT it_filter INTO DATA(ls_f).
*      LOOP AT ls_f-select_options INTO DATA(ls_o).
*        lv_s = |{ lv_s }\|{ ls_f-property }{ ls_o-sign }{ ls_o-option }{ ls_o-low }{ ls_o-high }|.
*      ENDLOOP.
*    ENDLOOP.
*    cl_abap_message_digest=>calculate_hash_for_char(
*      EXPORTING if_algorithm  = 'MD5'
*                if_data       = lv_s
*      IMPORTING ef_hashstring = lv_hash ).
*    rv_id = lv_hash(22).
*  ENDMETHOD.
  ENDMETHOD.


  METHOD cache_put.
    DATA: ls_ix TYPE indx,
          lv_ts TYPE timestamp.
    GET TIME STAMP FIELD lv_ts.
    ls_ix-aedat = sy-datum.
    ls_ix-usera = sy-uname.
    EXPORT ts = lv_ts opts = it_opts
      TO SHARED BUFFER indx(zc) FROM ls_ix ID iv_id.
  ENDMETHOD.


  METHOD ckcompset_get_entityset.
    DATA(ls_par) = ck_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    IF ls_par-matnr IS INITIAL AND ls_par-key-kalnr IS INITIAL.
      raise_busi( 'Material and plant, or a cost estimate number, are required' ).
    ENDIF.
    TRY.
        DATA(lo)  = NEW zcl_mm_ck_reader( NEW zcl_mm_bom_cost_util( ) ).
        DATA(ls_e) = lo->pick( ls_par ).
        IF ls_e-k-kalnr IS NOT INITIAL.
          et_entityset = lo->components( ls_e ).
        ENDIF.
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Cost components failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD ckheaderset_get_entityset.
    DATA(ls_par) = ck_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    IF ls_par-matnr IS INITIAL AND ls_par-key-kalnr IS INITIAL.
      raise_busi( 'Material and plant, or a cost estimate number, are required' ).
    ENDIF.
    TRY.
        DATA(lo)  = NEW zcl_mm_ck_reader( NEW zcl_mm_bom_cost_util( ) ).
        DATA(ls_e) = lo->pick( ls_par ).                    " the given estimate, else the current standard
        IF ls_e-k-kalnr IS NOT INITIAL.
          APPEND lo->to_head( ls_e ) TO et_entityset.
        ENDIF.
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Cost estimate header failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD ckitemset_get_entityset.
    DATA(ls_par) = ck_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    IF ls_par-matnr IS INITIAL AND ls_par-key-kalnr IS INITIAL.
      raise_busi( 'Material and plant, or a cost estimate number, are required' ).
    ENDIF.
    TRY.
        DATA(lo)  = NEW zcl_mm_ck_reader( NEW zcl_mm_bom_cost_util( ) ).
        DATA(ls_e) = lo->pick( ls_par ).
        IF ls_e-k-kalnr IS NOT INITIAL.
          et_entityset = lo->items( ls_e ).
        ENDIF.
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Itemization failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD cklistset_get_entityset.
    DATA(ls_par) = ck_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    IF ls_par-matnr IS INITIAL AND ls_par-werks IS INITIAL AND ls_par-key-kalnr IS INITIAL.
      raise_busi( 'Material or plant is required' ).
    ENDIF.
    TRY.
        DATA(lo) = NEW zcl_mm_ck_reader( NEW zcl_mm_bom_cost_util( ) ).
        et_entityset = lo->to_list( lo->estimates( ls_par ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Cost estimate list failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD ck_par.
    LOOP AT it_filter INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      DATA(lv_p) = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      DATA(lv_low) = CONV string( ls_f-select_options[ 1 ]-low ).
      CASE lv_p.
        WHEN 'MATNR'.    rs_par-matnr  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.    rs_par-werks  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'KLVAR'.    rs_par-klvar  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'STATUS'.   rs_par-status = CORRESPONDING #( ls_f-select_options ).
        WHEN 'TVERS'.
          rs_par-tvers  = CORRESPONDING #( ls_f-select_options ).
          rs_par-key-tvers = lv_low.
        WHEN 'KALNR'.    rs_par-key-kalnr = |{ lv_low ALPHA = IN }|.
        WHEN 'KADKY'.    rs_par-key-kadky = lv_low.
        WHEN 'BWVAR'.    rs_par-key-bwvar = lv_low.
        WHEN 'KKZMA'.    rs_par-key-kkzma = lv_low.
        WHEN 'DATEFROM'. rs_par-date_from = lv_low.
        WHEN 'DATETO'.   rs_par-date_to   = lv_low.
        WHEN 'CURONLY'.  rs_par-cur_only  = xsdbool( lv_low = 'X' OR lv_low = 'true' ).
      ENDCASE.
    ENDLOOP.
    LOOP AT rs_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
      IF <m>-high IS NOT INITIAL. <m>-high = |{ <m>-high ALPHA = IN }|. ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD cogmalertset_get_entityset.
    TRY.
        DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
        DATA(lo_srv) = NEW zcl_mm_cogm_service( ls_par ).
        lo_srv->run_board( IMPORTING et_alerts = et_entityset ).
        cogm_msgs( lo_srv->get_messages( ) ).
        IF ls_par-rule IS NOT INITIAL.
          DELETE et_entityset WHERE rule <> ls_par-rule.
        ENDIF.
      CATCH cx_root INTO DATA(lx).
        raise_busi( |CoGM alerts failed: { lx->get_text( ) }| ).
    ENDTRY.
    SORT et_entityset BY impact_inr DESCENDING.
    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<a>).
      <a>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.


  METHOD cogmboardset_get_entityset.
    TRY.
        DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
        DATA(lo_srv) = NEW zcl_mm_cogm_service( ls_par ).
        lo_srv->run_agg( IMPORTING et_rows = et_entityset ).
        cogm_msgs( lo_srv->get_messages( ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |CoGM board failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD cogmbudgetset_get_entityset.
    DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    SELECT * FROM zmm_cogm_bud
      WHERE matnr IN @ls_par-matnr AND werks IN @ls_par-werks
      ORDER BY matnr, werks, gjahr
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset UP TO 20000 ROWS.
    DATA(lv_i) = lines( et_entityset ).
    WHILE lv_i > 0.
      IF zcl_mm_bom_cost_auth=>check_plant( et_entityset[ lv_i ]-werks ) = abap_false.
        DELETE et_entityset INDEX lv_i.
      ENDIF.
      lv_i = lv_i - 1.
    ENDWHILE.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD cogmdriverset_get_entityset.
    TRY.
        DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
        DATA(lo_srv) = NEW zcl_mm_cogm_service( ls_par ).
        lo_srv->run_board( IMPORTING et_drv = et_entityset ).
        cogm_msgs( lo_srv->get_messages( ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |CoGM drivers failed: { lx->get_text( ) }| ).
    ENDTRY.
    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<d>).
      <d>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.


  METHOD cogmhistoryset_get_entityset.
    TRY.
        DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
        DATA(lo_srv) = NEW zcl_mm_cogm_service( ls_par ).
        lo_srv->run_history( IMPORTING et_rows = et_entityset ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |CoGM history failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD cogmpriceset_get_entityset.
*----------------------------------------------------------------------*
* Maintenance data: plain reads, filtered by the entity properties, market authority applied
*----------------------------------------------------------------------*
    DATA(lt_f) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA(ls_par) = cogm_par( lt_f ).
    SELECT * FROM zmm_cogm_price
      WHERE matnr IN @ls_par-matnr AND market IN @ls_par-market AND channel IN @ls_par-channel
      ORDER BY matnr, market, channel, valid_from DESCENDING
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset
      UP TO 5000 ROWS.
    DATA(lv_i) = lines( et_entityset ).
    WHILE lv_i > 0.
      IF zcl_mm_cogm_auth=>check_view( et_entityset[ lv_i ]-market ) = abap_false.
        DELETE et_entityset INDEX lv_i.
      ENDIF.
      lv_i = lv_i - 1.
    ENDWHILE.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD cogmrowset_get_entityset.
    TRY.
        DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
        DATA(lo_srv) = NEW zcl_mm_cogm_service( ls_par ).
        lo_srv->run_board( IMPORTING et_rows = et_entityset ).
        cogm_msgs( lo_srv->get_messages( ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |CoGM board failed: { lx->get_text( ) }| ).
    ENDTRY.
    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD cogmruleset_get_entityset.
    SELECT * FROM zmm_cogm_rule ORDER BY prodh_pfx, market, channel, valid_from DESCENDING
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset.
  ENDMETHOD.


  METHOD cogmsimset_get_entityset.
    TRY.
        DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
        DATA(lo_srv) = NEW zcl_mm_cogm_service( ls_par ).
        lo_srv->run_sim( IMPORTING et_rows = et_entityset ).
        cogm_msgs( lo_srv->get_messages( ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |CoGM simulation failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD cogmtargetset_get_entityset.
    SELECT * FROM zmm_cogm_target ORDER BY scope_type, scope_val, market
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset.
  ENDMETHOD.


  METHOD cogmvolumeset_get_entityset.
    DATA(ls_par) = cogm_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    SELECT * FROM zmm_cogm_vol
      WHERE matnr IN @ls_par-matnr AND market IN @ls_par-market
      ORDER BY matnr, market, gjahr, poper
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset UP TO 20000 ROWS.
    DATA(lv_i) = lines( et_entityset ).
    WHILE lv_i > 0.
      IF zcl_mm_cogm_auth=>check_view( et_entityset[ lv_i ]-market ) = abap_false.
        DELETE et_entityset INDEX lv_i.
      ENDIF.
      lv_i = lv_i - 1.
    ENDWHILE.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD cogm_msgs.
    DATA(lo_msg) = mo_context->get_message_container( ).
    LOOP AT it_msg INTO DATA(lv_m) FROM 1 TO 50.
      lo_msg->add_message_text_only( iv_msg_type = 'W' iv_msg_text = CONV #( lv_m ) ).
    ENDLOOP.
  ENDMETHOD.


  METHOD cogm_par.
    " defaults of the module
    rs_par = VALUE #( price_date = sy-datum source = 'L' incl_frt = abap_true expl_qty = 1 days_back = 90 ).

    LOOP AT it_filter INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      DATA(lv_p)   = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      DATA(lv_low) = CONV string( ls_f-select_options[ 1 ]-low ).
      CASE lv_p.
        WHEN 'MATNR'.        rs_par-matnr   = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.        rs_par-werks   = CORRESPONDING #( ls_f-select_options ).
        WHEN 'MARKET'.       rs_par-market  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'CHANNEL'.      rs_par-channel = CORRESPONDING #( ls_f-select_options ).
        WHEN 'PRODHA'.       rs_par-prodha  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'BRAND'.        rs_par-brand   = CORRESPONDING #( ls_f-select_options ).
        WHEN 'SOURCE'.       rs_par-source     = lv_low.
        WHEN 'PRICEDATE'.    rs_par-price_date = lv_low.
        WHEN 'EXPLQTY'.      rs_par-expl_qty   = lv_low.
        WHEN 'INCLFRT'.      rs_par-incl_frt   = xsdbool( lv_low = 'X' OR lv_low = 'true' ).
        WHEN 'SCENARIO'.     rs_par-scenario   = lv_low.
        WHEN 'NEWMRP'.       rs_par-new_mrp    = lv_low.
        WHEN 'NEWSP'.        rs_par-new_sp     = lv_low.
        WHEN 'COGMDPCT'.     rs_par-cogm_dpct  = lv_low.
        WHEN 'COGMDABS'.     rs_par-cogm_dabs  = lv_low.
        WHEN 'TGTRATIOIN'.   rs_par-tgt_ratio  = lv_low.
        WHEN 'TGTREMAININ'.  rs_par-tgt_remain = lv_low.
        WHEN 'GROUPBY'.      rs_par-group_by   = lv_low.
        WHEN 'DAYSBACK'.     rs_par-days_back  = lv_low.
        WHEN 'RULEIN'.       rs_par-rule       = lv_low.
          " prices from the latest sales orders
        WHEN 'VKORGIN'.      rs_par-vkorg      = CORRESPONDING #( ls_f-select_options ).
        WHEN 'VTWEGIN'.      rs_par-vtweg      = CORRESPONDING #( ls_f-select_options ).
        WHEN 'SEGMENTIN'.    LOOP AT ls_f-select_options INTO DATA(sg). APPEND VALUE #( sign = 'I' option = sg-option low = sg-low high = sg-high ) TO rs_par-segment. ENDLOOP.
        WHEN 'PRICESRCIN'.   rs_par-price_src  = lv_low.
        WHEN 'SODAYSIN'.     rs_par-so_days    = lv_low.
        WHEN 'AUARTIN'.      LOOP AT ls_f-select_options INTO DATA(c1). APPEND VALUE #( sign = 'I' option = c1-option low = c1-low high = c1-high ) TO rs_par-so_auart. ENDLOOP.
        WHEN 'AUARTEX'.      LOOP AT ls_f-select_options INTO DATA(c2). APPEND VALUE #( sign = 'E' option = c2-option low = c2-low high = c2-high ) TO rs_par-so_auart. ENDLOOP.
        WHEN 'PSTYVIN'.      LOOP AT ls_f-select_options INTO DATA(c3). APPEND VALUE #( sign = 'I' option = c3-option low = c3-low high = c3-high ) TO rs_par-so_pstyv. ENDLOOP.
        WHEN 'PSTYVEX'.      LOOP AT ls_f-select_options INTO DATA(c4). APPEND VALUE #( sign = 'E' option = c4-option low = c4-low high = c4-high ) TO rs_par-so_pstyv. ENDLOOP.
        WHEN 'KDGRPIN'.      LOOP AT ls_f-select_options INTO DATA(c5). APPEND VALUE #( sign = 'I' option = c5-option low = c5-low high = c5-high ) TO rs_par-so_kdgrp. ENDLOOP.
        WHEN 'KDGRPEX'.      LOOP AT ls_f-select_options INTO DATA(c6). APPEND VALUE #( sign = 'E' option = c6-option low = c6-low high = c6-high ) TO rs_par-so_kdgrp. ENDLOOP.
        WHEN 'KUNNRIN'.      LOOP AT ls_f-select_options INTO DATA(c7). APPEND VALUE #( sign = 'I' option = c7-option low = c7-low high = c7-high ) TO rs_par-so_kunnr. ENDLOOP.
        WHEN 'KUNNREX'.      LOOP AT ls_f-select_options INTO DATA(c8). APPEND VALUE #( sign = 'E' option = c8-option low = c8-low high = c8-high ) TO rs_par-so_kunnr. ENDLOOP.
      ENDCASE.
    ENDLOOP.

    LOOP AT rs_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
      IF <m>-high IS NOT INITIAL. <m>-high = |{ <m>-high ALPHA = IN }|. ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD configitemset_get_entityset.
    DATA(lo_u) = NEW zcl_mm_bom_cost_util( ).
    et_entityset = VALUE #(
      ( cfg_key = 'GROUP_CURR'   cfg_val = lo_u->mv_group_curr )
      ( cfg_key = 'DEFAULT_PRIO' cfg_val = 'CONTRACT,INFOREC,CONSUMP,MBEW' )
      ( cfg_key = 'MAX_HEADS'    cfg_val = lo_u->cfg( iv_key     = 'MAX_HEADS'
                                                      iv_default = '50' ) ) ).
  ENDMETHOD.


  METHOD costlineset_get_entityset.
*    DATA lt_opts TYPE zmm_bom_tt_rateopt.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'B' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_costing( IMPORTING et_lines = et_entityset
                                       et_opts  = mt_opts_buf ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
        cache_put( iv_id   = cache_key( io_tech_request_context->get_filter( )->get_filter_select_options( ) )
           it_opts = mt_opts_buf ).

    ENDTRY.
  ENDMETHOD.


  METHOD freightrowset_get_entityset.
    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA(ls_par)    = build_params( it_filter = lt_filter iv_mode = 'F' ).

    IF ls_par-werks IS INITIAL AND ls_par-matnr IS INITIAL.
      raise_busi( |Select a plant or at least one material (MatnrIn or WerksIn)| ).
    ENDIF.

    IF ls_par-incl_frt = abap_false AND ls_par-budat IS NOT INITIAL.
      ls_par-incl_frt = abap_true.
    ENDIF.

    TRY.
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_freight( IMPORTING et_rows = et_entityset ).
*      add_messages( lo_srv->get_messages( ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Freight rows failed: { lx->get_text( ) }| ).
    ENDTRY.

    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).
  ENDMETHOD.


  METHOD frtdtlset_get_entityset.
    DATA: lv_matnr     TYPE matnr,
          lv_land1     TYPE land1,
          lv_bukrs     TYPE bukrs,
          lv_werks     TYPE werks_d,
          lv_hist_from TYPE dats,
          lv_hist_to   TYPE dats.

    DATA(lt_f) =
      io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_f INTO DATA(ls_f).
      DATA(lv_low) = COND string(
        WHEN lines( ls_f-select_options ) > 0
        THEN ls_f-select_options[ 1 ]-low ).
      CASE ls_f-property.
        WHEN 'MATNR'.
          CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
            EXPORTING
              input  = lv_low
            IMPORTING
              output = lv_matnr
            EXCEPTIONS
              OTHERS = 1.
        WHEN 'LAND1'.                   lv_land1     = lv_low.
        WHEN 'BUKRS'.                   lv_bukrs     = lv_low.
        WHEN 'WERKS'.                   lv_werks     = lv_low.
        WHEN 'HISTFROM' OR 'HIST_FROM'. lv_hist_from = lv_low.
        WHEN 'HISTTO'   OR 'HIST_TO'.   lv_hist_to   = lv_low.
      ENDCASE.
    ENDLOOP.

    IF lv_matnr IS INITIAL OR lv_land1 IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_unlimited = 'Matnr and Land1 are required'.
    ENDIF.

    IF lv_hist_from IS INITIAL.
      DATA(lv_yr) = sy-datum(4) - 1.
      lv_hist_from = |{ lv_yr }0401|.
    ENDIF.
    IF lv_hist_to IS INITIAL.
      lv_hist_to = sy-datum.
    ENDIF.

    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
      is_sel  = VALUE zcl_bom_rate_deriv=>ty_sel(
                  land1     = lv_land1
                  bukrs     = lv_bukrs
                  hist_from = lv_hist_from
                  hist_to   = lv_hist_to )
      io_util = lo_util ).

    et_entityset = lo_deriv->get_freight_detail(
      iv_matnr = lv_matnr
      iv_werks = lv_werks ).

    /iwbep/cl_mgw_data_util=>paging(
      EXPORTING is_paging = is_paging CHANGING ct_data = et_entityset ).
  ENDMETHOD.


  METHOD get_vh_mtart.
    DATA lt_v TYPE STANDARD TABLE OF string WITH DEFAULT KEY.

    DATA(lo_u) = NEW zcl_mm_bom_cost_util( ).
    DATA(lv_l) = CONV string( lo_u->cfg( iv_key = 'VH_MTART'
                                         iv_default = 'ROH,VERP,PKGN,FERT,FRT2,WIP' ) ).
    SPLIT lv_l AT ',' INTO TABLE lt_v.
    LOOP AT lt_v INTO DATA(lv_x).
      CONDENSE lv_x NO-GAPS.
      TRANSLATE lv_x TO UPPER CASE.
      CHECK lv_x IS NOT INITIAL.
      APPEND VALUE #( sign = 'I' option = 'EQ' low = lv_x ) TO rr_mtart.
    ENDLOOP.
  ENDMETHOD.


  METHOD hiervhset_get_entityset.
    DATA: lv_level TYPE c LENGTH 1,
          lv_p     TYPE string,
          lr_brand TYPE RANGE OF mara-zbrand,
          lr_prod  TYPE RANGE OF mara-prodha,
          lr_werks TYPE RANGE OF marc-werks.

    DATA(lr_mtart) = get_vh_mtart( ).

    LOOP AT it_filter_select_options INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      lv_p = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      CASE lv_p.
        WHEN 'LEVEL'.
          lv_level = ls_f-select_options[ 1 ]-low.
        WHEN 'BRAND'.
          lr_brand = CORRESPONDING #( ls_f-select_options ).
        WHEN 'PRODUCT'.
          lr_prod  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.
          lr_werks = CORRESPONDING #( ls_f-select_options ).
      ENDCASE.
    ENDLOOP.

    CASE lv_level.
      WHEN 'B'.
        " Level 1: brand (ZBRAND), text from T179T-VTEXT with PRODH = brand
        SELECT m~zbrand AS code,
               MAX( t~vtext ) AS descr,
               COUNT( * ) AS cnt
          FROM mara AS m
          LEFT OUTER JOIN t179t AS t ON t~prodh = m~zbrand AND t~spras = @sy-langu
          WHERE m~lvorm = @space
            AND m~mtart IN @lr_mtart
            AND m~zbrand <> @space
            AND EXISTS ( SELECT matnr FROM marc
                           WHERE matnr = m~matnr AND werks IN @lr_werks )
          GROUP BY m~zbrand
          ORDER BY m~zbrand
          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

      WHEN 'P'.
        " Level 2: product hierarchy; only the brand(s) chosen, otherwise all
        SELECT m~prodha AS code,
               MAX( t~vtext ) AS descr,
               COUNT( * ) AS cnt
          FROM mara AS m
          LEFT OUTER JOIN t179t AS t ON t~prodh = m~prodha AND t~spras = @sy-langu
          WHERE m~lvorm = @space
            AND m~mtart IN @lr_mtart
            AND m~zbrand IN @lr_brand
            AND m~prodha <> @space
            AND EXISTS ( SELECT matnr FROM marc
                           WHERE matnr = m~matnr AND werks IN @lr_werks )
          GROUP BY m~prodha
          ORDER BY m~prodha
          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

      WHEN 'C' OR 'S'.
        " Level 3: SKU (ZSKU), text from T179T; filtered by brand and product when chosen, otherwise all
        SELECT m~zsku AS code,
               MAX( t~vtext ) AS descr,
               COUNT( * ) AS cnt
          FROM mara AS m
          LEFT OUTER JOIN t179t AS t ON t~prodh = m~zsku AND t~spras = @sy-langu
          WHERE m~lvorm = @space
            AND m~mtart IN @lr_mtart
            AND m~zbrand IN @lr_brand
            AND m~prodha IN @lr_prod
            AND m~zsku <> @space
            AND EXISTS ( SELECT matnr FROM marc
                           WHERE matnr = m~matnr AND werks IN @lr_werks )
          GROUP BY m~zsku
          ORDER BY m~zsku
          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

      WHEN OTHERS.
        raise_busi( 'Level must be B (brand), P (product) or C (SKU)' ).
    ENDCASE.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<r>).
      <r>-level = lv_level.
    ENDLOOP.

*  METHOD hiervhset_get_entityset.
*    DATA: lv_level TYPE c LENGTH 1,
*          lv_p     TYPE string,
*          lr_brand TYPE RANGE OF mara-zbrandcode,
*          lr_prod  TYPE RANGE OF mara-prodha,
*          lr_werks TYPE RANGE OF marc-werks.
*
*    DATA(lr_mtart) = get_vh_mtart( ).
*
*    LOOP AT it_filter_select_options INTO DATA(ls_f).
*      CHECK lines( ls_f-select_options ) > 0.
*      lv_p = to_upper( CONV string( ls_f-property ) ).
*      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
*      CASE lv_p.
*        WHEN 'LEVEL'.
*          lv_level = ls_f-select_options[ 1 ]-low.
*        WHEN 'BRAND'.
*          lr_brand = CORRESPONDING #( ls_f-select_options ).
*        WHEN 'PRODUCT'.
*          lr_prod  = CORRESPONDING #( ls_f-select_options ).
*        WHEN 'WERKS'.
*          lr_werks = CORRESPONDING #( ls_f-select_options ).
*      ENDCASE.
*    ENDLOOP.
*
*    CASE lv_level.
*      WHEN 'B'.
*        " brands
*        SELECT m~zbrandcode AS code,
*               MAX( m~zsalesbrand ) AS descr,
*               COUNT( * ) AS cnt
*          FROM mara AS m
*          WHERE m~lvorm = @space
*            AND m~mtart IN @lr_mtart
*            AND m~zbrandcode <> @space
*            AND EXISTS ( SELECT matnr FROM marc
*                           WHERE matnr = m~matnr AND werks IN @lr_werks )
*          GROUP BY m~zbrandcode
*          ORDER BY m~zbrandcode
*          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.
*
*      WHEN 'P'.
*        " products of the chosen brand(s): product hierarchy, text from T179T
*        SELECT m~prodha AS code,
*               MAX( t~vtext ) AS descr,
*               COUNT( * ) AS cnt
*          FROM mara AS m
*          LEFT OUTER JOIN t179t AS t ON t~prodh = m~prodha AND t~spras = @sy-langu
*          WHERE m~lvorm = @space
*            AND m~mtart IN @lr_mtart
*            AND m~zbrandcode IN @lr_brand
*            AND m~prodha <> @space
*            AND EXISTS ( SELECT matnr FROM marc
*                           WHERE matnr = m~matnr AND werks IN @lr_werks )
*          GROUP BY m~prodha
*          ORDER BY m~prodha
*          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.
*
*      WHEN 'C'.
*        " CRS values of the chosen brand(s) and product(s)
*        SELECT m~zskugrcodecrs AS code,
*               MAX( m~zskugroupcrs ) AS descr,
*               COUNT( * ) AS cnt
*          FROM mara AS m
*          WHERE m~lvorm = @space
*            AND m~mtart IN @lr_mtart
*            AND m~zbrandcode IN @lr_brand
*            AND m~prodha IN @lr_prod
*            AND m~zskugrcodecrs <> @space
*            AND EXISTS ( SELECT matnr FROM marc
*                           WHERE matnr = m~matnr AND werks IN @lr_werks )
*          GROUP BY m~zskugrcodecrs
*          ORDER BY m~zskugrcodecrs
*          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.
*
*      WHEN OTHERS.
*        raise_busi( 'Level must be B (brand), P (product) or C (CRS)' ).
*    ENDCASE.
*
*    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<r>).
*      <r>-level = lv_level.
*    ENDLOOP.
*  ENDMETHOD.
  ENDMETHOD.


  METHOD materialvhset_get_entityset.
    DATA: lv_s      TYPE string,
          lv_p      TYPE string,
          lr_zbrand TYPE RANGE OF mara-zbrand,
          lr_prod   TYPE RANGE OF mara-prodha,
          lr_zsku   TYPE RANGE OF mara-zsku,
          lr_brand  TYPE RANGE OF mara-zbrandcode,        " old filter, kept
          lr_crs    TYPE RANGE OF mara-zskugrcodecrs,     " old filter, kept
          lr_werks  TYPE RANGE OF marc-werks,
          lr_mt     TYPE RANGE OF mara-mtart.

    " search term: ?search=abc
    lv_s = io_tech_request_context->get_search_string( ).
    IF lv_s IS INITIAL.
      lv_s = iv_search_string.
    ENDIF.

    " filters: cascade fields (and Maktx / Matnr as a fallback search term)
    LOOP AT it_filter_select_options INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      lv_p = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      CASE lv_p.
        WHEN 'MAKTX' OR 'MATNR'.
          IF lv_s IS INITIAL.
            lv_s = ls_f-select_options[ 1 ]-low.
          ENDIF.
        WHEN 'ZBRAND'.
          lr_zbrand = CORRESPONDING #( ls_f-select_options ).
        WHEN 'PRODHA'.
          lr_prod   = CORRESPONDING #( ls_f-select_options ).
        WHEN 'ZSKU'.
          lr_zsku   = CORRESPONDING #( ls_f-select_options ).
        WHEN 'ZBRANDCODE'.
          lr_brand  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'ZSKUGRCODECRS'.
          lr_crs    = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.
          lr_werks  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'MTART'.
          lr_mt     = CORRESPONDING #( ls_f-select_options ).
      ENDCASE.
    ENDLOOP.

    " clean the term (quotes and wildcards from the client)
    REPLACE ALL OCCURRENCES OF '"' IN lv_s WITH ''.
    REPLACE ALL OCCURRENCES OF '*' IN lv_s WITH ''.
    REPLACE ALL OCCURRENCES OF '%' IN lv_s WITH ''.
    CONDENSE lv_s.
    IF strlen( lv_s ) < 2.
      CLEAR lv_s.                           " one character is not a search
    ENDIF.

    " nothing to look for: return nothing instead of 500 random materials
    IF lv_s IS INITIAL AND lr_zbrand IS INITIAL AND lr_prod IS INITIAL AND lr_zsku IS INITIAL
       AND lr_brand IS INITIAL AND lr_crs IS INITIAL AND lr_mt IS INITIAL.
      RETURN.
    ENDIF.

    DATA(lv_like) = COND string( WHEN lv_s IS INITIAL THEN `%` ELSE |%{ to_upper( lv_s ) }%| ).
    DATA(lr_mtart) = get_vh_mtart( ).

    SELECT m~matnr, t~maktx, m~mtart, m~meins,
           m~zbrand,
           m~zsku,
           m~zbrandcode,
           m~zsalesbrand,
           m~prodha,
           m~zskugrcode,
           m~zskugroup,
           m~zskugrcodecrs,
           m~zskugroupcrs,
           m~zzmatcat,
           m~zzschemep
      FROM mara AS m
      LEFT OUTER JOIN makt AS t ON t~matnr = m~matnr AND t~spras = @sy-langu
      WHERE m~lvorm = @space
        AND ( m~matnr  LIKE @lv_like
              OR t~maktg LIKE @lv_like )
        AND m~mtart         IN @lr_mtart
        AND m~mtart         IN @lr_mt
        AND m~zbrand        IN @lr_zbrand
        AND m~prodha        IN @lr_prod
        AND m~zsku          IN @lr_zsku
        AND m~zbrandcode    IN @lr_brand
        AND m~zskugrcodecrs IN @lr_crs
        AND EXISTS ( SELECT matnr FROM marc
                       WHERE matnr = m~matnr AND werks IN @lr_werks )
      ORDER BY m~matnr
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset
      UP TO 500 ROWS.

    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).

*  METHOD materialvhset_get_entityset.
*    DATA: lv_s     TYPE string,
*          lv_p     TYPE string,
*          lr_brand TYPE RANGE OF mara-zbrandcode,
*          lr_prod  TYPE RANGE OF mara-prodha,
*          lr_crs   TYPE RANGE OF mara-zskugrcodecrs,
*          lr_werks TYPE RANGE OF marc-werks,
*          lr_mt    TYPE RANGE OF mara-mtart.
*
*
*    " search term: ?search=abc
*    lv_s = io_tech_request_context->get_search_string( ).
*    IF lv_s IS INITIAL.
*      lv_s = iv_search_string.
*    ENDIF.
*
*    " filters: cascade fields (and Maktx / Matnr as a fallback search term)
*    LOOP AT it_filter_select_options INTO DATA(ls_f).
*      CHECK lines( ls_f-select_options ) > 0.
*      lv_p = to_upper( CONV string( ls_f-property ) ).
*      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
*      CASE lv_p.
*        WHEN 'MAKTX' OR 'MATNR'.
*          IF lv_s IS INITIAL.
*            lv_s = ls_f-select_options[ 1 ]-low.
*          ENDIF.
*        WHEN 'ZBRANDCODE'.
*          lr_brand = CORRESPONDING #( ls_f-select_options ).
*        WHEN 'PRODHA'.
*          lr_prod  = CORRESPONDING #( ls_f-select_options ).
*        WHEN 'ZSKUGRCODECRS'.
*          lr_crs   = CORRESPONDING #( ls_f-select_options ).
*        WHEN 'WERKS'.
*          lr_werks = CORRESPONDING #( ls_f-select_options ).
*        WHEN 'MTART'.
*          lr_mt = CORRESPONDING #( ls_f-select_options ).
*      ENDCASE.
*    ENDLOOP.
*
*    " clean the term (quotes and wildcards from the client)
*    REPLACE ALL OCCURRENCES OF '"' IN lv_s WITH ''.
*    REPLACE ALL OCCURRENCES OF '*' IN lv_s WITH ''.
*    REPLACE ALL OCCURRENCES OF '%' IN lv_s WITH ''.
*    CONDENSE lv_s.
*    IF strlen( lv_s ) < 2.
*      CLEAR lv_s.                           " one character is not a search
*    ENDIF.
*
*    " nothing to look for: return nothing instead of 500 random materials
*    IF lv_s IS INITIAL AND lr_brand IS INITIAL AND lr_prod IS INITIAL AND lr_crs IS INITIAL.
*      RETURN.
*    ENDIF.
*
*    DATA(lv_like) = COND string( WHEN lv_s IS INITIAL THEN `%` ELSE |%{ to_upper( lv_s ) }%| ).
*    DATA(lr_mtart) = get_vh_mtart( ).
*
*    SELECT m~matnr, t~maktx, m~mtart, m~meins,
*           m~zbrandcode,
*           m~zsalesbrand,
*           m~prodha,
*           m~zskugrcode,
*           m~zskugroup,
*           m~zskugrcodecrs,
*           m~zskugroupcrs,
*           m~zzmatcat,
*           m~zzschemep
*      FROM mara AS m
*      LEFT OUTER JOIN makt AS t ON t~matnr = m~matnr AND t~spras = @sy-langu
*      WHERE m~lvorm = @space
*        AND ( m~matnr  LIKE @lv_like
*              OR t~maktg LIKE @lv_like )
*        AND m~mtart         IN @lr_mt
*        AND m~zbrandcode    IN @lr_brand
*        AND m~prodha        IN @lr_prod
*        AND m~zskugrcodecrs IN @lr_crs
*        AND EXISTS ( SELECT matnr FROM marc
*                       WHERE matnr = m~matnr AND werks IN @lr_werks )
*      ORDER BY m~matnr
*      INTO CORRESPONDING FIELDS OF TABLE @et_entityset
*      UP TO 500 ROWS.
*
*    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
*                                     CHANGING  ct_data   = et_entityset ).
*  ENDMETHOD.
  ENDMETHOD.


  METHOD pkgactionset_create_entity.
    DATA ls_act TYPE zpkg_s_action.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_act ).
    TRY.
        NEW zcl_pkg_budget_calc( ls_act-email )->execute( CHANGING cs_act = ls_act ).
      CATCH zcx_pkg_bud INTO DATA(lx).
        pkg_raise( lx->get_text( ) ).
    ENDTRY.
    er_entity = ls_act.
  ENDMETHOD.


  METHOD pkgactionset_get_entityset.

  ENDMETHOD.


  METHOD pkgitemset_get_entityset.
    DATA: lv_email TYPE ad_smtpadr, lr_id TYPE ty_r_id, lv_id TYPE zpkg_bud_scen-scen_id.
    pkg_filter( EXPORTING io_ctx = io_tech_request_context IMPORTING ev_email = lv_email er_id = lr_id ).
    IF lr_id IS INITIAL.
      pkg_raise( 'ScenId filter is required' ).
    ENDIF.
    TRY.
        NEW zcl_pkg_budget_calc( lv_email )->auth( 'PKGDSP' ).
      CATCH zcx_pkg_bud INTO DATA(lx).
        pkg_raise( lx->get_text( ) ).
    ENDTRY.
    lv_id = lr_id[ 1 ]-low.
    et_entityset = NEW zcl_pkg_budget_calc( lv_email )->item_list( lv_id ).
  ENDMETHOD.


  METHOD pkgovrset_get_entityset.
    DATA: lv_email TYPE ad_smtpadr, lr_id TYPE ty_r_id, lv_id TYPE zpkg_bud_scen-scen_id.
    pkg_filter( EXPORTING io_ctx = io_tech_request_context IMPORTING ev_email = lv_email er_id = lr_id ).
    TRY.
        NEW zcl_pkg_budget_calc( lv_email )->auth( 'PKGDSP' ).
      CATCH zcx_pkg_bud INTO DATA(lx).
        pkg_raise( lx->get_text( ) ).
    ENDTRY.
    IF lr_id IS INITIAL.
      pkg_raise( 'ScenId filter is required' ).
    ENDIF.
    lv_id = lr_id[ 1 ]-low.
    et_entityset = NEW zcl_pkg_budget_calc( lv_email )->ovr_list( lv_id ).
  ENDMETHOD.


  METHOD pkgscenset_get_entityset.
    DATA: lv_email TYPE ad_smtpadr, lr_id TYPE ty_r_id.
    pkg_filter( EXPORTING io_ctx = io_tech_request_context IMPORTING ev_email = lv_email er_id = lr_id ).
    TRY.
        NEW zcl_pkg_budget_calc( lv_email )->auth( 'PKGDSP' ).
      CATCH zcx_pkg_bud INTO DATA(lx).
        pkg_raise( lx->get_text( ) ).
    ENDTRY.
    et_entityset = NEW zcl_pkg_budget_calc( lv_email )->scen_list( lr_id ).
  ENDMETHOD.


  METHOD pkg_filter.
    DATA lt_f TYPE /iwbep/t_mgw_select_option.
    FIELD-SYMBOLS <f> LIKE LINE OF lt_f.
    lt_f = io_ctx->get_filter( )->get_filter_select_options( ).
    LOOP AT lt_f ASSIGNING <f>.
      CASE <f>-property.
        WHEN 'EMAIL'.   ev_email = <f>-select_options[ 1 ]-low.
        WHEN 'SCEN_ID'. er_id = CORRESPONDING #( <f>-select_options ).
      ENDCASE.
    ENDLOOP.
  ENDMETHOD.


  METHOD pkg_raise.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING
        textid            = /iwbep/cx_mgw_busi_exception=>business_error
        message_unlimited = iv_text.
  ENDMETHOD.


  METHOD plancheckset_get_entityset.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_plan_checks( IMPORTING et_rows = et_entityset ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
  ENDMETHOD.


  METHOD planentryset_delete_entity.
    DATA: lv_plan  TYPE zdesc,
          lv_matnr TYPE matnr,
          lv_werks TYPE werks_d,
          lv_land1 TYPE land1,
          lv_n     TYPE string.

    LOOP AT it_key_tab INTO DATA(ls_k).
      lv_n = to_upper( ls_k-name ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_n WITH ''.
      CASE lv_n.
        WHEN 'PLAN1'.  lv_plan  = ls_k-value.
        WHEN 'MATNR'.  lv_matnr = |{ ls_k-value ALPHA = IN }|.
        WHEN 'WERKS'.  lv_werks = ls_k-value.
        WHEN 'LAND1'.  lv_land1 = ls_k-value.
      ENDCASE.
    ENDLOOP.

    TRY.
        DATA(ls_par) = build_params( it_filter = VALUE #( ) iv_mode = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->plan_delete( iv_plan = lv_plan iv_matnr = lv_matnr iv_werks = lv_werks iv_land1 = lv_land1 ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
  ENDMETHOD.


  METHOD planentryset_get_entityset.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->plan_entries( IMPORTING et_rows = et_entityset ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).
  ENDMETHOD.


  METHOD planentryset_update_entity.
    DATA: ls_entry TYPE zmm_cost_bom_s_plan,
          lv_n     TYPE string.

    io_data_provider->read_entry_data( IMPORTING es_data = ls_entry ).
    " the keys in the URL win over the body
    LOOP AT it_key_tab INTO DATA(ls_k).
      lv_n = to_upper( ls_k-name ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_n WITH ''.
      CASE lv_n.
        WHEN 'PLAN1'.  ls_entry-plan1 = ls_k-value.
        WHEN 'MATNR'.  ls_entry-matnr = |{ ls_k-value ALPHA = IN }|.
        WHEN 'WERKS'.  ls_entry-werks = ls_k-value.
        WHEN 'LAND1'.  ls_entry-land1 = ls_k-value.
      ENDCASE.
    ENDLOOP.

    TRY.
        DATA(ls_par) = build_params( it_filter = VALUE #( ) iv_mode = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->plan_update( ls_entry ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
    er_entity = ls_entry.
  ENDMETHOD.


  METHOD planheadset_get_entityset.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->plan_heads( IMPORTING et_rows = et_entityset ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
  ENDMETHOD.


  METHOD plansummaryset_get_entityset.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_plan_summary( IMPORTING et_rows = et_entityset ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
  ENDMETHOD.


  METHOD plantvhset_get_entityset.
    SELECT t~werks, t~name1, t~land1, c~localcurrency AS waers
      FROM t001w AS t
      LEFT OUTER JOIN zmm_plant_currency AS c ON c~plant = t~werks
      ORDER BY t~werks
      INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

    " a method call is not allowed inside DELETE ... WHERE, so loop backwards
    DATA(lv_idx) = lines( et_entityset ).
    WHILE lv_idx > 0.
      READ TABLE et_entityset INTO DATA(ls_p) INDEX lv_idx.
      IF zcl_mm_bom_cost_auth=>check_plant( ls_p-werks ) = abap_false.
        DELETE et_entityset INDEX lv_idx.
      ENDIF.
      lv_idx = lv_idx - 1.
    ENDWHILE.
  ENDMETHOD.


  METHOD planwipset_get_entityset.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'P' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_plan_wip( IMPORTING et_rows = et_entityset ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.
  ENDMETHOD.


  METHOD raise_busi.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING
        textid            = /iwbep/cx_mgw_busi_exception=>business_error
        message_unlimited = iv_text.
  ENDMETHOD.


  METHOD rateoptionset_get_entityset.
    DATA: lt_lines TYPE zmm_bom_tt_costline,
          lv_hit   TYPE abap_bool,
          lv_seq   TYPE i,
          lv_hw    TYPE werks_d,
          lv_hm    TYPE matnr,
          lv_n     TYPE string.

    " A) Gateway default expand: options of ONE cost line, answered from memory
    IF it_navigation_path IS NOT INITIAL.
      LOOP AT it_key_tab INTO DATA(ls_k).
        lv_n = to_upper( ls_k-name ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_n WITH ''.
        CASE lv_n.
          WHEN 'SEQNR'.   lv_seq = ls_k-value.
          WHEN 'HWERKS'.  lv_hw  = ls_k-value.
          WHEN 'HEADMAT'. lv_hm  = |{ ls_k-value ALPHA = IN }|.
        ENDCASE.
      ENDLOOP.
      LOOP AT mt_opts_buf INTO DATA(ls_b)
           WHERE seqnr = lv_seq AND hwerks = lv_hw AND headmat = lv_hm.
        APPEND ls_b TO et_entityset.
      ENDLOOP.
      RETURN.
    ENDIF.

    " B) direct call: RateOptionSet?$filter=<the same filter as the costing call>
    DATA(lt_flt) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA(lv_id)  = cache_key( lt_flt ).
    cache_get( EXPORTING iv_id = lv_id IMPORTING et_opts = et_entityset ev_hit = lv_hit ).
    IF lv_hit = abap_true.
      RETURN.                                   " about 0.3 s instead of a second costing run
    ENDIF.

    DATA(ls_par) = build_params( it_filter = lt_flt iv_mode = 'B' ).
    TRY.
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_costing( IMPORTING et_lines = lt_lines
                                       et_opts  = et_entityset ).
*        add_messages( lo_srv->get_messages( ) ).
        cache_put( iv_id = lv_id it_opts = et_entityset ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
      CATCH cx_root INTO DATA(lx_any).
        raise_busi( |Rate options failed: { lx_any->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD raterowset_get_entityset.
    TRY.
        DATA(ls_par) = build_params(
          it_filter = io_tech_request_context->get_filter( )->get_filter_select_options( )
          iv_mode   = 'R' ).
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_rates( IMPORTING et_rows = et_entityset ).
*        add_messages( lo_srv->get_messages( ) ).
*      CATCH zcx_mm_bom_cost INTO DATA(lx).
*        raise_busi( lx->get_text( ) ).
    ENDTRY.

    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).
  ENDMETHOD.


  METHOD rmpmrowset_get_entityset.
    DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA(ls_par)    = build_params( it_filter = lt_filter iv_mode = 'M' ).

    " a plant or at least one material must be chosen
    IF ls_par-werks IS INITIAL AND ls_par-matnr IS INITIAL.
      raise_busi( |Select a plant or at least one material (MatnrIn or WerksIn)| ).
    ENDIF.

    " default: include freight when a date range is sent
    IF ls_par-incl_frt = abap_false AND ls_par-budat IS NOT INITIAL.
      ls_par-incl_frt = abap_true.
    ENDIF.

    TRY.
        DATA(lo_srv) = NEW zcl_mm_bom_cost_service( ls_par ).
        lo_srv->run_rmpm( IMPORTING et_rows = et_entityset ).
*      add_messages( lo_srv->get_messages( ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |RM and PM rows failed: { lx->get_text( ) }| ).
    ENDTRY.

    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( et_entityset ).
    ENDIF.
    /iwbep/cl_mgw_data_util=>paging( EXPORTING is_paging = is_paging
                                     CHANGING  ct_data   = et_entityset ).
  ENDMETHOD.


  METHOD soareavhset_get_entityset.
    et_entityset = NEW zcl_mm_cogm_soprice( NEW zcl_mm_bom_cost_util( ) )->areas(
                     so_in( io_tech_request_context->get_filter( )->get_filter_select_options( ) ) ).
  ENDMETHOD.


  METHOD socondset_get_entityset.
    et_entityset = NEW zcl_mm_cogm_soprice( NEW zcl_mm_bom_cost_util( ) )->rules( ).
  ENDMETHOD.


  METHOD sofiltervhset_get_entityset.
    TRY.
        et_entityset = NEW zcl_mm_cogm_soprice( NEW zcl_mm_bom_cost_util( ) )->values(
                         so_in( io_tech_request_context->get_filter( )->get_filter_select_options( ) ) ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Filter values failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD sopriceset_get_entityset.
    DATA(ls_in) = so_in( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    IF ls_in-vkorg IS INITIAL.
      raise_busi( |Select a sales organisation (filter VkorgIn)| ).
    ENDIF.
    TRY.
        NEW zcl_mm_cogm_soprice( NEW zcl_mm_bom_cost_util( ) )->read(
          EXPORTING is_in = ls_in
          IMPORTING et_price = et_entityset et_msg = DATA(lt_m) ).
        LOOP AT lt_m INTO DATA(lv_m) FROM 1 TO 20.
          mo_context->get_message_container( )->add_message_text_only( iv_msg_type = 'W' iv_msg_text = CONV #( lv_m ) ).
        ENDLOOP.
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Sales price failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD sopricingset_get_entityset.
    TRY.
        NEW zcl_mm_cogm_soprice( NEW zcl_mm_bom_cost_util( ) )->read(
          EXPORTING is_in = so_in( io_tech_request_context->get_filter( )->get_filter_select_options( ) )
          IMPORTING et_cond = et_entityset ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Pricing of the selected orders failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD soprocset_get_entityset.
    DATA(ls_in) = so_in( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    et_entityset = NEW zcl_mm_cogm_soprice( NEW zcl_mm_bom_cost_util( ) )->procedure( ls_in-kalsm ).
  ENDMETHOD.


  METHOD so_in.
    DATA lv_up TYPE string.
    LOOP AT it_filter INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      lv_up = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_up WITH ''.
      DATA(lv_low) = CONV string( ls_f-select_options[ 1 ]-low ).
      CASE lv_up.
        WHEN 'MATNRIN'.   rs_in-matnr = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKSIN'.   rs_in-werks = CORRESPONDING #( ls_f-select_options ).
        WHEN 'VKORGIN'.   rs_in-vkorg = CORRESPONDING #( ls_f-select_options ).
        WHEN 'VTWEGIN'.   rs_in-vtweg = CORRESPONDING #( ls_f-select_options ).
        WHEN 'DAYSBACK'.  rs_in-days = lv_low.
        WHEN 'DATETO'.    rs_in-date_to = lv_low.
        WHEN 'KINDIN'.    rs_in-kind = lv_low.
        WHEN 'KALSMIN'.   rs_in-kalsm = lv_low.
        WHEN 'ONLYORD'.   rs_in-only_ord = lv_low.
        WHEN 'SEGMENTIN'. LOOP AT ls_f-select_options INTO DATA(s1). APPEND VALUE #( sign = 'I' option = s1-option low = s1-low high = s1-high ) TO rs_in-segment. ENDLOOP.
        WHEN 'AUARTIN'.   LOOP AT ls_f-select_options INTO DATA(a1). APPEND VALUE #( sign = 'I' option = a1-option low = a1-low high = a1-high ) TO rs_in-auart. ENDLOOP.
        WHEN 'AUARTEX'.   LOOP AT ls_f-select_options INTO DATA(a2). APPEND VALUE #( sign = 'E' option = a2-option low = a2-low high = a2-high ) TO rs_in-auart. ENDLOOP.
        WHEN 'PSTYVIN'.   LOOP AT ls_f-select_options INTO DATA(p1). APPEND VALUE #( sign = 'I' option = p1-option low = p1-low high = p1-high ) TO rs_in-pstyv. ENDLOOP.
        WHEN 'PSTYVEX'.   LOOP AT ls_f-select_options INTO DATA(p2). APPEND VALUE #( sign = 'E' option = p2-option low = p2-low high = p2-high ) TO rs_in-pstyv. ENDLOOP.
        WHEN 'KDGRPIN'.   LOOP AT ls_f-select_options INTO DATA(g1). APPEND VALUE #( sign = 'I' option = g1-option low = g1-low high = g1-high ) TO rs_in-kdgrp. ENDLOOP.
        WHEN 'KDGRPEX'.   LOOP AT ls_f-select_options INTO DATA(g2). APPEND VALUE #( sign = 'E' option = g2-option low = g2-low high = g2-high ) TO rs_in-kdgrp. ENDLOOP.
        WHEN 'KUNNRIN'.   LOOP AT ls_f-select_options INTO DATA(k1). APPEND VALUE #( sign = 'I' option = k1-option low = k1-low high = k1-high ) TO rs_in-kunnr. ENDLOOP.
        WHEN 'KUNNREX'.   LOOP AT ls_f-select_options INTO DATA(k2). APPEND VALUE #( sign = 'E' option = k2-option low = k2-low high = k2-high ) TO rs_in-kunnr. ENDLOOP.
      ENDCASE.
    ENDLOOP.
    LOOP AT rs_in-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
      IF <m>-high IS NOT INITIAL. <m>-high = |{ <m>-high ALPHA = IN }|. ENDIF.
    ENDLOOP.
    LOOP AT rs_in-kunnr ASSIGNING FIELD-SYMBOL(<k>).
      <k>-low = |{ <k>-low ALPHA = IN }|.
      IF <k>-high IS NOT INITIAL. <k>-high = |{ <k>-high ALPHA = IN }|. ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD waccompareset_get_entityset.
    DATA(ls_par) = wac_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    ls_par-incl_cmp = abap_true.
    TRY.
        NEW zcl_mm_wac_service( ls_par )->run_rows( IMPORTING et_cmp = et_entityset ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Comparison failed: { lx->get_text( ) }| ).
    ENDTRY.
    IF ls_par-src IS NOT INITIAL. DELETE et_entityset WHERE src <> ls_par-src. ENDIF.
    IF ls_par-grp IS NOT INITIAL. DELETE et_entityset WHERE grp <> ls_par-grp. ENDIF.
  ENDMETHOD.


  METHOD waccompset_get_entityset.
    DATA(ls_par) = wac_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ).
    ls_par-incl_cmp = abap_true.
    TRY.
        NEW zcl_mm_wac_service( ls_par )->run_rows( IMPORTING et_comp = et_entityset ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Component comparison failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD wacdocset_get_entityset.
    TRY.
        NEW zcl_mm_wac_service( wac_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ) )->run_docs( IMPORTING et_docs = et_entityset ).
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Document list failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD wacrowset_get_entityset.
    TRY.
        DATA(lo) = NEW zcl_mm_wac_service( wac_par( io_tech_request_context->get_filter( )->get_filter_select_options( ) ) ).
        lo->run_rows( IMPORTING et_rows = et_entityset ).
        DATA(lo_msg) = mo_context->get_message_container( ).
        LOOP AT lo->get_messages( ) INTO DATA(lv_m) FROM 1 TO 50.
          lo_msg->add_message_text_only( iv_msg_type = 'W' iv_msg_text = CONV #( lv_m ) ).
        ENDLOOP.
      CATCH cx_root INTO DATA(lx).
        raise_busi( |Weighted-average report failed: { lx->get_text( ) }| ).
    ENDTRY.
  ENDMETHOD.


  METHOD wac_par.
    rs_par = VALUE #( incl_cmp = abap_false ).
    LOOP AT it_filter INTO DATA(ls_f).
      CHECK lines( ls_f-select_options ) > 0.
      DATA(lv_p) = to_upper( CONV string( ls_f-property ) ).
      REPLACE ALL OCCURRENCES OF '_' IN lv_p WITH ''.
      DATA(lv_low) = CONV string( ls_f-select_options[ 1 ]-low ).
      CASE lv_p.
        WHEN 'MATNR'.    rs_par-matnr  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'WERKS'.    rs_par-werks  = CORRESPONDING #( ls_f-select_options ).
        WHEN 'PRODHA'.   rs_par-prodha = CORRESPONDING #( ls_f-select_options ).
        WHEN 'DATEFROM'. rs_par-date_from = lv_low.
        WHEN 'DATETO'.   rs_par-date_to   = lv_low.
        WHEN 'INCLCMP'.  rs_par-incl_cmp  = xsdbool( lv_low = 'X' OR lv_low = 'true' ).
        WHEN 'INCLUTIL'. rs_par-incl_util = xsdbool( lv_low = 'X' OR lv_low = 'true' ).   " activity quantities (EDSK9B0EU6)
        WHEN 'VARPCTIN'.  rs_par-var_pct  = lv_low.
        WHEN 'VARHIGHIN'. rs_par-var_high = lv_low.
        WHEN 'SRCIN'.    rs_par-src = lv_low.
        WHEN 'GRPIN'.    rs_par-grp = lv_low.
      ENDCASE.
    ENDLOOP.
    LOOP AT rs_par-matnr ASSIGNING FIELD-SYMBOL(<m>).
      <m>-low = |{ <m>-low ALPHA = IN }|.
      IF <m>-high IS NOT INITIAL. <m>-high = |{ <m>-high ALPHA = IN }|. ENDIF.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.