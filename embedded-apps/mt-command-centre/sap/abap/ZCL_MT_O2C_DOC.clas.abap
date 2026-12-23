"! <p>MT Command Centre - creates SAP documents for DocRequestSet (ZMT_O2C_SRV) in bulk.</p>
"! <ul>
"! <li>One LUW per document: the BAPI, and the idempotency row (ZMT_DOC_IDEMP, via update function
"!     Z_MT_IDEMP_SAVE IN UPDATE TASK) commit together - a document is never created twice, even if the app
"!     retries after a timeout (same RequestId + Ref returns the stored answer).</li>
"! <li>ENQUEUE EZMT_DOC_IDEMP on RequestId + Ref so two concurrent retries cannot both run.</li>
"! <li>AUTHORITY-CHECK per document for the gateway user (V_VBAK_VKO, V_LIKP_VST, V_VBRK_VKO / V_VBRK_FKA).</li>
"! <li>TestRun = 'X': BAPI simulation / checks only, ROLLBACK, nothing is kept.</li>
"! <li>CREATE_DELIVERY with batches: delivery created by BAPI_OUTB_DELIVERY_CREATE_SLS, then the batch split
"!     given by the app is set with BAPI_OUTB_DELIVERY_CHANGE in the SAME LUW; every batch is rechecked
"!     here (free stock, not expired, shelf life >= the minimum the app sent) - if a batch fails, the whole
"!     delivery is rolled back and the reason is returned, so SAP never ships a near-expiry batch.</li>
"! <li>Customer returns with reference to an invoice: CREATE_MEMO with category RETURN (BAPI_CUSTOMERRETURN_CREATE,
"!     material / plant / batch / price taken from the invoice item, quantity <= invoiced minus earlier returns),
"!     RECEIVE_RETURN (returns delivery + goods receipt 651 in one LUW) and BILL_MEMO of a return (credit for the
"!     returns deliveries received and not yet billed - never for goods that have not come back).</li>
"! <li>Credit / debit memo requests: CREATE_MEMO CREDIT_REQ / DEBIT_REQ (ZCR1 / ZDR1, BAPI_SALESDOCUMENT_CREATE, billing
"!     block 08 / 09 from the order type) and BILL_MEMO (order-related billing ZCR1 / ZDR1).</li>
"! <li>Stock transport orders (2026-12-23): CREATE_STO (BAPI_PO_CREATE1, lane settings from the last STO on the lane),
"!     CHANGE_STO (BAPI_PO_CHANGE: quantity, date, delete), STO_DELIVERY (BAPI_OUTB_DELIVERY_CREATE_STO, open quantity),
"!     STO_DELETE_DELIVERY (BAPI_OUTB_DELIVERY_CHANGE DLV_DEL), STO_GI (641 via WS_DELIVERY_UPDATE), STO_REVERSE_GI
"!     (WS_REVERSE_GOODS_ISSUE, only before receipt and invoice), STO_INVOICE (billing of the delivery), STO_RECEIVE
"!     (101 per batch in transit via BAPI_GOODSMVT_CREATE, close short = PO item delivery completed). The PO history
"!     (EKBE: 8 delivery, 6 goods issue, 1 goods receipt) is the source of every quantity check.</li>
"! <li>Sales documents (2026-12-23): CHANGE_SO (BAPI_SALESORDER_CHANGE: customer PO, PO valid to = VBAK-PO_VAL_DATE,
"!     delivery / billing block, item quantity, date, priority, rejection, new items; credit release via
"!     SD_ORDER_CREDIT_RELEASE on its own), REVERSE_GI (WS_REVERSE_GOODS_ISSUE, SAP's own simulation in a test run,
"!     refused once invoiced), DELETE_DELIVERY (only before goods issue), CANCEL_BILLING (BAPI_BILLINGDOC_CANCEL1,
"!     refused when a return / memo refers to it or the receivable is cleared), APPLY_ALLOCATION (delivery priority of
"!     the item and, where the plan gives more, SAP's availability re-check of the order; refused when the confirmed
"!     quantity is no longer what the plan was based on).</li>
"! <li>No dynamic SQL, no SUBMIT, no generic table access. Messages go back as text, never short dumps.</li>
"! </ul>
CLASS zcl_mt_o2c_doc DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES:
      BEGIN OF ty_msg, type TYPE bapi_mtype, text TYPE bapi_msg, END OF ty_msg,
      tt_msg TYPE STANDARD TABLE OF ty_msg WITH EMPTY KEY,
      BEGIN OF ty_result,
        ref TYPE string, ok TYPE abap_bool, unknown TYPE abap_bool,
        sales_order TYPE vbeln_va, delivery TYPE vbeln_vl, material_doc TYPE mblnr, billing_doc TYPE vbeln_vf,
        po TYPE ebeln, transit_loss TYPE menge_d, cancellation_doc TYPE vbeln_vf, stale TYPE abap_bool,
        messages TYPE tt_msg,
      END OF ty_result,
      tt_result TYPE STANDARD TABLE OF ty_result WITH EMPTY KEY.
    "! Entry point from ZCL_ZMT_O2C_DPC_EXT->DOCREQUESTSET_CREATE_ENTITY. Returns the Result JSON.
    CLASS-METHODS process
      IMPORTING iv_request_id TYPE zmt_request_id iv_action TYPE zmt_action iv_test_run TYPE abap_bool
                iv_payload TYPE string iv_app_user TYPE zmt_app_user
      RETURNING VALUE(rv_result) TYPE string.

  PRIVATE SECTION.
    TYPES:
      BEGIN OF ty_item, material TYPE matnr, plant TYPE werks_d, quantity TYPE kwmeng, uom TYPE vrkme,
        ref_item TYPE posnr_vf, batch TYPE charg_d, price TYPE kbetr, item TYPE ebelp, qty TYPE menge_d,
        reject TYPE abgru, requested_date TYPE string, delivery_priority TYPE lprio, END OF ty_item,
      BEGIN OF ty_batch, batch TYPE charg_d, qty TYPE lfimg, storage_location TYPE lgort_d, min_shelf_life_days TYPE i, END OF ty_batch,
      BEGIN OF ty_line, sales_order TYPE vbeln_va, item TYPE posnr_va, qty TYPE lfimg, batches TYPE STANDARD TABLE OF ty_batch WITH EMPTY KEY, END OF ty_line,
      BEGIN OF ty_doc,
        ref TYPE string,
        order_type TYPE auart, sales_org TYPE vkorg, dist_channel TYPE vtweg, division TYPE spart,
        sold_to TYPE kunag, ship_to TYPE kunwe, customer_po TYPE bstkd, customer_po_date TYPE string, po_valid_to TYPE string,
        requested_date TYPE string, items TYPE STANDARD TABLE OF ty_item WITH EMPTY KEY,
        lines TYPE STANDARD TABLE OF ty_line WITH EMPTY KEY,
        delivery TYPE vbeln_vl, deliveries TYPE STANDARD TABLE OF vbeln_vl WITH EMPTY KEY,
        " returns: category RETURN, the invoice it refers to, the return order (receive / credit), storage location
        category TYPE string, order_reason TYPE augru, reference_doc TYPE vbeln_vf, note TYPE string,
        sales_order TYPE vbeln_va, storage_location TYPE lgort_d,
        " stock transport orders
        supplying_plant TYPE reswk, receiving_plant TYPE werks_d, delivery_date TYPE string, po TYPE ebeln, reason TYPE string,
        delete TYPE abap_bool, close_short TYPE abap_bool, user TYPE string,
        " sales document change: FIELDS lists the header fields the app sent ('' then means: remove, e.g. a block)
        fields TYPE string_table, delivery_block TYPE lifsk, billing_block TYPE faksk, release_credit TYPE abap_bool,
        add_items TYPE STANDARD TABLE OF ty_item WITH EMPTY KEY, billing_doc TYPE vbeln_vf,
        " allocation of one schedule line
        item TYPE posnr_va, schedule_line TYPE etenr, target_priority TYPE lprio, baseline_qty TYPE menge_d, proposed_qty TYPE menge_d,
      END OF ty_doc,
      BEGIN OF ty_stodl, vbeln TYPE vbeln_vl, wbstk TYPE wbstk, fkstk TYPE fkstk, END OF ty_stodl,
      tt_stodl TYPE STANDARD TABLE OF ty_stodl WITH EMPTY KEY,
      tt_doc TYPE STANDARD TABLE OF ty_doc WITH EMPTY KEY.
    CLASS-DATA gv_test TYPE abap_bool.
    CLASS-METHODS one IMPORTING iv_action TYPE zmt_action is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS create_so IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS create_delivery IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS post_gi IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS create_billing IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS create_return IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    "! Credit / debit memo request (ZCR1 / ZDR1), with reference to the invoice when one is given
    CLASS-METHODS create_memo IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS tvarvc_p IMPORTING iv_name TYPE rvari_vnam iv_default TYPE clike RETURNING VALUE(rv) TYPE string.
    CLASS-METHODS receive_return IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS bill_return IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS so_change IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS so_reverse_gi IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS so_delete_delivery IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS cancel_billing IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS apply_allocation IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    "! goods issue reversal of one delivery (sales or STO); the caller has checked status and invoice
    CLASS-METHODS rev_gi IMPORTING iv_vbeln TYPE vbeln_vl iv_vbtyp TYPE vbtyp RETURNING VALUE(rs) TYPE ty_result.
    "! deletion of one delivery without goods issue (sales or STO), with the shipping point check
    CLASS-METHODS del_delivery IMPORTING iv_vbeln TYPE vbeln_vl RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_create IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_change IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_delivery IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_delete_delivery IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_gi IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_reverse_gi IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_invoice IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    CLASS-METHODS sto_receive IMPORTING is_doc TYPE ty_doc RETURNING VALUE(rs) TYPE ty_result.
    "! STO exists, is a stock transport order, and the user may act in its receiving plant; returns the error text or ''
    CLASS-METHODS sto_check IMPORTING iv_po TYPE ebeln iv_actvt TYPE activ_auth RETURNING VALUE(rv_error) TYPE string.
    "! deliveries of an STO from its PO history (EKBE 8), with goods issue / billing status (VBUK); deleted ones drop out
    CLASS-METHODS sto_dls IMPORTING iv_po TYPE ebeln RETURNING VALUE(rt) TYPE tt_stodl.
    CLASS-METHODS ext_date IMPORTING iv TYPE dats RETURNING VALUE(rv) TYPE eeind.
    CLASS-METHODS check_batch IMPORTING iv_matnr TYPE matnr iv_werks TYPE werks_d is_b TYPE ty_batch RETURNING VALUE(rv_error) TYPE string.
    CLASS-METHODS to_date IMPORTING iv TYPE string RETURNING VALUE(rv) TYPE dats.
    CLASS-METHODS add_bapiret IMPORTING it TYPE bapiret2_t CHANGING cs TYPE ty_result.
    CLASS-METHODS fail IMPORTING iv TYPE string CHANGING cs TYPE ty_result.
ENDCLASS.

