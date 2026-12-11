CLASS zcl_mm_wac_service DEFINITION PUBLIC CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS constructor IMPORTING is_par TYPE zif_mm_wac_types=>ty_par.
    METHODS run_rows
      EXPORTING et_rows TYPE zmm_wac_tt_row
                et_cmp  TYPE zmm_wac_tt_cmp
                et_comp TYPE zmm_wac_tt_comp.
    METHODS run_docs EXPORTING et_docs TYPE zmm_wac_tt_doc.
    METHODS get_messages RETURNING VALUE(rt_msg) TYPE string_table.
  PRIVATE SECTION.
    DATA: ms_par  TYPE zif_mm_wac_types=>ty_par,
          mo_util TYPE REF TO zcl_mm_bom_cost_util,
          mt_msg  TYPE string_table.
    METHODS flag IMPORTING iv_pct TYPE decfloat34 RETURNING VALUE(rv) TYPE char1.
ENDCLASS.



CLASS ZCL_MM_WAC_SERVICE IMPLEMENTATION.


  METHOD constructor.
    ms_par  = is_par.
    mo_util = NEW #( ).
    IF ms_par-var_pct  <= 0. ms_par-var_pct  = mo_util->cfg( iv_key = 'WAC_VAR_PCT'  iv_default = '5'  ). ENDIF.
    IF ms_par-var_high <= 0. ms_par-var_high = mo_util->cfg( iv_key = 'WAC_VAR_HIGH' iv_default = '10' ). ENDIF.
  ENDMETHOD.


  METHOD flag.
    rv = COND #( WHEN abs( iv_pct ) >= ms_par-var_high THEN 'H'
                 WHEN abs( iv_pct ) >= ms_par-var_pct  THEN 'M'
                 ELSE ' ' ).
  ENDMETHOD.


  METHOD get_messages.
    rt_msg = mt_msg.
    LOOP AT mo_util->get_fx_issues( ) INTO DATA(lv_i). APPEND lv_i TO rt_msg. ENDLOOP.
  ENDMETHOD.


  METHOD run_docs.
    NEW zcl_mm_wac_actual( mo_util )->read( EXPORTING is_par = ms_par IMPORTING et_doc = et_docs et_msg = DATA(lt_m) ).
    APPEND LINES OF lt_m TO mt_msg.
  ENDMETHOD.


  METHOD run_rows.
    DATA(lo_act) = NEW zcl_mm_wac_actual( mo_util ).
    lo_act->read( EXPORTING is_par = ms_par
                  IMPORTING et_act = DATA(lt_act) et_msg = DATA(lt_m) ).
    APPEND LINES OF lt_m TO mt_msg.
    DELETE lt_act WHERE qty = 0.
    IF lt_act IS INITIAL. RETURN. ENDIF.

    " ---- cost of the same finished goods by rate source (live costing, limited)
    DATA lt_src TYPE zif_mm_wac_types=>ty_t_src.
    IF ms_par-incl_cmp = abap_true.
      DATA(lv_max) = CONV i( mo_util->cfg( iv_key = 'WAC_LIVE_MAX' iv_default = '25' ) ).
      IF lines( lt_act ) > lv_max.
        APPEND |{ lines( lt_act ) } finished goods in the selection: the comparison runs for { lv_max } at most. Narrow the selection (plant, product, material).| TO mt_msg.
      ELSE.
        DATA(lt_fg) = VALUE zif_mm_bom_cost_types=>ty_head_tab( FOR a IN lt_act ( matnr = a-matnr werks = a-werks ) ).
        NEW zcl_mm_wac_src( io_util = mo_util is_par = ms_par )->read(
          EXPORTING it_fg = lt_fg IMPORTING et_src = lt_src et_comp = et_comp et_msg = DATA(lt_sm) ).
        APPEND LINES OF lt_sm TO mt_msg.
      ENDIF.
    ENDIF.

    LOOP AT lt_act ASSIGNING FIELD-SYMBOL(<a>).
      DATA(lv_q) = CONV decfloat34( <a>-qty ).
      DATA(ls_r) = VALUE zmm_wac_s_row(
        rowid = lines( et_rows ) + 1 matnr = <a>-matnr maktx = <a>-maktx werks = <a>-werks mtart = <a>-mtart
        zbrand = <a>-zbrand prodha = <a>-prodha zskugrcodecrs = <a>-zskugrcodecrs zskugroupcrs = <a>-zskugroupcrs uom = <a>-uom
        docs = <a>-docs batches = <a>-batches dup_docs = <a>-dup_docs qty = <a>-qty
        date_from = ms_par-date_from date_to = ms_par-date_to incl_cmp = COND #( WHEN ms_par-incl_cmp = abap_true THEN 'X' )
        act_rm = <a>-rm / lv_q act_pm = <a>-pm / lv_q act_perf = <a>-perf / lv_q act_conv = <a>-conv / lv_q
        act_landed = <a>-landed / lv_q ).
      ls_r-act_mat   = ls_r-act_rm + ls_r-act_pm + ls_r-act_perf.
      ls_r-act_cogm  = ls_r-act_mat + ls_r-act_conv.                          " actual COGM per piece = RM + PM + perfume + conversion
      ls_r-act_recon = ls_r-act_landed - ls_r-act_mat - ls_r-act_conv.        " valuation at goods receipt minus actual cost
      " conversion split per piece (machine, labour, power, steam, conversion cost element, other) and, with InclUtil, activity quantity per piece
      ls_r-act_mach = <a>-mach / lv_q. ls_r-act_lab = <a>-lab / lv_q. ls_r-act_pow = <a>-pow / lv_q.
      ls_r-act_stm = <a>-stm / lv_q. ls_r-act_cvel = <a>-cvel / lv_q. ls_r-act_oth = <a>-oth / lv_q.
      ls_r-incl_util = COND #( WHEN ms_par-incl_util = abap_true THEN 'X' ).
      ls_r-util_state = lo_act->mv_util_state.
      IF lo_act->mv_util_state = 'X'.
        ls_r-qpc_mach = <a>-q_mach / lv_q. ls_r-qpc_lab = <a>-q_lab / lv_q. ls_r-qpc_pow = <a>-q_pow / lv_q.
        ls_r-qpc_stm = <a>-q_stm / lv_q. ls_r-qpc_cvel = <a>-q_cvel / lv_q.
        ls_r-u_mach = lo_act->ms_units-mach. ls_r-u_lab = lo_act->ms_units-lab. ls_r-u_pow = lo_act->ms_units-pow.
        ls_r-u_stm = lo_act->ms_units-stm. ls_r-u_cvel = lo_act->ms_units-cvel.
      ENDIF.
      ls_r-status    = COND #( WHEN <a>-dup_docs > 0 THEN 'D' ).
      ls_r-msg       = COND #( WHEN <a>-dup_docs > 0 THEN 'Documents with several PO-cost rows: check the PO utility view' ).

      " ---- comparison rows: source x group, and the material total
      DO 4 TIMES.
        DATA(lv_src) = SWITCH char8( sy-index WHEN 1 THEN 'SEL' WHEN 2 THEN 'CMAP' WHEN 3 THEN 'CON' ELSE 'AVG' ).
        DATA(lv_mat) = CONV decfloat34( 0 ).  DATA(lv_nc) = 0.  DATA(lv_nr) = 0.
        DO 4 TIMES.
          DATA(lv_grp) = SWITCH char5( sy-index WHEN 1 THEN 'RM' WHEN 2 THEN 'PM' WHEN 3 THEN 'PERF' ELSE 'MAT' ).
          DATA(lv_s)  = CONV decfloat34( 0 ).  DATA(lv_n) = 0.  DATA(lv_r) = 0.
          IF lv_grp = 'MAT'.
            lv_s = lv_mat.  lv_n = lv_nc.  lv_r = lv_nr.
          ELSE.
            READ TABLE lt_src INTO DATA(ls_s) WITH KEY matnr = <a>-matnr werks = <a>-werks src = lv_src grp = lv_grp.
            IF sy-subrc = 0. lv_s = ls_s-cost.  lv_n = ls_s-n_comp.  lv_r = ls_s-n_rated. ENDIF.
            lv_mat = lv_mat + lv_s.  lv_nc = lv_nc + lv_n.  lv_nr = lv_nr + lv_r.
          ENDIF.
          CHECK lv_r > 0 AND lv_s > 0.                                     " no rate in that source: no comparison row
          DATA(lv_act) = SWITCH decfloat34( lv_grp WHEN 'RM' THEN ls_r-act_rm WHEN 'PM' THEN ls_r-act_pm
                                                   WHEN 'PERF' THEN ls_r-act_perf ELSE ls_r-act_mat ).
          DATA(lv_var) = lv_act - lv_s.
          DATA(lv_vp)  = lv_var / lv_s * 100.
          APPEND VALUE #( rowid = lines( et_cmp ) + 1 matnr = <a>-matnr maktx = <a>-maktx werks = <a>-werks
                          grp = lv_grp src = lv_src act_pu = lv_act src_pu = lv_s var_abs = lv_var var_pct = lv_vp
                          flag = flag( lv_vp ) dir = COND #( WHEN lv_var > 0 THEN '+' WHEN lv_var < 0 THEN '-' )
                          n_comp = lv_n n_rated = lv_r
                          cover_pct = COND #( WHEN lv_n > 0 THEN lv_r * 100 / lv_n ) ) TO et_cmp.
          IF lv_grp = 'MAT'.                                               " headline on the row
            CASE lv_src.
              WHEN 'SEL'.  ls_r-varp_sel  = lv_vp.  ls_r-flag_sel  = flag( lv_vp ).
              WHEN 'CMAP'. ls_r-varp_cmap = lv_vp.  ls_r-flag_cmap = flag( lv_vp ).
              WHEN 'CON'.  ls_r-varp_con  = lv_vp.  ls_r-flag_con  = flag( lv_vp ).
              WHEN 'AVG'.  ls_r-varp_avg  = lv_vp.  ls_r-flag_avg  = flag( lv_vp ).
            ENDCASE.
          ENDIF.
        ENDDO.
      ENDDO.
      APPEND ls_r TO et_rows.
    ENDLOOP.

    " component rows are flagged against the average-rate dataset when it exists, otherwise against the selected rate
    LOOP AT et_comp ASSIGNING FIELD-SYMBOL(<c>).
      <c>-flag = flag( COND #( WHEN <c>-varp_avg <> 0 THEN <c>-varp_avg
                               WHEN abs( <c>-varp_cmap ) >= abs( <c>-varp_con ) THEN <c>-varp_cmap ELSE <c>-varp_con ) ).
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
