class /INOWITS/CL_MLB_ALL_OPP definition
  public
  inheriting from CL_WD_COMPONENT_ASSISTANCE
  create public .

public section.

  methods GET_APP_TRANSID
    importing
      !IV_WORK_ID type SWW_WIID
    exporting
      !EV_TRANSID type /INOWITS/TRANSID
      !EV_APP type /INOWITS/WF_APP_ID
      !EV_ERR type BOOLEAN .
  methods GET_FROM_ZTABLE
    importing
      !IV_TRANS_ID type /INOWITS/TRANSID
    exporting
      !ET_ZTABLE type /INOWITS/MLB_ALL_TT .
  methods SAVE_ZTABLE
    importing
      !IT_BOM_ZTABLE type /INOWITS/MLB_ALL_TT
      !IS_BOM_HEADER type /INOWITS/MLB_HDR
    exporting
      !EV_ERRORS type BOOLEAN
      !EV_TRANSID type /INOWITS/TRANSID .
  methods SAVE_STD_CHANGE
    importing
      !IT_BOM type /INOWITS/MLB_ALL_TT
      !IS_BOM_HEADER type /INOWITS/MLB_HDR optional
    exporting
      !E_RETURN type CAD_RETURN-VALUE
      !E_MESSAGE type MESSAGE-MSGTX
      !E_MESSAGE_LEN type CAD_RETURN-MESSAGE_LEN
      !E_BOM_HEADER type CAD_BICSK .
  methods SIMULATE
    importing
      !IT_BOM type /INOWITS/MLB_ALL_TT
      !IS_BOM_HEADER type /INOWITS/MLB_HDR optional
    exporting
      !E_BOM_HEADER type CAD_BICSK
      !ET_RETURN type /INOWITS/MAT_STS_TT .
  methods SAVE_STD_CREATE
    importing
      !IT_BOM type /INOWITS/MLB_ALL_TT
      !IS_BOM_HEADER type /INOWITS/MLB_HDR optional
    exporting
      !E_RETURN type CAD_RETURN-VALUE
      !E_MESSAGE type MESSAGE-MSGTX
      !E_MESSAGE_LEN type CAD_RETURN-MESSAGE_LEN
      !E_BOM_HEADER type CAD_BICSK .
  methods TEMP .
  methods SAVE_STD_CREATE1
    importing
      !IT_BOM type /INOWITS/MLB_ALL_TT
    exporting
      !ES_MESS type BAPIRET2-MESSAGE
      !EV_ERR type BOOLEAN .
  methods CONVERT_BAPI_TO_ZTABLE
    importing
      !IS_BOM_HEADER type /INOWITS/MLB_HDR
    exporting
      !ET_BUFFER type /INOWITS/MLB_ALL_TT .
protected section.
private section.
ENDCLASS.



CLASS /INOWITS/CL_MLB_ALL_OPP IMPLEMENTATION.


METHOD convert_bapi_to_ztable.
  DATA:
    ls_topmat    TYPE cstmat,
    ls_dstst     TYPE csdata-xfeld,
    lt_stb       TYPE TABLE OF stpox,
    ls_stb       TYPE stpox,
    lt_matcat    TYPE TABLE OF cscmat,
    ls_matcat    TYPE cscmat,
    lv_ersda     TYPE ersda,
    lv_temp_date TYPE string,
    lv_datuv     TYPE stko-datuv.

  DATA:
