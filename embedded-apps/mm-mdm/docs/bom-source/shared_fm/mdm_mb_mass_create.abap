FUNCTION /INOWITS/MDM_MB_MASS_CREATE
  IMPORTING
    IV_CHK TYPE WDY_BOOLEAN
    IV_WERKS TYPE WERKS_D OPTIONAL
  EXPORTING
    ET_CUST_NO TYPE /INOWITS/MDM_MASS_NO_TT
    ET_BOM_DETAILS TYPE /INOWITS/MB_SUCCESS_TT
  TABLES
    IT_TRANSID LIKE /INOWITS/MASS_T OPTIONAL
    IT_MB_HEAD LIKE /INOWITS/MB_HEAD OPTIONAL
    IT_MLB_ALL LIKE /INOWITS/MLB_ALL OPTIONAL
    IT_MLB_HDR LIKE /INOWITS/MLB_HDR OPTIONAL
    ET_RETURN LIKE BAPIRET2.





  DATA lv_trans       TYPE /inowits/transid.
  DATA lv_sub_item    TYPE i.
  DATA lv_num         TYPE string.

  DATA ls_mast_ret    TYPE bapiret2.
  DATA ls_stko_ret    TYPE bapiret2.
  DATA ls_stpo_ret    TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret    TYPE bapiret2.


  DATA ls_mast_st     TYPE /inowits/mb_mast_st.
  DATA ls_stko_st     TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st     TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st     TYPE /inowits/mb_stpu_st.
  DATA ls_bom_details TYPE /inowits/mb_success_st.

  DATA lv_draft       TYPE          i.
  DATA lt_tline       TYPE TABLE OF tline.
  DATA lt_tline1      TYPE TABLE OF tline.
  DATA lt_tline3      TYPE TABLE OF tline.
  DATA ls_tline       TYPE          tline.

  DATA lt_trans       TYPE  /inowits/mass_t.

  DATA ls_mast_st1    TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1    TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1    TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1    TYPE /inowits/mb_stpu_st.

  DATA ls_header      TYPE          cad_bicsk.
  DATA ls_return      TYPE          cad_return-value.
  DATA lt_bom_item    TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item    TYPE          cad_bom_item.
  DATA lt_sub_item    TYPE TABLE OF cssubitem.
  DATA ls_sub_item    TYPE          cssubitem.
  DATA lt_dms_class   TYPE TABLE OF cls_charac.
  DATA lt_sap_field   TYPE TABLE OF rfcdmsdata.
  DATA ls_stpo_api03  TYPE          stpo_api03.
  DATA lt_stpo_api03  TYPE TABLE OF stpo_api03.

  DATA lv_wf_txt      TYPE string.
  DATA lv_bom         TYPE string.
  DATA thead          TYPE thead.
  DATA thead1         TYPE thead.
  DATA thead2         TYPE thead.
  DATA ls_stpo1       TYPE stpo.
  DATA lv_stpoz       TYPE cim_count.
  DATA ls_stko1       TYPE stko.
  DATA lv_stkoz       TYPE cim_count.
  DATA lv_gen_type    TYPE /inowits/wf_gen_type.
  DATA lv_mat         TYPE string.
  DATA lv_usage       TYPE string.
  DATA ls_message     TYPE message-msgtx.


  DATA lv_workitem_text_init    TYPE string.
  DATA lv_lt_stpu               TYPE /inowits/mb_stpu_tt.

  DATA lt_mlb_buffer    TYPE TABLE OF /inowits/mb_head.
  DATA ls_mlb_buffer    TYPE          /inowits/mb_head.
  DATA ls_mlb_buffer_t  TYPE          /inowits/mb_head.
  DATA ls_succ          TYPE          /inowits/mb_head.
  DATA lv_err           TYPE          boolean.

  DATA lt_mlb_all       TYPE TABLE OF /inowits/mlb_all.
  DATA ls_mlb_all       TYPE          /inowits/mlb_all.
  DATA lt_mlb_hdr       TYPE TABLE OF /inowits/mlb_hdr.
  DATA ls_mlb_hdr       TYPE          /inowits/mlb_hdr.
  DATA ls_transid       TYPE          /inowits/mass_t.

  DATA lv_datum         TYPE          sy-datum.

  IF iv_chk IS INITIAL.
    LOOP AT it_transid INTO ls_transid.
      READ TABLE it_mlb_hdr INTO ls_mlb_hdr WITH KEY transid = ls_transid-sub_trans.
      IF sy-subrc EQ 0.

        ls_header-tcode = 'CS01'.
        ls_header-stlal = ls_mlb_hdr-stlal.
        ls_header-matnr = ls_mlb_hdr-matnr.
        ls_header-stlan = ls_mlb_hdr-stlan.
        ls_header-werks = ls_mlb_hdr-werks.
        ls_header-stlst = ls_mlb_hdr-stlst.
        ls_header-bmeng = ls_mlb_hdr-bmeng.

        CONCATENATE lv_datum+6(2)
                    lv_datum+4(2)
                    lv_datum+0(4)
                          INTO ls_header-datuv.

        MOVE space TO ls_header-cadkz.
      ELSE.
        CONTINUE.
      ENDIF.

      LOOP AT it_mlb_all INTO ls_mlb_all WHERE transid = ls_transid-sub_trans.
        MOVE-CORRESPONDING ls_mlb_all TO ls_bom_item.

        IF ls_mlb_all-datuv IS NOT INITIAL.
          CONCATENATE ls_mlb_all-datuv+6(2)
                      ls_mlb_all-datuv+4(2)
                      ls_mlb_all-datuv+0(4)
                      INTO ls_header-datuv.
        ELSE.
          IF ls_header-stlan EQ '1'.
            lv_datum = sy-datum - 60.
          ELSE.
            lv_datum = sy-datum.
          ENDIF.
          CONCATENATE lv_datum+6(2)
                      lv_datum+4(2)
                      lv_datum+0(4)
                            INTO ls_header-datuv.
        ENDIF.

