CLASS zcl_mm_bom_cost_plan DEFINITION PUBLIC CREATE PUBLIC.

  PUBLIC SECTION.
    TYPES: ty_qty   TYPE p LENGTH 13 DECIMALS 3,
           ty_t_qty TYPE STANDARD TABLE OF ty_qty WITH DEFAULT KEY.

    TYPES: BEGIN OF ty_planrow,
             plan1 TYPE zdesc,
             matnr TYPE matnr,
             werks TYPE werks_d,
             land1 TYPE land1,
             mth   TYPE ty_t_qty,          " 12 entries, April .. March
             total TYPE ty_qty,
           END OF ty_planrow.
    TYPES ty_t_planrow TYPE STANDARD TABLE OF ty_planrow WITH DEFAULT KEY.

    TYPES: BEGIN OF ty_pv,
             matnr TYPE matnr,
             werks TYPE werks_d,
             stlal TYPE stalt,
             adatu TYPE mkal-adatu,
           END OF ty_pv,
           BEGIN OF ty_bom,
             matnr TYPE matnr,
             werks TYPE werks_d,
             stlal TYPE stalt,
             bmeng TYPE stko-bmeng,
           END OF ty_bom.
    TYPES: ty_t_pv  TYPE STANDARD TABLE OF ty_pv  WITH DEFAULT KEY,
           ty_t_bom TYPE STANDARD TABLE OF ty_bom WITH DEFAULT KEY.

    METHODS constructor
      IMPORTING is_par  TYPE zif_mm_bom_cost_types=>ty_params
                io_util TYPE REF TO zcl_mm_bom_cost_util
                io_bom  TYPE REF TO zcl_mm_bom_cost_bom OPTIONAL.

    METHODS read_plan
      RETURNING VALUE(rt_plan) TYPE ty_t_planrow.

    METHODS check_size
      IMPORTING it_plan TYPE ty_t_planrow.

    METHODS build_items
      IMPORTING it_plan  TYPE ty_t_planrow
      EXPORTING et_items TYPE zif_mm_bom_cost_types=>ty_t_item.

    METHODS apply_actual_rates
      CHANGING ct_item TYPE zif_mm_bom_cost_types=>ty_t_item.

    METHODS fg_checks
      IMPORTING it_plan       TYPE ty_t_planrow
      RETURNING VALUE(rt_log) TYPE zmm_cost_bom_tt_plancheck.

    METHODS item_checks
      IMPORTING it_item       TYPE zif_mm_bom_cost_types=>ty_t_item
      RETURNING VALUE(rt_log) TYPE zmm_cost_bom_tt_plancheck.

    METHODS component_summary
      IMPORTING it_item        TYPE zif_mm_bom_cost_types=>ty_t_item
      RETURNING VALUE(rt_rows) TYPE zmm_cost_bom_tt_plansum.

    METHODS wip_breakup
      IMPORTING it_plan        TYPE ty_t_planrow
      RETURNING VALUE(rt_rows) TYPE zmm_cost_bom_tt_planwip.

    METHODS list_entries
      RETURNING VALUE(rt_rows) TYPE zmm_cost_bom_tt_plan.

    METHODS list_heads
      RETURNING VALUE(rt_rows) TYPE zmm_cost_bom_tt_planhead.

    METHODS upload
      CHANGING cs_head    TYPE zmm_cost_bom_s_planupload
               ct_entries TYPE zmm_cost_bom_tt_plan.

    METHODS update_entry
      IMPORTING is_entry TYPE zmm_cost_bom_s_plan.

    METHODS delete_entry
      IMPORTING iv_plan  TYPE zdesc
                iv_matnr TYPE matnr
                iv_werks TYPE werks_d
                iv_land1 TYPE land1.

  PRIVATE SECTION.
    TYPES: BEGIN OF ty_node,
             stufe    TYPE stpox-stufe,
             wegxx    TYPE stpox-wegxx,
             vwegx    TYPE stpox-vwegx,
             ttidx    TYPE stpox-ttidx,
             bmtyp    TYPE stpox-bmtyp,
             idnrk    TYPE stpox-idnrk,
             xtlal    TYPE stpox-xtlal,
             level    TYPE i,
             parent   TYPE matnr,
             pseq     TYPE i,
             haschild TYPE abap_bool,
             meins    TYPE meins,
             mtart    TYPE mara-mtart,
             postp    TYPE stpox-postp,
             werks    TYPE werks_d,
             qty      TYPE ty_t_qty,
             " (14.12.2026) rows of an assembly broken with the BOM of the plant of its last production carry their own source
             src      TYPE c LENGTH 8,
             src_werks TYPE werks_d,
             src_date TYPE d,
             stlal    TYPE stalt,
           END OF ty_node.

    TYPES: BEGIN OF ty_nkey,
             stufe TYPE stpox-stufe,
             wegxx TYPE stpox-wegxx,
             vwegx TYPE stpox-vwegx,
             ttidx TYPE stpox-ttidx,
             bmtyp TYPE stpox-bmtyp,
             idnrk TYPE stpox-idnrk,
             xtlal TYPE stpox-xtlal,
             xid   TYPE i,                 " which explosion (0 = the FG's own, n = a borrowed assembly BOM)
             seq   TYPE i,
           END OF ty_nkey.

    " (14.12.2026) a leaf of the explosion that may be an assembly without a BOM in its plant: broken with the BOM of the plant of its last production
    TYPES: BEGIN OF ty_cand,
             matnr  TYPE matnr,
             werks  TYPE werks_d,
             pseq   TYPE i,                " kept ancestor (or the leaf itself when kept) the children hang under
             plevel TYPE i,
             pmat   TYPE matnr,
             chain  TYPE string,           " |M1|M2| materials above it: stops a BOM that contains itself
             qty    TYPE ty_t_qty,
           END OF ty_cand,
           ty_t_cand TYPE HASHED TABLE OF ty_cand WITH UNIQUE KEY matnr werks pseq plevel pmat,
           ty_t_node TYPE STANDARD TABLE OF ty_node WITH DEFAULT KEY,
           ty_t_nidx TYPE HASHED TABLE OF ty_nkey WITH UNIQUE KEY stufe wegxx vwegx ttidx bmtyp idnrk xtlal xid,
           ty_t_stb  TYPE STANDARD TABLE OF stpox WITH DEFAULT KEY.

    TYPES: BEGIN OF ty_marc, matnr TYPE matnr, werks TYPE werks_d, sobsl TYPE marc-sobsl, END OF ty_marc,
           BEGIN OF ty_fgm,  matnr TYPE matnr, meins TYPE meins, END OF ty_fgm,
             BEGIN OF ty_auth, werks TYPE werks_d, ok TYPE abap_bool, END OF ty_auth.

    TYPES: BEGIN OF ty_fb,
             matnr     TYPE matnr,
             werks     TYPE werks_d,       " target plant (no BOM)
             src_werks TYPE werks_d,       " plant of the last production
             stlal     TYPE stalt,
             bmeng     TYPE stko-bmeng,
             last_date TYPE d,
           END OF ty_fb.
    TYPES ty_t_fb TYPE STANDARD TABLE OF ty_fb WITH DEFAULT KEY.

    TYPES: BEGIN OF ty_asm,
             matnr TYPE matnr,
             werks TYPE werks_d,
             found TYPE abap_bool,
             fb    TYPE ty_fb,
           END OF ty_asm.

    TYPES: BEGIN OF ty_wb,
             matnr TYPE matnr,
             werks TYPE werks_d,
             stlal TYPE stalt,
             idnrk TYPE matnr,
             menge TYPE p LENGTH 15 DECIMALS 5,
             bmeng TYPE p LENGTH 15 DECIMALS 5,
           END OF ty_wb.

    DATA: ms_par  TYPE zif_mm_bom_cost_types=>ty_params,
          mo_util TYPE REF TO zcl_mm_bom_cost_util,
          mo_bom  TYPE REF TO zcl_mm_bom_cost_bom,
          mr_pkg  TYPE zif_mm_bom_cost_types=>ty_r_mtart,
          mr_rm   TYPE zif_mm_bom_cost_types=>ty_r_mtart,
          mv_seq  TYPE i,
          mt_fgm  TYPE HASHED TABLE OF ty_fgm WITH UNIQUE KEY matnr,
          mt_auth TYPE HASHED TABLE OF ty_auth WITH UNIQUE KEY werks,
          mt_asm  TYPE HASHED TABLE OF ty_asm WITH UNIQUE KEY matnr werks.

    METHODS to_range
      IMPORTING iv_list         TYPE string
      RETURNING VALUE(rt_range) TYPE zif_mm_bom_cost_types=>ty_r_mtart.

    METHODS keep
      IMPORTING iv_mtart       TYPE mara-mtart
      RETURNING VALUE(rv_keep) TYPE abap_bool.

    METHODS plant_ok
      IMPORTING iv_werks     TYPE werks_d
      RETURNING VALUE(rv_ok) TYPE abap_bool.

    METHODS add_msg
      IMPORTING iv_matnr TYPE matnr
                iv_werks TYPE werks_d
                iv_msg   TYPE csequence.

    METHODS explode_group
      IMPORTING is_row       TYPE ty_planrow
                iv_src_werks TYPE werks_d
                iv_stlal     TYPE stalt
                iv_bmeng     TYPE stko-bmeng
                iv_src       TYPE csequence
                iv_src_date  TYPE d OPTIONAL
      EXPORTING ev_ok        TYPE abap_bool
      CHANGING  ct_items     TYPE zif_mm_bom_cost_types=>ty_t_item.

    METHODS find_fallbacks
      IMPORTING it_need TYPE ty_t_planrow
      EXPORTING et_fb   TYPE ty_t_fb.

    "! (14.12.2026) takes the lines of one BOM explosion into the node list (qty per month); with iv_cand it also collects the leaves that may be assemblies
    METHODS absorb
      IMPORTING it_stb        TYPE ty_t_stb
                iv_m          TYPE i
                iv_xid        TYPE i
                iv_base_level TYPE i
                iv_base_seq   TYPE i
                iv_base_mat   TYPE matnr
                iv_chain      TYPE string
                iv_src        TYPE csequence OPTIONAL
                iv_src_werks  TYPE werks_d OPTIONAL
                iv_src_date   TYPE d OPTIONAL
                iv_stlal      TYPE stalt OPTIONAL
                iv_cand       TYPE abap_bool
      CHANGING  ct_nodes      TYPE ty_t_node
                ct_idx        TYPE ty_t_nidx
                ct_cand       TYPE ty_t_cand.

    "! (14.12.2026) for leaves: has the plant no BOM of it while another plant that produced it last has one (filled into mt_asm)
    METHODS asm_resolve
      IMPORTING it_cand TYPE ty_t_cand.

    METHODS check_one
      IMPORTING iv_plan  TYPE zdesc
                iv_matnr TYPE matnr
                iv_chk   TYPE matnr
                iv_werks TYPE werks_d
                iv_kind  TYPE csequence
                it_pv    TYPE ty_t_pv
                it_bom   TYPE ty_t_bom
      CHANGING  ct_log   TYPE zmm_cost_bom_tt_plancheck.

    METHODS add_wip_row
      IMPORTING is_row      TYPE ty_planrow
                is_wb       TYPE ty_wb
                iv_scheme50 TYPE abap_bool
                iv_ntgew    TYPE mara-ntgew
                iv_gewei    TYPE mara-gewei
                iv_fg_txt   TYPE maktx
                iv_comp_txt TYPE maktx
      CHANGING  ct_rows     TYPE zmm_cost_bom_tt_planwip.
