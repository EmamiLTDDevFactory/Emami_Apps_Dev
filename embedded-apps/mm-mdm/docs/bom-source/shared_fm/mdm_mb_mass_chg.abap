FUNCTION /INOWITS/MDM_MB_MASS_CHG
  TABLES
    IT_TRANSID LIKE /INOWITS/MASS_T OPTIONAL
    IT_MAST LIKE /INOWITS/MB_MAST OPTIONAL
    IT_STPO TYPE /INOWITS/MB_STPO_TT OPTIONAL
    IT_STKO TYPE /INOWITS/MB_STKO_TT OPTIONAL
    ET_RETURN TYPE BAPIRET2_T
    IT_STPO_DEL TYPE /INOWITS/MBX_DEL_TT OPTIONAL.




  DATA es_return TYPE bapiret2.
  DATA ls_transid        TYPE              /inowits/mass_t.
  DATA ls_transid_1      TYPE              /inowits/mass_t.
  DATA ls_transid_2      TYPE              /inowits/mass_t.
  DATA lt_transid_1      TYPE   TABLE OF           /inowits/mass_t.
  DATA lt_transid_2      TYPE   TABLE OF           /inowits/mass_t.
  DATA ls_transid1       TYPE              /inowits/mmc_bj.

  DATA lt_stpo_del TYPE /inowits/mbx_del_tt.

  "Material table structure
  DATA lv_num   TYPE        string.
  DATA lv_stlnr TYPE stpo-stlnr.

  DATA ls_mast          TYPE              /inowits/mb_mast.
  DATA lt_mast          TYPE TABLE OF             /inowits/mb_mast.
  DATA ls_stpo          TYPE              /inowits/mb_stpo.
  DATA lt_stpo          TYPE TABLE OF             /inowits/mb_stpo.
  DATA ls_stko          TYPE              /inowits/mb_stko.
  DATA lt_stko          TYPE TABLE OF             /inowits/mb_stko.

  DATA lt_stpo_s TYPE STANDARD TABLE OF stpo.
  DATA lt_stpo_s1 TYPE STANDARD TABLE OF stpo.
  DATA ls_stpo_s TYPE stpo.
  DATA ls_stpo_s1 TYPE stpo.

  DATA lt_tline TYPE TABLE OF tline.
  DATA lt_tline1 TYPE TABLE OF tline.
  DATA lt_tline3 TYPE TABLE OF tline.
  DATA ls_tline TYPE tline.

  DATA ls_header           TYPE cad_bicsk.
  DATA ls_return           TYPE cad_return-value.
  DATA ls_message          TYPE message-msgtx.
  DATA lt_bom_item         TYPE TABLE OF cad_bom_item.
  DATA lt_bom_item1        TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item         TYPE          cad_bom_item.
  DATA ls_bom_item1        TYPE          cad_bom_item.
  DATA lt_sub_item1        TYPE TABLE OF cssubitem.
  DATA lt_sub_item         TYPE TABLE OF cssubitem.
  DATA ls_sub_item         TYPE          cssubitem.
  DATA ls_sub_item1        TYPE          cssubitem.
  DATA lt_dms_class1       TYPE TABLE OF cls_charac.
  DATA lt_dms_class        TYPE TABLE OF cls_charac.
  DATA lt_sap_field        TYPE TABLE OF rfcdmsdata.
  DATA lt_sap_field1       TYPE TABLE OF rfcdmsdata.


  IF it_stpo_del[] IS NOT INITIAL.
    SELECT * FROM mast
            INTO TABLE @DATA(lt_mast_del)
            FOR ALL ENTRIES IN @it_stpo_del
            WHERE stlnr EQ @it_stpo_del-stlnr
              AND stlal EQ @it_stpo_del-stlal.
  ENDIF.

  LOOP AT lt_mast_del INTO DATA(ls_mast_del).
    MOVE-CORRESPONDING ls_mast_del TO ls_mast.
    APPEND ls_mast TO it_mast.
    CLEAR ls_mast.
  ENDLOOP.

  DELETE ADJACENT DUPLICATES FROM it_mast COMPARING matnr stlan stlnr stlal.

  IF it_mast[] IS NOT INITIAL.
    SELECT * FROM stpo
              INTO CORRESPONDING FIELDS OF TABLE lt_stpo_s
              FOR ALL ENTRIES IN it_mast
              WHERE stlnr EQ it_mast-stlnr.


    IF it_stpo[] IS INITIAL.

      SELECT * FROM stpo
               INTO CORRESPONDING FIELDS OF TABLE it_stpo
               FOR ALL ENTRIES IN it_mast
               WHERE stlnr EQ it_mast-stlnr.

    ENDIF.

    IF lt_stpo_s IS NOT INITIAL.
      SELECT stlnr,
           stlal,
           stlkn FROM stas
                 INTO TABLE @DATA(lt_stas)
                 FOR ALL ENTRIES IN @lt_stpo_s
                 WHERE stlnr EQ @lt_stpo_s-stlnr
                 AND   stlkn EQ @lt_stpo_s-stlkn.
    ENDIF.


    IF it_stko[] IS INITIAL.

      SELECT * FROM stko
               INTO CORRESPONDING FIELDS OF TABLE it_stko
               FOR ALL ENTRIES IN it_mast
               WHERE stlnr EQ it_mast-stlnr
                 AND stlal EQ it_mast-stlal.

    ENDIF.
  ENDIF.

  LOOP AT it_transid INTO ls_transid.

    READ TABLE it_mast INTO ls_mast WITH KEY transid = ls_transid-sub_trans.

    IF sy-subrc EQ 0.

      APPEND ls_mast TO lt_mast.

      READ TABLE it_stko INTO ls_stko WITH KEY stlnr = ls_mast-stlnr
                                               stlal = ls_mast-stlal.
      IF sy-subrc EQ 0 .

        APPEND ls_stko TO lt_stko.

        LOOP AT lt_stas INTO DATA(ls_stas) WHERE stlnr = ls_mast-stlnr
                                            AND stlal = ls_mast-stlal.
          LOOP AT it_stpo INTO ls_stpo WHERE stlnr EQ ls_stas-stlnr
                                        AND stlkn EQ ls_stas-stlkn.
            APPEND ls_stpo TO lt_stpo.

          ENDLOOP.

          LOOP AT lt_stpo_s INTO ls_stpo_s WHERE stlnr EQ ls_stas-stlnr
                                            AND stlkn EQ ls_stas-stlkn.

            APPEND ls_stpo_s TO lt_stpo_s1.

          ENDLOOP.

        ENDLOOP.

      ENDIF.

    ENDIF.
  ENDLOOP.

  LOOP AT it_mast INTO ls_mast WHERE transid IS INITIAL.

    IF sy-subrc EQ 0.

      APPEND ls_mast TO lt_mast.

      READ TABLE it_stko INTO ls_stko WITH KEY stlnr = ls_mast-stlnr
                                               stlal = ls_mast-stlal.
      IF sy-subrc EQ 0 .

        APPEND ls_stko TO lt_stko.

        LOOP AT lt_stas INTO ls_stas WHERE stlnr = ls_mast-stlnr
                                            AND stlal = ls_mast-stlal.
          LOOP AT it_stpo INTO ls_stpo WHERE stlnr EQ ls_stas-stlnr
                                        AND stlkn EQ ls_stas-stlkn.
            APPEND ls_stpo TO lt_stpo.

          ENDLOOP.

          LOOP AT lt_stpo_s INTO ls_stpo_s WHERE stlnr EQ ls_stas-stlnr
                                            AND stlkn EQ ls_stas-stlkn.

            APPEND ls_stpo_s TO lt_stpo_s1.

          ENDLOOP.

        ENDLOOP.

      ENDIF.

    ENDIF.

  ENDLOOP.

  CLEAR ls_stpo.
  CLEAR ls_stpo_s1.

  LOOP AT lt_stpo_s1 INTO ls_stpo_s1.
    MOVE-CORRESPONDING ls_stpo_s1 TO ls_stpo.
    APPEND ls_stpo TO lt_stpo.
  ENDLOOP.

  SORT lt_stpo ASCENDING BY stlty stlnr stlkn stpoz.
  DELETE ADJACENT DUPLICATES FROM lt_stpo COMPARING stlty stlnr stlkn stpoz.

  IF it_stpo_del[] IS NOT INITIAL.