*d pm_mtnrv TYPE mara-matnr memory id mat obligator           "HGC059252
    pm_mtnrv     TYPE mara-matnr,                           "HGC059252
    pm_werks     TYPE marc-werks,
    pm_stlal     TYPE stko-stlal,
    pm_stlan     TYPE stzu-stlan,
    pm_capid     TYPE tc04-capid VALUE 'PP01',
    pm_datuv     TYPE stko-datuv,
    pm_techs     TYPE tecs-techs,                           "HGA084505
    pm_aennr     TYPE aenr-aennr,                           "HGA084505
    pm_emeng     TYPE stko-bmeng VALUE '1.000',
    pm_hemng(13) TYPE n,
    pm_alvsa     TYPE rc29l-valst,                          "HGA246532
    pm_dsprf     TYPE klah-class,                           "HGA025100
    pm_prprf     TYPE klah-class,                           "HGA025100
    pm_ausch(1)  TYPE c,
    pm_ltext(1)  TYPE c,
    pm_drldt(1)  TYPE c,                                    "note 438371
    pm_dspco(1)  TYPE c,
    pm_stpst     TYPE rc29l-maxst VALUE 0,                  "HGD246532
    pm_altvo(1)  TYPE c,
    pm_upsaz(1)  TYPE c,
    pm_brems(1)  TYPE c,
    pm_erskz(1)  TYPE c,
    pm_erssl(1)  TYPE c,
    pm_beikz(1)  TYPE c,
    pm_bessl(1)  TYPE c,
    pm_bagrp     TYPE mara-matnr,
    pm_postp(1)  TYPE c,
    pm_ehndl(1)  TYPE c VALUE '1',                          "HGA108310
    pm_sanko     TYPE stpo-sanko,
    pm_sanfe     TYPE stpo-sanfe,
    pm_sanka     TYPE stpo-sanka,
    pm_sanin     TYPE stpo-sanin,
    pm_sanvs     TYPE stpo-sanvs,
    pm_rvrel     TYPE stpo-rvrel,
    pm_schgt     TYPE stpo-schgt,
    pm_stkkz     TYPE stpo-stkkz,
    pm_scat      TYPE sgt_scat,
    pm_ignor     TYPE sgt_ignore,
    pm_amekz     TYPE tcspr-amekz.

  DATA ls_cstmat TYPE cstmat.

  DATA: lt_buffer TYPE TABLE OF /inowits/mlb_all,
        ls_buffer TYPE          /inowits/mlb_all.

  DATA lv_count TYPE int4.
  CLEAR lv_count.

  SELECT SINGLE andat
    FROM mast
     INTO lv_ersda
    WHERE matnr = is_bom_header-matnr
    AND stlal = is_bom_header-stlal.

  MOVE sy-datum TO lv_datuv.
  MOVE is_bom_header-stlan TO pm_stlan.
  MOVE is_bom_header-stlal TO pm_stlal.

  CALL FUNCTION 'CS_BOM_EXPL_MAT_V2'
    EXPORTING
      altvo                 = pm_altvo
      aufsw                 = ' '
      auskz                 = pm_ausch
      bagrp                 = pm_bagrp
      beikz                 = pm_beikz
      bessl                 = pm_bessl
      brems                 = pm_brems
      capid                 = pm_capid
      datuv                 = lv_datuv
      drldt                 = pm_drldt
      ehndl                 = pm_ehndl
      emeng                 = pm_emeng
      erskz                 = pm_erskz
      erssl                 = pm_erssl
      mbwls                 = ' '
      mtnrv                 = is_bom_header-matnr
      mehrs                 = 'X'
      mmory                 = '1'
      postp                 = pm_postp
      sanko                 = pm_sanko
      sanfr                 = pm_sanfe
      sanka                 = pm_sanka
      sanin                 = pm_sanin
      sanvs                 = pm_sanvs
      rndkz                 = pm_amekz
      rvrel                 = pm_rvrel
      schgt                 = pm_schgt
      stkkz                 = pm_stkkz
      stlal                 = pm_stlal
      stlan                 = pm_stlan
      stpst                 = pm_stpst
      werks                 = is_bom_header-plant
      aumgb                 = 'X'
      sgt_scat              = pm_scat
      sgt_rel               = pm_ignor
    IMPORTING
      topmat                = ls_topmat
    TABLES
      stb                   = lt_stb
      matcat                = lt_matcat
    EXCEPTIONS
      material_not_found    = 4
      no_plant_data         = 8
      no_bom_found          = 12
      no_suitable_bom_found = 16
      alt_not_found         = 24
      missing_authorization = 28
      conversion_error      = 36.

  ADD 1 TO lv_count.

  SELECT a~matnr,
         a~werks,
         a~stlal,
         a~stlan,
         a~stlnr,
         b~bmeng,
         b~stlst FROM mast AS a
                 INNER JOIN stko AS b ON a~stlnr EQ b~stlnr
                 INTO TABLE @DATA(lt_mast)
                 FOR ALL ENTRIES IN @lt_matcat
                 WHERE a~matnr EQ @lt_matcat-matnr
                 AND   a~werks EQ @is_bom_header-plant
                 AND   a~stlan EQ @is_bom_header-stlan
                 AND   a~stlal EQ @is_bom_header-stlal
                 AND   b~stlty EQ 'M'
                 AND   b~stlal EQ @is_bom_header-stlal.

  LOOP AT lt_matcat INTO ls_matcat.
    LOOP AT lt_stb INTO ls_stb WHERE ttidx = ls_matcat-index.
      MOVE-CORRESPONDING ls_stb TO ls_buffer.
      READ TABLE lt_mast INTO DATA(ls_mast) WITH KEY matnr = ls_matcat-matnr.
      IF sy-subrc EQ 0.
        MOVE ls_mast-bmeng TO ls_buffer-bmeng.
        MOVE ls_mast-stlst TO ls_buffer-stlst.
      ENDIF.
      MOVE ls_matcat-matnr TO ls_buffer-head_id.
      MOVE ls_stb-ojtxp TO ls_buffer-ktext.
      MOVE lv_count TO ls_buffer-item_id.
      ADD 1 TO lv_count.
      APPEND ls_buffer TO lt_buffer.
      CLEAR ls_buffer.
    ENDLOOP.
    CLEAR: ls_matcat.
    lv_count = 1.
  ENDLOOP.

  APPEND LINES OF lt_buffer TO et_buffer.
