*&---------------------------------------------------------------------*
*& Field control for material requests.
*& Moves the logic of /INOWITS/MDM_CONFIG SET_CONFIG (application 'M') into a class
*& that needs no Web Dynpro context, so the Gateway and the validator can call it.
*&
*& Source of the rules (read from the existing code and data):
*&  1. /INOWITS/MDM_MCN, rows of the highest version for the material type.
*&     Flags: HD, DSPLY (display only), RQR (required), COL_FLAG (L or R column).
*&  2. /INOWITS/MM_FELD overrides, only if the user has a department in /INOWITS/USR_DEP
*&     and MM_FELD has rows for application type S, the workflow level, the department
*&     and the material type. Then, per screen, only the fields listed there stay shown,
*&     with required and display-only taken from MM_FELD. Fields whose name contains
*&     'H_' are skipped by the override, as in the existing code.
*&
*& ASSUMPTION to confirm with a test: HD = 'X' means "the field is shown". The column
*& name suggests "hide", but 95 percent of the required fields carry X. Change
*& gc_hd_means_shown if the test shows the opposite.
*&
*& NOT COMPILED. Check the data element names in SE11 (view name, field name, level).
*&---------------------------------------------------------------------*
CLASS zcl_mm_mdm_field_control DEFINITION PUBLIC FINAL CREATE PUBLIC.

  PUBLIC SECTION.
    TYPES: BEGIN OF ty_item,
             view_name    TYPE c LENGTH 30,
             entity       TYPE c LENGTH 30,
             field        TYPE c LENGTH 30,
             shown        TYPE abap_bool,
             display_only TYPE abap_bool,
             required     TYPE abap_bool,
             column       TYPE c LENGTH 1,
             source       TYPE c LENGTH 10,
           END OF ty_item,
           tt_item TYPE STANDARD TABLE OF ty_item WITH DEFAULT KEY.

    CONSTANTS gc_app_type TYPE c LENGTH 1 VALUE 'S'.            "domain /INOWITS/APP_TYPE: S = Material
    CONSTANTS gc_hd_means_shown TYPE abap_bool VALUE abap_true.  "see assumption above

    CLASS-METHODS get
      IMPORTING iv_mtart       TYPE mtart
                iv_level       TYPE /inowits/wf_level
                iv_user        TYPE syuname DEFAULT sy-uname
                iv_transid     TYPE /inowits/m_trans-transid OPTIONAL
      RETURNING VALUE(rt_item) TYPE tt_item.

    "Reviewer / approver (L1, L2 ...): the views of the level and their Read-only flag come from Workflow maintenance
    "(/INOWITS/WF_LVL of the group that routes this request: type, group, business, plant, brand code).
    "A view that is not Active for the level is hidden, a Read-only view is display only. Fields without a view stay as they are.
    CLASS-METHODS restrict_by_level
      IMPORTING iv_transid TYPE /inowits/m_trans-transid
                iv_level   TYPE /inowits/wf_level
                iv_user    TYPE syuname
      CHANGING  ct_item    TYPE tt_item.

    "Entity name of the OData model for a view (by the prefix of the view name)
    CLASS-METHODS entity_of_view
      IMPORTING iv_view          TYPE csequence
      RETURNING VALUE(rv_entity) TYPE string.

ENDCLASS.



