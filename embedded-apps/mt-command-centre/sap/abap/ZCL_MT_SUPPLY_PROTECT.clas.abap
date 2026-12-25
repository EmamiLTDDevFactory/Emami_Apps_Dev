"! Supply protection for ECC, the rules of S/4HANA advanced ATP "Manage Supply Protection" (F4569); same rules as the app's
"! backend/mtCommandCentre/supplyprotect.js (keep both in step; unit tests on both sides use the same cases).
"!  - An order belongs to the highest-priority group whose characteristics (sold-to, customer group, sales org, channel) it matches.
"!  - Buckets follow the requested delivery date (week Mon-Sun or month); unused protection expires with its bucket.
"!  - Confirmed quantities of open orders consume their own group's protection; a rejected / deleted item gives it back.
"!  - An order must leave the remaining protection of every HIGHER-priority group; it may use its own and lower groups'.
"!  - Mode L = log only (ZMT_SP_LOG, confirm as today), E = enforce (confirm at most free minus held), O = off.
"! Called from the stock check of sales orders (see docs/design/SUPPLY_PROTECTION.md, hook) and from ZCL_MT_B2B_SO_ENGINE.
"! Does nothing unless TVARVC ZMT_SP_ACTIVE = X and a protection object exists for the material + plant.
CLASS zcl_mt_supply_protect DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES: BEGIN OF ty_req,
             matnr TYPE matnr,
             werks TYPE werks_d,
             edatu TYPE edatu,          " requested delivery date
             qty   TYPE bmeng,          " requested quantity, base unit
             kunnr TYPE kunnr,
             kdgrp TYPE kdgrp,
             vkorg TYPE vkorg,
             vtweg TYPE vtweg,
             vbeln TYPE vbeln_va,       " item being checked: left out of the consumption
             posnr TYPE posnr_va,
           END OF ty_req,
           BEGIN OF ty_result,
             obj_id   TYPE char40,
             grp_name TYPE char40,
             mode     TYPE char1,
             held     TYPE bmeng,       " kept for higher groups (limited to the free quantity)
             confirm  TYPE bmeng,       " what may be confirmed after protection
             enforce  TYPE abap_bool,
           END OF ty_result.
    "! free = quantity the standard check would confirm. Returns confirm = free (capped at qty) when nothing applies.
    CLASS-METHODS check IMPORTING is_req TYPE ty_req iv_free TYPE bmeng RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS bucket_start IMPORTING iv_date TYPE d iv_type TYPE char1 RETURNING VALUE(rv) TYPE d.
    CLASS-METHODS bucket_end IMPORTING iv_start TYPE d iv_type TYPE char1 RETURNING VALUE(rv) TYPE d.
    CLASS-METHODS is_active RETURNING VALUE(rv) TYPE abap_bool.

  PRIVATE SECTION.
    TYPES: BEGIN OF ty_grp, grp_id TYPE char40, priority TYPE int1, grp_name TYPE char40, qty TYPE bmeng, END OF ty_grp,
           tt_grp TYPE STANDARD TABLE OF ty_grp WITH EMPTY KEY,
           BEGIN OF ty_chr, grp_id TYPE char40, char_name TYPE char10, char_value TYPE char18, END OF ty_chr,
           tt_chr TYPE STANDARD TABLE OF ty_chr WITH EMPTY KEY.
    CLASS-METHODS group_of IMPORTING it_grp TYPE tt_grp it_chr TYPE tt_chr iv_kunnr TYPE kunnr iv_kdgrp TYPE kdgrp
                                     iv_vkorg TYPE vkorg iv_vtweg TYPE vtweg RETURNING VALUE(rs) TYPE ty_grp.
ENDCLASS.