ENDCLASS.



CLASS ZCL_MM_BOM_COST_PLAN IMPLEMENTATION.


  METHOD add_msg.
*** inactive new ***
    CHECK mo_bom IS BOUND.
    mo_bom->add_skip( iv_matnr = iv_matnr
                      iv_werks = iv_werks
                      iv_msg   = iv_msg ).
  ENDMETHOD.


  METHOD add_wip_row.
    DATA: ls_out   TYPE zmm_cost_bom_s_planwip,
          lv_ratio TYPE decfloat34,
          lv_q     TYPE ty_qty,
          lv_i     TYPE i,
          lv_name  TYPE string.
    FIELD-SYMBOLS <m> TYPE any.

    IF is_wb-bmeng <= 0.
      RETURN.
    ENDIF.
    ls_out-plan1    = is_row-plan1.
    ls_out-matnr    = is_row-matnr.
    ls_out-werks    = is_row-werks.
    ls_out-land1    = is_row-land1.
    ls_out-ntgew    = iv_ntgew.
    ls_out-gewei    = iv_gewei.
    ls_out-fg_txt   = iv_fg_txt.
    ls_out-comp     = is_wb-idnrk.
    ls_out-comp_txt = iv_comp_txt.

    lv_ratio = is_wb-menge / is_wb-bmeng.
    IF iv_scheme50 = abap_true.
      lv_ratio = lv_ratio * 2.
    ENDIF.

    DO 12 TIMES.
      lv_i = sy-index.
      READ TABLE is_row-mth INTO lv_q INDEX lv_i.
      CHECK sy-subrc = 0.
      lv_name = |QM{ lv_i }|.
      ASSIGN COMPONENT lv_name OF STRUCTURE ls_out TO <m>.
      IF <m> IS ASSIGNED.
        <m> = lv_q * lv_ratio.
      ENDIF.
      ls_out-qtot = ls_out-qtot + lv_q * lv_ratio.
    ENDDO.
    APPEND ls_out TO ct_rows.
  ENDMETHOD.


  METHOD apply_actual_rates.
    TYPES: BEGIN OF ty_act,
             matnr TYPE matnr,
             werks TYPE werks_d,
             meins TYPE meins,
             menge TYPE p LENGTH 15 DECIMALS 3,
             dmbtr TYPE p LENGTH 15 DECIMALS 2,
           END OF ty_act,
           BEGIN OF ty_rc,
             matnr    TYPE matnr,
             werks    TYPE werks_d,
             meins    TYPE meins,
             rate     TYPE p LENGTH 13 DECIMALS 6,
             rate_inr TYPE p LENGTH 13 DECIMALS 6,
           END OF ty_rc.
    DATA: lt_keys TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_act  TYPE STANDARD TABLE OF ty_act,
          ls_act  TYPE ty_act,
          lt_rc   TYPE HASHED TABLE OF ty_rc WITH UNIQUE KEY matnr werks meins,
          ls_rc   TYPE ty_rc,
          lv_qty  TYPE p LENGTH 15 DECIMALS 3,
          lv_amt  TYPE p LENGTH 15 DECIMALS 2,
          lv_f    TYPE decfloat34,
          lv_fi   TYPE decfloat34,
          lv_lc   TYPE waers.
    FIELD-SYMBOLS <it> TYPE zif_mm_bom_cost_types=>ty_item.

    CHECK ms_par-budat IS NOT INITIAL.

    LOOP AT ct_item ASSIGNING <it>.
      APPEND VALUE #( matnr = <it>-idnrk werks = <it>-werks ) TO lt_keys.
    ENDLOOP.
    SORT lt_keys BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING matnr werks.
    CHECK lt_keys IS NOT INITIAL.

    SELECT matnr, werks, meins, menge, dmbtr FROM mseg
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr
        AND werks = @lt_keys-werks
        AND budat_mkpf IN @ms_par-budat
        AND shkzg = 'S'
        AND dmbtr <> 0
      INTO TABLE @DATA(lt_raw).
    LOOP AT lt_raw INTO DATA(ls_raw).
      CLEAR ls_act.
      ls_act-matnr = ls_raw-matnr.
      ls_act-werks = ls_raw-werks.
      ls_act-meins = ls_raw-meins.
      ls_act-menge = ls_raw-menge.
      ls_act-dmbtr = ls_raw-dmbtr.
      COLLECT ls_act INTO lt_act.
    ENDLOOP.
    CHECK lt_act IS NOT INITIAL.

    LOOP AT ct_item ASSIGNING <it>.
      READ TABLE lt_rc INTO ls_rc WITH TABLE KEY matnr = <it>-idnrk werks = <it>-werks meins = <it>-meins.
      IF sy-subrc <> 0.
        CLEAR: ls_rc, lv_qty, lv_amt.
        ls_rc-matnr = <it>-idnrk.
        ls_rc-werks = <it>-werks.
        ls_rc-meins = <it>-meins.
        LOOP AT lt_act INTO ls_act WHERE matnr = <it>-idnrk AND werks = <it>-werks.
          IF ls_act-meins = <it>-meins.
            lv_f = 1.
          ELSE.
            lv_f = mo_util->get_uom_factor( iv_matnr = <it>-idnrk iv_from = ls_act-meins iv_to = <it>-meins ).
          ENDIF.
          IF lv_f > 0.
            lv_qty = lv_qty + ls_act-menge * lv_f.
            lv_amt = lv_amt + ls_act-dmbtr.
          ENDIF.
        ENDLOOP.
        IF lv_qty > 0.
          ls_rc-rate = lv_amt / lv_qty.
          lv_lc = mo_util->get_plant_local_currency( <it>-werks ).
          lv_fi = mo_util->get_fx_factor( iv_from = lv_lc iv_to = mo_util->mv_group_curr iv_werks = <it>-werks ).
          ls_rc-rate_inr = ls_rc-rate * lv_fi.
        ENDIF.
        INSERT ls_rc INTO TABLE lt_rc.
      ENDIF.
      <it>-act_rate_pc     = ls_rc-rate.
      <it>-act_rate_pc_inr = ls_rc-rate_inr.
    ENDLOOP.
  ENDMETHOD.


  METHOD build_items.
    DATA: lt_keys    TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_bom     TYPE ty_t_bom,
          lt_pv      TYPE ty_t_pv,
          lt_marc    TYPE STANDARD TABLE OF ty_marc,
          lt_mara    TYPE STANDARD TABLE OF ty_fgm,
          lt_pending TYPE ty_t_planrow,
          lt_fb      TYPE ty_t_fb,
          ls_row     TYPE ty_planrow,
          ls_bom     TYPE ty_bom,
          ls_marc    TYPE ty_marc,
          ls_fb      TYPE ty_fb,
          lv_found   TYPE abap_bool,
          lv_ok      TYPE abap_bool,
          lv_msg     TYPE string.

    CLEAR et_items.
    LOOP AT it_plan INTO ls_row.
      APPEND VALUE #( matnr = ls_row-matnr werks = ls_row-werks ) TO lt_keys.
    ENDLOOP.
    SORT lt_keys BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING matnr werks.
    CHECK lt_keys IS NOT INITIAL.

    " active BOM alternatives (one row per alternative)
    SELECT matnr, werks, stlal, bmeng FROM zbomact
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
        AND stlst = '01' AND stlan = '1'
      INTO TABLE @lt_bom.
    SORT lt_bom BY matnr werks stlal.
    DELETE ADJACENT DUPLICATES FROM lt_bom COMPARING matnr werks stlal.

    " latest active production version per material / plant
    SELECT matnr, werks, stlal, adatu FROM mkal
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
        AND stlan = '1' AND mksp <> '1'
        AND adatu <= @sy-datum AND bdatu >= @sy-datum
      INTO TABLE @lt_pv.
    SORT lt_pv BY matnr ASCENDING werks ASCENDING adatu DESCENDING.
    DELETE ADJACENT DUPLICATES FROM lt_pv COMPARING matnr werks.

    SELECT matnr, werks, sobsl FROM marc
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
      INTO TABLE @lt_marc.
    SORT lt_marc BY matnr werks.

    SELECT matnr, meins FROM mara
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr
      INTO TABLE @lt_mara.
    CLEAR mt_fgm.
    INSERT LINES OF lt_mara INTO TABLE mt_fgm.

    "---- pass 1: own plant
    LOOP AT it_plan INTO ls_row.
      IF ls_row-total <= 0.
        add_msg( iv_matnr = ls_row-matnr iv_werks = ls_row-werks iv_msg = 'No planned quantity in any month' ).
        CONTINUE.
      ENDIF.
      lv_found = abap_false.
      LOOP AT lt_bom INTO ls_bom WHERE matnr = ls_row-matnr AND werks = ls_row-werks.
        " report rule: outside the base plant only alternatives of an active
        " production version are used, unless special procurement is 30
        IF ms_par-all_boms = abap_false AND ls_bom-werks <> ms_par-base_plant.
          READ TABLE lt_pv TRANSPORTING NO FIELDS
               WITH KEY matnr = ls_bom-matnr werks = ls_bom-werks stlal = ls_bom-stlal.
          IF sy-subrc <> 0.
            READ TABLE lt_marc INTO ls_marc
                 WITH KEY matnr = ls_bom-matnr werks = ls_bom-werks BINARY SEARCH.
            IF sy-subrc = 0 AND ls_marc-sobsl <> '30'.
              CONTINUE.
            ENDIF.
          ENDIF.
        ENDIF.
        explode_group( EXPORTING is_row       = ls_row
                                 iv_src_werks = ls_row-werks
                                 iv_stlal     = ls_bom-stlal
                                 iv_bmeng     = ls_bom-bmeng
                                 iv_src       = 'OWN'
                       IMPORTING ev_ok        = lv_ok
                       CHANGING  ct_items     = et_items ).
        IF lv_ok = abap_true.
          lv_found = abap_true.
        ENDIF.
      ENDLOOP.
      IF lv_found = abap_false.
        APPEND ls_row TO lt_pending.
      ENDIF.
    ENDLOOP.

    "---- pass 2: no usable BOM -> plant of the last production
    CHECK lt_pending IS NOT INITIAL.
    IF ms_par-fallback = abap_true.
      find_fallbacks( EXPORTING it_need = lt_pending IMPORTING et_fb = lt_fb ).
    ENDIF.

    LOOP AT lt_pending INTO ls_row.
      READ TABLE lt_fb INTO ls_fb WITH KEY matnr = ls_row-matnr werks = ls_row-werks.
      IF sy-subrc = 0.
        explode_group( EXPORTING is_row       = ls_row
                                 iv_src_werks = ls_fb-src_werks
                                 iv_stlal     = ls_fb-stlal
                                 iv_bmeng     = ls_fb-bmeng
                                 iv_src       = 'LASTPROD'
                                 iv_src_date  = ls_fb-last_date
                       IMPORTING ev_ok        = lv_ok
                       CHANGING  ct_items     = et_items ).
        IF lv_ok = abap_true.
          lv_msg = |BOM from plant { ls_fb-src_werks } (last production { ls_fb-last_date DATE = USER })|.
          add_msg( iv_matnr = ls_row-matnr iv_werks = ls_row-werks iv_msg = lv_msg ).
        ENDIF.
      ELSEIF ms_par-fallback = abap_true.
        add_msg( iv_matnr = ls_row-matnr iv_werks = ls_row-werks
                 iv_msg = 'No BOM here and no production history with a BOM' ).
      ELSE.
        add_msg( iv_matnr = ls_row-matnr iv_werks = ls_row-werks iv_msg = 'No usable BOM in this plant' ).
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD check_one.
    DATA: lv_npv   TYPE i,
          lv_nbom  TYPE i,
          lv_match TYPE abap_bool,
          ls_pv    TYPE ty_pv,
          ls_bom   TYPE ty_bom.

    LOOP AT it_pv INTO ls_pv WHERE matnr = iv_chk AND werks = iv_werks.
      lv_npv = lv_npv + 1.
    ENDLOOP.
    LOOP AT it_bom INTO ls_bom WHERE matnr = iv_chk AND werks = iv_werks.
      lv_nbom = lv_nbom + 1.
    ENDLOOP.

    IF lv_npv > 1.
      APPEND VALUE #( plan1 = iv_plan matnr = iv_matnr werks = iv_werks kind = iv_kind comp = iv_chk
                      msg = 'Multiple Prod Ver Active' ) TO ct_log.
    ELSEIF lv_npv = 0.
      APPEND VALUE #( plan1 = iv_plan matnr = iv_matnr werks = iv_werks kind = iv_kind comp = iv_chk
                      msg = 'No prod version exists, or all prod versions are locked' ) TO ct_log.
    ENDIF.
    IF lv_nbom > 1.
      APPEND VALUE #( plan1 = iv_plan matnr = iv_matnr werks = iv_werks kind = iv_kind comp = iv_chk
                      msg = 'Multiple BoM Active' ) TO ct_log.
    ELSEIF lv_nbom = 0.
      APPEND VALUE #( plan1 = iv_plan matnr = iv_matnr werks = iv_werks kind = iv_kind comp = iv_chk
                      msg = 'No BoM exists, or all BoMs are inactive' ) TO ct_log.
    ENDIF.

    IF lv_npv > 0 AND lv_nbom > 0.
      LOOP AT it_pv INTO ls_pv WHERE matnr = iv_chk AND werks = iv_werks.
        READ TABLE it_bom TRANSPORTING NO FIELDS
             WITH KEY matnr = iv_chk werks = iv_werks stlal = ls_pv-stlal.
        IF sy-subrc = 0.
          lv_match = abap_true.
          EXIT.
        ENDIF.
      ENDLOOP.
      IF lv_match = abap_false.
        APPEND VALUE #( plan1 = iv_plan matnr = iv_matnr werks = iv_werks kind = iv_kind comp = iv_chk
                        msg = 'Alt BoM maintained in Pver is inactive' ) TO ct_log.
      ENDIF.
    ENDIF.
  ENDMETHOD.


  METHOD check_size.
    DATA(lv_max) = CONV i( mo_util->cfg( iv_key = 'PLAN_MAX_ROWS' iv_default = '30' ) ).
    DATA(lv_cnt) = lines( it_plan ).
    IF lv_cnt > lv_max.
