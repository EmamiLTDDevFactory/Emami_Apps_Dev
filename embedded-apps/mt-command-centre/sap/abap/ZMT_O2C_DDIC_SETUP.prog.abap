*&---------------------------------------------------------------------*
*& Report ZMT_O2C_DDIC_SETUP
*&---------------------------------------------------------------------*
*& MT Command Centre: creates the app's OWN dictionary objects (domains, data elements, transparent tables,
*& lock objects) in one package and records each on one transport task, then activates them.
*&
*& Safe by design:
*&  - it only CREATES: any ACTIVE object that already exists is skipped and reported, never changed (an inactive
*&    one of this package, left by an earlier run that stopped on an error, is saved again);
*&  - field names avoid DDIC reserved words (table TRESE: MODE, PARTIAL, RESULT ...);
*&  - it never touches a standard or existing Z object (the lock object EZMT_B2B_PO only reads the
*&    existing table ZB2B_PO_HEADER, it does not change it);
*&  - "Test run" (default ON) only lists what it would create.
*& Run in the development system only (SE38, F8). The task must be yours and modifiable.
*&---------------------------------------------------------------------*
REPORT zmt_o2c_ddic_setup.

PARAMETERS: p_task TYPE e070-trkorr OBLIGATORY DEFAULT 'EDSK9B0F8D',
            p_devc TYPE tadir-devclass OBLIGATORY DEFAULT 'ZEMAMI',
            p_test AS CHECKBOX DEFAULT 'X'.

TYPES: BEGIN OF ty_dom,
         name  TYPE domname,
         type  TYPE datatype_d,
         leng  TYPE ddleng,
         dec   TYPE decimals,
         olen  TYPE outputlen,
         lower TYPE lowercase,
         text  TYPE as4text,
         fixed TYPE string,          " 'E=Emami price final;Z=Zero tolerance'
       END OF ty_dom,
       BEGIN OF ty_fld,
         tab  TYPE tabname,
         name TYPE fieldname,
         key  TYPE keyflag,
         dtel TYPE rollname,
         ref  TYPE fieldname,        " reference field (unit) for QUAN
       END OF ty_fld,
       BEGIN OF ty_tab,
         name  TYPE tabname,
         text  TYPE as4text,
         cls   TYPE dd09v-tabart,         " APPL0 master / APPL1 transactional
         size  TYPE dd09v-tabkat,
         log   TYPE dd09v-protokoll,
       END OF ty_tab.

DATA: gt_dom TYPE STANDARD TABLE OF ty_dom WITH EMPTY KEY,
      gt_fld TYPE STANDARD TABLE OF ty_fld WITH EMPTY KEY,
      gt_tab TYPE STANDARD TABLE OF ty_tab WITH EMPTY KEY,
      gv_err TYPE i.

START-OF-SELECTION.
  PERFORM check_task.
  PERFORM define.
  PERFORM domains.
  PERFORM tables.
  PERFORM locks.
  PERFORM appends.
  IF p_test = abap_true.
    WRITE: / 'Test run: nothing was created. Untick "Test run" to create.'.
  ELSEIF gv_err = 0.
    WRITE: / 'Done. All objects are on task', p_task.
  ELSE.
    WRITE: / gv_err, 'error(s) - see the lines marked ERROR above.'.
  ENDIF.

*----------------------------------------------------------------------
FORM check_task.
  SELECT SINGLE trkorr, trfunction, trstatus, as4user, strkorr FROM e070 WHERE trkorr = @p_task INTO @DATA(ls_task).
  IF sy-subrc <> 0 OR ls_task-trstatus <> 'D' OR ls_task-as4user <> sy-uname OR ls_task-strkorr IS INITIAL.
    MESSAGE 'Give a modifiable TASK (not the request) that belongs to you.' TYPE 'E'.
  ENDIF.
  SELECT SINGLE devclass FROM tdevc WHERE devclass = @p_devc INTO @DATA(lv_devc).
  IF sy-subrc <> 0.
    MESSAGE |Package { p_devc } does not exist.| TYPE 'E'.
  ENDIF.
ENDFORM.

