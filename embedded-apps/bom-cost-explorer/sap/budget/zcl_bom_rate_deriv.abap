CLASS zcl_bom_rate_deriv DEFINITION
  PUBLIC
  CREATE PUBLIC .

  PUBLIC SECTION.

    TYPES:
      ty_rate  TYPE p LENGTH 13 DECIMALS 6 .      "rate / amount per piece
    TYPES:
      ty_dec15 TYPE p LENGTH 15 DECIMALS 2 .      "large value totals
    TYPES:
      BEGIN OF ty_sel,
        land1       TYPE land1,
        gjahr       TYPE gjahr,
        bukrs       TYPE bukrs,
        valid_from  TYPE dats,
        valid_to    TYPE dats,
        hist_from   TYPE dats,
        hist_to     TYPE dats,
        cat_a_from  TYPE p LENGTH 15 DECIMALS 2,
        cat_b_from  TYPE p LENGTH 15 DECIMALS 2,
        thresh_curr TYPE c LENGTH 5,
        mtart       TYPE mtart,
      END OF ty_sel .

    DATA ms_sel TYPE ty_sel READ-ONLY .

    METHODS constructor
      IMPORTING
        !is_sel  TYPE ty_sel
        !io_util TYPE REF TO zcl_mm_bom_cost_util .
    METHODS load_history
      EXPORTING
        !et_hist TYPE zbom_t_bud_hist .
*      RAISING   zcx_bom_cost.
    METHODS get_rate_sources
      IMPORTING
        !iv_matnr     TYPE matnr
        !iv_werks     TYPE werks_d
        !iv_bukrs     TYPE bukrs OPTIONAL
      RETURNING
        VALUE(rt_src) TYPE zbom_t_bud_ratesrc .
    METHODS derive_basic_rate
      IMPORTING
        !is_hist       TYPE zbom_s_bud_hist
        !iv_matcat     TYPE char1
      RETURNING
        VALUE(rs_rate) TYPE zbom_bud_rate .
*      RAISING   zcx_bom_cost.
    METHODS attach_freight
      IMPORTING
        !iv_matnr    TYPE matnr
        !iv_werks    TYPE werks_d
        !iv_rate_src TYPE char10
      CHANGING
        !cs_rate     TYPE zbom_bud_rate .
    METHODS apply_adjustment
      IMPORTING
        !iv_base_rate   TYPE ty_rate
        !iv_adj_type    TYPE char1
        !iv_adj_value   TYPE ty_rate
      RETURNING
        VALUE(rv_final) TYPE ty_rate .
*    RAISING   zcx_bom_cost.
    METHODS apply_override
      IMPORTING
        !iv_override_rate TYPE ty_rate
        !iv_override_rsn  TYPE char255
      CHANGING
        !cs_rate          TYPE zbom_bud_rate .
*    RAISING   zcx_bom_cost.
    METHODS save_draft
      IMPORTING
        !is_rate TYPE zbom_bud_rate .
*      RAISING   zcx_bom_cost.
    METHODS save_draft_bulk
      IMPORTING
        !it_rates  TYPE zbom_t_bud_rate
      EXPORTING
        !ev_saved  TYPE i
        !ev_failed TYPE i
        !et_errors TYPE string_table .
    METHODS get_rate_by_source
      IMPORTING iv_matnr      TYPE matnr
                iv_bukrs      TYPE bukrs
                iv_land1      TYPE land1
                iv_source     TYPE char10        "CONTRACT / INFOREC / BASEPRICE
      RETURNING VALUE(rs_out) TYPE zbom_s_bud_ratesrc.
    METHODS get_freight_detail
      IMPORTING iv_matnr      TYPE matnr
                iv_werks      TYPE werks_d OPTIONAL
      RETURNING VALUE(rt_dtl) TYPE zbom_t_frt_dtl.
  PRIVATE SECTION.

    DATA ms_sel_int TYPE ty_sel .
    DATA mo_util TYPE REF TO zcl_mm_bom_cost_util .
    DATA:
      mt_prio    TYPE SORTED TABLE OF zbom_t_bud_prio
                            WITH NON-UNIQUE KEY land1 matcat priority .
    DATA:
      mt_thresh  TYPE HASHED TABLE OF zbom_t_bud_thres
                            WITH UNIQUE KEY land1 gjahr .

    METHODS load_prio_config .
    METHODS load_thresh_config .
    METHODS classify_material
      IMPORTING
        !iv_ctry_value TYPE ty_dec15            "← was ty_rate
      RETURNING
        VALUE(rv_cat)  TYPE char1 .
    METHODS select_rate_by_prio
      IMPORTING
        !iv_matcat    TYPE char1
        !it_sources   TYPE zbom_t_bud_ratesrc
      RETURNING
        VALUE(rs_sel) TYPE zbom_s_bud_ratesrc .
    METHODS get_market_rate
      IMPORTING
        !iv_matnr     TYPE matnr
        !iv_gjahr     TYPE gjahr
      RETURNING
        VALUE(rs_mkt) TYPE zbom_s_bud_ratesrc .
ENDCLASS.



CLASS ZCL_BOM_RATE_DERIV IMPLEMENTATION.


  METHOD apply_adjustment.
    CASE iv_adj_type.
      WHEN 'P'.
        IF iv_adj_value <= -100.
*          RAISE EXCEPTION TYPE zcx_bom_cost
*            EXPORTING
*              iv_text = 'Percentage adjustment must be greater than -100%'.
        ENDIF.
        rv_final = iv_base_rate * ( 1 + iv_adj_value / 100 ).
      WHEN 'A'.
        rv_final = iv_base_rate + iv_adj_value.
      WHEN OTHERS.
        rv_final = iv_base_rate.
    ENDCASE.
    IF rv_final < 0.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING
*          iv_text = 'Final rate after adjustment must not be negative'.
    ENDIF.
  ENDMETHOD.


  METHOD apply_override.
    IF iv_override_rate <= 0.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING
*          iv_text = 'Override rate must be greater than zero'.
    ENDIF.
    IF iv_override_rsn IS INITIAL.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING
*          iv_text = 'Override reason is mandatory'.
    ENDIF.
    cs_rate-override_rate = iv_override_rate.
    cs_rate-override_curr = cs_rate-derived_curr.
    cs_rate-override_rsn  = iv_override_rsn.
    cs_rate-final_basic   = iv_override_rate.
    cs_rate-landed_rate   = iv_override_rate + cs_rate-frt_total.
    cs_rate-changed_by    = sy-uname.
    cs_rate-changed_on    = sy-datum.
    cs_rate-changed_tm    = sy-uzeit.
  ENDMETHOD.


  METHOD attach_freight.
    IF iv_rate_src = 'MARKT' OR iv_rate_src = 'CMAP'. RETURN. ENDIF.

    DATA lv_date_to   TYPE dats.
    DATA lv_date_from TYPE dats.
    DATA lv_total     TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_slot      TYPE i.
    DATA lv_rate      TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_rate_inr  TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_last_key  TYPE string.

    lv_date_to   = sy-datum.
    lv_date_from = sy-datum - 365.

    TYPES: BEGIN OF ty_frt_raw,
             condtype TYPE char4,
             werks    TYPE werks_d,
             purdoc   TYPE ebeln,
             purline  TYPE ebelp,
             podate   TYPE dats,
             baseunit TYPE meins,
             currency TYPE waers,
             actamt   TYPE p LENGTH 13 DECIMALS 2,
             actqty   TYPE p LENGTH 13 DECIMALS 3,
             stdamt   TYPE p LENGTH 13 DECIMALS 2,
             stdqty   TYPE p LENGTH 13 DECIMALS 3,
           END OF ty_frt_raw.

    TYPES: BEGIN OF ty_frt_agg,
             condtype   TYPE char4,
             total_rate TYPE p LENGTH 13 DECIMALS 6,
             plant_cnt  TYPE i,
             avg_rate   TYPE p LENGTH 13 DECIMALS 6,
           END OF ty_frt_agg.

    DATA lt_raw     TYPE STANDARD TABLE OF ty_frt_raw.
    DATA lt_deduped TYPE STANDARD TABLE OF ty_frt_raw.
    DATA ls_raw     TYPE ty_frt_raw.
    DATA lt_agg     TYPE HASHED TABLE OF ty_frt_agg
                         WITH UNIQUE KEY condtype.
    DATA ls_agg     TYPE ty_frt_agg.

    "═══════════════════════════════════════════════════
    "Build valid plant range — filtered by company code
    "or country depending on what is available
    "═══════════════════════════════════════════════════
    TYPES ty_r_werks TYPE RANGE OF werks_d.
    DATA lt_valid_werks TYPE ty_r_werks.
    DATA lt_excl_werks  TYPE ty_r_werks.

    "Blacklisted plants — always excluded
    lt_excl_werks = VALUE #(
      ( sign = 'I' option = 'EQ' low = 'KOSM' )
      ( sign = 'I' option = 'EQ' low = 'HEMA' )
      ( sign = 'I' option = 'EQ' low = 'UN03' )
      ( sign = 'I' option = 'EQ' low = 'UN04' )
      ( sign = 'I' option = 'EQ' low = 'UN05' )
      ( sign = 'I' option = 'EQ' low = 'UN06' )
      ( sign = 'I' option = 'EQ' low = 'UN01' ) ).

    IF iv_werks IS NOT INITIAL.
      "Single plant provided — use only that plant
      "Still check it is not blacklisted
      IF iv_werks NOT IN lt_excl_werks.
        APPEND VALUE #( sign = 'I' option = 'EQ'
                        low  = iv_werks ) TO lt_valid_werks.
      ENDIF.

    ELSEIF ms_sel_int-bukrs IS NOT INITIAL.
      "Company code provided — get all plants under it
      SELECT t~werks
        FROM t001w AS t
        INNER JOIN t001k AS k ON k~bwkey = t~bwkey
        WHERE k~bukrs = @ms_sel_int-bukrs
        INTO TABLE @DATA(lt_co_werks).

      LOOP AT lt_co_werks INTO DATA(ls_cw).
        IF ls_cw-werks NOT IN lt_excl_werks.
          APPEND VALUE #( sign = 'I' option = 'EQ'
                          low  = ls_cw-werks ) TO lt_valid_werks.
        ENDIF.
      ENDLOOP.

    ELSEIF ms_sel_int-land1 IS NOT INITIAL.
      "Country provided — get all plants in that country
      SELECT pw~werks
        FROM t001w AS pw
        WHERE pw~land1 = @ms_sel_int-land1
        INTO TABLE @DATA(lt_ctry_werks).

      LOOP AT lt_ctry_werks INTO DATA(ls_ctw).
        IF ls_ctw-werks NOT IN lt_excl_werks.
          APPEND VALUE #( sign = 'I' option = 'EQ'
                          low  = ls_ctw-werks ) TO lt_valid_werks.
        ENDIF.
      ENDLOOP.

    ELSE.
      "Nothing to filter on — skip freight
      RETURN.
    ENDIF.

    CHECK lt_valid_werks IS NOT INITIAL.

    "═══════════════════════════════════════════════════
    "Read freight for valid plants
    "═══════════════════════════════════════════════════
    SELECT condtype, werks, purdoc, purline, podate,
           baseunit, currency,
           actamt, actqty, stdamt, stdqty
      FROM zi_bud_freight_latest(
             p_date_from = @lv_date_from,
             p_date_to   = @lv_date_to )
      WHERE matnr = @iv_matnr
        AND werks IN @lt_valid_werks
      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.

    CHECK lt_raw IS NOT INITIAL.

    "═══════════════════════════════════════════════════
    "Keep latest PO per condtype+plant
    "═══════════════════════════════════════════════════
    SORT lt_raw BY condtype werks podate DESCENDING.
    CLEAR lv_last_key.
    LOOP AT lt_raw ASSIGNING FIELD-SYMBOL(<f>).
      DATA(lv_key) = |{ <f>-condtype }{ <f>-werks }|.
      IF lv_key <> lv_last_key.
        APPEND <f> TO lt_deduped.
        lv_last_key = lv_key.
      ENDIF.
    ENDLOOP.

    "═══════════════════════════════════════════════════
    "Aggregate rate per condtype across valid plants
    "═══════════════════════════════════════════════════
    LOOP AT lt_deduped INTO ls_raw.
      CLEAR: lv_rate, lv_rate_inr.
      "(11.12.2026) a delivery line with a tiny quantity gives a rate beyond the field (CX_SY_CONVERSION_OVERFLOW): skip that line, not the run
      TRY.
          IF ls_raw-actqty <> 0.
            lv_rate = ls_raw-actamt / ls_raw-actqty.
          ELSEIF ls_raw-stdqty <> 0.
            lv_rate = ls_raw-stdamt / ls_raw-stdqty.
          ELSE.
            CONTINUE.
          ENDIF.

          lv_rate_inr = lv_rate *
            mo_util->get_fx_factor(
              iv_from  = ls_raw-currency
              iv_to    = mo_util->mv_group_curr
              iv_werks = ls_raw-werks ).
        CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
          CONTINUE.
      ENDTRY.

      READ TABLE lt_agg ASSIGNING FIELD-SYMBOL(<a>)
        WITH TABLE KEY condtype = ls_raw-condtype.
      IF sy-subrc = 0.
        <a>-total_rate = <a>-total_rate + lv_rate_inr.
        <a>-plant_cnt  = <a>-plant_cnt  + 1.
      ELSE.
        INSERT VALUE #(
          condtype   = ls_raw-condtype
          total_rate = lv_rate_inr
          plant_cnt  = 1 ) INTO TABLE lt_agg.
      ENDIF.
    ENDLOOP.

    "═══════════════════════════════════════════════════
    "Compute average and fill freight slots
    "═══════════════════════════════════════════════════
    LOOP AT lt_agg INTO ls_agg.
      IF ls_agg-plant_cnt > 0.
        ls_agg-avg_rate = ls_agg-total_rate / ls_agg-plant_cnt.
      ENDIF.

      lv_slot = lv_slot + 1.
      CASE lv_slot.
        WHEN 1.
          cs_rate-frt_cond1 = ls_agg-condtype.
          cs_rate-frt_rate1 = ls_agg-avg_rate.
        WHEN 2.
          cs_rate-frt_cond2 = ls_agg-condtype.
          cs_rate-frt_rate2 = ls_agg-avg_rate.
        WHEN 3.
          cs_rate-frt_cond3 = ls_agg-condtype.
          cs_rate-frt_rate3 = ls_agg-avg_rate.
        WHEN 4.
          cs_rate-frt_cond4 = ls_agg-condtype.
          cs_rate-frt_rate4 = ls_agg-avg_rate.
      ENDCASE.

      lv_total = lv_total + ls_agg-avg_rate.
      IF lv_slot >= 4. EXIT. ENDIF.
    ENDLOOP.

    cs_rate-frt_total   = lv_total.
    cs_rate-frt_curr    = mo_util->mv_group_curr.
    cs_rate-landed_rate = cs_rate-final_basic + lv_total.
    cs_rate-landed_curr = mo_util->mv_group_curr.


