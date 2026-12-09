REPORT /inowits/bom_change_log.

TYPE-POOLS slis.
TABLES: mast,
        stko,
        stpo,
        stzu,
        cdhdr,
        cdpos.

TYPES: BEGIN OF ty_stko,
         stlty TYPE stko-stlty,
         stlnr TYPE stko-stlnr,
         stlal TYPE stko-stlal,
         stkoz TYPE stko-stkoz,
       END OF ty_stko,
       BEGIN OF ty_stpo,
         stlty TYPE stpo-stlty,
         stlnr TYPE stpo-stlnr,
         stlkn TYPE stpo-stlkn,
         stpoz TYPE stpo-stpoz,
         idnrk TYPE stpo-idnrk,
       END OF ty_stpo,
       BEGIN OF ty_stlnr,
         stlnr    TYPE mast-stlnr,
         stlal    TYPE mast-stlal,
         stlkn    TYPE stpo-stlkn,
         stpoz    TYPE cim_count,
         changenr TYPE cdpos-changenr,
         fname    TYPE cdpos-fname,
       END OF ty_stlnr,
       BEGIN OF ty_final,
         udate     TYPE cdhdr-udate,
         utime     TYPE cdhdr-utime,
         username  TYPE cdhdr-username,
         changenr  TYPE cdhdr-changenr,
         objectid  TYPE cdhdr-objectid,
         matnr     TYPE mast-matnr,
         idnrk     TYPE stpo-idnrk,
         stlal     TYPE mast-stlal,
         chngind   TYPE cdpos-chngind,
         text      TYPE dd07v-ddtext,
         value_new TYPE cdpos-value_new,
         value_old TYPE cdpos-value_old,
         field     TYPE scrtext_l,
         werks     TYPE mast-werks,
         fname     TYPE cdpos-fname,
         cnt       TYPE i,
       END OF ty_final.

TYPES : BEGIN OF ty_cdhdr,
          objectid TYPE cdobjectv,
          changenr TYPE cdchangenr,
          username TYPE cdusername,
          udate    TYPE cddatum,
          utime    TYPE utime,
        END OF ty_cdhdr.

TYPES : BEGIN OF ty_cdpos,
          objectid  TYPE cdobjectv,
          changenr  TYPE cdchangenr,
          tabname   TYPE tabname,
          tabkey    TYPE cdtabkey,
          fname     TYPE fieldname,
          chngind   TYPE cdchngind,
          value_new TYPE cdfldvaln,
          value_old TYPE cdfldvalo,
        END OF ty_cdpos.


DATA: gt_cdhdr  TYPE TABLE OF ty_cdhdr,
      gs_cdhdr  TYPE ty_cdhdr,
      gt_cdpos  TYPE TABLE OF ty_cdpos,
      gs_cdpos  TYPE ty_cdpos,
      gt_stko   TYPE TABLE OF ty_stko,
      gs_stko   TYPE ty_stko,
      gt_stpo   TYPE TABLE OF ty_stpo,
      gs_stpo   TYPE ty_stpo,
      gt_stlnr  TYPE TABLE OF ty_stlnr,
      gs_stlnr  TYPE ty_stlnr,
      gt_mast   TYPE TABLE OF mast,
      gs_mast   TYPE mast,
      gt_stas   TYPE TABLE OF stas,
      gs_stas   TYPE stas,
      gt_final  TYPE TABLE OF ty_final,
      gs_final  TYPE ty_final,
      gt2_final TYPE TABLE OF ty_final,
      gt3_final TYPE TABLE OF ty_final,
      gt1_final TYPE TABLE OF ty_final,
      gs1_final TYPE ty_final,
      gs2_final TYPE ty_final,
      gs3_final TYPE ty_final,
      lv_query  TYPE string.


DATA :   gt_alv_fieldcat TYPE slis_t_fieldcat_alv,
         g_cnt           TYPE i.

DATA: g_domname  TYPE dd07v-domname,
      g_domvalue TYPE dd07v-domvalue_l,
      g1_cnt     TYPE i.

DATA:  g_dataelmt                TYPE rollname,
       g_if_hrpa_message_handler TYPE REF TO if_hrpa_message_handler.

SELECTION-SCREEN BEGIN OF BLOCK b1 WITH FRAME.
PARAMETERS:   p_werks TYPE mast-werks.

SELECT-OPTIONS : s_matnr FOR mast-matnr ,
                 s_idnrk FOR stpo-idnrk ,
                 s_udate FOR cdhdr-udate OBLIGATORY NO-EXTENSION,
                 s_uname FOR cdhdr-username  MATCHCODE OBJECT kw_f4_username NO INTERVALS.

