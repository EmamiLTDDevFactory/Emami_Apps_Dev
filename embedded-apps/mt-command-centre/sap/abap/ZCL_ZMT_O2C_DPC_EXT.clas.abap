"! Gateway data provider extension for ZMT_O2C_SRV (SEGW project ZMT_O2C).
"! Only the methods that need code are shown; every read entity set is mapped in SEGW to a CDS view
"! (Map to Data Source -> CDS / table function), so it needs no ABAP: paging, $filter, $select run in HANA.
"! Retailer POs: B2bPoSet, B2bLineSet, B2bRuleSet, B2bRunSet are CDS-mapped too (ZI_MT_B2b*); only
"! B2bSubstituteSet is computed (the same evaluation as the engine, for each candidate material).
CLASS zcl_zmt_o2c_dpc_ext DEFINITION PUBLIC INHERITING FROM zcl_zmt_o2c_dpc CREATE PUBLIC.
  PROTECTED SECTION.
    METHODS docrequestset_create_entity REDEFINITION.
    METHODS docrequestset_get_entityset REDEFINITION.
    METHODS b2bsubstituteset_get_entityset REDEFINITION.
ENDCLASS.

CLASS zcl_zmt_o2c_dpc_ext IMPLEMENTATION.

  METHOD docrequestset_create_entity.
    DATA ls_req TYPE zcl_zmt_o2c_mpc=>ts_docrequest.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_req ).
    IF ls_req-request_id IS INITIAL OR strlen( ls_req-payload ) > 4000000.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error
        message = 'RequestId missing or payload too large'.
    ENDIF.
    IF NOT matches( val = ls_req-action regex = 'CREATE_SO|CREATE_DELIVERY|POST_GI|CREATE_BILLING|B2B_RUN|B2B_LINE|B2B_RULE_SAVE' ).
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error
        message = 'Unknown action'.
    ENDIF.
    " Emami Apps user (for the idempotency / audit row); the SAP authorisation is that of the gateway user
    DATA(lt_headers) = /iwbep/if_mgw_conv_srv_runtime~get_dp_facade( )->get_request_header( ).
    DATA(lv_user) = CONV zmt_app_user( VALUE #( lt_headers[ name = 'x-emami-user' ]-value OPTIONAL ) ).
    IF ls_req-action CP 'B2B_*'.
      ls_req-result = zcl_mt_b2b_so_engine=>process( iv_request_id = ls_req-request_id iv_action = ls_req-action
                                                     iv_test_run = xsdbool( ls_req-test_run = 'X' ) iv_payload = ls_req-payload iv_app_user = lv_user ).
    ELSE.
      ls_req-result = zcl_mt_o2c_doc=>process( iv_request_id = ls_req-request_id iv_action = ls_req-action
                                               iv_test_run = xsdbool( ls_req-test_run = 'X' ) iv_payload = ls_req-payload iv_app_user = lv_user ).
    ENDIF.
    ls_req-status = 'DONE'.
    CLEAR ls_req-payload.   " do not echo the request back
    er_entity = ls_req.
  ENDMETHOD.

  METHOD docrequestset_get_entityset.
    " used only for the CSRF token fetch ($top=0): returns nothing
    CLEAR et_entityset.
  ENDMETHOD.

  METHOD b2bsubstituteset_get_entityset.
    " $filter=PoNo eq '...' and PoItem eq '00010' (both required)
    DATA(lt_sel) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
    DATA(lv_po) = CONV bstkd( VALUE #( lt_sel[ property = 'PO_NO' ]-select_options[ 1 ]-low OPTIONAL ) ).
    DATA(lv_item) = CONV ebelp( VALUE #( lt_sel[ property = 'PO_ITEM' ]-select_options[ 1 ]-low OPTIONAL ) ).
    IF lv_po IS INITIAL OR lv_item IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error
        message = 'Filter on PoNo and PoItem is required'.
    ENDIF.
    SELECT SINGLE h~sales_org, h~distr_channel, h~division FROM zb2b_po_header AS h WHERE h~po_no = @lv_po INTO @DATA(ls_h).
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_h-sales_org ID 'VTWEG' FIELD ls_h-distr_channel
                                        ID 'SPART' FIELD ls_h-division ID 'ACTVT' FIELD '03'.
    IF sy-subrc <> 0. RETURN. ENDIF.
    LOOP AT zcl_mt_b2b_so_engine=>substitutes( iv_po_no = lv_po iv_po_item = lv_item ) INTO DATA(ls_s).
      APPEND VALUE #( po_no = lv_po po_item = lv_item material = ls_s-material material_text = ls_s-text crs = ls_s-crs level = ls_s-level
                      fresh_qty = ls_s-fresh_qty enough = ls_s-enough batch = ls_s-batch mrp = ls_s-mrp remaining_pct = ls_s-remaining_pct ) TO et_entityset.
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
