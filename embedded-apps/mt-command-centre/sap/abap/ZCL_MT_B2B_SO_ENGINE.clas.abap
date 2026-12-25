"! <p>Retailer PO (ZB2B staging) to SAP sales order - the one engine behind the hourly job (ZMT_B2B_SO_CREATE),
"! the app's "Run now" and line decisions (DocRequestSet actions B2B_RUN / B2B_LINE / B2B_RULE_SAVE) and the
"! corrected batch FM ZSD_MODERN_TRADE_ECOMM_BTCH_DT. Replaces ZB2B_SALES_AUTO.</p>
"! <p>The rules are the same as backend/mtCommandCentre/b2b.js (unit-tested); check one against the other line by
"! line. Design and the corrections to "Sales Order Logic.txt" / ZB2B.docx: docs/design/B2B_SO_LOGIC.md.</p>
"! Per line, in this order (the first failing check decides):
"! <ol><li>MAPPING  no material (no ZSD_MT_RD_MASTER row)         - left out of the order, queue MAPPING</li>
"! <li>EXCLUDED  ZXL1 exclusion valid today                        - on the order, rejected M1</li>
"! <li>STATUS    MVKE-VMSTA sales status                           - rejected M2</li>
"! <li>MRP       (rule) free stock at the PO MRP? none             - rejected M3, queue STOCK;
"!               stock but no valid A926 / A840 ZMRP at that value - ZMRP created in A840 (PO + material)</li>
"! <li>FRESH     FEFO batches at that MRP with shelf life AT ARRIVAL >= ZMT_CUST-ZFRSHN; none - rejected M4</li>
"! <li>PRICE     ZSLP vs ZCMT per piece; mode E Emami final / Z equal / T within tolerance (ZDO5 = diff x qty
"!               when positive, ZDO5 is negative-only in ZEM053); outside - rejected 12, queue PRICE</li></ol>
"! Safe by design: lock per PO (EZMT_B2B_PO), one LUW per PO (order + A840 + staging + result commit together),
"! a real test run (BAPI testrun, rollback), duplicate PO check, item numbers 10/20/30, no XD02 / customer master
"! changes, no hard-coded user or password, no dynamic SQL, never a dump (texts only).
CLASS zcl_mt_b2b_so_engine DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES:
      ty_amount TYPE p LENGTH 13 DECIMALS 2,
      ty_pct    TYPE p LENGTH 5 DECIMALS 1,
      ty_qty    TYPE p LENGTH 13 DECIMALS 3,
      BEGIN OF ty_check, id TYPE string, label TYPE string, ok TYPE abap_bool, detail TYPE string, END OF ty_check,
      tt_check TYPE STANDARD TABLE OF ty_check WITH EMPTY KEY,
      BEGIN OF ty_reason, code TYPE abgru, text TYPE string, END OF ty_reason,
      BEGIN OF ty_batch,
        batch TYPE charg_d, storage_location TYPE lgort_d, mrp TYPE ty_amount,
        mfg_date TYPE string, expiry_date TYPE string, free_qty TYPE i, remaining_pct TYPE ty_pct, pct_known TYPE abap_bool,
      END OF ty_batch,
      tt_batch TYPE STANDARD TABLE OF ty_batch WITH EMPTY KEY,
      BEGIN OF ty_price,
        mode TYPE c LENGTH 1, zslp TYPE ty_amount, zcmt TYPE ty_amount, zcmt_given TYPE abap_bool, diff TYPE ty_amount, tol TYPE ty_amount,
        zcmt_amount TYPE ty_amount, zmdf_amount TYPE ty_amount, zdo5_amount TYPE ty_amount, side TYPE string,
      END OF ty_price,
      BEGIN OF ty_result,
        po_item TYPE ebelp, outcome TYPE string, reason TYPE ty_reason, queue TYPE string, create_mrp_record TYPE abap_bool,
        checks TYPE tt_check, warnings TYPE string_table, fefo TYPE tt_batch, fresh_qty TYPE i, price TYPE ty_price,
        item_mrp TYPE ty_amount,   " MRP the order item carries (VBAP-ZZMRP)
        " SAP order simulation (check runs only, BAPI_SALESORDER_SIMULATE, nothing saved)
        sap_net_value TYPE ty_amount, sap_tax TYPE ty_amount, sap_confirmed TYPE ty_qty, sap_conf_date TYPE string,
      END OF ty_result,
      tt_result TYPE STANDARD TABLE OF ty_result WITH EMPTY KEY,
      BEGIN OF ty_rule,
        mrp_check TYPE abap_bool, price_mode TYPE c LENGTH 1, tol_per_pc TYPE ty_amount, po_incl_gst TYPE abap_bool, source TYPE string,
      END OF ty_rule,
      BEGIN OF ty_cust, freshness TYPE i, transit_days TYPE i, END OF ty_cust,
      BEGIN OF ty_line,
        po_item TYPE ebelp, material TYPE matnr, plant TYPE werks_d, qty TYPE kwmeng, uom TYPE meins, mrp TYPE ty_amount,
        net_value TYPE ty_amount, article TYPE string, ean TYPE string,
      END OF ty_line,
      BEGIN OF ty_ctx,
        today TYPE d, rule TYPE ty_rule, cust TYPE ty_cust, excluded TYPE abap_bool, sales_status TYPE string,
        batches TYPE tt_batch, material_mrp TYPE ty_amount, po_mrp_record TYPE ty_amount, zslp_per_pc TYPE ty_amount,
      END OF ty_ctx,
      BEGIN OF ty_po_result,
        po_no TYPE bstkd, ok TYPE abap_bool, test_run TYPE abap_bool, sales_order TYPE vbeln_va, status TYPE c LENGTH 1,
        lines TYPE tt_result, messages TYPE string_table,
        simulated TYPE abap_bool, sap_ok TYPE abap_bool, sap_net_value TYPE ty_amount, sap_tax TYPE ty_amount,
      END OF ty_po_result,
      tt_po_result TYPE STANDARD TABLE OF ty_po_result WITH EMPTY KEY,
      BEGIN OF ty_substitute,
        material TYPE matnr, text TYPE maktx, crs TYPE string, level TYPE string, fresh_qty TYPE i, enough TYPE abap_bool,
        batch TYPE charg_d, mrp TYPE ty_amount, remaining_pct TYPE ty_pct,
      END OF ty_substitute,
      tt_substitute TYPE STANDARD TABLE OF ty_substitute WITH EMPTY KEY,
      tt_po TYPE STANDARD TABLE OF bstkd WITH EMPTY KEY.

    CONSTANTS gc_gst_pct TYPE p LENGTH 3 DECIMALS 0 VALUE 18.

    "! DocRequestSet entry (B2B_RUN, B2B_SIMULATE, B2B_LINE, B2B_RULE_SAVE). Returns the Result JSON {results:[...]}.
    "! B2B_SIMULATE: any PO, converted ones too, all its lines, as if it were a new order - rules + SAP order
    "! simulation, always a test run (no lock, no staging or order change).
    CLASS-METHODS process
      IMPORTING iv_request_id TYPE zmt_request_id iv_action TYPE zmt_action iv_test_run TYPE abap_bool
                iv_payload TYPE string iv_app_user TYPE zmt_app_user
      RETURNING VALUE(rv_result) TYPE string.
    "! Convert the open POs (all, or the ones given). iv_sweep = also retry POs that got no order (status E).
    CLASS-METHODS run
      IMPORTING it_po TYPE tt_po OPTIONAL iv_test TYPE abap_bool DEFAULT abap_false iv_by TYPE zmt_app_user
                iv_sweep TYPE abap_bool DEFAULT abap_false iv_resim TYPE abap_bool DEFAULT abap_false
      RETURNING VALUE(rt) TYPE tt_po_result.
    CLASS-METHODS evaluate_line IMPORTING is_line TYPE ty_line is_ctx TYPE ty_ctx RETURNING VALUE(rs) TYPE ty_result.
    "! (expiry - arrival) / (expiry - manufacture) x 100. ev_known = false when a date is missing.
    CLASS-METHODS remaining_pct
      IMPORTING iv_mfg TYPE d iv_expiry TYPE d iv_arrival TYPE d
      EXPORTING ev_pct TYPE ty_pct ev_known TYPE abap_bool.
    "! Free batch stock of a plant, as the delivery may use it: storage-location rules of the old FM, open
    "! deliveries taken off, MRP from A974. Used by the engine and by ZSD_MODERN_TRADE_ECOMM_BTCH_DT.
    CLASS-METHODS batches
      IMPORTING iv_matnr TYPE matnr iv_werks TYPE werks_d iv_kunnr TYPE kunnr iv_bukrs TYPE bukrs iv_vtweg TYPE vtweg
      RETURNING VALUE(rt) TYPE tt_batch.
    "! FEFO batches with shelf life at arrival >= the customer's ZFRSHN (and, when given, at this MRP).
    CLASS-METHODS fresh_batches
      IMPORTING iv_matnr TYPE matnr iv_werks TYPE werks_d iv_kunnr TYPE kunnr iv_bukrs TYPE bukrs iv_vtweg TYPE vtweg
                iv_mrp TYPE ty_amount OPTIONAL iv_today TYPE d DEFAULT sy-datum
      RETURNING VALUE(rt) TYPE tt_batch.
    CLASS-METHODS substitutes IMPORTING iv_po_no TYPE bstkd iv_po_item TYPE ebelp RETURNING VALUE(rt) TYPE tt_substitute.

  PRIVATE SECTION.
    TYPES:
      tt_sditm TYPE STANDARD TABLE OF bapisditm WITH DEFAULT KEY,
      tt_cond  TYPE STANDARD TABLE OF bapicond WITH DEFAULT KEY,
      BEGIN OF ty_line_doc,
        ref TYPE string, po_no TYPE bstkd, po_item TYPE ebelp, type TYPE string, material TYPE matnr, manual TYPE abap_bool,
        reason TYPE string, user TYPE string, approved_by TYPE string, requested_by TYPE string,
      END OF ty_line_doc,
      BEGIN OF ty_rule_doc,
        ref TYPE string, sold_to TYPE kunnr, channel TYPE vtweg, mrp_check TYPE abap_bool, price_mode TYPE c LENGTH 1,
        tol_per_pc TYPE ty_amount, po_incl_gst TYPE abap_bool, valid_from TYPE string, valid_to TYPE string,
        freshness TYPE string, transit_days TYPE string, delete TYPE abap_bool, user TYPE string,
      END OF ty_rule_doc,
      BEGIN OF ty_out, ref TYPE string, ok TYPE abap_bool, sales_order TYPE vbeln_va, messages TYPE zcl_mt_o2c_doc=>tt_msg,
        runs TYPE tt_po_result, END OF ty_out.
    CLASS-METHODS one_po
      IMPORTING iv_po_no TYPE bstkd iv_test TYPE abap_bool iv_by TYPE zmt_app_user iv_run_id TYPE sysuuid_c32
                iv_sim TYPE abap_bool DEFAULT abap_false iv_resim TYPE abap_bool DEFAULT abap_false
      RETURNING VALUE(rs) TYPE ty_po_result.
    "! Check runs: SAP's own order simulation of the lines that would go on the order (price, tax, confirmed
    "! quantity, SAP messages). BAPI_SALESORDER_SIMULATE saves nothing; the caller rolls back anyway.
    CLASS-METHODS sap_simulate
      IMPORTING is_head TYPE zb2b_po_header it_it TYPE tt_sditm it_cnd TYPE tt_cond
      CHANGING cs TYPE ty_po_result.
    CLASS-METHODS rule_for IMPORTING iv_kunnr TYPE kunnr iv_vtweg TYPE vtweg RETURNING VALUE(rs) TYPE ty_rule.
    "! The staging loader writes customer numbers without leading zeros (28418); SAP tables, BAPIs and our own
    "! ZMT_CUST / ZMT_B2B_RULE keep them in the internal form (0000028418). Converted once, right after reading.
    CLASS-METHODS norm_head CHANGING cs TYPE zb2b_po_header.
    CLASS-METHODS cust_for IMPORTING iv_kunnr TYPE kunnr RETURNING VALUE(rs) TYPE ty_cust.
    CLASS-METHODS context
      IMPORTING is_head TYPE zb2b_po_header is_item TYPE zb2b_po_item is_rule TYPE ty_rule is_cust TYPE ty_cust
                iv_zslp TYPE ty_amount iv_today TYPE d
      RETURNING VALUE(rs) TYPE ty_ctx.
    CLASS-METHODS zslp_per_pc
      IMPORTING is_head TYPE zb2b_po_header it_items TYPE STANDARD TABLE
      EXPORTING et_zslp TYPE ANY TABLE et_msg TYPE string_table.
    CLASS-METHODS create_po_mrp
      IMPORTING iv_po_no TYPE bstkd iv_matnr TYPE matnr iv_mrp TYPE ty_amount iv_from TYPE d iv_to TYPE d
      RETURNING VALUE(rv_error) TYPE string.
    CLASS-METHODS line_action IMPORTING is_doc TYPE ty_line_doc iv_by TYPE zmt_app_user RETURNING VALUE(rs) TYPE ty_out.
    CLASS-METHODS save_rule IMPORTING is_doc TYPE ty_rule_doc iv_by TYPE zmt_app_user RETURNING VALUE(rs) TYPE ty_out.
    CLASS-METHODS change_item
      IMPORTING iv_vbeln TYPE vbeln_va iv_posnr TYPE posnr_va iv_matnr TYPE matnr OPTIONAL iv_unreject TYPE abap_bool DEFAULT abap_false
                iv_zdo5 TYPE ty_amount OPTIONAL iv_waerk TYPE waerk
      EXPORTING et_msg TYPE string_table ev_ok TYPE abap_bool.
    CLASS-METHODS iso IMPORTING iv TYPE d RETURNING VALUE(rv) TYPE string.
    CLASS-METHODS r2 IMPORTING iv TYPE decfloat34 RETURNING VALUE(rv) TYPE ty_amount.
    CLASS-METHODS fail_check
      IMPORTING iv_id TYPE string iv_label TYPE string iv_detail TYPE string iv_reason TYPE abgru OPTIONAL iv_reason_text TYPE string OPTIONAL
                iv_queue TYPE string iv_on_order TYPE abap_bool DEFAULT abap_true
      CHANGING cs TYPE ty_result.
    CLASS-METHODS lock IMPORTING iv_po_no TYPE bstkd RETURNING VALUE(rv_ok) TYPE abap_bool.
    CLASS-METHODS unlock IMPORTING iv_po_no TYPE bstkd.
    CLASS-METHODS now RETURNING VALUE(rv) TYPE timestampl.
    CLASS-METHODS json IMPORTING ia TYPE any RETURNING VALUE(rv) TYPE string.
    "! BAPI extension row: a character-like BAPE_* structure split over VALUEPART1..4 (it can be longer than 240)
    CLASS-METHODS add_ext IMPORTING iv_structure TYPE te_struc is_data TYPE any CHANGING ct_ext TYPE bapiparex_t.