*    delete from lt_stpo where
    LOOP AT it_stpo_del INTO DATA(ls_stpo_del) WHERE vbkz EQ 'D'.
      DELETE lt_stpo WHERE stlty EQ ls_stpo_del-stlty
                            AND stlnr EQ ls_stpo_del-stlnr
                            AND stlkn EQ ls_stpo_del-stlkn
                            AND stpoz EQ ls_stpo_del-stpoz.


    ENDLOOP.

  ENDIF.

  SORT lt_mast ASCENDING BY  stlan stlnr stlal.
  SORT lt_stko ASCENDING BY stlty stlnr stlal stkoz .
  SORT lt_stpo ASCENDING BY stlty stlnr stlkn stpoz .

  DELETE ADJACENT DUPLICATES FROM lt_mast COMPARING  stlan stlnr stlal .
  DELETE ADJACENT DUPLICATES FROM lt_stko COMPARING stlty stlnr stlal stkoz .
  DELETE ADJACENT DUPLICATES FROM lt_stpo COMPARING stlty stlnr stlkn stpoz.


  LOOP AT lt_mast INTO ls_mast.

    CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
      EXPORTING
        i_material        = ls_mast-matnr
        i_plant           = ls_mast-werks
        i_bom_alternative = ls_mast-stlal
        i_bom_type        = ls_mast-stlan