*----------------------------------------------------------------------
* What to create. Data element = domain name (one each). Lower case where the app stores e-mails / ids / JSON.
FORM define.
  gt_dom = VALUE #(
    ( name = 'ZMT_REQUEST_ID'     type = 'CHAR' leng = 40 olen = 40 lower = 'X' text = 'MT: idempotency key from the app' )
    ( name = 'ZMT_DOC_REF'        type = 'CHAR' leng = 40 olen = 40 lower = 'X' text = 'MT: document reference in a request' )
    ( name = 'ZMT_ACTION'         type = 'CHAR' leng = 20 olen = 20 text = 'MT: document action' )
    ( name = 'ZMT_APP_USER'       type = 'CHAR' leng = 80 olen = 80 lower = 'X' text = 'MT: Emami Apps user (e-mail)' )
    ( name = 'ZMT_RESULT_JSON'    type = 'STRG' leng = 0  olen = 0  lower = 'X' text = 'MT: result (JSON)' )
    ( name = 'ZMT_FLAG'           type = 'CHAR' leng = 1  olen = 1  text = 'MT: yes / no' fixed = 'X=Yes; =No' )
    ( name = 'ZMT_B2B_PRICE_MODE' type = 'CHAR' leng = 1  olen = 1  text = 'MT: retailer PO price check mode'
      fixed = 'E=Emami price final;Z=Zero tolerance;T=Tolerance per piece' )
    ( name = 'ZMT_B2B_TOL'        type = 'DEC'  leng = 7  dec = 2 olen = 9  text = 'MT: price tolerance per piece (INR)' )
    ( name = 'ZMT_B2B_AMT'        type = 'DEC'  leng = 11 dec = 2 olen = 15 text = 'MT: amount (INR)' )
    ( name = 'ZMT_B2B_OUTCOME'    type = 'CHAR' leng = 12 olen = 12 text = 'MT: PO line outcome' )
    ( name = 'ZMT_B2B_QUEUE'      type = 'CHAR' leng = 10 olen = 10 text = 'MT: PO line work queue' )
    ( name = 'ZMT_SP_ID'          type = 'CHAR' leng = 40 olen = 40 lower = 'X' text = 'MT: supply protection id' )
    ( name = 'ZMT_SP_BUCKET'      type = 'CHAR' leng = 1  olen = 1  text = 'MT: protection period' fixed = 'W=Week;M=Month' )
    ( name = 'ZMT_SP_MODE'        type = 'CHAR' leng = 1  olen = 1  text = 'MT: protection mode' fixed = 'L=Log only;E=Enforce;O=Off' )
    ( name = 'ZMT_SP_NAME'        type = 'CHAR' leng = 40 olen = 40 lower = 'X' text = 'MT: protection group name' )
    ( name = 'ZMT_SP_QTY'         type = 'QUAN' leng = 15 dec = 3 olen = 20 text = 'MT: protected quantity' )
    ( name = 'ZMT_SP_CHAR'        type = 'CHAR' leng = 10 olen = 10 text = 'MT: protection characteristic'
      fixed = 'KUNNR=Sold-to party;KDGRP=Customer group;VKORG=Sales organisation;VTWEG=Distribution channel' )
    ( name = 'ZMT_SP_VALUE'       type = 'CHAR' leng = 18 olen = 18 text = 'MT: characteristic value' ) ).

  gt_tab = VALUE #(
    ( name = 'ZMT_DOC_IDEMP' text = 'MT Command Centre: documents already created' cls = 'APPL1' size = '2' )
    ( name = 'ZMT_B2B_RULE'  text = 'MT: retailer PO check rule per customer' cls = 'APPL0' size = '0' log = 'X' )
    ( name = 'ZMT_B2B_RES'   text = 'MT: retailer PO line decision' cls = 'APPL1' size = '3' )
    ( name = 'ZMT_B2B_RUN'   text = 'MT: retailer PO engine run' cls = 'APPL1' size = '0' )
    ( name = 'ZMT_SP_OBJ'    text = 'MT: supply protection object' cls = 'APPL0' size = '0' log = 'X' )
    ( name = 'ZMT_SP_GRP'    text = 'MT: supply protection group' cls = 'APPL0' size = '0' log = 'X' )
    ( name = 'ZMT_SP_CHR'    text = 'MT: supply protection group values' cls = 'APPL0' size = '0' log = 'X' )
    ( name = 'ZMT_SP_BQTY'   text = 'MT: supply protection qty per period' cls = 'APPL0' size = '0' log = 'X' )
    ( name = 'ZMT_SP_LOG'    text = 'MT: supply protection check log' cls = 'APPL1' size = '2' ) ).

  gt_fld = VALUE #(
    ( tab = 'ZMT_DOC_IDEMP' name = 'MANDT'        key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'REQUEST_ID'   key = 'X' dtel = 'ZMT_REQUEST_ID' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'REF'          key = 'X' dtel = 'ZMT_DOC_REF' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'ACTION'                 dtel = 'ZMT_ACTION' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'APP_USER'               dtel = 'ZMT_APP_USER' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'CREATED_BY'             dtel = 'ERNAM' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'CREATED_AT'             dtel = 'TIMESTAMPL' )
    ( tab = 'ZMT_DOC_IDEMP' name = 'RESULT_JSON'            dtel = 'ZMT_RESULT_JSON' )

    ( tab = 'ZMT_B2B_RULE' name = 'MANDT'       key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_B2B_RULE' name = 'KUNNR'       key = 'X' dtel = 'KUNNR' )
    ( tab = 'ZMT_B2B_RULE' name = 'VTWEG'       key = 'X' dtel = 'VTWEG' )
    ( tab = 'ZMT_B2B_RULE' name = 'VALID_TO'    key = 'X' dtel = 'DATBI' )
    ( tab = 'ZMT_B2B_RULE' name = 'VALID_FROM'            dtel = 'DATAB' )
    ( tab = 'ZMT_B2B_RULE' name = 'MRP_CHECK'             dtel = 'ZMT_FLAG' )
    ( tab = 'ZMT_B2B_RULE' name = 'PRICE_MODE'            dtel = 'ZMT_B2B_PRICE_MODE' )
    ( tab = 'ZMT_B2B_RULE' name = 'TOL_PER_PC'            dtel = 'ZMT_B2B_TOL' )
    ( tab = 'ZMT_B2B_RULE' name = 'PO_INCL_GST'           dtel = 'ZMT_FLAG' )
    ( tab = 'ZMT_B2B_RULE' name = 'CHANGED_BY'            dtel = 'ZMT_APP_USER' )
    ( tab = 'ZMT_B2B_RULE' name = 'CHANGED_ON'            dtel = 'TIMESTAMPL' )

    ( tab = 'ZMT_B2B_RES' name = 'MANDT'           key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_B2B_RES' name = 'PO_NO'           key = 'X' dtel = 'BSTKD' )
    ( tab = 'ZMT_B2B_RES' name = 'PO_ITEM'         key = 'X' dtel = 'EBELP' )
    ( tab = 'ZMT_B2B_RES' name = 'RUN_ID'                    dtel = 'SYSUUID_C32' )
    ( tab = 'ZMT_B2B_RES' name = 'OUTCOME'                   dtel = 'ZMT_B2B_OUTCOME' )
    ( tab = 'ZMT_B2B_RES' name = 'ABGRU'                     dtel = 'ABGRU' )
    ( tab = 'ZMT_B2B_RES' name = 'QUEUE'                     dtel = 'ZMT_B2B_QUEUE' )
    ( tab = 'ZMT_B2B_RES' name = 'ZDO5'                      dtel = 'ZMT_B2B_AMT' )
    ( tab = 'ZMT_B2B_RES' name = 'PO_MRP_REC'                dtel = 'ZMT_FLAG' )
    ( tab = 'ZMT_B2B_RES' name = 'RESULT_JSON'               dtel = 'ZMT_RESULT_JSON' )
    ( tab = 'ZMT_B2B_RES' name = 'RESOLUTION_JSON'           dtel = 'ZMT_RESULT_JSON' )
    ( tab = 'ZMT_B2B_RES' name = 'PROCESSED_BY'              dtel = 'ZMT_APP_USER' )
    ( tab = 'ZMT_B2B_RES' name = 'PROCESSED_AT'              dtel = 'TIMESTAMPL' )

    ( tab = 'ZMT_B2B_RUN' name = 'MANDT'      key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_B2B_RUN' name = 'RUN_ID'     key = 'X' dtel = 'SYSUUID_C32' )
    ( tab = 'ZMT_B2B_RUN' name = 'STARTED_AT'           dtel = 'TIMESTAMPL' )
    ( tab = 'ZMT_B2B_RUN' name = 'STARTED_BY'           dtel = 'ZMT_APP_USER' )
    ( tab = 'ZMT_B2B_RUN' name = 'POS'                  dtel = 'INT4' )
    ( tab = 'ZMT_B2B_RUN' name = 'CREATED'              dtel = 'INT4' )
    ( tab = 'ZMT_B2B_RUN' name = 'PARTIAL_CNT'          dtel = 'INT4' )
    ( tab = 'ZMT_B2B_RUN' name = 'ERRORS'               dtel = 'INT4' )

    ( tab = 'ZMT_SP_OBJ' name = 'MANDT'      key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_SP_OBJ' name = 'OBJ_ID'     key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_OBJ' name = 'MATNR'                dtel = 'MATNR' )
    ( tab = 'ZMT_SP_OBJ' name = 'WERKS'                dtel = 'WERKS_D' )
    ( tab = 'ZMT_SP_OBJ' name = 'BUCKET'               dtel = 'ZMT_SP_BUCKET' )
    ( tab = 'ZMT_SP_OBJ' name = 'SP_MODE'               dtel = 'ZMT_SP_MODE' )
    ( tab = 'ZMT_SP_OBJ' name = 'VALID_FROM'           dtel = 'DATAB' )
    ( tab = 'ZMT_SP_OBJ' name = 'VALID_TO'             dtel = 'DATBI' )
    ( tab = 'ZMT_SP_OBJ' name = 'CHANGED_BY'           dtel = 'ZMT_APP_USER' )
    ( tab = 'ZMT_SP_OBJ' name = 'CHANGED_ON'           dtel = 'TIMESTAMPL' )

    ( tab = 'ZMT_SP_GRP' name = 'MANDT'    key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_SP_GRP' name = 'OBJ_ID'   key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_GRP' name = 'GRP_ID'   key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_GRP' name = 'PRIORITY'           dtel = 'INT1' )
    ( tab = 'ZMT_SP_GRP' name = 'GRP_NAME'           dtel = 'ZMT_SP_NAME' )
    ( tab = 'ZMT_SP_GRP' name = 'QTY'                dtel = 'ZMT_SP_QTY' ref = 'MEINS' )
    ( tab = 'ZMT_SP_GRP' name = 'MEINS'              dtel = 'MEINS' )

    ( tab = 'ZMT_SP_CHR' name = 'MANDT'      key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_SP_CHR' name = 'OBJ_ID'     key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_CHR' name = 'GRP_ID'     key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_CHR' name = 'CHAR_NAME'  key = 'X' dtel = 'ZMT_SP_CHAR' )
    ( tab = 'ZMT_SP_CHR' name = 'CHAR_VALUE' key = 'X' dtel = 'ZMT_SP_VALUE' )

    ( tab = 'ZMT_SP_BQTY' name = 'MANDT'        key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_SP_BQTY' name = 'OBJ_ID'       key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_BQTY' name = 'GRP_ID'       key = 'X' dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_BQTY' name = 'BUCKET_START' key = 'X' dtel = 'DATUM' )
    ( tab = 'ZMT_SP_BQTY' name = 'QTY'                    dtel = 'ZMT_SP_QTY' ref = 'MEINS' )
    ( tab = 'ZMT_SP_BQTY' name = 'MEINS'                  dtel = 'MEINS' )

    ( tab = 'ZMT_SP_LOG' name = 'MANDT'      key = 'X' dtel = 'MANDT' )
    ( tab = 'ZMT_SP_LOG' name = 'VBELN'      key = 'X' dtel = 'VBELN_VA' )
    ( tab = 'ZMT_SP_LOG' name = 'POSNR'      key = 'X' dtel = 'POSNR_VA' )
    ( tab = 'ZMT_SP_LOG' name = 'CHECKED_AT' key = 'X' dtel = 'TIMESTAMPL' )
    ( tab = 'ZMT_SP_LOG' name = 'OBJ_ID'               dtel = 'ZMT_SP_ID' )
    ( tab = 'ZMT_SP_LOG' name = 'GRP_NAME'             dtel = 'ZMT_SP_NAME' )
    ( tab = 'ZMT_SP_LOG' name = 'REQ_QTY'              dtel = 'ZMT_SP_QTY' ref = 'MEINS' )
    ( tab = 'ZMT_SP_LOG' name = 'HELD_QTY'             dtel = 'ZMT_SP_QTY' ref = 'MEINS' )
    ( tab = 'ZMT_SP_LOG' name = 'CONF_QTY'             dtel = 'ZMT_SP_QTY' ref = 'MEINS' )
    ( tab = 'ZMT_SP_LOG' name = 'SP_MODE'               dtel = 'ZMT_SP_MODE' )
    ( tab = 'ZMT_SP_LOG' name = 'MEINS'                dtel = 'MEINS' ) ).
ENDFORM.

*----------------------------------------------------------------------
* Records the object in the package (TADIR) and on the task (E071).
FORM register USING iv_type TYPE trobjtype iv_name TYPE csequence.
  DATA lt_e071  TYPE STANDARD TABLE OF e071.
  DATA lt_e071k TYPE STANDARD TABLE OF e071k.
  " an inactive object left by an earlier run is ours already (package + task): only an object of another
  " package stops here, so the report never takes over somebody else's object
  SELECT SINGLE devclass FROM tadir WHERE pgmid = 'R3TR' AND object = @iv_type AND obj_name = @iv_name INTO @DATA(lv_pkg).
  IF sy-subrc = 0.
    IF lv_pkg <> p_devc.
      gv_err = gv_err + 1.
      WRITE: / 'ERROR', iv_type, iv_name, 'belongs to package', lv_pkg.
    ENDIF.
    RETURN.
  ENDIF.
  CALL FUNCTION 'TR_TADIR_INTERFACE'
    EXPORTING
      wi_test_modus       = space
      wi_tadir_pgmid      = 'R3TR'
      wi_tadir_object     = iv_type
      wi_tadir_obj_name   = CONV sobj_name( iv_name )
      wi_tadir_devclass   = p_devc
      wi_tadir_masterlang = sy-langu
      wi_tadir_author     = sy-uname
    EXCEPTIONS
      OTHERS              = 1.
  IF sy-subrc <> 0.
    gv_err = gv_err + 1.
    WRITE: / 'ERROR package entry', iv_type, iv_name, sy-msgid, sy-msgno, sy-msgv1.
    RETURN.
  ENDIF.
  lt_e071 = VALUE #( ( trkorr = p_task pgmid = 'R3TR' object = iv_type obj_name = iv_name ) ).
  CALL FUNCTION 'TR_APPEND_TO_COMM_OBJS_KEYS'
    EXPORTING
      wi_trkorr = p_task
      iv_dialog = space
    TABLES
      wt_e071   = lt_e071
      wt_e071k  = lt_e071k
    EXCEPTIONS
      OTHERS    = 1.
  IF sy-subrc <> 0.
    gv_err = gv_err + 1.
    WRITE: / 'ERROR transport entry', iv_type, iv_name, sy-msgid, sy-msgno, sy-msgv1.
  ENDIF.
ENDFORM.

*----------------------------------------------------------------------
FORM domains.
  DATA: ls_dd01 TYPE dd01v, lt_dd07 TYPE STANDARD TABLE OF dd07v, ls_dd04 TYPE dd04v, lv_rc TYPE sysubrc.
  LOOP AT gt_dom INTO DATA(ls_dom).
    " domain
    SELECT SINGLE domname FROM dd01l WHERE domname = @ls_dom-name INTO @DATA(lv_x1).
    IF sy-subrc = 0.
      WRITE: / 'exists, skipped  DOMA', ls_dom-name.
    ELSEIF p_test = abap_true.
      WRITE: / 'would create     DOMA', ls_dom-name.
    ELSE.
      ls_dd01 = VALUE #( domname = ls_dom-name ddlanguage = sy-langu datatype = ls_dom-type leng = ls_dom-leng
                         decimals = ls_dom-dec outputlen = ls_dom-olen lowercase = ls_dom-lower ddtext = ls_dom-text
                         valexi = COND #( WHEN ls_dom-fixed IS NOT INITIAL THEN 'X' ) ).
      CLEAR lt_dd07.
      IF ls_dom-fixed IS NOT INITIAL.
        SPLIT ls_dom-fixed AT ';' INTO TABLE DATA(lt_vals).
        LOOP AT lt_vals INTO DATA(lv_val).
          SPLIT lv_val AT '=' INTO DATA(lv_low) DATA(lv_txt).
          APPEND VALUE #( domname = ls_dom-name valpos = sy-tabix ddlanguage = sy-langu
                          domvalue_l = lv_low ddtext = lv_txt ) TO lt_dd07.
        ENDLOOP.
      ENDIF.
      CALL FUNCTION 'DDIF_DOMA_PUT'
        EXPORTING name = CONV ddobjname( ls_dom-name ) dd01v_wa = ls_dd01
        TABLES dd07v_tab = lt_dd07
        EXCEPTIONS OTHERS = 1.
      IF sy-subrc <> 0.
        gv_err = gv_err + 1. WRITE: / 'ERROR save DOMA', ls_dom-name. CONTINUE.
      ENDIF.
      PERFORM register USING 'DOMA' ls_dom-name.
      CALL FUNCTION 'DDIF_DOMA_ACTIVATE'
        EXPORTING name = CONV ddobjname( ls_dom-name )
        IMPORTING rc = lv_rc
        EXCEPTIONS OTHERS = 1.
      IF sy-subrc <> 0 OR lv_rc > 4.
        gv_err = gv_err + 1. WRITE: / 'ERROR activate DOMA', ls_dom-name, lv_rc.
      ELSE.
        WRITE: / 'created + active DOMA', ls_dom-name.
      ENDIF.
    ENDIF.

    " data element of the same name
    SELECT SINGLE rollname FROM dd04l WHERE rollname = @ls_dom-name INTO @DATA(lv_x2).
    IF sy-subrc = 0.
      WRITE: / 'exists, skipped  DTEL', ls_dom-name.
    ELSEIF p_test = abap_true.
      WRITE: / 'would create     DTEL', ls_dom-name.
    ELSE.
      DATA(lv_short) = CONV scrtext_s( ls_dom-text+4 ).
      ls_dd04 = VALUE #( rollname = ls_dom-name ddlanguage = sy-langu domname = ls_dom-name ddtext = ls_dom-text
                         reptext = ls_dom-text+4 scrtext_s = lv_short scrtext_m = ls_dom-text+4 scrtext_l = ls_dom-text+4
                         headlen = 40 scrlen1 = 10 scrlen2 = 20 scrlen3 = 40 ).
      CALL FUNCTION 'DDIF_DTEL_PUT'
        EXPORTING name = CONV ddobjname( ls_dom-name ) dd04v_wa = ls_dd04
        EXCEPTIONS OTHERS = 1.
      IF sy-subrc <> 0.
        gv_err = gv_err + 1. WRITE: / 'ERROR save DTEL', ls_dom-name. CONTINUE.
      ENDIF.
      PERFORM register USING 'DTEL' ls_dom-name.
      CALL FUNCTION 'DDIF_DTEL_ACTIVATE'
        EXPORTING name = CONV ddobjname( ls_dom-name )
        IMPORTING rc = lv_rc
        EXCEPTIONS OTHERS = 1.
      IF sy-subrc <> 0 OR lv_rc > 4.
        gv_err = gv_err + 1. WRITE: / 'ERROR activate DTEL', ls_dom-name, lv_rc.
      ELSE.
        WRITE: / 'created + active DTEL', ls_dom-name.
      ENDIF.
    ENDIF.
  ENDLOOP.
ENDFORM.

*----------------------------------------------------------------------
FORM tables.
  DATA: ls_dd02 TYPE dd02v, ls_dd09 TYPE dd09v, lt_dd03 TYPE STANDARD TABLE OF dd03p, lv_rc TYPE sysubrc.
  LOOP AT gt_tab INTO DATA(ls_tab).
    SELECT SINGLE tabname FROM dd02l WHERE tabname = @ls_tab-name AND as4local = 'A' INTO @DATA(lv_x).
    IF sy-subrc = 0.
      WRITE: / 'exists, skipped  TABL', ls_tab-name. CONTINUE.
    ELSEIF p_test = abap_true.
      WRITE: / 'would create     TABL', ls_tab-name. CONTINUE.
    ENDIF.
    ls_dd02 = VALUE #( tabname = ls_tab-name ddlanguage = sy-langu tabclass = 'TRANSP' contflag = 'A'
                       ddtext = ls_tab-text mainflag = 'X' clidep = 'X' ).
    ASSIGN COMPONENT 'EXCLASS' OF STRUCTURE ls_dd02 TO FIELD-SYMBOL(<lv_excl>).
    IF sy-subrc = 0. <lv_excl> = '1'. ENDIF.     " cannot be enhanced
    ls_dd09 = VALUE #( tabname = ls_tab-name as4local = 'A' tabart = ls_tab-cls tabkat = ls_tab-size
                       bufallow = 'N' protokoll = ls_tab-log ).
    CLEAR lt_dd03.
    LOOP AT gt_fld INTO DATA(ls_f) WHERE tab = ls_tab-name.
      APPEND VALUE #( tabname = ls_tab-name fieldname = ls_f-name ddlanguage = sy-langu position = lines( lt_dd03 ) + 1
                      keyflag = ls_f-key notnull = ls_f-key rollname = ls_f-dtel
                      reftable = COND #( WHEN ls_f-ref IS NOT INITIAL THEN ls_tab-name ) reffield = ls_f-ref ) TO lt_dd03.
    ENDLOOP.
    CALL FUNCTION 'DDIF_TABL_PUT'
      EXPORTING name = CONV ddobjname( ls_tab-name ) dd02v_wa = ls_dd02 dd09l_wa = ls_dd09
      TABLES dd03p_tab = lt_dd03
      EXCEPTIONS OTHERS = 1.
    IF sy-subrc <> 0.
      gv_err = gv_err + 1. WRITE: / 'ERROR save TABL', ls_tab-name, sy-msgid, sy-msgno, sy-msgv1. CONTINUE.
    ENDIF.
    PERFORM register USING 'TABL' ls_tab-name.
    CALL FUNCTION 'DDIF_TABL_ACTIVATE'
      EXPORTING name = CONV ddobjname( ls_tab-name ) auth_chk = space
      IMPORTING rc = lv_rc
      EXCEPTIONS OTHERS = 1.
    IF sy-subrc <> 0 OR lv_rc > 4.
      gv_err = gv_err + 1. WRITE: / 'ERROR activate TABL', ls_tab-name, lv_rc, '(see SE11 activation log)'.
    ELSE.
      WRITE: / 'created + active TABL', ls_tab-name.
    ENDIF.
  ENDLOOP.
ENDFORM.

*----------------------------------------------------------------------
* Lock objects: EZMT_DOC_IDEMP on ZMT_DOC_IDEMP (REQUEST_ID, REF), EZMT_B2B_PO on ZB2B_PO_HEADER (PO_NO).
FORM locks.
  PERFORM lock USING 'EZMT_DOC_IDEMP' 'ZMT_DOC_IDEMP' 'MT: document request being created' 'MANDT REQUEST_ID REF'.
  PERFORM lock USING 'EZMT_B2B_PO' 'ZB2B_PO_HEADER' 'MT: retailer PO being converted' 'MANDT PO_NO'.
ENDFORM.

FORM lock USING iv_name TYPE csequence iv_tab TYPE tabname iv_text TYPE csequence iv_fields TYPE csequence.
  DATA: ls_dd25 TYPE dd25v, lt_dd26 TYPE STANDARD TABLE OF dd26e, lt_dd27 TYPE STANDARD TABLE OF dd27p, lv_rc TYPE sysubrc.
  SELECT SINGLE viewname FROM dd25l WHERE viewname = @iv_name AND as4local = 'A' INTO @DATA(lv_x).
  IF sy-subrc = 0.
    WRITE: / 'exists, skipped  ENQU', iv_name. RETURN.
  ELSEIF p_test = abap_true.
    WRITE: / 'would create     ENQU', iv_name. RETURN.
  ENDIF.
  ls_dd25 = VALUE #( viewname = iv_name ddlanguage = sy-langu aggtype = 'E' roottab = iv_tab ddtext = iv_text ).
  lt_dd26 = VALUE #( ( viewname = iv_name tabname = iv_tab tabpos = 1 fortabname = iv_tab enqmode = 'E' ) ).
  SPLIT iv_fields AT space INTO TABLE DATA(lt_names).
  LOOP AT lt_names INTO DATA(lv_f).
    SELECT SINGLE rollname FROM dd03l WHERE tabname = @iv_tab AND fieldname = @lv_f AND as4local = 'A' INTO @DATA(lv_roll).
    APPEND VALUE #( viewname = iv_name objpos = sy-tabix ddlanguage = sy-langu viewfield = lv_f tabname = iv_tab
                    fieldname = lv_f keyflag = 'X' rollname = lv_roll enqmode = 'E' ) TO lt_dd27.
  ENDLOOP.
  CALL FUNCTION 'DDIF_ENQU_PUT'
    EXPORTING name = CONV ddobjname( iv_name ) dd25v_wa = ls_dd25
    TABLES dd26e_tab = lt_dd26 dd27p_tab = lt_dd27
    EXCEPTIONS OTHERS = 1.
  IF sy-subrc <> 0.
    gv_err = gv_err + 1. WRITE: / 'ERROR save ENQU', iv_name, sy-msgid, sy-msgno, sy-msgv1. RETURN.
  ENDIF.
  PERFORM register USING 'ENQU' iv_name.
  CALL FUNCTION 'DDIF_ENQU_ACTIVATE'
    EXPORTING name = CONV ddobjname( iv_name )
    IMPORTING rc = lv_rc
    EXCEPTIONS OTHERS = 1.
  IF sy-subrc <> 0 OR lv_rc > 4.
    gv_err = gv_err + 1. WRITE: / 'ERROR activate ENQU', iv_name, lv_rc.
  ELSE.
    WRITE: / 'created + active ENQU', iv_name.
  ENDIF.