**  METHOD attach_freight.
**    IF iv_rate_src = 'MARKT' OR iv_rate_src = 'CMAP'. RETURN. ENDIF.
**
**    DATA lv_date_to   TYPE dats.
**    DATA lv_date_from TYPE dats.
**    DATA lv_total     TYPE p LENGTH 13 DECIMALS 6.
**    DATA lv_slot      TYPE i.
**    DATA lv_rate      TYPE p LENGTH 13 DECIMALS 6.
**    DATA lv_rate_inr  TYPE p LENGTH 13 DECIMALS 6.
**
**    lv_date_to   = sy-datum.
**    lv_date_from = sy-datum - 365.
**
**    TYPES: BEGIN OF ty_frt_raw,
**             condtype TYPE char4,
**             werks    TYPE werks_d,
**             purdoc   TYPE ebeln,
**             purline  TYPE ebelp,
**             podate   TYPE dats,
**             baseunit TYPE meins,
**             currency TYPE waers,
**             actamt   TYPE p LENGTH 13 DECIMALS 2,
**             actqty   TYPE p LENGTH 13 DECIMALS 3,
**             stdamt   TYPE p LENGTH 13 DECIMALS 2,
**             stdqty   TYPE p LENGTH 13 DECIMALS 3,
**           END OF ty_frt_raw.
**
**    "Aggregation structure — per condition type across all plants
**    TYPES: BEGIN OF ty_frt_agg,
**             condtype   TYPE char4,
**             total_rate TYPE p LENGTH 13 DECIMALS 6,
**             plant_cnt  TYPE i,
**             avg_rate   TYPE p LENGTH 13 DECIMALS 6,
**           END OF ty_frt_agg.
**
**    DATA lt_raw    TYPE STANDARD TABLE OF ty_frt_raw.
**    DATA lt_agg    TYPE HASHED TABLE OF ty_frt_agg
**                        WITH UNIQUE KEY condtype.
**    DATA ls_agg    TYPE ty_frt_agg.
**    DATA lt_latest TYPE SORTED TABLE OF ty_frt_raw
**                        WITH NON-UNIQUE KEY condtype werks podate.
**
**    "Read freight for ALL plants for this material
**    "No werks filter — material level
**    SELECT
**        condtype, werks, purdoc, purline, podate,
**        baseunit, currency,
**        actamt, actqty, stdamt, stdqty
**      FROM zi_bud_freight_latest(
**             p_date_from = @lv_date_from,
**             p_date_to   = @lv_date_to )
**      WHERE matnr = @iv_matnr        "material level — no plant filter
**      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.
**
**    CHECK lt_raw IS NOT INITIAL.
**
**    "Per plant: keep only latest PO row per condition type
**    SORT lt_raw BY condtype werks podate DESCENDING.
**
**    "Build deduped table: one row per condtype+werks (latest PO per plant)
**    DATA lt_deduped TYPE STANDARD TABLE OF ty_frt_raw.
**    DATA lv_last_key TYPE string.
**    LOOP AT lt_raw ASSIGNING FIELD-SYMBOL(<f>).
**      DATA(lv_key) = |{ <f>-condtype }{ <f>-werks }|.
**      IF lv_key <> lv_last_key.
**        APPEND <f> TO lt_deduped.
**        lv_last_key = lv_key.
**      ENDIF.
**    ENDLOOP.
**
**    "Aggregate rate per piece across all plants per condition type
**    DATA ls_raw TYPE ty_frt_raw.
**    LOOP AT lt_deduped INTO ls_raw.
**      CLEAR lv_rate.
**      IF ls_raw-actqty <> 0.
**        lv_rate = ls_raw-actamt / ls_raw-actqty.
**      ELSEIF ls_raw-stdqty <> 0.
**        lv_rate = ls_raw-stdamt / ls_raw-stdqty.
**      ELSE.
**        CONTINUE.
**      ENDIF.
**
**      "Convert to group currency using that plant's FX rate
**      lv_rate_inr = lv_rate *
**        mo_util->get_fx_factor(
**          iv_from  = ls_raw-currency
**          iv_to    = mo_util->mv_group_curr
**          iv_werks = ls_raw-werks ).
**
**      "Accumulate per condition type
**      READ TABLE lt_agg ASSIGNING FIELD-SYMBOL(<a>)
**        WITH TABLE KEY condtype = ls_raw-condtype.
**      IF sy-subrc = 0.
**        <a>-total_rate = <a>-total_rate + lv_rate_inr.
**        <a>-plant_cnt  = <a>-plant_cnt  + 1.
**      ELSE.
**        INSERT VALUE #(
**          condtype   = ls_raw-condtype
**          total_rate = lv_rate_inr
**          plant_cnt  = 1 ) INTO TABLE lt_agg.
**      ENDIF.
**    ENDLOOP.
**
**    "Compute average rate per condition type across all plants
**    "and fill freight slots on the rate row
**    LOOP AT lt_agg INTO ls_agg.
**      IF ls_agg-plant_cnt > 0.
**        ls_agg-avg_rate = ls_agg-total_rate / ls_agg-plant_cnt.
**      ENDIF.
**
**      lv_slot = lv_slot + 1.
**      CASE lv_slot.
**        WHEN 1.
**          cs_rate-frt_cond1 = ls_agg-condtype.
**          cs_rate-frt_rate1 = ls_agg-avg_rate.
**        WHEN 2.
**          cs_rate-frt_cond2 = ls_agg-condtype.
**          cs_rate-frt_rate2 = ls_agg-avg_rate.
**        WHEN 3.
**          cs_rate-frt_cond3 = ls_agg-condtype.
**          cs_rate-frt_rate3 = ls_agg-avg_rate.
**        WHEN 4.
**          cs_rate-frt_cond4 = ls_agg-condtype.
**          cs_rate-frt_rate4 = ls_agg-avg_rate.
**      ENDCASE.
**
**      lv_total = lv_total + ls_agg-avg_rate.
**      IF lv_slot >= 4. EXIT. ENDIF.
**    ENDLOOP.
**
**    cs_rate-frt_total   = lv_total.
**    cs_rate-frt_curr    = mo_util->mv_group_curr.
**    cs_rate-landed_rate = cs_rate-final_basic + lv_total.
**    cs_rate-landed_curr = mo_util->mv_group_curr.
**  ENDMETHOD.
  ENDMETHOD.


  METHOD classify_material.
    READ TABLE mt_thresh ASSIGNING FIELD-SYMBOL(<t>)
      WITH TABLE KEY land1 = ms_sel_int-land1 gjahr = '0000'.
    IF sy-subrc <> 0.
      rv_cat = 'C'. RETURN.
    ENDIF.
    IF iv_ctry_value >= <t>-cat_a_from.
      rv_cat = 'A'.
    ELSEIF iv_ctry_value >= <t>-cat_b_from.
      rv_cat = 'B'.
    ELSE.
      rv_cat = 'C'.
    ENDIF.
  ENDMETHOD.


  METHOD constructor.
    ms_sel_int = is_sel.
    ms_sel     = is_sel.
    mo_util    = io_util.
    load_prio_config( ).
    load_thresh_config( ).
  ENDMETHOD.


  METHOD derive_basic_rate.
    rs_rate-gjahr         = ms_sel_int-gjahr.
    rs_rate-land1         = ms_sel_int-land1.
    rs_rate-matnr         = is_hist-matnr.
    rs_rate-werks         = is_hist-werks.
    rs_rate-valid_from    = ms_sel_int-valid_from.
    rs_rate-valid_to      = ms_sel_int-valid_to.
    rs_rate-matcat        = iv_matcat.
    rs_rate-hist_value    = is_hist-ctry_value.
    rs_rate-hist_avg_rate = is_hist-avg_rate.
    rs_rate-hist_curr     = is_hist-currency.
    rs_rate-base_uom      = is_hist-base_uom.
    rs_rate-appr_status   = 'D'.
    rs_rate-created_by    = sy-uname.
    rs_rate-created_on    = sy-datum.
    rs_rate-created_tm    = sy-uzeit.

    "(29.11.2026) only for a material NOT bought in the window but consumed (261): load_history sends nil quantity with the
    "moving average price. That price is the rate (source CMAP: no Info record / Contract / market rate, attach_freight adds no freight).
    "A bought material never has nil quantity with a price, so every other row takes the unchanged path below.
    IF is_hist-net_qty = 0 AND is_hist-avg_rate > 0.
      DATA lv_cmap_fx    TYPE p LENGTH 13 DECIMALS 6 VALUE 1.
      DATA lv_cmap_werks TYPE werks_d.
      IF is_hist-currency IS NOT INITIAL AND is_hist-currency <> mo_util->mv_group_curr.
        SELECT SINGLE t~werks FROM t001w AS t INNER JOIN t001k AS k ON k~bwkey = t~bwkey
          WHERE k~bukrs = @is_hist-bukrs INTO @lv_cmap_werks.
        lv_cmap_fx = mo_util->get_fx_factor( iv_from = is_hist-currency iv_to = mo_util->mv_group_curr iv_werks = lv_cmap_werks ).
      ENDIF.
      rs_rate-rate_src      = 'CMAP'.
      rs_rate-src_rate      = is_hist-avg_rate.
      rs_rate-src_curr      = is_hist-currency.
      rs_rate-src_cond      = 'MAP'.
      rs_rate-price_unit    = 1.
      TRY.
          rs_rate-derived_rate = is_hist-avg_rate * lv_cmap_fx.
        CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
          CLEAR rs_rate-derived_rate.
      ENDTRY.
      rs_rate-derived_curr  = mo_util->mv_group_curr.
      rs_rate-adj_type      = 'N'.
      rs_rate-adj_value     = 0.
      rs_rate-final_basic   = rs_rate-derived_rate.
      rs_rate-final_curr    = rs_rate-derived_curr.
      rs_rate-landed_rate   = rs_rate-final_basic.
      rs_rate-landed_curr   = rs_rate-derived_curr.
      RETURN.
    ENDIF.

    IF iv_matcat = 'A'.
      DATA(ls_mkt) = get_market_rate(
        iv_matnr = is_hist-matnr
        iv_gjahr = ms_sel_int-gjahr ).
      rs_rate-market_rate = ls_mkt-rate_pc.
      rs_rate-market_curr = mo_util->mv_group_curr.
    ENDIF.

    DATA(lt_src) = get_rate_sources(
      iv_matnr = is_hist-matnr
      iv_bukrs  = ms_sel_int-bukrs
      iv_werks = ' ' ).
    DATA(ls_sel) = select_rate_by_prio(
      iv_matcat  = iv_matcat
      it_sources = lt_src ).

    rs_rate-rate_src      = ls_sel-rate_src.
    rs_rate-src_rate      = ls_sel-rate.
    rs_rate-src_curr      = ls_sel-currency.
    rs_rate-src_cond      = ls_sel-cond_type.
    rs_rate-src_vendor    = ls_sel-vendor.
    rs_rate-src_validfrom = ls_sel-valid_from.
    rs_rate-price_unit    = ls_sel-price_unit.
    rs_rate-derived_rate  = ls_sel-rate_pc.
    rs_rate-derived_curr  = mo_util->mv_group_curr.
    rs_rate-adj_type      = 'N'.
    rs_rate-adj_value     = 0.
    rs_rate-final_basic   = rs_rate-derived_rate.
    rs_rate-final_curr    = rs_rate-derived_curr.
    rs_rate-landed_rate   = rs_rate-final_basic.
    rs_rate-landed_curr   = rs_rate-derived_curr.
  ENDMETHOD.


  METHOD get_freight_detail.
    DATA lv_total     TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_amt_inr   TYPE p LENGTH 15 DECIMALS 2.
    DATA lv_rowid     TYPE i.

    DATA lv_date_from TYPE dats.
    DATA lv_date_to   TYPE dats.
    lv_date_from = ms_sel_int-hist_from.
    lv_date_to   = ms_sel_int-hist_to.

    IF lv_date_from IS INITIAL.
      lv_date_to   = sy-datum.
      lv_date_from = sy-datum - 365.
    ENDIF.

    "Build valid plant range for country
    TYPES ty_r_werks TYPE RANGE OF werks_d.
    DATA lt_valid_werks TYPE ty_r_werks.
    DATA lt_excl_werks  TYPE ty_r_werks.
    DATA lv_land1_frt   TYPE land1.

    lt_excl_werks = VALUE #(
      ( sign = 'I' option = 'EQ' low = 'KOSM' )
      ( sign = 'I' option = 'EQ' low = 'HEMA' )
      ( sign = 'I' option = 'EQ' low = 'UN03' )
      ( sign = 'I' option = 'EQ' low = 'UN04' )
      ( sign = 'I' option = 'EQ' low = 'UN05' )
      ( sign = 'I' option = 'EQ' low = 'UN06' )
      ( sign = 'I' option = 'EQ' low = 'UN01' ) ).

    IF iv_werks IS NOT INITIAL.
      IF iv_werks NOT IN lt_excl_werks.
        APPEND VALUE #( sign = 'I' option = 'EQ'
                        low  = iv_werks ) TO lt_valid_werks.
        SELECT SINGLE land1 FROM t001w
          WHERE werks = @iv_werks
          INTO @lv_land1_frt.
      ENDIF.
    ELSE.
      lv_land1_frt = ms_sel_int-land1.
      SELECT pw~werks
        FROM t001w AS pw
        WHERE pw~land1 = @lv_land1_frt
        INTO TABLE @DATA(lt_ctry_werks).

      LOOP AT lt_ctry_werks INTO DATA(ls_ctw).
        IF ls_ctw-werks NOT IN lt_excl_werks.
          APPEND VALUE #( sign = 'I' option = 'EQ'
                          low  = ls_ctw-werks ) TO lt_valid_werks.
        ENDIF.
      ENDLOOP.
    ENDIF.

    CHECK lt_valid_werks IS NOT INITIAL.

    "Read actual freight — all condition types
    TYPES: BEGIN OF ty_frt_raw,
             condtype TYPE char4,
             werks    TYPE werks_d,
             purdoc   TYPE ebeln,
             currency TYPE waers,
             actamt   TYPE p LENGTH 13 DECIMALS 2,
             actqty   TYPE p LENGTH 13 DECIMALS 3,
           END OF ty_frt_raw.

    TYPES: BEGIN OF ty_frt_agg,
             condtype  TYPE char4,
             total_amt TYPE p LENGTH 15 DECIMALS 2,
             total_qty TYPE p LENGTH 13 DECIMALS 3,
             avg_rate  TYPE p LENGTH 13 DECIMALS 6,
             plant_cnt TYPE i,
             po_cnt    TYPE i,
           END OF ty_frt_agg.

    DATA lt_raw TYPE STANDARD TABLE OF ty_frt_raw.
    DATA ls_raw TYPE ty_frt_raw.
    DATA lt_agg TYPE HASHED TABLE OF ty_frt_agg
                     WITH UNIQUE KEY condtype.
    DATA ls_agg TYPE ty_frt_agg.

    SELECT
        condtype             AS condtype,
        werks                AS werks,
        purdoc               AS purdoc,
        currency             AS currency,
        actamt               AS actamt,
        actqty               AS actqty
      FROM zi_bud_freight_latest(
             p_date_from = @lv_date_from,
             p_date_to   = @lv_date_to )
      WHERE matnr = @iv_matnr
        AND werks IN @lt_valid_werks
      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.

    DELETE lt_raw WHERE actqty = 0.
    CHECK lt_raw IS NOT INITIAL.

    "Track unique plants and POs per condtype
    TYPES: BEGIN OF ty_uniq,
             condtype TYPE char4,
             werks    TYPE werks_d,
             purdoc   TYPE ebeln,
           END OF ty_uniq.
    DATA lt_uniq TYPE HASHED TABLE OF ty_uniq
                      WITH UNIQUE KEY condtype werks purdoc.

    LOOP AT lt_raw INTO ls_raw.
      lv_amt_inr = ls_raw-actamt *
        mo_util->get_fx_factor(
          iv_from  = ls_raw-currency
          iv_to    = mo_util->mv_group_curr
          iv_werks = ls_raw-werks ).

      READ TABLE lt_agg ASSIGNING FIELD-SYMBOL(<a>)
        WITH TABLE KEY condtype = ls_raw-condtype.
      IF sy-subrc = 0.
        <a>-total_amt = <a>-total_amt + lv_amt_inr.
        <a>-total_qty = <a>-total_qty + ls_raw-actqty.
      ELSE.
        INSERT VALUE #(
          condtype  = ls_raw-condtype
          total_amt = lv_amt_inr
          total_qty = ls_raw-actqty
          plant_cnt = 0
          po_cnt    = 0 ) INTO TABLE lt_agg.
      ENDIF.

      "Track unique plant per condtype
      TRY.
          INSERT VALUE #(
            condtype = ls_raw-condtype
            werks    = ls_raw-werks
            purdoc   = ls_raw-purdoc ) INTO TABLE lt_uniq.
        CATCH cx_sy_itab_duplicate_key.
      ENDTRY.
    ENDLOOP.

    "Count unique plants and POs per condtype
    LOOP AT lt_uniq INTO DATA(ls_uniq).
      READ TABLE lt_agg ASSIGNING <a>
        WITH TABLE KEY condtype = ls_uniq-condtype.
      IF sy-subrc = 0.
        <a>-plant_cnt = <a>-plant_cnt + 1.
        <a>-po_cnt    = <a>-po_cnt    + 1.
      ENDIF.
    ENDLOOP.

    "Build output — one row per condtype sorted by avg_rate desc
    LOOP AT lt_agg INTO ls_agg.
      IF ls_agg-total_qty > 0.
        ls_agg-avg_rate = ls_agg-total_amt / ls_agg-total_qty.
      ELSE.
        CONTINUE.
      ENDIF.
      lv_total = lv_total + ls_agg-avg_rate.

      lv_rowid = lv_rowid + 1.
      DATA ls_out TYPE zbom_s_frt_dtl.
      CLEAR ls_out.
      ls_out-rowid     = lv_rowid.
      ls_out-matnr     = iv_matnr.
      ls_out-land1     = lv_land1_frt.
      ls_out-condtype  = ls_agg-condtype.
      ls_out-total_amt = ls_agg-total_amt.
      ls_out-total_qty = ls_agg-total_qty.
      ls_out-avg_rate  = ls_agg-avg_rate.
      ls_out-currency  = mo_util->mv_group_curr.
      ls_out-plant_cnt = ls_agg-plant_cnt.
      ls_out-po_cnt    = ls_agg-po_cnt.
      APPEND ls_out TO rt_dtl.
    ENDLOOP.

    "Sort output by avg_rate descending
    SORT rt_dtl BY avg_rate DESCENDING.

    "Add summary row at end
    lv_rowid = lv_rowid + 1.
    CLEAR ls_out.
    ls_out-rowid    = lv_rowid.
    ls_out-matnr    = iv_matnr.
    ls_out-land1    = lv_land1_frt.
    ls_out-condtype = 'TOTAL'.
    ls_out-avg_rate = lv_total.
    ls_out-currency = mo_util->mv_group_curr.
    APPEND ls_out TO rt_dtl.
  ENDMETHOD.


  METHOD get_market_rate.
    TYPES: BEGIN OF ty_mkt,
             rate          TYPE p LENGTH 13 DECIMALS 6,
             currency      TYPE waers,
             ratelocal     TYPE p LENGTH 15 DECIMALS 2,
             localcurrency TYPE waers,
             conditionunit TYPE meins,
             validfrom     TYPE dats,
           END OF ty_mkt.
    DATA lt_mkt TYPE STANDARD TABLE OF ty_mkt.
    DATA ls_mkt TYPE ty_mkt.

    SELECT rate, currency, ratelocal, localcurrency, conditionunit, validfrom
      FROM zmm_mat_rate( p_cutoff_date = @sy-datum )
      WHERE material     = @iv_matnr
        AND recordsource = 'MARKT'
      ORDER BY validfrom DESCENDING
      INTO CORRESPONDING FIELDS OF TABLE @lt_mkt
      UP TO 1 ROWS.

    CHECK lt_mkt IS NOT INITIAL.
    ls_mkt = lt_mkt[ 1 ].

    rs_mkt-rate_src   = 'MARKT'.
    rs_mkt-cond_type  = 'MARKT'.
    rs_mkt-rate       = ls_mkt-rate.
    rs_mkt-currency   = ls_mkt-currency.
    rs_mkt-valid_from = ls_mkt-validfrom.
    IF ls_mkt-ratelocal IS NOT INITIAL AND ls_mkt-ratelocal <> 0.
      rs_mkt-rate_pc = ls_mkt-ratelocal.
    ELSE.
      rs_mkt-rate_pc = ls_mkt-rate *
        mo_util->get_fx_factor(
          iv_from = ls_mkt-currency
          iv_to   = mo_util->mv_group_curr
          iv_werks = 'UN13' ).
    ENDIF.
  ENDMETHOD.


  METHOD get_rate_by_source.
    CLEAR rs_out.
    DATA lv_fx TYPE p LENGTH 13 DECIMALS 6.

    CASE iv_source.

      WHEN 'CONTRACT'.
        "Material + Company Code level
        TYPES: BEGIN OF ty_cont,
                 material            TYPE matnr,
                 companycode         TYPE bukrs,
                 conditiontype       TYPE char4,
                 vendor              TYPE lifnr,
                 vendorname          TYPE char35,
                 validfrom           TYPE dats,
                 validto             TYPE dats,
                 rate                TYPE p LENGTH 15 DECIMALS 2,
                 currency            TYPE waers,
                 pricingunit         TYPE p LENGTH 5 DECIMALS 0,
                 conditionunit       TYPE meins,
                 materialdescription TYPE maktx,
               END OF ty_cont.
        DATA lt_cont TYPE STANDARD TABLE OF ty_cont.
        DATA ls_cont TYPE ty_cont.

        "(29.11.2026) the LATEST contract of company code + material, whatever the history window (was: only one starting
        "inside the window); no future-dated record; CSTB / CSTO never count. Read here only: the shared views are unchanged.
        SELECT c~material, c~companycode, c~conditiontype,
               c~vendor, c~vendorname,
               c~validfrom, c~validto,
               c~rate, c~currency, c~pricingunit, c~conditionunit,
               c~materialdescription
          FROM zmm_cont_rate AS c
          INNER JOIN ekko AS k ON k~ebeln = c~purchasedocument
          WHERE c~material    = @iv_matnr
            AND c~companycode = @iv_bukrs
            AND c~validfrom  <= @sy-datum
            AND c~rate        > 0
            AND k~ekorg <> 'CSTB' AND k~ekorg <> 'CSTO'
          ORDER BY c~validfrom DESCENDING, c~validto DESCENDING
          INTO CORRESPONDING FIELDS OF TABLE @lt_cont
          UP TO 1 ROWS.

        CHECK lt_cont IS NOT INITIAL.
        ls_cont = lt_cont[ 1 ].

        rs_out-rate_src   = 'CONTRACT'.
        rs_out-matnr      = iv_matnr.
        rs_out-bukrs      = iv_bukrs.
        rs_out-land1      = iv_land1.
        rs_out-vendor     = ls_cont-vendor.
        rs_out-vendname   = ls_cont-vendorname.
        rs_out-cond_type  = ls_cont-conditiontype.
        rs_out-valid_from = ls_cont-validfrom.
        rs_out-valid_to   = ls_cont-validto.
        rs_out-rate       = ls_cont-rate.
        rs_out-currency   = ls_cont-currency.
        rs_out-price_unit = ls_cont-pricingunit.
        rs_out-cond_unit  = ls_cont-conditionunit.

        "Resolve FX plant from company code
        DATA lv_fx_werks TYPE werks_d.
        SELECT SINGLE t~werks
          FROM t001w AS t
          INNER JOIN t001k AS k ON k~bwkey = t~bwkey
          WHERE k~bukrs = @iv_bukrs
          INTO @lv_fx_werks.

        lv_fx = mo_util->get_fx_factor(
          iv_from  = ls_cont-currency
          iv_to    = mo_util->mv_group_curr
          iv_werks = lv_fx_werks ).

        IF ls_cont-pricingunit > 1.
          rs_out-rate_pc = ls_cont-rate / ls_cont-pricingunit * lv_fx.
        ELSE.
          rs_out-rate_pc = ls_cont-rate * lv_fx.
        ENDIF.


      WHEN 'INFOREC'.
        "Material + Company Code level
        TYPES: BEGIN OF ty_info,
                 material      TYPE matnr,
                 companycode   TYPE bukrs,
                 conditiontype TYPE char4,
                 vendor        TYPE lifnr,
                 vendorname    TYPE char35,
                 inforecord    TYPE char18,
                 validfrom     TYPE dats,
                 validto       TYPE dats,
                 rate          TYPE p LENGTH 15 DECIMALS 2,
                 currency      TYPE waers,
                 pricingunit   TYPE p LENGTH 5 DECIMALS 0,
                 conditionunit TYPE meins,
               END OF ty_info.
        DATA lt_info TYPE STANDARD TABLE OF ty_info.
        DATA ls_info TYPE ty_info.

        "(29.11.2026) the LATEST Info record of company code + material, whatever the history window (was: only one starting
        "inside the window); no future-dated record (9999...); CSTB / CSTO never count. Read here only: the shared views are unchanged.
        SELECT material, companycode, conditiontype,
               vendor, vendorname, inforecord,
               validfrom, validto,
               rate, currency, per AS pricingunit, uom AS conditionunit
          FROM zmm_info_rate_base
          WHERE material    = @iv_matnr
            AND companycode = @iv_bukrs
            AND validfrom  <= @sy-datum
            AND rate        > 0
            AND purchorg <> 'CSTB' AND purchorg <> 'CSTO'
          ORDER BY validfrom DESCENDING, validto DESCENDING
          INTO CORRESPONDING FIELDS OF TABLE @lt_info
          UP TO 1 ROWS.

        CHECK lt_info IS NOT INITIAL.
        ls_info = lt_info[ 1 ].

        rs_out-rate_src   = 'INFOREC'.
        rs_out-matnr      = iv_matnr.
        rs_out-bukrs      = iv_bukrs.
        rs_out-land1      = iv_land1.
        rs_out-vendor     = ls_info-vendor.
        rs_out-vendname   = ls_info-vendorname.
        rs_out-cond_type  = ls_info-conditiontype.
        rs_out-valid_from = ls_info-validfrom.
        rs_out-valid_to   = ls_info-validto.
        rs_out-rate       = ls_info-rate.
        rs_out-currency   = ls_info-currency.
        rs_out-price_unit = ls_info-pricingunit.
        rs_out-cond_unit  = ls_info-conditionunit.

        "Resolve FX plant from company code
        CLEAR lv_fx_werks.
        SELECT SINGLE t~werks
          FROM t001w AS t
          INNER JOIN t001k AS k ON k~bwkey = t~bwkey
          WHERE k~bukrs = @iv_bukrs
          INTO @lv_fx_werks.

        lv_fx = mo_util->get_fx_factor(
          iv_from  = ls_info-currency
          iv_to    = mo_util->mv_group_curr
          iv_werks = lv_fx_werks ).

        IF ls_info-pricingunit > 1.
          rs_out-rate_pc = ls_info-rate / ls_info-pricingunit * lv_fx.
        ELSE.
          rs_out-rate_pc = ls_info-rate * lv_fx.
        ENDIF.


      WHEN 'BASEPRICE'.
        "Material + Country level — no company code filter
        TYPES: BEGIN OF ty_base,
                 material         TYPE matnr,
                 companycode      TYPE bukrs,
                 country          TYPE land1,
                 baseunit         TYPE meins,
                 localcurrency    TYPE waers,
                 wtdavgpricelocal TYPE p LENGTH 16 DECIMALS 6,
                 wtdavgpricegroup TYPE p LENGTH 16 DECIMALS 6,
               END OF ty_base.
        DATA ls_base TYPE ty_base.

        SELECT SINGLE
            material, companycode, country,
            baseunit, localcurrency,
            wtdavgpricelocal, wtdavgpricegroup
          FROM zi_basprc_matl(
                 p_date_from = @ms_sel_int-hist_from,
                 p_date_to   = @ms_sel_int-hist_to )
          WHERE material = @iv_matnr
            AND country  = @iv_land1              "Country key — not company code
          INTO @ls_base.

        CHECK sy-subrc = 0.

        rs_out-rate_src   = 'BASEPRICE'.
        rs_out-matnr      = iv_matnr.
        rs_out-bukrs      = ls_base-companycode.
        rs_out-land1      = iv_land1.
        rs_out-cond_type  = 'WTDAVG'.
        rs_out-valid_from = ms_sel_int-hist_from.
        rs_out-valid_to   = ms_sel_int-hist_to.
        rs_out-cond_unit  = ls_base-baseunit.
        rs_out-price_unit = 1.
        rs_out-rate       = ls_base-wtdavgpricelocal.
        rs_out-currency   = ls_base-localcurrency.

        "WtdAvgPriceGroup is already converted via WKURS in CDS
        "ZI_BASPRC_ITEM uses wkurs * BaseValueC → ValueLocal
        "ZI_BASPRC_ITEM_GRP converts local → INR via currency_conversion
        "So rate_pc is taken directly — no additional FX call needed
        rs_out-rate_pc = ls_base-wtdavgpricegroup.