*       I_CHANGE_NUMBER   = ' '
*       I_VALID_FROM      =
*       I_REVISION_LEVEL  = ' '
        i_display_flag    = ' '
      IMPORTING
        e_return          = ls_return
        e_message         = ls_message
*       E_MESSAGE_LEN     =
        e_bom_header      = ls_header
      TABLES
        bom_item          = lt_bom_item1
        bom_sub_item      = lt_sub_item1
        dms_class_data    = lt_dms_class
        sap_field_data    = lt_sap_field.

    APPEND LINES OF lt_sub_item1 TO lt_sub_item.

    LOOP AT lt_stas INTO ls_stas WHERE stlnr EQ ls_mast-stlnr
                                   AND stlal EQ ls_mast-stlal.

      LOOP AT lt_stpo INTO ls_stpo WHERE stlnr EQ ls_stas-stlnr
                                     AND stlkn EQ ls_stas-stlkn.

        IF ls_stpo-stlkn IS INITIAL.

          CLEAR lv_num.

          CALL FUNCTION 'NUMBER_GET_NEXT'
            EXPORTING
              nr_range_nr             = '01'
              object                  = '/INOWITS/N'
*             QUANTITY                = '1'
*             SUBOBJECT               = ' '
*             TOYEAR                  = '0000'
*             IGNORE_BUFFER           = ' '
            IMPORTING
              number                  = lv_num
*             QUANTITY                =
*             RETURNCODE              =
            EXCEPTIONS
              interval_not_found      = 1
              number_range_not_intern = 2
              object_not_found        = 3
              quantity_is_0           = 4
              quantity_is_not_1       = 5
              interval_overflow       = 6
              buffer_overflow         = 7
              OTHERS                  = 8.

          MOVE lv_num TO ls_stpo-stlkn.

        ENDIF.

        MOVE-CORRESPONDING ls_stpo TO ls_bom_item.

        IF ls_bom_item-meins = 'ST'.
          MOVE 'PC' TO ls_bom_item-meins.
        ENDIF.
        IF ( ls_bom_item-postp = 'D' AND ls_bom_item-upskz = 'X' ) OR ( ls_bom_item-postp = 'T' AND ls_bom_item-upskz = 'X' ).

          MOVE ' ' TO ls_bom_item-upskz.

        ENDIF.
        IF ls_bom_item-avoau = ' 0.00'.
          MOVE ' ' TO ls_bom_item-avoau.
        ENDIF.

        IF ls_bom_item-ausch = ' 0.00'.
          MOVE ' ' TO ls_bom_item-ausch.
        ENDIF.

        IF ls_bom_item-nlfzt = ' 0'.
          MOVE ' ' TO ls_bom_item-nlfzt.
        ENDIF.
        IF ls_bom_item-nlfzv = '  0'.
          MOVE ' ' TO ls_bom_item-nlfzv.
        ENDIF.
        MOVE ' ' TO ls_bom_item-roame.
        MOVE ' ' TO ls_bom_item-sanfe.

        MOVE '' TO ls_bom_item-sanin.

        SELECT SINGLE mseh3 FROM t006a
                            INTO ls_bom_item-meins
                            WHERE msehi EQ ls_bom_item-meins
                              AND spras EQ sy-langu.


        APPEND ls_bom_item TO lt_bom_item.

        CLEAR: ls_tline.
        MOVE ls_stpo-item_text TO ls_tline-tdline.
        MOVE '/' TO ls_tline-tdformat.
        APPEND ls_tline TO lt_tline3.

        CLEAR : ls_stpo,ls_bom_item. "ls_stpo "Added on 17.11.2016

      ENDLOOP.

    ENDLOOP.

    APPEND LINES OF it_stpo_del TO lt_stpo_del.

    SORT lt_stpo_del ASCENDING BY matnr stlal stlty stlnr stlkn.

    DELETE ADJACENT DUPLICATES FROM lt_stpo_del COMPARING matnr stlal stlty stlnr stlkn.

    LOOP AT lt_stpo_del INTO ls_stpo_del WHERE vbkz EQ 'I'
                                           AND stlnr EQ ls_mast-stlnr
                                           AND stlal EQ ls_mast-stlal
                                           AND matnr EQ ls_mast-matnr.
      LOOP AT it_stpo INTO ls_stpo WHERE stlnr EQ ls_stpo_del-stlnr
                                       AND stlkn EQ ls_stpo_del-stlkn
                                       AND stpoz EQ ls_stpo_del-stpoz.

