CLASS zcl_bom_bud_approval DEFINITION
  PUBLIC FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.

    TYPES: BEGIN OF ty_result,
             rows_acted TYPE i,
             message    TYPE c LENGTH 200,
           END OF ty_result.

    TYPES ty_t_prev TYPE STANDARD TABLE OF zbom_s_comp_prev WITH DEFAULT KEY.
    TYPES ty_t_frp TYPE STANDARD TABLE OF zbom_s_frt_plnt WITH DEFAULT KEY.
    TYPES ty_t_mat TYPE STANDARD TABLE OF matnr WITH DEFAULT KEY.

    "! (11.12.2026) plants that never get a rate in ZCOMPONENT / ZCOMPONENT_N nor a plant delivery charge (the plants left out of the average base price / delivery charge calculations)
    CLASS-METHODS is_excluded_plant
      IMPORTING iv_werks TYPE werks_d
                iv_land1 TYPE land1 OPTIONAL
      RETURNING VALUE(rv) TYPE abap_bool.

    "! delivery charges of materials by plant (latest rate per condition type, group currency), the ones the ZCOMPONENT / ZCOMPONENT_N freight takes
    CLASS-METHODS frt_plants
      IMPORTING iv_matnr_csv TYPE string
                iv_land1     TYPE land1
                iv_from      TYPE dats OPTIONAL
                iv_to        TYPE dats OPTIONAL
      RETURNING VALUE(rt)    TYPE ty_t_frp.

    "! (11.12.2026) what an approval saves to ZCOMPONENT (India) / ZCOMPONENT_N (other countries), per material and plant, without saving it
    CLASS-METHODS preview
      IMPORTING iv_gjahr     TYPE gjahr
                iv_land1     TYPE land1
                iv_status    TYPE c
                iv_matnr_csv TYPE string OPTIONAL
                iv_from      TYPE dats OPTIONAL
                iv_to        TYPE dats OPTIONAL
                iv_year      TYPE gjahr OPTIONAL
      RETURNING VALUE(rt)    TYPE ty_t_prev.

    CLASS-METHODS execute
      IMPORTING is_action        TYPE zbom_s_bud_action
      RETURNING VALUE(rs_result) TYPE ty_result.

  PRIVATE SECTION.
    TYPES: BEGIN OF ty_wl, werks TYPE werks_d, land1 TYPE land1, END OF ty_wl.
    CLASS-DATA gt_wl TYPE HASHED TABLE OF ty_wl WITH UNIQUE KEY werks.

    TYPES ty_t_rate TYPE STANDARD TABLE OF zbom_bud_rate WITH DEFAULT KEY.

    CLASS-METHODS check_auth
      IMPORTING iv_email  TYPE ad_smtpadr
                iv_action TYPE c
                iv_land1  TYPE land1.

    CLASS-METHODS build_matnr_range
      IMPORTING iv_csv          TYPE char2000
      RETURNING VALUE(rt_range) TYPE zif_mm_bom_cost_types=>ty_r_matnr.

    CLASS-METHODS build_werks_range
      IMPORTING iv_csv          TYPE char200
      RETURNING VALUE(rt_range) TYPE zif_mm_bom_cost_types=>ty_r_werks.

    CLASS-METHODS validate_transition
      IMPORTING iv_action     TYPE c
                iv_cur_status TYPE c.

    CLASS-METHODS generate_draft_rates
      IMPORTING is_action        TYPE zbom_s_bud_action
      RETURNING VALUE(rs_result) TYPE ty_result.

    "! (11.12.2026) approved rate to ZCOMPONENT (India, one row per plant the material is extended in) or ZCOMPONENT_N (other countries)
    CLASS-METHODS save_draft_values
      IMPORTING is_action        TYPE zbom_s_bud_action
      RETURNING VALUE(rs_result) TYPE ty_result.

    CLASS-METHODS frt_core
      IMPORTING it_m  TYPE ty_t_mat
                iv_from TYPE dats
                iv_to   TYPE dats
      RETURNING VALUE(rt) TYPE ty_t_frp.

    CLASS-METHODS build_rows
      IMPORTING it_rows  TYPE ty_t_rate
                iv_from  TYPE dats OPTIONAL
                iv_to    TYPE dats OPTIONAL
                iv_gjahr TYPE gjahr OPTIONAL
      RETURNING VALUE(rt) TYPE ty_t_prev.

    CLASS-METHODS publish_rates
      IMPORTING it_rows  TYPE ty_t_rate
                iv_from  TYPE dats OPTIONAL
                iv_to    TYPE dats OPTIONAL
                iv_gjahr TYPE gjahr OPTIONAL.

ENDCLASS.



CLASS ZCL_BOM_BUD_APPROVAL IMPLEMENTATION.


  METHOD build_matnr_range.
    DATA lt_parts TYPE TABLE OF string.
    SPLIT iv_csv AT ',' INTO TABLE lt_parts.
    LOOP AT lt_parts INTO DATA(lv_part).
      lv_part = condense( val = lv_part ).
      IF lv_part IS INITIAL. CONTINUE. ENDIF.
      DATA lv_matnr TYPE matnr.
      CALL FUNCTION 'CONVERSION_EXIT_MATN1_INPUT'
        EXPORTING
          input  = lv_part
        IMPORTING
          output = lv_matnr
        EXCEPTIONS
          OTHERS = 1.
      APPEND VALUE #( sign = 'I' option = 'EQ' low = lv_matnr )
        TO rt_range.
    ENDLOOP.
    IF rt_range IS INITIAL.
      APPEND VALUE #( sign = 'I' option = 'NE' low = '' ) TO rt_range.
    ENDIF.
  ENDMETHOD.


  METHOD build_werks_range.
    DATA lt_parts TYPE TABLE OF string.
    SPLIT iv_csv AT ',' INTO TABLE lt_parts.
    LOOP AT lt_parts INTO DATA(lv_part).
      lv_part = condense( val = lv_part ).
      IF lv_part IS INITIAL. CONTINUE. ENDIF.
      APPEND VALUE #( sign = 'I' option = 'EQ' low = lv_part )
        TO rt_range.
    ENDLOOP.
    IF rt_range IS INITIAL.
      APPEND VALUE #( sign = 'I' option = 'NE' low = '' ) TO rt_range.
    ENDIF.
  ENDMETHOD.


  METHOD check_auth.
    IF iv_email IS INITIAL.
*      RAISE EXCEPTION TYPE cx_root
*        EXPORTING
*          iv_text = 'Email is mandatory for authorisation check'.
    ENDIF.

    SELECT SINGLE mandt FROM zbom_bud_auth
      WHERE email  = @iv_email
        AND land1  IN ( @iv_land1, '' )
        AND action IN ( @iv_action, 'ALL' )
        AND active = 'X'
      INTO @DATA(lv_found).

    IF sy-subrc <> 0.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING
*          iv_text =
*                    |{ iv_email } is not authorised for action { iv_action } on country { iv_land1 }|.
    ENDIF.
  ENDMETHOD.


  METHOD execute.
    "Auth check
    CALL METHOD check_auth
      EXPORTING
        iv_email  = is_action-email
        iv_action = is_action-action
        iv_land1  = is_action-land1.

    "(11.12.2026) SAVEDRAFT: the derived rate and delivery charges the History screen shows, written to the draft rows
    IF is_action-action = 'SAVEDRAFT'.
      rs_result = save_draft_values( is_action ).
      RETURN.
    ENDIF.

    "Route GENERATE to separate method — does not touch existing rows
    IF is_action-action = 'GENERATE'.
      CALL METHOD generate_draft_rates
        EXPORTING
          is_action = is_action
        RECEIVING
          rs_result = rs_result.
      RETURN.
    ENDIF.

    "(11.12.2026) an unknown action must never fall through to a status change
    IF is_action-action <> 'SUBMIT' AND is_action-action <> 'APPROVE' AND is_action-action <> 'REJECT' AND is_action-action <> 'REVISE'.
      rs_result-rows_acted = 0.
      rs_result-message = |Unknown action { is_action-action }: nothing changed|.
      RETURN.
    ENDIF.

    "Existing workflow actions — SUBMIT / APPROVE / REJECT / REVISE
    DATA(lt_matnr) = build_matnr_range( is_action-matnr_csv ).
    DATA(lt_werks) = build_werks_range( is_action-werks_csv ).

    DATA lt_rows TYPE STANDARD TABLE OF zbom_bud_rate.
    SELECT * FROM zbom_bud_rate
      WHERE gjahr = @is_action-gjahr
        AND land1 = @is_action-land1
        AND matnr IN @lt_matnr
        AND werks IN @lt_werks
      INTO TABLE @lt_rows.

    IF lt_rows IS INITIAL.
*    RAISE EXCEPTION TYPE zcx_bom_cost
*      EXPORTING iv_text = 'No matching rates found for the selection'.
    ENDIF.

    IF is_action-action = 'REJECT' AND is_action-reason IS INITIAL.
*    RAISE EXCEPTION TYPE zcx_bom_cost
*      EXPORTING iv_text = 'Rejection reason is mandatory'.
    ENDIF.

    DATA lv_new_status TYPE c LENGTH 1.
    CASE is_action-action.
      WHEN 'SUBMIT'.  lv_new_status = 'S'.
      WHEN 'APPROVE'. lv_new_status = 'A'.
      WHEN 'REJECT'.  lv_new_status = 'R'.
      WHEN 'REVISE'.  lv_new_status = 'V'.
      WHEN OTHERS.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING iv_text = |Unknown action: { is_action-action }|.
    ENDCASE.

    DATA lv_acted TYPE i.
    LOOP AT lt_rows ASSIGNING FIELD-SYMBOL(<r>).
      TRY.
          validate_transition(
            iv_action     = is_action-action
            iv_cur_status = <r>-appr_status ).
*      CATCH zcx_bom_cost.
*        CONTINUE.
      ENDTRY.

      <r>-appr_status = lv_new_status.
      <r>-changed_by  = is_action-email.
      <r>-changed_on  = sy-datum.
      <r>-changed_tm  = sy-uzeit.
      <r>-werks  =  'HO00'.

      CASE is_action-action.
        WHEN 'SUBMIT' OR 'REVISE'.
          <r>-submitted_by = is_action-email.
          <r>-submitted_on = sy-datum.
          <r>-submitted_tm = sy-uzeit.
        WHEN 'APPROVE'.
          <r>-approved_by = is_action-email.
          <r>-approved_on = sy-datum.
          <r>-approved_tm = sy-uzeit.
        WHEN 'REJECT'.
          <r>-rejected_by   = is_action-email.
          <r>-rejected_on   = sy-datum.
          <r>-rejected_tm   = sy-uzeit.
          <r>-rejection_rsn = is_action-reason.
      ENDCASE.
      lv_acted = lv_acted + 1.
    ENDLOOP.

    IF lv_acted > 0.
      UPDATE zbom_bud_rate FROM TABLE @lt_rows.
      IF sy-subrc <> 0.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING iv_text = 'DB update failed during status transition'.
      ENDIF.
      "(11.12.2026) approved: the rate also goes to ZCOMPONENT / ZCOMPONENT_N for the plants the material is extended in
      IF sy-subrc = 0 AND is_action-action = 'APPROVE'.
        "valid from / valid to (HIST_FROM / HIST_TO) and year (REASON) typed in at the approval; none = the rate row's own values
        DATA lv_py TYPE gjahr.
        DATA(lv_ry) = condense( CONV string( is_action-reason ) ).
        IF lv_ry CO '0123456789' AND strlen( lv_ry ) = 4. lv_py = lv_ry. ENDIF.
        publish_rates( it_rows = lt_rows iv_from = is_action-hist_from iv_to = is_action-hist_to iv_gjahr = lv_py ).
      ENDIF.
    ENDIF.

    rs_result-rows_acted = lv_acted.
    rs_result-message =
      |{ lv_acted } record(s) { is_action-action }D successfully by { is_action-email }|.