*        rs_out-rate_src   = 'BASEPRICE'.
*        rs_out-matnr      = iv_matnr.
*        rs_out-bukrs      = ls_base-companycode.  "take from result
*        rs_out-land1      = iv_land1.
*        rs_out-cond_type  = 'WTDAVG'.
*        rs_out-valid_from = ms_sel_int-hist_from.
*        rs_out-valid_to   = ms_sel_int-hist_to.
*        rs_out-cond_unit  = ls_base-baseunit.
*        rs_out-price_unit = 1.
*        rs_out-rate       = ls_base-wtdavgpricelocal.
*        rs_out-currency   = ls_base-localcurrency.
*
*        "Convert local currency to group currency
*        CLEAR lv_fx_werks.
*        SELECT SINGLE t~werks
*          FROM t001w AS t
*          INNER JOIN t001k AS k ON k~bwkey = t~bwkey
*          WHERE k~bukrs = @ls_base-companycode
*          INTO @lv_fx_werks.
*
*        lv_fx = mo_util->get_fx_factor(
*          iv_from  = ls_base-localcurrency
*          iv_to    = mo_util->mv_group_curr
*          iv_werks = lv_fx_werks ).
*
*        rs_out-rate_pc = ls_base-wtdavgpricelocal * lv_fx.

    ENDCASE.
  ENDMETHOD.


  METHOD get_rate_sources.
    DATA ls_out      TYPE zbom_s_bud_ratesrc.
    DATA lv_rowid    TYPE i.
    DATA lv_rate_grp TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_fx_werks TYPE werks_d.

    TYPES: BEGIN OF ty_mrate,
             rate_src      TYPE char10,
             matnr         TYPE matnr,
             werks         TYPE werks_d,
             companycode   TYPE bukrs,
             purchorg      TYPE ekorg,
             vendor        TYPE lifnr,
             vendname      TYPE char35,
             inforecord    TYPE char18,
             cond_type     TYPE char4,
             valid_from    TYPE dats,
             valid_to      TYPE dats,
             rate          TYPE p LENGTH 13 DECIMALS 6,
             currency      TYPE waers,
             price_unit    TYPE p LENGTH 5 DECIMALS 0,
             cond_unit     TYPE meins,
             matdesc       TYPE maktx,
             localcurrency TYPE waers,
             ratelocal     TYPE p LENGTH 15 DECIMALS 2,
           END OF ty_mrate.

    TYPES: BEGIN OF ty_latest,
             rate_src   TYPE char10,
             valid_from TYPE dats,
           END OF ty_latest.

    DATA lt_raw     TYPE STANDARD TABLE OF ty_mrate.
    DATA lt_latest  TYPE HASHED TABLE OF ty_latest
                         WITH UNIQUE KEY rate_src.
    DATA lt_deduped TYPE STANDARD TABLE OF ty_mrate.
    DATA ls_r       TYPE ty_mrate.
    DATA ls_latest  TYPE ty_latest.

    "Excluded plants
    TYPES ty_r_werks TYPE RANGE OF werks_d.
    DATA lt_excl_werks TYPE ty_r_werks.
    lt_excl_werks = VALUE #(
      ( sign = 'I' option = 'EQ' low = 'KOSM' )
      ( sign = 'I' option = 'EQ' low = 'HEMA' )
      ( sign = 'I' option = 'EQ' low = 'UN03' )
      ( sign = 'I' option = 'EQ' low = 'UN04' )
      ( sign = 'I' option = 'EQ' low = 'UN05' )
      ( sign = 'I' option = 'EQ' low = 'UN06' )
      ( sign = 'I' option = 'EQ' low = 'UN01' ) ).

    "Excluded purchase orgs
    TYPES ty_r_ekorg TYPE RANGE OF ekorg.
    DATA lt_excl_ekorg TYPE ty_r_ekorg.
    lt_excl_ekorg = VALUE #(
      ( sign = 'I' option = 'EQ' low = 'CSTB' )
      ( sign = 'I' option = 'EQ' low = 'CSTO' ) ).

    "═══════════════════════════════════════════════════
    "STEP 1: Rate lookup — material + company code
    "        No plant filter — company code level
    "═══════════════════════════════════════════════════
    SELECT
        recordsource        AS rate_src,
        material            AS matnr,
        plant               AS werks,
        companycode,
        purchorg,
        vendor,
        vendorname          AS vendname,
        inforecord,
        conditiontype       AS cond_type,
        validfrom           AS valid_from,
        validto             AS valid_to,
        rate,
        currency,
        pricingunit         AS price_unit,
        conditionunit       AS cond_unit,
        materialdescription AS matdesc,
        localcurrency,
        ratelocal
      FROM zmm_mat_rate( p_cutoff_date = @sy-datum )
      WHERE material    = @iv_matnr
        AND companycode = @iv_bukrs
      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.

    "Filter expired rows — MBEW and CONSUMP exempt
    "They have ValidTo = ValidFrom so must always be included
    DELETE lt_raw WHERE valid_to  < sy-datum
                    AND rate_src <> 'MBEW'
                    AND rate_src <> 'CONSUMP'.

    "Exclude blacklisted plants
    DELETE lt_raw WHERE werks IN lt_excl_werks.

    "Exclude blacklisted purchase orgs
    "MBEW and CONSUMP have blank purchorg so they pass through unaffected
    DELETE lt_raw WHERE purchorg IN lt_excl_ekorg.

    "═══════════════════════════════════════════════════
    "STEP 2: Deduplicate — latest ValidFrom per source
    "        CONTRACT/INFOREC: latest condition start
    "        MBEW:    latest valuation period
    "        CONSUMP: latest consumption period
    "        MARKT:   latest rate date
    "═══════════════════════════════════════════════════
    LOOP AT lt_raw INTO ls_r.
      READ TABLE lt_latest ASSIGNING FIELD-SYMBOL(<lx>)
        WITH TABLE KEY rate_src = ls_r-rate_src.
      IF sy-subrc = 0.
        IF ls_r-valid_from > <lx>-valid_from.
          <lx>-valid_from = ls_r-valid_from.
        ENDIF.
      ELSE.
        INSERT VALUE #(
          rate_src   = ls_r-rate_src
          valid_from = ls_r-valid_from ) INTO TABLE lt_latest.
      ENDIF.
    ENDLOOP.

    LOOP AT lt_latest INTO ls_latest.
      READ TABLE lt_raw INTO ls_r
        WITH KEY rate_src   = ls_latest-rate_src
                 valid_from = ls_latest-valid_from.
      IF sy-subrc = 0.
        APPEND ls_r TO lt_deduped.
      ENDIF.
    ENDLOOP.

    "═══════════════════════════════════════════════════
    "STEP 3: Freight — material level, all plants average
    "        Only executed if iv_werks is provided
    "═══════════════════════════════════════════════════
    TYPES: BEGIN OF ty_frt,
             cond_type TYPE char4,
             rate      TYPE p LENGTH 13 DECIMALS 6,
             currency  TYPE waers,
           END OF ty_frt.

    TYPES: BEGIN OF ty_frt_raw,
             condtype TYPE char4,
             werks    TYPE werks_d,
             purdoc   TYPE ebeln,
             purline  TYPE ebelp,
             podate   TYPE dats,
             baseunit TYPE meins,
             currency TYPE waers,
             actamt   TYPE p LENGTH 13 DECIMALS 2,
             actqty   TYPE p LENGTH 13 DECIMALS 3,
             stdamt   TYPE p LENGTH 13 DECIMALS 2,
             stdqty   TYPE p LENGTH 13 DECIMALS 3,
           END OF ty_frt_raw.

    TYPES: BEGIN OF ty_frt_agg,
             cond_type  TYPE char4,
             total_rate TYPE p LENGTH 13 DECIMALS 6,
             plant_cnt  TYPE i,
             avg_rate   TYPE p LENGTH 13 DECIMALS 6,
           END OF ty_frt_agg.

    DATA lt_frt     TYPE STANDARD TABLE OF ty_frt.
    DATA ls_frt     TYPE ty_frt.
    DATA lt_frt_raw TYPE STANDARD TABLE OF ty_frt_raw.
    DATA ls_frt_raw TYPE ty_frt_raw.
    DATA lt_frt_agg TYPE HASHED TABLE OF ty_frt_agg
                         WITH UNIQUE KEY cond_type.
    DATA ls_frt_agg TYPE ty_frt_agg.
    DATA lv_frt_total TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_frt_rate  TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_frt_inr   TYPE p LENGTH 13 DECIMALS 6.
    DATA lv_last_key  TYPE string.
    DATA lt_frt_dedup TYPE STANDARD TABLE OF ty_frt_raw.
    DATA lv_date_from TYPE dats.
    DATA lv_date_to   TYPE dats.

    IF iv_werks IS NOT INITIAL.
      lv_date_to   = sy-datum.
      lv_date_from = sy-datum - 365.

      "Read freight across all plants for this material
      SELECT condtype, werks, purdoc, purline, podate,
             baseunit, currency,
             actamt, actqty, stdamt, stdqty
        FROM zi_bud_freight_latest(
               p_date_from = @lv_date_from,
               p_date_to   = @lv_date_to )
        WHERE matnr = @iv_matnr
        INTO CORRESPONDING FIELDS OF TABLE @lt_frt_raw.

      "Per plant: keep latest PO per condition type
      SORT lt_frt_raw BY condtype werks podate DESCENDING.
      CLEAR lv_last_key.
      LOOP AT lt_frt_raw ASSIGNING FIELD-SYMBOL(<fr>).
        DATA(lv_key) = |{ <fr>-condtype }{ <fr>-werks }|.
        IF lv_key <> lv_last_key.
          APPEND <fr> TO lt_frt_dedup.
          lv_last_key = lv_key.
        ENDIF.
      ENDLOOP.

      "Aggregate rate per piece per condition type across all plants
      LOOP AT lt_frt_dedup INTO ls_frt_raw.
        CLEAR: lv_frt_rate, lv_frt_inr.
        IF ls_frt_raw-actqty <> 0.
          lv_frt_rate = ls_frt_raw-actamt / ls_frt_raw-actqty.
        ELSEIF ls_frt_raw-stdqty <> 0.
          lv_frt_rate = ls_frt_raw-stdamt / ls_frt_raw-stdqty.
        ELSE.
          CONTINUE.
        ENDIF.

        lv_frt_inr = lv_frt_rate *
          mo_util->get_fx_factor(
            iv_from  = ls_frt_raw-currency
            iv_to    = mo_util->mv_group_curr
            iv_werks = ls_frt_raw-werks ).

        READ TABLE lt_frt_agg ASSIGNING FIELD-SYMBOL(<fa>)
          WITH TABLE KEY cond_type = ls_frt_raw-condtype.
        IF sy-subrc = 0.
          <fa>-total_rate = <fa>-total_rate + lv_frt_inr.
          <fa>-plant_cnt  = <fa>-plant_cnt  + 1.
        ELSE.
          INSERT VALUE #(
            cond_type  = ls_frt_raw-condtype
            total_rate = lv_frt_inr
            plant_cnt  = 1 ) INTO TABLE lt_frt_agg.
        ENDIF.
      ENDLOOP.

      "Compute average and build freight output list
      DATA lv_frt_slot TYPE i.
      LOOP AT lt_frt_agg INTO ls_frt_agg.
        IF ls_frt_agg-plant_cnt > 0.
          ls_frt_agg-avg_rate = ls_frt_agg-total_rate / ls_frt_agg-plant_cnt.
        ENDIF.
        CLEAR ls_frt.
        ls_frt-cond_type = ls_frt_agg-cond_type.
        ls_frt-rate      = ls_frt_agg-avg_rate.
        ls_frt-currency  = mo_util->mv_group_curr.
        lv_frt_total     = lv_frt_total + ls_frt_agg-avg_rate.
        APPEND ls_frt TO lt_frt.
      ENDLOOP.
    ENDIF.

    "═══════════════════════════════════════════════════
    "STEP 4: Build output — one row per rate source
    "        FX resolved via plant from rate row or
    "        first plant under company code if no plant
    "═══════════════════════════════════════════════════
    LOOP AT lt_deduped INTO ls_r.
      lv_rowid = lv_rowid + 1.
      CLEAR: ls_out, lv_rate_grp, lv_fx_werks.

      ls_out-rowid      = lv_rowid.
      ls_out-matnr      = ls_r-matnr.
      ls_out-werks      = iv_werks.
      ls_out-bukrs      = iv_bukrs.
      ls_out-land1      = ms_sel_int-land1.
      ls_out-rate_src   = ls_r-rate_src.
      ls_out-cond_type  = ls_r-cond_type.
      ls_out-vendor     = ls_r-vendor.
      ls_out-vendname   = ls_r-vendname.
      ls_out-valid_from = ls_r-valid_from.
      ls_out-valid_to   = ls_r-valid_to.
      ls_out-rate       = ls_r-rate.
      ls_out-currency   = ls_r-currency.
      ls_out-price_unit = ls_r-price_unit.
      ls_out-cond_unit  = ls_r-cond_unit.
      ls_out-local_curr = ls_r-localcurrency.
      ls_out-rate_local = ls_r-ratelocal.

      "Resolve plant for FX conversion
      "Priority: input plant → rate row's plant → first plant of company code
      IF iv_werks IS NOT INITIAL.
        lv_fx_werks = iv_werks.
      ELSEIF ls_r-werks IS NOT INITIAL.
        lv_fx_werks = ls_r-werks.
      ELSE.
        SELECT SINGLE t~werks
          FROM t001w AS t
          INNER JOIN t001k AS k ON k~bwkey = t~bwkey
          WHERE k~bukrs = @iv_bukrs
          INTO @lv_fx_werks.
      ENDIF.

      "Convert to group currency
      IF ls_r-ratelocal IS NOT INITIAL AND ls_r-ratelocal <> 0.
        IF ls_r-localcurrency = mo_util->mv_group_curr.
          lv_rate_grp = ls_r-ratelocal.
        ELSE.
          lv_rate_grp = ls_r-ratelocal *
            mo_util->get_fx_factor(
              iv_from  = ls_r-localcurrency
              iv_to    = mo_util->mv_group_curr
              iv_werks = lv_fx_werks ).
        ENDIF.
      ELSE.
        lv_rate_grp = ls_r-rate *
          mo_util->get_fx_factor(
            iv_from  = ls_r-currency
            iv_to    = mo_util->mv_group_curr
            iv_werks = lv_fx_werks ).
      ENDIF.

      IF ls_r-price_unit > 1.
        ls_out-rate_pc = lv_rate_grp / ls_r-price_unit.
      ELSE.
        ls_out-rate_pc = lv_rate_grp.
      ENDIF.

      "Freight: MARKT already includes freight — skip
      "Freight only applied when iv_werks was provided
      IF ls_r-rate_src <> 'MARKT' AND iv_werks IS NOT INITIAL.
        ls_out-frt_total   = lv_frt_total.
        ls_out-landed_rate = ls_out-rate_pc + lv_frt_total.
      ELSE.
        ls_out-frt_total   = 0.
        ls_out-landed_rate = ls_out-rate_pc.
      ENDIF.

      APPEND ls_out TO rt_src.
    ENDLOOP.

    "═══════════════════════════════════════════════════
    "STEP 5: Freight breakdown rows for UI display
    "        One row per condition type showing avg rate
    "═══════════════════════════════════════════════════
    DATA lv_frt_rowid TYPE i.
    lv_frt_rowid = lv_rowid.
    LOOP AT lt_frt INTO ls_frt.
      lv_frt_rowid = lv_frt_rowid + 1.
      CLEAR ls_out.
      ls_out-rowid     = lv_frt_rowid.
      ls_out-matnr     = iv_matnr.
      ls_out-werks     = iv_werks.
      ls_out-bukrs     = iv_bukrs.
      ls_out-land1     = ms_sel_int-land1.
      ls_out-rate_src  = 'FREIGHT'.
      ls_out-cond_type = ls_frt-cond_type.
      ls_out-rate_pc   = ls_frt-rate.
      ls_out-currency  = ls_frt-currency.
      ls_out-frt_total = ls_frt-rate.
      APPEND ls_out TO rt_src.
    ENDLOOP.


