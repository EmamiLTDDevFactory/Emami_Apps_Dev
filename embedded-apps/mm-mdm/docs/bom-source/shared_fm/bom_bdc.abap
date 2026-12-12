FUNCTION /INOWITS/BOM_BDC
  IMPORTING
    VALUE(CTU) LIKE APQI-PUTACTIVE DEFAULT 'X'
    VALUE(MODE) LIKE APQI-PUTACTIVE DEFAULT 'N'
    VALUE(UPDATE) LIKE APQI-PUTACTIVE DEFAULT 'L'
    VALUE(GROUP) LIKE APQI-GROUPID OPTIONAL
    VALUE(USER) LIKE APQI-USERID OPTIONAL
    VALUE(KEEP) LIKE APQI-QERASE OPTIONAL
    VALUE(HOLDDATE) LIKE APQI-STARTDATE OPTIONAL
    VALUE(NODATA) LIKE APQI-PUTACTIVE DEFAULT '\'
    VALUE(IV_SIMULATE) TYPE CHAR1 OPTIONAL
  EXPORTING
    VALUE(SUBRC) LIKE SYST-SUBRC
  TABLES
    MESSTAB LIKE BDCMSGCOLL OPTIONAL
    LT_TAB LIKE /INOWITS/BOM_YPP_TEMP OPTIONAL
    ET_RETURN LIKE /INOWITS/MAT_STS OPTIONAL.





  TYPES: BEGIN OF t_log,
           matnr  LIKE rc27m-matnr,        "Material Number
           werks  LIKE rc27m-werks,        "Plant
           msgtyp TYPE bdcmsgcoll-msgtyp,
           log    TYPE string,
         END OF t_log.

  DATA ls_tab TYPE /inowits/bom_ypp_temp.
  DATA : flag                 ,
         n(02)          TYPE n,
         var1(15)             ,
         v_message(150)      .

  DATA : v_msgv1     TYPE balm-msgv1,
         v_msgv2     TYPE balm-msgv2,
         v_msgv3     TYPE balm-msgv3,
         v_msgv4     TYPE balm-msgv3,
         v_mess(100) TYPE c,
         lv_message  TYPE string,
         lv_suffix   TYPE char5.

  FIELD-SYMBOLS: <fs> TYPE any       .

  DATA : wa_messtab LIKE bdcmsgcoll,
         i_log      TYPE STANDARD TABLE OF t_log,
         wa_log     TYPE t_log.

  subrc = 0.

  PERFORM bdc_nodata      USING nodata.
  PERFORM open_group      USING group user keep holddate ctu.

  LOOP AT lt_tab INTO ls_tab. "WHERE aennr NE ''.
    CLEAR messtab.

    AT NEW werks.
      flag = 'X'.
    ENDAT.

    AT NEW matnr.
      flag = 'X'.
    ENDAT.

    IF flag = 'X'.
      CLEAR: flag  , n.

      CLEAR flag.

      PERFORM bdc_dynpro      USING 'SAPLCSDI'     '0100'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'   'RC29N-STLAL'    .
      PERFORM bdc_field       USING 'BDC_OKCODE'   '/00'            .
      PERFORM bdc_field       USING 'RC29N-MATNR'  ls_tab-matnr .

      PERFORM bdc_field       USING 'RC29N-WERKS'  ls_tab-werks .

      PERFORM bdc_field       USING 'RC29N-STLAN'  ls_tab-stlan .

      PERFORM bdc_field       USING 'RC29N-STLAL'  ls_tab-stlal .

      PERFORM bdc_field       USING 'RC29N-AENNR'  ls_tab-aennr .

      PERFORM bdc_dynpro      USING 'SAPLCSDI' '0110'.
      PERFORM bdc_field       USING 'BDC_OKCODE'
                                    '/00'.
      PERFORM bdc_field       USING 'RC29K-STLST'
                                    '3'.
      PERFORM bdc_field       USING 'BDC_CURSOR'
                                    'RC29K-EXSTL'.


      PERFORM bdc_dynpro      USING 'SAPLCSDI' '0111'.
      PERFORM bdc_field       USING 'BDC_CURSOR'
                                    'RC29K-LABOR'.
      PERFORM bdc_field       USING 'BDC_OKCODE'
                                    '/00'.
    ENDIF.


    CLEAR: var1.

    n = n + 1.

    IF n = 15 .
      PERFORM bdc_dynpro      USING 'SAPLCSDI'      '0140'            .
      PERFORM bdc_field       USING 'BDC_CURSOR'    'RC29P-POSNR(01)' .
      PERFORM bdc_field       USING 'BDC_OKCODE'    '=FCNP'           .
      n = 02.
    ENDIF.