*  METHOD execute.
*    check_auth(
*      iv_email  = is_action-email
*      iv_action = is_action-action
*      iv_land1  = is_action-land1 ).
*
*    DATA(lt_matnr) = build_matnr_range( is_action-matnr_csv ).
*    DATA(lt_werks) = build_werks_range( is_action-werks_csv ).
*
*    DATA lt_rows TYPE STANDARD TABLE OF zbom_bud_rate.
*    SELECT * FROM zbom_bud_rate
*      WHERE gjahr = @is_action-gjahr
*        AND land1 = @is_action-land1
*        AND matnr IN @lt_matnr
*        AND werks IN @lt_werks
*      INTO TABLE @lt_rows.
*
*    IF lt_rows IS INITIAL.
**    RAISE EXCEPTION TYPE zcx_bom_cost
**      EXPORTING iv_text = 'No matching rates found for the selection'.
*    ENDIF.
*
*    IF is_action-action = 'REJECT' AND is_action-reason IS INITIAL.
**    RAISE EXCEPTION TYPE zcx_bom_cost
**      EXPORTING iv_text = 'Rejection reason is mandatory'.
*    ENDIF.
*
*    DATA lv_new_status TYPE c LENGTH 1.
*    CASE is_action-action.
*      WHEN 'SUBMIT'.  lv_new_status = 'S'.
*      WHEN 'APPROVE'. lv_new_status = 'A'.
*      WHEN 'REJECT'.  lv_new_status = 'R'.
*      WHEN 'REVISE'.  lv_new_status = 'V'.
*      WHEN OTHERS.
**      RAISE EXCEPTION TYPE zcx_bom_cost
**        EXPORTING iv_text = |Unknown action: { is_action-action }|.
*    ENDCASE.
*
*    DATA lv_acted TYPE i.
*    LOOP AT lt_rows ASSIGNING FIELD-SYMBOL(<r>).
*      TRY.
*          validate_transition(
*            iv_action     = is_action-action
*            iv_cur_status = <r>-appr_status ).
**        CATCH zcx_bom_cost.
**          CONTINUE.
*      ENDTRY.
*
*      <r>-appr_status = lv_new_status.
*      <r>-changed_by  = is_action-email.    "store email in audit field
*      <r>-changed_on  = sy-datum.
*      <r>-changed_tm  = sy-uzeit.
*
*      CASE is_action-action.
*        WHEN 'SUBMIT' OR 'REVISE'.
*          <r>-submitted_by = is_action-email.
*          <r>-submitted_on = sy-datum.
*          <r>-submitted_tm = sy-uzeit.
*        WHEN 'APPROVE'.
*          <r>-approved_by = is_action-email.
*          <r>-approved_on = sy-datum.
*          <r>-approved_tm = sy-uzeit.
*        WHEN 'REJECT'.
*          <r>-rejected_by   = is_action-email.
*          <r>-rejected_on   = sy-datum.
*          <r>-rejected_tm   = sy-uzeit.
*          <r>-rejection_rsn = is_action-reason.
*      ENDCASE.
*      lv_acted = lv_acted + 1.
*    ENDLOOP.
*
*    IF lv_acted > 0.
*      UPDATE zbom_bud_rate FROM TABLE @lt_rows.
*      IF sy-subrc <> 0.
**      RAISE EXCEPTION TYPE zcx_bom_cost
**        EXPORTING iv_text = 'DB update failed during status transition'.
*      ENDIF.
*    ENDIF.
*
*    rs_result-rows_acted = lv_acted.
*    rs_result-message =
*      |{ lv_acted } record(s) { is_action-action }D successfully by { is_action-email }|.
*  ENDMETHOD.
  ENDMETHOD.


  METHOD generate_draft_rates.
    IF is_action-gjahr IS INITIAL OR is_action-land1 IS INITIAL.
      rs_result-rows_acted = 0.
      rs_result-message = 'Gjahr and Land1 are required for GENERATE'.
      RETURN.
    ENDIF.

    "Use dates from payload if provided, else derive from fiscal year
    DATA lv_valid_from TYPE dats.
    DATA lv_valid_to   TYPE dats.
    DATA lv_hist_from  TYPE dats.
    DATA lv_hist_to    TYPE dats.
    DATA lv_yr         TYPE i.
    DATA lv_mtart      TYPE mtart.
    lv_yr = is_action-gjahr.

    "Valid from/to for the budget rate rows
    lv_valid_from = |{ lv_yr }0401|.
    lv_valid_to   = |{ lv_yr + 1 }0331|.

    "History period — use payload values if provided
    IF is_action-hist_from IS NOT INITIAL.
      lv_hist_from = is_action-hist_from.
    ELSE.
      lv_hist_from = |{ lv_yr - 1 }0401|.
    ENDIF.

    IF is_action-hist_to IS NOT INITIAL.
      lv_hist_to = is_action-hist_to.
    ELSE.
      lv_hist_to = |{ lv_yr }0331|.
    ENDIF.

    "Category thresholds — use payload values if provided
    DATA lv_cat_a TYPE p LENGTH 15 DECIMALS 2.
    DATA lv_cat_b TYPE p LENGTH 15 DECIMALS 2.
    lv_cat_a = COND #( WHEN is_action-cat_a_from > 0
                       THEN is_action-cat_a_from ELSE 8000000 ).
    lv_cat_b = COND #( WHEN is_action-cat_b_from > 0
                       THEN is_action-cat_b_from ELSE 4000000 ).

    IF is_action-mtart IS NOT INITIAL.
      lv_mtart = is_action-mtart.
    ELSE.
      lv_mtart = is_action-mtart_csv.
    ENDIF.
    DATA(ls_sel) = VALUE zcl_bom_rate_deriv=>ty_sel(
      land1      = is_action-land1
      gjahr      = is_action-gjahr
      bukrs      = is_action-bukrs      "← add bukrs from action payload
      valid_from = lv_valid_from
      valid_to   = lv_valid_to
      hist_from  = lv_hist_from
      hist_to    = lv_hist_to
      cat_a_from = lv_cat_a
      cat_b_from = lv_cat_b
      mtart      = lv_mtart ).

    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
      is_sel  = ls_sel
      io_util = lo_util ).

    "Load history and classify
    DATA lt_hist TYPE zbom_t_bud_hist.
    lo_deriv->load_history( IMPORTING et_hist = lt_hist ).

    IF lt_hist IS INITIAL.
      rs_result-rows_acted = 0.
      rs_result-message =
        |No history found for { is_action-land1 } / { is_action-gjahr }|.
      RETURN.
    ENDIF.

    "Filter by material if provided
    IF is_action-matnr_csv IS NOT INITIAL.
      DATA(lt_matnr) = build_matnr_range( is_action-matnr_csv ).
      DELETE lt_hist WHERE matnr NOT IN lt_matnr.
    ENDIF.

    "Filter by material type if MtartCsv provided (e.g. ROH or ROH,VERP)
    IF is_action-mtart_csv IS NOT INITIAL.
      DATA lt_mtart TYPE RANGE OF mtart.
      DATA lt_mtart_parts TYPE TABLE OF string.
      DATA lv_mtart_part  TYPE string.
      SPLIT is_action-mtart_csv AT ',' INTO TABLE lt_mtart_parts.
      LOOP AT lt_mtart_parts INTO lv_mtart_part.
        lv_mtart_part = condense( val = lv_mtart_part ).
        IF lv_mtart_part IS NOT INITIAL.
          APPEND VALUE #( sign = 'I' option = 'EQ'
                          low  = lv_mtart_part ) TO lt_mtart.
        ENDIF.
      ENDLOOP.
      IF lt_mtart IS NOT INITIAL.
        DELETE lt_hist WHERE mtart NOT IN lt_mtart.
      ENDIF.
    ENDIF.

    "Generate draft rate for each classified material
    DATA lv_saved   TYPE i.
    DATA lv_failed  TYPE i.
    DATA lv_first_fail TYPE string.
    DATA lv_skipped TYPE i.
    DATA ls_hist    TYPE zbom_s_bud_hist.
    DATA ls_rate    TYPE zbom_bud_rate.
    DATA lv_exists  TYPE matnr.

    LOOP AT lt_hist INTO ls_hist.
      "Skip if non-rejected row already exists
      SELECT SINGLE matnr FROM zbom_bud_rate
        WHERE gjahr      = @is_action-gjahr
          AND land1      = @is_action-land1
          AND matnr      = @ls_hist-matnr
          AND valid_from = @lv_valid_from
          AND appr_status IN ('D', 'S', 'A', 'V')
        INTO @lv_exists.
      IF sy-subrc = 0.
        lv_skipped = lv_skipped + 1.
        CONTINUE.
      ENDIF.

      "Inside the LOOP AT lt_hist INTO ls_hist block:

      TRY.
          "If user selected a specific source use it directly
          "Otherwise fall back to priority-based derivation
          "(29.11.2026) a material only consumed (nil quantity, moving average price) always keeps the moving average price
          IF is_action-source_sel IS NOT INITIAL AND NOT ( ls_hist-net_qty = 0 AND ls_hist-avg_rate > 0 ).

            DATA(ls_sel_rate) = lo_deriv->get_rate_by_source(
              iv_matnr  = ls_hist-matnr
              iv_bukrs  = is_action-bukrs
              iv_land1  = is_action-land1
              iv_source = is_action-source_sel ).

            IF ls_sel_rate-rate_pc = 0.
              "Selected source has no rate — skip this material
              lv_failed = lv_failed + 1.
              CONTINUE.
            ENDIF.

            "Build rate row from selected source
            CLEAR ls_rate.
            ls_rate-gjahr         = is_action-gjahr.
            ls_rate-land1         = is_action-land1.
            ls_rate-matnr         = ls_hist-matnr.
            ls_rate-werks         = space.
            ls_rate-valid_from    = lv_valid_from.
            ls_rate-valid_to      = lv_valid_to.
            ls_rate-matcat        = ls_hist-matcat.
            ls_rate-hist_value    = ls_hist-ctry_value.
            ls_rate-hist_avg_rate = ls_hist-avg_rate.
            ls_rate-hist_curr     = ls_hist-currency.
            ls_rate-base_uom      = ls_hist-base_uom.
            ls_rate-rate_src      = ls_sel_rate-rate_src.
            ls_rate-src_rate      = ls_sel_rate-rate.
            ls_rate-src_curr      = ls_sel_rate-currency.
            ls_rate-src_cond      = ls_sel_rate-cond_type.
            ls_rate-src_vendor    = ls_sel_rate-vendor.
            ls_rate-src_validfrom = ls_sel_rate-valid_from.
            ls_rate-price_unit    = ls_sel_rate-price_unit.
            ls_rate-derived_rate  = ls_sel_rate-rate_pc.
            ls_rate-derived_curr  = lo_util->mv_group_curr.
            ls_rate-adj_type      = 'N'.
            ls_rate-final_basic   = ls_sel_rate-rate_pc.
            ls_rate-final_curr    = lo_util->mv_group_curr.
            ls_rate-landed_rate   = ls_sel_rate-rate_pc.
            ls_rate-landed_curr   = lo_util->mv_group_curr.
            ls_rate-appr_status   = 'D'.

          ELSE.

            "No source selected — use priority-based derivation
            ls_rate = lo_deriv->derive_basic_rate(
              is_hist   = ls_hist
              iv_matcat = ls_hist-matcat ).

          ENDIF.

          "Attach freight (always — regardless of source selection)
          CALL METHOD lo_deriv->attach_freight
            EXPORTING
              iv_matnr    = ls_hist-matnr
              iv_werks    = space
              iv_rate_src = ls_rate-rate_src
            CHANGING
              cs_rate     = ls_rate.

          ls_rate-created_by = is_action-email.
          ls_rate-created_on = sy-datum.
          ls_rate-created_tm = sy-uzeit.
          ls_rate-changed_by = is_action-email.
          ls_rate-changed_on = sy-datum.
          ls_rate-changed_tm = sy-uzeit.
          ls_rate-werks = 'HO00'.
          lo_deriv->save_draft( ls_rate ).
          lv_saved = lv_saved + 1.

