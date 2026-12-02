CLASS zcl_mm_wac_utilqty DEFINITION PUBLIC FINAL CREATE PUBLIC.
  " Plant production summary: activity QUANTITIES (machine and labour minutes, power kWh, steam kg, conversion) per piece produced by a
  " process order, worked out along the same path ZCL_AUFM_UTILITY3=>GET_MAT_CONSUMPTION_DETAILS uses for the VALUES stored in
  " ZMB31_POUTILITY: the activity allocations (COEP, value type 04, RKL) of the order itself and the prorated share of each bulk / WIP
  " sub-order (COEP quantity / sub-order receipt x quantity consumed), plus the share of a nested finished-good batch that has its own
  " utility row (that batch's own quantity per piece x quantity consumed). Read only. EDSK9B0EU6.
  PUBLIC SECTION.
    TYPES: BEGIN OF ty_q,
             mach TYPE decfloat34,
             lab  TYPE decfloat34,
             pow  TYPE decfloat34,
             stm  TYPE decfloat34,
             cvel TYPE decfloat34,
           END OF ty_q,
           BEGIN OF ty_u,
             mach TYPE meins,
             lab  TYPE meins,
             pow  TYPE meins,
             stm  TYPE meins,
             cvel TYPE meins,
           END OF ty_u.
    CONSTANTS: c_mach TYPE kstar VALUE '0000943201',
               c_lab  TYPE kstar VALUE '0000943202',
               c_pow  TYPE kstar VALUE '0000943204',
               c_stm  TYPE kstar VALUE '0000943205',
               c_cvel TYPE kstar VALUE '0000944201'.
    DATA ms_units TYPE ty_u READ-ONLY.
    "! activity quantity per piece received from the order (order total / quantity received); zero when nothing can be found
    METHODS per_unit IMPORTING iv_aufnr TYPE aufnr iv_mtart TYPE mtart DEFAULT 'FERT' RETURNING VALUE(rs_q) TYPE ty_q.
  PRIVATE SECTION.
    TYPES: BEGIN OF ty_memo, aufnr TYPE aufnr, q TYPE ty_q, END OF ty_memo.
    DATA: mt_memo  TYPE HASHED TABLE OF ty_memo WITH UNIQUE KEY aufnr,
          mt_busy  TYPE HASHED TABLE OF aufnr WITH UNIQUE KEY table_line,
          mv_depth TYPE i.
    METHODS add IMPORTING iv_kstar TYPE kstar iv_qty TYPE decfloat34 iv_unit TYPE meins CHANGING cs_q TYPE ty_q.
    METHODS order_total IMPORTING iv_aufnr TYPE aufnr iv_mtart TYPE mtart RETURNING VALUE(rs_q) TYPE ty_q.
ENDCLASS.