ENDMETHOD.


METHOD get_app_transid.

  DATA lt_container               TYPE /inowits/wf_container_tt.
  DATA ls_container               LIKE LINE OF lt_container.
  DATA lt_message                 TYPE /inowits/wf_msg_tt.
  DATA lv_transid                 TYPE /inowits/transid.
  DATA lv_top_id                  TYPE swfrtwiid.

  TYPES: BEGIN OF ty_id,
           transid TYPE /inowits/transid,
           app_id  TYPE /inowits/wf_app_id,
         END OF ty_id.

  DATA: ls_id TYPE ty_id.

  CALL METHOD /inowits/cl_wf=>read
    EXPORTING
      iv_workitem_id = iv_work_id
    IMPORTING
      et_container   = lt_container
      et_message     = lt_message.

  READ TABLE lt_container INTO ls_container WITH KEY element = 'TRANS_ID'.
  IF sy-subrc EQ 0.
    MOVE ls_container-value TO ev_transid.
  ENDIF.
  READ TABLE lt_container INTO ls_container WITH KEY element = 'APP_ID'.
  IF sy-subrc EQ 0.
    MOVE ls_container-value TO ev_app.
  ENDIF.

ENDMETHOD.


method GET_FROM_ZTABLE.


  SELECT *
    FROM /inowits/mlb_all
    into TABLE et_ztable
    WHERE
    transid = iv_trans_id.

    IF sy-subrc eq 0.

    ENDIF.
endmethod.