*  CATCH zcx_bom_cost INTO DATA(lx).
*    lv_failed = lv_failed + 1.
        "(11.12.2026) a number that does not fit a field (CX_SY_CONVERSION_OVERFLOW ...) fails that material only; the first one is named in the message
        CATCH cx_sy_arithmetic_error cx_sy_conversion_error INTO DATA(lx_num).
          lv_failed = lv_failed + 1.
          IF lv_first_fail IS INITIAL. lv_first_fail = |{ ls_hist-matnr ALPHA = OUT }: { cl_abap_classdescr=>get_class_name( lx_num ) }|. ENDIF.
      ENDTRY.
    ENDLOOP.

    rs_result-rows_acted = lv_saved.
    rs_result-message =
      |GENERATE: { lv_saved } created, { lv_skipped } skipped, { lv_failed } failed|.
    IF lv_first_fail IS NOT INITIAL. rs_result-message = |{ rs_result-message } (first: { lv_first_fail })|. ENDIF.



*  METHOD generate_draft_rates.
*    "Validate mandatory inputs
*    IF is_action-gjahr IS INITIAL OR is_action-land1 IS INITIAL.
*      rs_result-rows_acted = 0.
*      rs_result-message = 'Gjahr and Land1 are required for GENERATE'.
*      RETURN.
*    ENDIF.
*
*    "Build fiscal year date range
*    "India fiscal year: 01-Apr-YYYY to 31-Mar-YYYY+1
*    DATA lv_valid_from TYPE dats.
*    DATA lv_valid_to   TYPE dats.
*    DATA lv_hist_from  TYPE dats.
*    DATA lv_hist_to    TYPE dats.
*    DATA lv_yr         TYPE i.
*    lv_yr = is_action-gjahr.
*
*    lv_valid_from = |{ lv_yr }0401|.
*    lv_valid_to   = |{ lv_yr + 1 }0331|.
*    lv_hist_from  = |{ lv_yr - 1 }0401|.
*    lv_hist_to    = |{ lv_yr }0331|.
*
*    "Build selection object
*    DATA(ls_sel) = VALUE zcl_bom_rate_deriv=>ty_sel(
*      land1      = is_action-land1
*      gjahr      = is_action-gjahr
*      valid_from = lv_valid_from
*      valid_to   = lv_valid_to
*      hist_from  = lv_hist_from
*      hist_to    = lv_hist_to ).
*
*    DATA(lo_util)  = NEW zcl_mm_bom_cost_util( ).
*    DATA(lo_deriv) = NEW zcl_bom_rate_deriv(
*      is_sel  = ls_sel
*      io_util = lo_util ).
*
*    "Step 1: Load history and classify A/B/C
*    DATA lt_hist TYPE zbom_t_bud_hist.
*    lo_deriv->load_history( IMPORTING et_hist = lt_hist ).
*
*    IF lt_hist IS INITIAL.
*      rs_result-rows_acted = 0.
*      rs_result-message =
*        |No history found for { is_action-land1 } / { is_action-gjahr }|.
*      RETURN.
*    ENDIF.
*
*    "Step 2: Filter by material if MatnrCsv provided
*    IF is_action-matnr_csv IS NOT INITIAL.
*      DATA(lt_matnr) = build_matnr_range( is_action-matnr_csv ).
*      DELETE lt_hist WHERE matnr NOT IN lt_matnr.
*    ENDIF.
*
*    "Step 3: Loop over classified materials and derive rates
*    DATA lv_saved  TYPE i.
*    DATA lv_failed TYPE i.
*    DATA lv_skipped TYPE i.
*    DATA ls_hist   TYPE zbom_s_bud_hist.
*    DATA ls_rate   TYPE zbom_bud_rate.
*    DATA lv_exists TYPE matnr.
*
*    LOOP AT lt_hist INTO ls_hist.
*      "Check if a non-rejected row already exists for this material+year+country
*      "Skip if already in D/S/A/V status — do not overwrite planner work
*      SELECT SINGLE matnr FROM zbom_bud_rate
*        WHERE gjahr      = @is_action-gjahr
*          AND land1      = @is_action-land1
*          AND matnr      = @ls_hist-matnr
*          AND valid_from = @lv_valid_from
*          AND appr_status IN ('D', 'S', 'A', 'V')
*        INTO @lv_exists.
*      IF sy-subrc = 0.
*        lv_skipped = lv_skipped + 1.
*        CONTINUE.
*      ENDIF.
*
*      TRY.
*          "Derive basic rate — picks source by priority, sets derived_rate
*          ls_rate = lo_deriv->derive_basic_rate(
*            is_hist   = ls_hist
*            iv_matcat = ls_hist-matcat ).
*
*          "Attach freight at plant level if werks is available
*          IF ls_hist-werks IS NOT INITIAL.
*            CALL METHOD lo_deriv->attach_freight
*              EXPORTING
*                iv_matnr    = ls_hist-matnr
*                iv_werks    = ls_hist-werks
*                iv_rate_src = ls_rate-rate_src
*              CHANGING
*                cs_rate     = ls_rate.
*          ENDIF.
*
*          "Set audit fields — email from action payload
*          ls_rate-created_by = is_action-email.
*          ls_rate-created_on = sy-datum.
*          ls_rate-created_tm = sy-uzeit.
*          ls_rate-changed_by = is_action-email.
*          ls_rate-changed_on = sy-datum.
*          ls_rate-changed_tm = sy-uzeit.
*
*          "Save as Draft (status D set inside derive_basic_rate)
*          lo_deriv->save_draft( ls_rate ).
*          lv_saved = lv_saved + 1.
*
**        CATCH zcx_bom_cost INTO DATA(lx).
**          lv_failed = lv_failed + 1.
*      ENDTRY.
*    ENDLOOP.
*
*    rs_result-rows_acted = lv_saved.
*    rs_result-message =
*      |GENERATE: { lv_saved } created, { lv_skipped } skipped (exist), { lv_failed } failed|.
*  ENDMETHOD.
  ENDMETHOD.


  METHOD validate_transition.
    DATA(lv_ok) = abap_false.
    CASE iv_action.
      WHEN 'SUBMIT'.
        IF iv_cur_status = 'D' OR iv_cur_status = 'V'.
          lv_ok = abap_true.
        ENDIF.
      WHEN 'APPROVE' OR 'REJECT'.
        IF iv_cur_status = 'S'.
          lv_ok = abap_true.
        ENDIF.
      WHEN 'REVISE'.
        IF iv_cur_status = 'R'.
          lv_ok = abap_true.
        ENDIF.
    ENDCASE.
    IF lv_ok = abap_false.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING
*          iv_text =
*                    |Action { iv_action } not allowed for status { iv_cur_status }|.
    ENDIF.
  ENDMETHOD.

  METHOD save_draft_values.
    "MatnrCsv = items separated by ';', each MATNR~DERIVED~SOURCE~DELIVERYCHARGES (delivery charges empty = not changed). The History screen
    "computes both from the same data it shows; here they become the draft rows' derived rate and delivery charges (status D / V only).
    DATA: lt_it  TYPE STANDARD TABLE OF string WITH DEFAULT KEY,
          lt_rows TYPE STANDARD TABLE OF zbom_bud_rate WITH DEFAULT KEY,
          lv_n TYPE i, lv_skip TYPE i, lv_matnr TYPE matnr.
    DATA(lv_curr) = NEW zcl_mm_bom_cost_util( )->mv_group_curr.
    SPLIT is_action-matnr_csv AT ';' INTO TABLE lt_it.
    LOOP AT lt_it INTO DATA(lv_it).
      lv_it = condense( lv_it ).
      CHECK lv_it IS NOT INITIAL.
      SPLIT lv_it AT '~' INTO DATA(lv_m) DATA(lv_d) DATA(lv_s) DATA(lv_f).
      lv_matnr = |{ lv_m ALPHA = IN }|.
      TRY.
          DATA(lv_der) = CONV zbom_bud_rate-derived_rate( lv_d ).
          IF lv_der <= 0. lv_skip = lv_skip + 1. CONTINUE. ENDIF.
          CLEAR lt_rows.
          SELECT * FROM zbom_bud_rate
            WHERE gjahr = @is_action-gjahr AND land1 = @is_action-land1 AND matnr = @lv_matnr AND appr_status IN ('D','V')
            INTO TABLE @lt_rows.
          IF lt_rows IS INITIAL. lv_skip = lv_skip + 1. CONTINUE. ENDIF.
          LOOP AT lt_rows ASSIGNING FIELD-SYMBOL(<r>).
            <r>-derived_rate = lv_der. <r>-derived_curr = lv_curr. <r>-src_rate = lv_der. <r>-src_curr = lv_curr.
            IF lv_s IS NOT INITIAL. <r>-rate_src = lv_s. ENDIF.
            <r>-price_unit = 1.
            "the final basic follows the derived rate unless the row was adjusted or overridden
            IF ( <r>-adj_type IS INITIAL OR <r>-adj_type = 'N' ) AND <r>-override_rate = 0.
              <r>-final_basic = lv_der. <r>-final_curr = lv_curr.
            ENDIF.
            IF lv_f IS NOT INITIAL.
              DATA(lv_fr) = CONV zbom_bud_rate-frt_total( lv_f ).
              CLEAR: <r>-frt_cond1, <r>-frt_rate1, <r>-frt_cond2, <r>-frt_rate2, <r>-frt_cond3, <r>-frt_rate3, <r>-frt_cond4, <r>-frt_rate4.
              IF lv_fr <> 0. <r>-frt_cond1 = 'TOTA'. <r>-frt_rate1 = lv_fr. ENDIF.
              <r>-frt_total = lv_fr. <r>-frt_curr = lv_curr.
            ENDIF.
            <r>-landed_rate = <r>-final_basic + <r>-frt_total. <r>-landed_curr = lv_curr.
            <r>-changed_by = is_action-email. <r>-changed_on = sy-datum. <r>-changed_tm = sy-uzeit.
          ENDLOOP.
          UPDATE zbom_bud_rate FROM TABLE @lt_rows.
          lv_n = lv_n + 1.
        CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
          lv_skip = lv_skip + 1.
      ENDTRY.
    ENDLOOP.
    rs_result-rows_acted = lv_n.
    rs_result-message = |SAVEDRAFT: { lv_n } materials updated, { lv_skip } skipped|.
  ENDMETHOD.


  METHOD is_excluded_plant.
    "(14.12.2026) which plants of a country take part in ZCOMPONENT / ZCOMPONENT_N and the plant delivery charges:
    "  BD: only UB01.  LK: only UL01 and EMOX.  India (and any other country): every plant except UN01, UN03, UN04, UN05, UN06, KOSM, HEMA, UN9A and DP*
    "  (3P*, UN02, UN07, UN08, UN09, UN11, UN13, UN9B ... stay in).  HO00 (India's consolidated line) is never excluded.
    DATA lv_land TYPE land1.
    rv = abap_false.
    IF iv_werks = 'HO00'. RETURN. ENDIF.
    lv_land = iv_land1.
    IF lv_land IS INITIAL.
      READ TABLE gt_wl ASSIGNING FIELD-SYMBOL(<wl>) WITH TABLE KEY werks = iv_werks.
      IF sy-subrc <> 0.
        SELECT SINGLE land1 FROM t001w WHERE werks = @iv_werks INTO @DATA(lv_l).
        INSERT VALUE #( werks = iv_werks land1 = lv_l ) INTO TABLE gt_wl ASSIGNING <wl>.
      ENDIF.
      lv_land = <wl>-land1.
    ENDIF.
    CASE lv_land.
      WHEN 'BD'.
        rv = xsdbool( iv_werks <> 'UB01' ).
      WHEN 'LK'.
        rv = xsdbool( iv_werks <> 'UL01' AND iv_werks <> 'EMOX' ).
      WHEN OTHERS.
        rv = xsdbool( iv_werks = 'KOSM' OR iv_werks = 'HEMA' OR iv_werks = 'UN01' OR iv_werks = 'UN03' OR iv_werks = 'UN04'
                   OR iv_werks = 'UN05' OR iv_werks = 'UN06' OR iv_werks = 'UN9A' OR iv_werks CP 'DP*' ).
    ENDCASE.
  ENDMETHOD.


  METHOD frt_core.
    "(11.12.2026) the same method as the Delivery Charges of the History screen (FrtDtlSet), but per plant: for each condition type the total ACTUAL amount
    " divided by the total ACTUAL quantity of every delivery-cost line of the plant in the window (lines without quantity skipped), the plant total = the sum
    " of all its condition types. Group currency at the plant's rate. Excluded plants are flagged (excl) and never counted.
    TYPES: BEGIN OF ty_fr, matnr TYPE matnr, werks TYPE werks_d, condtype TYPE kschl, currency TYPE waers,
             actamt TYPE p LENGTH 13 DECIMALS 2, actqty TYPE p LENGTH 13 DECIMALS 3, END OF ty_fr,
           BEGIN OF ty_ag, matnr TYPE matnr, werks TYPE werks_d, condtype TYPE kschl,
             amt TYPE p LENGTH 16 DECIMALS 4, qty TYPE p LENGTH 15 DECIMALS 3, END OF ty_ag,
           BEGIN OF ty_fx, key TYPE string, fx TYPE p LENGTH 13 DECIMALS 6, END OF ty_fx.
    DATA: lt_fr  TYPE STANDARD TABLE OF ty_fr WITH DEFAULT KEY,
          lt_ag  TYPE SORTED TABLE OF ty_ag WITH UNIQUE KEY matnr werks condtype,
          lt_fx  TYPE HASHED TABLE OF ty_fx WITH UNIQUE KEY key,
          lt_out TYPE SORTED TABLE OF zbom_s_frt_plnt WITH UNIQUE KEY matnr werks,
          lv_rate TYPE p LENGTH 13 DECIMALS 6, lv_fx TYPE p LENGTH 13 DECIMALS 6,
          lo_util TYPE REF TO zcl_mm_bom_cost_util.
    CHECK it_m IS NOT INITIAL.
    TRY.
        lo_util = NEW zcl_mm_bom_cost_util( ).
        SELECT matnr, werks, condtype, currency, actamt, actqty
          FROM zi_bud_freight_latest( p_date_from = @iv_from, p_date_to = @iv_to )
          FOR ALL ENTRIES IN @it_m WHERE matnr = @it_m-table_line
          INTO CORRESPONDING FIELDS OF TABLE @lt_fr.
        DELETE lt_fr WHERE actqty = 0.
        LOOP AT lt_fr ASSIGNING FIELD-SYMBOL(<f>).
          DATA(lv_key) = |{ <f>-currency }{ <f>-werks }|.
          READ TABLE lt_fx ASSIGNING FIELD-SYMBOL(<x>) WITH TABLE KEY key = lv_key.
          IF sy-subrc <> 0.
            lv_fx = lo_util->get_fx_factor( iv_from = <f>-currency iv_to = lo_util->mv_group_curr iv_werks = <f>-werks ).
            INSERT VALUE #( key = lv_key fx = lv_fx ) INTO TABLE lt_fx ASSIGNING <x>.
          ENDIF.
          READ TABLE lt_ag ASSIGNING FIELD-SYMBOL(<g>) WITH TABLE KEY matnr = <f>-matnr werks = <f>-werks condtype = <f>-condtype.
          IF sy-subrc <> 0.
            INSERT VALUE #( matnr = <f>-matnr werks = <f>-werks condtype = <f>-condtype ) INTO TABLE lt_ag ASSIGNING <g>.
          ENDIF.
          <g>-amt = <g>-amt + <f>-actamt * <x>-fx.
          <g>-qty = <g>-qty + <f>-actqty.
        ENDLOOP.
        LOOP AT lt_ag ASSIGNING <g> WHERE qty > 0.
          TRY.
              lv_rate = <g>-amt / <g>-qty.
              READ TABLE lt_out ASSIGNING FIELD-SYMBOL(<t>) WITH TABLE KEY matnr = <g>-matnr werks = <g>-werks.
              IF sy-subrc <> 0.
                INSERT VALUE #( matnr = <g>-matnr werks = <g>-werks curr = lo_util->mv_group_curr
                                excl = COND #( WHEN is_excluded_plant( <g>-werks ) = abap_true THEN 'X' ELSE space ) ) INTO TABLE lt_out ASSIGNING <t>.
              ENDIF.
              <t>-total = <t>-total + lv_rate.
              <t>-conds = COND #( WHEN <t>-conds IS INITIAL THEN |{ <g>-condtype } { lv_rate DECIMALS = 2 }|
                                  ELSE |{ <t>-conds }; { <g>-condtype } { lv_rate DECIMALS = 2 }| ).
            CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
              CONTINUE.
          ENDTRY.
        ENDLOOP.
      CATCH cx_root.
        CLEAR lt_out.
    ENDTRY.
    rt = lt_out.
  ENDMETHOD.


  METHOD frt_plants.
    DATA: lt_m TYPE STANDARD TABLE OF matnr WITH DEFAULT KEY, lt_pw TYPE SORTED TABLE OF t001w-werks WITH UNIQUE KEY table_line,
          lt_pc TYPE HASHED TABLE OF t001w WITH UNIQUE KEY werks.
    SPLIT iv_matnr_csv AT ',' INTO TABLE DATA(lt_c).
    LOOP AT lt_c INTO DATA(lv_c).
      lv_c = condense( lv_c ).
      CHECK lv_c IS NOT INITIAL.
      APPEND CONV matnr( |{ lv_c ALPHA = IN }| ) TO lt_m.
    ENDLOOP.
    CHECK lt_m IS NOT INITIAL.
    DATA(lv_from) = COND dats( WHEN iv_from IS NOT INITIAL THEN iv_from ELSE CONV dats( sy-datum - 365 ) ).
    DATA(lv_to)   = COND dats( WHEN iv_to IS NOT INITIAL THEN iv_to ELSE sy-datum ).
    "(14.12.2026) land '*' = plants of every country (packing budget does not know the country of a row)
    IF iv_land1 = '*'.
      SELECT * FROM t001w INTO TABLE @lt_pc.
    ELSE.
      SELECT * FROM t001w WHERE land1 = @iv_land1 INTO TABLE @lt_pc.
    ENDIF.
    LOOP AT lt_pc ASSIGNING FIELD-SYMBOL(<pc>). INSERT <pc>-werks INTO TABLE lt_pw. ENDLOOP.
    rt = frt_core( it_m = lt_m iv_from = lv_from iv_to = lv_to ).
    LOOP AT rt ASSIGNING FIELD-SYMBOL(<o>).
      READ TABLE lt_pw TRANSPORTING NO FIELDS WITH KEY table_line = <o>-werks.
      IF sy-subrc <> 0. DELETE rt. CONTINUE. ENDIF.
      READ TABLE lt_pc ASSIGNING <pc> WITH TABLE KEY werks = <o>-werks.
      <o>-land1 = COND #( WHEN iv_land1 = '*' AND sy-subrc = 0 THEN <pc>-land1 ELSE iv_land1 ). <o>-hist_from = lv_from. <o>-hist_to = lv_to.
    ENDLOOP.
  ENDMETHOD.


  METHOD build_rows.
    "(11.12.2026) the rows an approval saves, one per material and plant (also used for the preview in the app):
    " ZCOMPONENT-BASIC = budget Derived rate (same for every plant), FREIGHT = delivery charges: the plant's own where it has one,
    " else the consolidated material-level charge (FRT_TOTAL); India also plant HO00 (consolidated). Freight / landed only with a basic rate.
    TYPES: BEGIN OF ty_pl, matnr TYPE matnr, werks TYPE werks_d, land1 TYPE land1, END OF ty_pl,
           BEGIN OF ty_fr, matnr TYPE matnr, werks TYPE werks_d, condtype TYPE kschl, podate TYPE dats, currency TYPE waers,
             actamt TYPE p LENGTH 13 DECIMALS 2, actqty TYPE p LENGTH 13 DECIMALS 3,
             stdamt TYPE p LENGTH 13 DECIMALS 2, stdqty TYPE p LENGTH 13 DECIMALS 3, END OF ty_fr,
           BEGIN OF ty_ft, matnr TYPE matnr, werks TYPE werks_d, total TYPE p LENGTH 13 DECIMALS 6, END OF ty_ft,
           BEGIN OF ty_av, matnr TYPE matnr, sum TYPE p LENGTH 16 DECIMALS 6, n TYPE i, END OF ty_av,
           BEGIN OF ty_tx, matnr TYPE matnr, maktx TYPE maktx, END OF ty_tx,
           BEGIN OF ty_mu, matnr TYPE matnr, meins TYPE meins, END OF ty_mu,
           BEGIN OF ty_fx, key TYPE string, fx TYPE p LENGTH 13 DECIMALS 6, END OF ty_fx.
    DATA: lt_m  TYPE STANDARD TABLE OF matnr WITH DEFAULT KEY,
          lt_pl TYPE SORTED TABLE OF ty_pl WITH NON-UNIQUE KEY matnr,
          lt_fr TYPE STANDARD TABLE OF ty_fr WITH DEFAULT KEY,
          lt_ft TYPE HASHED TABLE OF ty_ft WITH UNIQUE KEY matnr werks,
          lt_av TYPE HASHED TABLE OF ty_av WITH UNIQUE KEY matnr,
          lt_tx TYPE HASHED TABLE OF ty_tx WITH UNIQUE KEY matnr,
          lt_mu TYPE HASHED TABLE OF ty_mu WITH UNIQUE KEY matnr,
          lt_fx TYPE HASHED TABLE OF ty_fx WITH UNIQUE KEY key,
          lv_from TYPE dats, lv_to TYPE dats, lv_rate TYPE p LENGTH 13 DECIMALS 6, lv_fx TYPE p LENGTH 13 DECIMALS 6,
          lv_n TYPE i, lv_last TYPE string, ls_ft TYPE ty_ft, lo_util TYPE REF TO zcl_mm_bom_cost_util.
    CHECK it_rows IS NOT INITIAL.
    LOOP AT it_rows ASSIGNING FIELD-SYMBOL(<q>).
      APPEND <q>-matnr TO lt_m.
    ENDLOOP.
    SORT lt_m. DELETE ADJACENT DUPLICATES FROM lt_m.

    SELECT m~matnr, m~werks, w~land1 FROM marc AS m INNER JOIN t001w AS w ON w~werks = m~werks
      FOR ALL ENTRIES IN @lt_m WHERE m~matnr = @lt_m-table_line AND m~lvorm = @space
      INTO CORRESPONDING FIELDS OF TABLE @lt_pl.
    SELECT matnr, maktx FROM makt FOR ALL ENTRIES IN @lt_m WHERE matnr = @lt_m-table_line AND spras = 'E' INTO CORRESPONDING FIELDS OF TABLE @lt_tx.
    SELECT matnr, meins FROM mara FOR ALL ENTRIES IN @lt_m WHERE matnr = @lt_m-table_line INTO CORRESPONDING FIELDS OF TABLE @lt_mu.

    "each plant's own delivery charge (same method as the plant-wise delivery charge view of the History screen); excluded plants never count
    "(the window is the History window of the rates' budget year: 01.04.(year - 1) to 31.03.(year), as the History screen and Generate use)
    DATA(lv_hy) = CONV i( it_rows[ 1 ]-gjahr ).
    DATA(lv_hf) = CONV dats( |{ lv_hy - 1 }0401| ).
    DATA(lv_ht) = CONV dats( |{ lv_hy }0331| ).
    DATA(lt_frp) = frt_core( it_m = lt_m iv_from = lv_hf iv_to = lv_ht ).
    LOOP AT lt_frp ASSIGNING FIELD-SYMBOL(<fp>) WHERE excl = space.
      INSERT VALUE #( matnr = <fp>-matnr werks = <fp>-werks total = <fp>-total ) INTO TABLE lt_ft.
    ENDLOOP.
    "(12.12.2026) the overall (consolidated) delivery charge of a material = the plain average of the plant totals of the plants that have a charge
    " (excluded plants out): what HO00 and the plants without a charge of their own get
    LOOP AT lt_ft ASSIGNING FIELD-SYMBOL(<ft>) WHERE total > 0.
      READ TABLE lt_av ASSIGNING FIELD-SYMBOL(<av>) WITH TABLE KEY matnr = <ft>-matnr.
      IF sy-subrc <> 0. INSERT VALUE #( matnr = <ft>-matnr ) INTO TABLE lt_av ASSIGNING <av>. ENDIF.
      <av>-sum = <av>-sum + <ft>-total. <av>-n = <av>-n + 1.
    ENDLOOP.

    LOOP AT it_rows ASSIGNING FIELD-SYMBOL(<r>).
      DATA(lv_fdt) = COND dats( WHEN iv_from IS NOT INITIAL AND iv_to IS NOT INITIAL THEN iv_from ELSE <r>-valid_from ).
      DATA(lv_tdt) = COND dats( WHEN iv_from IS NOT INITIAL AND iv_to IS NOT INITIAL THEN iv_to ELSE <r>-valid_to ).
      DATA(lv_year) = COND gjahr( WHEN iv_gjahr IS NOT INITIAL THEN iv_gjahr ELSE <r>-gjahr ).
      DATA(lv_basic) = <r>-derived_rate.
      DATA(lv_waers) = <r>-derived_curr.
      IF lv_waers IS INITIAL. lv_waers = <r>-final_curr. ENDIF.
      IF lv_waers IS INITIAL. lv_waers = 'INR'. ENDIF.
      DATA(lv_txt) = VALUE maktx( ).
      READ TABLE lt_tx ASSIGNING FIELD-SYMBOL(<tx>) WITH TABLE KEY matnr = <r>-matnr.
      IF sy-subrc = 0. lv_txt = <tx>-maktx. ENDIF.
      DATA(lv_mei) = CONV meins( <r>-base_uom ).
      IF lv_mei IS INITIAL.
        READ TABLE lt_mu ASSIGNING FIELD-SYMBOL(<mu>) WITH TABLE KEY matnr = <r>-matnr.
        IF sy-subrc = 0. lv_mei = <mu>-meins. ENDIF.
      ENDIF.
      DATA(lv_eps) = CONV i( <r>-price_unit ).
      IF lv_eps = 0. lv_eps = 1. ENDIF.

      DATA lt_w TYPE STANDARD TABLE OF werks_d WITH DEFAULT KEY.
      CLEAR lt_w.
      LOOP AT lt_pl ASSIGNING FIELD-SYMBOL(<p>) WHERE matnr = <r>-matnr AND land1 = <r>-land1.
        IF is_excluded_plant( <p>-werks ) = abap_false. APPEND <p>-werks TO lt_w. ENDIF.
      ENDLOOP.
      IF <r>-land1 = 'IN'. APPEND 'HO00' TO lt_w. ENDIF.
      SORT lt_w. DELETE ADJACENT DUPLICATES FROM lt_w.

      LOOP AT lt_w INTO DATA(lv_werks).
        DATA(ls_o) = VALUE zbom_s_comp_prev( ).
        ls_o-matnr = <r>-matnr. ls_o-maktx = lv_txt. ls_o-land1 = <r>-land1. ls_o-werks = lv_werks. ls_o-gjahr = lv_year.
        ls_o-tabname = COND #( WHEN <r>-land1 = 'IN' THEN 'ZCOMPONENT' ELSE 'ZCOMPONENT_N' ).
        ls_o-valid_from = lv_fdt. ls_o-valid_to = lv_tdt. ls_o-tgt_year = lv_year.
        ls_o-basic = lv_basic. ls_o-epein = lv_eps. ls_o-waers = lv_waers. ls_o-meins = lv_mei. ls_o-appr_status = <r>-appr_status.
        IF lv_basic <> 0.
          DATA(lv_frt) = <r>-frt_total.
          READ TABLE lt_av ASSIGNING <av> WITH TABLE KEY matnr = <r>-matnr.
          IF sy-subrc = 0 AND <av>-n > 0. lv_frt = <av>-sum / <av>-n. ENDIF.
          ls_o-frt_src = COND #( WHEN lv_werks = 'HO00' THEN 'HO' ELSE 'AVG' ).
          IF lv_werks <> 'HO00'.
            READ TABLE lt_ft ASSIGNING FIELD-SYMBOL(<t>) WITH TABLE KEY matnr = <r>-matnr werks = lv_werks.
            IF sy-subrc = 0 AND <t>-total > 0. lv_frt = <t>-total. ls_o-frt_src = 'OWN'. ENDIF.
          ENDIF.
          ls_o-freight = lv_frt. ls_o-landed = lv_basic + lv_frt.
        ENDIF.
        APPEND ls_o TO rt.
      ENDLOOP.
    ENDLOOP.
  ENDMETHOD.


  METHOD preview.
    DATA: lt_rows TYPE ty_t_rate, lt_matnr TYPE zif_mm_bom_cost_types=>ty_r_matnr.
    IF iv_matnr_csv IS NOT INITIAL.
      lt_matnr = build_matnr_range( CONV char2000( iv_matnr_csv ) ).
    ENDIF.
    IF lt_matnr IS INITIAL. APPEND VALUE #( sign = 'I' option = 'NE' low = '' ) TO lt_matnr. ENDIF.
    SELECT * FROM zbom_bud_rate
      WHERE gjahr = @iv_gjahr AND land1 = @iv_land1 AND appr_status = @iv_status AND matnr IN @lt_matnr
      INTO TABLE @lt_rows.
    rt = build_rows( it_rows = lt_rows iv_from = iv_from iv_to = iv_to iv_gjahr = iv_year ).
  ENDMETHOD.


  METHOD publish_rates.
    DATA: ls_in TYPE zcomponent, ls_n TYPE zcomponent_n, lt_a TYPE ty_t_rate.
    LOOP AT it_rows ASSIGNING FIELD-SYMBOL(<a>) WHERE appr_status = 'A'.
      APPEND <a> TO lt_a.
    ENDLOOP.
    DATA(lt_p) = build_rows( it_rows = lt_a iv_from = iv_from iv_to = iv_to iv_gjahr = iv_gjahr ).
    LOOP AT lt_p INTO DATA(ls_p).
      DATA(lv_from) = CONV dats( ls_p-valid_from ).
      DATA(lv_to)   = CONV dats( ls_p-valid_to ).
      DATA(lv_year) = CONV gjahr( ls_p-gjahr ).
      IF ls_p-tabname = 'ZCOMPONENT'.
        CLEAR ls_in.
        SELECT SINGLE * FROM zcomponent WHERE matnr = @ls_p-matnr AND werks = @ls_p-werks
          AND gjahr = @lv_year AND valid_from = @lv_from INTO @ls_in.
        IF sy-subrc <> 0.
          CLEAR ls_in.
          ls_in-matnr = ls_p-matnr. ls_in-werks = ls_p-werks. ls_in-gjahr = lv_year. ls_in-valid_from = lv_from.
          ls_in-erdat = sy-datum. ls_in-ernam = sy-uname. ls_in-erzet = sy-uzeit.
        ELSE.
          ls_in-chgdate = sy-datum. ls_in-chgtime = sy-uzeit. ls_in-chguser = sy-uname.
        ENDIF.
        ls_in-valid_to = lv_to. ls_in-category = 'A'. ls_in-maktx = ls_p-maktx. ls_in-meins = ls_p-meins.
        ls_in-epein = ls_p-epein. ls_in-waers = ls_p-waers. ls_in-basic = ls_p-basic. ls_in-total = ls_p-basic.
        ls_in-buduom = ls_p-meins.
        "freight and landed only when the basic rate is not blank
        IF ls_p-basic <> 0. ls_in-freight = ls_p-freight. ls_in-landed = ls_p-landed. ENDIF.
        MODIFY zcomponent FROM @ls_in.
      ELSE.
        CLEAR ls_n.
        SELECT SINGLE * FROM zcomponent_n WHERE matnr = @ls_p-matnr AND werks = @ls_p-werks AND gjahr = @lv_year
          AND valid_from = @lv_from AND valid_to = @lv_to AND land1 = @ls_p-land1 AND ayu_cos = 'A' INTO @ls_n.
        IF sy-subrc <> 0.
          CLEAR ls_n.
          ls_n-matnr = ls_p-matnr. ls_n-werks = ls_p-werks. ls_n-gjahr = lv_year. ls_n-valid_from = lv_from.
          ls_n-valid_to = lv_to. ls_n-land1 = ls_p-land1. ls_n-ayu_cos = 'A'.
        ENDIF.
        ls_n-category = 'A'. ls_n-maktx = ls_p-maktx. ls_n-meins = ls_p-meins. ls_n-epein = ls_p-epein. ls_n-waers = ls_p-waers.
        ls_n-b_rate = ls_p-basic. ls_n-b_uom = ls_p-meins.
        IF ls_p-basic <> 0. ls_n-freight = ls_p-freight. ls_n-landed = ls_p-landed. ENDIF.
        ls_n-erdat = sy-datum. ls_n-ernam = sy-uname. ls_n-ertim = sy-uzeit.
        MODIFY zcomponent_n FROM @ls_n.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