*          IF ls_stpo-stlkn IS INITIAL.

        CLEAR lv_num.

        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.

        MOVE lv_num TO ls_stpo-stlkn.

*        ENDIF.

        MOVE-CORRESPONDING ls_stpo TO ls_bom_item.

        IF ls_bom_item-meins = 'ST'.
          MOVE 'PC' TO ls_bom_item-meins.
        ENDIF.
        IF ( ls_bom_item-postp = 'D' AND ls_bom_item-upskz = 'X' ) OR ( ls_bom_item-postp = 'T' AND ls_bom_item-upskz = 'X' ).

          MOVE ' ' TO ls_bom_item-upskz.

        ENDIF.
        IF ls_bom_item-avoau = ' 0.00'.
          MOVE ' ' TO ls_bom_item-avoau.
        ENDIF.

        IF ls_bom_item-ausch = ' 0.00'.
          MOVE ' ' TO ls_bom_item-ausch.
        ENDIF.

        IF ls_bom_item-nlfzt = ' 0'.
          MOVE ' ' TO ls_bom_item-nlfzt.
        ENDIF.
        IF ls_bom_item-nlfzv = '  0'.
          MOVE ' ' TO ls_bom_item-nlfzv.
        ENDIF.
        MOVE ' ' TO ls_bom_item-roame.
        MOVE ' ' TO ls_bom_item-sanfe.

        MOVE '' TO ls_bom_item-sanin.

        SELECT SINGLE mseh3 FROM t006a
                            INTO ls_bom_item-meins
                            WHERE msehi EQ ls_bom_item-meins
                              AND spras EQ sy-langu.


        APPEND ls_bom_item TO lt_bom_item.

        CLEAR: ls_tline.
        MOVE ls_stpo-item_text TO ls_tline-tdline.
        MOVE '/' TO ls_tline-tdformat.
        APPEND ls_tline TO lt_tline3.

        CLEAR : ls_stpo,ls_bom_item. "ls_stpo "Added on 17.11.2016


      ENDLOOP.

    ENDLOOP.

    MOVE ls_mast-matnr TO ls_header-matnr.
    MOVE ls_mast-werks TO ls_header-werks.
    MOVE ls_mast-stlan TO ls_header-stlan.
    MOVE ls_mast-exstl TO ls_header-exstl.
    MOVE ls_mast-stlal TO ls_header-stlal.
    MOVE ls_mast-losvn TO ls_header-losvn.
    MOVE ls_mast-losbs TO ls_header-losbs.

    ls_header-tcode = 'CS02'.

    ls_header-datuv = sy-datum.
    IF ls_header-datuv IS NOT INITIAL.
      CONCATENATE sy-datum+6(2)
                 sy-datum+4(2)
                 sy-datum+0(4)
                       INTO ls_header-datuv.

    ENDIF.

    READ TABLE lt_stko INTO ls_stko WITH KEY stlnr = ls_mast-stlnr
                                             stlal = ls_mast-stlal.

    IF sy-subrc EQ 0.

      MOVE ls_stko-ztext TO ls_header-ztext.
      MOVE ls_stko-stlbe TO ls_header-stlbe.
      MOVE ls_stko-aennr TO ls_header-aennr.
      MOVE ls_stko-loekz TO ls_header-loekz.
      MOVE ls_stko-bmeng TO ls_header-bmeng.
      MOVE ' ' TO ls_header-cadkz.
      MOVE ls_stko-labor TO ls_header-labor.
      MOVE ls_stko-stktx TO ls_header-stktx.

      CLEAR : ls_tline.
      MOVE ls_stko-bom_ltext TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.
      APPEND ls_tline TO lt_tline.

      CLEAR: ls_tline.
      MOVE ls_stko-bom_altext TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.
      APPEND ls_tline TO lt_tline1.

      MOVE ls_stko-stlst TO ls_header-stlst.

      IF ls_stpo-stlnr IS NOT INITIAL.
        lv_stlnr = ls_stpo-stlnr.
      ELSEIF ls_mast-stlnr IS NOT INITIAL.
        lv_stlnr = ls_mast-stlnr.
      ENDIF.