**        IF ls_mlb_all-datub IS NOT INITIAL.
**          CONCATENATE ls_mlb_all-datub+6(2)
**                      ls_mlb_all-datub+4(2)
**                      ls_mlb_all-datub+0(4)
**                      INTO ls_header-datub.
**        ELSE.
**          MOVE '31129999' TO ls_header-datub.
**        ENDIF.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = ls_bom_item-idnrk
          IMPORTING
            output = ls_bom_item-idnrk.

        ls_bom_item-stlkz = 'X'.

        IF ( ls_bom_item-postp = 'D'
         AND ls_bom_item-upskz = 'X' )
        OR ( ls_bom_item-postp = 'T'
         AND ls_bom_item-upskz = 'X' ).

          MOVE ' ' TO ls_bom_item-upskz.

        ENDIF.
        IF ls_bom_item-ausch = ' 0.00'.
          MOVE ' ' TO ls_bom_item-ausch.
        ENDIF.

        IF ls_bom_item-avoau = ' 0.00'.
          MOVE ' ' TO ls_bom_item-avoau.
        ENDIF.


        IF ls_bom_item-nlfzt = ' 0'.
          MOVE ' ' TO ls_bom_item-nlfzt.
        ENDIF.

        IF ls_bom_item-nlfzv = '  0'.
          MOVE ' ' TO ls_bom_item-nlfzv.
        ENDIF.

        MOVE ' ' TO ls_bom_item-roame.

        IF ls_bom_item-sanfe = 'X'.

          MOVE ' ' TO ls_bom_item-sanfe.

        ENDIF.

        IF  ls_bom_item-dokar IS NOT INITIAL
        AND ls_bom_item-postp NE 'D'.

          MOVE-CORRESPONDING ls_bom_item TO ls_stpo_api03.
          APPEND ls_stpo_api03 TO lt_stpo_api03.

        ENDIF.

        APPEND ls_bom_item TO lt_bom_item.

      ENDLOOP.

      CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_header
        IMPORTING
          e_return       = ls_return
          e_message      = ls_message
        TABLES
          bom_item       = lt_bom_item
          bom_sub_item   = lt_sub_item
          dms_class_data = lt_dms_class
          sap_field_data = lt_sap_field.

      IF ls_return EQ 0.
        MOVE ls_header-matnr TO ls_bom_details-matnr.
        MOVE 'S' TO ls_bom_details-succes_failure.

        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
          EXPORTING
            wait = 'X'.

        APPEND ls_bom_details TO et_bom_details.
      ENDIF.
      CLEAR: lt_bom_item, ls_header, ls_sub_item.

      IF ls_return NE 0.
        MOVE ls_header-matnr TO ls_bom_details-matnr.
        MOVE 'F' TO ls_bom_details-succes_failure.
        MOVE ls_message TO ls_bom_details-msg.

        APPEND ls_bom_details TO et_bom_details.
      ENDIF.

      IF ls_return = 0.

        SELECT SINGLE stlnr
          FROM mast
          INTO lv_bom
         WHERE matnr EQ ls_header-matnr.

        IF lv_bom IS NOT INITIAL.
          UPDATE stzu SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          UPDATE stpo SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.
        ENDIF.
      ENDIF.

    ENDLOOP.
  ELSE."For background creation
  ENDIF.

ENDFUNCTION.