CLASS zcl_mm_wac_utilqty IMPLEMENTATION.

  METHOD per_unit.
    READ TABLE mt_memo INTO DATA(ls_m) WITH TABLE KEY aufnr = iv_aufnr.
    IF sy-subrc = 0. rs_q = ls_m-q. RETURN. ENDIF.
    IF line_exists( mt_busy[ table_line = iv_aufnr ] ) OR mv_depth >= 4. RETURN. ENDIF.   " a loop or too deep: no quantity
    INSERT iv_aufnr INTO TABLE mt_busy.
    mv_depth = mv_depth + 1.
    DATA(ls_tot) = order_total( iv_aufnr = iv_aufnr iv_mtart = iv_mtart ).
    mv_depth = mv_depth - 1.
    DELETE TABLE mt_busy FROM iv_aufnr.
    " quantity received on the order: goods receipts (101 / 102) of the order header material
    DATA lv_gr TYPE decfloat34.
    SELECT SINGLE matnr FROM afpo WHERE aufnr = @iv_aufnr INTO @DATA(lv_hdr).
    SELECT shkzg, menge FROM aufm WHERE aufnr = @iv_aufnr AND matnr = @lv_hdr AND bwart IN ('101','102') INTO TABLE @DATA(lt_gr).
    LOOP AT lt_gr INTO DATA(ls_gr).
      lv_gr = lv_gr + COND decfloat34( WHEN ls_gr-shkzg = 'H' THEN - ls_gr-menge ELSE ls_gr-menge ).
    ENDLOOP.
    IF lv_gr > 0.
      rs_q = VALUE #( mach = ls_tot-mach / lv_gr lab = ls_tot-lab / lv_gr pow = ls_tot-pow / lv_gr stm = ls_tot-stm / lv_gr cvel = ls_tot-cvel / lv_gr ).
    ENDIF.
    INSERT VALUE #( aufnr = iv_aufnr q = rs_q ) INTO TABLE mt_memo.
  ENDMETHOD.


  METHOD add.
    CASE iv_kstar.
      WHEN c_mach. cs_q-mach = cs_q-mach + iv_qty. IF ms_units-mach IS INITIAL. ms_units-mach = iv_unit. ENDIF.
      WHEN c_lab.  cs_q-lab  = cs_q-lab  + iv_qty. IF ms_units-lab  IS INITIAL. ms_units-lab  = iv_unit. ENDIF.
      WHEN c_pow.  cs_q-pow  = cs_q-pow  + iv_qty. IF ms_units-pow  IS INITIAL. ms_units-pow  = iv_unit. ENDIF.
      WHEN c_stm.  cs_q-stm  = cs_q-stm  + iv_qty. IF ms_units-stm  IS INITIAL. ms_units-stm  = iv_unit. ENDIF.
      WHEN c_cvel. cs_q-cvel = cs_q-cvel + iv_qty. IF ms_units-cvel IS INITIAL. ms_units-cvel = iv_unit. ENDIF.
    ENDCASE.
  ENDMETHOD.


  METHOD order_total.
    " the same drill-down the utility values come from (read only)
    DATA: lt_aufm TYPE zcl_aufm_utility3=>ty_t_aufm,
          lt_dd   TYPE zcl_aufm_utility3=>ty_t_order_drill_dn,
          lt_sum  TYPE zcl_aufm_utility3=>ty_t_order_sum.
    TRY.
        zcl_aufm_utility3=>get_mat_consumption_details( EXPORTING iv_mtart = iv_mtart it_orders = VALUE #( ( aufnr = iv_aufnr ) )
                                                         CHANGING ct_aufm = lt_aufm ct_ord_drill_dn = lt_dd ct_ord_mtart_sum = lt_sum ).
      CATCH cx_root.
        RETURN.
    ENDTRY.
    IF lt_dd IS INITIAL. RETURN. ENDIF.

    " utility rows of the batches below the order (as the utility class reads them: by component material and batch)
    DATA(lt_n) = lt_dd.
    DELETE lt_n WHERE level = 0.
    TYPES: BEGIN OF ty_ut, aufnr TYPE aufnr, matnr TYPE matnr, charg TYPE charg_d, menge TYPE menge_d,
             rm_cost TYPE dmbtr, pm_cost TYPE dmbtr, machine_cost TYPE dmbtr, labour_cost TYPE dmbtr,
             power_cost TYPE dmbtr, steam_cost TYPE dmbtr, conv_cost TYPE dmbtr, END OF ty_ut.
    DATA lt_ut TYPE STANDARD TABLE OF ty_ut WITH DEFAULT KEY.
    IF lt_n IS NOT INITIAL.
      SELECT aufnr, matnr, charg, menge, rm_cost, pm_cost, machine_cost, labour_cost, power_cost, steam_cost, conv_cost
        FROM zmb31_poutility FOR ALL ENTRIES IN @lt_n WHERE matnr = @lt_n-matnr AND charg = @lt_n-charg1
        INTO CORRESPONDING FIELDS OF TABLE @lt_ut.
      SORT lt_ut BY aufnr DESCENDING matnr ASCENDING charg ASCENDING.
      DELETE ADJACENT DUPLICATES FROM lt_ut COMPARING matnr charg.
    ENDIF.
    SELECT matnr, zscheme FROM mara FOR ALL ENTRIES IN @lt_dd WHERE matnr = @lt_dd-matnr INTO TABLE @DATA(lt_mara).
    SELECT objnr, kstar, mbgbtr, meinb FROM coep FOR ALL ENTRIES IN @lt_dd
      WHERE wrttp = '04' AND vrgng = 'RKL' AND objnr = @lt_dd-objnr
        AND kstar IN ( @c_mach, @c_lab, @c_pow, @c_stm, @c_cvel )
      INTO TABLE @DATA(lt_coep).
    SORT lt_coep BY objnr kstar.

    " (1) a nested finished-good batch with its own utility row (scheme not C / F / T): its quantity per piece x quantity consumed
    LOOP AT lt_dd ASSIGNING FIELD-SYMBOL(<n>) WHERE ( mtart = 'FERT' OR mtart = 'FRT2' ) AND level <> 0.
      READ TABLE lt_ut INTO DATA(ls_u) WITH KEY matnr = <n>-matnr charg = <n>-charg1.
      CHECK sy-subrc = 0 AND ls_u-rm_cost IS NOT INITIAL AND ls_u-pm_cost IS NOT INITIAL AND ls_u-menge IS NOT INITIAL.
      READ TABLE lt_mara INTO DATA(ls_ma) WITH KEY matnr = <n>-matnr.
      CHECK sy-subrc = 0 AND ls_ma-zscheme <> 'C' AND ls_ma-zscheme <> 'F' AND ls_ma-zscheme <> 'T'.
      CHECK ls_u-aufnr IS NOT INITIAL AND ls_u-aufnr <> iv_aufnr.
      DATA(ls_pu) = per_unit( iv_aufnr = ls_u-aufnr iv_mtart = <n>-mtart ).
      DATA(lv_cm) = abs( CONV decfloat34( <n>-menge ) ).
      IF ls_u-machine_cost IS NOT INITIAL. rs_q-mach = rs_q-mach + ls_pu-mach * lv_cm. ENDIF.
      IF ls_u-labour_cost  IS NOT INITIAL. rs_q-lab  = rs_q-lab  + ls_pu-lab  * lv_cm. ENDIF.
      IF ls_u-power_cost   IS NOT INITIAL. rs_q-pow  = rs_q-pow  + ls_pu-pow  * lv_cm. ENDIF.
      IF ls_u-steam_cost   IS NOT INITIAL. rs_q-stm  = rs_q-stm  + ls_pu-stm  * lv_cm. ENDIF.
      IF ls_u-conv_cost    IS NOT INITIAL. rs_q-cvel = rs_q-cvel + ls_pu-cvel * lv_cm. ENDIF.
    ENDLOOP.

    " (2) activity allocations of the order and its sub-orders: COEP quantity / parent receipt x quantity consumed, each parent once
    DATA(lt_drill) = lt_dd.
    DELETE lt_drill WHERE level = 0.
    SORT lt_drill BY aufnr_main level aufnr_par matnr_par.
    DELETE ADJACENT DUPLICATES FROM lt_drill COMPARING aufnr_main level aufnr_par matnr_par.
    LOOP AT lt_dd ASSIGNING FIELD-SYMBOL(<d>) WHERE aufnr_main = iv_aufnr.
      READ TABLE lt_drill TRANSPORTING NO FIELDS WITH KEY aufnr_main = <d>-aufnr_main level = <d>-level
                                                           aufnr_par = <d>-aufnr_par matnr_par = <d>-matnr_par BINARY SEARCH.
      CHECK sy-subrc = 0.
      DATA(lv_ind) = sy-tabix.
      DATA lv_menge TYPE decfloat34.
      DATA lv_dm TYPE decfloat34.
      CLEAR: lv_menge, lv_dm.
      READ TABLE lt_aufm INTO DATA(ls_a) WITH KEY aufnr = <d>-aufnr_par matnr = <d>-matnr_par werks = <d>-werks_par
                                                  charg = <d>-charg_par charg1 = <d>-charg1_par gr_ind = 'GR'.
      IF sy-subrc = 0.
        lv_menge = ls_a-menge.
        IF <d>-level = 1. lv_menge = 1. ENDIF.
      ENDIF.
      lv_dm = COND #( WHEN <d>-level = 1 THEN 1 ELSE <d>-menge_par ).
      IF lv_menge <> 0 AND NOT line_exists( lt_ut[ matnr = <d>-matnr_par charg = <d>-charg1_par ] ).
        READ TABLE lt_coep TRANSPORTING NO FIELDS WITH KEY objnr = <d>-objnr BINARY SEARCH.
        IF sy-subrc = 0.
          LOOP AT lt_coep ASSIGNING FIELD-SYMBOL(<c>) FROM sy-tabix.
            IF <c>-objnr <> <d>-objnr. EXIT. ENDIF.
            add( EXPORTING iv_kstar = <c>-kstar iv_qty = CONV decfloat34( <c>-mbgbtr ) / lv_menge * lv_dm iv_unit = <c>-meinb CHANGING cs_q = rs_q ).
          ENDLOOP.
        ENDIF.
      ENDIF.
      DELETE lt_drill INDEX lv_ind.
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