*      IF lv_stlnr IS NOT INITIAL.
*        DELETE FROM stpo
*        WHERE stlty = 'M'
*        AND   stlnr = lv_stlnr
*        AND   stlkn IN ( SELECT stlkn
*        FROM stas WHERE stlnr = lv_stlnr
*        AND stlal = ls_mast-stlal ).
*        CLEAR :lv_stlnr.
*      ENDIF.

    ENDIF.

    CALL FUNCTION 'CAD_CHANGE_BOM_WITH_SUB_ITEMS'
      EXPORTING
        i_bom_header   = ls_header
*       I_AUTO_POSNR   = ' '
      IMPORTING
        e_return       = ls_return
        e_message      = ls_message
*       E_MESSAGE_LEN  =
*       E_BOM_HEADER   =
      TABLES
        bom_item       = lt_bom_item
        bom_sub_item   = lt_sub_item
        dms_class_data = lt_dms_class
        sap_field_data = lt_sap_field.

    DATA lv_bom TYPE string.

    IF ls_return = 0.

      CONCATENATE 'Material' ls_mast-matnr 'Plant' ls_mast-werks 'Usage'
          ls_mast-stlan 'Alternative BOM' ls_mast-stlal 'is changed successfully'
          INTO es_return-message SEPARATED BY space.

      MOVE 'S' TO es_return-type.

      APPEND es_return TO et_return.
      CLEAR ls_message.
      CLEAR ls_return.
      CLEAR es_return.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

    ELSE.

      CONCATENATE 'Material' ls_mast-matnr 'Plant' ls_mast-werks 'Usage'
         ls_mast-stlan 'Alternative BOM' ls_mast-stlal '-' ls_message
         INTO es_return-message SEPARATED BY space.

      MOVE 'E' TO es_return-type.

      APPEND es_return TO et_return.
      CLEAR ls_message.
      CLEAR ls_return.
      CLEAR es_return.

    ENDIF.

    CLEAR lt_bom_item1.
    CLEAR lt_sub_item1.
    CLEAR lt_dms_class.
    CLEAR lt_sap_field.
    CLEAR lt_bom_item.
    CLEAR lt_sub_item.
    CLEAR ls_stpo.
    CLEAR ls_stko.
    CLEAR ls_stas.
    CLEAR ls_mast.


  ENDLOOP.


*****
*****      SELECT SINGLE stlnr
*****        FROM mast
*****        INTO lv_bom
*****       WHERE matnr EQ ls_header-matnr.