SELECTION-SCREEN END OF BLOCK b1.

DATA: l_date TYPE sy-datum.
l_date = s_udate-low + 31.
IF s_udate-high > l_date.
  MESSAGE 'Date range Exceeded more than one month' TYPE 'I'.
  EXIT.
ENDIF.

SELECT objectid
       changenr
       username
       udate
       utime FROM cdhdr
             INTO TABLE gt_cdhdr
             WHERE udate IN s_udate
             AND username IN s_uname
             AND objectclas = 'STUE'
             AND tcode = 'CS02'.

IF gt_cdhdr IS NOT INITIAL.

  SELECT objectid
         changenr
         tabname
         tabkey
         fname
         chngind
         value_new
         value_old FROM cdpos
                   INTO TABLE gt_cdpos
                   FOR ALL ENTRIES IN gt_cdhdr
                   WHERE objectclas = 'STUE'
                   AND objectid = gt_cdhdr-objectid
                   AND changenr = gt_cdhdr-changenr.
ELSE.

  MESSAGE 'No entries Found' TYPE 'I'.
  EXIT.

ENDIF.

LOOP AT gt_cdpos INTO gs_cdpos.

  gs_stlnr-stlnr = gs_cdpos-objectid+4(9).
  gs_stlnr-changenr = gs_cdpos-changenr.
  IF gs_cdpos-tabname = 'STAS'.
    gs_stlnr-stlal = gs_cdpos-tabkey+12(2).
    gs_stlnr-stlkn = gs_cdpos-tabkey+14(8).
  ELSE.
    gs_stlnr-stlkn = gs_cdpos-tabkey+12(8).
    gs_stlnr-stpoz = gs_cdpos-tabkey+20(8).
  ENDIF.

  gs_stlnr-fname = gs_cdpos-fname.
  APPEND gs_stlnr TO gt_stlnr.
  CLEAR: gs_stlnr.
ENDLOOP.

SORT gt_stlnr.
DELETE ADJACENT DUPLICATES FROM gt_stlnr COMPARING ALL FIELDS.

IF gt_stlnr IS NOT INITIAL.

  IF p_werks IS NOT INITIAL.

    MOVE 'werks EQ p_werks' TO lv_query.

  ENDIF.

  SELECT * FROM mast
           INTO TABLE gt_mast
           FOR ALL ENTRIES IN gt_stlnr
           WHERE  stlnr = gt_stlnr-stlnr
           AND  matnr IN s_matnr
           AND (lv_query) .
ELSE.
  MESSAGE 'No entries Found' TYPE 'I'.
  EXIT.
ENDIF.

IF gt_mast IS INITIAL.
  MESSAGE 'No entries Found' TYPE 'I'.
  EXIT.
ENDIF.


IF gt_stlnr IS NOT INITIAL.

  SELECT   stlty
           stlnr
           stlkn
           stpoz
           idnrk FROM stpo
                 INTO TABLE gt_stpo
                 FOR ALL ENTRIES IN gt_stlnr
                 WHERE stlnr = gt_stlnr-stlnr
                 AND   stlkn = gt_stlnr-stlkn
                 AND   stpoz = gt_stlnr-stpoz
                 AND   idnrk IN s_idnrk.

  SELECT * FROM stas
           INTO TABLE gt_stas
           FOR ALL ENTRIES IN gt_stlnr
           WHERE stlnr = gt_stlnr-stlnr
           AND stlkn = gt_stlnr-stlkn.

ENDIF.

CLEAR: gs_final,g1_cnt.

SORT gt_stas ASCENDING BY stlnr stlkn.
SORT gt_stpo ASCENDING BY stlnr stlkn.
SORT gt_mast ASCENDING BY stlnr.
SORT gt_cdpos ASCENDING BY changenr fname.
SORT gt_cdhdr ASCENDING BY changenr.