* 1 Item
    PERFORM bdc_dynpro      USING 'SAPLCSDI'      '0140'            .

    CONCATENATE 'RC29P-POSTP(' n ')' INTO var1 .
    ASSIGN var1 TO <fs>.

    PERFORM bdc_field       USING 'BDC_CURSOR'     <fs>             .
    PERFORM bdc_field       USING 'BDC_OKCODE'     '/00'            .

    CONCATENATE 'RC29P-IDNRK(' n ')' INTO var1 .
    ASSIGN var1 TO <fs>.

    PERFORM bdc_field       USING <fs>              ls_tab-idnrk.

    CONCATENATE 'RC29P-MENGE(' n ')' INTO var1 .
    ASSIGN var1 TO <fs>.
    DATA lv_menge TYPE char20.
    MOVE ls_tab-menge TO lv_menge.
    CONDENSE lv_menge NO-GAPS.

    PERFORM bdc_field       USING <fs>              lv_menge.

    CONCATENATE 'RC29P-MEINS(' n ')' INTO var1 .
    ASSIGN var1 TO <fs>.
    PERFORM bdc_field       USING <fs>               ls_tab-meins.

    CONCATENATE 'RC29P-POSTP(' n ')' INTO var1 .
    ASSIGN var1 TO <fs>.
    PERFORM bdc_field       USING <fs>               ls_tab-postp .

    CONCATENATE 'RC29P-SORTF(' n ')' INTO var1 .
    ASSIGN var1 TO <fs>.
    PERFORM bdc_field       USING <fs>               ls_tab-sortf .

    IF ls_tab-postp = 'L' OR ls_tab-postp = 'l'.

      PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0130'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'        '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-RFPNT'   .

**      PERFORM bdc_field       USING 'RC29P-AVOAU'       ls_tab-avoau.
**      PERFORM bdc_field       USING 'RC29P-NETAU'       ls_tab-netau.
**      PERFORM bdc_field       USING 'RC29P-AUSCH'       ls_tab-ausch.
**      PERFORM bdc_field       USING 'RC29P-ALPGR'       ls_tab-alpgr.

**      IF ls_tab-alpgr <> space.
**
**        PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0716'          .
**        PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-EWAHR'   .
**        PERFORM bdc_field       USING 'BDC_OKCODE'        '=CLWI'         .
**        PERFORM bdc_field       USING 'RC29P-ALPRF'       ls_tab-alprf.
**        PERFORM bdc_field       USING 'RC29P-ALPST'       ls_tab-alpst.
**        PERFORM bdc_field       USING 'RC29P-EWAHR'       ls_tab-ewahr.
**
**      ENDIF.

      PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0131'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'        '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-POTX1'   .
      PERFORM bdc_field       USING 'RC29P-SANKA'       'X'             .

    ELSEIF ls_tab-postp = 'R' OR ls_tab-postp = 'r'           .

      PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0130'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'        '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-RFPNT'   .
**      PERFORM bdc_field       USING 'RC29P-AVOAU'       ls_tab-avoau.
**      PERFORM bdc_field       USING 'RC29P-NETAU'       ls_tab-netau.
**      PERFORM bdc_field       USING 'RC29P-AUSCH'       ls_tab-ausch.
**      PERFORM bdc_field       USING 'RC29P-ALPGR'       ls_tab-alpgr.

**      IF ls_tab-alpgr <> space.
**
**        PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0716'          .
**        PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-EWAHR'   .
**        PERFORM bdc_field       USING 'BDC_OKCODE'        '=CLWI'         .
**        PERFORM bdc_field       USING 'RC29P-ALPRF'       ls_tab-alprf.
**        PERFORM bdc_field       USING 'RC29P-ALPST'       ls_tab-alpst.
**        PERFORM bdc_field       USING 'RC29P-EWAHR'       ls_tab-ewahr.
**
**      ENDIF.
      PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0131'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'        '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-POTX1'   .
      PERFORM bdc_field       USING 'RC29P-SANKA'       'X'             .

      PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0132'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'        '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-ROANZ'   .
**      PERFORM bdc_field       USING 'RC29P-ROMS1'       ls_tab-roms1.
**      PERFORM bdc_field       USING 'RC29P-ROMS2'       ls_tab-roms2.
**      PERFORM bdc_field       USING 'RC29P-ROMEI'       ls_tab-romei.
**      PERFORM bdc_field       USING 'RC29P-RFORM'       ls_tab-rform.
**      PERFORM bdc_field       USING 'RC29P-ROANZ'       ls_tab-roanz.
**      PERFORM bdc_field       USING 'RC29P-ROKME'       ls_tab-rokme.

      PERFORM bdc_dynpro      USING 'SAPLCSDI'          '0132'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'        '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'        'RC29P-ROMS1'.

    ELSEIF ls_tab-postp = 'D' OR ls_tab-postp = 'd'.

      PERFORM bdc_dynpro      USING 'SAPLCSDI'           '0130'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'         '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'         'RC29P-IDENT'   .
