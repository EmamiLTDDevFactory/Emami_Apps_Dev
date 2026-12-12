FUNCTION /INOWITS/M_TRANSID_GENERATE
  IMPORTING
    VALUE(IV_APP_ID) TYPE /INOWITS/M_TRANS-APP_ID
    VALUE(IV_DRAFT) TYPE I OPTIONAL
    VALUE(IV_OBJ_VALUE) TYPE /INOWITS/OBJ_VALUE OPTIONAL
    VALUE(IV_USER) TYPE UNAME OPTIONAL
    IV_GEN_TYPE TYPE /INOWITS/WF_GEN_TYPE OPTIONAL
    IV_GEN_FIELD TYPE /INOWITS/WF_GEN_FIELD OPTIONAL
    IV_GEN_FIELD2 TYPE /INOWITS/WF_GEN_FIELD2 OPTIONAL
  EXPORTING
    VALUE(EV_TRANS_ID) TYPE /INOWITS/M_TRANS-TRANSID.




  DATA lv_transid         TYPE      /inowits/m_trans-transid.
  DATA ls_trans           TYPE      /inowits/m_trans VALUE 0.
  DATA ls_trans_i TYPE /inowits/trans_i .
  DATA lv_transid1     TYPE /inowits/transid.
  DATA lv_transid2    TYPE /inowits/transid.


  WAIT UP TO 1 SECONDS.
  SELECT MAX( sub_trans )
  FROM /inowits/mass_t
  INTO lv_transid1.

  WAIT UP TO 1 SECONDS.
  SELECT MAX( transid )
  FROM /inowits/m_trans
  INTO lv_transid2.

  IF lv_transid1 GT lv_transid2.
    MOVE lv_transid1 TO lv_transid.
  ELSE.
    MOVE lv_transid2 TO lv_transid.
  ENDIF.

  ls_trans-app_id     = iv_app_id.
  ls_trans-obj_value  = iv_obj_value.

  SELECT SINGLE transid FROM /inowits/m_trans
                        INTO @DATA(lv_trans)
                        WHERE transid EQ @lv_transid.
  IF sy-subrc EQ 0.
    lv_transid = lv_transid + 1.
  ENDIF.
  SELECT SINGLE transid FROM /inowits/mass_t
                        INTO lv_trans
                        WHERE transid EQ lv_transid
                          OR sub_trans EQ lv_transid.
  IF sy-subrc EQ 0.
    lv_transid = lv_transid + 1.
  ENDIF.

  ls_trans-transid    = lv_transid.

  IF iv_draft EQ '1'.
    ls_trans-status     = '00'. " Save as Draft

  ELSE.
    ls_trans-status     = '01'. " Requested
  ENDIF.

  IF iv_user IS INITIAL.

    ls_trans-user_id    = sy-uname.

  ELSE.
    ls_trans-user_id    = iv_user.
  ENDIF.

  ls_trans-end_date   = sy-datum.
  ls_trans-end_time   = sy-uzeit.
  ls_trans-gen_type = iv_gen_type.
  ls_trans-gen_field = iv_gen_field.
  ls_trans-gen_field2 = iv_gen_field2.

  INSERT INTO /inowits/m_trans VALUES ls_trans.

  ev_trans_id = ls_trans-transid.

ENDFUNCTION.