CLASS zcl_mt_supply_protect IMPLEMENTATION.

  METHOD is_active.
    SELECT SINGLE low FROM tvarvc WHERE name = 'ZMT_SP_ACTIVE' AND type = 'P' AND numb = '0000' INTO @DATA(lv).
    rv = xsdbool( lv = abap_true ).
  ENDMETHOD.

  METHOD bucket_start.
    IF iv_type = 'M'.
      rv = |{ iv_date(6) }01|.
    ELSE.
      DATA lv_dow TYPE p.
      CALL FUNCTION 'DAY_IN_WEEK' EXPORTING datum = iv_date IMPORTING wotnr = lv_dow.   " 1 = Monday
      rv = iv_date - ( lv_dow - 1 ).
    ENDIF.
  ENDMETHOD.

  METHOD bucket_end.
    IF iv_type = 'M'.
      CALL FUNCTION 'RP_LAST_DAY_OF_MONTHS' EXPORTING day_in = iv_start IMPORTING last_day_of_month = rv EXCEPTIONS OTHERS = 1.
    ELSE.
      rv = iv_start + 6.
    ENDIF.
  ENDMETHOD.

  METHOD group_of.
    " groups by priority; a group matches when every characteristic it lists contains the order's value
    LOOP AT it_grp INTO DATA(ls_g).
      DATA(lv_ok) = abap_true.
      LOOP AT it_chr INTO DATA(ls_c) WHERE grp_id = ls_g-grp_id GROUP BY ls_c-char_name INTO DATA(lg).
        DATA(lv_val) = SWITCH char18( lg WHEN 'KUNNR' THEN |{ iv_kunnr ALPHA = IN }| WHEN 'KDGRP' THEN iv_kdgrp
                                          WHEN 'VKORG' THEN iv_vkorg WHEN 'VTWEG' THEN iv_vtweg ).
        IF NOT line_exists( it_chr[ grp_id = ls_g-grp_id char_name = lg char_value = lv_val ] ).
          lv_ok = abap_false.
          EXIT.
        ENDIF.
      ENDLOOP.
      IF lv_ok = abap_true.
        rs = ls_g.
        RETURN.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD check.
    rs-confirm = nmin( val1 = is_req-qty val2 = iv_free ).
    IF is_active( ) = abap_false.
      RETURN.
    ENDIF.
    SELECT SINGLE obj_id, bucket, sp_mode AS mode FROM zmt_sp_obj
      WHERE matnr = @is_req-matnr AND werks = @is_req-werks AND sp_mode <> 'O'
        AND ( valid_from = '00000000' OR valid_from <= @is_req-edatu ) AND ( valid_to = '00000000' OR valid_to >= @is_req-edatu )
      INTO @DATA(ls_obj).
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    rs-obj_id = ls_obj-obj_id.
    rs-mode = ls_obj-mode.
    DATA(lv_from) = bucket_start( iv_date = is_req-edatu iv_type = ls_obj-bucket ).
    DATA(lv_to) = bucket_end( iv_start = lv_from iv_type = ls_obj-bucket ).
    IF lv_to < sy-datum.
      RETURN.                                   " past bucket: protects nothing
    ENDIF.

    DATA lt_grp TYPE tt_grp.
    DATA lt_chr TYPE tt_chr.
    SELECT g~grp_id, g~priority, g~grp_name, coalesce( q~qty, g~qty ) AS qty
      FROM zmt_sp_grp AS g LEFT OUTER JOIN zmt_sp_bqty AS q ON q~obj_id = g~obj_id AND q~grp_id = g~grp_id AND q~bucket_start = @lv_from
      WHERE g~obj_id = @ls_obj-obj_id ORDER BY g~priority INTO CORRESPONDING FIELDS OF TABLE @lt_grp.
    SELECT grp_id, char_name, char_value FROM zmt_sp_chr WHERE obj_id = @ls_obj-obj_id INTO TABLE @lt_chr.
    DATA(ls_own) = group_of( it_grp = lt_grp it_chr = lt_chr iv_kunnr = is_req-kunnr iv_kdgrp = is_req-kdgrp iv_vkorg = is_req-vkorg iv_vtweg = is_req-vtweg ).
    rs-grp_name = ls_own-grp_name.

    " consumption: confirmed quantities of open, not rejected items of this material + plant with a delivery date in the bucket
    SELECT a~kunnr, a~vkorg, a~vtweg, k~kdgrp, e~vbeln, e~posnr, SUM( e~bmeng ) AS bmeng
      FROM vbep AS e
      INNER JOIN vbap AS p ON p~vbeln = e~vbeln AND p~posnr = e~posnr
      INNER JOIN vbak AS a ON a~vbeln = e~vbeln
      LEFT OUTER JOIN vbkd AS k ON k~vbeln = e~vbeln AND k~posnr = '000000'
      WHERE p~matnr = @is_req-matnr AND p~werks = @is_req-werks AND p~abgru = '' AND a~vbtyp = 'C'
        AND e~edatu BETWEEN @lv_from AND @lv_to AND e~bmeng > 0
      GROUP BY a~kunnr, a~vkorg, a~vtweg, k~kdgrp, e~vbeln, e~posnr
      INTO TABLE @DATA(lt_cons).
    DATA lt_used TYPE SORTED TABLE OF ty_grp WITH UNIQUE KEY grp_id.
    LOOP AT lt_cons INTO DATA(ls_c) WHERE NOT ( vbeln = is_req-vbeln AND posnr = is_req-posnr ).
      DATA(ls_g) = group_of( it_grp = lt_grp it_chr = lt_chr iv_kunnr = ls_c-kunnr iv_kdgrp = ls_c-kdgrp iv_vkorg = ls_c-vkorg iv_vtweg = ls_c-vtweg ).
      CHECK ls_g-grp_id IS NOT INITIAL.
      READ TABLE lt_used ASSIGNING FIELD-SYMBOL(<u>) WITH TABLE KEY grp_id = ls_g-grp_id.
      IF sy-subrc = 0.
        <u>-qty = <u>-qty + ls_c-bmeng.
      ELSE.
        INSERT VALUE #( grp_id = ls_g-grp_id qty = ls_c-bmeng ) INTO TABLE lt_used.
      ENDIF.
    ENDLOOP.

    " held = remaining protection of every group with a higher priority than the order's own (all groups if unprotected)
    DATA lv_held TYPE bmeng.
    LOOP AT lt_grp INTO DATA(ls_h) WHERE grp_id <> ls_own-grp_id.
      CHECK ls_own-grp_id IS INITIAL OR ls_h-priority < ls_own-priority.
      DATA(lv_used) = VALUE bmeng( lt_used[ grp_id = ls_h-grp_id ]-qty OPTIONAL ).
      lv_held = lv_held + nmax( val1 = 0 val2 = ls_h-qty - lv_used ).
    ENDLOOP.
    rs-held = nmin( val1 = lv_held val2 = iv_free ).
    rs-enforce = xsdbool( ls_obj-mode = 'E' ).
    DATA(lv_after) = nmin( val1 = is_req-qty val2 = nmax( val1 = 0 val2 = iv_free - lv_held ) ).
    IF rs-enforce = abap_true.
      rs-confirm = lv_after.
    ENDIF.
    IF rs-held > 0 AND is_req-vbeln IS NOT INITIAL.
      GET TIME STAMP FIELD DATA(lv_ts).
      MODIFY zmt_sp_log FROM @( VALUE #( vbeln = is_req-vbeln posnr = is_req-posnr checked_at = lv_ts obj_id = ls_obj-obj_id grp_name = ls_own-grp_name
        req_qty = is_req-qty held_qty = rs-held conf_qty = lv_after sp_mode = ls_obj-mode ) ).   " written with the order's LUW (no COMMIT here)
    ENDIF.
  ENDMETHOD.

ENDCLASS.