*      RAISE EXCEPTION TYPE zcx_mm_bom_cost
*        EXPORTING iv_text = |{ lv_cnt } plan rows selected - the maximum per request is { lv_max } (each row runs up to 12 BOM explosions). Narrow the selection.|.
    ENDIF.
  ENDMETHOD.


  METHOD component_summary.
    TYPES: BEGIN OF ty_agg,
             comp  TYPE matnr,
             werks TYPE werks_d,
             qm1   TYPE ty_qty, qm2  TYPE ty_qty, qm3  TYPE ty_qty, qm4  TYPE ty_qty,
             qm5   TYPE ty_qty, qm6  TYPE ty_qty, qm7  TYPE ty_qty, qm8  TYPE ty_qty,
             qm9   TYPE ty_qty, qm10 TYPE ty_qty, qm11 TYPE ty_qty, qm12 TYPE ty_qty,
             tot   TYPE ty_qty,
           END OF ty_agg,
           BEGIN OF ty_attr,
             comp  TYPE matnr,
             werks TYPE werks_d,
             meins TYPE meins,
             mtart TYPE mara-mtart,
             hrkft TYPE hrkft,
           END OF ty_attr,
           BEGIN OF ty_stk,
             matnr TYPE matnr,
             werks TYPE werks_d,
             lbkum TYPE mbew-lbkum,
             salk3 TYPE mbew-salk3,
           END OF ty_stk,
           BEGIN OF ty_poq,
             matnr TYPE matnr,
             werks TYPE werks_d,
             po    TYPE p LENGTH 15 DECIMALS 3,
             del   TYPE p LENGTH 15 DECIMALS 3,
           END OF ty_poq.
    DATA: lt_agg   TYPE STANDARD TABLE OF ty_agg,
          ls_agg   TYPE ty_agg,
          lt_attr  TYPE HASHED TABLE OF ty_attr WITH UNIQUE KEY comp werks,
          lt_stk   TYPE STANDARD TABLE OF ty_stk,
          ls_stk   TYPE ty_stk,
          lt_poq   TYPE STANDARD TABLE OF ty_poq,
          ls_poq   TYPE ty_poq,
          lt_keys  TYPE zif_mm_bom_cost_types=>ty_head_tab,
          ls_out   TYPE zmm_cost_bom_s_plansum,
          lv_i     TYPE i,
          lv_name  TYPE string,
          lv_name2 TYPE string.
    FIELD-SYMBOLS: <it> TYPE zif_mm_bom_cost_types=>ty_item,
                   <a>  TYPE any,
                   <o>  TYPE any.

    " 1. leaf rows only (a parent would double count its children)
    LOOP AT it_item ASSIGNING <it> WHERE haschild IS INITIAL.
      CLEAR ls_agg.
      ls_agg-comp  = <it>-idnrk.
      ls_agg-werks = <it>-werks.
      DO 12 TIMES.
        lv_i = sy-index.
        lv_name  = |QTY_M{ lv_i }|.
        lv_name2 = |QM{ lv_i }|.
        ASSIGN COMPONENT lv_name OF STRUCTURE <it> TO <a>.
        ASSIGN COMPONENT lv_name2 OF STRUCTURE ls_agg TO <o>.
        IF <a> IS ASSIGNED AND <o> IS ASSIGNED.
          <o> = <a>.
        ENDIF.
      ENDDO.
      ls_agg-tot = <it>-qty_tot.
      COLLECT ls_agg INTO lt_agg.
      INSERT VALUE ty_attr( comp = <it>-idnrk werks = <it>-werks meins = <it>-meins
                            mtart = <it>-mtart hrkft = <it>-comp_ogrp ) INTO TABLE lt_attr.
      APPEND VALUE #( matnr = <it>-idnrk werks = <it>-werks ) TO lt_keys.
    ENDLOOP.
    CHECK lt_agg IS NOT INITIAL.
    SORT lt_keys BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING matnr werks.

    " 2. valuated stock
    SELECT matnr, bwkey, lbkum, salk3 FROM mbew
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND bwkey = @lt_keys-werks
      INTO TABLE @DATA(lt_mbew).
    LOOP AT lt_mbew INTO DATA(ls_mbew).
      CLEAR ls_stk.
      ls_stk-matnr = ls_mbew-matnr.
      ls_stk-werks = ls_mbew-bwkey.
      ls_stk-lbkum = ls_mbew-lbkum.
      ls_stk-salk3 = ls_mbew-salk3.
      COLLECT ls_stk INTO lt_stk.
    ENDLOOP.

    " 3. PO quantity and delivered quantity (history of goods movements)
    SELECT ebeln, ebelp, matnr, werks, menge FROM ekpo
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks AND loekz = @space
      INTO TABLE @DATA(lt_po).
    SORT lt_po BY ebeln ebelp.
    LOOP AT lt_po INTO DATA(ls_po).
      CLEAR ls_poq.
      ls_poq-matnr = ls_po-matnr.
      ls_poq-werks = ls_po-werks.
      ls_poq-po    = ls_po-menge.
      COLLECT ls_poq INTO lt_poq.
    ENDLOOP.
    IF lt_po IS NOT INITIAL.
      SELECT ebeln, ebelp, shkzg, menge FROM ekbe
        FOR ALL ENTRIES IN @lt_po
        WHERE ebeln = @lt_po-ebeln AND ebelp = @lt_po-ebelp AND vgabe = '1'
        INTO TABLE @DATA(lt_hist).
      LOOP AT lt_hist INTO DATA(ls_h).
        READ TABLE lt_po INTO ls_po WITH KEY ebeln = ls_h-ebeln ebelp = ls_h-ebelp BINARY SEARCH.
        CHECK sy-subrc = 0.
        CLEAR ls_poq.
        ls_poq-matnr = ls_po-matnr.
        ls_poq-werks = ls_po-werks.
        IF ls_h-shkzg = 'S'.
          ls_poq-del = ls_h-menge.
        ELSE.
          ls_poq-del = - ls_h-menge.
        ENDIF.
        COLLECT ls_poq INTO lt_poq.
      ENDLOOP.
    ENDIF.

    " 4. descriptions
    DATA(lt_mk) = VALUE zif_mm_bom_cost_types=>ty_head_tab( FOR <k> IN lt_keys ( matnr = <k>-matnr ) ).
    SORT lt_mk BY matnr.
    DELETE ADJACENT DUPLICATES FROM lt_mk COMPARING matnr.
    SELECT matnr, maktx FROM makt
      FOR ALL ENTRIES IN @lt_mk
      WHERE matnr = @lt_mk-matnr AND spras = @sy-langu
      INTO TABLE @DATA(lt_makt).
    SORT lt_makt BY matnr.

    " 5. rows
    LOOP AT lt_agg INTO ls_agg.
      CLEAR ls_out.
      ls_out-rowid = sy-tabix.
      ls_out-comp  = ls_agg-comp.
      ls_out-werks = ls_agg-werks.
      ls_out-bud_qty = ls_agg-tot.
      DO 12 TIMES.
        lv_i = sy-index.
        lv_name = |QM{ lv_i }|.
        ASSIGN COMPONENT lv_name OF STRUCTURE ls_agg TO <a>.
        ASSIGN COMPONENT lv_name OF STRUCTURE ls_out TO <o>.
        IF <a> IS ASSIGNED AND <o> IS ASSIGNED.
          <o> = <a>.
        ENDIF.
      ENDDO.
      READ TABLE lt_attr ASSIGNING FIELD-SYMBOL(<at>) WITH TABLE KEY comp = ls_agg-comp werks = ls_agg-werks.
      IF sy-subrc = 0.
        ls_out-meins = <at>-meins.
        ls_out-mtart = <at>-mtart.
        ls_out-hrkft = <at>-hrkft.
      ENDIF.
      READ TABLE lt_makt INTO DATA(ls_mk) WITH KEY matnr = ls_agg-comp BINARY SEARCH.
      IF sy-subrc = 0.
        ls_out-comp_txt = ls_mk-maktx.
      ENDIF.
      READ TABLE lt_stk INTO ls_stk WITH KEY matnr = ls_agg-comp werks = ls_agg-werks.
      IF sy-subrc = 0.
        ls_out-lbkum = ls_stk-lbkum.
        ls_out-salk3 = ls_stk-salk3.
      ENDIF.
      READ TABLE lt_poq INTO ls_poq WITH KEY matnr = ls_agg-comp werks = ls_agg-werks.
      IF sy-subrc = 0.
        ls_out-po_qty  = ls_poq-po.
        ls_out-del_qty = ls_poq-del.
        ls_out-rem_qty = ls_poq-po - ls_poq-del.
      ENDIF.
      APPEND ls_out TO rt_rows.
    ENDLOOP.
  ENDMETHOD.


  METHOD constructor.
    ms_par  = is_par.
    mo_util = io_util.
    mo_bom  = io_bom.
    mr_pkg  = to_range( CONV string( mo_util->cfg( iv_key = 'PLAN_PKG_TYPES' iv_default = 'PKGN,VERP' ) ) ).
    mr_rm   = to_range( CONV string( mo_util->cfg( iv_key = 'PLAN_RM_TYPES'  iv_default = 'ROH,WIP' ) ) ).
  ENDMETHOD.


  METHOD delete_entry.
    IF zcl_mm_bom_cost_auth=>check_plan( iv_werks = iv_werks iv_actvt = '06' ) = abap_false.
