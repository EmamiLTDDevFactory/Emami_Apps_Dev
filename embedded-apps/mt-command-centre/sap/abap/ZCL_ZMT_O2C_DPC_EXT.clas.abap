"! Gateway data provider extension for ZMT_O2C_SRV (SEGW project ZMT_O2C).
"! Only the methods that need code are shown; every read entity set is mapped in SEGW to a CDS view
"! (Map to Data Source -> CDS / table function), so it needs no ABAP: paging, $filter, $select run in HANA.
CLASS zcl_zmt_o2c_dpc_ext DEFINITION PUBLIC INHERITING FROM zcl_zmt_o2c_dpc CREATE PUBLIC.
  PROTECTED SECTION.
    METHODS docrequestset_create_entity REDEFINITION.
    METHODS docrequestset_get_entityset REDEFINITION.
ENDCLASS.

CLASS zcl_zmt_o2c_dpc_ext IMPLEMENTATION.

  METHOD docrequestset_create_entity.
    DATA ls_req TYPE zcl_zmt_o2c_mpc=>ts_docrequest.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_req ).
    IF ls_req-request_id IS INITIAL OR strlen( ls_req-payload ) > 4000000.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error
        message = 'RequestId missing or payload too large'.
    ENDIF.
    IF NOT matches( val = ls_req-action regex = 'CREATE_SO|CREATE_DELIVERY|POST_GI|CREATE_BILLING' ).
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error
        message = 'Unknown action'.
    ENDIF.
    " Emami Apps user (for the idempotency / audit row); the SAP authorisation is that of the gateway user
    DATA(lt_headers) = /iwbep/if_mgw_conv_srv_runtime~get_dp_facade( )->get_request_header( ).
    DATA(lv_user) = CONV zmt_app_user( VALUE #( lt_headers[ name = 'x-emami-user' ]-value OPTIONAL ) ).
    ls_req-result = zcl_mt_o2c_doc=>process( iv_request_id = ls_req-request_id iv_action = ls_req-action
                                             iv_test_run = xsdbool( ls_req-test_run = 'X' ) iv_payload = ls_req-payload iv_app_user = lv_user ).
    ls_req-status = 'DONE'.
    CLEAR ls_req-payload.   " do not echo the request back
    er_entity = ls_req.
  ENDMETHOD.

  METHOD docrequestset_get_entityset.
    " used only for the CSRF token fetch ($top=0): returns nothing
    CLEAR et_entityset.
  ENDMETHOD.

ENDCLASS.