LOOP AT gt_stlnr INTO gs_stlnr.

  READ TABLE gt_stas INTO gs_stas
                     WITH KEY stlnr = gs_stlnr-stlnr
                              stlkn = gs_stlnr-stlkn BINARY SEARCH.
  IF sy-subrc = 0.
    gs_final-stlal = gs_stas-stlal.

    READ TABLE gt_stpo INTO gs_stpo
                       WITH KEY stlnr = gs_stlnr-stlnr
                                stlkn = gs_stas-stlkn
                                stpoz = gs_stlnr-stpoz BINARY SEARCH.


    gs_final-idnrk = gs_stpo-idnrk.
    READ TABLE gt_mast INTO gs_mast
                       WITH KEY stlnr = gs_stlnr-stlnr BINARY SEARCH.
    IF sy-subrc = 0.
      gs_final-matnr = gs_mast-matnr.
      gs_final-werks = gs_mast-werks.
    ENDIF.
  ENDIF.

  READ TABLE gt_cdpos INTO gs_cdpos
                      WITH KEY changenr = gs_stlnr-changenr
                               fname = gs_stlnr-fname BINARY SEARCH.
  IF sy-subrc = 0.
    READ TABLE gt_cdhdr INTO gs_cdhdr
                        WITH KEY  changenr = gs_stlnr-changenr BINARY SEARCH.

    IF gs_cdpos-fname = 'IDNRK'.
      gs_final-idnrk = gs_cdpos-value_old.
    ENDIF.

    IF gs_cdpos-fname = 'LGORT'.
      g_dataelmt = 'LGORT_D'.
    ELSEIF gs_cdpos-fname = 'MENGE'.
      g_dataelmt = 'MENGE_D'.
    ELSE.
      g_dataelmt = gs_cdpos-fname.
    ENDIF.

    IF g_dataelmt NE 'KEY'.
      CALL FUNCTION 'HR_ECM_GET_TEXT_DATA_ELEMENT'
        EXPORTING
          data_element    = g_dataelmt
          message_handler = g_if_hrpa_message_handler
        IMPORTING
*         DESCRIPTION     = gs_final-field
*         LABEL_SHORT     =
*         LABEL_MEDIUM    =
          label_long      = gs_final-field
*         LABEL_HEADING   =
*         IS_OK           =
        .
    ENDIF.

    IF g_dataelmt EQ'AUSCH'.
      gs_final-field = 'Component Scrap'.
    ENDIF.

    IF g_dataelmt EQ  'ITSOB'.
      gs_final-field = 'Special Procurment'.
    ENDIF.
    IF g_dataelmt EQ 'KEY' AND gs_cdpos-chngind = 'I'.
      gs_final-field = 'Component Inserted'.
***      CLEAR: gs_final-idnrk.
    ELSEIF g_dataelmt EQ 'KEY' AND gs_cdpos-chngind = 'D'.
      gs_final-field = 'Component Deleted'.
    ENDIF.

    IF  gs_final-field =  'Component'.
      gs_final-field =  'Component Changed'.
      gs_final-fname = gs_cdpos-fname.
    ENDIF.

    gs_final-objectid  = gs_cdpos-objectid.
    gs_final-changenr = gs_cdpos-changenr.
    gs_final-udate = gs_cdhdr-udate.
    gs_final-utime = gs_cdhdr-utime.
    gs_final-username = gs_cdhdr-username.
    gs_final-value_old = gs_cdpos-value_old.
    gs_final-value_new = gs_cdpos-value_new.
    gs_final-chngind = gs_cdpos-chngind.
    DELETE TABLE gt_cdpos FROM gs_cdpos.
  ENDIF.
*        endif.

*   CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*     EXPORTING
*       input         = gs_final-matnr
*    IMPORTING
*      OUTPUT        = gs_final-matnr
*             .
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*     EXPORTING
*       input         = gs_final-idnrk
*    IMPORTING
*      OUTPUT        = gs_final-idnrk
*             .


  g_domname = 'CDCHNGIND'.
  g_domvalue = gs_final-chngind.

  IF g_domvalue IS NOT INITIAL.
    CALL FUNCTION 'DOMAIN_VALUE_GET'
      EXPORTING
        i_domname  = g_domname
        i_domvalue = g_domvalue
      IMPORTING
        e_ddtext   = gs_final-text
*      EXCEPTIONS
*       NOT_EXIST  = 1
*       OTHERS     = 2
      .
    IF sy-subrc <> 0.
* MESSAGE ID SY-MSGID TYPE SY-MSGTY NUMBER SY-MSGNO
*         WITH SY-MSGV1 SY-MSGV2 SY-MSGV3 SY-MSGV4.
    ENDIF.
  ENDIF.

  g1_cnt = g1_cnt + 1.
  gs_final-cnt = g1_cnt.
  APPEND gs_final TO gt_final.
  CLEAR: gs_final,gs_cdpos,gs_cdhdr,gs_stpo.
ENDLOOP.


IF s_matnr[] IS NOT INITIAL.
  DELETE gt_final WHERE matnr IS INITIAL.
ENDIF.