*      RAISE EXCEPTION TYPE zcx_mm_bom_cost
*        EXPORTING iv_text = 'No authorization to delete plan rows for this plant'.
    ENDIF.
    DELETE FROM zprodplanentry
      WHERE plan1 = @iv_plan AND matnr = @iv_matnr AND werks = @iv_werks AND land1 = @iv_land1.
    IF sy-subrc <> 0.
*      RAISE EXCEPTION TYPE zcx_mm_bom_cost EXPORTING iv_text = 'Plan row not found'.
    ENDIF.
    COMMIT WORK AND WAIT.
  ENDMETHOD.


  METHOD explode_group.
    DATA: lt_stb    TYPE ty_t_stb,
          lt_matcat TYPE STANDARD TABLE OF cscmat,
          lt_nodes  TYPE ty_t_node,
          lt_idx    TYPE ty_t_nidx,
          lt_cand   TYPE ty_t_cand,
          lt_cur    TYPE ty_t_cand,
          ls_node   TYPE ty_node,
          ls_item   TYPE zif_mm_bom_cost_types=>ty_item,
          lv_q      TYPE ty_qty,
          lv_q2     TYPE ty_qty,
          lv_tot    TYPE ty_qty,
          lv_m      TYPE i,
          lv_i      TYPE i,
          lv_rc     TYPE i,
          lv_xid    TYPE i,
          lv_round  TYPE i,
          lv_hit    TYPE abap_bool,
          lv_emeng  TYPE basmn,
          lv_name   TYPE string,
          lv_land1  TYPE land1,
          lv_fgm    TYPE meins,
          lv_chain  TYPE string,
          lv_cand   TYPE abap_bool.
    FIELD-SYMBOLS: <n>  TYPE ty_node,
                   <pn> TYPE ty_node,
                   <c>  TYPE ty_cand,
                   <fm> TYPE any.

    ev_ok = abap_false.
    lv_chain = |\|{ is_row-matnr }\||.
    " assemblies below the FG without a BOM in their plant are broken with the BOM of the plant of their last production (same rule as the FG), when the fallback is on
    lv_cand = ms_par-fallback.

    "---- one explosion per month that has a quantity
    LOOP AT is_row-mth INTO lv_q.
      lv_m = sy-tabix.
      IF lv_q <= 0.
        CONTINUE.
      ENDIF.
      lv_emeng = lv_q.
      CLEAR: lt_stb, lt_matcat.

      CALL FUNCTION 'CS_BOM_EXPL_MAT_V2'
        EXPORTING
          aumgb                 = ms_par-scrap
          auskz                 = 'X'
          capid                 = ms_par-capid
          datuv                 = sy-datum
          mktls                 = 'X'
          mehrs                 = 'X'
          mtnrv                 = is_row-matnr
          rndkz                 = '1'
          emeng                 = lv_emeng
          stlal                 = iv_stlal
          stlan                 = '1'
          stpst                 = 0
          svwvo                 = 'X'
          werks                 = iv_src_werks
          vrsvo                 = 'X'
        TABLES
          stb                   = lt_stb
          matcat                = lt_matcat
        EXCEPTIONS
          alt_not_found         = 1
          call_invalid          = 2
          material_not_found    = 3
          missing_authorization = 4
          no_bom_found          = 5
          no_plant_data         = 6
          no_suitable_bom_found = 7
          conversion_error      = 8
          OTHERS                = 9.
      lv_rc = sy-subrc.

      IF lv_rc <> 0 OR lt_stb IS INITIAL.
        add_msg( iv_matnr = is_row-matnr iv_werks = iv_src_werks
                 iv_msg = SWITCH string( lv_rc
                   WHEN 0 THEN 'BOM has no valid items today'
                   WHEN 1 THEN 'Alternative BOM not found'
                   WHEN 3 THEN 'Material not found'
                   WHEN 4 THEN 'Missing authorization for the BOM'
                   WHEN 5 THEN 'No BOM exists'
                   WHEN 6 THEN 'No plant data for this material'
                   WHEN 7 THEN 'No suitable BOM found for usage / date'
                   ELSE 'BOM explosion failed' ) ).
        ev_ok = abap_false.
        RETURN.
      ENDIF.
      ev_ok = abap_true.

      absorb( EXPORTING it_stb = lt_stb iv_m = lv_m iv_xid = 0 iv_base_level = 0 iv_base_seq = 0 iv_base_mat = is_row-matnr
                        iv_chain = lv_chain iv_cand = lv_cand
              CHANGING  ct_nodes = lt_nodes ct_idx = lt_idx ct_cand = lt_cand ).
    ENDLOOP.

    IF ev_ok = abap_false.
      RETURN.
    ENDIF.

    "---- (14.12.2026) assemblies without a BOM in their plant: BOM of the plant of their last production, at every level (a pass can add assemblies again)
    WHILE lt_cand IS NOT INITIAL AND lv_round < 6.
      lv_round = lv_round + 1.
      lt_cur = lt_cand.
      CLEAR lt_cand.
      asm_resolve( lt_cur ).
      LOOP AT lt_cur ASSIGNING <c>.
        READ TABLE mt_asm ASSIGNING FIELD-SYMBOL(<as>) WITH TABLE KEY matnr = <c>-matnr werks = <c>-werks.
        IF sy-subrc <> 0 OR <as>-found = abap_false.
          CONTINUE.
        ENDIF.
        lv_xid = lv_xid + 1.
        lv_hit = abap_false.
        DO 12 TIMES.
          lv_m = sy-index.
          READ TABLE <c>-qty INTO lv_q INDEX lv_m.
          IF sy-subrc <> 0 OR lv_q <= 0.
            CONTINUE.
          ENDIF.
          lv_emeng = lv_q.
          CLEAR: lt_stb, lt_matcat.
          CALL FUNCTION 'CS_BOM_EXPL_MAT_V2'
            EXPORTING
              aumgb                 = ms_par-scrap
              auskz                 = 'X'
              capid                 = ms_par-capid
              datuv                 = sy-datum
              mktls                 = 'X'
              mehrs                 = 'X'
              mtnrv                 = <c>-matnr
              rndkz                 = '1'
              emeng                 = lv_emeng
              stlal                 = <as>-fb-stlal
              stlan                 = '1'
              stpst                 = 0
              svwvo                 = 'X'
              werks                 = <as>-fb-src_werks
              vrsvo                 = 'X'
            TABLES
              stb                   = lt_stb
              matcat                = lt_matcat
            EXCEPTIONS
              OTHERS                = 1.
          IF sy-subrc <> 0 OR lt_stb IS INITIAL.
            CONTINUE.
          ENDIF.
          lv_hit = abap_true.
          absorb( EXPORTING it_stb = lt_stb iv_m = lv_m iv_xid = lv_xid
                            iv_base_level = <c>-plevel iv_base_seq = <c>-pseq iv_base_mat = <c>-pmat
                            iv_chain = |{ <c>-chain }{ <c>-matnr }\||
                            iv_src = 'LASTPROD' iv_src_werks = <as>-fb-src_werks iv_src_date = <as>-fb-last_date iv_stlal = <as>-fb-stlal
                            iv_cand = abap_true
                  CHANGING  ct_nodes = lt_nodes ct_idx = lt_idx ct_cand = lt_cand ).
        ENDDO.
        IF lv_hit = abap_true.
          add_msg( iv_matnr = is_row-matnr iv_werks = is_row-werks
                   iv_msg = |Assembly { <c>-matnr ALPHA = OUT } broken with the BOM of plant { <as>-fb-src_werks } (last production { <as>-fb-last_date DATE = USER })| ).
        ENDIF.
      ENDLOOP.
    ENDWHILE.

    IF lt_nodes IS INITIAL.
      add_msg( iv_matnr = is_row-matnr iv_werks = is_row-werks
               iv_msg = 'No BOM item matches the material type filter' ).
      RETURN.
    ENDIF.

    "---- parent flags from the kept parent links
    LOOP AT lt_nodes INTO ls_node WHERE pseq > 0.
      READ TABLE lt_nodes ASSIGNING <pn> INDEX ls_node-pseq.
      IF sy-subrc = 0.
        <pn>-haschild = abap_true.
      ENDIF.
    ENDLOOP.

    "---- cost-engine items
    lv_land1 = mo_util->get_plant_country( is_row-werks ).
    READ TABLE mt_fgm ASSIGNING FIELD-SYMBOL(<fg>) WITH TABLE KEY matnr = is_row-matnr.
    IF sy-subrc = 0.
      lv_fgm = <fg>-meins.
    ENDIF.

    LOOP AT lt_nodes ASSIGNING <n>.
      CLEAR: ls_item, lv_tot.
      LOOP AT <n>-qty INTO lv_q2.
        lv_tot = lv_tot + lv_q2.
      ENDLOOP.

      mv_seq = mv_seq + 1.
      ls_item-seqnr        = mv_seq.
      ls_item-land1        = lv_land1.
      ls_item-hwerks       = is_row-werks.
      ls_item-headmat      = is_row-matnr.
      ls_item-plan1        = is_row-plan1.
      ls_item-usedqty      = is_row-total.
      ls_item-qtysrc       = 'PLAN'.
      ls_item-parent       = <n>-parent.
      ls_item-level        = <n>-level.
      ls_item-idnrk        = <n>-idnrk.
      ls_item-meins        = <n>-meins.
      ls_item-mtart        = <n>-mtart.
      ls_item-postp        = <n>-postp.
      IF <n>-werks IS NOT INITIAL.
        ls_item-werks      = <n>-werks.
      ELSE.
        ls_item-werks      = iv_src_werks.
      ENDIF.
      ls_item-stlal        = COND #( WHEN <n>-src IS NOT INITIAL THEN <n>-stlal ELSE iv_stlal ).
      ls_item-item_stlal   = <n>-xtlal.
      ls_item-bmeng        = iv_bmeng.
      ls_item-hbmeng       = iv_bmeng.
      ls_item-bmein        = lv_fgm.
      ls_item-hbmein       = lv_fgm.
      IF <n>-haschild = abap_true.
        ls_item-haschild   = 'X'.
      ENDIF.
      ls_item-menge        = lv_tot.
      ls_item-prod_qty     = lv_tot.
      ls_item-qty_tot      = lv_tot.
      ls_item-plan_qty     = is_row-total.
      " an item of a borrowed assembly BOM names its own source plant, the others the BOM of the FG
      IF <n>-src IS NOT INITIAL.
        ls_item-bom_plant    = <n>-src_werks.
        ls_item-bom_src      = <n>-src.
        ls_item-bom_src_date = <n>-src_date.
      ELSE.
        ls_item-bom_plant    = iv_src_werks.
        ls_item-bom_src      = iv_src.
        ls_item-bom_src_date = iv_src_date.
      ENDIF.

      DO 12 TIMES.
        lv_i = sy-index.
        lv_name = |QTY_M{ lv_i }|.
        ASSIGN COMPONENT lv_name OF STRUCTURE ls_item TO <fm>.
        READ TABLE <n>-qty INTO lv_q2 INDEX lv_i.
        IF sy-subrc = 0 AND <fm> IS ASSIGNED.
          <fm> = lv_q2.
        ENDIF.
      ENDDO.
      APPEND ls_item TO ct_items.
    ENDLOOP.
  ENDMETHOD.


  METHOD absorb.
    DATA: lt_depth TYPE STANDARD TABLE OF i WITH DEFAULT KEY,
          lt_kseq  TYPE STANDARD TABLE OF i WITH DEFAULT KEY,
          lt_kmat  TYPE STANDARD TABLE OF matnr WITH DEFAULT KEY,
          ls_node  TYPE ty_node,
          ls_stb   TYPE stpox,
          ls_nx    TYPE stpox,
          ls_cd    TYPE ty_cand,
          lv_s     TYPE i,
          lv_pi    TYPE i,
          lv_pd    TYPE i,
          lv_ps    TYPE i,
          lv_pm    TYPE matnr,
          lv_seq   TYPE i,
          lv_nx    TYPE i,
          lv_keep  TYPE abap_bool,
          lv_leaf  TYPE abap_bool,
          lv_cl    TYPE i,
          lv_cs    TYPE i,
          lv_cm    TYPE matnr,
          lv_cw    TYPE werks_d.
    FIELD-SYMBOLS: <n>  TYPE ty_node,
                   <ix> TYPE ty_nkey,
                   <qq> TYPE ty_qty,
                   <cc> TYPE ty_cand.

    DO 100 TIMES.
      APPEND iv_base_level TO lt_depth.
      APPEND iv_base_seq   TO lt_kseq.
      APPEND iv_base_mat   TO lt_kmat.
    ENDDO.

    LOOP AT it_stb INTO ls_stb.
      lv_nx = sy-tabix + 1.
      lv_s = ls_stb-stufe.
      IF lv_s < 1 OR lv_s > 99.
        CONTINUE.
      ENDIF.

      " state of the parent level
      IF lv_s = 1.
        lv_pd = iv_base_level.
        lv_ps = iv_base_seq.
        lv_pm = iv_base_mat.
      ELSE.
        lv_pi = lv_s - 1.
        READ TABLE lt_depth INTO lv_pd INDEX lv_pi.
        READ TABLE lt_kseq  INTO lv_ps INDEX lv_pi.
        READ TABLE lt_kmat  INTO lv_pm INDEX lv_pi.
      ENDIF.

      lv_keep = keep( ls_stb-mtart ).

      IF lv_keep = abap_true.
        READ TABLE ct_idx ASSIGNING <ix>
             WITH TABLE KEY stufe = ls_stb-stufe wegxx = ls_stb-wegxx vwegx = ls_stb-vwegx
                            ttidx = ls_stb-ttidx bmtyp = ls_stb-bmtyp idnrk = ls_stb-idnrk
                            xtlal = ls_stb-xtlal xid = iv_xid.
        IF sy-subrc = 0.
          lv_seq = <ix>-seq.
        ELSE.
          CLEAR ls_node.
          ls_node-stufe  = ls_stb-stufe.
          ls_node-wegxx  = ls_stb-wegxx.
          ls_node-vwegx  = ls_stb-vwegx.
          ls_node-ttidx  = ls_stb-ttidx.
          ls_node-bmtyp  = ls_stb-bmtyp.
          ls_node-idnrk  = ls_stb-idnrk.
          ls_node-xtlal  = ls_stb-xtlal.
          ls_node-level  = lv_pd + 1.
          ls_node-parent = lv_pm.
          ls_node-pseq   = lv_ps.
          ls_node-meins  = ls_stb-meins.
          ls_node-mtart  = ls_stb-mtart.
          ls_node-postp  = ls_stb-postp.
          ls_node-werks  = ls_stb-werks.
          IF iv_src IS NOT INITIAL.
            ls_node-src       = iv_src.
            ls_node-src_werks = iv_src_werks.
            ls_node-src_date  = iv_src_date.
            ls_node-stlal     = iv_stlal.
            " costed at the plant whose BOM is used, as an FG taken from another plant
            IF ls_node-werks IS INITIAL.
              ls_node-werks = iv_src_werks.
            ENDIF.
          ENDIF.
          DO 12 TIMES.
            APPEND 0 TO ls_node-qty.
          ENDDO.
          APPEND ls_node TO ct_nodes.
          lv_seq = lines( ct_nodes ).
          INSERT VALUE ty_nkey( stufe = ls_stb-stufe wegxx = ls_stb-wegxx vwegx = ls_stb-vwegx
                                ttidx = ls_stb-ttidx bmtyp = ls_stb-bmtyp idnrk = ls_stb-idnrk
                                xtlal = ls_stb-xtlal xid = iv_xid seq = lv_seq ) INTO TABLE ct_idx.
        ENDIF.
        READ TABLE ct_nodes ASSIGNING <n> INDEX lv_seq.
        READ TABLE <n>-qty ASSIGNING <qq> INDEX iv_m.
        IF sy-subrc = 0.
          <qq> = <qq> + ls_stb-mngko.
        ENDIF.
        MODIFY lt_depth FROM <n>-level INDEX lv_s.
        MODIFY lt_kseq  FROM lv_seq INDEX lv_s.
        MODIFY lt_kmat  FROM ls_stb-idnrk INDEX lv_s.
      ELSE.
        " not kept: children hang under the nearest kept ancestor
        MODIFY lt_depth FROM lv_pd INDEX lv_s.
        MODIFY lt_kseq  FROM lv_ps INDEX lv_s.
        MODIFY lt_kmat  FROM lv_pm INDEX lv_s.
      ENDIF.

      "---- a leaf (no deeper line follows) may be an assembly that has no BOM in its plant
      IF iv_cand = abap_true.
        READ TABLE it_stb INTO ls_nx INDEX lv_nx.
        lv_leaf = xsdbool( sy-subrc <> 0 OR ls_nx-stufe <= ls_stb-stufe ).
        IF lv_leaf = abap_true AND iv_chain NS |\|{ ls_stb-idnrk }\||.
          lv_cw = COND #( WHEN ls_stb-werks IS NOT INITIAL THEN ls_stb-werks ELSE iv_src_werks ).
          READ TABLE lt_depth INTO lv_cl INDEX lv_s.
          READ TABLE lt_kseq  INTO lv_cs INDEX lv_s.
          READ TABLE lt_kmat  INTO lv_cm INDEX lv_s.
          READ TABLE ct_cand ASSIGNING <cc>
               WITH TABLE KEY matnr = ls_stb-idnrk werks = lv_cw pseq = lv_cs plevel = lv_cl pmat = lv_cm.
          IF sy-subrc <> 0.
            CLEAR ls_cd.
            ls_cd-matnr = ls_stb-idnrk. ls_cd-werks = lv_cw. ls_cd-pseq = lv_cs. ls_cd-plevel = lv_cl. ls_cd-pmat = lv_cm.
            ls_cd-chain = iv_chain.
            DO 12 TIMES.
              APPEND 0 TO ls_cd-qty.
            ENDDO.
            INSERT ls_cd INTO TABLE ct_cand ASSIGNING <cc>.
          ENDIF.
          READ TABLE <cc>-qty ASSIGNING <qq> INDEX iv_m.
          IF sy-subrc = 0.
            <qq> = <qq> + ls_stb-mngko.
          ENDIF.
        ENDIF.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD asm_resolve.
    TYPES: BEGIN OF ty_ak, matnr TYPE matnr, END OF ty_ak,
           BEGIN OF ty_ao, matnr TYPE matnr, werks TYPE werks_d, END OF ty_ao.
    DATA: lt_k    TYPE STANDARD TABLE OF ty_ao WITH DEFAULT KEY,
          lt_any  TYPE SORTED TABLE OF ty_ak WITH UNIQUE KEY matnr,
          lt_own  TYPE SORTED TABLE OF ty_ao WITH UNIQUE KEY matnr werks,
          lt_need TYPE ty_t_planrow,
          lt_fb   TYPE ty_t_fb.
    " only pairs not asked before; the answer (found or not) is kept for the rest of the request
    LOOP AT it_cand ASSIGNING FIELD-SYMBOL(<c>).
      READ TABLE mt_asm TRANSPORTING NO FIELDS WITH TABLE KEY matnr = <c>-matnr werks = <c>-werks.
      IF sy-subrc <> 0.
        INSERT VALUE ty_asm( matnr = <c>-matnr werks = <c>-werks ) INTO TABLE mt_asm.
        APPEND VALUE #( matnr = <c>-matnr werks = <c>-werks ) TO lt_k.
      ENDIF.
    ENDLOOP.
    CHECK lt_k IS NOT INITIAL.

    " a material that has an active BOM somewhere is a candidate (raw and packing materials have none and are done here)
    SELECT DISTINCT matnr FROM zbomact
      FOR ALL ENTRIES IN @lt_k
      WHERE matnr = @lt_k-matnr AND stlst = '01' AND stlan = '1'
      INTO TABLE @DATA(lt_a).
    CHECK lt_a IS NOT INITIAL.
    INSERT LINES OF lt_a INTO TABLE lt_any.

    " the plant has its own BOM: the explosion already used it
    SELECT DISTINCT matnr, werks FROM zbomact
      FOR ALL ENTRIES IN @lt_k
      WHERE matnr = @lt_k-matnr AND werks = @lt_k-werks AND stlst = '01' AND stlan = '1'
      INTO TABLE @DATA(lt_o).
    INSERT LINES OF lt_o INTO TABLE lt_own.

    LOOP AT lt_k ASSIGNING FIELD-SYMBOL(<k>).
      READ TABLE lt_any TRANSPORTING NO FIELDS WITH TABLE KEY matnr = <k>-matnr.
      CHECK sy-subrc = 0.
      READ TABLE lt_own TRANSPORTING NO FIELDS WITH TABLE KEY matnr = <k>-matnr werks = <k>-werks.
      CHECK sy-subrc <> 0.
      APPEND VALUE #( matnr = <k>-matnr werks = <k>-werks ) TO lt_need.
    ENDLOOP.
    CHECK lt_need IS NOT INITIAL.

    find_fallbacks( EXPORTING it_need = lt_need IMPORTING et_fb = lt_fb ).
    LOOP AT lt_fb ASSIGNING FIELD-SYMBOL(<f>).
      READ TABLE mt_asm ASSIGNING FIELD-SYMBOL(<a>) WITH TABLE KEY matnr = <f>-matnr werks = <f>-werks.
      IF sy-subrc = 0.
        <a>-found = abap_true.
        <a>-fb    = <f>.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD fg_checks.
    TYPES: BEGIN OF ty_seen2,
             plan1 TYPE zdesc,
             matnr TYPE matnr,
             werks TYPE werks_d,
           END OF ty_seen2.
    DATA: lt_keys TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_pv   TYPE ty_t_pv,
          lt_bom  TYPE ty_t_bom,
          lt_seen TYPE HASHED TABLE OF ty_seen2 WITH UNIQUE KEY plan1 matnr werks,
          ls_row  TYPE ty_planrow.
    FIELD-SYMBOLS <l> TYPE zmm_cost_bom_s_plancheck.

    LOOP AT it_plan INTO ls_row.
      APPEND VALUE #( matnr = ls_row-matnr werks = ls_row-werks ) TO lt_keys.
    ENDLOOP.
    SORT lt_keys BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING matnr werks.
    CHECK lt_keys IS NOT INITIAL.

    " ALL active production versions (not reduced to one - the report's
    " de-duplication made 'Multiple Prod Ver' impossible)
    SELECT matnr, werks, stlal, adatu FROM mkal
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
        AND stlan = '1' AND mksp <> '1'
        AND adatu <= @sy-datum AND bdatu >= @sy-datum
      INTO TABLE @lt_pv.

    SELECT matnr, werks, stlal, bmeng FROM zbomact
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
        AND stlst = '01' AND stlan = '1'
      INTO TABLE @lt_bom.
    SORT lt_bom BY matnr werks stlal.
    DELETE ADJACENT DUPLICATES FROM lt_bom COMPARING matnr werks stlal.

    LOOP AT it_plan INTO ls_row.
      INSERT VALUE ty_seen2( plan1 = ls_row-plan1 matnr = ls_row-matnr werks = ls_row-werks )
             INTO TABLE lt_seen.
      CHECK sy-subrc = 0.
      check_one( EXPORTING iv_plan = ls_row-plan1 iv_matnr = ls_row-matnr iv_chk = ls_row-matnr
                           iv_werks = ls_row-werks iv_kind = 'FG' it_pv = lt_pv it_bom = lt_bom
                 CHANGING  ct_log  = rt_log ).
    ENDLOOP.

    LOOP AT rt_log ASSIGNING <l>.
      <l>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.


  METHOD find_fallbacks.
    TYPES: BEGIN OF ty_prod,
             matnr TYPE matnr,
             werks TYPE werks_d,
             budat TYPE mseg-budat_mkpf,
             mblnr TYPE mseg-mblnr,
             mjahr TYPE mseg-mjahr,
             zeile TYPE mseg-zeile,
             aufnr TYPE mseg-aufnr,
           END OF ty_prod,
           BEGIN OF ty_afko,
             aufnr TYPE afko-aufnr,
             stlal TYPE afko-stlal,
           END OF ty_afko,
           BEGIN OF ty_seen,
             matnr TYPE matnr,
             werks TYPE werks_d,
           END OF ty_seen.
    DATA: lt_m    TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_ck   TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_prod TYPE STANDARD TABLE OF ty_prod,
          lt_cand TYPE STANDARD TABLE OF ty_prod,
          lt_afko TYPE STANDARD TABLE OF ty_afko,
          lt_seen TYPE HASHED TABLE OF ty_seen WITH UNIQUE KEY matnr werks,
          lt_cbom TYPE ty_t_bom,
          ls_need TYPE ty_planrow,
          ls_prod TYPE ty_prod,
          ls_cb   TYPE ty_bom,
          ls_ak   TYPE ty_afko,
          ls_fb   TYPE ty_fb,
          lv_days TYPE i,
          lv_from TYPE d,
          lv_alt  TYPE stalt,
          lv_bm   TYPE stko-bmeng,
          lv_has  TYPE abap_bool.

    CLEAR et_fb.
    LOOP AT it_need INTO ls_need.
      APPEND VALUE #( matnr = ls_need-matnr ) TO lt_m.
    ENDLOOP.
    SORT lt_m BY matnr.
    DELETE ADJACENT DUPLICATES FROM lt_m COMPARING matnr.
    CHECK lt_m IS NOT INITIAL.

    lv_days = CONV i( mo_util->cfg( iv_key = 'PLAN_PROD_DAYS' iv_default = '730' ) ).
    lv_from = sy-datum - lv_days.

    SELECT matnr, werks, budat_mkpf, mblnr, mjahr, zeile, aufnr FROM mseg
      FOR ALL ENTRIES IN @lt_m
      WHERE matnr = @lt_m-matnr
        AND bwart = '101'
        AND aufnr <> @space
        AND budat_mkpf >= @lv_from
      INTO TABLE @lt_prod.
    CHECK lt_prod IS NOT INITIAL.

    SELECT aufnr, stlal FROM afko
      FOR ALL ENTRIES IN @lt_prod
      WHERE aufnr = @lt_prod-aufnr
      INTO TABLE @lt_afko.
    SORT lt_afko BY aufnr.

    " newest first per material; first hit per material / plant = its last production
    SORT lt_prod BY matnr ASCENDING budat DESCENDING mblnr DESCENDING mjahr DESCENDING zeile DESCENDING.
    LOOP AT lt_prod INTO ls_prod.
      INSERT VALUE ty_seen( matnr = ls_prod-matnr werks = ls_prod-werks ) INTO TABLE lt_seen.
      IF sy-subrc = 0.
        APPEND ls_prod TO lt_cand.
        APPEND VALUE #( matnr = ls_prod-matnr werks = ls_prod-werks ) TO lt_ck.
      ENDIF.
    ENDLOOP.

    SELECT matnr, werks, stlal, bmeng FROM zbomact
      FOR ALL ENTRIES IN @lt_ck
      WHERE matnr = @lt_ck-matnr AND werks = @lt_ck-werks
        AND stlst = '01' AND stlan = '1'
      INTO TABLE @lt_cbom.
    SORT lt_cbom BY matnr werks stlal.
    DELETE ADJACENT DUPLICATES FROM lt_cbom COMPARING matnr werks stlal.

    LOOP AT it_need INTO ls_need.
      LOOP AT lt_cand INTO ls_prod WHERE matnr = ls_need-matnr.
        IF ls_prod-werks = ls_need-werks.
          CONTINUE.
        ENDIF.
        IF plant_ok( ls_prod-werks ) = abap_false.
          CONTINUE.
        ENDIF.
        CLEAR: lv_alt, lv_bm, lv_has.
        LOOP AT lt_cbom INTO ls_cb WHERE matnr = ls_prod-matnr AND werks = ls_prod-werks.
          IF lv_has = abap_false.
            lv_alt = ls_cb-stlal.
            lv_bm  = ls_cb-bmeng.
            lv_has = abap_true.
          ENDIF.
          READ TABLE lt_afko INTO ls_ak WITH KEY aufnr = ls_prod-aufnr BINARY SEARCH.
          IF sy-subrc = 0 AND ls_ak-stlal = ls_cb-stlal.
            lv_alt = ls_cb-stlal.
            lv_bm  = ls_cb-bmeng.
            EXIT.
          ENDIF.
        ENDLOOP.
        IF lv_has = abap_true.
          CLEAR ls_fb.
          ls_fb-matnr     = ls_need-matnr.
          ls_fb-werks     = ls_need-werks.
          ls_fb-src_werks = ls_prod-werks.
          ls_fb-stlal     = lv_alt.
          ls_fb-bmeng     = lv_bm.
          ls_fb-last_date = ls_prod-budat.
          APPEND ls_fb TO et_fb.
          EXIT.
        ENDIF.
      ENDLOOP.
    ENDLOOP.
  ENDMETHOD.


  METHOD item_checks.
    DATA: lt_keys TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_pv   TYPE ty_t_pv,
          lt_bom  TYPE ty_t_bom.
    FIELD-SYMBOLS: <it> TYPE zif_mm_bom_cost_types=>ty_item,
                   <l>  TYPE zmm_cost_bom_s_plancheck.

    " components that are sub-assemblies (they carry an alternative of their own BOM)
    LOOP AT it_item ASSIGNING <it> WHERE item_stlal IS NOT INITIAL.
      APPEND VALUE #( matnr = <it>-idnrk werks = <it>-werks ) TO lt_keys.
    ENDLOOP.
    SORT lt_keys BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING matnr werks.
    CHECK lt_keys IS NOT INITIAL.

    SELECT a~matnr, a~werks, a~stlal, a~adatu
      FROM mkal AS a
      INNER JOIN mara AS b ON a~matnr = b~matnr
      FOR ALL ENTRIES IN @lt_keys
      WHERE a~matnr = @lt_keys-matnr AND a~werks = @lt_keys-werks
        AND a~stlan = '1' AND a~mksp <> '1'
        AND a~adatu <= @sy-datum AND a~bdatu >= @sy-datum
        AND b~mtart <> 'ROH'
      INTO TABLE @lt_pv.

    SELECT matnr, werks, stlal, bmeng FROM zbomact
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
        AND stlst = '01' AND stlan = '1'
      INTO TABLE @lt_bom.
    SORT lt_bom BY matnr werks stlal.
    DELETE ADJACENT DUPLICATES FROM lt_bom COMPARING matnr werks stlal.

    " one message set per component / plant, attributed to the first plan row it appears under
    DATA lt_done TYPE HASHED TABLE OF zif_mm_bom_cost_types=>ty_head WITH UNIQUE KEY matnr werks.
    LOOP AT it_item ASSIGNING <it> WHERE item_stlal IS NOT INITIAL.
      INSERT VALUE zif_mm_bom_cost_types=>ty_head( matnr = <it>-idnrk werks = <it>-werks ) INTO TABLE lt_done.
      CHECK sy-subrc = 0.
      check_one( EXPORTING iv_plan = <it>-plan1 iv_matnr = <it>-headmat iv_chk = <it>-idnrk
                           iv_werks = <it>-werks iv_kind = 'ITEM' it_pv = lt_pv it_bom = lt_bom
                 CHANGING  ct_log  = rt_log ).
    ENDLOOP.
  ENDMETHOD.


  METHOD keep.
    CASE ms_par-mtart_filter.
      WHEN 'P'.
        rv_keep = xsdbool( iv_mtart IN mr_pkg ).
      WHEN 'R'.
        rv_keep = xsdbool( iv_mtart IN mr_rm ).
      WHEN OTHERS.
        rv_keep = abap_true.
    ENDCASE.
  ENDMETHOD.


  METHOD list_entries.
    DATA: ls_out  TYPE zmm_cost_bom_s_plan,
          lv_q    TYPE ty_qty,
          lv_i    TYPE i,
          lv_name TYPE string.
    FIELD-SYMBOLS <m> TYPE any.

    DATA(lt_plan) = read_plan( ).
    CHECK lt_plan IS NOT INITIAL.

    DATA(lt_key) = VALUE zif_mm_bom_cost_types=>ty_head_tab( FOR <pl> IN lt_plan ( matnr = <pl>-matnr ) ).
    SORT lt_key BY matnr.
    DELETE ADJACENT DUPLICATES FROM lt_key COMPARING matnr.
    SELECT matnr, maktx FROM makt
      FOR ALL ENTRIES IN @lt_key
      WHERE matnr = @lt_key-matnr AND spras = @sy-langu
      INTO TABLE @DATA(lt_makt).
    SORT lt_makt BY matnr.

    LOOP AT lt_plan INTO DATA(ls_plan).
      CLEAR ls_out.
      ls_out-plan1 = ls_plan-plan1.
      ls_out-matnr = ls_plan-matnr.
      ls_out-werks = ls_plan-werks.
      ls_out-land1 = ls_plan-land1.
      ls_out-total = ls_plan-total.
      READ TABLE lt_makt INTO DATA(ls_mk) WITH KEY matnr = ls_plan-matnr BINARY SEARCH.
      IF sy-subrc = 0.
        ls_out-maktx = ls_mk-maktx.
      ENDIF.
      DO 12 TIMES.
        lv_i = sy-index.
        READ TABLE ls_plan-mth INTO lv_q INDEX lv_i.
        CHECK sy-subrc = 0.
        lv_name = |MTH{ lv_i }|.
        ASSIGN COMPONENT lv_name OF STRUCTURE ls_out TO <m>.
        IF <m> IS ASSIGNED.
          <m> = lv_q.
        ENDIF.
      ENDDO.
      APPEND ls_out TO rt_rows.
    ENDLOOP.
  ENDMETHOD.


  METHOD list_heads.
    TYPES: BEGIN OF ty_hd,
             plan1   TYPE zdesc,
             werks   TYPE werks_d,
             row_cnt TYPE i,
             total   TYPE p LENGTH 16 DECIMALS 3,
           END OF ty_hd.
    DATA: lt_hd TYPE HASHED TABLE OF ty_hd WITH UNIQUE KEY plan1 werks,
          ls_o  TYPE zmm_cost_bom_s_planhead.

    SELECT plan1, werks, total FROM zprodplanentry
      WHERE plan1 IN @ms_par-plan1
        AND werks IN @ms_par-werks
      INTO TABLE @DATA(lt_db).

    " one row per plan AND plant
    LOOP AT lt_db INTO DATA(ls_db).
      CHECK plant_ok( ls_db-werks ) = abap_true.
      READ TABLE lt_hd ASSIGNING FIELD-SYMBOL(<h>)
           WITH TABLE KEY plan1 = ls_db-plan1 werks = ls_db-werks.
      IF sy-subrc <> 0.
        INSERT VALUE ty_hd( plan1 = ls_db-plan1 werks = ls_db-werks ) INTO TABLE lt_hd ASSIGNING <h>.
      ENDIF.
      <h>-row_cnt = <h>-row_cnt + 1.
      <h>-total   = <h>-total + ls_db-total.
    ENDLOOP.

    " plant names
    SELECT werks, name1 FROM t001w INTO TABLE @DATA(lt_w).
    SORT lt_w BY werks.

    LOOP AT lt_hd INTO DATA(ls_hd).
      CLEAR ls_o.
      ls_o-plan1   = ls_hd-plan1.
      ls_o-werks   = ls_hd-werks.
      ls_o-row_cnt = ls_hd-row_cnt.
      READ TABLE lt_w INTO DATA(ls_w) WITH KEY werks = ls_hd-werks BINARY SEARCH.
      IF sy-subrc = 0.
        ls_o-werks_txt = ls_w-name1.
      ENDIF.
      TRY.
          ls_o-total = ls_hd-total.
        CATCH cx_sy_conversion_overflow cx_sy_arithmetic_overflow.
          ls_o-total = 0.       " does not fit: show 0 instead of failing the whole list
      ENDTRY.
      APPEND ls_o TO rt_rows.
    ENDLOOP.
    SORT rt_rows BY plan1 werks.
  ENDMETHOD.


  METHOD plant_ok.
    READ TABLE mt_auth ASSIGNING FIELD-SYMBOL(<a>) WITH TABLE KEY werks = iv_werks.
    IF sy-subrc = 0.
      rv_ok = <a>-ok.
      RETURN.
    ENDIF.
    rv_ok = zcl_mm_bom_cost_auth=>check_plant( iv_werks ).
    INSERT VALUE #( werks = iv_werks ok = rv_ok ) INTO TABLE mt_auth.
  ENDMETHOD.


  METHOD read_plan.
    DATA: ls_row TYPE ty_planrow,
          lv_q   TYPE ty_qty.

    SELECT plan1, matnr, werks, land1, apr, may, jun, jul, aug, sep, oct, nov, dec1, jan, feb, mar
      FROM zprodplanentry
      WHERE plan1 IN @ms_par-plan1
        AND matnr IN @ms_par-matnr
        AND werks IN @ms_par-werks
      ORDER BY plan1, werks, matnr
      INTO TABLE @DATA(lt_db).

    LOOP AT lt_db INTO DATA(ls_db).
      CHECK plant_ok( ls_db-werks ) = abap_true.
      CLEAR ls_row.
      ls_row-plan1 = ls_db-plan1.
      ls_row-matnr = ls_db-matnr.
      ls_row-werks = ls_db-werks.
      ls_row-land1 = ls_db-land1.
      CLEAR ls_row-mth.
      APPEND CONV ty_qty( ls_db-apr )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-may )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-jun )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-jul )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-aug )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-sep )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-oct )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-nov )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-dec1 ) TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-jan )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-feb )  TO ls_row-mth.
      APPEND CONV ty_qty( ls_db-mar )  TO ls_row-mth.
      LOOP AT ls_row-mth INTO lv_q.
        ls_row-total = ls_row-total + lv_q.
      ENDLOOP.
      APPEND ls_row TO rt_plan.
    ENDLOOP.
  ENDMETHOD.


  METHOD to_range.
    DATA: lt_v TYPE STANDARD TABLE OF string WITH DEFAULT KEY,
          lv_l TYPE string.
    lv_l = iv_list.
    REPLACE ALL OCCURRENCES OF ';' IN lv_l WITH ','.
    SPLIT lv_l AT ',' INTO TABLE lt_v.
    LOOP AT lt_v INTO DATA(lv_x).
      CONDENSE lv_x NO-GAPS.
      TRANSLATE lv_x TO UPPER CASE.
      CHECK lv_x IS NOT INITIAL.
      APPEND VALUE #( sign = 'I' option = 'EQ' low = lv_x ) TO rt_range.
    ENDLOOP.
  ENDMETHOD.


  METHOD update_entry.
    DATA: ls_head TYPE zmm_cost_bom_s_planupload,
          lt_e    TYPE zmm_cost_bom_tt_plan.

    ls_head-plan1    = is_entry-plan1.
    ls_head-upd_mode = 'M'.
    APPEND is_entry TO lt_e.
    upload( CHANGING cs_head = ls_head ct_entries = lt_e ).
    IF ls_head-status <> 'S'.
      READ TABLE lt_e INTO DATA(ls_e) INDEX 1.