METHOD save_std_change.

  "Bapi
  DATA: ls_bapi_bom_header    TYPE  cad_bicsk,
        ls_bom_header         TYPE /inowits/mlb_hdr,
        lv_return             TYPE  cad_return-value,
        lv_message            TYPE  message-msgtx,
        lv_message_len        TYPE  cad_return-message_len,
        lt_dms                TYPE TABLE OF cls_charac,
        lt_dms1               TYPE TABLE OF cls_charac,
        lt_sap_field          TYPE TABLE OF rfcdmsdata,
        lt_sap_field1         TYPE TABLE OF rfcdmsdata,
        lt_bapi_bom_item      TYPE  TABLE OF cad_bom_item,
        lt_bapi_bom_item1     TYPE  TABLE OF cad_bom_item,
        ls_bapi_bom_item      TYPE  cad_bom_item,
        lt_bapi_bom_sub_item  TYPE TABLE OF cssubitem,
        lt_bapi_bom_sub_item1 TYPE TABLE OF cssubitem,
        ls_bapi_bom_sub_item  TYPE  cssubitem,
        lt_dms_class_data     TYPE  cls_charac,
        lt_sap_field_data     TYPE  rfcdmsdata.
  "End

  DATA: ls_bom   TYPE /inowits/mlb_all.
  DATA: ls_bom_t TYPE /inowits/mlb_all.

  DATA lv_err TYPE boolean.

  READ TABLE it_bom INTO ls_bom INDEX 1.

  SELECT SINGLE *
    FROM /inowits/mlb_hdr
    INTO CORRESPONDING FIELDS OF ls_bom_header
    WHERE transid = ls_bom-transid.

  SELECT * FROM mast
           INTO TABLE @DATA(lt_mast)
           FOR ALL ENTRIES IN @it_bom
           WHERE matnr EQ @it_bom-head_id
            AND  werks EQ @ls_bom_header-plant
            AND  stlan EQ @ls_bom_header-stlan.

  SORT lt_mast DESCENDING BY stlal.

  LOOP AT it_bom INTO ls_bom.

    AT NEW head_id.
      READ TABLE it_bom INTO ls_bom INDEX sy-tabix.
      MOVE ls_bom-head_id TO ls_bapi_bom_header-matnr.

      CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_material        = ls_bapi_bom_header-matnr
          i_plant           = ls_bom_header-plant
          i_bom_alternative = ls_bom_header-stlal
          i_bom_type        = ls_bom_header-stlan
*         I_CHANGE_NUMBER   = ' '
*         I_VALID_FROM      =
*         I_REVISION_LEVEL  = ' '
          i_display_flag    = ' '
        IMPORTING
          e_return          = e_return
          e_message         = e_message
          e_message_len     = lv_message_len
          e_bom_header      = ls_bapi_bom_header
        TABLES
          bom_item          = lt_bapi_bom_item1
          dms_class_data    = lt_dms1
          sap_field_data    = lt_sap_field1
          bom_sub_item      = lt_bapi_bom_sub_item1.

      MOVE 'CS02' TO ls_bapi_bom_header-tcode.
      MOVE ls_bom-head_id TO ls_bapi_bom_header-matnr.
      MOVE ls_bom_header-stlan TO ls_bapi_bom_header-stlan.
      MOVE ls_bom_header-plant TO ls_bapi_bom_header-werks.
      MOVE ls_bom_header-stlal TO ls_bapi_bom_header-stlal.
      MOVE ls_bom-bmeng TO ls_bapi_bom_header-bmeng.
      MOVE ls_bom-stlst TO ls_bapi_bom_header-stlst.

      LOOP AT it_bom INTO ls_bom_t WHERE head_id = ls_bom-head_id.
        MOVE-CORRESPONDING ls_bom_t TO ls_bapi_bom_item.
        ls_bapi_bom_item-upskz = 'X'.
        APPEND ls_bapi_bom_item TO lt_bapi_bom_item.

        "Sub Item.
        ADD 1 TO ls_bapi_bom_sub_item-posid.
        APPEND ls_bapi_bom_sub_item TO lt_bapi_bom_sub_item.
