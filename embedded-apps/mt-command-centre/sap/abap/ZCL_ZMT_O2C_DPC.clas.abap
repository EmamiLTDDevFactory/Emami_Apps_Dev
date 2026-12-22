"! Data provider of OData service ZMT_O2C_SRV (MT Command Centre). Model: ZCL_ZMT_O2C_MPC.
"!  - CDS entity sets: served by SADL (same call SEGW generates for a Referenced Data Source): paging, $filter,
"!    $orderby run in the database and the CDS access controls (DCL) apply.
"!  - Table-function sets (AMDP, HANA): the parameters come from $filter; an authorisation check per call
"!    (table functions do not take DCL), then $top / $skip.
"!  - B2bSubstituteSet: computed by the B2B engine.
"!  - DocRequestSet (POST): one idempotent request that creates SAP documents (ZCL_MT_O2C_DOC) or runs the retailer
"!    PO engine (ZCL_MT_B2B_SO_ENGINE). GET returns nothing (used for the CSRF token).
CLASS zcl_zmt_o2c_dpc DEFINITION PUBLIC INHERITING FROM /iwbep/cl_mgw_push_abs_data CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_sadl_gw_dpc_util.
    METHODS /iwbep/if_mgw_appl_srv_runtime~get_entityset REDEFINITION.
    METHODS /iwbep/if_mgw_appl_srv_runtime~get_entity REDEFINITION.
    METHODS /iwbep/if_mgw_appl_srv_runtime~create_entity REDEFINITION.

  PROTECTED SECTION.
    METHODS check_subscription_authority REDEFINITION.

  PRIVATE SECTION.
    "! First "eq" value of a filter property (ABAP field name, upper case); blank if none.
    CLASS-METHODS filter_value
      IMPORTING it_sel TYPE /iwbep/t_mgw_select_option iv_property TYPE string
      RETURNING VALUE(rv) TYPE string.
    CLASS-METHODS fail IMPORTING iv_text TYPE string RAISING /iwbep/cx_mgw_busi_exception.
    "! $skip / $top on an internal table (the table functions return the full answer for one plant / material).
    METHODS page CHANGING ct TYPE STANDARD TABLE is_paging TYPE /iwbep/s_mgw_paging.
ENDCLASS.



