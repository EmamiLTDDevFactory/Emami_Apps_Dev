*"----------------------------------------------------------------------
*" Function group ZMT_O2C, function module Z_MT_IDEMP_SAVE
*" Processing type: UPDATE MODULE, start immediately (V1).
*" Called IN UPDATE TASK by ZCL_MT_O2C_DOC so the idempotency row commits in the same LUW as the document.
*"----------------------------------------------------------------------
FUNCTION z_mt_idemp_save
  IMPORTING
    VALUE(iv_request_id) TYPE zmt_request_id
    VALUE(iv_ref)        TYPE zmt_doc_ref
    VALUE(iv_action)     TYPE zmt_action
    VALUE(iv_app_user)   TYPE zmt_app_user
    VALUE(iv_result)     TYPE string.

  DATA ls_row TYPE zmt_doc_idemp.
  ls_row = VALUE #( request_id = iv_request_id ref = iv_ref action = iv_action app_user = iv_app_user
                    created_by = sy-uname result_json = iv_result ).
  GET TIME STAMP FIELD ls_row-created_at.
  INSERT zmt_doc_idemp FROM ls_row.
  IF sy-subrc <> 0.
    " a second commit for the same key means the lock was bypassed: stop the LUW, the document is not written
    MESSAGE e001(00) WITH 'Duplicate MT request' iv_request_id iv_ref.
  ENDIF.
ENDFUNCTION.