CLASS zcl_mt_o2c_doc IMPLEMENTATION.

  METHOD process.
    DATA: BEGIN OF ls_in, docs TYPE tt_doc, END OF ls_in,
          BEGIN OF ls_out, results TYPE tt_result, END OF ls_out.
    gv_test = iv_test_run.
    /ui2/cl_json=>deserialize( EXPORTING json = iv_payload pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_in ).
    IF lines( ls_in-docs ) > 100.   " the app sends chunks of 25
      ls_out-results = VALUE #( ( ref = 'ALL' messages = VALUE #( ( type = 'E' text = 'At most 100 documents per request' ) ) ) ).
      rv_result = /ui2/cl_json=>serialize( data = ls_out pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true ).
      RETURN.
    ENDIF.

    LOOP AT ls_in-docs INTO DATA(ls_doc).
      DATA(lv_ref) = CONV zmt_doc_ref( ls_doc-ref ).
      " already done (retry after a timeout): answer from the stored result, create nothing
      IF gv_test = abap_false.
        SELECT SINGLE result_json FROM zmt_doc_idemp INTO @DATA(lv_stored)
          WHERE request_id = @iv_request_id AND ref = @lv_ref.
        IF sy-subrc = 0.
          DATA ls_stored TYPE ty_result.
          /ui2/cl_json=>deserialize( EXPORTING json = lv_stored pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true CHANGING data = ls_stored ).
          APPEND ls_stored TO ls_out-results.
          CONTINUE.
        ENDIF.
        CALL FUNCTION 'ENQUEUE_EZMT_DOC_IDEMP'
          EXPORTING request_id = iv_request_id ref = lv_ref _wait = abap_false
          EXCEPTIONS foreign_lock = 1 system_failure = 2 OTHERS = 3.
        IF sy-subrc <> 0.
          APPEND VALUE #( ref = ls_doc-ref unknown = abap_true messages = VALUE #( ( type = 'W' text = 'This document is being created right now by another request' ) ) ) TO ls_out-results.
          CONTINUE.
        ENDIF.
      ENDIF.

      DATA(ls_res) = one( iv_action = iv_action is_doc = ls_doc ).
      ls_res-ref = ls_doc-ref.

      IF gv_test = abap_false AND ls_res-ok = abap_true.
        " the idempotency row is written by the update task that also writes the document
        DATA(lv_json) = /ui2/cl_json=>serialize( data = ls_res pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true ).
        CALL FUNCTION 'Z_MT_IDEMP_SAVE' IN UPDATE TASK   " NW 7.50: no expressions in CALL FUNCTION parameters
          EXPORTING iv_request_id = iv_request_id iv_ref = lv_ref iv_action = iv_action iv_app_user = iv_app_user
                    iv_result = lv_json.
        DATA lt_commit TYPE bapiret2_t.
        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = abap_true IMPORTING return = lt_commit.
      ELSE.
        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      ENDIF.
      IF gv_test = abap_false.
        CALL FUNCTION 'DEQUEUE_EZMT_DOC_IDEMP' EXPORTING request_id = iv_request_id ref = lv_ref.
      ENDIF.
      APPEND ls_res TO ls_out-results.
    ENDLOOP.
    rv_result = /ui2/cl_json=>serialize( data = ls_out pretty_name = /ui2/cl_json=>pretty_mode-camel_case conversion_exits = abap_true ).
  ENDMETHOD.

  METHOD one.
    TRY.
        CASE iv_action.
          WHEN 'CREATE_SO'.       rs = create_so( is_doc ).
          WHEN 'CREATE_DELIVERY'. rs = create_delivery( is_doc ).
          WHEN 'POST_GI'.         rs = post_gi( is_doc ).
          WHEN 'CREATE_BILLING'.  rs = create_billing( is_doc ).
          WHEN 'CREATE_MEMO'.
            IF is_doc-category = 'RETURN'.
              rs = create_return( is_doc ).
            ELSE.
              rs = create_memo( is_doc ).
            ENDIF.
          WHEN 'RECEIVE_RETURN'.  rs = receive_return( is_doc ).
          WHEN 'BILL_MEMO'.       rs = bill_return( is_doc ).
          WHEN 'CHANGE_SO'.           rs = so_change( is_doc ).
          WHEN 'REVERSE_GI'.          rs = so_reverse_gi( is_doc ).
          WHEN 'DELETE_DELIVERY'.     rs = so_delete_delivery( is_doc ).
          WHEN 'CANCEL_BILLING'.      rs = cancel_billing( is_doc ).
          WHEN 'APPLY_ALLOCATION'.    rs = apply_allocation( is_doc ).
          WHEN 'CREATE_STO'.          rs = sto_create( is_doc ).
          WHEN 'CHANGE_STO'.          rs = sto_change( is_doc ).
          WHEN 'STO_DELIVERY'.        rs = sto_delivery( is_doc ).
          WHEN 'STO_DELETE_DELIVERY'. rs = sto_delete_delivery( is_doc ).
          WHEN 'STO_GI'.              rs = sto_gi( is_doc ).
          WHEN 'STO_REVERSE_GI'.      rs = sto_reverse_gi( is_doc ).
          WHEN 'STO_INVOICE'.         rs = sto_invoice( is_doc ).
          WHEN 'STO_RECEIVE'.         rs = sto_receive( is_doc ).
          WHEN OTHERS.            fail( EXPORTING iv = |Action { iv_action } is not offered| CHANGING cs = rs ).
        ENDCASE.
      CATCH cx_root INTO DATA(lx).   " never a dump towards the app; the text only, no stack
        fail( EXPORTING iv = lx->get_text( ) CHANGING cs = rs ).
    ENDTRY.
  ENDMETHOD.

  METHOD create_so.
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD is_doc-sales_org ID 'VTWEG' FIELD is_doc-dist_channel
                                        ID 'SPART' FIELD is_doc-division ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to create orders in sales org { is_doc-sales_org }| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_AAT' ID 'AUART' FIELD is_doc-order_type ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for order type { is_doc-order_type }| CHANGING cs = rs ). RETURN.
    ENDIF.
    " duplicate customer PO for the same sold-to is refused (VBKD-BSTKD), as retailers resend POs
    IF is_doc-customer_po IS NOT INITIAL AND gv_test = abap_false.
      SELECT SINGLE k~vbeln FROM vbkd AS k INNER JOIN vbak AS a ON a~vbeln = k~vbeln
        WHERE k~bstkd = @is_doc-customer_po AND k~posnr = '000000' AND a~kunnr = @is_doc-sold_to AND a~vbtyp = 'C'
        INTO @DATA(lv_dup).
      IF sy-subrc = 0.
        fail( EXPORTING iv = |PO { is_doc-customer_po } already has sales order { lv_dup }| CHANGING cs = rs ). RETURN.
      ENDIF.
    ENDIF.

    DATA: ls_head TYPE bapisdhd1, ls_headx TYPE bapisdhd1x, lt_items TYPE STANDARD TABLE OF bapisditm, lt_itemsx TYPE STANDARD TABLE OF bapisditmx,
          lt_partners TYPE STANDARD TABLE OF bapiparnr, lt_sched TYPE STANDARD TABLE OF bapischdl, lt_schedx TYPE STANDARD TABLE OF bapischdlx,
          lt_ret TYPE bapiret2_t, lv_vbeln TYPE vbeln_va.
    ls_head = VALUE #( doc_type = is_doc-order_type sales_org = is_doc-sales_org distr_chan = is_doc-dist_channel division = is_doc-division
                       purch_no_c = is_doc-customer_po purch_date = to_date( is_doc-customer_po_date ) req_date_h = to_date( is_doc-requested_date ) ).
    " PO validity: ECC BAPISDHD1 has no BINDG_DATE - the retailer PO dates travel in BAPE_VBAK (PO_VAL_DATE), see the B2B engine
    ls_headx = VALUE #( updateflag = 'I' doc_type = 'X' sales_org = 'X' distr_chan = 'X' division = 'X' purch_no_c = 'X' purch_date = 'X' req_date_h = 'X' ).
    lt_partners = VALUE #( ( partn_role = 'AG' partn_numb = is_doc-sold_to ) ( partn_role = 'WE' partn_numb = is_doc-ship_to ) ).
    LOOP AT is_doc-items INTO DATA(ls_it).
      DATA(lv_pos) = CONV posnr_va( sy-tabix * 10 ).
      APPEND VALUE #( itm_number = lv_pos material = ls_it-material plant = ls_it-plant target_qty = ls_it-quantity target_qu = ls_it-uom ) TO lt_items.
      APPEND VALUE #( itm_number = lv_pos updateflag = 'I' material = 'X' plant = 'X' target_qty = 'X' target_qu = 'X' ) TO lt_itemsx.
      APPEND VALUE #( itm_number = lv_pos sched_line = '0001' req_qty = ls_it-quantity req_date = to_date( is_doc-requested_date ) ) TO lt_sched.
      APPEND VALUE #( itm_number = lv_pos sched_line = '0001' updateflag = 'I' req_qty = 'X' req_date = 'X' ) TO lt_schedx.
    ENDLOOP.
    CALL FUNCTION 'BAPI_SALESORDER_CREATEFROMDAT2'
      EXPORTING order_header_in = ls_head order_header_inx = ls_headx testrun = gv_test
      IMPORTING salesdocument = lv_vbeln
      TABLES return = lt_ret order_items_in = lt_items order_items_inx = lt_itemsx order_partners = lt_partners
             order_schedules_in = lt_sched order_schedules_inx = lt_schedx.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_false.
      rs-ok = xsdbool( lv_vbeln IS NOT INITIAL ).
      rs-sales_order = lv_vbeln.
    ENDIF.
  ENDMETHOD.

  METHOD create_delivery.
    DATA: lt_req TYPE STANDARD TABLE OF bapidlvreftosalesorder, lt_ret TYPE bapiret2_t, lv_vbeln TYPE vbeln_vl,
          lt_created TYPE STANDARD TABLE OF bapidlvitemcreated.
    " authorisation on the sales org of every order, and every batch rechecked before anything is created
    LOOP AT is_doc-lines INTO DATA(ls_l).
      SELECT SINGLE a~vkorg, a~vtweg, a~spart, p~matnr, p~werks, p~vstel FROM vbak AS a INNER JOIN vbap AS p ON p~vbeln = a~vbeln
        WHERE a~vbeln = @ls_l-sales_order AND p~posnr = @ls_l-item INTO @DATA(ls_o).
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |Order item { ls_l-sales_order }/{ ls_l-item } not found| CHANGING cs = rs ). RETURN.
      ENDIF.
      AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD ls_o-vstel ID 'ACTVT' FIELD '01'.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |No authorisation for shipping point { ls_o-vstel }| CHANGING cs = rs ). RETURN.
      ENDIF.
      LOOP AT ls_l-batches INTO DATA(ls_b).
        DATA(lv_err) = check_batch( iv_matnr = ls_o-matnr iv_werks = ls_o-werks is_b = ls_b ).
        IF lv_err IS NOT INITIAL.
          fail( EXPORTING iv = |{ ls_l-sales_order }/{ ls_l-item }: { lv_err }| CHANGING cs = rs ). RETURN.
        ENDIF.
      ENDLOOP.
      APPEND VALUE #( ref_doc = ls_l-sales_order ref_item = ls_l-item dlv_qty = ls_l-qty ) TO lt_req.
    ENDLOOP.
    IF gv_test = abap_true.   " checks passed; the delivery BAPI has no simulation mode
      rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = 'Checks passed: order items, authorisation and batches' ) TO rs-messages.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_OUTB_DELIVERY_CREATE_SLS'
      IMPORTING delivery = lv_vbeln
      TABLES sales_order_items = lt_req created_items = lt_created return = lt_ret.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    IF lv_vbeln IS INITIAL OR line_exists( lt_ret[ type = 'E' ] ).
      rs-ok = abap_false. RETURN.
    ENDIF.

    " explicit batch split from the stock pick rules: sub-items 9xxxxx under each delivery item (HIGHER_LEVEL)
    DATA: ls_hd TYPE bapiobdlvhdrchg, ls_hdc TYPE bapiobdlvhdrctrlchg, lt_it TYPE STANDARD TABLE OF bapiobdlvitemchg,
          lt_itc TYPE STANDARD TABLE OF bapiobdlvitemctrlchg, lt_ret2 TYPE bapiret2_t, lv_sub TYPE posnr_vl VALUE '900000'.
    ls_hd-deliv_numb = lv_vbeln. ls_hdc-deliv_numb = lv_vbeln.
    LOOP AT is_doc-lines INTO ls_l WHERE batches IS NOT INITIAL.
      READ TABLE lt_created INTO DATA(ls_c) WITH KEY ref_doc = ls_l-sales_order ref_item = ls_l-item.
      CHECK sy-subrc = 0.
      SELECT SINGLE matnr, werks, vrkme, umvkz, umvkn FROM lips WHERE vbeln = @lv_vbeln AND posnr = @ls_c-deliv_item INTO @DATA(ls_li).
      LOOP AT ls_l-batches INTO ls_b.
        lv_sub = lv_sub + 1.
        APPEND VALUE #( deliv_numb = lv_vbeln deliv_item = lv_sub hieraritem = ls_c-deliv_item usehieritm = '1' material = ls_li-matnr
                        batch = ls_b-batch dlv_qty = ls_b-qty dlv_qty_imunit = ls_b-qty sales_unit = ls_li-vrkme
                        fact_unit_nom = ls_li-umvkz fact_unit_denom = ls_li-umvkn ) TO lt_it.
        APPEND VALUE #( deliv_numb = lv_vbeln deliv_item = lv_sub chg_delqty = 'X' ) TO lt_itc.
      ENDLOOP.
    ENDLOOP.
    IF lt_it IS NOT INITIAL.
      CALL FUNCTION 'BAPI_OUTB_DELIVERY_CHANGE'
        EXPORTING header_data = ls_hd header_control = ls_hdc delivery = lv_vbeln
        TABLES item_data = lt_it item_control = lt_itc return = lt_ret2.
      add_bapiret( EXPORTING it = lt_ret2 CHANGING cs = rs ).
      IF line_exists( lt_ret2[ type = 'E' ] ) OR line_exists( lt_ret2[ type = 'A' ] ).
        rs-ok = abap_false.   " caller rolls back the whole LUW: no delivery without the chosen batches
        APPEND VALUE #( type = 'E' text = 'Batch split refused by SAP - the delivery was not created' ) TO rs-messages.
        RETURN.
      ENDIF.
    ENDIF.
    rs-ok = abap_true.
    rs-delivery = lv_vbeln.
  ENDMETHOD.

  METHOD check_batch.
    SELECT SINGLE clabs FROM mchb WHERE matnr = @iv_matnr AND werks = @iv_werks AND lgort = @is_b-storage_location AND charg = @is_b-batch
      INTO @DATA(lv_free).
    IF sy-subrc <> 0 OR lv_free < is_b-qty.
      rv_error = |batch { is_b-batch } has only { lv_free } free in { is_b-storage_location }|. RETURN.
    ENDIF.
    SELECT SINGLE vfdat, zustd FROM mch1 WHERE matnr = @iv_matnr AND charg = @is_b-batch INTO @DATA(ls_m).
    IF ls_m-zustd = abap_true.
      rv_error = |batch { is_b-batch } is restricted|. RETURN.
    ENDIF.
    IF ls_m-vfdat IS NOT INITIAL AND ls_m-vfdat - sy-datum < is_b-min_shelf_life_days.
      rv_error = |batch { is_b-batch } expires { ls_m-vfdat DATE = USER } - below the { is_b-min_shelf_life_days } days the rule needs|.
    ENDIF.
  ENDMETHOD.

  METHOD post_gi.
    SELECT SINGLE vstel, wbstk FROM likp INNER JOIN vbuk ON vbuk~vbeln = likp~vbeln WHERE likp~vbeln = @is_doc-delivery INTO @DATA(ls_d).
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |Delivery { is_doc-delivery } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD ls_d-vstel ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for shipping point { ls_d-vstel }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_d-wbstk = 'C'.
      fail( EXPORTING iv = |Goods issue is already posted for { is_doc-delivery }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF gv_test = abap_true.
      rs-ok = abap_true. RETURN.
    ENDIF.
    DATA: ls_vbkok TYPE vbkok, lt_prot TYPE STANDARD TABLE OF prott, lv_err TYPE xfeld.
    ls_vbkok = VALUE #( vbeln_vl = is_doc-delivery vbeln = is_doc-delivery wabuc = 'X' wadat_ist = sy-datum ).
    CALL FUNCTION 'WS_DELIVERY_UPDATE'
      EXPORTING vbkok_wa = ls_vbkok synchron = 'X' commit = ' ' delivery = is_doc-delivery update_picking = 'X'
      IMPORTING ef_error_in_goods_issue_0 = lv_err
      TABLES prot = lt_prot
      EXCEPTIONS error_message = 1 OTHERS = 2.
    DATA(lv_rc) = sy-subrc.   " the LOOP below overwrites sy-subrc
    LOOP AT lt_prot INTO DATA(ls_p) WHERE msgty CA 'EA'.
      MESSAGE ID ls_p-msgid TYPE 'E' NUMBER ls_p-msgno WITH ls_p-msgv1 ls_p-msgv2 ls_p-msgv3 ls_p-msgv4 INTO DATA(lv_t).
      APPEND VALUE #( type = 'E' text = lv_t ) TO rs-messages.
    ENDLOOP.
    rs-ok = xsdbool( lv_rc = 0 AND lv_err IS INITIAL AND NOT line_exists( rs-messages[ type = 'E' ] ) ).
    IF rs-ok = abap_true.
      rs-material_doc = |GI { is_doc-delivery }|.   " the material document number is read back by the app from DocFlowSet
    ENDIF.
  ENDMETHOD.

  METHOD create_billing.
    DATA: lt_in TYPE STANDARD TABLE OF bapivbrk, lt_ret TYPE STANDARD TABLE OF bapireturn1, lt_succ TYPE STANDARD TABLE OF bapivbrksuccess.
    LOOP AT is_doc-deliveries INTO DATA(lv_dl).
      SELECT SINGLE vkorg FROM likp WHERE vbeln = @lv_dl INTO @DATA(lv_vkorg).
      AUTHORITY-CHECK OBJECT 'V_VBRK_VKO' ID 'VKORG' FIELD lv_vkorg ID 'ACTVT' FIELD '01'.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |No authorisation to invoice in sales org { lv_vkorg }| CHANGING cs = rs ). RETURN.
      ENDIF.
      APPEND VALUE #( ref_doc = lv_dl ref_doc_ca = 'J' ) TO lt_in.
    ENDLOOP.
    CALL FUNCTION 'BAPI_BILLINGDOC_CREATEMULTIPLE'
      EXPORTING testrun = gv_test
      TABLES billingdatain = lt_in return = lt_ret success = lt_succ.
    LOOP AT lt_ret INTO DATA(ls_r) WHERE type CA 'EAW'.
      APPEND VALUE #( type = ls_r-type text = ls_r-message ) TO rs-messages.
    ENDLOOP.
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_false.
      READ TABLE lt_succ INTO DATA(ls_s) INDEX 1.
      rs-billing_doc = ls_s-bill_doc.
      rs-ok = xsdbool( rs-billing_doc IS NOT INITIAL ).
      IF rs-ok = abap_true.
        SELECT SINGLE fkart FROM vbrk WHERE vbeln = @rs-billing_doc INTO @DATA(lv_fkart).
        AUTHORITY-CHECK OBJECT 'V_VBRK_FKA' ID 'FKART' FIELD lv_fkart ID 'ACTVT' FIELD '01'.
        IF sy-subrc <> 0.
          rs-ok = abap_false.   " caller rolls back
          APPEND VALUE #( type = 'E' text = |No authorisation for billing type { lv_fkart }| ) TO rs-messages.
        ENDIF.
      ENDIF.
    ENDIF.
  ENDMETHOD.

  METHOD create_return.
    " Return with reference to the invoice (VA01 order type RE, "Create with reference" to the billing document).
    " Material, plant, batch and unit come from the invoice item - never from the app; the price is copied by the
    " copy control VBRK -> VBAK (VTAF, pricing type D). Quantity <= invoiced minus earlier returns (ZI_MT_InvoiceReturnable).
    SELECT SINGLE vkorg, vtweg, spart, kunag, fksto, vbtyp FROM vbrk WHERE vbeln = @is_doc-reference_doc INTO @DATA(ls_inv).
    IF sy-subrc <> 0 OR ls_inv-vbtyp <> 'M'.
      fail( EXPORTING iv = |Invoice { is_doc-reference_doc } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_inv-fksto = abap_true.
      fail( EXPORTING iv = |Invoice { is_doc-reference_doc } is cancelled - nothing to return against| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_inv-kunag <> is_doc-sold_to.
      fail( EXPORTING iv = |Invoice { is_doc-reference_doc } belongs to another customer| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_inv-vkorg ID 'VTWEG' FIELD ls_inv-vtweg
                                        ID 'SPART' FIELD ls_inv-spart ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to create returns in sales org { ls_inv-vkorg }| CHANGING cs = rs ). RETURN.
    ENDIF.
    " MT return order type: ZRD1 (Emami), or TVARVC parameter ZMT_RETURN_AUART if SD ever changes it
    DATA(lv_auart) = CONV auart( tvarvc_p( iv_name = 'ZMT_RETURN_AUART' iv_default = 'ZRD1' ) ).
    AUTHORITY-CHECK OBJECT 'V_VBAK_AAT' ID 'AUART' FIELD lv_auart ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for order type { lv_auart }| CHANGING cs = rs ). RETURN.
    ENDIF.

    TYPES: BEGIN OF ty_used, ref_item TYPE posnr_vf, qty TYPE kwmeng, END OF ty_used.
    DATA: ls_head TYPE bapisdhd1, ls_headx TYPE bapisdhd1x, lt_items TYPE STANDARD TABLE OF bapisditm, lt_itemsx TYPE STANDARD TABLE OF bapisditmx,
          lt_partners TYPE STANDARD TABLE OF bapiparnr, lt_sched TYPE STANDARD TABLE OF bapischdl, lt_schedx TYPE STANDARD TABLE OF bapischdlx,
          lt_text TYPE STANDARD TABLE OF bapisdtext, lt_used TYPE HASHED TABLE OF ty_used WITH UNIQUE KEY ref_item,
          lt_ret TYPE bapiret2_t, lv_vbeln TYPE vbeln_va, lv_n TYPE i.
    ls_head = VALUE #( doc_type = lv_auart sales_org = ls_inv-vkorg distr_chan = ls_inv-vtweg division = ls_inv-spart
                       ord_reason = is_doc-order_reason purch_no_c = is_doc-customer_po ref_doc = is_doc-reference_doc refdoc_cat = 'M' ).
    ls_headx = VALUE #( updateflag = 'I' doc_type = 'X' sales_org = 'X' distr_chan = 'X' division = 'X' ord_reason = 'X' purch_no_c = 'X' ref_doc = 'X' refdoc_cat = 'X' ).
    lt_partners = VALUE #( ( partn_role = 'AG' partn_numb = ls_inv-kunag ) ).
    LOOP AT is_doc-items INTO DATA(ls_it).
      SELECT SINGLE Material, Plant, Batch, Uom, InvoicedQty, ReturnedQty FROM zi_mt_invoicereturnable
        WHERE BillingDocument = @is_doc-reference_doc AND RefItem = @ls_it-ref_item INTO @DATA(ls_ri).
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |Item { ls_it-ref_item ALPHA = OUT } is not on invoice { is_doc-reference_doc }| CHANGING cs = rs ). RETURN.
      ENDIF.
      ASSIGN lt_used[ ref_item = ls_it-ref_item ] TO FIELD-SYMBOL(<u>).
      IF sy-subrc <> 0.
        INSERT VALUE #( ref_item = ls_it-ref_item ) INTO TABLE lt_used ASSIGNING <u>.
      ENDIF.
      <u>-qty = <u>-qty + ls_it-quantity.
      IF <u>-qty > ls_ri-invoicedqty - ls_ri-returnedqty.
        fail( EXPORTING iv = |Invoice item { ls_it-ref_item ALPHA = OUT }: only { ls_ri-invoicedqty - ls_ri-returnedqty } { ls_ri-uom } can still be returned| CHANGING cs = rs ). RETURN.
      ENDIF.
      lv_n = lv_n + 1.
      DATA(lv_pos) = CONV posnr_va( lv_n * 10 ).
      APPEND VALUE #( itm_number = lv_pos material = ls_ri-material plant = ls_ri-plant batch = ls_ri-batch target_qty = ls_it-quantity target_qu = ls_ri-uom
                      ref_doc = is_doc-reference_doc ref_doc_it = ls_it-ref_item ref_doc_ca = 'M' ) TO lt_items.
      APPEND VALUE #( itm_number = lv_pos updateflag = 'I' material = 'X' plant = 'X' batch = 'X' target_qty = 'X' target_qu = 'X'
                      ref_doc = 'X' ref_doc_it = 'X' ref_doc_ca = 'X' ) TO lt_itemsx.
      APPEND VALUE #( itm_number = lv_pos sched_line = '0001' req_qty = ls_it-quantity ) TO lt_sched.
      APPEND VALUE #( itm_number = lv_pos sched_line = '0001' updateflag = 'I' req_qty = 'X' ) TO lt_schedx.
    ENDLOOP.
    IF is_doc-note IS NOT INITIAL.
      APPEND VALUE #( itm_number = '000000' text_id = '0001' langu = sy-langu text_line = CONV tdline( is_doc-note ) ) TO lt_text.
    ENDIF.
    " the order type brings billing block 08 (VOV8): the credit waits for the goods receipt and a second person
    CALL FUNCTION 'BAPI_CUSTOMERRETURN_CREATE'
      EXPORTING return_header_in = ls_head return_header_inx = ls_headx testrun = gv_test
      IMPORTING salesdocument = lv_vbeln
      TABLES return = lt_ret return_items_in = lt_items return_items_inx = lt_itemsx return_partners = lt_partners
             return_schedules_in = lt_sched return_schedules_inx = lt_schedx return_text = lt_text.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_false.
      rs-ok = xsdbool( lv_vbeln IS NOT INITIAL ).
      rs-sales_order = lv_vbeln.
    ENDIF.
  ENDMETHOD.

  METHOD tvarvc_p.
    rv = iv_default.
    SELECT SINGLE low FROM tvarvc WHERE name = @iv_name AND type = 'P' AND numb = '0000' INTO @DATA(lv_low).
    IF sy-subrc = 0 AND lv_low IS NOT INITIAL.
      rv = lv_low.
    ENDIF.
  ENDMETHOD.

  METHOD create_memo.
    " Credit / debit memo request for an MT claim (scheme, rate difference, GRN shortage ...): VA01 ZCR1 "Cr Req Norm w
    " ref" / ZDR1 "Dr Req Norm w ref" (EDS 900, sales area EM01 / 30 / 10). The order type brings the billing block
    " (08 Check Credit Memo / 09 Check Debit Memo): a second person releases it, then BILL_MEMO bills ZCR1 / ZDR1.
    " With an invoice number, the request refers to it (document flow, GST credit-note reference on the invoice).
    DATA(lv_auart) = CONV auart( COND string( WHEN is_doc-category = 'DEBIT_REQ' THEN tvarvc_p( iv_name = 'ZMT_DEBIT_AUART' iv_default = 'ZDR1' )
                                              ELSE tvarvc_p( iv_name = 'ZMT_CREDIT_AUART' iv_default = 'ZCR1' ) ) ).
    IF is_doc-category <> 'CREDIT_REQ' AND is_doc-category <> 'DEBIT_REQ'.
      fail( EXPORTING iv = |Unknown memo category { is_doc-category }| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD is_doc-sales_org ID 'VTWEG' FIELD is_doc-dist_channel
                                        ID 'SPART' FIELD is_doc-division ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to create memo requests in sales org { is_doc-sales_org }| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_AAT' ID 'AUART' FIELD lv_auart ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for order type { lv_auart }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF is_doc-reference_doc IS NOT INITIAL.
      SELECT SINGLE kunag, fksto, vbtyp FROM vbrk WHERE vbeln = @is_doc-reference_doc INTO @DATA(ls_inv).
      IF sy-subrc <> 0 OR ls_inv-vbtyp <> 'M' OR ls_inv-fksto = abap_true OR ls_inv-kunag <> is_doc-sold_to.
        fail( EXPORTING iv = |Invoice { is_doc-reference_doc } is not an open invoice of this customer| CHANGING cs = rs ). RETURN.
      ENDIF.
    ENDIF.
    " the claim amount per unit as a manual condition, when SD names one (TVARVC ZMT_MEMO_PRICE_KSCHL); otherwise
    " SAP prices the request itself (copy from the invoice / condition records)
    DATA(lv_kschl) = CONV kscha( tvarvc_p( iv_name = 'ZMT_MEMO_PRICE_KSCHL' iv_default = '' ) ).
    DATA: ls_head TYPE bapisdhd1, ls_headx TYPE bapisdhd1x, lt_items TYPE STANDARD TABLE OF bapisditm, lt_itemsx TYPE STANDARD TABLE OF bapisditmx,
          lt_partners TYPE STANDARD TABLE OF bapiparnr, lt_sched TYPE STANDARD TABLE OF bapischdl, lt_schedx TYPE STANDARD TABLE OF bapischdlx,
          lt_cond TYPE STANDARD TABLE OF bapicond, lt_condx TYPE STANDARD TABLE OF bapicondx, lt_text TYPE STANDARD TABLE OF bapisdtext,
          lt_ret TYPE bapiret2_t, lv_vbeln TYPE vbeln_va.
    ls_head = VALUE #( doc_type = lv_auart sales_org = is_doc-sales_org distr_chan = is_doc-dist_channel division = is_doc-division
                       ord_reason = is_doc-order_reason purch_no_c = is_doc-customer_po ref_doc = is_doc-reference_doc
                       refdoc_cat = COND #( WHEN is_doc-reference_doc IS NOT INITIAL THEN 'M' ) ).
    ls_headx = VALUE #( updateflag = 'I' doc_type = 'X' sales_org = 'X' distr_chan = 'X' division = 'X' ord_reason = 'X' purch_no_c = 'X'
                        ref_doc = xsdbool( is_doc-reference_doc IS NOT INITIAL ) refdoc_cat = xsdbool( is_doc-reference_doc IS NOT INITIAL ) ).
    lt_partners = VALUE #( ( partn_role = 'AG' partn_numb = is_doc-sold_to ) ).
    LOOP AT is_doc-items INTO DATA(ls_it).
      DATA(lv_pos) = CONV posnr_va( sy-tabix * 10 ).
      APPEND VALUE #( itm_number = lv_pos material = ls_it-material plant = ls_it-plant target_qty = ls_it-quantity target_qu = ls_it-uom ) TO lt_items.
      APPEND VALUE #( itm_number = lv_pos updateflag = 'I' material = 'X' plant = 'X' target_qty = 'X' target_qu = xsdbool( ls_it-uom IS NOT INITIAL ) ) TO lt_itemsx.
      APPEND VALUE #( itm_number = lv_pos sched_line = '0001' req_qty = ls_it-quantity ) TO lt_sched.
      APPEND VALUE #( itm_number = lv_pos sched_line = '0001' updateflag = 'I' req_qty = 'X' ) TO lt_schedx.
      IF lv_kschl IS NOT INITIAL AND ls_it-price > 0.
        APPEND VALUE #( itm_number = lv_pos cond_type = lv_kschl cond_value = ls_it-price currency = 'INR' ) TO lt_cond.
        APPEND VALUE #( itm_number = lv_pos cond_type = lv_kschl updateflag = 'I' cond_value = 'X' currency = 'X' ) TO lt_condx.
      ENDIF.
    ENDLOOP.
    IF is_doc-note IS NOT INITIAL.
      APPEND VALUE #( itm_number = '000000' text_id = '0001' langu = sy-langu text_line = CONV tdline( is_doc-note ) ) TO lt_text.
    ENDIF.
    CALL FUNCTION 'BAPI_SALESDOCUMENT_CREATE'
      EXPORTING sales_header_in = ls_head sales_header_inx = ls_headx testrun = gv_test
      IMPORTING salesdocument_ex = lv_vbeln
      TABLES return = lt_ret sales_items_in = lt_items sales_items_inx = lt_itemsx sales_partners = lt_partners
             sales_schedules_in = lt_sched sales_schedules_inx = lt_schedx sales_conditions_in = lt_cond sales_conditions_inx = lt_condx
             sales_text = lt_text.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_false.
      rs-ok = xsdbool( lv_vbeln IS NOT INITIAL ).
      rs-sales_order = lv_vbeln.
    ENDIF.
  ENDMETHOD.

  METHOD receive_return.
    " Returns delivery (ZLR1) for the return order, then goods receipt (movement 651, blocked returns stock) - one LUW.
    " The quantity is what physically arrived; it may be less than the return order (the rest can follow later).
    SELECT SINGLE vbtyp FROM vbak WHERE vbeln = @is_doc-sales_order INTO @DATA(lv_vbtyp).
    IF sy-subrc <> 0 OR lv_vbtyp <> 'H'.
      fail( EXPORTING iv = |Return order { is_doc-sales_order } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA: lt_req TYPE STANDARD TABLE OF bapideliciousrequest, lt_created TYPE STANDARD TABLE OF bapideliciouscreateditems,
          lt_ret TYPE bapiret2_t.
    LOOP AT is_doc-lines INTO DATA(ls_l).
      SELECT SINGLE kwmeng, vrkme, vstel, abgru FROM vbap WHERE vbeln = @is_doc-sales_order AND posnr = @ls_l-item INTO @DATA(ls_p).
      IF sy-subrc <> 0 OR ls_p-abgru IS NOT INITIAL.
        fail( EXPORTING iv = |Item { ls_l-item ALPHA = OUT } is not on return { is_doc-sales_order }| CHANGING cs = rs ). RETURN.
      ENDIF.
      AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD ls_p-vstel ID 'ACTVT' FIELD '01'.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |No authorisation for shipping point { ls_p-vstel }| CHANGING cs = rs ). RETURN.
      ENDIF.
      " already received on earlier returns deliveries (LIPS of deliveries with VBTYP T for this item)
      SELECT SUM( i~lfimg ) FROM lips AS i INNER JOIN likp AS h ON h~vbeln = i~vbeln
        WHERE i~vgbel = @is_doc-sales_order AND i~vgpos = @ls_l-item AND h~vbtyp = 'T' INTO @DATA(lv_done).
      IF ls_l-qty > ls_p-kwmeng - lv_done.
        fail( EXPORTING iv = |Item { ls_l-item ALPHA = OUT }: only { ls_p-kwmeng - lv_done } { ls_p-vrkme } still to receive| CHANGING cs = rs ). RETURN.
      ENDIF.
      APPEND VALUE #( document_type = 'A' document_numb = is_doc-sales_order document_item = ls_l-item
                      quantity_sales_uom = ls_l-qty sales_unit = ls_p-vrkme delivery_date = sy-datum ) TO lt_req.
    ENDLOOP.
    IF gv_test = abap_true.
      rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |Returns delivery and goods receipt can be posted| ) TO rs-messages.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_DELIVERYPROCESSING_EXEC'
      TABLES request = lt_req createditems = lt_created return = lt_ret.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    READ TABLE lt_created INTO DATA(ls_c) INDEX 1.
    IF line_exists( lt_ret[ type = 'E' ] ) OR line_exists( lt_ret[ type = 'A' ] ) OR ls_c-document_numb IS INITIAL.
      rs-ok = abap_false.
      IF NOT line_exists( rs-messages[ type = 'E' ] ).
        APPEND VALUE #( type = 'E' text = |SAP created no returns delivery| ) TO rs-messages.
      ENDIF.
      RETURN.
    ENDIF.
    DATA(lv_dl) = CONV vbeln_vl( ls_c-document_numb ).
    " storage location for returns (from the app, else the item's own); goods receipt = WS_DELIVERY_UPDATE with WABUC
    DATA: ls_vbkok TYPE vbkok, lt_vbpok TYPE STANDARD TABLE OF vbpok, lt_prot TYPE STANDARD TABLE OF prott, lv_err TYPE xfeld.
    IF is_doc-storage_location IS NOT INITIAL.
      LOOP AT lt_created INTO ls_c.
        APPEND VALUE #( vbeln_vl = lv_dl posnr_vl = ls_c-document_item vbeln = lv_dl posnn = ls_c-document_item lgort = is_doc-storage_location ) TO lt_vbpok.
      ENDLOOP.
    ENDIF.
    ls_vbkok = VALUE #( vbeln_vl = lv_dl vbeln = lv_dl wabuc = 'X' wadat_ist = sy-datum ).
    CALL FUNCTION 'WS_DELIVERY_UPDATE'
      EXPORTING vbkok_wa = ls_vbkok synchron = 'X' commit = ' ' delivery = lv_dl update_picking = 'X'
      IMPORTING ef_error_in_goods_issue_0 = lv_err
      TABLES vbpok_tab = lt_vbpok prot = lt_prot
      EXCEPTIONS error_message = 1 OTHERS = 2.
    DATA(lv_rc) = sy-subrc.
    LOOP AT lt_prot INTO DATA(ls_pr) WHERE msgty CA 'EA'.
      MESSAGE ID ls_pr-msgid TYPE 'E' NUMBER ls_pr-msgno WITH ls_pr-msgv1 ls_pr-msgv2 ls_pr-msgv3 ls_pr-msgv4 INTO DATA(lv_t).
      APPEND VALUE #( type = 'E' text = lv_t ) TO rs-messages.
    ENDLOOP.
    rs-ok = xsdbool( lv_rc = 0 AND lv_err IS INITIAL AND NOT line_exists( rs-messages[ type = 'E' ] ) ).
    IF rs-ok = abap_true.
      rs-delivery = lv_dl.
      rs-material_doc = |GR { lv_dl }|.   " the material document number is read back by the app from DocFlowSet
    ENDIF.
  ENDMETHOD.

  METHOD bill_return.
    " Returns credit for what came back: billing with reference to the returns deliveries with goods receipt posted and
    " not yet billed. Needs the MT return item category with billing relevance A (delivery-related) - see README 7.4.
    SELECT SINGLE vkorg, vbtyp, faksk FROM vbak WHERE vbeln = @is_doc-sales_order INTO @DATA(ls_h).
    IF sy-subrc <> 0 OR ls_h-vbtyp NA 'HKL'.
      fail( EXPORTING iv = |{ is_doc-sales_order } is not a return, credit or debit memo request| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_h-faksk IS NOT INITIAL.
      fail( EXPORTING iv = |Billing block { ls_h-faksk } - a second person approves the credit first| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBRK_VKO' ID 'VKORG' FIELD ls_h-vkorg ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to bill in sales org { ls_h-vkorg }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_h-vbtyp CA 'KL'.
      " credit / debit memo request: order-related billing with the order type's billing type (TVAK-FKARA: ZCR1 / ZDR1)
      SELECT SINGLE k~fkara FROM vbak AS v INNER JOIN tvak AS k ON k~auart = v~auart WHERE v~vbeln = @is_doc-sales_order INTO @DATA(lv_fkara).
      AUTHORITY-CHECK OBJECT 'V_VBRK_FKA' ID 'FKART' FIELD lv_fkara ID 'ACTVT' FIELD '01'.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |No authorisation for billing type { lv_fkara }| CHANGING cs = rs ). RETURN.
      ENDIF.
      DATA: lt_min TYPE STANDARD TABLE OF bapivbrk, lt_mret TYPE STANDARD TABLE OF bapireturn1, lt_msucc TYPE STANDARD TABLE OF bapivbrksuccess.
      lt_min = VALUE #( ( ref_doc = is_doc-sales_order ref_doc_ca = ls_h-vbtyp ordbilltyp = lv_fkara ) ).
      CALL FUNCTION 'BAPI_BILLINGDOC_CREATEMULTIPLE'
        EXPORTING testrun = gv_test
        TABLES billingdatain = lt_min return = lt_mret success = lt_msucc.
      LOOP AT lt_mret INTO DATA(ls_mr) WHERE type CA 'EAW'.
        APPEND VALUE #( type = ls_mr-type text = ls_mr-message ) TO rs-messages.
      ENDLOOP.
      rs-ok = xsdbool( NOT line_exists( lt_mret[ type = 'E' ] ) AND NOT line_exists( lt_mret[ type = 'A' ] ) ).
      IF rs-ok = abap_true AND gv_test = abap_false.
        rs-billing_doc = VALUE #( lt_msucc[ 1 ]-bill_doc OPTIONAL ).
        rs-ok = xsdbool( rs-billing_doc IS NOT INITIAL ).
      ENDIF.
      RETURN.
    ENDIF.
    SELECT DISTINCT f~vbeln FROM vbfa AS f INNER JOIN vbuk AS u ON u~vbeln = f~vbeln
      WHERE f~vbelv = @is_doc-sales_order AND f~vbtyp_n = 'T' AND u~wbstk = 'C' AND u~fkstk <> 'C'
      INTO TABLE @DATA(lt_dl).
    IF lt_dl IS INITIAL.
      fail( EXPORTING iv = |No goods received that are not yet credited - the credit follows the goods receipt| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA: lt_in TYPE STANDARD TABLE OF bapivbrk, lt_ret TYPE STANDARD TABLE OF bapireturn1, lt_succ TYPE STANDARD TABLE OF bapivbrksuccess.
    " returns credit type: ZBRE (Emami), or TVARVC parameter ZMT_RETURN_FKART; passed explicitly so a copy-control
    " default can never bill a return with another type
    DATA(lv_fkart_ret) = CONV fkart( tvarvc_p( iv_name = 'ZMT_RETURN_FKART' iv_default = 'ZBRE' ) ).
    AUTHORITY-CHECK OBJECT 'V_VBRK_FKA' ID 'FKART' FIELD lv_fkart_ret ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for billing type { lv_fkart_ret }| CHANGING cs = rs ). RETURN.
    ENDIF.
    lt_in = VALUE #( FOR d IN lt_dl ( ref_doc = d-vbeln ref_doc_ca = 'T' ordbilltyp = lv_fkart_ret ) ).
    CALL FUNCTION 'BAPI_BILLINGDOC_CREATEMULTIPLE'
      EXPORTING testrun = gv_test
      TABLES billingdatain = lt_in return = lt_ret success = lt_succ.
    LOOP AT lt_ret INTO DATA(ls_r) WHERE type CA 'EAW'.
      APPEND VALUE #( type = ls_r-type text = ls_r-message ) TO rs-messages.
    ENDLOOP.
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_false.
      READ TABLE lt_succ INTO DATA(ls_s) INDEX 1.
      rs-billing_doc = ls_s-bill_doc.
      rs-ok = xsdbool( rs-billing_doc IS NOT INITIAL ).
      IF rs-ok = abap_true.
        SELECT SINGLE fkart FROM vbrk WHERE vbeln = @rs-billing_doc INTO @DATA(lv_fkart).
        AUTHORITY-CHECK OBJECT 'V_VBRK_FKA' ID 'FKART' FIELD lv_fkart ID 'ACTVT' FIELD '01'.
        IF sy-subrc <> 0.
          rs-ok = abap_false.   " caller rolls back
          APPEND VALUE #( type = 'E' text = |No authorisation for billing type { lv_fkart }| ) TO rs-messages.
        ENDIF.
      ENDIF.
    ENDIF.
  ENDMETHOD.

  METHOD rev_gi.
    rs-delivery = iv_vbeln.
    DATA: lt_mesg TYPE STANDARD TABLE OF mesg, ls_emkpf TYPE emkpf, lv_budat TYPE budat, lv_sim TYPE c LENGTH 1.
    lv_budat = sy-datum.
    lv_sim = gv_test.   " SAP's own simulation of the reversal in a test run
    CALL FUNCTION 'WS_REVERSE_GOODS_ISSUE'
      EXPORTING i_vbeln = iv_vbeln i_budat = lv_budat i_tcode = 'VL09' i_vbtyp = iv_vbtyp i_simulate = lv_sim
      IMPORTING es_emkpf = ls_emkpf
      TABLES t_mesg = lt_mesg
      EXCEPTIONS error_reverse_goods_issue = 1 OTHERS = 2.
    DATA(lv_rc) = sy-subrc.
    LOOP AT lt_mesg INTO DATA(ls_m) WHERE msgty CA 'EA'.
      APPEND VALUE #( type = 'E' text = ls_m-text ) TO rs-messages.
    ENDLOOP.
    DATA(lv_no) = condense( |{ iv_vbeln ALPHA = OUT }| ).
    rs-ok = xsdbool( lv_rc = 0 AND NOT line_exists( rs-messages[ type = 'E' ] ) AND ( gv_test = abap_true OR ls_emkpf-mblnr IS NOT INITIAL ) ).
    IF rs-ok = abap_true AND gv_test = abap_true.
      APPEND VALUE #( type = 'S' text = |Goods issue of delivery { lv_no } can be reversed| ) TO rs-messages.
    ELSEIF rs-ok = abap_true.
      rs-material_doc = ls_emkpf-mblnr.
      APPEND VALUE #( type = 'S' text = |Goods issue of { lv_no } reversed: material document { ls_emkpf-mblnr }| ) TO rs-messages.
    ELSEIF NOT line_exists( rs-messages[ type = 'E' ] ).
      APPEND VALUE #( type = 'E' text = |SAP did not reverse the goods issue of { lv_no }| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD del_delivery.
    rs-delivery = iv_vbeln.
    DATA(lv_no) = condense( |{ iv_vbeln ALPHA = OUT }| ).
    SELECT SINGLE vstel FROM likp WHERE vbeln = @iv_vbeln INTO @DATA(lv_vstel).
    AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD lv_vstel ID 'ACTVT' FIELD '06'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to delete deliveries of shipping point { lv_vstel }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF gv_test = abap_true.
      rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |Delivery { lv_no } can be deleted| ) TO rs-messages.
      RETURN.
    ENDIF.
    DATA: ls_hd TYPE bapiobdlvhdrchg, ls_hdc TYPE bapiobdlvhdrctrlchg, lt_ret TYPE bapiret2_t.
    ls_hd-deliv_numb = iv_vbeln.
    ls_hdc = VALUE #( deliv_numb = iv_vbeln dlv_del = 'X' ).
    CALL FUNCTION 'BAPI_OUTB_DELIVERY_CHANGE'
      EXPORTING header_data = ls_hd header_control = ls_hdc delivery = iv_vbeln
      TABLES return = lt_ret.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |Delivery { lv_no } has been deleted| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD so_reverse_gi.
    SELECT SINGLE k~vbtyp, k~vstel, u~wbstk, u~fkstk FROM likp AS k INNER JOIN vbuk AS u ON u~vbeln = k~vbeln
      WHERE k~vbeln = @is_doc-delivery INTO @DATA(ls_d).
    DATA(lv_no) = condense( |{ is_doc-delivery ALPHA = OUT }| ).
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |Delivery { lv_no } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD ls_d-vstel ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for shipping point { ls_d-vstel }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_d-wbstk <> 'B' AND ls_d-wbstk <> 'C'.
      fail( EXPORTING iv = |Goods issue has not been posted for { lv_no }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_d-fkstk = 'B' OR ls_d-fkstk = 'C'.
      SELECT vbeln FROM vbfa WHERE vbelv = @is_doc-delivery AND vbtyp_n = 'M' ORDER BY vbeln DESCENDING INTO TABLE @DATA(lt_inv) UP TO 1 ROWS.
      DATA(lv_inv) = VALUE #( lt_inv[ 1 ]-vbeln OPTIONAL ).
      fail( EXPORTING iv = |Delivery { lv_no } is invoiced{ COND string( WHEN lv_inv IS NOT INITIAL THEN | ({ condense( |{ lv_inv ALPHA = OUT }| ) })| ) } - cancel the invoice first| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs = rev_gi( iv_vbeln = is_doc-delivery iv_vbtyp = ls_d-vbtyp ).
  ENDMETHOD.

  METHOD so_delete_delivery.
    SELECT SINGLE u~wbstk FROM likp AS k INNER JOIN vbuk AS u ON u~vbeln = k~vbeln WHERE k~vbeln = @is_doc-delivery INTO @DATA(lv_wbstk).
    DATA(lv_no) = condense( |{ is_doc-delivery ALPHA = OUT }| ).
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |Delivery { lv_no } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF lv_wbstk = 'B' OR lv_wbstk = 'C'.
      fail( EXPORTING iv = |Goods issue is posted for { lv_no } - reverse the goods issue first| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs = del_delivery( is_doc-delivery ).
  ENDMETHOD.

  METHOD cancel_billing.
    DATA(lv_no) = condense( |{ is_doc-billing_doc ALPHA = OUT }| ).
    SELECT SINGLE vkorg, fkart, fksto, sfakn, vbtyp, bukrs, belnr, gjahr FROM vbrk WHERE vbeln = @is_doc-billing_doc INTO @DATA(ls_b).
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |Invoice { lv_no } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBRK_VKO' ID 'VKORG' FIELD ls_b-vkorg ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to cancel invoices of sales org { ls_b-vkorg }| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBRK_FKA' ID 'FKART' FIELD ls_b-fkart ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for billing type { ls_b-fkart }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_b-sfakn IS NOT INITIAL OR ls_b-vbtyp = 'N' OR ls_b-vbtyp = 'S'.
      fail( EXPORTING iv = |{ lv_no } is itself a cancellation and cannot be cancelled| CHANGING cs = rs ). RETURN.
    ENDIF.
    " follow-on documents from the document flow (VBFA key = preceding document): cancellation, return, memo request
    SELECT vbeln, vbtyp_n FROM vbfa WHERE vbelv = @is_doc-billing_doc AND vbtyp_n IN ('N','S','H','K','L') INTO TABLE @DATA(lt_f).
    IF ls_b-fksto = 'X'.
      READ TABLE lt_f INTO DATA(ls_c) WITH KEY vbtyp_n = 'N'.
      IF sy-subrc <> 0.
        READ TABLE lt_f INTO ls_c WITH KEY vbtyp_n = 'S'.
      ENDIF.
      rs-ok = abap_true.
      rs-cancellation_doc = ls_c-vbeln.
      APPEND VALUE #( type = 'W' text = |Invoice { lv_no } is already cancelled| ) TO rs-messages.
      RETURN.
    ENDIF.
    LOOP AT lt_f INTO DATA(ls_f) WHERE vbtyp_n = 'H' OR vbtyp_n = 'K' OR vbtyp_n = 'L'.
      fail( EXPORTING iv = |{ COND string( WHEN ls_f-vbtyp_n = 'H' THEN `Return` ELSE `Memo request` ) } { condense( |{ ls_f-vbeln ALPHA = OUT }| ) } refers to invoice { lv_no } - settle it first| CHANGING cs = rs ).
      RETURN.
    ENDLOOP.
    " paid: the customer line of the accounting document is cleared
    IF ls_b-belnr IS NOT INITIAL.
      SELECT SINGLE augbl FROM bseg WHERE bukrs = @ls_b-bukrs AND belnr = @ls_b-belnr AND gjahr = @ls_b-gjahr AND koart = 'D' AND augbl <> ' ' INTO @DATA(lv_augbl).
      IF sy-subrc = 0.
        fail( EXPORTING iv = |The receivable of { lv_no } is cleared ({ lv_augbl }) - reset the clearing in Finance first| CHANGING cs = rs ). RETURN.
      ENDIF.
    ENDIF.
    DATA: lt_ret TYPE STANDARD TABLE OF bapireturn1, lt_succ TYPE STANDARD TABLE OF bapivbrksuccess, lv_date TYPE bf_datm1eb.
    lv_date = sy-datum.
    CALL FUNCTION 'BAPI_BILLINGDOC_CANCEL1'
      EXPORTING billingdocument = is_doc-billing_doc testrun = gv_test no_commit = 'X' billingdate = lv_date
      TABLES return = lt_ret success = lt_succ.
    LOOP AT lt_ret INTO DATA(ls_r) WHERE type CA 'EAW'.
      APPEND VALUE #( type = ls_r-type text = ls_r-message ) TO rs-messages.
    ENDLOOP.
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_false.
      RETURN.
    ENDIF.
    IF gv_test = abap_true.
      APPEND VALUE #( type = 'S' text = |Invoice { lv_no } can be cancelled| ) TO rs-messages.
      RETURN.
    ENDIF.
    READ TABLE lt_succ INTO DATA(ls_s) INDEX 1.
    rs-ok = xsdbool( sy-subrc = 0 AND ls_s-bill_doc IS NOT INITIAL ).
    IF rs-ok = abap_true.
      rs-cancellation_doc = ls_s-bill_doc.
      rs-billing_doc = is_doc-billing_doc.
      APPEND VALUE #( type = 'S' text = |Invoice { lv_no } cancelled by { condense( |{ ls_s-bill_doc ALPHA = OUT }| ) }| ) TO rs-messages.
    ELSE.
      APPEND VALUE #( type = 'E' text = |SAP did not cancel invoice { lv_no }| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD so_change.
    DATA(lv_no) = condense( |{ is_doc-sales_order ALPHA = OUT }| ).
    SELECT SINGLE vkorg, vtweg, spart, auart, kkber, sbgrp, ctlpc FROM vbak WHERE vbeln = @is_doc-sales_order INTO @DATA(ls_k).
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |Sales document { lv_no } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_k-vkorg ID 'VTWEG' FIELD ls_k-vtweg ID 'SPART' FIELD ls_k-spart ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to change sales documents of { ls_k-vkorg } / { ls_k-vtweg }| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_AAT' ID 'AUART' FIELD ls_k-auart ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to change { ls_k-auart } documents| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-sales_order = is_doc-sales_order.
    SELECT SINGLE cmgst, fkstk FROM vbuk WHERE vbeln = @is_doc-sales_order INTO @DATA(ls_u).
    DATA(lt_f) = is_doc-fields.

    " credit release (VKM3): on its own, by the credit team's authorisation
    IF is_doc-release_credit = abap_true.
      IF is_doc-items IS NOT INITIAL OR is_doc-add_items IS NOT INITIAL OR lt_f IS NOT INITIAL.
        fail( EXPORTING iv = |Release the credit block on its own, then make the other changes| CHANGING cs = rs ). RETURN.
      ENDIF.
      IF ls_u-cmgst <> 'B' AND ls_u-cmgst <> 'C'.
        fail( EXPORTING iv = |{ lv_no } is not blocked for credit| CHANGING cs = rs ). RETURN.
      ENDIF.
      AUTHORITY-CHECK OBJECT 'V_KNKK_FRE' ID 'KKBER' FIELD ls_k-kkber ID 'SBGRP' FIELD ls_k-sbgrp ID 'CTLPC' FIELD ls_k-ctlpc ID 'KLPRZ' DUMMY.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |No authorisation to release credit blocks of credit area { ls_k-kkber }| CHANGING cs = rs ). RETURN.
      ENDIF.
      IF gv_test = abap_true.
        rs-ok = abap_true.
        APPEND VALUE #( type = 'S' text = |The credit block of { lv_no } can be released| ) TO rs-messages.
        RETURN.
      ENDIF.
      CALL FUNCTION 'SD_ORDER_CREDIT_RELEASE'
        EXPORTING vbeln = is_doc-sales_order if_synchron = 'X'
        EXCEPTIONS error_message = 1 OTHERS = 2.
      IF sy-subrc <> 0.
        MESSAGE ID sy-msgid TYPE 'E' NUMBER sy-msgno WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4 INTO DATA(lv_t).
        fail( EXPORTING iv = COND #( WHEN lv_t IS NOT INITIAL THEN lv_t ELSE |SAP did not release the credit block of { lv_no }| ) CHANGING cs = rs ). RETURN.
      ENDIF.
      rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |Credit block of { lv_no } released| ) TO rs-messages.
      RETURN.
    ENDIF.

    DATA: ls_h TYPE bapisdh1, ls_hx TYPE bapisdh1x, lt_it TYPE STANDARD TABLE OF bapisditm, lt_itx TYPE STANDARD TABLE OF bapisditmx,
          lt_sch TYPE STANDARD TABLE OF bapischdl, lt_schx TYPE STANDARD TABLE OF bapischdlx, lt_ext TYPE STANDARD TABLE OF bapiparex,
          lt_ret TYPE bapiret2_t, lv_any TYPE abap_bool.
    ls_hx-updateflag = 'U'.
    IF line_exists( lt_f[ table_line = `customerPo` ] ).
      ls_h-purch_no_c = is_doc-customer_po. ls_hx-purch_no_c = 'X'. lv_any = abap_true.
    ENDIF.
    IF line_exists( lt_f[ table_line = `deliveryBlock` ] ).
      ls_h-dlv_block = is_doc-delivery_block. ls_hx-dlv_block = 'X'. lv_any = abap_true.
    ENDIF.
    IF line_exists( lt_f[ table_line = `billingBlock` ] ).
      IF ls_u-fkstk = 'C'.
        fail( EXPORTING iv = |{ lv_no } is already billed| CHANGING cs = rs ). RETURN.
      ENDIF.
      ls_h-bill_block = is_doc-billing_block. ls_hx-bill_block = 'X'. lv_any = abap_true.
    ENDIF.
    IF line_exists( lt_f[ table_line = `poValidTo` ] ).
      " Emami keeps the retailer PO validity in VBAK-PO_VAL_DATE (as the B2B order engine writes it)
      DATA: ls_bk TYPE bape_vbak, ls_bkx TYPE bape_vbakx, lv_c TYPE c LENGTH 960.
      ls_bk-vbeln = is_doc-sales_order. ls_bk-po_val_date = to_date( is_doc-po_valid_to ).
      ls_bkx-vbeln = is_doc-sales_order. ls_bkx-po_val_date = 'X'.
      cl_abap_container_utilities=>fill_container_c( EXPORTING im_value = ls_bk IMPORTING ex_container = lv_c ).
      APPEND VALUE #( structure = 'BAPE_VBAK' valuepart1 = lv_c(240) valuepart2 = lv_c+240(240) valuepart3 = lv_c+480(240) valuepart4 = lv_c+720(240) ) TO lt_ext.
      CLEAR lv_c.
      cl_abap_container_utilities=>fill_container_c( EXPORTING im_value = ls_bkx IMPORTING ex_container = lv_c ).
      APPEND VALUE #( structure = 'BAPE_VBAKX' valuepart1 = lv_c(240) valuepart2 = lv_c+240(240) valuepart3 = lv_c+480(240) valuepart4 = lv_c+720(240) ) TO lt_ext.
      lv_any = abap_true.
    ENDIF.

    " items: quantity, date, priority, rejection - never below what is delivered, never reject a delivered item
    SELECT posnr, kwmeng, umvkz, umvkn, matnr, werks FROM vbap WHERE vbeln = @is_doc-sales_order INTO TABLE @DATA(lt_p).
    SELECT posnv, rfmng, plmin FROM vbfa WHERE vbelv = @is_doc-sales_order AND vbtyp_n = 'J' INTO TABLE @DATA(lt_dlv).
    LOOP AT is_doc-items INTO DATA(ls_c).
      DATA(lv_pos) = CONV posnr_va( ls_c-item ).
      DATA(lv_ipos) = condense( |{ lv_pos ALPHA = OUT }| ).
      READ TABLE lt_p INTO DATA(ls_p) WITH KEY posnr = lv_pos.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |Item { lv_ipos } not found on { lv_no }| CHANGING cs = rs ). RETURN.
      ENDIF.
      DATA(lv_base) = CONV menge_d( 0 ).
      LOOP AT lt_dlv INTO DATA(ls_dl) WHERE posnv = lv_pos.
        lv_base = lv_base + COND menge_d( WHEN ls_dl-plmin = '-' THEN 0 - ls_dl-rfmng ELSE ls_dl-rfmng ).
      ENDLOOP.
      " delivered in sales units (VBFA counts in base units)
      DATA(lv_dlvd) = COND menge_d( WHEN ls_p-umvkz > 0 THEN lv_base * ls_p-umvkn / ls_p-umvkz ELSE lv_base ).
      DATA(ls_i) = VALUE bapisditm( itm_number = lv_pos ).
      DATA(ls_ix) = VALUE bapisditmx( itm_number = lv_pos updateflag = 'U' ).
      IF ls_c-reject IS NOT INITIAL.
        IF lv_dlvd > 0.
          fail( EXPORTING iv = |Item { lv_ipos } is partly delivered - reduce the quantity instead of rejecting| CHANGING cs = rs ). RETURN.
        ENDIF.
        ls_i-reason_rej = ls_c-reject. ls_ix-reason_rej = 'X'.
      ENDIF.
      IF ls_c-delivery_priority IS NOT INITIAL.
        ls_i-dlv_prio = ls_c-delivery_priority. ls_ix-dlv_prio = 'X'.
      ENDIF.
      IF ls_c-qty > 0 AND ls_c-qty < lv_dlvd.
        fail( EXPORTING iv = |Item { lv_ipos }: the quantity cannot go below the delivered { lv_dlvd }| CHANGING cs = rs ). RETURN.
      ENDIF.
      DATA(lv_date) = to_date( ls_c-requested_date ).
      IF ls_c-qty > 0 OR lv_date IS NOT INITIAL.
        APPEND VALUE #( itm_number = lv_pos sched_line = '0001' req_qty = ls_c-qty req_date = lv_date ) TO lt_sch.
        APPEND VALUE #( itm_number = lv_pos sched_line = '0001' updateflag = 'U' req_qty = xsdbool( ls_c-qty > 0 ) req_date = xsdbool( lv_date IS NOT INITIAL ) ) TO lt_schx.
      ENDIF.
      APPEND ls_i TO lt_it. APPEND ls_ix TO lt_itx.
      lv_any = abap_true.
    ENDLOOP.

    " new items after the last one, on the order's first date
    DATA(lv_last) = REDUCE posnr_va( INIT m = CONV posnr_va( 0 ) FOR p IN lt_p NEXT m = COND #( WHEN p-posnr > m THEN p-posnr ELSE m ) ).
    SELECT SINGLE edatu FROM vbep WHERE vbeln = @is_doc-sales_order AND etenr = '0001' INTO @DATA(lv_edatu).
    IF lv_edatu IS INITIAL OR lv_edatu < sy-datum.
      lv_edatu = sy-datum.
    ENDIF.
    LOOP AT is_doc-add_items INTO DATA(ls_a).
      lv_last = lv_last + 10.
      APPEND VALUE #( itm_number = lv_last material = ls_a-material plant = ls_a-plant ) TO lt_it.
      APPEND VALUE #( itm_number = lv_last updateflag = 'I' material = 'X' plant = 'X' ) TO lt_itx.
      APPEND VALUE #( itm_number = lv_last sched_line = '0001' req_qty = ls_a-quantity req_date = lv_edatu ) TO lt_sch.
      APPEND VALUE #( itm_number = lv_last sched_line = '0001' updateflag = 'I' req_qty = 'X' req_date = 'X' ) TO lt_schx.
      lv_any = abap_true.
    ENDLOOP.
    IF lv_any = abap_false.
      fail( EXPORTING iv = |Nothing to change| CHANGING cs = rs ). RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_SALESORDER_CHANGE'
      EXPORTING salesdocument = is_doc-sales_order order_header_in = ls_h order_header_inx = ls_hx simulation = gv_test
      TABLES return = lt_ret order_item_in = lt_it order_item_inx = lt_itx schedule_lines = lt_sch schedule_linesx = lt_schx extensionin = lt_ext.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_true.
      APPEND VALUE #( type = 'S' text = |The change of { lv_no } can be saved| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD apply_allocation.
    DATA(lv_no) = |{ condense( |{ is_doc-sales_order ALPHA = OUT }| ) }/{ condense( |{ is_doc-item ALPHA = OUT }| ) }|.
    SELECT SINGLE vkorg, vtweg, spart FROM vbak WHERE vbeln = @is_doc-sales_order INTO @DATA(ls_k).
    SELECT SINGLE lprio FROM vbap WHERE vbeln = @is_doc-sales_order AND posnr = @is_doc-item INTO @DATA(lv_lprio).
    IF sy-subrc <> 0 OR ls_k IS INITIAL.
      fail( EXPORTING iv = |Order item { lv_no } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'V_VBAK_VKO' ID 'VKORG' FIELD ls_k-vkorg ID 'VTWEG' FIELD ls_k-vtweg ID 'SPART' FIELD ls_k-spart ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to change orders of { ls_k-vkorg } / { ls_k-vtweg }| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-sales_order = is_doc-sales_order.
    " the plan was made on this confirmed quantity: if SAP confirms something else now, nothing is changed
    SELECT SUM( bmeng ) FROM vbep WHERE vbeln = @is_doc-sales_order AND posnr = @is_doc-item INTO @DATA(lv_conf).
    IF lv_conf <> is_doc-baseline_qty.
      rs-stale = abap_true.
      fail( EXPORTING iv = |Order item { lv_no } changed since the simulation (confirmed { lv_conf }, plan made on { is_doc-baseline_qty })| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA: lt_it TYPE STANDARD TABLE OF bapisditm, lt_itx TYPE STANDARD TABLE OF bapisditmx, lt_ret TYPE bapiret2_t, ls_ls TYPE bapisdls.
    DATA(lv_prio) = COND lprio( WHEN is_doc-target_priority IS NOT INITIAL THEN is_doc-target_priority ELSE lv_lprio ).
    APPEND VALUE #( itm_number = is_doc-item dlv_prio = lv_prio ) TO lt_it.
    APPEND VALUE #( itm_number = is_doc-item updateflag = 'U' dlv_prio = 'X' ) TO lt_itx.
    " more for this line: SAP re-checks availability of the order (its own ATP decides what can be confirmed)
    IF is_doc-proposed_qty > is_doc-baseline_qty.
      ls_ls-scheduling = 'X'.
    ENDIF.
    CALL FUNCTION 'BAPI_SALESORDER_CHANGE'
      EXPORTING salesdocument = is_doc-sales_order order_header_inx = VALUE bapisdh1x( updateflag = 'U' ) simulation = gv_test logic_switch = ls_ls
      TABLES return = lt_ret order_item_in = lt_it order_item_inx = lt_itx.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_false.
      RETURN.
    ENDIF.
    IF is_doc-proposed_qty < is_doc-baseline_qty.
      " ECC has no BAPI that takes a confirmation away; the priority decides at SAP's next rescheduling (V_V2)
      APPEND VALUE #( type = 'W' text = |{ lv_no }: priority { lv_prio } set; SAP keeps { is_doc-baseline_qty } confirmed until the next rescheduling run| ) TO rs-messages.
    ELSE.
      APPEND VALUE #( type = 'S' text = |{ lv_no }: priority { lv_prio }{ COND string( WHEN is_doc-proposed_qty > is_doc-baseline_qty THEN `, availability re-checked` ) }| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD sto_check.
    SELECT SINGLE bstyp, reswk, bsart, ekorg, loekz FROM ekko WHERE ebeln = @iv_po INTO @DATA(ls_k).
    IF sy-subrc <> 0 OR ls_k-bstyp <> 'F' OR ls_k-reswk IS INITIAL.
      rv_error = |{ condense( |{ iv_po ALPHA = OUT }| ) } is not a stock transport order|. RETURN.
    ENDIF.
    SELECT SINGLE werks FROM ekpo WHERE ebeln = @iv_po INTO @DATA(lv_werks).
    AUTHORITY-CHECK OBJECT 'M_BEST_WRK' ID 'WERKS' FIELD lv_werks ID 'ACTVT' FIELD iv_actvt.
    IF sy-subrc <> 0.
      rv_error = |No authorisation for stock transport orders of plant { lv_werks }|. RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'M_BEST_BSA' ID 'BSART' FIELD ls_k-bsart ID 'ACTVT' FIELD iv_actvt.
    IF sy-subrc <> 0.
      rv_error = |No authorisation for order type { ls_k-bsart }|. RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'M_BEST_EKO' ID 'EKORG' FIELD ls_k-ekorg ID 'ACTVT' FIELD iv_actvt.
    IF sy-subrc <> 0.
      rv_error = |No authorisation for purchasing organisation { ls_k-ekorg }|.
    ENDIF.
  ENDMETHOD.

  METHOD sto_dls.
    SELECT DISTINCT belnr FROM ekbe WHERE ebeln = @iv_po AND vgabe = '8' INTO TABLE @DATA(lt_b).
    LOOP AT lt_b INTO DATA(ls_b).
      SELECT SINGLE wbstk, fkstk FROM vbuk WHERE vbeln = @ls_b-belnr INTO @DATA(ls_u).
      IF sy-subrc = 0.   " a deleted delivery has no status any more
        APPEND VALUE #( vbeln = ls_b-belnr wbstk = ls_u-wbstk fkstk = ls_u-fkstk ) TO rt.
      ENDIF.
    ENDLOOP.
    SORT rt BY vbeln.
  ENDMETHOD.

  METHOD ext_date.
    " BAPI_PO_* take the date in the user's external format
    CALL FUNCTION 'CONVERT_DATE_TO_EXTERNAL'
      EXPORTING date_internal = iv
      IMPORTING date_external = rv
      EXCEPTIONS date_internal_is_invalid = 1 OTHERS = 2.
    IF sy-subrc <> 0.
      CLEAR rv.
    ENDIF.
  ENDMETHOD.

  METHOD sto_create.
    IF is_doc-supplying_plant IS INITIAL OR is_doc-receiving_plant IS INITIAL OR is_doc-supplying_plant = is_doc-receiving_plant.
      fail( EXPORTING iv = |Choose two different plants| CHANGING cs = rs ). RETURN.
    ENDIF.
    " order type, purchasing org / group: as on the last STO of this lane, else Emami's usual settings (TVARVC)
    DATA(lv_bsart) = CONV esart( tvarvc_p( iv_name = 'ZMT_STO_BSART' iv_default = 'ZST' ) ).
    DATA(lv_ekorg) = CONV ekorg( tvarvc_p( iv_name = 'ZMT_STO_EKORG' iv_default = 'CSTO' ) ).
    DATA(lv_ekgrp) = CONV bkgrp( tvarvc_p( iv_name = 'ZMT_STO_EKGRP' iv_default = 'FGO' ) ).
    SELECT k~bsart, k~ekorg, k~ekgrp, k~aedat FROM ekko AS k INNER JOIN ekpo AS p ON p~ebeln = k~ebeln
      WHERE k~bstyp = 'F' AND k~reswk = @is_doc-supplying_plant AND p~werks = @is_doc-receiving_plant AND k~loekz = ' ' AND p~loekz = ' '
      ORDER BY k~aedat DESCENDING
      INTO TABLE @DATA(lt_last) UP TO 1 ROWS.
    READ TABLE lt_last INTO DATA(ls_last) INDEX 1.
    IF sy-subrc = 0.
      lv_bsart = ls_last-bsart. lv_ekorg = ls_last-ekorg. lv_ekgrp = ls_last-ekgrp.
    ENDIF.
    SELECT SINGLE k~bukrs FROM t001w AS w INNER JOIN t001k AS k ON k~bwkey = w~bwkey WHERE w~werks = @is_doc-receiving_plant INTO @DATA(lv_bukrs).
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |Plant { is_doc-receiving_plant } not found| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'M_BEST_WRK' ID 'WERKS' FIELD is_doc-receiving_plant ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to create stock transport orders for plant { is_doc-receiving_plant }| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'M_BEST_BSA' ID 'BSART' FIELD lv_bsart ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for order type { lv_bsart }| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA: ls_hdr TYPE bapimepoheader, ls_hdrx TYPE bapimepoheaderx,
          lt_it TYPE STANDARD TABLE OF bapimepoitem, lt_itx TYPE STANDARD TABLE OF bapimepoitemx,
          lt_sch TYPE STANDARD TABLE OF bapimeposchedule, lt_schx TYPE STANDARD TABLE OF bapimeposchedulx,
          lt_txt TYPE STANDARD TABLE OF bapimepotextheader, lt_ret TYPE bapiret2_t, lv_po TYPE ebeln.
    ls_hdr = VALUE #( comp_code = lv_bukrs doc_type = lv_bsart purch_org = lv_ekorg pur_group = lv_ekgrp suppl_plnt = is_doc-supplying_plant doc_date = sy-datum ).
    ls_hdrx = VALUE #( comp_code = 'X' doc_type = 'X' purch_org = 'X' pur_group = 'X' suppl_plnt = 'X' doc_date = 'X' ).
    DATA(lv_date) = to_date( is_doc-delivery_date ).
    IF lv_date IS INITIAL OR lv_date < sy-datum.
      lv_date = sy-datum.
    ENDIF.
    DATA(lv_ext) = ext_date( lv_date ).
    LOOP AT is_doc-items INTO DATA(ls_it).
      DATA(lv_pos) = CONV ebelp( sy-tabix * 10 ).
      APPEND VALUE #( po_item = lv_pos material = ls_it-material plant = is_doc-receiving_plant quantity = ls_it-quantity po_unit = ls_it-uom ) TO lt_it.
      APPEND VALUE #( po_item = lv_pos po_itemx = 'X' material = 'X' plant = 'X' quantity = 'X' po_unit = xsdbool( ls_it-uom IS NOT INITIAL ) ) TO lt_itx.
      APPEND VALUE #( po_item = lv_pos sched_line = '0001' delivery_date = lv_ext quantity = ls_it-quantity ) TO lt_sch.
      APPEND VALUE #( po_item = lv_pos sched_line = '0001' po_itemx = 'X' sched_linex = 'X' delivery_date = 'X' quantity = 'X' ) TO lt_schx.
    ENDLOOP.
    DATA(lv_note) = |MT Command Centre{ COND string( WHEN is_doc-user IS NOT INITIAL THEN | - { is_doc-user }| ) }{ COND string( WHEN is_doc-note IS NOT INITIAL THEN |: { is_doc-note }| ) }|.
    APPEND VALUE #( text_id = 'F01' text_form = '*' text_line = CONV tdline( lv_note ) ) TO lt_txt.
    CALL FUNCTION 'BAPI_PO_CREATE1'
      EXPORTING poheader = ls_hdr poheaderx = ls_hdrx testrun = gv_test
      IMPORTING exppurchaseorder = lv_po
      TABLES return = lt_ret poitem = lt_it poitemx = lt_itx poschedule = lt_sch poschedulex = lt_schx potextheader = lt_txt.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_true AND gv_test = abap_false.
      rs-ok = xsdbool( lv_po IS NOT INITIAL ).
      rs-po = lv_po.
    ELSEIF rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |Can be created: { lv_bsart }, { is_doc-supplying_plant } to { is_doc-receiving_plant }, purchasing { lv_ekorg } / { lv_ekgrp }| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD sto_change.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '02' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-po = is_doc-po.
    DATA: lt_it TYPE STANDARD TABLE OF bapimepoitem, lt_itx TYPE STANDARD TABLE OF bapimepoitemx,
          lt_sch TYPE STANDARD TABLE OF bapimeposchedule, lt_schx TYPE STANDARD TABLE OF bapimeposchedulx, lt_ret TYPE bapiret2_t.
    SELECT ebelp, loekz FROM ekpo WHERE ebeln = @is_doc-po AND loekz = ' ' INTO TABLE @DATA(lt_p).
    IF is_doc-delete = abap_true.
      IF sto_dls( is_doc-po ) IS NOT INITIAL.
        fail( EXPORTING iv = |{ condense( |{ is_doc-po ALPHA = OUT }| ) } has a delivery - delete the delivery first| CHANGING cs = rs ). RETURN.
      ENDIF.
      LOOP AT lt_p INTO DATA(ls_p).
        APPEND VALUE #( po_item = ls_p-ebelp delete_ind = 'L' ) TO lt_it.
        APPEND VALUE #( po_item = ls_p-ebelp po_itemx = 'X' delete_ind = 'X' ) TO lt_itx.
      ENDLOOP.
    ELSE.
      DATA(lv_date) = to_date( is_doc-delivery_date ).
      DATA(lv_ext) = COND eeind( WHEN lv_date IS NOT INITIAL THEN ext_date( lv_date ) ).
      LOOP AT lt_p INTO ls_p.
        READ TABLE is_doc-items INTO DATA(ls_c) WITH KEY item = ls_p-ebelp.
        DATA(lv_qty) = COND #( WHEN sy-subrc = 0 THEN ls_c-qty ).
        IF lv_qty > 0.
          APPEND VALUE #( po_item = ls_p-ebelp quantity = lv_qty ) TO lt_it.
          APPEND VALUE #( po_item = ls_p-ebelp po_itemx = 'X' quantity = 'X' ) TO lt_itx.
        ENDIF.
        IF lv_qty > 0 OR lv_ext IS NOT INITIAL.
          APPEND VALUE #( po_item = ls_p-ebelp sched_line = '0001' delivery_date = lv_ext quantity = lv_qty ) TO lt_sch.
          APPEND VALUE #( po_item = ls_p-ebelp sched_line = '0001' po_itemx = 'X' sched_linex = 'X'
                          delivery_date = xsdbool( lv_ext IS NOT INITIAL ) quantity = xsdbool( lv_qty > 0 ) ) TO lt_schx.
        ENDIF.
      ENDLOOP.
      IF lt_it IS INITIAL AND lt_sch IS INITIAL.
        fail( EXPORTING iv = |Nothing to change| CHANGING cs = rs ). RETURN.
      ENDIF.
    ENDIF.
    CALL FUNCTION 'BAPI_PO_CHANGE'
      EXPORTING purchaseorder = is_doc-po testrun = gv_test
      TABLES return = lt_ret poitem = lt_it poitemx = lt_itx poschedule = lt_sch poschedulex = lt_schx.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
  ENDMETHOD.

  METHOD sto_delivery.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '03' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-po = is_doc-po.
    DATA: lt_req TYPE STANDARD TABLE OF bapidlvreftosto, lt_created TYPE STANDARD TABLE OF bapidlvitemcreated,
          lt_ret TYPE bapiret2_t, lv_vbeln TYPE vbeln_vl.
    " open quantity per item = ordered - already on deliveries (PO history 8)
    SELECT ebelp, menge, meins FROM ekpo WHERE ebeln = @is_doc-po AND loekz = ' ' AND elikz = ' ' INTO TABLE @DATA(lt_p).
    SELECT ebelp, menge FROM ekbe WHERE ebeln = @is_doc-po AND vgabe = '8' INTO TABLE @DATA(lt_h).
    LOOP AT lt_p INTO DATA(ls_p).
      DATA(lv_done) = CONV menge_d( 0 ).
      LOOP AT lt_h INTO DATA(ls_h) WHERE ebelp = ls_p-ebelp.
        lv_done = lv_done + ls_h-menge.
      ENDLOOP.
      IF ls_p-menge > lv_done.
        APPEND VALUE #( ref_doc = is_doc-po ref_item = ls_p-ebelp dlv_qty = ls_p-menge - lv_done sales_unit = ls_p-meins ) TO lt_req.
      ENDIF.
    ENDLOOP.
    IF lt_req IS INITIAL.
      fail( EXPORTING iv = |Nothing left to deliver on { condense( |{ is_doc-po ALPHA = OUT }| ) }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF gv_test = abap_true.
      rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |{ lines( lt_req ) } item(s) can be delivered| ) TO rs-messages.
      RETURN.
    ENDIF.
    CALL FUNCTION 'BAPI_OUTB_DELIVERY_CREATE_STO'
      IMPORTING delivery = lv_vbeln
      TABLES stock_trans_items = lt_req created_items = lt_created return = lt_ret.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    IF lv_vbeln IS INITIAL OR line_exists( lt_ret[ type = 'E' ] ) OR line_exists( lt_ret[ type = 'A' ] ).
      rs-ok = abap_false.
      IF NOT line_exists( rs-messages[ type = 'E' ] ).
        APPEND VALUE #( type = 'E' text = |SAP created no delivery| ) TO rs-messages.
      ENDIF.
      RETURN.
    ENDIF.
    SELECT SINGLE vstel FROM likp WHERE vbeln = @lv_vbeln INTO @DATA(lv_vstel).
    AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD lv_vstel ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.   " caller rolls back
      fail( EXPORTING iv = |No authorisation for shipping point { lv_vstel }| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-ok = abap_true.
    rs-delivery = lv_vbeln.
  ENDMETHOD.

  METHOD sto_delete_delivery.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '03' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA(lt_dl) = sto_dls( is_doc-po ).
    DELETE lt_dl WHERE wbstk <> 'A'.   " A = goods issue not posted yet
    READ TABLE lt_dl INTO DATA(ls_dl) INDEX 1.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No delivery without goods issue on { condense( |{ is_doc-po ALPHA = OUT }| ) }| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs = del_delivery( ls_dl-vbeln ).
    rs-po = is_doc-po.
  ENDMETHOD.

  METHOD sto_gi.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '03' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA(lt_dl) = sto_dls( is_doc-po ).
    DELETE lt_dl WHERE wbstk <> 'A'.   " A = goods issue not posted yet
    READ TABLE lt_dl INTO DATA(ls_dl) INDEX 1.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No delivery waiting for goods issue on { condense( |{ is_doc-po ALPHA = OUT }| ) } - create the delivery first| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA(ls_d) = is_doc.
    ls_d-delivery = ls_dl-vbeln.
    rs = post_gi( ls_d ).
    rs-po = is_doc-po.
    rs-delivery = ls_dl-vbeln.
    IF gv_test = abap_true AND rs-ok = abap_true.
      APPEND VALUE #( type = 'S' text = |Goods issue can be posted for delivery { condense( |{ ls_dl-vbeln ALPHA = OUT }| ) }| ) TO rs-messages.
    ENDIF.
  ENDMETHOD.

  METHOD sto_reverse_gi.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '03' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-po = is_doc-po.
    SELECT SINGLE belnr FROM ekbe WHERE ebeln = @is_doc-po AND vgabe = '1' INTO @DATA(lv_gr).
    IF sy-subrc = 0.
      fail( EXPORTING iv = |Goods were already received on { condense( |{ is_doc-po ALPHA = OUT }| ) } ({ lv_gr }) - the goods issue cannot be reversed| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA(lt_dl) = sto_dls( is_doc-po ).
    DELETE lt_dl WHERE wbstk <> 'B' AND wbstk <> 'C'.   " goods issue posted (B = partly, C = fully)
    READ TABLE lt_dl INTO DATA(ls_dl) INDEX 1.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No goods issue to reverse on { condense( |{ is_doc-po ALPHA = OUT }| ) }| CHANGING cs = rs ). RETURN.
    ENDIF.
    IF ls_dl-fkstk = 'B' OR ls_dl-fkstk = 'C'.
      fail( EXPORTING iv = |Delivery { condense( |{ ls_dl-vbeln ALPHA = OUT }| ) } is invoiced - cancel the invoice first| CHANGING cs = rs ). RETURN.
    ENDIF.
    SELECT SINGLE vstel FROM likp WHERE vbeln = @ls_dl-vbeln INTO @DATA(lv_vstel).
    AUTHORITY-CHECK OBJECT 'V_LIKP_VST' ID 'VSTEL' FIELD lv_vstel ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for shipping point { lv_vstel }| CHANGING cs = rs ). RETURN.
    ENDIF.
    rs = rev_gi( iv_vbeln = ls_dl-vbeln iv_vbtyp = 'J' ).
    rs-po = is_doc-po.
  ENDMETHOD.

  METHOD sto_invoice.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '03' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA(lt_dl) = sto_dls( is_doc-po ).
    " goods issued, billing relevant (A / B) and not fully billed
    DELETE lt_dl WHERE ( wbstk <> 'B' AND wbstk <> 'C' ) OR fkstk = 'C' OR fkstk = ' '.
    IF lt_dl IS INITIAL.
      fail( EXPORTING iv = |Nothing to invoice on { condense( |{ is_doc-po ALPHA = OUT }| ) }: no issued delivery that still needs a tax invoice| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA(ls_d) = is_doc.
    ls_d-deliveries = VALUE #( FOR d IN lt_dl ( d-vbeln ) ).
    rs = create_billing( ls_d ).
    rs-po = is_doc-po.
  ENDMETHOD.

  METHOD sto_receive.
    DATA(lv_err) = sto_check( iv_po = is_doc-po iv_actvt = '03' ).
    IF lv_err IS NOT INITIAL.
      fail( EXPORTING iv = lv_err CHANGING cs = rs ). RETURN.
    ENDIF.
    rs-po = is_doc-po.
    SELECT ebelp, matnr, werks, lgort, meins FROM ekpo WHERE ebeln = @is_doc-po AND loekz = ' ' INTO TABLE @DATA(lt_p).
    READ TABLE lt_p INTO DATA(ls_p0) INDEX 1.
    AUTHORITY-CHECK OBJECT 'M_MSEG_BWA' ID 'BWART' FIELD '101' ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation for movement type 101| CHANGING cs = rs ). RETURN.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'M_MSEG_WMB' ID 'WERKS' FIELD ls_p0-werks ID 'ACTVT' FIELD '01'.
    IF sy-subrc <> 0.
      fail( EXPORTING iv = |No authorisation to post goods receipts in plant { ls_p0-werks }| CHANGING cs = rs ). RETURN.
    ENDIF.
    " in transit per item and batch = issued (history 6) - received (history 1), each with its debit / credit sign
    SELECT ebelp, vgabe, shkzg, menge, charg FROM ekbe WHERE ebeln = @is_doc-po AND ( vgabe = '6' OR vgabe = '1' ) INTO TABLE @DATA(lt_h).
    TYPES: BEGIN OF ty_tr, ebelp TYPE ebelp, charg TYPE charg_d, qty TYPE menge_d, END OF ty_tr.
    DATA: lt_tr TYPE SORTED TABLE OF ty_tr WITH UNIQUE KEY ebelp charg.
    LOOP AT lt_h INTO DATA(ls_h).
      " issue 641 (H) and a receipt reversal 102 (H) add to transit; an issue reversal 642 (S) and a receipt 101 (S) take away
      DATA(lv_q) = COND menge_d( WHEN ls_h-shkzg = 'H' THEN ls_h-menge ELSE 0 - ls_h-menge ).
      READ TABLE lt_tr ASSIGNING FIELD-SYMBOL(<tr>) WITH TABLE KEY ebelp = ls_h-ebelp charg = ls_h-charg.
      IF sy-subrc = 0.
        <tr>-qty = <tr>-qty + lv_q.
      ELSE.
        INSERT VALUE #( ebelp = ls_h-ebelp charg = ls_h-charg qty = lv_q ) INTO TABLE lt_tr.
      ENDIF.
    ENDLOOP.
    " delivery items of the issued deliveries: storage location and delivery item per batch
    DATA(lt_dl) = sto_dls( is_doc-po ).
    DELETE lt_dl WHERE wbstk <> 'B' AND wbstk <> 'C'.   " goods issue posted (B = partly, C = fully)
    IF lt_dl IS INITIAL.
      fail( EXPORTING iv = |Nothing in transit on { condense( |{ is_doc-po ALPHA = OUT }| ) }: post the goods issue first| CHANGING cs = rs ). RETURN.
    ENDIF.
    SELECT vbeln, posnr, vgpos, charg, lgort FROM lips FOR ALL ENTRIES IN @lt_dl
      WHERE vbeln = @lt_dl-vbeln AND lfimg > 0 INTO TABLE @DATA(lt_li).
    DATA: lt_gm TYPE STANDARD TABLE OF bapi2017_gm_item_create, lt_ret TYPE bapiret2_t, lv_mblnr TYPE mblnr, lv_myear TYPE mjahr,
          lv_left_all TYPE menge_d.
    DATA(lv_gr_lgort) = CONV lgort_d( tvarvc_p( iv_name = 'ZMT_STO_GR_LGORT' iv_default = '' ) ).
    LOOP AT is_doc-items INTO DATA(ls_it) WHERE qty > 0.
      READ TABLE lt_p INTO DATA(ls_p) WITH KEY ebelp = ls_it-item.
      IF sy-subrc <> 0.
        fail( EXPORTING iv = |Item { condense( |{ ls_it-item ALPHA = OUT }| ) } is not on { condense( |{ is_doc-po ALPHA = OUT }| ) }| CHANGING cs = rs ). RETURN.
      ENDIF.
      DATA(lv_need) = ls_it-qty.
      DATA(lv_avail) = CONV menge_d( 0 ).
      LOOP AT lt_tr INTO DATA(ls_tr) WHERE ebelp = ls_it-item AND qty > 0.
        lv_avail = lv_avail + ls_tr-qty.
        CHECK lv_need > 0.
        DATA(lv_take) = nmin( val1 = lv_need val2 = ls_tr-qty ).
        lv_need = lv_need - lv_take.
        " storage location: the STO item's, else the batch's own code if the receiving plant has it, else TVARVC ZMT_STO_GR_LGORT
        DATA(lv_posnr) = CONV posnr_vl( ls_it-item ).
        READ TABLE lt_li INTO DATA(ls_li) WITH KEY vgpos = lv_posnr charg = ls_tr-charg.
        DATA(lv_lgort) = ls_p-lgort.
        IF lv_lgort IS INITIAL AND ls_li-lgort IS NOT INITIAL.
          SELECT SINGLE lgort FROM t001l WHERE werks = @ls_p-werks AND lgort = @ls_li-lgort INTO @lv_lgort.
        ENDIF.
        IF lv_lgort IS INITIAL.
          lv_lgort = lv_gr_lgort.
        ENDIF.
        IF lv_lgort IS INITIAL.
          fail( EXPORTING iv = |Item { condense( |{ ls_it-item ALPHA = OUT }| ) }: no storage location to receive into at { ls_p-werks } (set it on the STO item)| CHANGING cs = rs ). RETURN.
        ENDIF.
        APPEND VALUE #( material = ls_p-matnr plant = ls_p-werks stge_loc = lv_lgort batch = ls_tr-charg move_type = '101' mvt_ind = 'B'
                        entry_qnt = lv_take entry_uom = ls_p-meins po_number = is_doc-po po_item = ls_it-item
                        deliv_numb_to_search = ls_li-vbeln deliv_item_to_search = ls_li-posnr ) TO lt_gm.
        CLEAR ls_li.
      ENDLOOP.
      IF lv_need > 0.
        fail( EXPORTING iv = |Item { condense( |{ ls_it-item ALPHA = OUT }| ) }: only { lv_avail } { ls_p-meins } in transit| CHANGING cs = rs ). RETURN.
      ENDIF.
      lv_left_all = lv_left_all + lv_avail - ls_it-qty.
    ENDLOOP.
    IF lt_gm IS INITIAL.
      fail( EXPORTING iv = |Give the quantity received on at least one item| CHANGING cs = rs ). RETURN.
    ENDIF.
    DATA: ls_head TYPE bapi2017_gm_head_01, ls_code TYPE bapi2017_gm_code.
    ls_head = VALUE #( pstng_date = sy-datum doc_date = sy-datum ref_doc_no = is_doc-po header_txt = 'MT Command Centre' ).
    ls_code-gm_code = '01'.
    CALL FUNCTION 'BAPI_GOODSMVT_CREATE'
      EXPORTING goodsmvt_header = ls_head goodsmvt_code = ls_code testrun = gv_test
      IMPORTING materialdocument = lv_mblnr matdocumentyear = lv_myear
      TABLES goodsmvt_item = lt_gm return = lt_ret.
    add_bapiret( EXPORTING it = lt_ret CHANGING cs = rs ).
    rs-ok = xsdbool( NOT line_exists( lt_ret[ type = 'E' ] ) AND NOT line_exists( lt_ret[ type = 'A' ] ) ).
    IF rs-ok = abap_false OR gv_test = abap_true.
      RETURN.
    ENDIF.
    rs-ok = xsdbool( lv_mblnr IS NOT INITIAL ).
    rs-material_doc = lv_mblnr.
    " close short: the rest will not come - delivery completed on the received items; what stays in transit is the loss
    IF rs-ok = abap_true AND is_doc-close_short = abap_true.
      DATA: lt_it TYPE STANDARD TABLE OF bapimepoitem, lt_itx TYPE STANDARD TABLE OF bapimepoitemx, lt_ret2 TYPE bapiret2_t.
      LOOP AT is_doc-items INTO ls_it WHERE qty > 0.
        APPEND VALUE #( po_item = ls_it-item no_more_gr = 'X' ) TO lt_it.
        APPEND VALUE #( po_item = ls_it-item po_itemx = 'X' no_more_gr = 'X' ) TO lt_itx.
      ENDLOOP.
      CALL FUNCTION 'BAPI_PO_CHANGE'
        EXPORTING purchaseorder = is_doc-po
        TABLES return = lt_ret2 poitem = lt_it poitemx = lt_itx.
      add_bapiret( EXPORTING it = lt_ret2 CHANGING cs = rs ).
      IF line_exists( lt_ret2[ type = 'E' ] ) OR line_exists( lt_ret2[ type = 'A' ] ).
        rs-ok = abap_false.   " caller rolls back the receipt as well: nothing half done
        APPEND VALUE #( type = 'E' text = |The STO could not be closed - nothing was posted| ) TO rs-messages.
        RETURN.
      ENDIF.
      rs-transit_loss = lv_left_all.
      IF lv_left_all > 0.
        APPEND VALUE #( type = 'W' text = |Closed short: { lv_left_all } stays in transit as a loss for finance to settle| ) TO rs-messages.
      ENDIF.
    ENDIF.
  ENDMETHOD.

  METHOD to_date.
    " yyyy-mm-dd from the app
    IF strlen( iv ) >= 10.
      rv = iv(4) && iv+5(2) && iv+8(2).
    ENDIF.
  ENDMETHOD.

  METHOD add_bapiret.
    LOOP AT it INTO DATA(ls) WHERE type CA 'EAW' OR ( type = 'S' AND id = 'V1' AND number = '311' ).
      APPEND VALUE #( type = ls-type text = ls-message ) TO cs-messages.
    ENDLOOP.
  ENDMETHOD.

  METHOD fail.
    cs-ok = abap_false.
    APPEND VALUE #( type = 'E' text = iv ) TO cs-messages.
  ENDMETHOD.

ENDCLASS.