CLASS zcl_zmt_o2c_dpc IMPLEMENTATION.

  METHOD if_sadl_gw_dpc_util~get_dpc.
    ro_dpc = cl_sadl_gw_dpc_factory=>create_for_sadl( iv_sadl_xml  = zcl_zmt_o2c_mpc=>sadl_xml( )
                                                      iv_timestamp = zcl_zmt_o2c_mpc=>gc_generated
                                                      iv_uuid      = 'ZMT_O2C'
                                                      io_context   = me->mo_context ).
  ENDMETHOD.

  METHOD check_subscription_authority.
    " no push subscriptions on this service (as SEGW generates it)
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_not_impl_exc
      EXPORTING textid = /iwbep/cx_mgw_not_impl_exc=>method_not_implemented method = 'CHECK_SUBSCRIPTION_AUTHORITY'.
  ENDMETHOD.

  METHOD filter_value.
    READ TABLE it_sel INTO DATA(ls_sel) WITH KEY property = iv_property.
    IF sy-subrc = 0.
      READ TABLE ls_sel-select_options INTO DATA(ls_opt) INDEX 1.
      IF sy-subrc = 0 AND ls_opt-option = 'EQ'.
        rv = ls_opt-low.
      ENDIF.
    ENDIF.
  ENDMETHOD.

  METHOD fail.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error message = CONV bapi_msg( iv_text ).
  ENDMETHOD.

  METHOD page.
    IF is_paging-skip > 0.
      DELETE ct FROM 1 TO is_paging-skip.
    ENDIF.
    IF is_paging-top > 0 AND lines( ct ) > is_paging-top.
      DELETE ct FROM is_paging-top + 1.
    ENDIF.
  ENDMETHOD.

  METHOD /iwbep/if_mgw_appl_srv_runtime~get_entityset.
    DATA(lv_set) = io_tech_request_context->get_entity_set_name( ).
    DATA(lt_sel) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA(ls_paging) = is_paging.

    CASE lv_set.
      WHEN 'AvailabilitySet' OR 'BatchStockSet'.
        DATA(lv_werks) = CONV werks_d( filter_value( it_sel = lt_sel iv_property = `PLANT` ) ).
        DATA(lv_matnr) = CONV matnr( filter_value( it_sel = lt_sel iv_property = `MATERIAL` ) ).
        IF lv_werks IS INITIAL OR lv_matnr IS INITIAL.
          fail( `Filter on Plant and Material is required` ).
        ENDIF.
        lv_matnr = |{ lv_matnr ALPHA = IN }|.
        AUTHORITY-CHECK OBJECT 'M_MATE_WRK' ID 'ACTVT' FIELD '03' ID 'WERKS' FIELD lv_werks.
        IF sy-subrc <> 0.
          fail( |No authorisation for plant { lv_werks }| ).
        ENDIF.
        IF lv_set = 'AvailabilitySet'.
          SELECT * FROM ztf_mt_availability( p_werks = @lv_werks, p_matnr = @lv_matnr ) INTO TABLE @DATA(lt_av).
          page( CHANGING ct = lt_av is_paging = ls_paging ).
          copy_data_to_ref( EXPORTING is_data = lt_av CHANGING cr_data = er_entityset ).
        ELSE.
          SELECT * FROM ztf_mt_batchstock( p_werks = @lv_werks, p_matnr = @lv_matnr ) INTO TABLE @DATA(lt_bs).
          page( CHANGING ct = lt_bs is_paging = ls_paging ).
          copy_data_to_ref( EXPORTING is_data = lt_bs CHANGING cr_data = er_entityset ).
        ENDIF.

      WHEN 'BopWorklistSet'.
        DATA(lv_vkorg) = CONV vkorg( filter_value( it_sel = lt_sel iv_property = `SALESORG` ) ).
        DATA(lv_vtweg) = CONV vtweg( filter_value( it_sel = lt_sel iv_property = `DISTCHANNEL` ) ).
        DATA(lv_plant) = CONV werks_d( filter_value( it_sel = lt_sel iv_property = `PLANT` ) ).
        IF lv_vkorg IS INITIAL.
          fail( `Filter on SalesOrg is required` ).
        ENDIF.
        AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD lv_vkorg ID 'VTWEG' DUMMY ID 'SPART' DUMMY ID 'ACTVT' FIELD '03'.
        IF sy-subrc <> 0.
          fail( |No authorisation for sales organisation { lv_vkorg }| ).
        ENDIF.
        SELECT * FROM ztf_mt_bopworklist( p_vkorg = @lv_vkorg, p_werks = @lv_plant ) INTO TABLE @DATA(lt_wl).
        IF lv_vtweg IS NOT INITIAL.
          DELETE lt_wl WHERE distchannel <> lv_vtweg.
        ENDIF.
        page( CHANGING ct = lt_wl is_paging = ls_paging ).
        copy_data_to_ref( EXPORTING is_data = lt_wl CHANGING cr_data = er_entityset ).

      WHEN 'LastShippedBatchSet'.
        DATA(lv_kunnr) = CONV kunnr( filter_value( it_sel = lt_sel iv_property = `SOLDTO` ) ).
        DATA(lv_mat) = CONV matnr( filter_value( it_sel = lt_sel iv_property = `MATERIAL` ) ).
        IF lv_kunnr IS INITIAL OR lv_mat IS INITIAL.
          fail( `Filter on SoldTo and Material is required` ).
        ENDIF.
        lv_kunnr = |{ lv_kunnr ALPHA = IN }|.
        lv_mat = |{ lv_mat ALPHA = IN }|.
        AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' DUMMY ID 'VTWEG' DUMMY ID 'SPART' DUMMY ID 'ACTVT' FIELD '03'.
        IF sy-subrc <> 0.
          fail( `No authorisation to display sales documents` ).
        ENDIF.
        SELECT * FROM ztf_mt_lastshippedbatch( p_kunnr = @lv_kunnr, p_matnr = @lv_mat ) INTO TABLE @DATA(lt_ls).
        copy_data_to_ref( EXPORTING is_data = lt_ls CHANGING cr_data = er_entityset ).

      WHEN 'B2bSubstituteSet'.
        DATA(lv_po) = CONV bstkd( filter_value( it_sel = lt_sel iv_property = `PO_NO` ) ).
        DATA(lv_item) = CONV ebelp( filter_value( it_sel = lt_sel iv_property = `PO_ITEM` ) ).
        IF lv_po IS INITIAL OR lv_item IS INITIAL.
          fail( `Filter on PoNo and PoItem is required` ).
        ENDIF.
        SELECT SINGLE sales_org, distr_channel, division FROM zb2b_po_header WHERE po_no = @lv_po INTO @DATA(ls_h).
        AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_h-sales_org ID 'VTWEG' FIELD ls_h-distr_channel
                                            ID 'SPART' FIELD ls_h-division ID 'ACTVT' FIELD '03'.
        IF sy-subrc <> 0.
          fail( `No authorisation for this retailer PO` ).
        ENDIF.
        DATA lt_sub TYPE STANDARD TABLE OF zcl_zmt_o2c_mpc=>ts_substitute WITH EMPTY KEY.
        DATA(lt_cand) = zcl_mt_b2b_so_engine=>substitutes( iv_po_no = lv_po iv_po_item = lv_item ).
        LOOP AT lt_cand INTO DATA(ls_s).
          APPEND VALUE #( po_no = lv_po po_item = lv_item material = ls_s-material material_text = ls_s-text crs = ls_s-crs
                          level = ls_s-level fresh_qty = ls_s-fresh_qty enough = ls_s-enough batch = ls_s-batch mrp = ls_s-mrp
                          remaining_pct = ls_s-remaining_pct ) TO lt_sub.
        ENDLOOP.
        copy_data_to_ref( EXPORTING is_data = lt_sub CHANGING cr_data = er_entityset ).

      WHEN 'DocRequestSet'.
        " only used to fetch the CSRF token ($top=0)
        DATA lt_none TYPE STANDARD TABLE OF zcl_zmt_o2c_mpc=>ts_docrequest WITH EMPTY KEY.
        copy_data_to_ref( EXPORTING is_data = lt_none CHANGING cr_data = er_entityset ).

      WHEN OTHERS.
        " SADL: typed result table of the CDS view behind the set
        DATA(lv_cds) = zcl_zmt_o2c_mpc=>cds_of( CONV #( lv_set ) ).
        IF lv_cds IS INITIAL.
          fail( |Entity set { lv_set } is not offered| ).
        ENDIF.
        DATA lr_tab TYPE REF TO data.
        CREATE DATA lr_tab TYPE STANDARD TABLE OF (lv_cds).
        ASSIGN lr_tab->* TO FIELD-SYMBOL(<lt_tab>).
        if_sadl_gw_dpc_util~get_dpc( )->get_entityset( EXPORTING io_tech_request_context = io_tech_request_context
                                                       IMPORTING et_data                = <lt_tab>
                                                                 es_response_context    = es_response_context ).
        er_entityset = lr_tab.
    ENDCASE.
  ENDMETHOD.

  METHOD /iwbep/if_mgw_appl_srv_runtime~get_entity.
    DATA(lv_cds) = zcl_zmt_o2c_mpc=>cds_of( CONV #( io_tech_request_context->get_entity_set_name( ) ) ).
    IF lv_cds IS INITIAL.
      fail( `Read the entity set with $filter instead` ).
    ENDIF.
    DATA lr_row TYPE REF TO data.
    CREATE DATA lr_row TYPE (lv_cds).
    ASSIGN lr_row->* TO FIELD-SYMBOL(<ls_row>).
    if_sadl_gw_dpc_util~get_dpc( )->get_entity( EXPORTING io_tech_request_context = io_tech_request_context
                                                IMPORTING es_data                = <ls_row> ).
    er_entity = lr_row.
  ENDMETHOD.

  METHOD /iwbep/if_mgw_appl_srv_runtime~create_entity.
    IF io_tech_request_context->get_entity_set_name( ) <> 'DocRequestSet'.
      fail( `This entity set is read only` ).
    ENDIF.
    DATA ls_req TYPE zcl_zmt_o2c_mpc=>ts_docrequest.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_req ).
    IF ls_req-request_id IS INITIAL OR strlen( ls_req-payload ) > 4000000.
      fail( `RequestId missing or payload too large` ).
    ENDIF.
    IF NOT matches( val = ls_req-action regex = `[A-Z][A-Z0-9_]{2,19}` ).   " the classes answer "not offered" for an action they do not build
      fail( `Unknown action` ).
    ENDIF.
    " Emami Apps user (for the idempotency / audit row); the SAP authorisation is that of the gateway user
    DATA(lo_facade) = CAST /iwbep/if_mgw_dp_int_facade( /iwbep/if_mgw_conv_srv_runtime~get_dp_facade( ) ).
    DATA(lt_headers) = lo_facade->get_request_header( ).
    DATA(lv_user) = CONV zmt_app_user( to_lower( VALUE string( lt_headers[ name = 'x-emami-user' ]-value OPTIONAL ) ) ).
    DATA(lv_test) = xsdbool( ls_req-test_run = 'X' ).
    IF ls_req-action CP 'B2B_*'.
      ls_req-result = zcl_mt_b2b_so_engine=>process( iv_request_id = CONV #( ls_req-request_id ) iv_action = CONV #( ls_req-action )
                                                     iv_test_run = lv_test iv_payload = ls_req-payload iv_app_user = lv_user ).
    ELSE.
      ls_req-result = zcl_mt_o2c_doc=>process( iv_request_id = CONV #( ls_req-request_id ) iv_action = CONV #( ls_req-action )
                                               iv_test_run = lv_test iv_payload = ls_req-payload iv_app_user = lv_user ).
    ENDIF.
    ls_req-status = 'DONE'.
    CLEAR ls_req-payload.   " do not echo the request back
    copy_data_to_ref( EXPORTING is_data = ls_req CHANGING cr_data = er_entity ).
  ENDMETHOD.

ENDCLASS.