*         Save in STD..

      ENDLOOP.

      CALL FUNCTION 'CAD_CHANGE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_bapi_bom_header
        IMPORTING
          e_return       = e_return
          e_message      = e_message
          e_message_len  = lv_message_len
        TABLES
          bom_item       = lt_bapi_bom_item
          dms_class_data = lt_dms
          sap_field_data = lt_sap_field
          bom_sub_item   = lt_bapi_bom_sub_item.

      IF e_return NE 0.
        lv_err = 'X'.
      ELSE.
        COMMIT WORK AND WAIT.

        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
          EXPORTING
            wait = 'X'.
      ENDIF.

    ENDAT.

    CLEAR: lt_bapi_bom_item, lt_bapi_bom_sub_item , ls_bapi_bom_sub_item,
    ls_bom_t.
  ENDLOOP.

*  IF LV_ERR IS INITIAL.
*    COMMIT WORK.
*  ENDIF.



ENDMETHOD.


METHOD save_std_create.

  "Bapi
  DATA: ls_bapi_bom_header   TYPE  cad_bicsk,
        ls_bom_header        TYPE /inowits/mlb_hdr,
        lv_return            TYPE  cad_return-value,
        lv_message           TYPE  message-msgtx,
        lv_message_len       TYPE  cad_return-message_len,
        lt_dms               TYPE TABLE OF cls_charac,
        lt_sap_field         TYPE TABLE OF rfcdmsdata,
        lt_bapi_bom_item     TYPE  TABLE OF cad_bom_item,
        ls_bapi_bom_item     TYPE  cad_bom_item,
        lt_bapi_bom_sub_item TYPE TABLE OF cssubitem,
        ls_bapi_bom_sub_item TYPE  cssubitem,
        lt_dms_class_data    TYPE  cls_charac,
        lt_sap_field_data    TYPE  rfcdmsdata.
  "End

  DATA: ls_bom   TYPE /inowits/mlb_all.
  DATA: ls_bom_t TYPE /inowits/mlb_all.

  DATA lv_datum  TYPE sy-datum.

  DATA lv_err TYPE boolean.

  READ TABLE it_bom INTO ls_bom INDEX 1.

  SELECT SINGLE *
    FROM /inowits/mlb_hdr
    INTO CORRESPONDING FIELDS OF ls_bom_header
    WHERE transid = ls_bom-transid.

  SELECT * FROM mast
           INTO TABLE @DATA(lt_mast)
           FOR ALL ENTRIES IN @it_bom
           WHERE matnr EQ @it_bom-head_id
            AND  werks EQ @ls_bom_header-plant
            AND  stlan EQ @ls_bom_header-stlan.

  IF ls_bom_header-stlan EQ '1'.
    lv_datum = sy-datum - 60.
  ELSE.
    lv_datum = sy-datum.
  ENDIF.

  SORT lt_mast DESCENDING BY stlal.

  LOOP AT it_bom INTO ls_bom.

    AT NEW head_id.
      READ TABLE it_bom INTO ls_bom INDEX sy-tabix.
      MOVE 'CS01' TO ls_bapi_bom_header-tcode.
      MOVE ls_bom-head_id TO ls_bapi_bom_header-matnr.
      MOVE ls_bom_header-stlan TO ls_bapi_bom_header-stlan.
      MOVE ls_bom_header-plant TO ls_bapi_bom_header-werks.
      READ TABLE lt_mast INTO DATA(ls_mast) WITH KEY matnr = ls_bom-head_id.
      MOVE ls_mast-stlal TO ls_bom_header-stlal.
      ls_bom_header-stlal = ls_bom_header-stlal + 1.
      MOVE ls_bom_header-stlal TO ls_bapi_bom_header-stlal.
      MOVE ls_bom-bmeng TO ls_bapi_bom_header-bmeng.
      MOVE ls_bom-stlst TO ls_bapi_bom_header-stlst.

      CONCATENATE lv_datum+6(2)
                  lv_datum+4(2)
                  lv_datum+0(4) INTO ls_bapi_bom_header-datuv.

      LOOP AT it_bom INTO ls_bom_t WHERE head_id = ls_bom-head_id.
        MOVE-CORRESPONDING ls_bom_t TO ls_bapi_bom_item.
        ls_bapi_bom_item-upskz = 'X'.
        APPEND ls_bapi_bom_item TO lt_bapi_bom_item.

        "Sub Item.
        ADD 1 TO ls_bapi_bom_sub_item-posid.
        APPEND ls_bapi_bom_sub_item TO lt_bapi_bom_sub_item.