IF p_werks IS NOT  INITIAL.

  DELETE gt_final WHERE werks <> p_werks.
ENDIF.


IF s_idnrk IS NOT INITIAL.
  READ TABLE s_idnrk INDEX 1.
  IF s_idnrk-high IS INITIAL.
    LOOP AT s_idnrk.
      LOOP AT gt_final INTO gs_final.
        IF gs_final-idnrk <> s_idnrk-low.
          DELETE TABLE gt_final FROM gs_final.
        ENDIF.
      ENDLOOP.
    ENDLOOP.
  ENDIF.
ENDIF.


break gilabap.
SORT gt_final BY udate DESCENDING utime DESCENDING username DESCENDING changenr DESCENDING
objectid DESCENDING cnt DESCENDING.

gt1_final = gt_final.
DELETE gt1_final WHERE fname IS INITIAL.

LOOP AT gt1_final INTO gs1_final.
  LOOP AT gt_final INTO gs_final WHERE werks = gs1_final-werks AND matnr = gs1_final-matnr AND
    objectid = gs1_final-objectid AND udate LE gs1_final-udate AND utime LE gs1_final-utime.
    IF gs_final-fname IS NOT INITIAL.
      EXIT.
    ENDIF.
    IF gs_final-changenr = gs1_final-changenr.
      gs_final-idnrk = gs1_final-value_new.
    ELSE.
      gs_final-idnrk = gs1_final-idnrk.
    ENDIF.
    MODIFY  gt_final FROM gs_final TRANSPORTING idnrk.
  ENDLOOP.
ENDLOOP.

SORT gt_final BY udate  utime  username  changenr  objectid  cnt.

DELETE gt_final WHERE field = 'Component Inserted'
                  AND idnrk IS INITIAL.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'WERKS' 'GT_FINAL' '' ''
      ' '     'Plant'   ''   ''
      '6'    g_cnt  ''.

g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'UDATE' 'GT_FINAL' '' ''
      ' '     'Changed On'   ''   ''
      '10'    g_cnt  ''.

g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'UTIME' 'GT_FINAL' '' ''
      ' '     'Time'   ''   ''
      '10'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'USERNAME' 'GT_FINAL' '' ''
      ' '     'User Name'   ''   ''
      '12'    g_cnt  ''.

g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'CHANGENR' 'GT_FINAL' '' ''
      ' '     'Change Doc. No'   ''   ''
      '12'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'OBJECTID' 'GT_FINAL' '' ''
      ' '     'Object ID'   ''   ''
      '12'    g_cnt  ''.

g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'MATNR' 'GT_FINAL' '' ''
      ' '     'Material'   ''   ''
      '15'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'STLAL' 'GT_FINAL' '' ''
      ' '     'Alt. BOM'   ''   ''
      '8'    g_cnt  ''.

g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'IDNRK' 'GT_FINAL' '' ''
      ' '     'BOM Component'   ''   ''
      '15'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'CHNGIND' 'GT_FINAL' '' ''
      ' '     'Action'   ''   ''
      '12'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'TEXT' 'GT_FINAL' '' ''
      ' '     'Action Text'   ''   ''
      '15'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'FIELD' 'GT_FINAL' '' ''
      ' '     'Field Description'   ''   ''
      '23'    g_cnt  ''.

g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'VALUE_OLD' 'GT_FINAL' '' ''
      ' '     'Old Value'   ''   ''
      '12'    g_cnt  ''.


g_cnt = g_cnt + 1.
PERFORM  fill_alv_fieldcat USING 'VALUE_NEW' 'GT_FINAL' '' ''
      ' '     'New Value'   ''   ''
      '12'    g_cnt  ''.


*****************Start of changes by Pramod Ubale*****************   07.11.2016 14:50:28   As Per Niteen Doijode
IF sy-uname = 'NITEEN'.
  DATA : it_zcs80data TYPE STANDARD TABLE OF /inowits/mb_log, "zcs80data,
         wa_zcs80data TYPE /inowits/mb_log,
         lv_counter   TYPE i.

  DELETE FROM /inowits/mb_log WHERE werks = p_werks.
  COMMIT WORK.

  LOOP AT gt_final INTO gs_final.
    MOVE-CORRESPONDING gs_final TO wa_zcs80data.
    wa_zcs80data-mandt = sy-mandt.
    lv_counter = lv_counter + 1.
    wa_zcs80data-counter = lv_counter.
    wa_zcs80data-cdate = sy-datum.
    MODIFY /inowits/mb_log FROM wa_zcs80data.
    COMMIT WORK.
    CLEAR : wa_zcs80data.
  ENDLOOP.
