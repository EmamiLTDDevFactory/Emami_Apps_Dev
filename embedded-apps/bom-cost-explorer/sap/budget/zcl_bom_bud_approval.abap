CLASS zcl_bom_bud_approval DEFINITION
  PUBLIC FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.

    TYPES: BEGIN OF ty_result,
             rows_acted TYPE i,
             message    TYPE c LENGTH 200,
           END OF ty_result.

    CLASS-METHODS execute
      IMPORTING is_action        TYPE zbom_s_bud_action
      RETURNING VALUE(rs_result) TYPE ty_result.

  PRIVATE SECTION.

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

    "Route GENERATE to separate method — does not touch existing rows
    IF is_action-action = 'GENERATE'.
      CALL METHOD generate_draft_rates
        EXPORTING
          is_action = is_action
        RECEIVING
          rs_result = rs_result.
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

  METHOD publish_rates.
    DATA: lt_w   TYPE STANDARD TABLE OF werks_d WITH DEFAULT KEY,
          ls_in  TYPE zcomponent,
          ls_n   TYPE zcomponent_n,
          lv_txt TYPE maktx,
          lv_mei TYPE meins,
          lv_eps TYPE i,
          lv_frt TYPE zbom_bud_rate-frt_total,
          lo_der TYPE REF TO zcl_bom_rate_deriv.
    LOOP AT it_rows ASSIGNING FIELD-SYMBOL(<r>) WHERE appr_status = 'A'.
      DATA(lv_from) = COND dats( WHEN iv_from IS NOT INITIAL AND iv_to IS NOT INITIAL THEN iv_from ELSE <r>-valid_from ).
      DATA(lv_to)   = COND dats( WHEN iv_from IS NOT INITIAL AND iv_to IS NOT INITIAL THEN iv_to ELSE <r>-valid_to ).
      DATA(lv_year) = COND gjahr( WHEN iv_gjahr IS NOT INITIAL THEN iv_gjahr ELSE <r>-gjahr ).
      CLEAR: lt_w, lv_txt, lv_mei.
      "plants of the rate's country where the material is extended (not flagged for deletion)
      SELECT m~werks FROM marc AS m INNER JOIN t001w AS w ON w~werks = m~werks
        WHERE m~matnr = @<r>-matnr AND w~land1 = @<r>-land1 AND m~lvorm = @space
        INTO TABLE @lt_w.
      "(11.12.2026) India: plant HO00 gets the rate too (even if the material is not extended there)
      IF <r>-land1 = 'IN'. APPEND 'HO00' TO lt_w. ENDIF.
      IF lt_w IS INITIAL. CONTINUE. ENDIF.
      SORT lt_w. DELETE ADJACENT DUPLICATES FROM lt_w.
      SELECT SINGLE maktx FROM makt WHERE matnr = @<r>-matnr AND spras = 'E' INTO @lv_txt.
      lv_mei = <r>-base_uom.
      IF lv_mei IS INITIAL. SELECT SINGLE meins FROM mara WHERE matnr = @<r>-matnr INTO @lv_mei. ENDIF.
      lv_eps = <r>-price_unit.
      IF lv_eps = 0. lv_eps = 1. ENDIF.
      "(11.12.2026) ZCOMPONENT-BASIC = the budget Derived rate (same for every plant of the material); FREIGHT = Delivery charges
      DATA(lv_basic) = <r>-derived_rate.
      DATA(lv_waers) = <r>-derived_curr.
      IF lv_waers IS INITIAL. lv_waers = <r>-final_curr. ENDIF.
      IF lv_waers IS INITIAL. lv_waers = 'INR'. ENDIF.

      LOOP AT lt_w INTO DATA(lv_werks).
        "(11.12.2026) freight = delivery charges: the plant's own charge where it has one, else the overall average of the rate row (HO00 always the average)
        lv_frt = <r>-frt_total.
        IF lv_werks <> 'HO00' AND lv_basic <> 0.
          TRY.
              IF lo_der IS NOT BOUND.
                lo_der = NEW zcl_bom_rate_deriv( is_sel = VALUE #( land1 = <r>-land1 gjahr = lv_year ) io_util = NEW zcl_mm_bom_cost_util( ) ).
              ENDIF.
              DATA(ls_pf) = <r>.
              CLEAR: ls_pf-frt_total, ls_pf-landed_rate.
              lo_der->attach_freight( EXPORTING iv_matnr = <r>-matnr iv_werks = lv_werks iv_rate_src = <r>-rate_src CHANGING cs_rate = ls_pf ).
              IF ls_pf-frt_total > 0. lv_frt = ls_pf-frt_total. ENDIF.
            CATCH cx_root.
          ENDTRY.
        ENDIF.
        IF <r>-land1 = 'IN'.
          CLEAR ls_in.
          SELECT SINGLE * FROM zcomponent WHERE matnr = @<r>-matnr AND werks = @lv_werks
            AND gjahr = @lv_year AND valid_from = @lv_from INTO @ls_in.
          IF sy-subrc <> 0.
            CLEAR ls_in.
            ls_in-matnr = <r>-matnr. ls_in-werks = lv_werks. ls_in-gjahr = lv_year. ls_in-valid_from = lv_from.
            ls_in-erdat = sy-datum. ls_in-ernam = sy-uname. ls_in-erzet = sy-uzeit.
          ELSE.
            ls_in-chgdate = sy-datum. ls_in-chgtime = sy-uzeit. ls_in-chguser = sy-uname.
          ENDIF.
          ls_in-valid_to = lv_to. ls_in-category = 'A'. ls_in-maktx = lv_txt. ls_in-meins = lv_mei.
          ls_in-epein = lv_eps. ls_in-waers = lv_waers. ls_in-basic = lv_basic. ls_in-total = lv_basic.
          ls_in-buduom = lv_mei.
          "freight and landed only when the basic rate is not blank
          IF lv_basic <> 0. ls_in-freight = lv_frt. ls_in-landed = lv_basic + lv_frt. ENDIF.
          MODIFY zcomponent FROM @ls_in.
        ELSE.
          CLEAR ls_n.
          SELECT SINGLE * FROM zcomponent_n WHERE matnr = @<r>-matnr AND werks = @lv_werks AND gjahr = @lv_year
            AND valid_from = @lv_from AND valid_to = @lv_to AND land1 = @<r>-land1 AND ayu_cos = 'A' INTO @ls_n.
          IF sy-subrc <> 0.
            CLEAR ls_n.
            ls_n-matnr = <r>-matnr. ls_n-werks = lv_werks. ls_n-gjahr = lv_year. ls_n-valid_from = lv_from.
            ls_n-valid_to = lv_to. ls_n-land1 = <r>-land1. ls_n-ayu_cos = 'A'.
          ENDIF.
          ls_n-category = 'A'. ls_n-maktx = lv_txt. ls_n-meins = lv_mei. ls_n-epein = lv_eps. ls_n-waers = lv_waers.
          ls_n-b_rate = lv_basic. ls_n-b_uom = lv_mei.
          IF lv_basic <> 0. ls_n-freight = lv_frt. ls_n-landed = lv_basic + lv_frt. ENDIF.
          ls_n-erdat = sy-datum. ls_n-ernam = sy-uname. ls_n-ertim = sy-uzeit.
          MODIFY zcomponent_n FROM @ls_n.
        ENDIF.
      ENDLOOP.
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