*         Save in STD..

      ENDLOOP.
      CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS' "IN UPDATE TASK
        EXPORTING
          i_bom_header   = ls_bapi_bom_header
          i_auto_posnr   = abap_true
        IMPORTING
          e_return       = e_return
          e_message      = e_message
          e_message_len  = lv_message_len
        TABLES
          bom_item       = lt_bapi_bom_item
          dms_class_data = lt_dms
          sap_field_data = lt_sap_field
          bom_sub_item   = lt_bapi_bom_sub_item.

      IF e_return NE 0.
        lv_err = 'X'.
        EXIT.
      ELSE.

        COMMIT WORK AND WAIT.

        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
          EXPORTING
            wait = 'X'.

      ENDIF.

    ENDAT.

    CLEAR: lt_bapi_bom_item, lt_bapi_bom_sub_item , ls_bapi_bom_sub_item,
    ls_bom_t.
    CLEAR ls_mast.
  ENDLOOP.

*  IF LV_ERR IS INITIAL.
*    COMMIT WORK.
*  ENDIF.



ENDMETHOD.


METHOD save_std_create1.
  DATA: ls_bom   TYPE /inowits/mlb_all.
  DATA: ls_bom_t TYPE /inowits/mlb_all.

  DATA ls_bom_header TYPE /inowits/mlb_hdr.

  DATA: ls_bapi_ecsin  TYPE  csin,
        ls_bapi_estkob TYPE  stkob,
        ls_bapi_estzub TYPE  stzub,
        lt_bapi_stpo   TYPE TABLE OF stpob,
        ls_bapi_stpo   TYPE stpob,
        lv_bapi_ret_mess TYPE bapiret2-message.

  DATA lv_err TYPE boolean.


  READ TABLE it_bom INTO ls_bom INDEX 1.

  SELECT SINGLE *
    FROM /inowits/mlb_hdr
    INTO CORRESPONDING FIELDS OF ls_bom_header
    WHERE transid = ls_bom-transid.

  LOOP AT it_bom INTO ls_bom.
    IF lv_err IS NOT  INITIAL.
      EXIT.
    ENDIF.

    AT NEW head_id.

      MOVE ls_bom-head_id TO ls_bapi_ecsin-idnrk.
      MOVE ls_bom-head_id TO ls_bapi_ecsin-matnr.
      MOVE '1' TO ls_bapi_ecsin-stlal.
      MOVE ls_bom_header-stlan TO ls_bapi_ecsin-stlan.
      MOVE 'M' TO ls_bapi_ecsin-stlty.
      MOVE ls_bom_header-plant TO ls_bapi_ecsin-werks.

      LOOP AT it_bom INTO ls_bom_t WHERE head_id = ls_bom-head_id.
        MOVE-CORRESPONDING ls_bom_t TO ls_bapi_stpo.
        ls_bapi_stpo-rekrs = 'X'.
        APPEND ls_bapi_stpo TO lt_bapi_stpo.
      ENDLOOP.

      AT FIRST.
        MOVE ls_bom_header-stlal TO ls_bapi_ecsin-stlal.
      ENDAT.

      CALL FUNCTION 'CSAI_BOM_CREATE'
        EXPORTING
          ecsin             = ls_bapi_ecsin
          estkob            = ls_bapi_estkob
          estzub            = ls_bapi_estzub
          fl_no_commit_work = 'X'
          fl_default_values = 'X'
        TABLES
          t_stpob           = lt_bapi_stpo
        EXCEPTIONS
          error             = 1
          OTHERS            = 2.
      "Added on 29/Sep/15
      IF sy-subrc EQ 0 AND sy-msgty EQ 'S'.
        COMMIT WORK.
      ENDIF.
      "End
      IF sy-subrc <> 0 AND sy-msgty NE 'S'.
        lv_err = 'X'.
        CALL FUNCTION 'BAPI_MESSAGE_GETDETAIL'
          EXPORTING
            id         = sy-msgid
            number     = sy-msgno
            language   = sy-langu
            textformat = 'RTF'
            message_v1 = sy-msgv1
          IMPORTING
            message    = es_mess.
      ENDIF.

    ENDAT.

    CLEAR: lt_bapi_stpo, ls_bapi_ecsin, ls_bapi_stpo.", ls_bom_header.
  ENDLOOP.