*METHOD get_rate_sources.
*  DATA ls_out      TYPE zbom_s_bud_ratesrc.
*  DATA lv_rowid    TYPE i.
*  DATA lv_rate_grp TYPE p LENGTH 13 DECIMALS 6.
*
*  TYPES: BEGIN OF ty_mrate,
*           rate_src      TYPE char10,
*           matnr         TYPE matnr,
*           werks         TYPE werks_d,
*           companycode   TYPE bukrs,
*           purchorg      TYPE ekorg,
*           vendor        TYPE lifnr,
*           vendname      TYPE char35,
*           inforecord    TYPE char18,
*           cond_type     TYPE char4,
*           valid_from    TYPE dats,
*           valid_to      TYPE dats,
*           rate          TYPE p LENGTH 13 DECIMALS 6,
*           currency      TYPE waers,
*           price_unit    TYPE p LENGTH 5 DECIMALS 0,
*           cond_unit     TYPE meins,
*           matdesc       TYPE maktx,
*           localcurrency TYPE waers,
*           ratelocal     TYPE p LENGTH 15 DECIMALS 2,
*         END OF ty_mrate.
*
*  TYPES: BEGIN OF ty_latest,
*           rate_src   TYPE char10,
*           valid_from TYPE dats,
*         END OF ty_latest.
*
*  DATA lt_raw     TYPE STANDARD TABLE OF ty_mrate.
*  DATA lt_latest  TYPE HASHED TABLE OF ty_latest
*                       WITH UNIQUE KEY rate_src.
*  DATA lt_deduped TYPE STANDARD TABLE OF ty_mrate.
*  DATA ls_r       TYPE ty_mrate.
*  DATA ls_latest  TYPE ty_latest.
*
*  "Excluded plants — never considered for rate data
*  TYPES ty_r_werks TYPE RANGE OF werks_d.
*  DATA lt_excl_werks TYPE ty_r_werks.
*  lt_excl_werks = VALUE #(
*    ( sign = 'E' option = 'EQ' low = 'KOSM' )
*    ( sign = 'E' option = 'EQ' low = 'HEMA' )
*    ( sign = 'E' option = 'EQ' low = 'UN03' )
*    ( sign = 'E' option = 'EQ' low = 'UN04' )
*    ( sign = 'E' option = 'EQ' low = 'UN05' )
*    ( sign = 'E' option = 'EQ' low = 'UN06' )
*    ( sign = 'E' option = 'EQ' low = 'UN01' ) ).
*
*  "Excluded purchase orgs — never considered for rate data
*  TYPES ty_r_ekorg TYPE RANGE OF ekorg.
*  DATA lt_excl_ekorg TYPE ty_r_ekorg.
*  lt_excl_ekorg = VALUE #(
*    ( sign = 'E' option = 'EQ' low = 'CSTB' )
*    ( sign = 'E' option = 'EQ' low = 'CSTO' ) ).
*
*  "═══════════════════════════════════════════════════
*  "STEP 1: Rate lookup — material + company code
*  "        Exclude plants and purchase orgs upfront
*  "═══════════════════════════════════════════════════
*  SELECT
*      recordsource        AS rate_src,
*      material            AS matnr,
*      plant               AS werks,
*      companycode,
*      purchorg,
*      vendor,
*      vendorname          AS vendname,
*      inforecord,
*      conditiontype       AS cond_type,
*      validfrom           AS valid_from,
*      validto             AS valid_to,
*      rate,
*      currency,
*      pricingunit         AS price_unit,
*      conditionunit       AS cond_unit,
*      materialdescription AS matdesc,
*      localcurrency,
*      ratelocal
*    FROM zmm_mat_rate( p_cutoff_date = @sy-datum )
*    WHERE material    = @iv_matnr
*      AND companycode = @iv_bukrs
*    INTO CORRESPONDING FIELDS OF TABLE @lt_raw.
*
*  "Filter expired rows — only for time-bound sources
*  "MBEW and CONSUMP have ValidTo = ValidFrom (single date, not a range)
*  "They should always be included regardless of date
*  DELETE lt_raw WHERE valid_to < sy-datum
*                  AND rate_src <> 'MBEW'
*                  AND rate_src <> 'CONSUMP'.
*
*  "Exclude blacklisted plants
*  DELETE lt_raw WHERE werks IN lt_excl_werks.
*
*  "Exclude blacklisted purchase orgs
*  DELETE lt_raw WHERE purchorg IN lt_excl_ekorg.
*
*  "═══════════════════════════════════════════════════
*  "STEP 2: Deduplicate — latest ValidFrom per source
*  "        For MBEW and CONSUMP this ensures we always
*  "        pick the most recent valuation / consumption
*  "        rate even if multiple dates exist
*  "═══════════════════════════════════════════════════
*  LOOP AT lt_raw INTO ls_r.
*    READ TABLE lt_latest ASSIGNING FIELD-SYMBOL(<lx>)
*      WITH TABLE KEY rate_src = ls_r-rate_src.
*    IF sy-subrc = 0.
*      IF ls_r-valid_from > <lx>-valid_from.
*        <lx>-valid_from = ls_r-valid_from.
*      ENDIF.
*    ELSE.
*      INSERT VALUE #(
*        rate_src   = ls_r-rate_src
*        valid_from = ls_r-valid_from ) INTO TABLE lt_latest.
*    ENDIF.
*  ENDLOOP.
*
*  "Keep only the row with the latest ValidFrom per source
*  "For MBEW: latest posting period
*  "For CONSUMP: latest consumption period (driven by p_cutoff_date)
*  "For CONTRACT/INFOREC: latest condition validity start
*  LOOP AT lt_latest INTO ls_latest.
*    READ TABLE lt_raw INTO ls_r
*      WITH KEY rate_src   = ls_latest-rate_src
*               valid_from = ls_latest-valid_from.
*    IF sy-subrc = 0.
*      APPEND ls_r TO lt_deduped.
*    ENDIF.
*  ENDLOOP.
*
*  "═══════════════════════════════════════════════════
*  "STEP 3: Freight — material + plant level
*  "═══════════════════════════════════════════════════
*  TYPES: BEGIN OF ty_frt,
*           cond_type TYPE char4,
*           rate      TYPE p LENGTH 13 DECIMALS 6,
*           currency  TYPE waers,
*         END OF ty_frt.
*  DATA lt_frt       TYPE STANDARD TABLE OF ty_frt.
*  DATA ls_frt       TYPE ty_frt.
*  DATA lv_frt_total TYPE p LENGTH 13 DECIMALS 6.
*
*  IF iv_werks IS NOT INITIAL.
*    TYPES: BEGIN OF ty_frt_raw,
*             condtype TYPE char4,
*             podate   TYPE dats,
*             currency TYPE waers,
*             actamt   TYPE p LENGTH 13 DECIMALS 2,
*             actqty   TYPE p LENGTH 13 DECIMALS 3,
*             stdamt   TYPE p LENGTH 13 DECIMALS 2,
*             stdqty   TYPE p LENGTH 13 DECIMALS 3,
*           END OF ty_frt_raw.
*    DATA lt_frt_raw   TYPE STANDARD TABLE OF ty_frt_raw.
*    DATA ls_frt_raw   TYPE ty_frt_raw.
*    DATA lv_date_from TYPE dats.
*    DATA lv_date_to   TYPE dats.
*    DATA lv_frt_rate  TYPE p LENGTH 13 DECIMALS 6.
*
*    lv_date_to   = sy-datum.
*    lv_date_from = sy-datum - 365.
*
*    SELECT condtype, podate, currency,
*           actamt, actqty, stdamt, stdqty
*      FROM zi_bud_freight_latest(
*             p_date_from = @lv_date_from,
*             p_date_to   = @lv_date_to )
*      WHERE matnr = @iv_matnr
*        AND werks = @iv_werks
*      INTO CORRESPONDING FIELDS OF TABLE @lt_frt_raw.
*
*    SORT lt_frt_raw BY condtype podate DESCENDING.
*    DELETE ADJACENT DUPLICATES FROM lt_frt_raw COMPARING condtype.
*
*    LOOP AT lt_frt_raw INTO ls_frt_raw.
*      CLEAR: lv_frt_rate, ls_frt.
*      IF ls_frt_raw-actqty <> 0.
*        lv_frt_rate = ls_frt_raw-actamt / ls_frt_raw-actqty.
*      ELSEIF ls_frt_raw-stdqty <> 0.
*        lv_frt_rate = ls_frt_raw-stdamt / ls_frt_raw-stdqty.
*      ELSE.
*        CONTINUE.
*      ENDIF.
*
*      ls_frt-cond_type = ls_frt_raw-condtype.
*      ls_frt-rate      = lv_frt_rate *
*        mo_util->get_fx_factor(
*          iv_from  = ls_frt_raw-currency
*          iv_to    = mo_util->mv_group_curr
*          iv_werks = iv_werks ).
*      ls_frt-currency  = mo_util->mv_group_curr.
*      lv_frt_total     = lv_frt_total + ls_frt-rate.
*      APPEND ls_frt TO lt_frt.
*    ENDLOOP.
*  ENDIF.
*
*  "═══════════════════════════════════════════════════
*  "STEP 4: Build output — one row per rate source
*  "═══════════════════════════════════════════════════
*  LOOP AT lt_deduped INTO ls_r.
*    lv_rowid = lv_rowid + 1.
*    CLEAR: ls_out, lv_rate_grp.
*
*    ls_out-rowid      = lv_rowid.
*    ls_out-matnr      = ls_r-matnr.
*    ls_out-werks      = iv_werks.
*    ls_out-bukrs      = iv_bukrs.
*    ls_out-land1      = ms_sel_int-land1.
*    ls_out-rate_src   = ls_r-rate_src.
*    ls_out-cond_type  = ls_r-cond_type.
*    ls_out-vendor     = ls_r-vendor.
*    ls_out-vendname   = ls_r-vendname.
*    ls_out-valid_from = ls_r-valid_from.
*    ls_out-valid_to   = ls_r-valid_to.
*    ls_out-rate       = ls_r-rate.
*    ls_out-currency   = ls_r-currency.
*    ls_out-price_unit = ls_r-price_unit.
*    ls_out-cond_unit  = ls_r-cond_unit.
*    ls_out-local_curr = ls_r-localcurrency.
*    ls_out-rate_local = ls_r-ratelocal.
*
*    "Convert to group currency
*    IF ls_r-ratelocal IS NOT INITIAL AND ls_r-ratelocal <> 0.
*      IF ls_r-localcurrency = mo_util->mv_group_curr.
*        lv_rate_grp = ls_r-ratelocal.
*      ELSE.
*        lv_rate_grp = ls_r-ratelocal *
*          mo_util->get_fx_factor(
*            iv_from  = ls_r-localcurrency
*            iv_to    = mo_util->mv_group_curr
*            iv_werks = iv_werks ).
*      ENDIF.
*    ELSE.
*      lv_rate_grp = ls_r-rate *
*        mo_util->get_fx_factor(
*          iv_from  = ls_r-currency
*          iv_to    = mo_util->mv_group_curr
*          iv_werks = iv_werks ).
*    ENDIF.
*
*    IF ls_r-price_unit > 1.
*      ls_out-rate_pc = lv_rate_grp / ls_r-price_unit.
*    ELSE.
*      ls_out-rate_pc = lv_rate_grp.
*    ENDIF.
*
*    "Freight: MARKT already includes freight — skip for MARKT
*    IF ls_r-rate_src <> 'MARKT' AND iv_werks IS NOT INITIAL.
*      ls_out-frt_total   = lv_frt_total.
*      ls_out-landed_rate = ls_out-rate_pc + lv_frt_total.
*    ELSE.
*      ls_out-frt_total   = 0.
*      ls_out-landed_rate = ls_out-rate_pc.
*    ENDIF.
*
*    APPEND ls_out TO rt_src.
*  ENDLOOP.
*
*  "═══════════════════════════════════════════════════
*  "STEP 5: Freight breakdown rows for UI display
*  "═══════════════════════════════════════════════════
*  DATA lv_frt_rowid TYPE i.
*  lv_frt_rowid = lv_rowid.
*  LOOP AT lt_frt INTO ls_frt.
*    lv_frt_rowid = lv_frt_rowid + 1.
*    CLEAR ls_out.
*    ls_out-rowid     = lv_frt_rowid.
*    ls_out-matnr     = iv_matnr.
*    ls_out-werks     = iv_werks.
*    ls_out-bukrs     = iv_bukrs.
*    ls_out-land1     = ms_sel_int-land1.
*    ls_out-rate_src  = 'FREIGHT'.
*    ls_out-cond_type = ls_frt-cond_type.
*    ls_out-rate_pc   = ls_frt-rate.
*    ls_out-currency  = ls_frt-currency.
*    ls_out-frt_total = ls_frt-rate.
*    APPEND ls_out TO rt_src.
*  ENDLOOP.
*ENDMETHOD.
*
*
*
**METHOD get_rate_sources.
**  DATA ls_out      TYPE zbom_s_bud_ratesrc.
**  DATA lv_rowid    TYPE i.
**  DATA lv_rate_grp TYPE p LENGTH 13 DECIMALS 6.
**
**  TYPES: BEGIN OF ty_mrate,
**           rate_src      TYPE char10,
**           matnr         TYPE matnr,
**           werks         TYPE werks_d,
**           companycode   TYPE bukrs,
**           vendor        TYPE lifnr,
**           vendname      TYPE char35,
**           inforecord    TYPE char18,
**           cond_type     TYPE char4,
**           valid_from    TYPE dats,
**           valid_to      TYPE dats,
**           rate          TYPE p LENGTH 13 DECIMALS 6,
**           currency      TYPE waers,
**           price_unit    TYPE p LENGTH 5 DECIMALS 0,
**           cond_unit     TYPE meins,
**           matdesc       TYPE maktx,
**           localcurrency TYPE waers,
**           ratelocal     TYPE p LENGTH 15 DECIMALS 2,
**         END OF ty_mrate.
**
**  TYPES: BEGIN OF ty_latest,
**           rate_src   TYPE char10,
**           valid_from TYPE dats,
**         END OF ty_latest.
**
**  DATA lt_raw     TYPE STANDARD TABLE OF ty_mrate.
**  DATA lt_latest  TYPE HASHED TABLE OF ty_latest
**                       WITH UNIQUE KEY rate_src.
**  DATA lt_deduped TYPE STANDARD TABLE OF ty_mrate.
**  DATA ls_r       TYPE ty_mrate.
**  DATA ls_latest  TYPE ty_latest.
**
**  "═══════════════════════════════════════════════════
**  "STEP 1: Rate lookup — material + company code level
**  "        Latest ValidFrom per rate source
**  "═══════════════════════════════════════════════════
**  SELECT
**      recordsource        AS rate_src,
**      material            AS matnr,
**      plant               AS werks,
**      companycode,
**      vendor,
**      vendorname          AS vendname,
**      inforecord,
**      conditiontype       AS cond_type,
**      validfrom           AS valid_from,
**      validto             AS valid_to,
**      rate,
**      currency,
**      pricingunit         AS price_unit,
**      conditionunit       AS cond_unit,
**      materialdescription AS matdesc,
**      localcurrency,
**      ratelocal
**    FROM zmm_mat_rate( p_cutoff_date = @sy-datum )
**    WHERE material    = @iv_matnr
**      AND companycode = @iv_bukrs       "company code filter
**    INTO CORRESPONDING FIELDS OF TABLE @lt_raw.
**
**  "Filter expired rows in ABAP
**  DELETE lt_raw WHERE valid_to < sy-datum.
**
**  "Find latest ValidFrom per rate source
**  LOOP AT lt_raw INTO ls_r.
**    READ TABLE lt_latest ASSIGNING FIELD-SYMBOL(<lx>)
**      WITH TABLE KEY rate_src = ls_r-rate_src.
**    IF sy-subrc = 0.
**      IF ls_r-valid_from > <lx>-valid_from.
**        <lx>-valid_from = ls_r-valid_from.
**      ENDIF.
**    ELSE.
**      INSERT VALUE #(
**        rate_src   = ls_r-rate_src
**        valid_from = ls_r-valid_from ) INTO TABLE lt_latest.
**    ENDIF.
**  ENDLOOP.
**
**  "Keep only latest row per source
**  LOOP AT lt_latest INTO ls_latest.
**    READ TABLE lt_raw INTO ls_r
**      WITH KEY rate_src   = ls_latest-rate_src
**               valid_from = ls_latest-valid_from.
**    IF sy-subrc = 0.
**      APPEND ls_r TO lt_deduped.
**    ENDIF.
**  ENDLOOP.
**
**  "═══════════════════════════════════════════════════
**  "STEP 2: Freight — material + plant level
**  "        Only if plant is provided
**  "═══════════════════════════════════════════════════
**  TYPES: BEGIN OF ty_frt,
**           cond_type TYPE char4,
**           rate      TYPE p LENGTH 13 DECIMALS 6,
**           currency  TYPE waers,
**         END OF ty_frt.
**  DATA lt_frt       TYPE STANDARD TABLE OF ty_frt.
**  DATA ls_frt       TYPE ty_frt.
**  DATA lv_frt_total TYPE p LENGTH 13 DECIMALS 6.
**
**  IF iv_werks IS NOT INITIAL.
**    TYPES: BEGIN OF ty_frt_raw,
**             condtype TYPE char4,
**             podate   TYPE dats,
**             currency TYPE waers,
**             actamt   TYPE p LENGTH 13 DECIMALS 2,
**             actqty   TYPE p LENGTH 13 DECIMALS 3,
**             stdamt   TYPE p LENGTH 13 DECIMALS 2,
**             stdqty   TYPE p LENGTH 13 DECIMALS 3,
**           END OF ty_frt_raw.
**    DATA lt_frt_raw  TYPE STANDARD TABLE OF ty_frt_raw.
**    DATA ls_frt_raw  TYPE ty_frt_raw.
**    DATA lv_date_from TYPE dats.
**    DATA lv_date_to   TYPE dats.
**    DATA lv_frt_rate  TYPE p LENGTH 13 DECIMALS 6.
**
**    lv_date_to   = sy-datum.
**    lv_date_from = sy-datum - 365.
**
**    SELECT condtype, podate, currency,
**           actamt, actqty, stdamt, stdqty
**      FROM zi_bud_freight_latest(
**             p_date_from = @lv_date_from,
**             p_date_to   = @lv_date_to )
**      WHERE matnr = @iv_matnr
**        AND werks = @iv_werks       "plant level for freight
**      INTO CORRESPONDING FIELDS OF TABLE @lt_frt_raw.
**
**    "Keep latest PO per condition type
**    SORT lt_frt_raw BY condtype podate DESCENDING.
**    DELETE ADJACENT DUPLICATES FROM lt_frt_raw COMPARING condtype.
**
**    LOOP AT lt_frt_raw INTO ls_frt_raw.
**      CLEAR: lv_frt_rate, ls_frt.
**      IF ls_frt_raw-actqty <> 0.
**        lv_frt_rate = ls_frt_raw-actamt / ls_frt_raw-actqty.
**      ELSEIF ls_frt_raw-stdqty <> 0.
**        lv_frt_rate = ls_frt_raw-stdamt / ls_frt_raw-stdqty.
**      ELSE.
**        CONTINUE.
**      ENDIF.
**
**      ls_frt-cond_type = ls_frt_raw-condtype.
**      ls_frt-rate      = lv_frt_rate *
**        mo_util->get_fx_factor(
**          iv_from  = ls_frt_raw-currency
**          iv_to    = mo_util->mv_group_curr
**          iv_werks = iv_werks ).
**      ls_frt-currency  = mo_util->mv_group_curr.
**      lv_frt_total     = lv_frt_total + ls_frt-rate.
**      APPEND ls_frt TO lt_frt.
**    ENDLOOP.
**  ENDIF.
**
**  "═══════════════════════════════════════════════════
**  "STEP 3: Build output rows — one per rate source
**  "═══════════════════════════════════════════════════
**  LOOP AT lt_deduped INTO ls_r.
**    lv_rowid = lv_rowid + 1.
**    CLEAR: ls_out, lv_rate_grp.
**
**    ls_out-rowid      = lv_rowid.
**    ls_out-matnr      = ls_r-matnr.
**    ls_out-werks      = iv_werks.        "plant from input
**    ls_out-bukrs      = iv_bukrs.        "company code
**    ls_out-land1      = ms_sel_int-land1.
**    ls_out-rate_src   = ls_r-rate_src.
**    ls_out-cond_type  = ls_r-cond_type.
**    ls_out-vendor     = ls_r-vendor.
**    ls_out-vendname   = ls_r-vendname.
**    ls_out-valid_from = ls_r-valid_from.
**    ls_out-valid_to   = ls_r-valid_to.
**    ls_out-rate       = ls_r-rate.
**    ls_out-currency   = ls_r-currency.
**    ls_out-price_unit = ls_r-price_unit.
**    ls_out-cond_unit  = ls_r-cond_unit.
**    ls_out-local_curr = ls_r-localcurrency.
**    ls_out-rate_local = ls_r-ratelocal.
**
**    "Convert to group currency
**    IF ls_r-ratelocal IS NOT INITIAL AND ls_r-ratelocal <> 0.
**      IF ls_r-localcurrency = mo_util->mv_group_curr.
**        lv_rate_grp = ls_r-ratelocal.
**      ELSE.
**        lv_rate_grp = ls_r-ratelocal *
**          mo_util->get_fx_factor(
**            iv_from  = ls_r-localcurrency
**            iv_to    = mo_util->mv_group_curr
**            iv_werks = iv_werks ).
**      ENDIF.
**    ELSE.
**      lv_rate_grp = ls_r-rate *
**        mo_util->get_fx_factor(
**          iv_from  = ls_r-currency
**          iv_to    = mo_util->mv_group_curr
**          iv_werks = iv_werks ).
**    ENDIF.
**
**    IF ls_r-price_unit > 1.
**      ls_out-rate_pc = lv_rate_grp / ls_r-price_unit.
**    ELSE.
**      ls_out-rate_pc = lv_rate_grp.
**    ENDIF.
**
**    "Freight: apply plant-level freight to all sources except MARKT
**    "MARKT already includes freight in TOTAL_RATE from ZMARKET_RATE
**    IF ls_r-rate_src <> 'MARKT' AND iv_werks IS NOT INITIAL.
**      ls_out-frt_total   = lv_frt_total.
**      ls_out-landed_rate = ls_out-rate_pc + lv_frt_total.
**    ELSE.
**      ls_out-frt_total   = 0.
**      ls_out-landed_rate = ls_out-rate_pc.
**    ENDIF.
**
**    APPEND ls_out TO rt_src.
**  ENDLOOP.
**
**  "═══════════════════════════════════════════════════
**  "STEP 4: Append individual freight breakdown rows
**  "        So UI can show each freight condition
**  "═══════════════════════════════════════════════════
**  DATA lv_frt_rowid TYPE i.
**  lv_frt_rowid = lv_rowid.
**  LOOP AT lt_frt INTO ls_frt.
**    lv_frt_rowid = lv_frt_rowid + 1.
**    CLEAR ls_out.
**    ls_out-rowid     = lv_frt_rowid.
**    ls_out-matnr     = iv_matnr.
**    ls_out-werks     = iv_werks.
**    ls_out-bukrs     = iv_bukrs.
**    ls_out-land1     = ms_sel_int-land1.
**    ls_out-rate_src  = 'FREIGHT'.
**    ls_out-cond_type = ls_frt-cond_type.
**    ls_out-rate_pc   = ls_frt-rate.
**    ls_out-currency  = ls_frt-currency.
**    ls_out-frt_total = ls_frt-rate.
**    APPEND ls_out TO rt_src.
**  ENDLOOP.
**ENDMETHOD.
*
*
**  METHOD get_rate_sources.
**    "Declare work variables BEFORE the loop
**    DATA ls_out    TYPE zbom_s_bud_ratesrc.
**    DATA lv_rowid  TYPE i.
**    DATA lv_rate_grp TYPE p LENGTH 13 DECIMALS 6.
**
**    "Local structure matching ZMM_MAT_RATE output exactly
**    TYPES: BEGIN OF ty_mrate,
**             rate_src      TYPE char10,
**             matnr         TYPE matnr,
**             werks         TYPE werks_d,
**             vendor        TYPE lifnr,
**             vendname      TYPE char35,
**             inforecord    TYPE char18,
**             cond_type     TYPE char4,
**             valid_from    TYPE dats,
**             valid_to      TYPE dats,
**             rate          TYPE p LENGTH 13 DECIMALS 6,
**             currency      TYPE waers,
**             price_unit    TYPE p LENGTH 5 DECIMALS 0,
**             cond_unit     TYPE meins,
**             matdesc       TYPE maktx,
**             localcurrency TYPE waers,
**             ratelocal     TYPE p LENGTH 15 DECIMALS 2,
**           END OF ty_mrate.
**    DATA lt_raw TYPE STANDARD TABLE OF ty_mrate.
**    DATA ls_r   TYPE ty_mrate.
**
**    SELECT
**        recordsource  AS rate_src,
**        material      AS matnr,
**        plant         AS werks,
**        vendor,
**        vendorname    AS vendname,
**        inforecord,
**        conditiontype AS cond_type,
**        validfrom     AS valid_from,
**        validto       AS valid_to,
**        rate,
**        currency,
**        pricingunit   AS price_unit,
**        conditionunit AS cond_unit,
**        materialdescription AS matdesc,
**        localcurrency,
**        ratelocal
**      FROM zmm_mat_rate( p_cutoff_date = @sy-datum )
**      WHERE material = @iv_matnr
**        AND plant    = @iv_werks
**      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.
**
**    "Filter expired validity in ABAP
**    DELETE lt_raw WHERE valid_to < sy-datum.
**
**    LOOP AT lt_raw INTO ls_r.
**      lv_rowid = lv_rowid + 1.
**      CLEAR ls_out.
**      ls_out-rowid      = lv_rowid.
**      ls_out-matnr      = ls_r-matnr.
**      ls_out-werks      = ls_r-werks.
**      ls_out-land1      = ms_sel_int-land1.
**      ls_out-rate_src   = ls_r-rate_src.
**      ls_out-cond_type  = ls_r-cond_type.
**      ls_out-vendor     = ls_r-vendor.
**      ls_out-vendname   = ls_r-vendname.
**      ls_out-valid_from = ls_r-valid_from.
**      ls_out-valid_to   = ls_r-valid_to.
**      ls_out-rate       = ls_r-rate.
**      ls_out-currency   = ls_r-currency.
**      ls_out-price_unit = ls_r-price_unit.
**      ls_out-cond_unit  = ls_r-cond_unit.
**      ls_out-local_curr = ls_r-localcurrency.
**      ls_out-rate_local = ls_r-ratelocal.
**
**      CLEAR lv_rate_grp.
**      IF ls_r-ratelocal IS NOT INITIAL AND ls_r-ratelocal <> 0.
**        IF ls_r-localcurrency = mo_util->mv_group_curr.
**          lv_rate_grp = ls_r-ratelocal.
**        ELSE.
**          lv_rate_grp = ls_r-ratelocal *
**            mo_util->get_fx_factor(
**              iv_from = ls_r-localcurrency
**              iv_to   = mo_util->mv_group_curr
**              iv_werks = ls_r-werks ).
**        ENDIF.
**      ELSE.
**        lv_rate_grp = ls_r-rate *
**          mo_util->get_fx_factor(
**            iv_from = ls_r-currency
**            iv_to   = mo_util->mv_group_curr
**            iv_werks = ls_r-werks ).
**      ENDIF.
**
**      IF ls_r-price_unit > 1.
**        ls_out-rate_pc = lv_rate_grp / ls_r-price_unit.
**      ELSE.
**        ls_out-rate_pc = lv_rate_grp.
**      ENDIF.
**
**      APPEND ls_out TO rt_src.
**    ENDLOOP.
**  ENDMETHOD.
  ENDMETHOD.


  METHOD load_history.
    "Local structure matching SELECT output — plant level raw data
    TYPES: BEGIN OF ty_raw,
             matnr        TYPE matnr,
             land1        TYPE land1,
             werks        TYPE werks_d,
             mat_desc     TYPE maktx,
             mat_type     TYPE mtart,
             base_uom     TYPE meins,
             currency     TYPE waers,
             bukrs        TYPE bukrs,
             matkl        TYPE matkl,
             plant_netqty TYPE p LENGTH 13 DECIMALS 3,
             plant_netval TYPE p LENGTH 15 DECIMALS 2,
           END OF ty_raw.

    "Country-level aggregation structure
    TYPES: BEGIN OF ty_ctry,
             matnr         TYPE matnr,
             land1         TYPE land1,
             mat_desc      TYPE maktx,
             mat_type      TYPE mtart,
             base_uom      TYPE meins,
             currency      TYPE waers,
             bukrs         TYPE bukrs,
             ctry_netqty   TYPE p LENGTH 13 DECIMALS 3,
             ctry_netval   TYPE p LENGTH 15 DECIMALS 2,
             ctry_avg_rate TYPE p LENGTH 13 DECIMALS 6,
             matcat        TYPE char1,
             matkl         TYPE matkl,
           END OF ty_ctry.

    DATA lt_raw  TYPE STANDARD TABLE OF ty_raw.
    DATA lt_ctry TYPE HASHED TABLE OF ty_ctry
                      WITH UNIQUE KEY matnr land1.
    DATA ls_r    TYPE ty_raw.
    DATA ls_out  TYPE zbom_s_bud_hist.
    DATA lv_rowid TYPE i.

    "Step 1: Read plant-level data from CDS
    SELECT
        matnr,
        land1,
        werks,
        matdesc   AS mat_desc,
        mattype   AS mat_type,
        baseuom   AS base_uom,
        currency,
        bukrs,
        matkl,
        SUM( netqty )     AS plant_netqty,
        SUM( netvaluelc ) AS plant_netval
      FROM zi_bud_hist_purchase
      WHERE land1       = @ms_sel_int-land1
        AND postingdate BETWEEN @ms_sel_int-hist_from
                            AND @ms_sel_int-hist_to
        AND mattype = @ms_sel_int-mtart
      GROUP BY matnr, land1, werks, matdesc, mattype, baseuom, currency, bukrs, matkl
      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.

    "(29.11.2026) no early exit: a country with consumption but no purchase still gets its moving-average rows (step 5)

    "Step 2: Aggregate to country+material level in ABAP
    LOOP AT lt_raw INTO ls_r.
      READ TABLE lt_ctry ASSIGNING FIELD-SYMBOL(<c>)
        WITH TABLE KEY matnr = ls_r-matnr
                       land1 = ls_r-land1.
      IF sy-subrc = 0.
        "Accumulate across plants
        <c>-ctry_netqty = <c>-ctry_netqty + ls_r-plant_netqty.
        <c>-ctry_netval = <c>-ctry_netval + ls_r-plant_netval.
      ELSE.
        "First plant for this material+country
        INSERT VALUE #(
          matnr       = ls_r-matnr
          land1       = ls_r-land1
          mat_desc    = ls_r-mat_desc
          mat_type    = ls_r-mat_type
          base_uom    = ls_r-base_uom
          currency    = ls_r-currency
          ctry_netqty = ls_r-plant_netqty
          ctry_netval = ls_r-plant_netval
          bukrs       = ls_r-bukrs
          matkl       = ls_r-matkl
        ) INTO TABLE lt_ctry.
      ENDIF.
    ENDLOOP.

    "Step 3: Classify each material at country level
    "        and compute avg rate from country totals
    LOOP AT lt_ctry ASSIGNING <c>.
      IF <c>-ctry_netqty <> 0.
        "(11.12.2026) a tiny net quantity gives a rate beyond the field (CX_SY_CONVERSION_OVERFLOW): no average for that material, not a dump
        TRY.
            <c>-ctry_avg_rate = <c>-ctry_netval / <c>-ctry_netqty.
          CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
            CLEAR <c>-ctry_avg_rate.
        ENDTRY.
      ENDIF.
      "Classification based on country total value — this is the correct level
      <c>-matcat = classify_material( <c>-ctry_netval ).
    ENDLOOP.

    "Step 4: Build output — one row per material per country
    "        (not per plant — classification is country-level)
    LOOP AT lt_ctry INTO DATA(ls_c).
      lv_rowid = lv_rowid + 1.
      CLEAR ls_out.
      ls_out-rowid      = lv_rowid.
      ls_out-matnr      = ls_c-matnr.
      ls_out-maktx      = ls_c-mat_desc.
      ls_out-land1      = ls_c-land1.
      ls_out-werks      = space.           "blank — country level, not plant
      ls_out-mtart      = ls_c-mat_type.
      ls_out-base_uom   = ls_c-base_uom.
      ls_out-net_qty    = ls_c-ctry_netqty.
      ls_out-net_value  = ls_c-ctry_netval.
      ls_out-currency   = ls_c-currency.
      ls_out-avg_rate   = ls_c-ctry_avg_rate.
      ls_out-ctry_value = ls_c-ctry_netval.  "same — this IS the country total
      ls_out-matcat     = ls_c-matcat.
      ls_out-bukrs      = ls_c-bukrs.
      ls_out-matkl      = ls_c-matkl.
      ls_out-gjahr      = ms_sel_int-gjahr.
      APPEND ls_out TO et_hist.
    ENDLOOP.

    "Step 5 (29.11.2026): materials with NO purchase in the window but consumed (movement 261, less 262) in the country.
    "        Average rate = moving average price (MBEW-VERPR / PEINH, weighted by each plant's consumption), nil procured
    "        quantity and value. Only these new rows are added: the purchase rows above are unchanged.
    TYPES: BEGIN OF ty_cons,
             matnr TYPE matnr,
             werks TYPE werks_d,
             bwart TYPE bwart,
             qty   TYPE p LENGTH 15 DECIMALS 3,
           END OF ty_cons.
    TYPES: BEGIN OF ty_map,
             matnr TYPE matnr,
             qty   TYPE p LENGTH 15 DECIMALS 3,
             val   TYPE p LENGTH 16 DECIMALS 9,
             werks TYPE werks_d,
           END OF ty_map.
    DATA lt_cons  TYPE STANDARD TABLE OF ty_cons.
    DATA ls_cons  TYPE ty_cons.
    DATA lt_net   TYPE HASHED TABLE OF ty_cons WITH UNIQUE KEY matnr werks.
    DATA lt_map   TYPE HASHED TABLE OF ty_map WITH UNIQUE KEY matnr.
    DATA lv_peinh TYPE p LENGTH 7 DECIMALS 0.
    DATA lt_cexcl TYPE RANGE OF werks_d.
    lt_cexcl = VALUE #( sign = 'I' option = 'EQ'
      ( low = 'KOSM' ) ( low = 'HEMA' ) ( low = 'UN01' ) ( low = 'UN03' ) ( low = 'UN04' ) ( low = 'UN05' ) ( low = 'UN06' ) ).

    SELECT m~matnr, m~werks, m~bwart, SUM( m~menge ) AS qty
      FROM mseg AS m
      INNER JOIN t001w AS p ON p~werks = m~werks
      INNER JOIN mara  AS a ON a~matnr = m~matnr
      WHERE ( m~bwart = '261' OR m~bwart = '262' )
        AND m~budat_mkpf BETWEEN @ms_sel_int-hist_from AND @ms_sel_int-hist_to
        AND p~land1 = @ms_sel_int-land1
        AND a~mtart = @ms_sel_int-mtart
        AND ( a~mtart = 'ROH' OR a~mtart = 'VERP' OR a~mtart = 'PKGN' )
      GROUP BY m~matnr, m~werks, m~bwart
      INTO CORRESPONDING FIELDS OF TABLE @lt_cons.

    LOOP AT lt_cons INTO ls_cons.
      CHECK ls_cons-werks NOT IN lt_cexcl.
      "bought in the window: it already has its purchase row
      READ TABLE lt_ctry TRANSPORTING NO FIELDS WITH TABLE KEY matnr = ls_cons-matnr land1 = ms_sel_int-land1.
      CHECK sy-subrc <> 0.
      IF ls_cons-bwart = '262'. ls_cons-qty = 0 - ls_cons-qty. ENDIF.
      READ TABLE lt_net ASSIGNING FIELD-SYMBOL(<n>) WITH TABLE KEY matnr = ls_cons-matnr werks = ls_cons-werks.
      IF sy-subrc = 0.
        <n>-qty = <n>-qty + ls_cons-qty.
      ELSE.
        CLEAR ls_cons-bwart.
        INSERT ls_cons INTO TABLE lt_net.
      ENDIF.
    ENDLOOP.
    DELETE lt_net WHERE qty <= 0.
    CHECK lt_net IS NOT INITIAL.

    SELECT matnr, bwkey, verpr, peinh
      FROM mbew
      FOR ALL ENTRIES IN @lt_net
      WHERE matnr = @lt_net-matnr
        AND bwkey = @lt_net-werks
        AND bwtar = @space
      INTO TABLE @DATA(lt_mbew).
    SORT lt_mbew BY matnr bwkey.

    LOOP AT lt_net ASSIGNING <n>.
      READ TABLE lt_mbew INTO DATA(ls_mbew) WITH KEY matnr = <n>-matnr bwkey = <n>-werks BINARY SEARCH.
      CHECK sy-subrc = 0 AND ls_mbew-verpr > 0.
      lv_peinh = COND #( WHEN ls_mbew-peinh > 0 THEN ls_mbew-peinh ELSE 1 ).
      READ TABLE lt_map ASSIGNING FIELD-SYMBOL(<mp>) WITH TABLE KEY matnr = <n>-matnr.
      IF sy-subrc <> 0.
        INSERT VALUE #( matnr = <n>-matnr werks = <n>-werks ) INTO TABLE lt_map ASSIGNING <mp>.
      ENDIF.
      TRY.
          <mp>-val = <mp>-val + ls_mbew-verpr / lv_peinh * <n>-qty.
          <mp>-qty = <mp>-qty + <n>-qty.
        CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
          CONTINUE.
      ENDTRY.
    ENDLOOP.

    LOOP AT lt_map INTO DATA(ls_mp) WHERE qty > 0.
      SELECT SINGLE a~mtart, a~meins, a~matkl, t~maktx
        FROM mara AS a
        LEFT OUTER JOIN makt AS t ON t~matnr = a~matnr AND t~spras = @sy-langu
        WHERE a~matnr = @ls_mp-matnr
        INTO @DATA(ls_mat).
      SELECT SINGLE k~bukrs, c~waers
        FROM t001k AS k
        INNER JOIN t001 AS c ON c~bukrs = k~bukrs
        WHERE k~bwkey = @ls_mp-werks
        INTO @DATA(ls_cc).
      lv_rowid = lv_rowid + 1.
      CLEAR ls_out.
      ls_out-rowid      = lv_rowid.
      ls_out-matnr      = ls_mp-matnr.
      ls_out-maktx      = ls_mat-maktx.
      ls_out-land1      = ms_sel_int-land1.
      ls_out-werks      = space.
      ls_out-mtart      = ls_mat-mtart.
      ls_out-base_uom   = ls_mat-meins.
      ls_out-net_qty    = 0.                       "nil procured quantity
      ls_out-net_value  = 0.
      ls_out-currency   = ls_cc-waers.
      TRY.
          ls_out-avg_rate = ls_mp-val / ls_mp-qty.  "moving average price
        CATCH cx_sy_arithmetic_error cx_sy_conversion_error.
          CLEAR ls_out-avg_rate.
      ENDTRY.
      ls_out-ctry_value = 0.
      ls_out-matcat     = classify_material( 0 ).
      ls_out-bukrs      = ls_cc-bukrs.
      ls_out-matkl      = ls_mat-matkl.
      ls_out-gjahr      = ms_sel_int-gjahr.
      APPEND ls_out TO et_hist.
    ENDLOOP.