**      PERFORM bdc_field       USING 'RC29P-DOKNR'        ls_tab-doknr.
**      PERFORM bdc_field       USING 'RC29P-DOKAR'        ls_tab-dokar.
**      PERFORM bdc_field       USING 'RC29P-DOKTL'        ls_tab-doktl.
**      PERFORM bdc_field       USING 'RC29P-DOKVR'        ls_tab-dokvr.
      PERFORM bdc_field       USING 'RC29P-MENGE'        '1'             .

      PERFORM bdc_dynpro      USING 'SAPLCSDI'           '0131'          .
      PERFORM bdc_field       USING 'BDC_OKCODE'         '/00'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'         'RC29P-POTX1'   .
      PERFORM bdc_field       USING 'RC29P-SANFE'        'X'             .

    ENDIF.

    AT END OF werks.
      flag = 'X'.
    ENDAT.

    AT END OF matnr.
      flag = 'X'.
    ENDAT.

    IF flag = 'X'.
      CLEAR: flag.

      PERFORM bdc_dynpro      USING 'SAPLCSDI'           '0140'           .

      PERFORM bdc_field       USING 'BDC_OKCODE'         '=KALL'          .
      PERFORM bdc_dynpro      USING 'SAPLCSDI'           '2110'           .
      PERFORM bdc_field       USING 'BDC_CURSOR'         'RC29K-BMENG'    .
      IF iv_simulate NE 'X'.
        PERFORM bdc_field       USING 'BDC_OKCODE'         '=FCBU'          .
      ELSE.
        ROLLBACK WORK.
      ENDIF.

      PERFORM bdc_transaction TABLES messtab
      USING                         'CS01'
                                    ctu
                                    mode
                                    update.

      CLEAR : wa_messtab.
      LOOP AT messtab INTO wa_messtab.

        IF wa_messtab-msgid = 'C9' AND wa_messtab-msgnr = '009'.
          v_message = 'Material not found in specified Plant'.
        ELSE.
          v_msgv1      = wa_messtab-msgv1.
          v_msgv2      = wa_messtab-msgv2.
          v_msgv3       = wa_messtab-msgv3.
          v_msgv4       = wa_messtab-msgv4.

          CALL FUNCTION 'MESSAGE_PREPARE'
            EXPORTING
              msg_id   = wa_messtab-msgid
              msg_no   = wa_messtab-msgnr
              msg_var1 = v_msgv1
              msg_var2 = v_msgv2
              msg_var3 = v_msgv3
              msg_var4 = v_msgv4
            IMPORTING
              msg_text = v_message
            EXCEPTIONS
              OTHERS   = 0.

          v_mess = v_message.
        ENDIF.
        wa_log-matnr = ls_tab-matnr.
        wa_log-werks = ls_tab-werks.
        wa_log-msgtyp = wa_messtab-msgtyp.
        wa_log-log   = v_message.
        APPEND wa_log TO i_log.
      ENDLOOP.

      READ TABLE messtab INTO wa_messtab WITH KEY msgtyp = 'S'.
      IF sy-subrc = 0.
        v_msgv1      = wa_messtab-msgv1.
        v_msgv2      = wa_messtab-msgv2.
        v_msgv3       = wa_messtab-msgv3.
        v_msgv4       = wa_messtab-msgv4.

        CALL FUNCTION 'MESSAGE_PREPARE'
          EXPORTING
            msg_id   = wa_messtab-msgid
            msg_no   = wa_messtab-msgnr
            msg_var1 = v_msgv1
            msg_var2 = v_msgv2
            msg_var3 = v_msgv3
            msg_var4 = v_msgv4
          IMPORTING
            msg_text = v_message
          EXCEPTIONS
            OTHERS   = 0.

        v_mess = v_message.
        wa_log-matnr = ls_tab-matnr.
        wa_log-werks = ls_tab-werks.
        wa_log-msgtyp = wa_messtab-msgtyp.
        wa_log-log   = v_message.
      ENDIF.
      APPEND wa_log TO i_log.
      CLEAR:wa_log, v_message,wa_messtab.
    ENDIF.
  ENDLOOP.

  DATA ls_return TYPE /inowits/mat_sts.

  LOOP AT i_log INTO wa_log WHERE msgtyp EQ 'E'.
    MOVE-CORRESPONDING wa_log TO ls_return.
    APPEND ls_return TO et_return.
  ENDLOOP.

  IF sy-subrc <> 0.
    subrc = sy-subrc.
    EXIT.
  ENDIF.

  PERFORM close_group USING     ctu.


ENDFUNCTION.

INCLUDE bdcrecxy.