*  IF lv_err IS INITIAL.
*    COMMIT WORK.
*  ENDIF.

  ev_err = lv_err.
ENDMETHOD.


METHOD save_ztable.

  DATA: lt_bom_ztable TYPE TABLE OF /inowits/mlb_all,
        ls_bom_ztable TYPE /inowits/mlb_all,
        ls_bom_header TYPE /inowits/mlb_hdr.

  DATA  lv_trans_id TYPE /inowits/transid.

  MOVE-CORRESPONDING is_bom_header TO ls_bom_header.

  READ TABLE it_bom_ztable INTO ls_bom_ztable
  WITH KEY transid = ''.

  IF sy-subrc EQ 0.
    CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
      EXPORTING
        iv_app_id   = 'MLC'
      IMPORTING
        ev_trans_id = lv_trans_id.

    ls_bom_header-transid = lv_trans_id.

    LOOP AT it_bom_ztable INTO ls_bom_ztable.
      ls_bom_ztable-transid = lv_trans_id.
      APPEND ls_bom_ztable TO lt_bom_ztable.
    ENDLOOP.
  ELSE.
    READ TABLE it_bom_ztable INTO ls_bom_ztable INDEX 1.
    APPEND LINES OF it_bom_ztable TO lt_bom_ztable.
    MOVE ls_bom_ztable-transid TO lv_trans_id.
    MOVE ls_bom_ztable-transid TO ev_transid.
  ENDIF.

  MODIFY /inowits/mlb_hdr FROM ls_bom_header.
  IF sy-subrc EQ 0.
    MODIFY /inowits/mlb_all FROM TABLE lt_bom_ztable.

    IF sy-subrc NE 0.
      ev_errors = abap_true.
    ENDIF.

  ELSE.
    ev_errors = abap_true.
  ENDIF.
  ev_transid = lv_trans_id.
ENDMETHOD.