**  METHOD load_history.
**    "Use a local structure that exactly matches the SELECT output
**    TYPES: BEGIN OF ty_raw,
**             matnr        TYPE matnr,
**             land1        TYPE land1,
**             werks        TYPE werks_d,
**             mat_desc     TYPE maktx,
**             mat_type     TYPE mtart,
**             base_uom     TYPE meins,
**             currency     TYPE waers,
**             plant_netqty TYPE p LENGTH 13 DECIMALS 3,
**             plant_netval TYPE p LENGTH 15 DECIMALS 2,
**           END OF ty_raw.
**    DATA lt_raw TYPE STANDARD TABLE OF ty_raw.
**
**    SELECT
**        matnr,
**        land1,
**        werks,
**        matdesc      AS mat_desc,
**        mattype      AS mat_type,
**        baseuom      AS base_uom,
**        currency,
**        SUM( netqty )     AS plant_netqty,
**        SUM( netvaluelc ) AS plant_netval
**      FROM zi_bud_hist_purchase
**      WHERE land1       = @ms_sel_int-land1
**        AND postingdate BETWEEN @ms_sel_int-hist_from
**                            AND @ms_sel_int-hist_to
**        AND mattype = @ms_sel_int-mtart
**      GROUP BY matnr, land1, werks, matdesc, mattype, baseuom, currency
**      INTO CORRESPONDING FIELDS OF TABLE @lt_raw.
**
**    CHECK lt_raw IS NOT INITIAL.
**
**    "Aggregate country-wide value per material in ABAP
**    "Declare ALL work variables BEFORE loops — required on ECC compilers
**    TYPES: BEGIN OF ty_ctry,
**             matnr      TYPE matnr,
**             ctry_value TYPE p LENGTH 15 DECIMALS 2,
**           END OF ty_ctry.
**    DATA lt_ctry  TYPE HASHED TABLE OF ty_ctry WITH UNIQUE KEY matnr.
**    DATA ls_r     TYPE ty_raw.
**    DATA ls_out   TYPE zbom_s_bud_hist.
**    DATA lv_rowid TYPE i.
**    DATA lv_ctry  TYPE p LENGTH 15 DECIMALS 2.
**
**    LOOP AT lt_raw INTO ls_r.
**      READ TABLE lt_ctry ASSIGNING FIELD-SYMBOL(<c>)
**        WITH TABLE KEY matnr = ls_r-matnr.
**      IF sy-subrc = 0.
**        <c>-ctry_value = <c>-ctry_value + ls_r-plant_netval.
**      ELSE.
**        INSERT VALUE #( matnr      = ls_r-matnr
**                        ctry_value = ls_r-plant_netval ) INTO TABLE lt_ctry.
**      ENDIF.
**    ENDLOOP.
**
**    LOOP AT lt_raw INTO ls_r.
**      lv_rowid = lv_rowid + 1.
**      CLEAR ls_out.
**      ls_out-rowid    = lv_rowid.
**      ls_out-matnr    = ls_r-matnr.
**      ls_out-maktx    = ls_r-mat_desc.
**      ls_out-land1    = ls_r-land1.
**      ls_out-werks    = ls_r-werks.
**      ls_out-mtart    = ls_r-mat_type.
**      ls_out-base_uom = ls_r-base_uom.
**      ls_out-net_qty  = ls_r-plant_netqty.
**      ls_out-net_value = ls_r-plant_netval.
**      ls_out-currency = ls_r-currency.
**
**      READ TABLE lt_ctry ASSIGNING <c>
**        WITH TABLE KEY matnr = ls_r-matnr.
**      IF sy-subrc = 0.
**        ls_out-ctry_value = <c>-ctry_value.
**      ENDIF.
**
**      "classify_material expects ty_rate (DEC 13,6) — convert
***      lv_ctry = ls_out-ctry_value.
**      "AFTER (correct):
**      lv_ctry = ls_out-ctry_value.
**      ls_out-matcat = classify_material( lv_ctry ).
**
**      IF ls_out-net_qty <> 0.
**        ls_out-avg_rate = ls_out-net_value / ls_out-net_qty.
**      ENDIF.
**      APPEND ls_out TO et_hist.
**    ENDLOOP.
**  ENDMETHOD.
  ENDMETHOD.


  METHOD load_prio_config.
    SELECT * FROM zbom_t_bud_prio
      WHERE land1  = @ms_sel_int-land1
        AND active = @abap_true
      ORDER BY matcat, priority
      INTO TABLE @mt_prio.
    IF sy-subrc <> 0.
      SELECT * FROM zbom_t_bud_prio
        WHERE land1  = 'IN'
          AND active = @abap_true
        ORDER BY matcat, priority
        INTO TABLE @mt_prio.
    ENDIF.
  ENDMETHOD.


  METHOD load_thresh_config.
    SELECT * FROM zbom_t_bud_thres
      WHERE land1 = @ms_sel_int-land1
        AND gjahr IN (@ms_sel_int-gjahr, '0000')
      INTO TABLE @mt_thresh.
    IF ms_sel_int-cat_a_from > 0.
      LOOP AT mt_thresh ASSIGNING FIELD-SYMBOL(<t>).
        <t>-cat_a_from = ms_sel_int-cat_a_from.
        <t>-cat_b_from = ms_sel_int-cat_b_from.
      ENDLOOP.
    ENDIF.
  ENDMETHOD.


  METHOD save_draft.
    SELECT SINGLE matnr FROM zbom_bud_rate
      WHERE gjahr      = @is_rate-gjahr
        AND land1      = @is_rate-land1
        AND matnr      = @is_rate-matnr
        AND werks      = @is_rate-werks
        AND valid_from = @is_rate-valid_from
      INTO @DATA(lv_x).
    IF sy-subrc = 0.
      UPDATE zbom_bud_rate FROM @is_rate.
    ELSE.
      INSERT zbom_bud_rate FROM @is_rate.
    ENDIF.
    IF sy-subrc <> 0.
*      RAISE EXCEPTION TYPE zcx_bom_cost
*        EXPORTING
*          iv_text =
*                    |DB error saving rate for { is_rate-matnr } / { is_rate-werks }|.
    ENDIF.
  ENDMETHOD.


  METHOD save_draft_bulk.
    ev_saved = 0. ev_failed = 0.
    LOOP AT it_rates INTO DATA(ls_rate).
      TRY.
          save_draft( ls_rate ).
          ev_saved = ev_saved + 1.
*        CATCH zcx_bom_cost INTO DATA(lx).
*          ev_failed = ev_failed + 1.
*          APPEND |{ ls_rate-matnr }/{ ls_rate-werks }: { lx->get_text( ) }|
*            TO et_errors.
      ENDTRY.
    ENDLOOP.
  ENDMETHOD.


  METHOD select_rate_by_prio.
    LOOP AT mt_prio ASSIGNING FIELD-SYMBOL(<p>)
      WHERE matcat = iv_matcat.
      READ TABLE it_sources ASSIGNING FIELD-SYMBOL(<s>)
        WITH KEY rate_src = <p>-rate_src.
      IF sy-subrc = 0 AND <s>-rate > 0.
        rs_sel = <s>.
        RETURN.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
