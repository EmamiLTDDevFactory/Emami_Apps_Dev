CLASS zcl_mm_wac_actual DEFINITION PUBLIC CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS constructor IMPORTING io_util TYPE REF TO zcl_mm_bom_cost_util.
    METHODS read
      IMPORTING is_par TYPE zif_mm_wac_types=>ty_par
      EXPORTING et_act TYPE zif_mm_wac_types=>ty_t_act
                et_doc TYPE zmm_wac_tt_doc
                et_msg TYPE string_table.
    "! units of the activity quantities of the last read with incl_util (COEP-MEINB per cost element)
    DATA ms_units TYPE zcl_mm_wac_utilqty=>ty_u READ-ONLY.
    "! incl_util: X = quantities worked out, L = skipped (too many process orders), blank = not asked
    DATA mv_util_state TYPE c LENGTH 1 READ-ONLY.
  PRIVATE SECTION.
    DATA: mo_util   TYPE REF TO zcl_mm_bom_cost_util,
          mv_basis  TYPE c LENGTH 5,
          mv_rows   TYPE c LENGTH 5,
          mv_fixrev TYPE abap_bool.
ENDCLASS.



CLASS ZCL_MM_WAC_ACTUAL IMPLEMENTATION.


  METHOD constructor.
    mo_util   = io_util.
    mv_basis  = mo_util->cfg( iv_key = 'WAC_BASIS'   iv_default = 'TOTAL' ).
    mv_rows   = mo_util->cfg( iv_key = 'WAC_PO_ROWS' iv_default = 'SUM' ).
    mv_fixrev = xsdbool( mo_util->cfg( iv_key = 'WAC_FIX_REV' iv_default = 'X' ) = 'X' ).
  ENDMETHOD.


  METHOD read.
    TYPES: BEGIN OF ty_b, matnr TYPE matnr, werks TYPE werks_d, charg TYPE charg_d, END OF ty_b.
    DATA: lr_werks TYPE zif_mm_wac_types=>ty_r_werks,
          lt_batch TYPE HASHED TABLE OF ty_b WITH UNIQUE KEY matnr werks charg,
          lt_agg   TYPE HASHED TABLE OF zif_mm_wac_types=>ty_act WITH UNIQUE KEY matnr werks,
          lv_prev  TYPE string.
    FIELD-SYMBOLS: <doc> TYPE zmm_wac_s_doc.

    IF is_par-date_from IS INITIAL OR is_par-date_to IS INITIAL.
      APPEND 'A posting date range is required' TO et_msg.  RETURN.
    ENDIF.
    IF is_par-werks IS INITIAL.
      APPEND 'Select at least one manufacturing unit (plant)' TO et_msg.  RETURN.
    ENDIF.
    SELECT werks FROM t001w WHERE werks IN @is_par-werks INTO TABLE @DATA(lt_w).
    LOOP AT lt_w INTO DATA(ls_w).
      IF zcl_mm_bom_cost_auth=>check_plant( ls_w-werks ) = abap_true.
        APPEND VALUE #( sign = 'I' option = 'EQ' low = ls_w-werks ) TO lr_werks.
      ENDIF.
    ENDLOOP.
    IF lr_werks IS INITIAL.
      APPEND 'No authorised manufacturing unit in the selection' TO et_msg.  RETURN.
    ENDIF.

    DATA(lv_max) = CONV i( mo_util->cfg( iv_key = 'WAC_DOC_MAX' iv_default = '200000' ) ).
    DATA(lv_up)  = lv_max + 1.
    SELECT DISTINCT materialdocument, matdocyear, plant, material, batch, postingdate, processorder, producedvia,
           baseunit, materialdescription, crscode, crsdescription, brand, product, materialtype, producedqty,
           hwaer, rm_cost, pm_cost, perfume_cost, conv_cost, machine_cost, labour_cost, power_cost,
           steam_cost, oth_cost, act_landed
      FROM zc_fg_po_cost_detail
      WHERE plant IN @lr_werks AND material IN @is_par-matnr AND product IN @is_par-prodha
        AND postingdate BETWEEN @is_par-date_from AND @is_par-date_to
      INTO TABLE @DATA(lt_d)
      UP TO @lv_up ROWS.
    IF lines( lt_d ) > lv_max.
      APPEND |More than { lv_max } rows: shorten the date range or select fewer plants| TO et_msg.  RETURN.
    ENDIF.

    SORT lt_d BY plant material materialdocument matdocyear batch processorder producedvia.

    " activity quantities only when asked, and only for a bounded number of process orders (each one reads its drill-down)
    DATA lo_uq TYPE REF TO zcl_mm_wac_utilqty.
    CLEAR: mv_util_state, ms_units.
    IF is_par-incl_util = abap_true.
      DATA lt_ord TYPE SORTED TABLE OF aufnr WITH UNIQUE KEY table_line.
      LOOP AT lt_d INTO DATA(ls_od) WHERE processorder IS NOT INITIAL.
        INSERT ls_od-processorder INTO TABLE lt_ord.
      ENDLOOP.
      DATA(lv_umax) = CONV i( mo_util->cfg( iv_key = 'WAC_UTIL_MAX' iv_default = '400' ) ).
      IF lines( lt_ord ) > lv_umax.
        mv_util_state = 'L'.
        APPEND |{ lines( lt_ord ) } process orders: machine / labour / power / steam quantities are shown for { lv_umax } at most. Narrow the dates or plants.| TO et_msg.
      ELSE.
        lo_uq = NEW zcl_mm_wac_utilqty( ).
        mv_util_state = 'X'.
      ENDIF.
    ENDIF.
    LOOP AT lt_d ASSIGNING FIELD-SYMBOL(<d>).
      DATA(lv_key)   = |{ <d>-materialdocument }/{ <d>-matdocyear }/{ <d>-plant }/{ <d>-material }/{ <d>-batch }/{ <d>-processorder }/{ <d>-producedvia }|.
      DATA(lv_first) = xsdbool( lv_key <> lv_prev ).
      lv_prev = lv_key.

      READ TABLE lt_agg ASSIGNING FIELD-SYMBOL(<a>) WITH TABLE KEY matnr = <d>-material werks = <d>-plant.
      IF sy-subrc <> 0.
        INSERT VALUE #( matnr = <d>-material werks = <d>-plant maktx = <d>-materialdescription
                        mtart = <d>-materialtype zbrand = <d>-brand prodha = <d>-product
                        zskugrcodecrs = <d>-crscode zskugroupcrs = <d>-crsdescription uom = <d>-baseunit )
               INTO TABLE lt_agg ASSIGNING <a>.
      ENDIF.

      " currency of the cost fields -> INR with the plant exchange rate type
      DATA(lv_cur) = COND waers( WHEN <d>-hwaer IS NOT INITIAL THEN <d>-hwaer
                                 ELSE mo_util->get_plant_local_currency( <d>-plant ) ).
      DATA(lv_fx)  = mo_util->get_fx_factor( iv_from = lv_cur iv_to = mo_util->mv_group_curr iv_werks = <d>-plant ).
      DATA(lv_q)   = CONV decfloat34( <d>-producedqty ).

      DATA(lv_rm)   = CONV decfloat34( <d>-rm_cost ).
      DATA(lv_pm)   = CONV decfloat34( <d>-pm_cost ).
      DATA(lv_pf)   = CONV decfloat34( <d>-perfume_cost ).
      DATA(lv_cv)   = COND decfloat34( WHEN <d>-conv_cost <> 0 THEN <d>-conv_cost
                        ELSE <d>-machine_cost + <d>-labour_cost + <d>-power_cost + <d>-steam_cost + <d>-oth_cost ).
      " ACT_LANDED is a value PER PIECE (ACT_LANDED x quantity = CURR1 in every row): make it a total with the quantity
      DATA(lv_ld) = CONV decfloat34( <d>-act_landed ) * lv_q.
      " conversion split (EDSK9B0EU6): machine, labour, power, steam, conversion cost element, other
      DATA(lv_mc) = CONV decfloat34( <d>-machine_cost ).
      DATA(lv_lb) = CONV decfloat34( <d>-labour_cost ).
      DATA(lv_pw) = CONV decfloat34( <d>-power_cost ).
      DATA(lv_st) = CONV decfloat34( <d>-steam_cost ).
      DATA(lv_ce) = CONV decfloat34( <d>-conv_cost ).
      DATA(lv_ot) = CONV decfloat34( <d>-oth_cost ).
      IF <d>-conv_cost <> 0.                                 " as the conversion total above: the cost element alone when it is posted
        CLEAR: lv_mc, lv_lb, lv_pw, lv_st, lv_ot.
      ENDIF.
      IF mv_basis = 'UNIT'.                                  " the cost fields are per unit: make them totals
        lv_rm = lv_rm * lv_q. lv_pm = lv_pm * lv_q. lv_pf = lv_pf * lv_q. lv_cv = lv_cv * lv_q.
        lv_mc = lv_mc * lv_q. lv_lb = lv_lb * lv_q. lv_pw = lv_pw * lv_q. lv_st = lv_st * lv_q. lv_ce = lv_ce * lv_q. lv_ot = lv_ot * lv_q.
      ELSEIF mv_fixrev = abap_true AND lv_q < 0 AND ( lv_rm > 0 OR lv_pm > 0 ).
        lv_rm = - lv_rm. lv_pm = - lv_pm. lv_pf = - lv_pf. lv_cv = - lv_cv.        " reversal with a positive cost
        lv_mc = - lv_mc. lv_lb = - lv_lb. lv_pw = - lv_pw. lv_st = - lv_st. lv_ce = - lv_ce. lv_ot = - lv_ot.
      ENDIF.

      IF lv_first = abap_true.                               " quantity once per document
        <a>-docs = <a>-docs + 1.
        <a>-qty  = <a>-qty + lv_q.
        IF lo_uq IS BOUND AND <d>-processorder IS NOT INITIAL.  " activity quantities: per piece of the order x pieces of this receipt
          DATA(ls_pu) = lo_uq->per_unit( iv_aufnr = <d>-processorder iv_mtart = <d>-materialtype ).
          <a>-q_mach = <a>-q_mach + ls_pu-mach * lv_q. <a>-q_lab = <a>-q_lab + ls_pu-lab * lv_q. <a>-q_pow = <a>-q_pow + ls_pu-pow * lv_q.
          <a>-q_stm = <a>-q_stm + ls_pu-stm * lv_q. <a>-q_cvel = <a>-q_cvel + ls_pu-cvel * lv_q.
        ENDIF.
        INSERT VALUE #( matnr = <d>-material werks = <d>-plant charg = <d>-batch ) INTO TABLE lt_batch.
        APPEND VALUE #( rowid = lines( et_doc ) + 1 mblnr = <d>-materialdocument mjahr = <d>-matdocyear
                        werks = <d>-plant matnr = <d>-material charg = <d>-batch budat = <d>-postingdate
                        aufnr = <d>-processorder via = <d>-producedvia qty = lv_q uom = <d>-baseunit
                        hwaer = lv_cur fx_inr = lv_fx rows = 0 ) TO et_doc.
      ENDIF.
      ASSIGN et_doc[ lines( et_doc ) ] TO <doc>.
      <doc>-rows = <doc>-rows + 1.
      IF <doc>-rows = 2.
        <a>-dup_docs = <a>-dup_docs + 1.                     " a document with several PO-cost rows
      ENDIF.

      IF mv_rows = 'SUM' OR lv_first = abap_true.            " FIRST = take only the first PO-cost row
        <a>-rm     = <a>-rm     + lv_rm * lv_fx.
        <a>-pm     = <a>-pm     + lv_pm * lv_fx.
        <a>-perf   = <a>-perf   + lv_pf * lv_fx.
        <a>-conv   = <a>-conv   + lv_cv * lv_fx.
        <a>-landed = <a>-landed + lv_ld * lv_fx.
        <a>-mach = <a>-mach + lv_mc * lv_fx. <a>-lab = <a>-lab + lv_lb * lv_fx. <a>-pow = <a>-pow + lv_pw * lv_fx.
        <a>-stm = <a>-stm + lv_st * lv_fx. <a>-cvel = <a>-cvel + lv_ce * lv_fx. <a>-oth = <a>-oth + lv_ot * lv_fx.
        <doc>-rm   = <doc>-rm + lv_rm * lv_fx.   <doc>-pm   = <doc>-pm + lv_pm * lv_fx.
        <doc>-perf = <doc>-perf + lv_pf * lv_fx. <doc>-conv = <doc>-conv + lv_cv * lv_fx.
        <doc>-landed = <doc>-landed + lv_ld * lv_fx.
      ENDIF.
    ENDLOOP.

    LOOP AT lt_batch INTO DATA(ls_b).
      READ TABLE lt_agg ASSIGNING <a> WITH TABLE KEY matnr = ls_b-matnr werks = ls_b-werks.
      IF sy-subrc = 0. <a>-batches = <a>-batches + 1. ENDIF.
    ENDLOOP.
    LOOP AT lt_agg ASSIGNING <a>.
      APPEND <a> TO et_act.
      IF <a>-dup_docs > 0.
        APPEND |{ <a>-matnr ALPHA = OUT }/{ <a>-werks }: { <a>-dup_docs } document(s) have several PO-cost rows (quantity counted once, costs { mv_rows })| TO et_msg.
      ENDIF.
    ENDLOOP.
    SORT et_act BY werks matnr.
    IF lo_uq IS BOUND. ms_units = lo_uq->ms_units. ENDIF.
  ENDMETHOD.
ENDCLASS.