CLASS ZCL_MM_MDM_FIELD_CONTROL IMPLEMENTATION.


  METHOD entity_of_view.
    DATA(lv_pre) = substring_before( val = |{ iv_view }_| sub = '_' ).
    rv_entity = SWITCH #( lv_pre
      WHEN 'MARA' THEN 'Material'  WHEN 'MARC' THEN 'Plant'      WHEN 'MBEW' THEN 'Valuation'
      WHEN 'MVKE' THEN 'SalesOrg'  WHEN 'MARM' THEN 'UnitOfMeasure' WHEN 'MEAN' THEN 'EanData'
      WHEN 'MLGN' THEN 'WarehouseData' WHEN 'MLGT' THEN 'StorageTypeData' WHEN 'QMAT' THEN 'InspectionType'
      WHEN 'PROP' THEN 'ForecastParameter' WHEN 'RMCL' THEN 'ClassCharacteristic' WHEN 'TEXT' THEN 'LongText'
      WHEN 'ST'   THEN 'StorageLocation' WHEN 'PLNT' THEN 'Plant'
      ELSE '' ).
  ENDMETHOD.


  METHOD get.
    DATA lv_vrsn TYPE /inowits/mdm_mcn-vrsn.

    "Highest version for this material type (version 0 is valid, so no initial check)
    SELECT SINGLE MAX( vrsn ) FROM /inowits/mdm_mcn
      INTO @lv_vrsn
      WHERE matrltyp = @iv_mtart.

    SELECT vwnm, fnm, hd, dsply, rqr, col_flag, cnt
      FROM /inowits/mdm_mcn
      WHERE matrltyp = @iv_mtart
        AND vrsn     = @lv_vrsn
      INTO TABLE @DATA(lt_cfg).
    CHECK lt_cfg IS NOT INITIAL.
    SORT lt_cfg BY vwnm cnt.

    "Department of the user, then the overrides for level and material type
    DATA lt_feld TYPE STANDARD TABLE OF /inowits/mm_feld WITH DEFAULT KEY.
    SELECT SINGLE dept FROM /inowits/usr_dep INTO @DATA(lv_dept) WHERE bname = @iv_user.
    IF sy-subrc = 0.
      SELECT * FROM /inowits/mm_feld
        WHERE app_type = @gc_app_type
          AND lvl      = @iv_level
          AND dept     = @lv_dept
          AND mtart    = @iv_mtart
        INTO TABLE @lt_feld.
    ENDIF.

    LOOP AT lt_cfg ASSIGNING FIELD-SYMBOL(<c>).
      DATA(ls_item) = VALUE ty_item(
        view_name    = <c>-vwnm
        entity       = entity_of_view( <c>-vwnm )
        field        = <c>-fnm
        shown        = COND #( WHEN gc_hd_means_shown = abap_true THEN xsdbool( <c>-hd = 'X' ) ELSE xsdbool( <c>-hd <> 'X' ) )
        display_only = xsdbool( <c>-dsply = 'X' )
        required     = xsdbool( <c>-rqr = 'X' )
        column       = <c>-col_flag
        source       = COND #( WHEN <c>-vwnm IS INITIAL THEN 'general' ELSE 'view' ) ).

      IF lt_feld IS NOT INITIAL AND <c>-fnm NS 'H_'.
        READ TABLE lt_feld ASSIGNING FIELD-SYMBOL(<o>) WITH KEY fnm = <c>-fnm.
        IF sy-subrc = 0.
          ls_item-shown        = abap_true.
          ls_item-required     = xsdbool( <o>-rqr = 'X' ).
          ls_item-display_only = xsdbool( <o>-dsply = 'X' ).
        ELSE.
          ls_item-shown = abap_false.
        ENDIF.
      ENDIF.
      APPEND ls_item TO rt_item.
    ENDLOOP.

    IF iv_transid IS NOT INITIAL AND iv_level IS NOT INITIAL AND iv_level <> 'L0'.
      restrict_by_level( EXPORTING iv_transid = iv_transid iv_level = iv_level iv_user = iv_user CHANGING ct_item = rt_item ).
    ENDIF.
  ENDMETHOD.


  METHOD restrict_by_level.
    TYPES: BEGIN OF ty_grp,
             f1 TYPE string, f2 TYPE string, f3 TYPE string, f4 TYPE string,
           END OF ty_grp.
    SELECT SINGLE mtart, matkl, zbusiness, zzbrand_code FROM /inowits/mm_mara
      WHERE transid = @iv_transid INTO @DATA(ls_mara).
    CHECK sy-subrc = 0.
    SELECT SINGLE werks FROM /inowits/mm_marc WHERE transid = @iv_transid INTO @DATA(lv_werks).

    SELECT * FROM /inowits/wf_lvl
      WHERE app_id = 'MC' AND gen_type = @ls_mara-mtart AND lvl = @iv_level
      INTO TABLE @DATA(lt_lvl).
    CHECK lt_lvl IS NOT INITIAL.

    "group that routes the request: every key part equals the request's value or is blank, most filled parts win
    DATA(lv_m1) = condense( CONV string( ls_mara-matkl ) ).
    DATA(lv_m2) = condense( CONV string( ls_mara-zbusiness ) ).
    DATA(lv_m3) = condense( CONV string( lv_werks ) ).
    DATA(lv_m4) = condense( CONV string( ls_mara-zzbrand_code ) ).
    DATA ls_best TYPE ty_grp.
    DATA lv_best TYPE i VALUE -1.
    LOOP AT lt_lvl ASSIGNING FIELD-SYMBOL(<l>).
      DATA(ls_g) = VALUE ty_grp( f1 = condense( CONV string( <l>-gen_field ) )  f2 = condense( CONV string( <l>-gen_field2 ) )
                                 f3 = condense( CONV string( <l>-gen_field3 ) ) f4 = condense( CONV string( <l>-gen_field4 ) ) ).
      IF ( ls_g-f1 IS NOT INITIAL AND ls_g-f1 <> lv_m1 ) OR ( ls_g-f2 IS NOT INITIAL AND ls_g-f2 <> lv_m2 )
         OR ( ls_g-f3 IS NOT INITIAL AND ls_g-f3 <> lv_m3 ) OR ( ls_g-f4 IS NOT INITIAL AND ls_g-f4 <> lv_m4 ).
        CONTINUE.
      ENDIF.
      DATA(lv_score) = COND i( WHEN ls_g-f1 IS NOT INITIAL THEN 1 ELSE 0 ) + COND i( WHEN ls_g-f2 IS NOT INITIAL THEN 1 ELSE 0 )
                     + COND i( WHEN ls_g-f3 IS NOT INITIAL THEN 1 ELSE 0 ) + COND i( WHEN ls_g-f4 IS NOT INITIAL THEN 1 ELSE 0 ).
      IF lv_score > lv_best. lv_best = lv_score. ls_best = ls_g. ENDIF.
    ENDLOOP.
    CHECK lv_best >= 0.

    "views of that group for this user: shared rows (no agent) and rows of the user's own agent entry; editable if any entry says so
    TYPES: BEGIN OF ty_vw, name TYPE string, ro TYPE abap_bool, END OF ty_vw.
    DATA lt_vw TYPE SORTED TABLE OF ty_vw WITH UNIQUE KEY name.
    DATA(lv_user) = condense( CONV string( iv_user ) ).
    LOOP AT lt_lvl ASSIGNING <l>.
      IF condense( CONV string( <l>-gen_field ) ) <> ls_best-f1 OR condense( CONV string( <l>-gen_field2 ) ) <> ls_best-f2
         OR condense( CONV string( <l>-gen_field3 ) ) <> ls_best-f3 OR condense( CONV string( <l>-gen_field4 ) ) <> ls_best-f4.
        CONTINUE.
      ENDIF.
      DATA(lv_ag) = condense( CONV string( <l>-agent ) ).
      IF lv_ag IS NOT INITIAL AND lv_ag <> lv_user. CONTINUE. ENDIF.
      IF <l>-active <> 'X'. CONTINUE. ENDIF.
      DATA(lv_ro) = xsdbool( <l>-read_only = 'X' ).
      READ TABLE lt_vw ASSIGNING FIELD-SYMBOL(<v>) WITH TABLE KEY name = condense( CONV string( <l>-view_name ) ).
      IF sy-subrc = 0.
        IF lv_ro = abap_false. <v>-ro = abap_false. ENDIF.
      ELSE.
        INSERT VALUE #( name = condense( CONV string( <l>-view_name ) ) ro = lv_ro ) INTO TABLE lt_vw.
      ENDIF.
    ENDLOOP.

    "no editable view at this level (all Read-only): the key data stays display only as well
    DATA(lv_any_edit) = abap_false.
    LOOP AT lt_vw TRANSPORTING NO FIELDS WHERE ro = abap_false.
      lv_any_edit = abap_true. EXIT.
    ENDLOOP.
    IF lv_any_edit = abap_false.
      LOOP AT ct_item ASSIGNING FIELD-SYMBOL(<g>) WHERE source = 'general'.
        <g>-display_only = abap_true.
      ENDLOOP.
    ENDIF.

    "views Workflow maintenance knows but the field configuration has no row for (texts, classification, EAN ...):
    "one flag row each, so the screen can hide them or open them read-only like the others
    SELECT DISTINCT view_name FROM /inowits/wf_lvl
      WHERE app_id = 'MC' AND gen_type = @ls_mara-mtart
      INTO TABLE @DATA(lt_allv).
    LOOP AT lt_allv ASSIGNING FIELD-SYMBOL(<av>).
      DATA(lv_vn) = condense( CONV string( <av> ) ).
      CHECK lv_vn IS NOT INITIAL.
      READ TABLE ct_item TRANSPORTING NO FIELDS WITH KEY view_name = lv_vn source = 'view'.
      CHECK sy-subrc <> 0.
      READ TABLE lt_vw ASSIGNING <v> WITH TABLE KEY name = lv_vn.
      APPEND VALUE #( view_name = lv_vn field = 'VIEW_FLAG' source = 'view'
                      shown = xsdbool( sy-subrc = 0 )
                      display_only = xsdbool( sy-subrc = 0 AND <v>-ro = abap_true ) ) TO ct_item.
    ENDLOOP.

    LOOP AT ct_item ASSIGNING FIELD-SYMBOL(<i>) WHERE source = 'view'.
      READ TABLE lt_vw ASSIGNING <v> WITH TABLE KEY name = condense( CONV string( <i>-view_name ) ).
      IF sy-subrc <> 0.
        <i>-shown = abap_false.
      ELSEIF <v>-ro = abap_true.
        <i>-display_only = abap_true.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.