*****      IF lv_bom IS NOT INITIAL.
*****
*****
******        MOVE lv_bom TO wd_this->gv_bom.
*****        DATA thead TYPE thead.
*****
*****        UPDATE stzu SET ltxsp = 'EN'
*****          WHERE stlnr = lv_bom.
*****
*****        thead-tdspras = 'EN'.
*****        thead-tdid = 'MZU'.
*****        CONCATENATE sy-mandt 'M' lv_bom INTO thead-tdname.
*****        thead-tdobject = 'BOM'.
*****
*****        CALL FUNCTION 'CREATE_TEXT'
*****          EXPORTING
*****            fid       = thead-tdid
*****            flanguage = thead-tdspras
*****            fname     = thead-tdname
*****            fobject   = thead-tdobject
******           SAVE_DIRECT       = 'X'
******           FFORMAT   = '*'
*****          TABLES
*****            flines    = lt_tline
******       EXCEPTIONS
******           NO_INIT   = 1
******           NO_SAVE   = 2
******           OTHERS    = 3
*****          .
*****        IF sy-subrc <> 0.
****** Implement suitable error handling here
*****        ENDIF.
*****
*****
*****        CALL FUNCTION 'SAVE_TEXT'
*****          EXPORTING
*****            client   = sy-mandt
*****            header   = thead
******           INSERT   = ' '
******           SAVEMODE_DIRECT       = ' '
******           OWNER_SPECIFIED       = ' '
******           LOCAL_CAT             = ' '
****** IMPORTING
******           FUNCTION =
******           NEWHEADER             =
*****          TABLES
*****            lines    = lt_tline
*****          EXCEPTIONS
*****            id       = 1
*****            language = 2
*****            name     = 3
*****            object   = 4
*****            OTHERS   = 5.
*****        IF sy-subrc <> 0.
****** Implement suitable error handling here
*****        ENDIF.
*****
*****
*****        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
*****          EXPORTING
*****            wait = 'X'.
*****
*****        DATA thead1 TYPE thead.
*****
*****        UPDATE stko SET ltxsp = 'EN'
*****          WHERE stlnr = lv_bom.
*****
*****        DATA ls_stko1 TYPE stko.
*****        DATA lv_stkoz TYPE cim_count.
*****
*****        SELECT MAX( stkoz )
*****          FROM stko
*****          INTO lv_stkoz
*****         WHERE stlnr = lv_bom.
*****
*****        SELECT SINGLE mandt stlty stlnr stlal stkoz
*****          FROM stko
*****          INTO ls_stko1
*****         WHERE stlnr = lv_bom
*****           AND stkoz = lv_stkoz.
*****
*****        thead1-tdspras = 'EN'.
*****        thead1-tdid = 'MKO'.
*****
*****        CONCATENATE ls_stko1-mandt ls_stko1-stlty ls_stko1-stlnr ls_stko1-stlal ls_stko1-stkoz  INTO thead1-tdname.
*****        thead1-tdobject = 'BOM'.
*****
*****        CALL FUNCTION 'CREATE_TEXT'
*****          EXPORTING
*****            fid       = thead1-tdid
*****            flanguage = thead1-tdspras
*****            fname     = thead1-tdname
*****            fobject   = thead1-tdobject
******           SAVE_DIRECT       = 'X'
******           FFORMAT   = '*'
*****          TABLES
*****            flines    = lt_tline1
******       EXCEPTIONS
******           NO_INIT   = 1
******           NO_SAVE   = 2
******           OTHERS    = 3
*****          .
*****        IF sy-subrc <> 0.
****** Implement suitable error handling here
*****        ENDIF.
*****
*****        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
*****          EXPORTING
*****            wait = 'X'.
*****
*****
*****        DATA thead2 TYPE thead.
*****
*****        UPDATE stpo SET ltxsp = 'EN'
*****          WHERE stlnr = lv_bom.
*****
*****        DATA ls_stpo1 TYPE stpo.
*****        DATA lv_stpoz TYPE cim_count.
*****
*****        SELECT MAX( stpoz )
*****          FROM stpo
*****          INTO lv_stpoz
*****         WHERE stlnr = lv_bom.
*****
*****        SELECT SINGLE mandt stlty stlnr stlkn stpoz
*****          FROM stpo
*****          INTO ls_stpo1
*****         WHERE stlnr = lv_bom
*****           AND stpoz = lv_stpoz.
*****
*****        thead2-tdspras = 'EN'.
*****        thead2-tdid = 'MPO'.
*****
*****        CONCATENATE ls_stpo1-mandt ls_stpo1-stlty ls_stpo1-stlnr ls_stpo1-stlkn ls_stpo1-stpoz  INTO thead2-tdname.
*****        thead2-tdobject = 'BOM'.
*****
*****        CALL FUNCTION 'CREATE_TEXT'
*****          EXPORTING
*****            fid       = thead2-tdid
*****            flanguage = thead2-tdspras
*****            fname     = thead2-tdname
*****            fobject   = thead2-tdobject
******           SAVE_DIRECT       = 'X'
******           FFORMAT   = '*'
*****          TABLES
*****            flines    = lt_tline3
******       EXCEPTIONS
******           NO_INIT   = 1
******           NO_SAVE   = 2
******           OTHERS    = 3
*****          .
*****        IF sy-subrc <> 0.
****** Implement suitable error handling here
*****        ENDIF.
*****
*****
*****
*****        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
*****          EXPORTING
*****            wait = 'X'.
*****
*****      ENDIF.

ENDFUNCTION.