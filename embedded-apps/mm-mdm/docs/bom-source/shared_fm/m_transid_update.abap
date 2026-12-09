FUNCTION /INOWITS/M_TRANSID_UPDATE
  IMPORTING
    VALUE(IV_TRANS_ID) TYPE /INOWITS/TRANSID_ST-TRANSID
    VALUE(IV_APP_ID) TYPE /INOWITS/M_TRANS-APP_ID OPTIONAL
    VALUE(IV_ROLE_ID) TYPE /INOWITS/ROLE_ID
    IV_LEVEL TYPE /INOWITS/_LVL
    IV_TOP_WI_ID TYPE SWW_WIID OPTIONAL
    IV_STATUS TYPE /INOWITS/MDM_ITEM_STATUS OPTIONAL
    VALUE(IV_TYPE_LVL) TYPE /INOWITS/WF_TYPE_LVL OPTIONAL
    VALUE(IV_UNAME) TYPE SY-UNAME OPTIONAL
    VALUE(IV_REINITIATE) TYPE CHAR1 OPTIONAL
  EXPORTING
    VALUE(EV_RETURN) TYPE BAPIRET2.




  DATA lv_transid         TYPE      /inowits/m_trans-transid.
  DATA ls_trans_i         TYPE      /inowits/trans_i.
  DATA ls_trans           TYPE      /inowits/m_trans.
  DATA lv_start_date      TYPE      sy-datum.
  DATA lv_end_date        TYPE      sy-datum.
  DATA lv_start_time      TYPE      sy-uzeit.
  DATA lv_end_time        TYPE      sy-uzeit.
  DATA lv_serial_no       TYPE      ebelp.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = iv_trans_id
    IMPORTING
      output = iv_trans_id.


  SELECT SINGLE *
    FROM /inowits/m_trans INTO ls_trans
    WHERE transid = iv_trans_id.

  IF sy-subrc = 0 ."AND lv_transid > 0.
    IF iv_top_wi_id IS NOT INITIAL.

      UPDATE /inowits/m_trans
      SET top_wi_id = iv_top_wi_id
      WHERE transid = iv_trans_id.

    ENDIF.
    IF iv_reinitiate NE 'X'.
      CLEAR lv_serial_no.

      SELECT MAX( serial_no )
        FROM /inowits/trans_i
        INTO lv_serial_no
       WHERE transid EQ iv_trans_id.

      ADD 1 TO lv_serial_no .

      IF iv_app_id IS NOT INITIAL.
        ls_trans-app_id     = iv_app_id.
      ELSE.
        ls_trans-app_id     = ls_trans-app_id.
      ENDIF.

      ls_trans_i-app_id     = ls_trans-app_id.
      ls_trans_i-role       = iv_role_id.
      ls_trans_i-transid    = iv_trans_id.
      ls_trans_i-serial_no  = lv_serial_no.
      IF iv_uname IS NOT INITIAL.
        ls_trans_i-user_id    = iv_uname.
      ELSE.
        ls_trans_i-user_id    = sy-uname.
      ENDIF.
      ls_trans_i-lvl        = iv_level.
      ls_trans_i-status     = iv_status.
      ls_trans_i-type_lvl   = iv_type_lvl.
*    ls_trans_i-start_date = ls_trans-end_date.
*    ls_trans_i-start_time = ls_trans-end_time.
      ls_trans_i-end_date   = sy-datum.
      ls_trans_i-end_time   = sy-uzeit.

      INSERT /inowits/trans_i FROM ls_trans_i.
      COMMIT WORK AND WAIT.
    ENDIF.

  ENDIF.



ENDFUNCTION.