ENDCLASS.

CLASS zcl_mt_b2b_so_engine IMPLEMENTATION.

  METHOD process.
    DATA: BEGIN OF ls_run, docs TYPE STANDARD TABLE OF ty_line_doc WITH EMPTY KEY, END OF ls_run,
          BEGIN OF ls_rules, docs TYPE STANDARD TABLE OF ty_rule_doc WITH EMPTY KEY, END OF ls_rules,
          BEGIN OF ls_res, results TYPE STANDARD TABLE OF ty_out WITH EMPTY KEY, END OF ls_res.
    DATA: BEGIN OF ls_rundoc, ref TYPE string, po_nos TYPE tt_po, user TYPE string, END OF ls_rundoc,
          BEGIN OF ls_runin, docs LIKE STANDARD TABLE OF ls_rundoc WITH EMPTY KEY, END OF ls_runin.
    " a retry of a request already answered returns the stored answer and changes nothing
    IF iv_test_run = abap_false.
      SELECT SINGLE result_json FROM zmt_doc_idemp INTO @DATA(lv_stored) WHERE request_id = @iv_request_id AND ref = 'B2B'.
      IF sy-subrc = 0.
        rv_result = lv_stored. RETURN.
      ENDIF.
    ENDIF.
    TRY.
        CASE iv_action.
          WHEN 'B2B_RUN'.
            /ui2/cl_json=>deserialize( EXPORTING json = iv_payload pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_runin ).
            LOOP AT ls_runin-docs INTO ls_rundoc.
              DATA(lt_runs) = run( it_po = ls_rundoc-po_nos iv_test = iv_test_run iv_by = iv_app_user ).
              APPEND VALUE #( ref = ls_rundoc-ref ok = abap_true runs = lt_runs ) TO ls_res-results.
            ENDLOOP.
          WHEN 'B2B_SIMULATE'.
            /ui2/cl_json=>deserialize( EXPORTING json = iv_payload pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_runin ).
            LOOP AT ls_runin-docs INTO ls_rundoc.
              DATA(lt_sims) = run( it_po = ls_rundoc-po_nos iv_test = abap_true iv_by = iv_app_user iv_resim = abap_true ).
              APPEND VALUE #( ref = ls_rundoc-ref ok = abap_true runs = lt_sims ) TO ls_res-results.
            ENDLOOP.
          WHEN 'B2B_LINE'.
            /ui2/cl_json=>deserialize( EXPORTING json = iv_payload pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_run ).
            LOOP AT ls_run-docs INTO DATA(ls_line).
              DATA(ls_o) = line_action( is_doc = ls_line iv_by = iv_app_user ).
              ls_o-ref = ls_line-ref.
              APPEND ls_o TO ls_res-results.
            ENDLOOP.
          WHEN 'B2B_RULE_SAVE'.
            /ui2/cl_json=>deserialize( EXPORTING json = iv_payload pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_rules ).
            LOOP AT ls_rules-docs INTO DATA(ls_rule).
              DATA(ls_r) = save_rule( is_doc = ls_rule iv_by = iv_app_user ).
              ls_r-ref = ls_rule-ref.
              APPEND ls_r TO ls_res-results.
            ENDLOOP.
          WHEN OTHERS.
            APPEND VALUE #( ref = 'ALL' messages = VALUE #( ( type = 'E' text = |Action { iv_action } is not offered| ) ) ) TO ls_res-results.
        ENDCASE.
      CATCH cx_root INTO DATA(lx).
        ROLLBACK WORK.
        APPEND VALUE #( ref = 'ALL' messages = VALUE #( ( type = 'E' text = CONV #( lx->get_text( ) ) ) ) ) TO ls_res-results.
    ENDTRY.
    rv_result = json( ls_res ).
    IF iv_test_run = abap_false AND iv_action <> 'B2B_SIMULATE'.
      CALL FUNCTION 'Z_MT_IDEMP_SAVE' IN UPDATE TASK
        EXPORTING iv_request_id = iv_request_id iv_ref = CONV zmt_doc_ref( 'B2B' ) iv_action = iv_action
                  iv_app_user = iv_app_user iv_result = rv_result.
      COMMIT WORK AND WAIT.
    ENDIF.
  ENDMETHOD.

  METHOD run.
    DATA lt_po TYPE tt_po.
    DATA(lv_run_id) = cl_system_uuid=>create_uuid_c32_static( ).
    IF it_po IS NOT INITIAL.
      lt_po = it_po.
    ELSE.
      " new POs, POs with lines put back for another try (R, e.g. after an article was mapped) and, in the
      " midnight sweep, POs that got no order last time
      SELECT DISTINCT h~po_no FROM zb2b_po_header AS h INNER JOIN zb2b_po_item AS i ON i~po_no = h~po_no
        WHERE ( h~status = '' OR i~status = 'R' OR ( h~status = 'E' AND @iv_sweep = @abap_true ) )
          AND ( h~po_validity_date >= @sy-datum OR h~po_extensoin_date >= @sy-datum OR h~po_validity_date = '00000000' )
        ORDER BY h~po_no INTO TABLE @lt_po UP TO 2000 ROWS.
    ENDIF.
    " a check of up to 20 POs also asks SAP to simulate each order (price, confirmed quantity); larger checks give the rules only
    DATA(lv_test) = xsdbool( iv_test = abap_true OR iv_resim = abap_true ).
    DATA(lv_sim) = xsdbool( lv_test = abap_true AND lines( lt_po ) <= 20 ).
    LOOP AT lt_po INTO DATA(lv_po).
      APPEND one_po( iv_po_no = lv_po iv_test = lv_test iv_by = iv_by iv_run_id = lv_run_id iv_sim = lv_sim iv_resim = iv_resim ) TO rt.
    ENDLOOP.
    IF lv_test = abap_false AND rt IS NOT INITIAL.
      INSERT zmt_b2b_run FROM @( VALUE #( run_id = lv_run_id started_at = now( ) started_by = iv_by pos = lines( rt )
        created = REDUCE i( INIT n = 0 FOR r IN rt WHERE ( sales_order IS NOT INITIAL ) NEXT n = n + 1 )
        partial_cnt = REDUCE i( INIT n = 0 FOR r IN rt WHERE ( status = 'O' ) NEXT n = n + 1 )
        errors  = REDUCE i( INIT n = 0 FOR r IN rt WHERE ( status = 'E' ) NEXT n = n + 1 ) ) ).
      COMMIT WORK.
    ENDIF.
  ENDMETHOD.

  METHOD one_po.
    rs-po_no = iv_po_no. rs-test_run = iv_test.
    IF iv_resim = abap_false AND lock( iv_po_no ) = abap_false.
      rs-messages = VALUE #( ( |PO { iv_po_no } is being processed right now - it is picked up by the next run| ) ). RETURN.
    ENDIF.
    TRY.
        SELECT SINGLE * FROM zb2b_po_header INTO @DATA(ls_head) WHERE po_no = @iv_po_no.
        norm_head( CHANGING cs = ls_head ).
        IF ls_head-po_no IS INITIAL.
          rs-messages = VALUE #( ( |PO { iv_po_no } is not in staging| ) ). unlock( iv_po_no ). RETURN.
        ENDIF.
        AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_head-sales_org ID 'VTWEG' FIELD ls_head-distr_channel
                                            ID 'SPART' FIELD ls_head-division ID 'ACTVT' FIELD '01'.
        IF sy-subrc <> 0.
          rs-messages = VALUE #( ( |No authorisation to create orders in sales org { ls_head-sales_org }| ) ). unlock( iv_po_no ). RETURN.
        ENDIF.
        SELECT * FROM zb2b_po_item
          WHERE po_no = @iv_po_no AND ( status = '' OR status = 'R' OR @iv_resim = @abap_true ) ORDER BY po_item
          INTO TABLE @DATA(lt_items).
        IF iv_resim = abap_true.
          CLEAR ls_head-sales_doc_no.   " simulate it as a new order; nothing is written below (test run)
        ENDIF.
        IF lt_items IS INITIAL.
          rs-messages = VALUE #( ( |PO { iv_po_no }: no line waiting| ) ). unlock( iv_po_no ). RETURN.
        ENDIF.
        " the same PO number may already have an order for this sold-to (retailers resend POs)
        IF ls_head-sales_doc_no IS INITIAL AND iv_resim = abap_false.
          SELECT SINGLE k~vbeln FROM vbkd AS k INNER JOIN vbak AS a ON a~vbeln = k~vbeln
            WHERE k~bstkd = @ls_head-po_no AND k~posnr = '000000' AND a~kunnr = @ls_head-sold_to_party AND a~vbtyp = 'C'
            INTO @DATA(lv_dup).
          IF sy-subrc = 0.
            rs-messages = VALUE #( ( |PO { iv_po_no } already has sales order { lv_dup }| ) ).
            IF iv_test = abap_false.
              UPDATE zb2b_po_header SET status = 'E', remarks = @( |Already has sales order { lv_dup }| ) WHERE po_no = @iv_po_no.
              COMMIT WORK.
            ENDIF.
            unlock( iv_po_no ). RETURN.
          ENDIF.
        ENDIF.

        DATA(ls_rule) = rule_for( iv_kunnr = ls_head-sold_to_party iv_vtweg = ls_head-distr_channel ).
        DATA(ls_cust) = cust_for( ls_head-sold_to_party ).
        " ZSLP per piece from one pricing simulation of the mapped lines (ZEM053 step 970)
        TYPES: BEGIN OF ty_zslp, po_item TYPE ebelp, per_pc TYPE ty_amount, END OF ty_zslp.
        DATA lt_zslp TYPE HASHED TABLE OF ty_zslp WITH UNIQUE KEY po_item.
        zslp_per_pc( EXPORTING is_head = ls_head it_items = lt_items IMPORTING et_zslp = lt_zslp et_msg = DATA(lt_sim_msg) ).
        APPEND LINES OF lt_sim_msg TO rs-messages.

        LOOP AT lt_items INTO DATA(ls_item).
          DATA(ls_ctx) = context( is_head = ls_head is_item = ls_item is_rule = ls_rule is_cust = ls_cust
                                  iv_zslp = VALUE #( lt_zslp[ po_item = ls_item-po_item ]-per_pc OPTIONAL ) iv_today = sy-datum ).
          APPEND evaluate_line( is_line = VALUE #( po_item = ls_item-po_item material = ls_item-material plant = ls_item-werks
                                                   qty = ls_item-ord_quantity uom = ls_item-uom mrp = ls_item-mrp net_value = ls_item-ord_net_val
                                                   article = ls_item-article_code ean = ls_item-ean )
                                  is_ctx = ls_ctx ) TO rs-lines.
        ENDLOOP.
        DATA(lv_on) = REDUCE i( INIT n = 0 FOR r IN rs-lines WHERE ( outcome <> 'NOT_ON_ORDER' ) NEXT n = n + 1 ).
        rs-status = COND #( WHEN lv_on = 0 AND ls_head-sales_doc_no IS INITIAL THEN 'E'
                            WHEN REDUCE i( INIT n = 0 FOR r IN rs-lines WHERE ( outcome = 'ON_ORDER' ) NEXT n = n + 1 ) = lines( rs-lines ) THEN 'S'
                            ELSE 'O' ).

        " ---- build the order (new) or the added items (existing order)
        DATA: ls_hd TYPE bapisdhd1, ls_hdx TYPE bapisdhd1x, lt_it TYPE STANDARD TABLE OF bapisditm, lt_itx TYPE STANDARD TABLE OF bapisditmx,
              lt_par TYPE STANDARD TABLE OF bapiparnr, lt_sch TYPE STANDARD TABLE OF bapischdl, lt_schx TYPE STANDARD TABLE OF bapischdlx,
              lt_cnd TYPE STANDARD TABLE OF bapicond, lt_cndx TYPE STANDARD TABLE OF bapicondx, lt_ext TYPE STANDARD TABLE OF bapiparex,
              lt_ret TYPE bapiret2_t, lv_vbeln TYPE vbeln_va, lv_posnr TYPE posnr_va.
        TYPES: BEGIN OF ty_map, po_item TYPE ebelp, posnr TYPE posnr_va, END OF ty_map.
        DATA lt_map TYPE STANDARD TABLE OF ty_map WITH EMPTY KEY.
        IF ls_head-sales_doc_no IS NOT INITIAL.
          SELECT MAX( posnr ) FROM vbap WHERE vbeln = @ls_head-sales_doc_no INTO @lv_posnr.
        ENDIF.
        DATA(lv_waerk) = CONV waerk( 'INR' ).
        LOOP AT rs-lines INTO DATA(ls_res) WHERE outcome <> 'NOT_ON_ORDER'.
          ls_item = lt_items[ po_item = ls_res-po_item ].
          lv_posnr = lv_posnr + 10.
          APPEND VALUE #( po_item = ls_res-po_item posnr = lv_posnr ) TO lt_map.
          APPEND VALUE #( itm_number = lv_posnr material = ls_item-material plant = ls_item-werks target_qty = ls_item-ord_quantity
                          target_qu = ls_item-uom po_itm_no = ls_item-po_item reason_rej = ls_res-reason-code ) TO lt_it.
          APPEND VALUE #( itm_number = lv_posnr updateflag = 'I' material = 'X' plant = 'X' target_qty = 'X' target_qu = 'X'
                          po_itm_no = 'X' reason_rej = xsdbool( ls_res-reason-code IS NOT INITIAL ) ) TO lt_itx.
          APPEND VALUE #( itm_number = lv_posnr sched_line = '0001' req_qty = ls_item-ord_quantity req_date = sy-datum ) TO lt_sch.
          APPEND VALUE #( itm_number = lv_posnr sched_line = '0001' updateflag = 'I' req_qty = 'X' req_date = 'X' ) TO lt_schx.
          " item MRP (VBAP-ZZMRP: batch determination only picks batches with this MRP) and the B2B fields
          " ZB2B_SALES_AUTO filled, which the ASN, billing exit and reports read: PO item, article, EAN
          DATA ls_bape TYPE bape_vbap. DATA ls_bapex TYPE bape_vbapx.
          DATA(lv_item_mrp) = COND ty_amount( WHEN ls_res-item_mrp > 0 THEN ls_res-item_mrp ELSE ls_item-mrp ).
          ls_bape = VALUE #( vbeln = ls_head-sales_doc_no posnr = lv_posnr zzmrp = lv_item_mrp   " BAPE_VBAP-ZZMRP is CURR 11 on EDS; add_ext moves it byte-wise
                             po_item = ls_item-po_item article_code = ls_item-article_code ean = ls_item-ean ).
          ls_bapex = VALUE #( vbeln = ls_head-sales_doc_no posnr = lv_posnr zzmrp = 'X' po_item = 'X' article_code = 'X' ean = 'X' ).
          add_ext( EXPORTING iv_structure = 'BAPE_VBAP' is_data = ls_bape CHANGING ct_ext = lt_ext ).
          add_ext( EXPORTING iv_structure = 'BAPE_VBAPX' is_data = ls_bapex CHANGING ct_ext = lt_ext ).
          " customer price as ZCMT (fixed amount = line value), and the agreed difference as ZDO5 (negative only)
          IF ls_res-price-zcmt_given = abap_true.
            APPEND VALUE #( itm_number = lv_posnr cond_type = 'ZCMT' cond_value = ls_res-price-zcmt_amount currency = lv_waerk ) TO lt_cnd.
            APPEND VALUE #( itm_number = lv_posnr cond_type = 'ZCMT' updateflag = 'I' cond_value = 'X' currency = 'X' ) TO lt_cndx.
          ENDIF.
          IF ls_res-price-zdo5_amount > 0.
            APPEND VALUE #( itm_number = lv_posnr cond_type = 'ZDO5' cond_value = 0 - ls_res-price-zdo5_amount currency = lv_waerk ) TO lt_cnd.
            APPEND VALUE #( itm_number = lv_posnr cond_type = 'ZDO5' updateflag = 'I' cond_value = 'X' currency = 'X' ) TO lt_cndx.
          ENDIF.
        ENDLOOP.

        IF iv_test = abap_true.
          rs-ok = abap_true.
          IF iv_sim = abap_true AND lt_it IS NOT INITIAL.
            IF ls_head-sales_doc_no IS INITIAL.
              sap_simulate( EXPORTING is_head = ls_head it_it = lt_it it_cnd = lt_cnd CHANGING cs = rs ).
            ELSE.
              APPEND |SAP simulation: the lines are added to order { ls_head-sales_doc_no ALPHA = OUT }, so only the rules were checked| TO rs-messages.
            ENDIF.
          ENDIF.
          CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'. unlock( iv_po_no ). RETURN.
        ENDIF.

        " PO-specific ZMRP first (A840), in the same LUW, so the order's pricing finds it
        LOOP AT rs-lines INTO ls_res WHERE create_mrp_record = abap_true.
          ls_item = lt_items[ po_item = ls_res-po_item ].
          DATA(lv_err) = create_po_mrp( iv_po_no = iv_po_no iv_matnr = ls_item-material iv_mrp = CONV #( ls_item-mrp )
                                        iv_from = COND #( WHEN ls_head-po_creation_date IS NOT INITIAL THEN ls_head-po_creation_date ELSE sy-datum )
                                        iv_to = COND #( WHEN ls_head-po_extensoin_date > ls_head-po_validity_date THEN ls_head-po_extensoin_date
                                                        WHEN ls_head-po_validity_date IS NOT INITIAL THEN ls_head-po_validity_date ELSE '99991231' ) ).
          IF lv_err IS NOT INITIAL. APPEND lv_err TO rs-messages. ENDIF.
        ENDLOOP.

        IF lt_it IS NOT INITIAL AND ls_head-sales_doc_no IS INITIAL.
          ls_hd = VALUE #( doc_type = ls_head-sales_doc_typ sales_org = ls_head-sales_org distr_chan = ls_head-distr_channel division = ls_head-division
                           purch_no_c = ls_head-po_no purch_date = ls_head-po_creation_date ).
          " PO validity / extension: ECC BAPISDHD1 has no BINDG_DATE - they go in BAPE_VBAK (PO_VAL_DATE, VAL_EXT_DATE) below
          ls_hdx = VALUE #( updateflag = 'I' doc_type = 'X' sales_org = 'X' distr_chan = 'X' division = 'X' purch_no_c = 'X' purch_date = 'X' ).
          " the ship-to (retailer DC) only when the staging row has one of its own; otherwise SAP proposes it from the
          " customer master, as ZB2B_SALES_AUTO did. Incoterms and payment terms also come from the customer master.
          lt_par = VALUE #( ( partn_role = 'AG' partn_numb = ls_head-sold_to_party ) ).
          IF ls_head-ship_to_party IS NOT INITIAL AND ls_head-ship_to_party <> ls_head-sold_to_party.
            APPEND VALUE #( partn_role = 'WE' partn_numb = ls_head-ship_to_party ) TO lt_par.
          ENDIF.
          " PO validity / extension on the order header (VBAK custom fields of ZB2B_SALES_AUTO, read by later programs)
          DATA ls_bapk TYPE bape_vbak. DATA ls_bapkx TYPE bape_vbakx.
          ls_bapk = VALUE #( po_val_date = ls_head-po_validity_date val_ext_date = ls_head-po_extensoin_date
                             val_ext_reason = ls_head-val_exten_reason po_no = ls_head-po_no ).
          ls_bapkx = VALUE #( po_val_date = 'X' val_ext_date = 'X' val_ext_reason = 'X' po_no = 'X' ).
          add_ext( EXPORTING iv_structure = 'BAPE_VBAK' is_data = ls_bapk CHANGING ct_ext = lt_ext ).
          add_ext( EXPORTING iv_structure = 'BAPE_VBAKX' is_data = ls_bapkx CHANGING ct_ext = lt_ext ).
          CALL FUNCTION 'BAPI_SALESORDER_CREATEFROMDAT2'
            EXPORTING order_header_in = ls_hd order_header_inx = ls_hdx
            IMPORTING salesdocument = lv_vbeln
            TABLES return = lt_ret order_items_in = lt_it order_items_inx = lt_itx order_partners = lt_par
                   order_schedules_in = lt_sch order_schedules_inx = lt_schx order_conditions_in = lt_cnd order_conditions_inx = lt_cndx
                   extensionin = lt_ext.
        ELSEIF lt_it IS NOT INITIAL.
          lv_vbeln = ls_head-sales_doc_no.
          CALL FUNCTION 'BAPI_SALESORDER_CHANGE'
            EXPORTING salesdocument = lv_vbeln order_header_inx = VALUE bapisdh1x( updateflag = 'U' )
            TABLES return = lt_ret order_item_in = lt_it order_item_inx = lt_itx schedule_lines = lt_sch schedule_linesx = lt_schx
                   conditions_in = lt_cnd conditions_inx = lt_cndx extensionin = lt_ext.
        ENDIF.
        LOOP AT lt_ret INTO DATA(ls_m) WHERE type CA 'EAW'.
          APPEND |{ ls_m-type }: { ls_m-message }| TO rs-messages.
        ENDLOOP.
        IF line_exists( lt_ret[ type = 'E' ] ) OR line_exists( lt_ret[ type = 'A' ] ).
          CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
          rs-status = 'E'. rs-ok = abap_false.
          UPDATE zb2b_po_header SET status = 'E', remarks = @( substring( val = concat_lines_of( table = rs-messages sep = '; ' ) len = nmin( val1 = 255 val2 = strlen( concat_lines_of( table = rs-messages sep = '; ' ) ) ) ) )
            WHERE po_no = @iv_po_no.
          COMMIT WORK.
          unlock( iv_po_no ). RETURN.
        ENDIF.

        " ---- staging write-back and the result rows, in the same LUW as the order
        rs-sales_order = lv_vbeln. rs-ok = abap_true.
        DATA(lv_now) = now( ).
        LOOP AT rs-lines INTO ls_res.
          DATA(lv_pos) = VALUE posnr_va( lt_map[ po_item = ls_res-po_item ]-posnr OPTIONAL ).
          DATA(lv_text) = VALUE string( ls_res-checks[ ok = abap_false ]-detail OPTIONAL ).
          UPDATE zb2b_po_item SET status = @( COND #( WHEN ls_res-outcome = 'NOT_ON_ORDER' THEN 'E' WHEN ls_res-outcome = 'REJECTED' THEN 'J' ELSE 'S' ) ),
                                  sales_doc_no = @lv_vbeln, sales_item = @lv_pos, reason_rej = @ls_res-reason-text,
                                  remarks = @( substring( val = lv_text len = nmin( val1 = 255 val2 = strlen( lv_text ) ) ) ),
                                  sap_net_val = @ls_res-price-zcmt_amount, diff_price = @ls_res-price-diff,
                                  mrp_check = @( xsdbool( NOT line_exists( ls_res-checks[ id = 'MRP' ok = abap_false ] ) ) ),
                                  cost_check = @( xsdbool( NOT line_exists( ls_res-checks[ id = 'PRICE' ok = abap_false ] ) ) )
            WHERE po_no = @iv_po_no AND po_item = @ls_res-po_item.
          MODIFY zmt_b2b_res FROM @( VALUE #( po_no = iv_po_no po_item = ls_res-po_item run_id = iv_run_id outcome = ls_res-outcome
              abgru = ls_res-reason-code queue = ls_res-queue zdo5 = ls_res-price-zdo5_amount po_mrp_rec = ls_res-create_mrp_record
              result_json = json( ls_res ) processed_by = iv_by processed_at = lv_now ) ).
        ENDLOOP.
        MODIFY zmt_b2b_res FROM @( VALUE #( po_no = iv_po_no po_item = '00000' run_id = iv_run_id outcome = rs-status
            result_json = json( ls_rule ) processed_by = iv_by processed_at = lv_now ) ).
        UPDATE zb2b_po_header SET status = @rs-status, sales_doc_no = @lv_vbeln,
                                  remarks = @( COND #( WHEN rs-status = 'S' THEN |Order { lv_vbeln }| ELSE |Order { lv_vbeln }, some lines rejected or left out| ) )
          WHERE po_no = @iv_po_no.
        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = abap_true.
      CATCH cx_root INTO DATA(lx).
        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
        rs-ok = abap_false. APPEND lx->get_text( ) TO rs-messages.
    ENDTRY.
    unlock( iv_po_no ).
  ENDMETHOD.

  METHOD sap_simulate.
    DATA: lt_in  TYPE STANDARD TABLE OF bapiitemin, lt_par TYPE STANDARD TABLE OF bapipartnr,
          lt_out TYPE STANDARD TABLE OF bapiitemex, lt_edu TYPE STANDARD TABLE OF bapisdhedu, lt_msg TYPE STANDARD TABLE OF bapiret2,
          ls_ret TYPE bapireturn, ls_it TYPE bapisditm, ls_cnd TYPE bapicond.
    cs-simulated = abap_true.
    IF is_head-sold_to_party IS INITIAL.
      APPEND |SAP simulation: the PO has no customer (sold-to party), so SAP cannot price it| TO cs-messages. RETURN.
    ENDIF.
    " every line that goes on the order, rejected ones too: for those SAP's price shows what it would be if accepted
    LOOP AT it_it INTO ls_it.
      " BAPIITEMIN-REQ_QTY has three implied decimals (quantity x 1000); one condition per item: the customer price ZCMT
      DATA(ls_in) = VALUE bapiitemin( itm_number = ls_it-itm_number material = ls_it-material plant = ls_it-plant
                                      po_itm_no = ls_it-po_itm_no req_qty = CONV #( ls_it-target_qty * 1000 ) sales_unit = ls_it-target_qu ).
      READ TABLE it_cnd INTO ls_cnd WITH KEY itm_number = ls_it-itm_number cond_type = 'ZCMT'.
      IF sy-subrc = 0.
        ls_in-cond_type = 'ZCMT'. ls_in-cond_value = ls_cnd-cond_value. ls_in-currency = ls_cnd-currency.
      ENDIF.
      APPEND ls_in TO lt_in.   " no schedule line: SAP proposes the date from the route (a date of today can be 'in the past')
    ENDLOOP.
    IF lt_in IS INITIAL.
      APPEND |SAP simulation: no line has a material, so there is nothing to price| TO cs-messages. RETURN.
    ENDIF.
    lt_par = VALUE #( ( partn_role = 'AG' partn_numb = is_head-sold_to_party ) ).
    IF is_head-ship_to_party IS NOT INITIAL AND is_head-ship_to_party <> is_head-sold_to_party.
      APPEND VALUE #( partn_role = 'WE' partn_numb = is_head-ship_to_party ) TO lt_par.
    ENDIF.
    CALL FUNCTION 'BAPI_SALESORDER_SIMULATE'
      EXPORTING order_header_in = VALUE bapisdhead( doc_type = is_head-sales_doc_typ sales_org = is_head-sales_org distr_chan = is_head-distr_channel
                                                    division = is_head-division purch_no = CONV #( is_head-po_no ) purch_date = is_head-po_creation_date )
      IMPORTING return = ls_ret
      TABLES order_items_in = lt_in order_partners = lt_par
             order_items_out = lt_out order_schedule_ex = lt_edu messagetable = lt_msg.
    cs-sap_ok = xsdbool( ls_ret-type NA 'EA' AND NOT line_exists( lt_msg[ type = 'E' ] ) AND NOT line_exists( lt_msg[ type = 'A' ] ) ).
    " the RETURN message repeats the first error of MESSAGETABLE: only when the table has none
    IF ls_ret-type CA 'EA' AND ls_ret-message IS NOT INITIAL AND NOT line_exists( lt_msg[ message = ls_ret-message ] ).
      APPEND |SAP simulation: { ls_ret-message }| TO cs-messages.
    ENDIF.
    DATA(lv_n) = 0.
    LOOP AT lt_msg INTO DATA(ls_m) WHERE type CA 'EAW' AND message IS NOT INITIAL.
      lv_n = lv_n + 1.
      IF lv_n > 8. EXIT. ENDIF.
      APPEND |SAP simulation { ls_m-type }: { ls_m-message }| TO cs-messages.
    ENDLOOP.
    IF line_exists( it_cnd[ cond_type = 'ZDO5' ] ).
      APPEND |SAP simulation: the agreed difference (ZDO5) is not in this price; it is added when the order is created| TO cs-messages.
    ENDIF.
    " back to the PO lines through the order item number we gave each line (PO item -> ITM_NUMBER of it_it);
    " order totals count only the lines that go on the order unrejected
    LOOP AT cs-lines ASSIGNING FIELD-SYMBOL(<l>) WHERE outcome <> 'NOT_ON_ORDER'.
      READ TABLE it_it INTO ls_it WITH KEY po_itm_no = CONV bapisditm-po_itm_no( <l>-po_item ).
      CHECK sy-subrc = 0.
      READ TABLE lt_out INTO DATA(ls_o) WITH KEY itm_number = ls_it-itm_number.
      CHECK sy-subrc = 0.
      <l>-sap_net_value = ls_o-net_value1. <l>-sap_tax = ls_o-tx_doc_cur.
      IF <l>-outcome = 'ON_ORDER'.
        cs-sap_net_value = cs-sap_net_value + ls_o-net_value1. cs-sap_tax = cs-sap_tax + ls_o-tx_doc_cur.
      ENDIF.
      LOOP AT lt_edu INTO DATA(ls_e) WHERE itm_number = ls_o-itm_number AND confir_qty > 0.
        <l>-sap_confirmed = <l>-sap_confirmed + ls_e-confir_qty.
        IF <l>-sap_conf_date IS INITIAL. <l>-sap_conf_date = iso( ls_e-req_date ). ENDIF.
      ENDLOOP.
    ENDLOOP.
  ENDMETHOD.

  METHOD evaluate_line.
    rs-po_item = is_line-po_item. rs-outcome = 'ON_ORDER'.
    DATA(ls_rule) = is_ctx-rule.

    IF is_line-material IS INITIAL.
      fail_check( EXPORTING iv_id = 'MAPPING' iv_label = 'Article mapped to an SAP material'
                            iv_detail = |Article { COND string( WHEN is_line-article IS NOT INITIAL THEN is_line-article WHEN is_line-ean IS NOT INITIAL THEN is_line-ean ELSE '?' ) } has no row in the RD master (ZSD_MT_RD_MASTER)|
                            iv_queue = 'MAPPING' iv_on_order = abap_false CHANGING cs = rs ). RETURN.
    ENDIF.
    APPEND VALUE #( id = 'MAPPING' label = 'Article mapped to an SAP material' ok = abap_true detail = |{ is_line-material ALPHA = OUT }| ) TO rs-checks.
    IF is_line-qty <= 0.
      fail_check( EXPORTING iv_id = 'QTY' iv_label = 'Quantity' iv_detail = 'Quantity is zero' iv_queue = 'MAPPING' iv_on_order = abap_false CHANGING cs = rs ). RETURN.
    ENDIF.
    IF is_ctx-excluded = abap_true.
      fail_check( EXPORTING iv_id = 'EXCLUDED' iv_label = 'Material not excluded for the customer' iv_detail = 'Exclusion ZXL1 is valid today'
                            iv_reason = 'M1' iv_reason_text = 'Material excluded for the customer' iv_queue = 'BLOCKED' CHANGING cs = rs ). RETURN.
    ENDIF.
    APPEND VALUE #( id = 'EXCLUDED' label = 'Material not excluded for the customer' ok = abap_true detail = 'No ZXL1 exclusion' ) TO rs-checks.
    IF is_ctx-sales_status IS NOT INITIAL.
      fail_check( EXPORTING iv_id = 'STATUS' iv_label = 'Material open for sales' iv_detail = |Sales status: { is_ctx-sales_status }|
                            iv_reason = 'M2' iv_reason_text = 'Material blocked for sales' iv_queue = 'BLOCKED' CHANGING cs = rs ). RETURN.
    ENDIF.
    APPEND VALUE #( id = 'STATUS' label = 'Material open for sales' ok = abap_true detail = 'No sales status' ) TO rs-checks.

    " ---- MRP + freshness, on the batches of the item plant
    DATA(lv_arrival) = CONV d( is_ctx-today + is_ctx-cust-transit_days ).
    DATA(lv_min) = is_ctx-cust-freshness.
    DATA(lv_po_mrp) = is_line-mrp.
    DATA(lt_at) = is_ctx-batches.
    LOOP AT lt_at ASSIGNING FIELD-SYMBOL(<b>).
      remaining_pct( EXPORTING iv_mfg = CONV d( replace( val = <b>-mfg_date sub = '-' with = '' occ = 0 ) )
                               iv_expiry = CONV d( replace( val = <b>-expiry_date sub = '-' with = '' occ = 0 ) ) iv_arrival = lv_arrival
                     IMPORTING ev_pct = <b>-remaining_pct ev_known = <b>-pct_known ).
    ENDLOOP.
    IF ls_rule-mrp_check = abap_true AND lv_po_mrp > 0.
      DATA(lt_all) = lt_at.
      DELETE lt_at WHERE mrp <> lv_po_mrp.
      IF lt_at IS INITIAL.
        SORT lt_all BY mrp. DELETE ADJACENT DUPLICATES FROM lt_all COMPARING mrp.
        DATA(lv_mrps) = REDUCE string( INIT s = `` FOR b IN lt_all NEXT s = COND #( WHEN s IS INITIAL THEN |{ b-mrp }| ELSE |{ s }, { b-mrp }| ) ).
        fail_check( EXPORTING iv_id = 'MRP' iv_label = 'Stock at the PO MRP'
                              iv_detail = |PO MRP { lv_po_mrp }; stock in this plant has MRP { COND string( WHEN lv_mrps IS INITIAL THEN 'none' ELSE lv_mrps ) }|
                              iv_reason = 'M3' iv_reason_text = 'MRP not available in stock' iv_queue = 'STOCK' CHANGING cs = rs ). RETURN.
      ENDIF.
      DATA(lv_known) = xsdbool( is_ctx-material_mrp = lv_po_mrp OR is_ctx-po_mrp_record = lv_po_mrp ).
      rs-create_mrp_record = xsdbool( lv_known = abap_false ).
      APPEND VALUE #( id = 'MRP' label = 'Stock at the PO MRP' ok = abap_true
                      detail = COND #( WHEN lv_known = abap_true THEN |MRP { lv_po_mrp } valid in SAP|
                                       ELSE |MRP { lv_po_mrp } in stock; ZMRP record for this PO will be created (A840)| ) ) TO rs-checks.
    ELSE.
      APPEND VALUE #( id = 'MRP' label = 'Stock at the PO MRP' ok = abap_true
                      detail = COND #( WHEN ls_rule-mrp_check = abap_true THEN 'PO has no MRP - not checked' ELSE 'MRP check is off for this customer' ) ) TO rs-checks.
    ENDIF.

    DATA(lt_fresh) = lt_at.
    DELETE lt_fresh WHERE pct_known = abap_false OR remaining_pct <= 0 OR remaining_pct < lv_min OR free_qty <= 0.
    SORT lt_fresh BY remaining_pct ASCENDING expiry_date ASCENDING.   " FEFO: the batch that expires first goes first
    rs-fefo = lt_fresh.
    rs-fresh_qty = REDUCE i( INIT n = 0 FOR b IN lt_fresh NEXT n = n + b-free_qty ).
    IF lt_fresh IS INITIAL.
      rs-create_mrp_record = abap_false.   " no ZMRP for a PO line that cannot be supplied
      DATA(lt_best) = lt_at. DELETE lt_best WHERE pct_known = abap_false. SORT lt_best BY remaining_pct DESCENDING.
      fail_check( EXPORTING iv_id = 'FRESH' iv_label = 'Fresh stock (shelf life at arrival)'
                            iv_detail = |Needs { lv_min }% shelf life on { iso( lv_arrival ) }; best batch at this MRP has {
                                         COND string( WHEN lt_best IS INITIAL THEN 'no shelf-life data' ELSE |{ lt_best[ 1 ]-remaining_pct }%| ) }|
                            iv_reason = 'M4' iv_reason_text = 'Fresh stock not available' iv_queue = 'STOCK' CHANGING cs = rs ). RETURN.
    ENDIF.
    IF rs-fresh_qty < is_line-qty.
      APPEND |Only { rs-fresh_qty } of { CONV i( is_line-qty ) } PC are fresh enough today - SAP confirms the rest when stock arrives| TO rs-warnings.
    ENDIF.
    " the item is tied to the PO MRP when it was checked, otherwise to the MRP of the first FEFO batch
    rs-item_mrp = COND #( WHEN ls_rule-mrp_check = abap_true AND lv_po_mrp > 0 THEN lv_po_mrp ELSE lt_fresh[ 1 ]-mrp ).
    APPEND VALUE #( id = 'FRESH' label = 'Fresh stock (shelf life at arrival)' ok = abap_true
                    detail = |{ rs-fresh_qty } PC in { lines( lt_fresh ) } batch{ COND string( WHEN lines( lt_fresh ) > 1 THEN 'es' ) } with { lv_min }%+ on { iso( lv_arrival ) } (FEFO: { lt_fresh[ 1 ]-batch } first)| ) TO rs-checks.

    " ---- price (ZEM053: ZSLP step 970, ZCMT 971 manual, ZMDF 973, ZDO5 108 manual fixed amount, negative only)
    DATA(lv_zslp) = is_ctx-zslp_per_pc.
    rs-price-mode = ls_rule-price_mode. rs-price-zslp = lv_zslp.
    IF is_line-net_value > 0.
      rs-price-zcmt_given = abap_true.
      rs-price-zcmt = r2( COND decfloat34( WHEN ls_rule-po_incl_gst = abap_true THEN is_line-net_value / ( 1 + gc_gst_pct / 100 ) ELSE is_line-net_value ) / is_line-qty ).
      rs-price-diff = r2( lv_zslp - rs-price-zcmt ).
      rs-price-zcmt_amount = r2( rs-price-zcmt * is_line-qty ).
      rs-price-zmdf_amount = r2( rs-price-diff * is_line-qty ).
    ENDIF.
    rs-price-tol = COND #( WHEN ls_rule-price_mode = 'Z' THEN 0 ELSE ls_rule-tol_per_pc ).
    IF ls_rule-price_mode = 'E' OR rs-price-zcmt_given = abap_false.
      APPEND VALUE #( id = 'PRICE' label = 'Price' ok = abap_true
                      detail = COND #( WHEN rs-price-zcmt_given = abap_false THEN 'PO has no price - Emami price used'
                                       ELSE |Emami price { lv_zslp }/PC is final (PO { rs-price-zcmt }/PC)| ) ) TO rs-checks.
    ELSEIF abs( rs-price-diff ) <= rs-price-tol.
      IF rs-price-diff > 0. rs-price-zdo5_amount = r2( rs-price-diff * is_line-qty ). ENDIF.
      APPEND VALUE #( id = 'PRICE' label = 'Price' ok = abap_true
                      detail = COND #( WHEN rs-price-diff = 0 THEN |Emami { lv_zslp }/PC = PO { rs-price-zcmt }/PC|
                                       WHEN rs-price-diff > 0 THEN |PO { rs-price-zcmt }/PC is { rs-price-diff } below Emami { lv_zslp }/PC - within { rs-price-tol }; ZDO5 { rs-price-zdo5_amount } applied|
                                       ELSE |PO { rs-price-zcmt }/PC is above Emami { lv_zslp }/PC - within { rs-price-tol }; Emami price kept| ) ) TO rs-checks.
    ELSE.
      " the two directions as SD names them: PO above Emami = vendor cost price mismatch in the PO line,
      " PO below Emami = Emami sales price mismatch in the SO line
      rs-price-side = COND #( WHEN rs-price-diff < 0 THEN 'PO_ABOVE' ELSE 'PO_BELOW' ).
      fail_check( EXPORTING iv_id = 'PRICE' iv_label = 'Price'
                            iv_detail = |{ COND string( WHEN rs-price-diff < 0 THEN 'Vendor cost price mismatch in PO line (PO price above Emami price)'
                                                        ELSE 'Emami sales price mismatch in SO line (PO price below Emami price)' ) }: Emami { lv_zslp }/PC vs PO { rs-price-zcmt }/PC, difference { abs( rs-price-diff ) }/PC is beyond {
                                         COND string( WHEN ls_rule-price_mode = 'Z' THEN 'zero tolerance' ELSE |the { rs-price-tol }/PC tolerance| ) }|
                            iv_reason = '12' iv_reason_text = 'Price difference beyond tolerance' iv_queue = 'PRICE' CHANGING cs = rs ).
    ENDIF.
  ENDMETHOD.

  METHOD remaining_pct.
    CLEAR: ev_pct, ev_known.
    IF iv_mfg IS INITIAL OR iv_expiry IS INITIAL OR iv_expiry <= iv_mfg. RETURN. ENDIF.
    " plain date arithmetic: the old FM passed expiry -> today to HR_99S_INTERVAL_BETWEEN_DATES, which is negative
    " for every unexpired batch, so every batch (even expired ones) passed since 23-09-2026
    ev_pct = ( iv_expiry - iv_arrival ) * 100 / ( iv_expiry - iv_mfg ).
    ev_known = abap_true.
  ENDMETHOD.

  METHOD batches.
    " storage-location rules exactly as the old FM: never ED01 or the e-commerce locations; the location set for
    " the customer in ZMT_BATCH (status A, valid) if there is one, otherwise not MT01 / ME01
    SELECT SINGLE lgort FROM zmt_batch INTO @DATA(lv_only)
      WHERE bukrs = @iv_bukrs AND kunnr = @iv_kunnr AND vtweg = @iv_vtweg AND matnr = @iv_matnr AND werks = @iv_werks
        AND valid_from <= @sy-datum AND valid_to >= @sy-datum AND status = 'A'.   " ZMT_BATCH: VALID_FROM / VALID_TO
    SELECT s_loc, f_loc FROM zsd_ecom_sloc INTO TABLE @DATA(lt_ecom).
    SELECT b~charg, b~lgort, b~clabs, m~hsdat, m~vfdat
      FROM mchb AS b INNER JOIN mch1 AS m ON m~matnr = b~matnr AND m~charg = b~charg
      WHERE b~matnr = @iv_matnr AND b~werks = @iv_werks AND b~clabs > 0 AND b~lgort <> 'ED01' AND m~zustd = ''
      INTO TABLE @DATA(lt_b).
    " batch MRP valid today (A974); ZNMR wins over ZMRP
    SELECT Batch, ConditionType, Mrp FROM zi_mt_batchmrp WHERE Material = @iv_matnr
      AND ValidFrom <= @sy-datum AND ValidTo >= @sy-datum INTO TABLE @DATA(lt_mrp).   " NW 7.50: validity here
    SORT lt_mrp BY batch conditiontype DESCENDING.   " ZNMR before ZMRP
    " quantities already in open deliveries (picked, goods issue not posted) are not free any more
    SELECT l~charg, l~lgort, SUM( l~lfimg ) AS qty FROM lips AS l INNER JOIN vbup AS u ON u~vbeln = l~vbeln AND u~posnr = l~posnr
      WHERE l~matnr = @iv_matnr AND l~werks = @iv_werks AND l~charg <> '' AND u~wbsta <> 'C'
      GROUP BY l~charg, l~lgort INTO TABLE @DATA(lt_open).
    LOOP AT lt_b INTO DATA(ls_b).
      IF lv_only IS NOT INITIAL AND ls_b-lgort <> lv_only. CONTINUE. ENDIF.
      IF lv_only IS INITIAL AND ( ls_b-lgort = 'MT01' OR ls_b-lgort = 'ME01' ). CONTINUE. ENDIF.
      IF line_exists( lt_ecom[ s_loc = ls_b-lgort ] ) OR line_exists( lt_ecom[ f_loc = ls_b-lgort ] ). CONTINUE. ENDIF.
      DATA(lv_free) = ls_b-clabs - VALUE #( lt_open[ charg = ls_b-charg lgort = ls_b-lgort ]-qty OPTIONAL ).
      IF lv_free <= 0. CONTINUE. ENDIF.
      READ TABLE lt_mrp INTO DATA(ls_mrp) WITH KEY batch = ls_b-charg BINARY SEARCH.
      APPEND VALUE #( batch = ls_b-charg storage_location = ls_b-lgort mrp = COND #( WHEN sy-subrc = 0 THEN ls_mrp-mrp )
                      mfg_date = iso( ls_b-hsdat ) expiry_date = iso( ls_b-vfdat ) free_qty = CONV i( lv_free ) ) TO rt.
    ENDLOOP.
  ENDMETHOD.

  METHOD fresh_batches.
    DATA(ls_cust) = cust_for( iv_kunnr ).
    DATA(lv_arrival) = CONV d( iv_today + ls_cust-transit_days ).
    rt = batches( iv_matnr = iv_matnr iv_werks = iv_werks iv_kunnr = iv_kunnr iv_bukrs = iv_bukrs iv_vtweg = iv_vtweg ).
    LOOP AT rt ASSIGNING FIELD-SYMBOL(<b>).
      remaining_pct( EXPORTING iv_mfg = CONV d( replace( val = <b>-mfg_date sub = '-' with = '' occ = 0 ) )
                               iv_expiry = CONV d( replace( val = <b>-expiry_date sub = '-' with = '' occ = 0 ) ) iv_arrival = lv_arrival
                     IMPORTING ev_pct = <b>-remaining_pct ev_known = <b>-pct_known ).
    ENDLOOP.
    DELETE rt WHERE pct_known = abap_false OR remaining_pct <= 0 OR remaining_pct < ls_cust-freshness.
    IF iv_mrp IS SUPPLIED AND iv_mrp > 0.
      DELETE rt WHERE mrp <> iv_mrp.
    ENDIF.
    SORT rt BY remaining_pct ASCENDING expiry_date ASCENDING.
  ENDMETHOD.

  METHOD substitutes.
    SELECT SINGLE * FROM zb2b_po_header INTO @DATA(ls_head) WHERE po_no = @iv_po_no.
    norm_head( CHANGING cs = ls_head ).
    SELECT SINGLE * FROM zb2b_po_item INTO @DATA(ls_item) WHERE po_no = @iv_po_no AND po_item = @iv_po_item.
    IF ls_item-material IS INITIAL. RETURN. ENDIF.
    " CRS of the material from the RD master; candidates: same CRS first, then the CRS codes authorised for it
    SELECT SINGLE zskugrcodecrs FROM zsd_mt_rd_master INTO @DATA(lv_crs) WHERE matnr = @ls_item-material.
    IF lv_crs IS INITIAL. RETURN. ENDIF.
    SELECT crs2 FROM zsd_crs_auth WHERE crs1 = @lv_crs INTO TABLE @DATA(lt_alt).
    SELECT DISTINCT matnr, zskugrcodecrs FROM zsd_mt_rd_master
      WHERE zskugrcodecrs = @lv_crs OR zskugrcodecrs IN ( SELECT crs2 FROM zsd_crs_auth WHERE crs1 = @lv_crs )
      INTO TABLE @DATA(lt_cand) UP TO 50 ROWS.
    DATA(ls_rule) = rule_for( iv_kunnr = ls_head-sold_to_party iv_vtweg = ls_head-distr_channel ).
    ls_rule-price_mode = 'E'.   " a substitute takes the Emami price of the new material
    DATA(ls_cust) = cust_for( ls_head-sold_to_party ).
    LOOP AT lt_cand INTO DATA(ls_c) WHERE matnr <> ls_item-material.
      DATA(ls_i2) = ls_item. ls_i2-material = ls_c-matnr.
      DATA(ls_ctx) = context( is_head = ls_head is_item = ls_i2 is_rule = ls_rule is_cust = ls_cust iv_zslp = 0 iv_today = sy-datum ).
      DATA(ls_r) = evaluate_line( is_line = VALUE #( po_item = ls_item-po_item material = ls_c-matnr plant = ls_item-werks qty = ls_item-ord_quantity
                                                     mrp = ls_item-mrp net_value = 0 ) is_ctx = ls_ctx ).
      IF ls_r-outcome <> 'ON_ORDER'. CONTINUE. ENDIF.
      SELECT SINGLE maktx FROM makt WHERE matnr = @ls_c-matnr AND spras = @sy-langu INTO @DATA(lv_text).
      APPEND VALUE #( material = ls_c-matnr text = lv_text crs = ls_c-zskugrcodecrs
                      level = COND #( WHEN ls_c-zskugrcodecrs = lv_crs THEN 'SAME_CRS' ELSE 'ALT_CRS' )
                      fresh_qty = ls_r-fresh_qty enough = xsdbool( ls_r-fresh_qty >= ls_item-ord_quantity )
                      batch = VALUE #( ls_r-fefo[ 1 ]-batch OPTIONAL ) mrp = VALUE #( ls_r-fefo[ 1 ]-mrp OPTIONAL )
                      remaining_pct = VALUE #( ls_r-fefo[ 1 ]-remaining_pct OPTIONAL ) ) TO rt.
    ENDLOOP.
    SORT rt BY level DESCENDING enough DESCENDING fresh_qty DESCENDING.   " SAME_CRS before ALT_CRS
  ENDMETHOD.

  METHOD norm_head.
    DATA lv_k TYPE kunnr.
    IF cs-sold_to_party IS NOT INITIAL.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT' EXPORTING input = cs-sold_to_party IMPORTING output = lv_k.
      cs-sold_to_party = lv_k.
    ENDIF.
    IF cs-ship_to_party IS NOT INITIAL.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT' EXPORTING input = cs-ship_to_party IMPORTING output = lv_k.
      cs-ship_to_party = lv_k.
    ENDIF.
  ENDMETHOD.

  METHOD rule_for.
    rs = VALUE #( mrp_check = abap_true price_mode = 'E' tol_per_pc = '0.30' po_incl_gst = abap_false source = 'default' ).
    SELECT * FROM zmt_b2b_rule WHERE kunnr = @iv_kunnr AND ( vtweg = @iv_vtweg OR vtweg = '' )
      AND valid_from <= @sy-datum AND valid_to >= @sy-datum ORDER BY vtweg DESCENDING INTO TABLE @DATA(lt) UP TO 1 ROWS.
    IF lt IS NOT INITIAL.
      rs = VALUE #( mrp_check = xsdbool( lt[ 1 ]-mrp_check = 'X' ) price_mode = lt[ 1 ]-price_mode tol_per_pc = lt[ 1 ]-tol_per_pc
                    po_incl_gst = xsdbool( lt[ 1 ]-po_incl_gst = 'X' ) source = 'rule' ).
    ENDIF.
  ENDMETHOD.

  METHOD cust_for.
    SELECT SINGLE zfrshn, ztrans_dy FROM zmt_cust WHERE kunnr = @iv_kunnr INTO @DATA(ls).
    IF sy-subrc = 0.
      " ZFRSHN is CHAR 3 in ZMT_CUST
      rs-freshness = COND #( WHEN condense( ls-zfrshn ) CO '0123456789' AND ls-zfrshn IS NOT INITIAL THEN CONV i( condense( ls-zfrshn ) ) ).
      rs-transit_days = ls-ztrans_dy.
    ENDIF.
  ENDMETHOD.

  METHOD context.
    rs = VALUE #( today = iv_today rule = is_rule cust = is_cust zslp_per_pc = iv_zslp ).
    IF is_item-material IS INITIAL. RETURN. ENDIF.
    " ZXL1 exclusion (KOTG001 customer / material, KOTG502 - check its key fields in SE11 when activating)
    SELECT SINGLE @abap_true FROM kotg001 WHERE kappl = 'V' AND kschl = 'ZXL1' AND kunnr = @is_head-sold_to_party AND matnr = @is_item-material
      AND datab <= @iv_today AND datbi >= @iv_today INTO @rs-excluded.
    IF rs-excluded = abap_false.
      " KOTG502 (read in SE11, EDS 900) is keyed by customer group: KAPPL KSCHL KDGRP MATNR DATBI
      SELECT SINGLE kdgrp FROM knvv WHERE kunnr = @is_head-sold_to_party AND vkorg = @is_head-sales_org
        AND vtweg = @is_head-distr_channel AND spart = @is_head-division INTO @DATA(lv_kdgrp).
      IF lv_kdgrp IS NOT INITIAL.
        SELECT SINGLE @abap_true FROM kotg502 WHERE kappl = 'V' AND kschl = 'ZXL1' AND kdgrp = @lv_kdgrp AND matnr = @is_item-material
          AND datab <= @iv_today AND datbi >= @iv_today INTO @rs-excluded.
      ENDIF.
    ENDIF.
    SELECT SINGLE vmsta, vmstd FROM mvke WHERE matnr = @is_item-material AND vkorg = @is_head-sales_org AND vtweg = @is_head-distr_channel INTO @DATA(ls_mvke).
    IF ls_mvke-vmsta IS NOT INITIAL AND ( ls_mvke-vmstd IS INITIAL OR ls_mvke-vmstd <= iv_today ).
      SELECT SINGLE vmstb FROM tvmst WHERE vmsta = @ls_mvke-vmsta AND spras = @sy-langu INTO @DATA(lv_st).   " text from the text table
      rs-sales_status = |{ lv_st } ({ ls_mvke-vmsta })|.
    ENDIF.
    SELECT SINGLE Mrp FROM zi_mt_materialmrp WHERE Material = @is_item-material
      AND ValidFrom <= @sy-datum AND ValidTo >= @sy-datum INTO @rs-material_mrp.
    SELECT SINGLE Mrp FROM zi_mt_pomrprecord WHERE PoNo = @is_head-po_no AND Material = @is_item-material
      AND ValidFrom <= @sy-datum AND ValidTo >= @sy-datum INTO @rs-po_mrp_record.
    SELECT SINGLE bukrs FROM tvko WHERE vkorg = @is_head-sales_org INTO @DATA(lv_bukrs).
    rs-batches = batches( iv_matnr = is_item-material iv_werks = is_item-werks iv_kunnr = is_head-sold_to_party
                          iv_bukrs = lv_bukrs iv_vtweg = is_head-distr_channel ).
  ENDMETHOD.

  METHOD zslp_per_pc.
    DATA: lt_it TYPE STANDARD TABLE OF bapiitemin, lt_par TYPE STANDARD TABLE OF bapipartnr, lt_cond TYPE STANDARD TABLE OF bapicond,
          lt_sch TYPE STANDARD TABLE OF bapischdl, ls_ret TYPE bapireturn, lt_out TYPE STANDARD TABLE OF bapiitemex.
    FIELD-SYMBOLS <it> TYPE zb2b_po_item.
    DATA lt_in TYPE STANDARD TABLE OF zb2b_po_item WITH EMPTY KEY.
    CLEAR: et_zslp, et_msg.
    lt_in = it_items.   " typed copy: NW 7.50 needs a static row type for LOOP ... WHERE
    LOOP AT lt_in ASSIGNING <it> WHERE material IS NOT INITIAL.
      APPEND VALUE #( itm_number = CONV posnr_va( <it>-po_item ) material = <it>-material plant = <it>-werks req_qty = <it>-ord_quantity * 1000
                      sales_unit = <it>-uom ) TO lt_it.
    ENDLOOP.
    IF lt_it IS INITIAL OR is_head-sold_to_party IS INITIAL. RETURN. ENDIF.
    " ship-to only when the PO has its own (as for the order): an empty WE partner makes SAP ask for a one-time address
    lt_par = VALUE #( ( partn_role = 'AG' partn_numb = is_head-sold_to_party ) ).
    IF is_head-ship_to_party IS NOT INITIAL AND is_head-ship_to_party <> is_head-sold_to_party.
      APPEND VALUE #( partn_role = 'WE' partn_numb = is_head-ship_to_party ) TO lt_par.
    ENDIF.
    CALL FUNCTION 'BAPI_SALESORDER_SIMULATE'
      EXPORTING order_header_in = VALUE bapisdhead( doc_type = is_head-sales_doc_typ sales_org = is_head-sales_org
                                                    distr_chan = is_head-distr_channel division = is_head-division purch_no_c = is_head-po_no )
      IMPORTING return = ls_ret
      TABLES order_items_in = lt_it order_partners = lt_par order_condition_ex = lt_cond order_items_out = lt_out.
    IF ls_ret-type CA 'EA'. APPEND |Price simulation: { ls_ret-message }| TO et_msg. ENDIF.
    TYPES: BEGIN OF ty_z, po_item TYPE ebelp, per_pc TYPE ty_amount, END OF ty_z.
    DATA lt_z TYPE HASHED TABLE OF ty_z WITH UNIQUE KEY po_item.
    LOOP AT lt_cond INTO DATA(ls_c) WHERE cond_type = 'ZSLP'.
      READ TABLE lt_in ASSIGNING <it> WITH KEY po_item = CONV ebelp( ls_c-itm_number ).
      IF sy-subrc = 0 AND <it>-ord_quantity > 0.
        INSERT VALUE #( po_item = <it>-po_item per_pc = r2( CONV decfloat34( ls_c-condvalue ) / <it>-ord_quantity ) ) INTO TABLE lt_z.
      ENDIF.
    ENDLOOP.
    et_zslp = lt_z.
    CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
  ENDMETHOD.

  METHOD create_po_mrp.
    " ZMRP for this customer PO + material (A840, key KSCHL BSTNK MATNR), no commit: the caller's LUW
    AUTHORITY-CHECK OBJECT 'V_KONH_VKS' ID 'KSCHL' FIELD 'ZMRP' ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0. rv_error = 'No authorisation to create ZMRP records'. RETURN. ENDIF.
    DATA: lt_ct TYPE STANDARD TABLE OF bapicondct, lt_hd TYPE STANDARD TABLE OF bapicondhd, lt_it TYPE STANDARD TABLE OF bapicondit,
          lt_qs TYPE STANDARD TABLE OF bapicondqs, lt_vs TYPE STANDARD TABLE OF bapicondvs, lt_ret TYPE STANDARD TABLE OF bapiret2,
          lt_km TYPE STANDARD TABLE OF bapiknumhs, lt_mem TYPE STANDARD TABLE OF cnd_mem_initial.
    DATA(lv_key) = CONV vakey( |{ iv_po_no WIDTH = 35 }{ iv_matnr WIDTH = 18 }| ).
    lt_ct = VALUE #( ( operation = '009' cond_usage = 'A' table_no = '840' applicatio = 'V' cond_type = 'ZMRP'
                       varkey = lv_key valid_to = iv_to valid_from = iv_from cond_no = '$000000001' ) ).
    lt_hd = VALUE #( ( operation = '009' cond_no = '$000000001' created_by = sy-uname creat_date = sy-datum cond_usage = 'A'
                       table_no = '840' applicatio = 'V' cond_type = 'ZMRP' varkey = lv_key valid_from = iv_from valid_to = iv_to ) ).
    lt_it = VALUE #( ( operation = '009' cond_no = '$000000001' cond_count = '01' applicatio = 'V' cond_type = 'ZMRP'
                       scaletype = 'A' calctypcon = 'C' cond_p_unt = 1 cond_unit = 'EA' cond_value = iv_mrp condcurr = 'INR' ) ).
    CALL FUNCTION 'BAPI_PRICES_CONDITIONS'
      TABLES ti_bapicondct = lt_ct ti_bapicondhd = lt_hd ti_bapicondit = lt_it ti_bapicondqs = lt_qs ti_bapicondvs = lt_vs
             to_bapiret2 = lt_ret to_bapiknumhs = lt_km to_mem_initial = lt_mem
      EXCEPTIONS update_error = 1 OTHERS = 2.
    IF sy-subrc <> 0 OR line_exists( lt_ret[ type = 'E' ] ).
      rv_error = |ZMRP record for { iv_matnr ALPHA = OUT } not created: { VALUE #( lt_ret[ type = 'E' ]-message OPTIONAL ) }|.
    ENDIF.
  ENDMETHOD.

  METHOD line_action.
    SELECT SINGLE * FROM zb2b_po_header INTO @DATA(ls_head) WHERE po_no = @is_doc-po_no.
    norm_head( CHANGING cs = ls_head ).
    SELECT SINGLE * FROM zb2b_po_item INTO @DATA(ls_item) WHERE po_no = @is_doc-po_no AND po_item = @is_doc-po_item.
    IF sy-subrc <> 0.
      rs-messages = VALUE #( ( type = 'E' text = |PO { is_doc-po_no } item { is_doc-po_item } not found| ) ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_head-sales_org ID 'VTWEG' FIELD ls_head-distr_channel
                                        ID 'SPART' FIELD ls_head-division ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      rs-messages = VALUE #( ( type = 'E' text = |No authorisation to change orders in sales org { ls_head-sales_org }| ) ). RETURN.
    ENDIF.
    IF lock( is_doc-po_no ) = abap_false.
      rs-messages = VALUE #( ( type = 'E' text = 'This PO is being processed right now - try again in a minute' ) ). RETURN.
    ENDIF.
    DATA: lt_msg TYPE string_table, lv_ok TYPE abap_bool.
    DATA(lv_resolution) = json( VALUE ty_line_doc( BASE is_doc ref = '' ) ).
    CASE is_doc-type.
      WHEN 'MAP_ARTICLE'.
        " the mapping goes to the RD master, so the next PO with this article is mapped without help
        SELECT SINGLE @abap_true FROM zsd_mt_rd_master WHERE kunnr = @ls_head-sold_to_party AND article_code = @ls_item-article_code INTO @DATA(lv_has).
        IF lv_has = abap_true.
          UPDATE zsd_mt_rd_master SET matnr = @is_doc-material WHERE kunnr = @ls_head-sold_to_party AND article_code = @ls_item-article_code.
        ELSE.
          INSERT zsd_mt_rd_master FROM @( VALUE #( kunnr = ls_head-sold_to_party article_code = ls_item-article_code matnr = is_doc-material ) ).
        ENDIF.
        UPDATE zb2b_po_item SET material = @is_doc-material, status = 'R' WHERE po_no = @is_doc-po_no AND po_item = @is_doc-po_item.
        COMMIT WORK.
        unlock( is_doc-po_no ).
        DATA(ls_po) = one_po( iv_po_no = is_doc-po_no iv_test = abap_false iv_by = iv_by iv_run_id = cl_system_uuid=>create_uuid_c32_static( ) ).
        rs-ok = ls_po-ok. rs-sales_order = ls_po-sales_order.
        rs-messages = VALUE #( FOR m IN ls_po-messages ( type = 'W' text = m ) ).
        INSERT VALUE #( type = COND #( WHEN ls_po-ok = abap_true THEN 'S' ELSE 'E' )
                        text = COND #( WHEN ls_po-ok = abap_true THEN |Article mapped to { is_doc-material ALPHA = OUT }; order { ls_po-sales_order }| ELSE 'Mapped, but the order was not changed' ) )
          INTO rs-messages INDEX 1.
        UPDATE zmt_b2b_res SET resolution_json = @lv_resolution WHERE po_no = @is_doc-po_no AND po_item = @is_doc-po_item.
        COMMIT WORK.
        RETURN.
      WHEN 'ACCEPT_PO_PRICE'.
        " approved by a second person in the app (four eyes); SAP: rejection off, the difference as ZDO5 (negative only,
        " so a PO price above the Emami price keeps the Emami price)
        SELECT SINGLE zdo5, result_json FROM zmt_b2b_res WHERE po_no = @is_doc-po_no AND po_item = @is_doc-po_item INTO @DATA(ls_res).
        DATA ls_result TYPE ty_result.
        /ui2/cl_json=>deserialize( EXPORTING json = ls_res-result_json pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_result ).
        change_item( EXPORTING iv_vbeln = ls_head-sales_doc_no iv_posnr = ls_item-sales_item iv_unreject = abap_true
                               iv_zdo5 = COND #( WHEN ls_result-price-diff > 0 THEN r2( ls_result-price-diff * ls_item-ord_quantity ) ) iv_waerk = 'INR'
                     IMPORTING et_msg = lt_msg ev_ok = lv_ok ).
      WHEN 'SUBSTITUTE'.
        DATA(lt_subst) = substitutes( iv_po_no = is_doc-po_no iv_po_item = is_doc-po_item ).
        IF is_doc-manual = abap_false AND NOT line_exists( lt_subst[ material = is_doc-material ] ).
          unlock( is_doc-po_no ).
          rs-messages = VALUE #( ( type = 'E' text = |{ is_doc-material ALPHA = OUT } is not a valid substitute (same MRP and fresh stock needed)| ) ). RETURN.
        ENDIF.
        change_item( EXPORTING iv_vbeln = ls_head-sales_doc_no iv_posnr = ls_item-sales_item iv_matnr = is_doc-material iv_unreject = abap_true iv_waerk = 'INR'
                     IMPORTING et_msg = lt_msg ev_ok = lv_ok ).
      WHEN 'REMOVE_REJECTION'.
        change_item( EXPORTING iv_vbeln = ls_head-sales_doc_no iv_posnr = ls_item-sales_item iv_unreject = abap_true iv_waerk = 'INR'
                     IMPORTING et_msg = lt_msg ev_ok = lv_ok ).
      WHEN OTHERS.
        APPEND |Line action { is_doc-type } is not offered| TO lt_msg.
    ENDCASE.
    rs-messages = VALUE #( FOR m2 IN lt_msg ( type = COND #( WHEN lv_ok = abap_true THEN 'W' ELSE 'E' ) text = m2 ) ).
    IF lv_ok = abap_true.
      UPDATE zb2b_po_item SET status = 'S', reason_rej = '', material = @( COND #( WHEN is_doc-type = 'SUBSTITUTE' THEN is_doc-material ELSE ls_item-material ) )
        WHERE po_no = @is_doc-po_no AND po_item = @is_doc-po_item.
      UPDATE zmt_b2b_res SET resolution_json = @lv_resolution, abgru = '', queue = '' WHERE po_no = @is_doc-po_no AND po_item = @is_doc-po_item.
      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = abap_true.
      rs-ok = abap_true. rs-sales_order = ls_head-sales_doc_no.
      INSERT VALUE #( type = 'S' text = |Order { ls_head-sales_doc_no } item { ls_item-sales_item ALPHA = OUT } changed| ) INTO rs-messages INDEX 1.
    ELSE.
      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
    ENDIF.
    unlock( is_doc-po_no ).
  ENDMETHOD.

  METHOD change_item.
    CLEAR: et_msg, ev_ok.
    IF iv_vbeln IS INITIAL OR iv_posnr IS INITIAL.
      APPEND 'The line is not on an order' TO et_msg. RETURN.
    ENDIF.
    " a line already in a delivery is not changed here: the delivery would no longer match the order
    SELECT SINGLE lfsta FROM vbup WHERE vbeln = @iv_vbeln AND posnr = @iv_posnr INTO @DATA(lv_lfsta).
    IF lv_lfsta = 'B' OR lv_lfsta = 'C'.
      APPEND |Item { iv_posnr ALPHA = OUT } is already in a delivery| TO et_msg. RETURN.
    ENDIF.
    DATA: lt_it TYPE STANDARD TABLE OF bapisditm, lt_itx TYPE STANDARD TABLE OF bapisditmx, lt_cnd TYPE STANDARD TABLE OF bapicond,
          lt_cndx TYPE STANDARD TABLE OF bapicondx, lt_ret TYPE bapiret2_t.
    APPEND VALUE #( itm_number = iv_posnr material = iv_matnr reason_rej = '' ) TO lt_it.
    APPEND VALUE #( itm_number = iv_posnr updateflag = 'U' material = xsdbool( iv_matnr IS NOT INITIAL ) reason_rej = iv_unreject ) TO lt_itx.
    IF iv_zdo5 > 0.
      APPEND VALUE #( itm_number = iv_posnr cond_type = 'ZDO5' cond_value = 0 - iv_zdo5 currency = iv_waerk ) TO lt_cnd.
      APPEND VALUE #( itm_number = iv_posnr cond_type = 'ZDO5' updateflag = 'I' cond_value = 'X' currency = 'X' ) TO lt_cndx.
    ENDIF.
    CALL FUNCTION 'BAPI_SALESORDER_CHANGE'
      EXPORTING salesdocument = iv_vbeln order_header_inx = VALUE bapisdh1x( updateflag = 'U' )
      TABLES return = lt_ret order_item_in = lt_it order_item_inx = lt_itx conditions_in = lt_cnd conditions_inx = lt_cndx.
    LOOP AT lt_ret INTO DATA(ls_r) WHERE type CA 'EAW'.
      APPEND ls_r-message TO et_msg.
    ENDLOOP.
    ev_ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
  ENDMETHOD.

  METHOD save_rule.
    AUTHORITY-CHECK OBJECT 'S_TABU_NAM' ID 'TABLE' FIELD 'ZMT_B2B_RULE' ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      rs-messages = VALUE #( ( type = 'E' text = 'No authorisation to maintain retailer PO rules' ) ). RETURN.
    ENDIF.
    IF NOT matches( val = |{ is_doc-sold_to ALPHA = OUT }| regex = '\d{1,10}' ) OR NOT matches( val = is_doc-price_mode regex = '[EZT]' )
       OR is_doc-tol_per_pc < 0 OR is_doc-tol_per_pc > 50.
      rs-messages = VALUE #( ( type = 'E' text = 'Customer, price mode or tolerance not valid' ) ). RETURN.
    ENDIF.
    DATA(lv_kunnr) = CONV kunnr( |{ is_doc-sold_to ALPHA = IN }| ).
    DATA(lv_to) = COND d( WHEN is_doc-valid_to IS NOT INITIAL THEN replace( val = is_doc-valid_to sub = '-' with = '' occ = 0 ) ELSE '99991231' ).
    IF is_doc-delete = abap_true.
      DELETE FROM zmt_b2b_rule WHERE kunnr = @lv_kunnr AND vtweg = @is_doc-channel.
    ELSE.
      MODIFY zmt_b2b_rule FROM @( VALUE #( kunnr = lv_kunnr vtweg = is_doc-channel valid_to = lv_to
          valid_from = COND #( WHEN is_doc-valid_from IS NOT INITIAL THEN replace( val = is_doc-valid_from sub = '-' with = '' occ = 0 ) ELSE sy-datum )
          mrp_check = is_doc-mrp_check price_mode = is_doc-price_mode tol_per_pc = COND #( WHEN is_doc-price_mode = 'T' THEN is_doc-tol_per_pc )
          po_incl_gst = is_doc-po_incl_gst changed_by = iv_by changed_on = now( ) ) ).
      IF is_doc-freshness CO '0123456789' AND is_doc-freshness IS NOT INITIAL.
        UPDATE zmt_cust SET zfrshn = @is_doc-freshness WHERE kunnr = @lv_kunnr.
      ENDIF.
      IF is_doc-transit_days CO '0123456789' AND is_doc-transit_days IS NOT INITIAL.
        UPDATE zmt_cust SET ztrans_dy = @is_doc-transit_days WHERE kunnr = @lv_kunnr.
      ENDIF.
    ENDIF.
    COMMIT WORK.
    rs-ok = abap_true.
    rs-messages = VALUE #( ( type = 'S' text = COND #( WHEN is_doc-delete = abap_true THEN |Rule for { is_doc-sold_to } removed| ELSE |Rule for { is_doc-sold_to } saved in SAP| ) ) ).
  ENDMETHOD.

  METHOD fail_check.
    APPEND VALUE #( id = iv_id label = iv_label ok = abap_false detail = iv_detail ) TO cs-checks.
    cs-outcome = COND #( WHEN iv_on_order = abap_true THEN 'REJECTED' ELSE 'NOT_ON_ORDER' ).
    cs-reason = VALUE #( code = iv_reason text = iv_reason_text ).
    cs-queue = iv_queue.
  ENDMETHOD.

  METHOD lock.
    CALL FUNCTION 'ENQUEUE_EZMT_B2B_PO' EXPORTING po_no = iv_po_no _wait = abap_false EXCEPTIONS foreign_lock = 1 system_failure = 2 OTHERS = 3.
    rv_ok = xsdbool( sy-subrc = 0 ).
  ENDMETHOD.

  METHOD unlock.
    CALL FUNCTION 'DEQUEUE_EZMT_B2B_PO' EXPORTING po_no = iv_po_no.
  ENDMETHOD.

  METHOD iso.
    rv = COND #( WHEN iv IS INITIAL OR iv = '00000000' THEN `` ELSE |{ iv(4) }-{ iv+4(2) }-{ iv+6(2) }| ).
  ENDMETHOD.

  METHOD r2.
    rv = round( val = iv dec = 2 ).
  ENDMETHOD.

  METHOD now.
    GET TIME STAMP FIELD rv.
  ENDMETHOD.

  METHOD json.
    rv = /ui2/cl_json=>serialize( data = ia pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true ).
  ENDMETHOD.

  METHOD add_ext.
    DATA lv_c TYPE c LENGTH 960.
    cl_abap_container_utilities=>fill_container_c( EXPORTING im_value = is_data IMPORTING ex_container = lv_c ).
    APPEND VALUE #( structure = iv_structure valuepart1 = lv_c(240) valuepart2 = lv_c+240(240)
                    valuepart3 = lv_c+480(240) valuepart4 = lv_c+720(240) ) TO ct_ext.
  ENDMETHOD.

ENDCLASS.