ENDFORM.

*----------------------------------------------------------------------
* New append structure ZAMT_BAPE_VBAPX on BAPE_VBAPX with the X flag for ZZMRP: without it BAPI_SALESDOCUMENT_CHANGE /
* _CREATE does not move BAPE_VBAP-ZZMRP into VBAP-ZZMRP (VBAPKOZ / VBAPKOZX / BAPE_VBAP already have the field).
* A NEW append (SAP's modification-free enhancement); the existing append ZABAPE_VBAPX is not touched.
FORM appends.
  DATA: ls_dd02 TYPE dd02v, lt_dd03 TYPE STANDARD TABLE OF dd03p, lv_rc TYPE sysubrc.
  SELECT SINGLE fieldname FROM dd03l WHERE tabname = 'BAPE_VBAPX' AND fieldname = 'ZZMRP' AND as4local = 'A' INTO @DATA(lv_have).
  IF sy-subrc = 0.
    WRITE: / 'exists, skipped  BAPE_VBAPX-ZZMRP'. RETURN.
  ENDIF.
  SELECT SINGLE tabname FROM dd02l WHERE tabname = 'ZAMT_BAPE_VBAPX' AND as4local = 'A' INTO @DATA(lv_x).
  IF sy-subrc = 0.
    WRITE: / 'exists, skipped  TABL ZAMT_BAPE_VBAPX'. RETURN.
  ELSEIF p_test = abap_true.
    WRITE: / 'would create     TABL ZAMT_BAPE_VBAPX (append to BAPE_VBAPX: ZZMRP flag)'. RETURN.
  ENDIF.
  ls_dd02 = VALUE #( tabname = 'ZAMT_BAPE_VBAPX' ddlanguage = sy-langu tabclass = 'APPEND' sqltab = 'BAPE_VBAPX'
                     ddtext = 'MT: BAPI extension flag for item MRP (ZZMRP)' ).
  ASSIGN COMPONENT 'EXCLASS' OF STRUCTURE ls_dd02 TO FIELD-SYMBOL(<lv_excl>).
  IF sy-subrc = 0. <lv_excl> = '1'. ENDIF.
  lt_dd03 = VALUE #( ( tabname = 'ZAMT_BAPE_VBAPX' fieldname = 'ZZMRP' ddlanguage = sy-langu position = 1 rollname = 'CHAR1' ) ).
  CALL FUNCTION 'DDIF_TABL_PUT'
    EXPORTING name = 'ZAMT_BAPE_VBAPX' dd02v_wa = ls_dd02
    TABLES dd03p_tab = lt_dd03
    EXCEPTIONS OTHERS = 1.
  IF sy-subrc <> 0.
    gv_err = gv_err + 1. WRITE: / 'ERROR save TABL ZAMT_BAPE_VBAPX', sy-msgid, sy-msgno, sy-msgv1. RETURN.
  ENDIF.
  PERFORM register USING 'TABL' 'ZAMT_BAPE_VBAPX'.
  CALL FUNCTION 'DDIF_TABL_ACTIVATE'
    EXPORTING name = 'ZAMT_BAPE_VBAPX' auth_chk = space
    IMPORTING rc = lv_rc
    EXCEPTIONS OTHERS = 1.
  IF sy-subrc <> 0 OR lv_rc > 4.
    gv_err = gv_err + 1. WRITE: / 'ERROR activate TABL ZAMT_BAPE_VBAPX', lv_rc.
  ELSE.
    WRITE: / 'created + active TABL ZAMT_BAPE_VBAPX (BAPE_VBAPX-ZZMRP)'.
  ENDIF.
ENDFORM.