ENDIF.
*****************End of changes by Pramod Ubale*****************      07.11.2016 14:50:28   As Per Niteen Doijode


CALL FUNCTION 'REUSE_ALV_GRID_DISPLAY'
  EXPORTING
*   I_INTERFACE_CHECK  = ' '
*   I_BYPASSING_BUFFER = ' '
*   I_BUFFER_ACTIVE    = ' '
    i_callback_program = sy-repid
*   I_CALLBACK_PF_STATUS_SET          = ' '
*   I_CALLBACK_USER_COMMAND           = ' '
*   I_CALLBACK_TOP_OF_PAGE            = ' '
*   I_CALLBACK_HTML_TOP_OF_PAGE       = ' '
*   I_CALLBACK_HTML_END_OF_LIST       = ' '
*   I_STRUCTURE_NAME   =
*   I_BACKGROUND_ID    = ' '
*   I_GRID_TITLE       =
*   I_GRID_SETTINGS    =
*   IS_LAYOUT          =
    it_fieldcat        = gt_alv_fieldcat
*   IT_EXCLUDING       =
*   IT_SPECIAL_GROUPS  =
*   IT_SORT            =
*   IT_FILTER          =
*   IS_SEL_HIDE        =
*   I_DEFAULT          = 'X'
    i_save             = 'A'
*   IS_VARIANT         =
*   IT_EVENTS          =
*   IT_EVENT_EXIT      =
*   IS_PRINT           =
*   IS_REPREP_ID       =
*   I_SCREEN_START_COLUMN             = 0
*   I_SCREEN_START_LINE               = 0
*   I_SCREEN_END_COLUMN               = 0
*   I_SCREEN_END_LINE  = 0
*   I_HTML_HEIGHT_TOP  = 0
*   I_HTML_HEIGHT_END  = 0
*   IT_ALV_GRAPHICS    =
*   IT_HYPERLINK       =
*   IT_ADD_FIELDCAT    =
*   IT_EXCEPT_QINFO    =
*   IR_SALV_FULLSCREEN_ADAPTER        =
*   IMPORTING
*   E_EXIT_CAUSED_BY_CALLER           =
*   ES_EXIT_CAUSED_BY_USER            =
  TABLES
    t_outtab           = gt_final
*   EXCEPTIONS
*   PROGRAM_ERROR      = 1
*   OTHERS             = 2
  .
IF sy-subrc <> 0.
* MESSAGE ID SY-MSGID TYPE SY-MSGTY NUMBER SY-MSGNO
*         WITH SY-MSGV1 SY-MSGV2 SY-MSGV3 SY-MSGV4.
ENDIF.









*&---------------------------------------------------------------------*
*&      Form  fill_alv_fieldcat
*&---------------------------------------------------------------------*
*       text
*----------------------------------------------------------------------*
*      -->P_FIELDNAME    text
*      -->P_TABNAME      text
*      -->P_REF_FIELD    text
*      -->P_REF_TABNAME  text
*      -->P_NO_OUT       text
*      -->P_STEXT        text
*      -->P_MTEXT        text
*      -->P_LTEXT        text
*      -->P_OUTLEN       text
*      -->P_CNT          text
*      -->P_FIX          text
*----------------------------------------------------------------------*
FORM fill_alv_fieldcat USING p_fieldname
   p_tabname
   p_ref_field
   p_ref_tabname
   p_no_out
   p_stext
   p_mtext
   p_ltext
   p_outlen
   p_cnt
   p_fix.

  DATA fieldcat TYPE slis_fieldcat_alv.
  fieldcat-col_pos = p_cnt.
  fieldcat-fieldname = p_fieldname .
  fieldcat-tabname  = p_tabname .
  fieldcat-ref_fieldname =  p_ref_field .
  fieldcat-ref_tabname = p_ref_tabname .
  fieldcat-no_out = p_no_out .
  fieldcat-outputlen = p_outlen .
  fieldcat-seltext_m =  p_mtext .
  fieldcat-seltext_l =  p_ltext .
  fieldcat-seltext_s =  p_stext .
  fieldcat-reptext_ddic =  p_stext .
  fieldcat-fix_column = p_fix.
*
*
*    IF p_fieldname = 'CHK'.
*    fieldcat-checkbox = 'X'.
*    fieldcat-edit = 'X'.
*  ENDIF.

  APPEND fieldcat TO gt_alv_fieldcat.
  CLEAR  fieldcat.

ENDFORM.                    " fill_alv_fieldcat