METHOD simulate.

  DATA lt_tab  TYPE TABLE OF /inowits/bom_ypp_temp.
  DATA ls_tab  TYPE /inowits/bom_ypp_temp.

  DATA lt_return TYPE TABLE OF /inowits/mat_sts.
  DATA ls_return TYPE /inowits/mat_sts.

  DATA: ls_bapi_bom_header   TYPE  cad_bicsk,
        ls_bom_header        TYPE /inowits/mlb_hdr,
        lv_return            TYPE  cad_return-value,
        lv_message           TYPE  message-msgtx,
        lv_message_len       TYPE  cad_return-message_len,
        lt_dms               TYPE TABLE OF cls_charac,
        lt_sap_field         TYPE TABLE OF rfcdmsdata,
        lt_bapi_bom_item     TYPE  TABLE OF cad_bom_item,
        ls_bapi_bom_item     TYPE  cad_bom_item,
        lt_bapi_bom_sub_item TYPE TABLE OF cssubitem,
        ls_bapi_bom_sub_item TYPE  cssubitem,
        lt_dms_class_data    TYPE  cls_charac,
        lt_sap_field_data    TYPE  rfcdmsdata.
  "End

  DATA: ls_bom   TYPE /inowits/mlb_all.
  DATA: ls_bom_t TYPE /inowits/mlb_all.

  DATA lv_datum  TYPE sy-datum.

  lv_datum = sy-datum - 60.

  DATA lv_err TYPE boolean.

  READ TABLE it_bom INTO ls_bom INDEX 1.

  SELECT * FROM mast
           INTO TABLE @DATA(lt_mast)
           FOR ALL ENTRIES IN @it_bom
           WHERE matnr EQ @it_bom-head_id
            AND  werks EQ @is_bom_header-plant
            AND  stlan EQ @is_bom_header-stlan.

  SORT lt_mast DESCENDING BY stlal.

  LOOP AT it_bom INTO ls_bom.

    AT NEW head_id.
      READ TABLE it_bom INTO ls_bom INDEX sy-tabix.
      MOVE ls_bom-head_id TO ls_bapi_bom_header-matnr.
      MOVE is_bom_header-stlan TO ls_bapi_bom_header-stlan.
      MOVE is_bom_header-plant TO ls_bapi_bom_header-werks.
      READ TABLE lt_mast INTO DATA(ls_mast) WITH KEY matnr = ls_bom-head_id.
      MOVE ls_mast-stlal TO ls_bapi_bom_header-stlal.
      ls_bapi_bom_header-stlal = ls_bapi_bom_header-stlal + 1.
      MOVE ls_bom-bmeng TO ls_bapi_bom_header-bmeng.
      MOVE ls_bom-stlst TO ls_bapi_bom_header-stlst.

      CONCATENATE lv_datum+6(2)
                  lv_datum+4(2)
                  lv_datum+0(4) INTO ls_bapi_bom_header-datuv.

      LOOP AT it_bom INTO ls_bom_t WHERE head_id = ls_bom-head_id.
        MOVE-CORRESPONDING ls_bom_t TO ls_bapi_bom_item.
        ls_bapi_bom_item-upskz = 'X'.
        APPEND ls_bapi_bom_item TO lt_bapi_bom_item.

        ADD 1 TO ls_bapi_bom_sub_item-posid.
        APPEND ls_bapi_bom_sub_item TO lt_bapi_bom_sub_item.

        MOVE-CORRESPONDING ls_bapi_bom_item TO ls_tab.
        MOVE ls_bapi_bom_header-matnr TO ls_tab-matnr.
        MOVE ls_bapi_bom_header-werks TO ls_tab-werks.
        MOVE ls_bapi_bom_header-stlan TO ls_tab-stlan.
        MOVE ls_bapi_bom_header-stlal TO ls_tab-stlal.
        APPEND ls_tab TO lt_tab.
        CLEAR ls_tab.

      ENDLOOP.

      CALL FUNCTION '/INOWITS/BOM_BDC'
        EXPORTING
          iv_simulate = 'X'
        TABLES
          lt_tab      = lt_tab
          et_return   = lt_return.

      APPEND LINES OF lt_return TO et_return.
    ENDAT.

    CLEAR lt_tab.
    CLEAR lt_return.
    CLEAR: lt_bapi_bom_item, lt_bapi_bom_sub_item , ls_bapi_bom_sub_item,
    ls_bom_t.
  ENDLOOP.

*  IF LV_ERR IS INITIAL.
*    COMMIT WORK.
*  ENDIF.



ENDMETHOD.


method TEMP.
  DATA: ls_head TYPE /inowits/mlb_hdr,
        lt_bom  TYPE TABLE OF /inowits/mlb_all.

  SELECT SINGLE *
    FROM /inowits/mlb_hdr
    INTO CORRESPONDING FIELDS OF ls_head
    WHERE transid = '0000006460'.

    SELECT *
      FROM /inowits/mlb_all
      INTO CORRESPONDING FIELDS OF TABLE lt_bom
      WHERE transid = '0000006460'.

      me->save_std_create1(
      EXPORTING
        it_bom = lt_bom ).
endmethod.
ENDCLASS.