*      RAISE EXCEPTION TYPE zcx_mm_bom_cost
*        EXPORTING iv_text = COND string( WHEN ls_e-msg IS NOT INITIAL THEN ls_e-msg ELSE ls_head-msg_txt ).
    ENDIF.
  ENDMETHOD.


  METHOD upload.
    TYPES: BEGIN OF ty_seen3,
             plan1 TYPE zdesc,
             matnr TYPE matnr,
             werks TYPE werks_d,
             land1 TYPE land1,
           END OF ty_seen3.
    DATA: lt_db   TYPE STANDARD TABLE OF zprodplanentry,
          ls_db   TYPE zprodplanentry,
          lt_mg   TYPE STANDARD TABLE OF zmerger,
          ls_mg   TYPE zmerger,
          lt_seen TYPE HASHED TABLE OF ty_seen3 WITH UNIQUE KEY plan1 matnr werks land1,
          lt_mk   TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lv_i    TYPE i,
          lv_name TYPE string,
          lv_sum  TYPE ty_qty,
          lv_bad  TYPE abap_bool,
          lv_msg  TYPE string,
          lv_errs TYPE i.
    FIELD-SYMBOLS: <e> TYPE zmm_cost_bom_s_plan,
                   <m> TYPE any.

    IF cs_head-plan1 IS INITIAL.
      cs_head-status  = 'E'.
      cs_head-msg_txt = 'Plan name is required'.
      RETURN.
    ENDIF.
    IF cs_head-upd_mode IS INITIAL.
      cs_head-upd_mode = 'M'.
    ENDIF.

    " normalise keys first (needed for the existence checks)
    LOOP AT ct_entries ASSIGNING <e>.
      IF <e>-plan1 IS INITIAL.
        <e>-plan1 = cs_head-plan1.
      ENDIF.
      <e>-matnr = |{ <e>-matnr ALPHA = IN }|.
      TRANSLATE <e>-werks TO UPPER CASE.
      CLEAR: <e>-status, <e>-msg.
      APPEND VALUE #( matnr = <e>-matnr werks = <e>-werks ) TO lt_mk.
    ENDLOOP.
    SORT lt_mk BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_mk COMPARING matnr werks.

    IF lt_mk IS NOT INITIAL.
      SELECT matnr FROM mara
        FOR ALL ENTRIES IN @lt_mk
        WHERE matnr = @lt_mk-matnr AND lvorm = @space
        INTO TABLE @DATA(lt_mara).
      SORT lt_mara BY matnr.
      SELECT matnr, werks FROM marc
        FOR ALL ENTRIES IN @lt_mk
        WHERE matnr = @lt_mk-matnr AND werks = @lt_mk-werks
        INTO TABLE @DATA(lt_marc).
      SORT lt_marc BY matnr werks.
      SELECT werks, land1 FROM t001w
        FOR ALL ENTRIES IN @lt_mk
        WHERE werks = @lt_mk-werks
        INTO TABLE @DATA(lt_w).
      SORT lt_w BY werks.
    ENDIF.

    LOOP AT ct_entries ASSIGNING <e>.
      CLEAR: lv_msg, lv_bad, lv_sum.

      IF <e>-plan1 <> cs_head-plan1.
        lv_msg = 'Row plan differs from the upload plan'.
      ELSEIF <e>-matnr IS INITIAL OR <e>-werks IS INITIAL.
        lv_msg = 'Material and plant are required'.
      ELSE.
        READ TABLE lt_mara TRANSPORTING NO FIELDS WITH KEY matnr = <e>-matnr BINARY SEARCH.
        IF sy-subrc <> 0.
          lv_msg = 'Material does not exist or is flagged for deletion'.
        ENDIF.
      ENDIF.

      IF lv_msg IS INITIAL.
        READ TABLE lt_w INTO DATA(ls_w) WITH KEY werks = <e>-werks BINARY SEARCH.
        IF sy-subrc <> 0.
          lv_msg = 'Plant does not exist'.
        ELSE.
          IF <e>-land1 IS INITIAL.
            <e>-land1 = ls_w-land1.
          ENDIF.
        ENDIF.
      ENDIF.
      IF lv_msg IS INITIAL.
        READ TABLE lt_marc TRANSPORTING NO FIELDS WITH KEY matnr = <e>-matnr werks = <e>-werks BINARY SEARCH.
        IF sy-subrc <> 0.
          lv_msg = 'Material is not extended to this plant'.
        ENDIF.
      ENDIF.
      IF lv_msg IS INITIAL AND zcl_mm_bom_cost_auth=>check_plan( iv_werks = <e>-werks iv_actvt = '02' ) = abap_false.
        lv_msg = 'No authorization to maintain plans for this plant'.
      ENDIF.
      IF lv_msg IS INITIAL.
        INSERT VALUE ty_seen3( plan1 = <e>-plan1 matnr = <e>-matnr werks = <e>-werks land1 = <e>-land1 )
               INTO TABLE lt_seen.
        IF sy-subrc <> 0.
          lv_msg = 'Duplicate row in the upload'.
        ENDIF.
      ENDIF.

      " months: numeric and not negative
      IF lv_msg IS INITIAL.
        DO 12 TIMES.
          lv_i = sy-index.
          lv_name = |MTH{ lv_i }|.
          ASSIGN COMPONENT lv_name OF STRUCTURE <e> TO <m>.
          IF <m> IS ASSIGNED.
            IF <m> < 0.
              lv_bad = abap_true.
            ELSE.
              lv_sum = lv_sum + <m>.
            ENDIF.
          ENDIF.
        ENDDO.
        IF lv_bad = abap_true.
          lv_msg = 'Negative quantity'.
        ENDIF.
      ENDIF.

      IF lv_msg IS NOT INITIAL.
        <e>-status = 'E'.
        <e>-msg    = lv_msg.
        lv_errs    = lv_errs + 1.
      ELSE.
        <e>-total  = lv_sum.
        <e>-status = 'V'.
      ENDIF.
    ENDLOOP.

    cs_head-row_cnt = lines( ct_entries ).
    cs_head-errors  = lv_errs.

    IF lv_errs > 0.
      cs_head-status  = 'E'.
      cs_head-msg_txt = |{ lv_errs } row(s) have errors - nothing was saved|.
      RETURN.
    ENDIF.
    IF cs_head-dryrun = abap_true.
      cs_head-status  = 'V'.
      cs_head-msg_txt = |{ cs_head-row_cnt } row(s) are valid (check only, nothing saved)|.
      RETURN.
    ENDIF.

    " build the database rows
    LOOP AT ct_entries ASSIGNING <e>.
      CLEAR ls_db.
      ls_db-plan1 = <e>-plan1.
      ls_db-matnr = <e>-matnr.
      ls_db-werks = <e>-werks.
      ls_db-land1 = <e>-land1.
      ls_db-apr   = <e>-mth1.
      ls_db-may   = <e>-mth2.
      ls_db-jun   = <e>-mth3.
      ls_db-jul   = <e>-mth4.
      ls_db-aug   = <e>-mth5.
      ls_db-sep   = <e>-mth6.
      ls_db-oct   = <e>-mth7.
      ls_db-nov   = <e>-mth8.
      ls_db-dec1  = <e>-mth9.
      ls_db-jan   = <e>-mth10.
      ls_db-feb   = <e>-mth11.
      ls_db-mar   = <e>-mth12.
      ls_db-total = <e>-total.
      APPEND ls_db TO lt_db.
    ENDLOOP.

    " plan name registry (as the report does)
    CLEAR ls_mg.
    ls_mg-stat      = cs_head-plan1.
    ls_mg-stat_plus = cs_head-plan1.
    ls_mg-zan_code  = cs_head-plan1.
    ls_mg-zan_desc  = cs_head-plan1.
    APPEND ls_mg TO lt_mg.

    " replace mode: the user must be allowed to maintain every plant of the existing plan
    IF cs_head-upd_mode = 'R'.
      SELECT DISTINCT werks FROM zprodplanentry
        WHERE plan1 = @cs_head-plan1
        INTO TABLE @DATA(lt_exist).
      LOOP AT lt_exist INTO DATA(ls_ex).
        IF zcl_mm_bom_cost_auth=>check_plan( iv_werks = ls_ex-werks iv_actvt = '06' ) = abap_false.
          cs_head-status  = 'E'.
          cs_head-msg_txt = |Replace refused: no authorization to delete plan rows of plant { ls_ex-werks }|.
          RETURN.
        ENDIF.
      ENDLOOP.
      DELETE FROM zprodplanentry WHERE plan1 = @cs_head-plan1.
    ENDIF.

    MODIFY zprodplanentry FROM TABLE @lt_db.
    MODIFY zmerger FROM TABLE @lt_mg.
    COMMIT WORK AND WAIT.

    LOOP AT ct_entries ASSIGNING <e>.
      <e>-status = 'S'.
    ENDLOOP.
    cs_head-status  = 'S'.
    cs_head-saved   = lines( lt_db ).
    cs_head-msg_txt = |{ cs_head-saved } row(s) saved to plan { cs_head-plan1 }|.
  ENDMETHOD.


  METHOD wip_breakup.
    TYPES: BEGIN OF ty_frt,
             matnr TYPE matnr,
             werks TYPE werks_d,
             idnrk TYPE matnr,
           END OF ty_frt,
           BEGIN OF ty_mm,
             matnr     TYPE matnr,
             ntgew     TYPE mara-ntgew,
             gewei     TYPE mara-gewei,
             zzschemep TYPE mara-zzschemep,
           END OF ty_mm.
    DATA: lt_keys TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_wk   TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_mt   TYPE zif_mm_bom_cost_types=>ty_head_tab,
          lt_frt  TYPE STANDARD TABLE OF ty_frt,
          lt_wb   TYPE STANDARD TABLE OF ty_wb,
          lt_wl   TYPE STANDARD TABLE OF ty_wb,
          lt_mm   TYPE STANDARD TABLE OF ty_mm,
          ls_row  TYPE ty_planrow,
          ls_frt  TYPE ty_frt,
          ls_wb   TYPE ty_wb,
          ls_mm   TYPE ty_mm,
          ls_mk   TYPE makt,
          lv_pm   TYPE matnr,
          lv_pw   TYPE werks_d,
          lv_ps   TYPE stalt,
          lv_sch  TYPE abap_bool,
          lv_ft   TYPE maktx,
          lv_ct   TYPE maktx.

    LOOP AT it_plan INTO ls_row.
      APPEND VALUE #( matnr = ls_row-matnr werks = ls_row-werks ) TO lt_keys.
    ENDLOOP.
    SORT lt_keys BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING matnr werks.
    CHECK lt_keys IS NOT INITIAL.

    DATA(lv_frt2) = CONV mara-mtart( mo_util->cfg( iv_key = 'MTART_FRT2' iv_default = 'FRT2' ) ).

    " FRT2 headers: their first-level items are the WIP materials
    SELECT matnr, werks, idnrk FROM zbomact
      FOR ALL ENTRIES IN @lt_keys
      WHERE matnr = @lt_keys-matnr AND werks = @lt_keys-werks
        AND mtart = @lv_frt2 AND stlst = '01'
      INTO TABLE @lt_frt.
    SORT lt_frt BY matnr werks idnrk.
    DELETE ADJACENT DUPLICATES FROM lt_frt COMPARING matnr werks idnrk.

    " WIP headers to read: the WIP items of the FRT2 headers + the planned materials themselves
    LOOP AT lt_frt INTO ls_frt.
      APPEND VALUE #( matnr = ls_frt-idnrk werks = ls_frt-werks ) TO lt_wk.
    ENDLOOP.
    APPEND LINES OF lt_keys TO lt_wk.
    SORT lt_wk BY matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_wk COMPARING matnr werks.

    SELECT matnr, werks, stlal, idnrk, menge, bmeng FROM zbomact
      FOR ALL ENTRIES IN @lt_wk
      WHERE matnr = @lt_wk-matnr AND werks = @lt_wk-werks
        AND mtart IN ( 'WIP', 'WIR' ) AND stlst = '01'
      INTO TABLE @lt_wb.
    CHECK lt_wb IS NOT INITIAL.

    " highest alternative per header and plant
    SORT lt_wb BY matnr ASCENDING werks ASCENDING stlal DESCENDING.
    LOOP AT lt_wb INTO ls_wb.
      IF ls_wb-matnr <> lv_pm OR ls_wb-werks <> lv_pw.
        lv_pm = ls_wb-matnr.
        lv_pw = ls_wb-werks.
        lv_ps = ls_wb-stlal.
      ENDIF.
      IF ls_wb-stlal = lv_ps.
        APPEND ls_wb TO lt_wl.
      ENDIF.
    ENDLOOP.

    " material data and texts
    LOOP AT lt_keys INTO DATA(ls_k).
      APPEND VALUE #( matnr = ls_k-matnr ) TO lt_mt.
    ENDLOOP.
    SELECT matnr, ntgew, gewei, zzschemep FROM mara
      FOR ALL ENTRIES IN @lt_mt
      WHERE matnr = @lt_mt-matnr
      INTO TABLE @lt_mm.
    SORT lt_mm BY matnr.
    LOOP AT lt_wl INTO ls_wb.
      APPEND VALUE #( matnr = ls_wb-idnrk ) TO lt_mt.
    ENDLOOP.
    SORT lt_mt BY matnr.
    DELETE ADJACENT DUPLICATES FROM lt_mt COMPARING matnr.
    SELECT matnr, maktx FROM makt
      FOR ALL ENTRIES IN @lt_mt
      WHERE matnr = @lt_mt-matnr AND spras = @sy-langu
      INTO TABLE @DATA(lt_makt).
    SORT lt_makt BY matnr.

    LOOP AT it_plan INTO ls_row.
      READ TABLE lt_mm INTO ls_mm WITH KEY matnr = ls_row-matnr BINARY SEARCH.
      lv_sch = xsdbool( ls_mm-zzschemep = '50' ).
      CLEAR lv_ft.
      READ TABLE lt_makt INTO DATA(ls_t1) WITH KEY matnr = ls_row-matnr BINARY SEARCH.
      IF sy-subrc = 0.
        lv_ft = ls_t1-maktx.
      ENDIF.

      " A: planned material is an FRT2 -> WIP items -> their BOM
      LOOP AT lt_frt INTO ls_frt WHERE matnr = ls_row-matnr AND werks = ls_row-werks.
        LOOP AT lt_wl INTO ls_wb WHERE matnr = ls_frt-idnrk AND werks = ls_row-werks.
          CLEAR lv_ct.
          READ TABLE lt_makt INTO DATA(ls_t2) WITH KEY matnr = ls_wb-idnrk BINARY SEARCH.
          IF sy-subrc = 0.
            lv_ct = ls_t2-maktx.
          ENDIF.
          add_wip_row( EXPORTING is_row = ls_row is_wb = ls_wb iv_scheme50 = lv_sch
                                 iv_ntgew = ls_mm-ntgew iv_gewei = ls_mm-gewei
                                 iv_fg_txt = lv_ft iv_comp_txt = lv_ct
                       CHANGING  ct_rows = rt_rows ).
        ENDLOOP.
      ENDLOOP.

      " B: planned material is itself the WIP
      LOOP AT lt_wl INTO ls_wb WHERE matnr = ls_row-matnr AND werks = ls_row-werks.
        CLEAR lv_ct.
        READ TABLE lt_makt INTO DATA(ls_t3) WITH KEY matnr = ls_wb-idnrk BINARY SEARCH.
        IF sy-subrc = 0.
          lv_ct = ls_t3-maktx.
        ENDIF.
        add_wip_row( EXPORTING is_row = ls_row is_wb = ls_wb iv_scheme50 = lv_sch
                               iv_ntgew = ls_mm-ntgew iv_gewei = ls_mm-gewei
                               iv_fg_txt = lv_ft iv_comp_txt = lv_ct
                     CHANGING  ct_rows = rt_rows ).
      ENDLOOP.
    ENDLOOP.

    LOOP AT rt_rows ASSIGNING FIELD-SYMBOL(<w>).
      <w>-rowid = sy-tabix.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.