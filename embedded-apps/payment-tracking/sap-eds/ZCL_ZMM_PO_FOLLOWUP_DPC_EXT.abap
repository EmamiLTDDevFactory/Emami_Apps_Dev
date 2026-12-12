CLASS zcl_zmm_po_followup_dpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zmm_po_followup_dpc
  CREATE PUBLIC .

  PUBLIC SECTION.

    TYPES:
      BEGIN OF ty_po_attach,
        doc_id   TYPE sofolenti1-doc_id,
        filename TYPE string,
        descr    TYPE so_obj_des,
        mimetype TYPE string,
        doc_type TYPE so_obj_tp,
        doc_size TYPE i,
        crdate   TYPE sofolenti1-creat_date,
        crtime   TYPE sofolenti1-creat_time,
        creator  TYPE sofolenti1-owner_nam,
      END OF ty_po_attach .
    TYPES:
      tt_po_attach TYPE STANDARD TABLE OF ty_po_attach WITH DEFAULT KEY .
    TYPES: tt_ses_pdf_item TYPE STANDARD TABLE OF zmm_st_ses_pdf
                                WITH DEFAULT KEY.
    TYPES:
      BEGIN OF ty_mail_item,
        lblni     TYPE essr-lblni,
        ebeln     TYPE ebeln,
        ebelp     TYPE ebelp,
        lifnr     TYPE lifnr,
        zzinv_no  TYPE zibd_ses_pro_log-zzinv_no,
        zinv_date TYPE zibd_ses_pro_log-zinv_date,
        zzinv_amt TYPE zibd_ses_pro_log-zzinv_amt,
      END OF ty_mail_item .
    TYPES:
      tt_mail_item TYPE STANDARD TABLE OF ty_mail_item
                          WITH DEFAULT KEY .
    TYPES:
      BEGIN OF ty_srv_row,
        rowno      TYPE i,
*          header level
        lifnr      TYPE lifnr,
        bukrs      TYPE bukrs_d,
        bsart      TYPE bsart,
        ekorg      TYPE ekorg,
        ekgrp      TYPE ekgrp,
        waers      TYPE waers,
        zterm      TYPE dzterm,
        inco1      TYPE inco1,
        inco2      TYPE inco2,
        vper_start TYPE char10,
        vper_end   TYPE char10,
        po_id      TYPE i,
*          item level
        txz01      TYPE txz01,
        sales      TYPE wrbtr,
        menge      TYPE menge_d,
        gr_price   TYPE wrbtr,
        meins      TYPE meins,
        werks      TYPE werks_d,
        steuc      TYPE steuc,
        sakto      TYPE saknr,
        kostl      TYPE kostl,
        mwskz      TYPE mwskz,
        orderid    TYPE aufnr,
        eindt      TYPE eindt,
*          result
        ebeln      TYPE ebeln,
        ebelp      TYPE ebelp,
        type       TYPE char1,
        message    TYPE char255,
      END OF ty_srv_row .
    TYPES:
      tt_srv_row TYPE STANDARD TABLE OF ty_srv_row WITH DEFAULT KEY .
    TYPES:
      BEGIN OF ty_srv_group,
        lifnr TYPE lifnr,
        bukrs TYPE bukrs_d,
        po_id TYPE i,
      END OF ty_srv_group .
    TYPES:
      tt_srv_group TYPE STANDARD TABLE OF ty_srv_group WITH DEFAULT KEY .

    METHODS /iwbep/if_mgw_appl_srv_runtime~create_deep_entity
        REDEFINITION .
    METHODS /iwbep/if_mgw_appl_srv_runtime~get_stream
        REDEFINITION .
    METHODS /iwbep/if_mgw_appl_srv_runtime~get_entityset
        REDEFINITION .
  PROTECTED SECTION.

    METHODS zdelvpendposet_get_entityset
        REDEFINITION .
    METHODS zpoattachmentset_get_entity
        REDEFINITION .
    METHODS zpoattachmentset_get_entityset
        REDEFINITION .
    METHODS zprovisionlogset_get_entityset
        REDEFINITION .
    METHODS zprovisiontracks_get_entityset
        REDEFINITION .
    METHODS zvendorpofollowu_get_entityset
        REDEFINITION .
    METHODS zpoattachmentset_create_entity
        REDEFINITION .
private section.

  methods LOG_SERVICE_PO
    importing
      !IV_EBELN type EBELN
      !IV_GUID type CLIKE
      !IV_EMAIL type CLIKE
      !IV_FILENAME type CLIKE
      !IS_GROUP type TY_SRV_GROUP
      !IT_ROWS type TT_SRV_ROW .
  methods ATTACH_FILE_TO_PO
    importing
      !IV_EBELN type EBELN
      !IV_FILENAME type STRING
      !IV_CONTENT type XSTRING
      !IV_DESCRIPTION type SO_OBJ_DES optional
    exporting
      !EV_DOC_ID type SOFOLENTI1-DOC_ID
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING .
  methods CREATE_SERVICE_PO
    importing
      !IS_GROUP type TY_SRV_GROUP
    exporting
      !EV_EBELN type EBELN
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
    changing
      !CT_ROWS type TT_SRV_ROW .
  methods GET_PO_ATTACHMENT_LIST
    importing
      !IV_EBELN type EBELN
    exporting
      !ET_ATTACH type TT_PO_ATTACH
      !EV_COUNT type I
      !EV_MESSAGE type STRING .
  methods PARSE_SRV_PO_EXCEL
    importing
      !IV_FILENAME type STRING
      !IV_CONTENT type XSTRING
    exporting
      !ET_ROWS type TT_SRV_ROW
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING .
  methods CHANGE_DELIVERY_DATE
    importing
      !IV_EBELN type EBELN
      !IV_EBELP type EBELP
      !IV_EINDT type EINDT
    exporting
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
      !ET_RETURN type BAPIRET2_T .
  methods UNRELEASE_PO
    importing
      !IV_EBELN type EBELN
    exporting
      !EV_LEVELS_RESET type I
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
      !ET_RETURN type BAPIRET2_T .
  methods MAIL_SEND
    importing
      !IT_ITEMS type TT_MAIL_ITEM
      !IV_MAIL_ID type AD_SMTPADR optional
    exporting
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
      !EV_SENT_COUNT type I .
  methods REVERSE_ENTRY_SHEET
    importing
      !IV_LBLNI type LBLNI
      !IV_USE_BDC type ABAP_BOOL default ABAP_FALSE
    exporting
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
      !ET_RETURN type BAPIRET2_T .
  methods STORE_FILE_ON_AL11
    importing
      !IV_EBELN type EBELN
      !IV_EBELP type EBELP
      !IV_FILENAME type STRING
      !IV_CONTENT type XSTRING
    exporting
      !EV_FILENAME type STRING
      !EV_MIMETYPE type STRING
      !EV_SUCCESS type ABAP_BOOL .
  methods CREATE_SERVICE_ENTRY_SHEET
    importing
      !IV_EBELN type EBELN
      !IV_EBELP type EBELP
      !IV_PACKNO type PACKNO
    exporting
      !EV_LBLNI type LBLNI
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
      !ET_RETURN type BAPIRET2_T .
  methods ATTACH_FILE_TO_SES
    importing
      !IV_LBLNI type LBLNI
      !IV_FILENAME type STRING
      !IV_CONTENT type XSTRING
    exporting
      !EV_DOC_ID type SOFOLENTI1-DOC_ID
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING .
  methods READ_FILE_FROM_AL11
    importing
      !IV_FILENAME type STRING
    exporting
      !EV_FILENAME type STRING
      !EV_CONTENT type XSTRING .
  methods RELEASE_PO
    importing
      !IV_EBELN type EBELN
    exporting
      !EV_LEVELS_SET type I
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING .
  methods CHANGE_PO_DELIVERY_DATE
    importing
      !IV_EBELN type EBELN
      !IV_EBELP type EBELP
      !IV_EINDT type EINDT
      !IV_RERELEASE type ABAP_BOOL
    exporting
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
      !EV_LEVELS_RESET type I
      !EV_LEVELS_SET type I .
  methods VALIDATE_SRV_PO_ROWS
    exporting
      !EV_ERROR_CNT type I
    changing
      !CT_ROWS type TT_SRV_ROW .
  methods READ_PO_ATTACHMENT
    importing
      !IV_EBELN type EBELN
      !IV_DOC_ID type SOFOLENTI1-DOC_ID
    exporting
      !EV_FILENAME type STRING
      !EV_MIMETYPE type STRING
      !EV_CONTENT type XSTRING
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING .
  methods ATTACH_SES_PDFS
    importing
      !IV_LBLNI type LBLNI
      !IV_EMAIL type AD_SMTPADR
    exporting
      !EV_SUCCESS type ABAP_BOOL
      !EV_MESSAGE type STRING
    changing
      !CT_FILES type TT_SES_PDF_ITEM .
ENDCLASS.



CLASS ZCL_ZMM_PO_FOLLOWUP_DPC_EXT IMPLEMENTATION.


  METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.

*&---------------------------------------------------------------------*
*& Deep entity: ZProvHeader -> TOPROVITEMS[]
*&
*&  Vendor branch : STORE_FILE_ON_AL11        -> writes the document
*&  Admin  branch : CREATE_SERVICE_ENTRY_SHEET -> creates the SES
*&                  READ_FILE_FROM_AL11        -> reads the document
*&                  ATTACH_FILE_TO_SES         -> GOS attachment
*&---------------------------------------------------------------------*
    TYPES: tt_srv_upl_item TYPE STANDARD TABLE OF zmm_st_srv_po_upl_itm
                                WITH DEFAULT KEY.

    TYPES: BEGIN OF ts_srv_upload.
             INCLUDE TYPE zcl_zmm_po_followup_mpc_ext=>ts_zsrvpoupload.
             TYPES: touploaditems TYPE tt_srv_upl_item.
    TYPES: END OF ts_srv_upload.

    TYPES: tt_deep_item TYPE STANDARD TABLE OF zmm_st_vend_data_itm
                             WITH DEFAULT KEY.

    TYPES: BEGIN OF ts_deep_entity.
             INCLUDE TYPE zcl_zmm_po_followup_mpc_ext=>ts_zprovheader.
             TYPES: toprovitems TYPE tt_deep_item.
    TYPES: END OF ts_deep_entity.

    CONSTANTS lc_pdf_mime TYPE string VALUE 'application/pdf'.

    DATA: ls_data       TYPE ts_deep_entity,
          ls_final      TYPE zibd_ses_pro_log,
          lt_final      TYPE TABLE OF zibd_ses_pro_log,
          lt_final_tmp  TYPE TABLE OF zibd_ses_pro_log,
          lv_bname      TYPE xubname,
          lt_mail_items TYPE tt_mail_item,
          ls_mail_item  TYPE ty_mail_item.

    io_data_provider->read_entry_data( IMPORTING es_data = ls_data ).

*    IF ls_data-toprovitems IS INITIAL.
*      RETURN.
*    ENDIF.

    IF ls_data-email IS INITIAL.
*      ls_ses_upl-message = 'Please logout and re-login to Emami Apps'.
      RETURN.
    ENDIF.
*--------------------------------------------------------------------*
* Role + SAP user of the caller
*--------------------------------------------------------------------*
    SELECT SINGLE *
      FROM zit_eapps_role
      WHERE email    = @ls_data-email
        AND app_id   = '01'
        AND app_name = 'PROV_TRACK'
        AND ( role = 'ADMIN' OR role = 'Admin' )
      INTO @DATA(ls_prov_role).

    DATA(lv_srch) = CONV ad_smtpad2( to_upper( ls_data-email ) ).

    SELECT SINGLE u~bname
      FROM usr21 AS u
      INNER JOIN adr6 AS a ON  a~addrnumber = u~addrnumber
                          AND  a~persnumber = u~persnumber
      WHERE a~smtp_srch = @lv_srch
      INTO @lv_bname.
    IF sy-subrc = 0.
      sy-uname = lv_bname.
    ELSE.
      SELECT SINGLE uname
        FROM zibd_user_map
        WHERE email = @ls_data-email
        INTO @lv_bname.
      IF sy-subrc = 0.
        sy-uname = lv_bname.
      ENDIF.
    ENDIF.

    IF sy-uname = 'WDA_AUDIT'.
      RETURN.
    ENDIF.

    CASE iv_source_name.

      WHEN 'ZProvHeader'.

*====================================================================*
* VENDOR BRANCH
*====================================================================*
        IF ls_prov_role IS INITIAL.

          SELECT a~ebeln, a~ebelp, a~eindt, a~etenr, b~packno
            FROM eket AS a
            INNER JOIN ekpo AS b
              ON  a~ebeln = b~ebeln
              AND a~ebelp = b~ebelp
            FOR ALL ENTRIES IN @ls_data-toprovitems
            WHERE a~ebeln = @ls_data-toprovitems-ebeln
              AND a~ebelp = @ls_data-toprovitems-ebelp
            INTO TABLE @DATA(lt_po_data).

          SORT lt_po_data BY ebeln ebelp etenr.
          DELETE ADJACENT DUPLICATES FROM lt_po_data COMPARING ebeln ebelp.

          LOOP AT ls_data-toprovitems ASSIGNING FIELD-SYMBOL(<lfs_provitem>).

            CLEAR ls_final.

            ls_final-lifnr  = <lfs_provitem>-lifnr.
            ls_final-ebeln  = <lfs_provitem>-ebeln.
            ls_final-ebelp  = <lfs_provitem>-ebelp.
            ls_final-eindt  = VALUE #( lt_po_data[ ebeln = <lfs_provitem>-ebeln
                                                   ebelp = <lfs_provitem>-ebelp ]-eindt  OPTIONAL ).
            ls_final-packno = VALUE #( lt_po_data[ ebeln = <lfs_provitem>-ebeln
                                                   ebelp = <lfs_provitem>-ebelp ]-packno OPTIONAL ).

            ls_final-zzinv_no  = <lfs_provitem>-zzinv_no.
            ls_final-zzinv_amt = <lfs_provitem>-zzinv_amt.
            ls_final-zinv_date = <lfs_provitem>-zinv_date.
            ls_final-delv_conf = <lfs_provitem>-delv_conf.
            ls_final-netwr = <lfs_provitem>-brtwr.

            IF <lfs_provitem>-delv_conf = 'N'.
              ls_final-revised_del_date = <lfs_provitem>-revised_del_date.
              ls_final-revised_del_by   = <lfs_provitem>-email.
              ls_final-revised_del_on   = sy-datum.
              ls_final-zstatus          = 'RD'.
              ls_final-comments         = <lfs_provitem>-comments.
            ELSE.
              ls_final-zstatus          = 'SA'.
            ENDIF.

            ls_final-admin_aprv_stat = 'P'.
            ls_final-waers           = <lfs_provitem>-waers.
            ls_final-netwr           = <lfs_provitem>-netwr.
            ls_final-email           = ls_data-email.
            ls_final-log_date        = sy-datum.
            ls_final-log_time        = sy-uzeit.

*           --- store the document ------------------------------------
            me->store_file_on_al11(
              EXPORTING iv_ebeln    = <lfs_provitem>-ebeln
                        iv_ebelp    = <lfs_provitem>-ebelp
                        iv_filename = CONV string( <lfs_provitem>-filename )
                        iv_content  = <lfs_provitem>-value
              IMPORTING ev_filename = DATA(lv_stored_name)
                        ev_mimetype = DATA(lv_stored_mime)
                        ev_success  = DATA(lv_stored_ok) ).

            IF lv_stored_ok = abap_true.
              ls_final-filename = lv_stored_name.
              ls_final-mimetype = lv_stored_mime.
            ENDIF.

            APPEND ls_final TO lt_final.

          ENDLOOP.

          IF lt_final IS NOT INITIAL.
            MODIFY zibd_ses_pro_log FROM TABLE lt_final.
            COMMIT WORK AND WAIT.
          ENDIF.

*====================================================================*
* ADMIN BRANCH
*====================================================================*
        ELSE.

          SELECT a~ebeln, a~ebelp, a~eindt, a~etenr, b~packno, c~log_date, c~log_time,
                 c~comments, c~filename, c~mimetype, c~lblni, c~revised_del_date, c~zstatus, c~netwr, c~admin_aprv_stat
            FROM eket AS a
            INNER JOIN ekpo AS b
              ON  a~ebeln = b~ebeln
              AND a~ebelp = b~ebelp
            LEFT OUTER JOIN zibd_ses_pro_log AS c
              ON  c~ebeln = b~ebeln
              AND c~ebelp = b~ebelp
            FOR ALL ENTRIES IN @ls_data-toprovitems
            WHERE b~ebeln = @ls_data-toprovitems-ebeln
              AND b~ebelp = @ls_data-toprovitems-ebelp
            INTO TABLE @DATA(lt_po_data_admin).

          SORT lt_po_data_admin BY ebeln ebelp etenr log_date DESCENDING log_time DESCENDING.
          DELETE ADJACENT DUPLICATES FROM lt_po_data_admin
                 COMPARING ebeln ebelp.

          LOOP AT ls_data-toprovitems ASSIGNING <lfs_provitem>.

            CLEAR ls_final.

            DATA(ls_adm) = VALUE #( lt_po_data_admin[ ebeln = <lfs_provitem>-ebeln
                                                      ebelp = <lfs_provitem>-ebelp ] OPTIONAL ).
            DATA(lv_action) = <lfs_provitem>-zaction.
            ls_final-lifnr            = <lfs_provitem>-lifnr.
            ls_final-ebeln            = <lfs_provitem>-ebeln.
            ls_final-ebelp            = <lfs_provitem>-ebelp.
            ls_final-eindt            = ls_adm-eindt.
            ls_final-packno           = ls_adm-packno.
            ls_final-zzinv_no         = <lfs_provitem>-zzinv_no.
            ls_final-zzinv_amt        = <lfs_provitem>-zzinv_amt.
            ls_final-zinv_date        = <lfs_provitem>-zinv_date.
            ls_final-delv_conf        = <lfs_provitem>-delv_conf.
            ls_final-netwr            = ls_adm-netwr.
            ls_final-revised_del_date = <lfs_provitem>-revised_del_date. "ls_adm-revised_del_date.
            ls_final-revised_del_by   = ls_data-email.
            ls_final-revised_del_on   = sy-datum.
            ls_final-zstatus          = ls_adm-zstatus.
            ls_final-comments         = ls_adm-comments.
            ls_final-waers            = <lfs_provitem>-waers.
            ls_final-email            = ls_data-email.
            ls_final-lblni            = ls_adm-lblni.

            IF ls_adm-admin_aprv_stat = 'A'.
              ls_final-admin_aprv_stat  = 'A'.
            ELSE.
              ls_final-admin_aprv_stat  = 'P'.
            ENDIF.

            IF <lfs_provitem>-delv_conf = 'N'.
              ls_final-revised_del_date = <lfs_provitem>-revised_del_date.
              ls_final-revised_del_by   = <lfs_provitem>-email.
              ls_final-revised_del_on   = sy-datum.
              ls_final-zstatus          = 'RD'. "ls_adm-zstatus.
              ls_final-comments         = <lfs_provitem>-comments.
            ELSE.
              ls_final-zstatus          = ls_adm-zstatus.
            ENDIF.

*           carry the stored name straight across - never rebuild it
            ls_final-filename = ls_adm-filename.
            ls_final-mimetype = COND #( WHEN ls_adm-mimetype CS '/'
                                        THEN ls_adm-mimetype
                                        ELSE lc_pdf_mime ).

            APPEND ls_final TO lt_final.
          ENDLOOP.

          APPEND LINES OF lt_final_tmp TO lt_final.

          IF lt_final IS INITIAL.
            RETURN.
          ENDIF.

          IF lv_action = 'SA' OR lv_action = 'U'. "Trigger When Finance will send for SES Creation Approval

            CLEAR lt_final.
            SELECT a~ebeln, a~ebelp, a~eindt, a~etenr, b~packno
              FROM eket AS a
              INNER JOIN ekpo AS b
                ON  a~ebeln = b~ebeln
                AND a~ebelp = b~ebelp
              FOR ALL ENTRIES IN @ls_data-toprovitems
              WHERE a~ebeln = @ls_data-toprovitems-ebeln
                AND a~ebelp = @ls_data-toprovitems-ebelp
              INTO TABLE @DATA(lt_po_data1).

            SORT lt_po_data1 BY ebeln ebelp etenr.
            DELETE ADJACENT DUPLICATES FROM lt_po_data1 COMPARING ebeln ebelp.

            LOOP AT ls_data-toprovitems ASSIGNING <lfs_provitem>.

              CLEAR: ls_final.

              ls_final-lifnr  = <lfs_provitem>-lifnr.
              ls_final-ebeln  = <lfs_provitem>-ebeln.
              ls_final-ebelp  = <lfs_provitem>-ebelp.
              ls_final-eindt  = VALUE #( lt_po_data1[ ebeln = <lfs_provitem>-ebeln
                                                     ebelp = <lfs_provitem>-ebelp ]-eindt  OPTIONAL ).
              ls_final-packno = VALUE #( lt_po_data1[ ebeln = <lfs_provitem>-ebeln
                                                     ebelp = <lfs_provitem>-ebelp ]-packno OPTIONAL ).

              ls_final-zzinv_no  = <lfs_provitem>-zzinv_no.
              ls_final-zzinv_amt = <lfs_provitem>-zzinv_amt.
              ls_final-zinv_date = <lfs_provitem>-zinv_date.
              ls_final-delv_conf = <lfs_provitem>-delv_conf.

              IF <lfs_provitem>-delv_conf = 'N'.
                ls_final-revised_del_date = <lfs_provitem>-revised_del_date.
                ls_final-revised_del_by   = <lfs_provitem>-email.
                ls_final-revised_del_on   = sy-datum.
                ls_final-zstatus          = 'RD'.
                ls_final-comments         = <lfs_provitem>-comments.
              ELSE.
                ls_final-zstatus          = 'SA'.
              ENDIF.

              ls_final-admin_aprv_stat = 'P'.
              ls_final-waers           = <lfs_provitem>-waers.
              ls_final-netwr           = <lfs_provitem>-brtwr.
              ls_final-email           = ls_data-email.
              ls_final-log_date           = sy-datum.
              ls_final-log_time           = sy-uzeit.

*           --- store the document ------------------------------------
              me->store_file_on_al11(
                EXPORTING iv_ebeln    = <lfs_provitem>-ebeln
                          iv_ebelp    = <lfs_provitem>-ebelp
                          iv_filename = CONV string( <lfs_provitem>-filename )
                          iv_content  = <lfs_provitem>-value
                IMPORTING ev_filename = DATA(lv_stored_name1)
                          ev_mimetype = DATA(lv_stored_mime1)
                          ev_success  = DATA(lv_stored_ok1) ).

              IF lv_stored_ok1 = abap_true.
                ls_final-filename = lv_stored_name1.
                ls_final-mimetype = lv_stored_mime1.
                ls_final-admin_aprv_stat = 'P'.
                ls_final-zstatus = 'SA'.
              ENDIF.

              APPEND ls_final TO lt_final.

            ENDLOOP.

            IF lt_final IS NOT INITIAL.
              MODIFY zibd_ses_pro_log FROM TABLE lt_final.
              COMMIT WORK AND WAIT.
            ENDIF.

          ENDIF.

*         --- one entry sheet per log row ---------------------------
          LOOP AT lt_final ASSIGNING FIELD-SYMBOL(<lfs_final>).

            IF lv_action = 'AS'. "Vendor already attached invoice SES will create with attachment
*           1. create the entry sheet
              me->create_service_entry_sheet(
                EXPORTING iv_ebeln   = <lfs_final>-ebeln
                          iv_ebelp   = <lfs_final>-ebelp
                          iv_packno  = <lfs_final>-packno
                IMPORTING ev_lblni   = DATA(lv_new_ses)
                          ev_success = DATA(lv_ses_ok)
                          ev_message = DATA(lv_ses_msg) ).

              IF lv_ses_ok = abap_false.
                <lfs_final>-admin_aprv_stat = 'P'.
                CONTINUE.
              ENDIF.

              <lfs_final>-lblni           = lv_new_ses.
              <lfs_final>-ses_created_by  = lv_bname.
              <lfs_final>-ses_created_on  = sy-datum.
              <lfs_final>-admin_aprv_stat = 'A'.
              <lfs_final>-log_date = sy-datum.
              <lfs_final>-log_time = sy-uzeit.
              <lfs_final>-zstatus         = 'AS'.

*           2. read the document from the application server
              IF <lfs_final>-filename IS INITIAL.
                CONTINUE.                    "nothing to attach
              ENDIF.

              me->read_file_from_al11(
                EXPORTING iv_filename = CONV string( <lfs_final>-filename )
                IMPORTING ev_filename = DATA(lv_real_name)
                          ev_content  = DATA(lv_file_x) ).

              IF lv_file_x IS INITIAL.
                CONTINUE.                    "SES stays created
              ENDIF.

*           3. attach it to the entry sheet
              me->attach_file_to_ses(
                EXPORTING iv_lblni    = CONV essr-lblni( lv_new_ses )
                          iv_filename = lv_real_name
                          iv_content  = lv_file_x
                IMPORTING ev_success  = DATA(lv_att_ok)
                          ev_message  = DATA(lv_att_msg) ).
            ENDIF.

            IF lv_action = 'CA'. "create attachment from Admin after creation SES
*              me->read_file_from_al11(
*                EXPORTING iv_filename = CONV string( <lfs_final>-filename )
*                IMPORTING ev_filename = DATA(lv_real_name1)
*                          ev_content  = DATA(lv_file_x1) ).
*
*              IF lv_file_x1 IS INITIAL.
*                CONTINUE.                    "SES stays created
*              ENDIF.
*
**           3. attach it to the entry sheet
*              me->attach_file_to_ses(
*                EXPORTING iv_lblni    = CONV essr-lblni( <lfs_final>-lblni )
*                          iv_filename = lv_real_name1
*                          iv_content  = lv_file_x1
*                IMPORTING ev_success  = DATA(lv_att_ok1)
*                          ev_message  = DATA(lv_att_msg1) ).
            ENDIF.

            IF lv_action = 'RS'. "Reverse Service Entry Sheet
              me->reverse_entry_sheet(
                EXPORTING
                  iv_lblni   = <lfs_final>-lblni                 " Entry Sheet Number
                  iv_use_bdc = abap_true
               IMPORTING
                 ev_success = DATA(lv_rses_suc)
                 ev_message = DATA(lv_rses_msg)
                 et_return  = DATA(lt_rses_ret)                 " Return table
              ).

              <lfs_final>-log_date = sy-datum.
              <lfs_final>-log_time = sy-uzeit.
              <lfs_final>-zstatus = 'RS'.

            ENDIF.

            IF lv_action = 'S'. "Attachment save
*           --- store the document ------------------------------------
              me->store_file_on_al11(
                EXPORTING iv_ebeln    = <lfs_provitem>-ebeln
                          iv_ebelp    = <lfs_provitem>-ebelp
                          iv_filename = CONV string( <lfs_provitem>-filename )
                          iv_content  = <lfs_provitem>-value
                IMPORTING ev_filename = DATA(lv_stored_name2)
                          ev_mimetype = DATA(lv_stored_mime2)
                          ev_success  = DATA(lv_stored_ok2) ).
              <lfs_final>-filename = lv_stored_name2.
              <lfs_final>-mimetype = lv_stored_mime2.
              <lfs_final>-log_date = sy-datum.
              <lfs_final>-log_time = sy-uzeit.

              IF <lfs_final>-lblni IS NOT INITIAL.

                me->read_file_from_al11(
                  EXPORTING iv_filename = CONV string( <lfs_final>-filename )
                  IMPORTING ev_filename = DATA(lv_real_name1)
                            ev_content  = DATA(lv_file_x1) ).

                IF lv_file_x1 IS INITIAL.
                  CONTINUE.                    "SES stays created
                ENDIF.

                me->attach_file_to_ses(
                  EXPORTING iv_lblni    = CONV essr-lblni( <lfs_final>-lblni )
                            iv_filename = lv_real_name1
                            iv_content  = lv_file_x1
                  IMPORTING ev_success  = DATA(lv_att_ok1)
                            ev_message  = DATA(lv_att_msg1) ).

              ENDIF.

            ENDIF.

            IF lv_action = 'RD'.

              me->change_po_delivery_date(
                EXPORTING iv_ebeln        = <lfs_final>-ebeln
                          iv_ebelp        = <lfs_final>-ebelp
                          iv_eindt        = <lfs_final>-revised_del_date
                          iv_rerelease    = abap_true
                IMPORTING ev_success      = DATA(lv_dd_ok)
                          ev_message      = DATA(lv_dd_msg)
                          ev_levels_reset = DATA(lv_lvl_reset)
                          ev_levels_set   = DATA(lv_lvl_set) ).

              IF lv_dd_ok = abap_true.
                <lfs_final>-eindt           = <lfs_final>-revised_del_date.
                <lfs_final>-admin_aprv_stat = 'A'.
                <lfs_final>-zstatus         = 'RD'.   "delivery date changed
              ELSE.
                <lfs_final>-admin_aprv_stat = 'P'.
              ENDIF.

              <lfs_final>-log_date = sy-datum.
              <lfs_final>-log_time = sy-uzeit.
              "no entry sheet for this action
            ENDIF.



            ls_mail_item-lblni     = lv_new_ses.
            IF ls_mail_item-lblni IS INITIAL.
              ls_mail_item-lblni = <lfs_final>-lblni.
            ENDIF.
            ls_mail_item-ebeln     = <lfs_final>-ebeln.
            ls_mail_item-ebelp     = <lfs_final>-ebelp.
            ls_mail_item-lifnr     = <lfs_final>-lifnr.
            ls_mail_item-zzinv_no  = <lfs_final>-zzinv_no.
            ls_mail_item-zinv_date = <lfs_final>-zinv_date.
            ls_mail_item-zzinv_amt = <lfs_final>-zzinv_amt.
            APPEND ls_mail_item TO lt_mail_items.

            IF lv_action = 'MS'.
              me->mail_send(
                EXPORTING it_items      = lt_mail_items
                IMPORTING ev_success    = DATA(lv_mail_ok)
                          ev_message    = DATA(lv_mail_msg)
                          ev_sent_count = DATA(lv_mail_cnt) ).
              IF lv_mail_ok = abap_true.
                <lfs_final>-log_date = sy-datum.
                <lfs_final>-log_time = sy-uzeit.
                <lfs_final>-zstatus = 'MS'.
              ENDIF.
            ENDIF.

          ENDLOOP.

          IF lt_final IS NOT INITIAL.
            MODIFY zibd_ses_pro_log FROM TABLE lt_final.
            COMMIT WORK AND WAIT.
          ENDIF.

        ENDIF.

        me->copy_data_to_ref(
          EXPORTING
            is_data = ls_data
          CHANGING
            cr_data = er_deep_entity ).

      WHEN 'ZSrvPOUpload'.
        TYPES: BEGIN OF ty_error,
                 po_id TYPE int3,
               END OF ty_error.

        DATA: ls_upl      TYPE ts_srv_upload,
              lt_rows     TYPE tt_srv_row,
              lt_groups   TYPE tt_srv_group,
              ls_grp      TYPE ty_srv_group,
              lt_error_id TYPE TABLE OF ty_error,
              ls_error_id TYPE ty_error.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_upl ).

*       --- 1. parse ---------------------------------------------------
        me->parse_srv_po_excel(
          EXPORTING iv_filename = CONV string( ls_upl-filename )
                    iv_content  = ls_upl-value
          IMPORTING et_rows     = lt_rows
                    ev_success  = DATA(lv_parse_ok)
                    ev_message  = DATA(lv_parse_msg) ).

        IF lv_parse_ok = abap_false.
          ls_upl-status  = 'E'.
          ls_upl-message = lv_parse_msg.
          CLEAR ls_upl-value.

          me->copy_data_to_ref( EXPORTING is_data = ls_upl
                                CHANGING  cr_data = er_deep_entity ).
          RETURN.
        ENDIF.

*       --- 2. validate ------------------------------------------------
        me->validate_srv_po_rows(
          IMPORTING
            ev_error_cnt = DATA(lv_err_cnt)
          CHANGING
            ct_rows      = lt_rows
        ).
*        me->validate_srv_po_rows(
*          CHANGING  ct_rows      = lt_rows
*          importing ev_error_cnt = lv_err_cnt ).

*       --- Collect PO_ID with errors --------------------
        LOOP AT lt_rows INTO DATA(ls_row) WHERE type = 'E'.
          CLEAR ls_error_id.
          ls_error_id-po_id = ls_row-po_id.
          APPEND ls_error_id TO lt_error_id.
        ENDLOOP.

*       --- 3. group: vendor + company code + PO_ID --------------------
        LOOP AT lt_rows INTO DATA(ls_r) WHERE type <> 'E'.
          IF NOT line_exists( lt_error_id[ po_id = ls_r-po_id ] ).
            CLEAR ls_grp.
            ls_grp-lifnr = ls_r-lifnr.
            ls_grp-bukrs = ls_r-bukrs.
            ls_grp-po_id = ls_r-po_id.
            APPEND ls_grp TO lt_groups.
          ENDIF.
        ENDLOOP.

        SORT lt_groups BY lifnr bukrs po_id.
        DELETE ADJACENT DUPLICATES FROM lt_groups COMPARING lifnr bukrs po_id.

*       --- 4. one purchase order per group ----------------------------
        LOOP AT lt_groups INTO ls_grp.

          me->create_service_po(
            EXPORTING
              is_group   = ls_grp
            IMPORTING
              ev_ebeln   = DATA(lv_new_po)
              ev_success = DATA(lv_po_ok)
              ev_message = DATA(lv_po_msg)
            CHANGING
              ct_rows    = lt_rows ).

*         one log row per PO created from the app (ZSRVPO_LOG)
          IF lv_po_ok = abap_true AND lv_new_po IS NOT INITIAL.
            me->log_service_po(
              iv_ebeln    = lv_new_po
              iv_guid     = ls_upl-guid
              iv_email    = ls_upl-email
              iv_filename = ls_upl-filename
              is_group    = ls_grp
              it_rows     = lt_rows ).
          ENDIF.

        ENDLOOP.

*       --- 5. response ------------------------------------------------
        CLEAR ls_upl-touploaditems.

        SELECT lifnr,
               name1
          FROM lfa1
          FOR ALL ENTRIES IN @lt_rows
          WHERE lifnr = @lt_rows-lifnr
          INTO TABLE @DATA(lt_vend_name).

        LOOP AT lt_rows INTO ls_r.
          APPEND INITIAL LINE TO ls_upl-touploaditems
                 ASSIGNING FIELD-SYMBOL(<lfs_res>).

          <lfs_res>-guid    = ls_upl-guid.
          <lfs_res>-rowno   = ls_r-rowno.
          <lfs_res>-lifnr   = ls_r-lifnr.
          <lfs_res>-bukrs   = ls_r-bukrs.
          <lfs_res>-poid    = ls_r-po_id.
          <lfs_res>-txz01   = ls_r-txz01.
          <lfs_res>-menge   = ls_r-menge.
          <lfs_res>-grprice = ls_r-gr_price.
          <lfs_res>-werks   = ls_r-werks.
          <lfs_res>-sakto   = ls_r-sakto.
          <lfs_res>-kostl   = ls_r-kostl.
          <lfs_res>-ebeln   = ls_r-ebeln.
          <lfs_res>-ebelp   = ls_r-ebelp.
          <lfs_res>-type    = ls_r-type.
          <lfs_res>-message = ls_r-message.
          <lfs_res>-ekorg = ls_r-ekorg.
          <lfs_res>-ekgrp = ls_r-ekgrp.
          <lfs_res>-waers = ls_r-waers.
          <lfs_res>-orderid = ls_r-orderid.
          <lfs_res>-name1 = VALUE #( lt_vend_name[ lifnr = ls_r-lifnr ]-name1 OPTIONAL ).
        ENDLOOP.

        ls_upl-totalrows  = lines( lt_rows ).
        ls_upl-errorcnt   = REDUCE i( INIT x = 0 FOR ls IN lt_rows
                                      NEXT x = COND #( WHEN ls-type = 'E'
                                                       THEN x + 1 ELSE x ) ).
        ls_upl-successcnt = ls_upl-totalrows - ls_upl-errorcnt.

        IF ls_upl-errorcnt = 0.
          ls_upl-status  = 'S'.
          ls_upl-message = |{ ls_upl-successcnt } row(s) posted successfully|.
        ELSEIF ls_upl-successcnt = 0.
          ls_upl-status  = 'E'.
          ls_upl-message = |All { ls_upl-errorcnt } row(s) failed|.
        ELSE.
          ls_upl-status  = 'P'.
          ls_upl-message = |{ ls_upl-successcnt } posted, { ls_upl-errorcnt } failed|.
        ENDIF.

        CLEAR ls_upl-value.                "never echo the file back

        me->copy_data_to_ref( EXPORTING is_data = ls_upl
                              CHANGING  cr_data = er_deep_entity ).

      WHEN 'ZPOAttachment'.

        DATA ls_att_req TYPE zcl_zmm_po_followup_mpc_ext=>ts_zpoattachment.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_att_req ).

        me->attach_file_to_po(
          EXPORTING iv_ebeln       = ls_att_req-ebeln
                    iv_filename    = CONV string( ls_att_req-quot_filename )
                    iv_content     = ls_att_req-quot_value
                    iv_description = CONV so_obj_des( ls_att_req-description )
          IMPORTING ev_doc_id      = DATA(lv_doc_id)
                    ev_success     = DATA(lv_att_ok_q)
                    ev_message     = DATA(lv_att_msg_q) ).

*        ls_att_req-type    = COND #( WHEN lv_att_ok_q = abap_true THEN 'S' ELSE 'E' ).
*        ls_att_req-message = lv_att_msg_q.
*        CLEAR ls_att_req-value.            "never echo the file back

        me->copy_data_to_ref( EXPORTING is_data = ls_att_req
                              CHANGING  cr_data = er_deep_entity ).
      WHEN 'ZSESPDFUpload'.

        TYPES: BEGIN OF ts_ses_pdf_upload.
                 INCLUDE TYPE zcl_zmm_po_followup_mpc_ext=>ts_zsespdfupload.
                 TYPES: tofiles TYPE tt_ses_pdf_item.
        TYPES: END OF ts_ses_pdf_upload.

        DATA: ls_ses_upl TYPE ts_ses_pdf_upload,
              lv_lblni   TYPE essr-lblni,
              lv_email   TYPE ad_smtpadr,
              lv_pdf_ok  TYPE abap_bool,
              lv_pdf_msg TYPE string,
              lv_ok_cnt  TYPE i.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_ses_upl ).

        lv_lblni = ls_ses_upl-lblni.
        lv_email = ls_ses_upl-email.

        me->attach_ses_pdfs(
          EXPORTING
            iv_lblni   = lv_lblni
            iv_email   = lv_email
          IMPORTING
            ev_success = lv_pdf_ok
            ev_message = lv_pdf_msg
          CHANGING
            ct_files   = ls_ses_upl-tofiles ).

        LOOP AT ls_ses_upl-tofiles ASSIGNING FIELD-SYMBOL(<ls_pdf_chk>)
             WHERE status = 'S'.
          lv_ok_cnt = lv_ok_cnt + 1.
        ENDLOOP.

        ls_ses_upl-totalrows  = lines( ls_ses_upl-tofiles ).
        ls_ses_upl-successcnt = lv_ok_cnt.
        ls_ses_upl-errorcnt   = ls_ses_upl-totalrows - lv_ok_cnt.
        ls_ses_upl-status     = COND #( WHEN lv_pdf_ok = abap_true THEN 'S' ELSE 'E' ).
        ls_ses_upl-message    = lv_pdf_msg.

        ls_ses_upl-totalrows  = lines( ls_ses_upl-tofiles ).
        ls_ses_upl-successcnt = lv_ok_cnt.
        ls_ses_upl-errorcnt   = ls_ses_upl-totalrows - lv_ok_cnt.

        IF ls_ses_upl-totalrows = 0 OR lv_ok_cnt = 0.
          ls_ses_upl-status = 'E'.
        ELSEIF lv_ok_cnt = ls_ses_upl-totalrows.
          ls_ses_upl-status = 'S'.
        ELSE.
          ls_ses_upl-status = 'P'.
        ENDIF.

        ls_ses_upl-message = lv_pdf_msg.

        me->copy_data_to_ref( EXPORTING is_data = ls_ses_upl
                              CHANGING  cr_data = er_deep_entity ).

    ENDCASE.

*    me->copy_data_to_ref(
*      EXPORTING
*        is_data = ls_data
*      CHANGING
*        cr_data = er_deep_entity ).






**  METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.
**
***&---------------------------------------------------------------------*
***& Deep entity: ZProvHeader -> TOPROVITEMS[]
***&
***&  Vendor branch (no admin role) : writes the uploaded document to the
***&                                  application server and logs the item
***&  Admin  branch                 : creates the service entry sheet and
***&                                  attaches the AL11 document to it
***&
***& NOTE ON <LFS_PROVITEM>-VALUE
***&   The OData property is Edm.Binary, so the Gateway framework has
***&   ALREADY base64-decoded it. The raw bytes are in the field.
***&   Decoding it a second time produced the corrupted files seen on
***&   AL11 (first four bytes DB9E74E3 = base64 of the text "25504446",
***&   i.e. the hex representation of "%PDF"). Assign it directly.
***&
***& NOTE ON THE FILE NAME
***&   The name in ZIBD_SES_PRO_LOG-FILENAME is used AS STORED - it is
***&   never rebuilt from EBELN/EBELP here. Rebuilding it is what made
***&   the SES attachment and the front end disagree: one resolved
***&   "..._ARTWORK", the other "..._ARTWORK.pdf". Legacy rows are
***&   covered by trying the stored name first, then the same name with
***&   .pdf added or removed - exactly as GET_ENTITYSET does.
***&---------------------------------------------------------------------*
**
**    TYPES: tt_deep_item TYPE STANDARD TABLE OF zmm_st_vend_data_itm
**                             WITH DEFAULT KEY.
**
**    TYPES: BEGIN OF ts_deep_entity.
**             INCLUDE TYPE zcl_zmm_po_followup_mpc_ext=>ts_zprovheader.
**             TYPES: toprovitems TYPE tt_deep_item.
**    TYPES: END OF ts_deep_entity.
**
***--------------------------------------------------------------------*
*** Constants
***--------------------------------------------------------------------*
**    CONSTANTS: lc_dir       TYPE string     VALUE '/sftproot/testdir/',
**               lc_pdf_mime  TYPE string     VALUE 'application/pdf',
**               lc_bo_ses    TYPE swo_objtyp VALUE 'BUS2091',
**               lc_pdf_magic TYPE xstring    VALUE '25504446',   "%PDF
**               lc_allowed   TYPE string
**                 VALUE 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-'.
**
***--------------------------------------------------------------------*
*** Data
***--------------------------------------------------------------------*
**    DATA: ls_data      TYPE ts_deep_entity,
**          ls_final     TYPE zibd_ses_pro_log,
**          lt_final     TYPE TABLE OF zibd_ses_pro_log,
**          lt_final_tmp TYPE TABLE OF zibd_ses_pro_log.
**
**    DATA: gs_header       TYPE bapiessrc,
**          gv_entrysheet   TYPE bapiessr-sheet_no,
**          gv_no_commit    TYPE bapiflag-bapiflag,
**          gt_return       TYPE STANDARD TABLE OF bapiret2,
**          gt_services     TYPE STANDARD TABLE OF bapiesllc,
**          gs_services     TYPE bapiesllc,
**          gt_accassign    TYPE STANDARD TABLE OF bapiesknc,
**          gt_srvaccvalues TYPE STANDARD TABLE OF bapiesklc,
**          gv_has_error    TYPE abap_bool,
**          gt_esll         TYPE STANDARD TABLE OF esll,
**          gs_esll         TYPE esll,
**          gt_esll_final   TYPE STANDARD TABLE OF esll.
**
***   --- write side (vendor branch) ---
**    DATA: lv_xcontent TYPE xstring,
**          lv_filename TYPE string,
**          lv_fullpath TYPE string,
**          lv_clean    TYPE string,
**          lv_char     TYPE c LENGTH 1,
**          lv_i        TYPE i,
**          lv_ext      TYPE string,
**          lv_base     TYPE string,
**          lv_msg      TYPE string.
**
***   --- read / attach side (admin branch) ---
**    DATA: lv_att_stored TYPE string,
**          lv_att_fname  TYPE string,
**          lv_att_try    TYPE string,
**          lt_att_try    TYPE STANDARD TABLE OF string WITH EMPTY KEY,
**          lv_att_cut    TYPE i,
**          lv_att_path   TYPE string,
**          lv_att_descr  TYPE so_obj_des,
**          lv_att_x      TYPE xstring,
**          lv_att_chunk  TYPE xstring,
**          lv_att_len    TYPE i,
**          lv_att_subrc  TYPE sy-subrc,
**          lv_att_size   TYPE i,
**          lv_att_msg    TYPE string,
**          lv_lblni_att  TYPE essr-lblni,
**          lv_folder_id  TYPE soobjinfi1-object_id,
**          lv_doc_type   TYPE soodk-objtp,
**          lt_solix      TYPE solix_tab,
**          lt_objhead    TYPE STANDARD TABLE OF solisti1
**                             WITH NON-UNIQUE DEFAULT KEY,
**          ls_docdata    TYPE sodocchgi1,
**          ls_docinfo    TYPE sofolenti1,
**          ls_root       TYPE soodk,
**          ls_lpor_ses   TYPE sibflporb,
**          ls_lpor_doc   TYPE sibflporb,
**          lv_bname      TYPE xubname.
**
***--------------------------------------------------------------------*
*** Read the payload
***--------------------------------------------------------------------*
**    io_data_provider->read_entry_data( IMPORTING es_data = ls_data ).
**
**    IF ls_data-toprovitems IS INITIAL.
**      RETURN.
**    ENDIF.
**
***--------------------------------------------------------------------*
*** Role + SAP user of the caller
***--------------------------------------------------------------------*
**    SELECT SINGLE *
**      FROM zit_eapps_role
**      WHERE email    = @ls_data-email
**        AND app_id   = '01'
**        AND app_name = 'PROV_TRACK'
**        AND ( role = 'ADMIN' OR role = 'Admin' )
**      INTO @DATA(ls_prov_role).
**
**    DATA(lv_srch) = CONV ad_smtpad2( to_upper( ls_data-email ) ).
**
**    SELECT SINGLE u~bname
**      FROM usr21 AS u
**      INNER JOIN adr6 AS a ON  a~addrnumber = u~addrnumber
**                          AND  a~persnumber = u~persnumber
**      WHERE a~smtp_srch = @lv_srch
**      INTO @lv_bname.
**    IF sy-subrc = 0.
**      sy-uname = lv_bname.
**    ENDIF.
**
**    CASE iv_source_name.
**
**      WHEN 'ZProvHeader'.
**
***====================================================================*
*** VENDOR BRANCH - store the uploaded document on the application
***                 server and write the log record
***====================================================================*
**        IF ls_prov_role IS INITIAL.
**
**          SELECT a~ebeln,
**                 a~ebelp,
**                 a~eindt,
**                 a~etenr,
**                 b~packno
**            FROM eket AS a
**            INNER JOIN ekpo AS b
**              ON  a~ebeln = b~ebeln
**              AND a~ebelp = b~ebelp
**            FOR ALL ENTRIES IN @ls_data-toprovitems
**            WHERE a~ebeln = @ls_data-toprovitems-ebeln
**              AND a~ebelp = @ls_data-toprovitems-ebelp
**            INTO TABLE @DATA(lt_po_data).
**
***         EKET can have several schedule lines - keep the earliest
**          SORT lt_po_data BY ebeln ebelp etenr.
**          DELETE ADJACENT DUPLICATES FROM lt_po_data COMPARING ebeln ebelp.
**
**          LOOP AT ls_data-toprovitems ASSIGNING FIELD-SYMBOL(<lfs_provitem>).
**
**            CLEAR: ls_final, lv_xcontent, lv_filename, lv_fullpath,
**                   lv_clean, lv_ext, lv_base, lv_msg.
**
**            ls_final-lifnr  = <lfs_provitem>-lifnr.
**            ls_final-ebeln  = <lfs_provitem>-ebeln.
**            ls_final-ebelp  = <lfs_provitem>-ebelp.
**            ls_final-eindt  = VALUE #( lt_po_data[ ebeln = <lfs_provitem>-ebeln
**                                                   ebelp = <lfs_provitem>-ebelp ]-eindt  OPTIONAL ).
**            ls_final-packno = VALUE #( lt_po_data[ ebeln = <lfs_provitem>-ebeln
**                                                   ebelp = <lfs_provitem>-ebelp ]-packno OPTIONAL ).
**
**            ls_final-zzinv_no  = <lfs_provitem>-zzinv_no.
**            ls_final-zzinv_amt = <lfs_provitem>-zzinv_amt.
**            ls_final-zinv_date = <lfs_provitem>-zinv_date.
**            ls_final-delv_conf = <lfs_provitem>-delv_conf.
**
**            IF <lfs_provitem>-delv_conf = 'N'.
**              ls_final-revised_del_date = <lfs_provitem>-revised_del_date.
**              ls_final-revised_del_by   = <lfs_provitem>-email.
**              ls_final-revised_del_on   = sy-datum.
**              ls_final-zstatus          = 'RD'.
**              ls_final-comments         = <lfs_provitem>-comments.
**            ELSE.
**              ls_final-zstatus          = 'SA'.
**            ENDIF.
**
**            ls_final-admin_aprv_stat = 'P'.
**            ls_final-waers           = <lfs_provitem>-waers.
**            ls_final-netwr           = <lfs_provitem>-netwr.
**            ls_final-email           = ls_data-email.
**
***--------------------------------------------------------------------*
***           Attachment handling
***--------------------------------------------------------------------*
**            IF <lfs_provitem>-value    IS NOT INITIAL
**           AND <lfs_provitem>-filename IS NOT INITIAL.
**
***             VALUE is Edm.Binary -> already decoded by Gateway.
***             Do NOT run it through a base64 decoder again.
**              lv_xcontent = <lfs_provitem>-value.
**
***             refuse anything that is not actually a PDF
**              IF xstrlen( lv_xcontent ) > 4
**             AND lv_xcontent(4) <> lc_pdf_magic.
**                CLEAR lv_xcontent.
**              ENDIF.
**
**              IF lv_xcontent IS NOT INITIAL.
**
***               --- split the original name into base + extension ----
**                lv_base = <lfs_provitem>-filename.
**                CLEAR lv_ext.
**
**                IF lv_base CS '.'.
**                  SPLIT lv_base AT '.' INTO TABLE DATA(lt_part).
**                  READ TABLE lt_part INTO lv_ext INDEX lines( lt_part ).
**                  DATA(lv_cut) = strlen( lv_base ) - strlen( lv_ext ) - 1.
**                  IF lv_cut > 0.
**                    lv_base = lv_base(lv_cut).
**                  ENDIF.
**                ENDIF.
**
***               --- EBELN _ EBELP _ basename --------------------------
**                lv_filename = |{ <lfs_provitem>-ebeln }_{ <lfs_provitem>-ebelp }_{ lv_base }|.
**
***               --- strip anything that could break the path ----------
**                CLEAR lv_clean.
**                DO strlen( lv_filename ) TIMES.
**                  lv_i    = sy-index - 1.
**                  lv_char = lv_filename+lv_i(1).
**                  IF lv_char CA lc_allowed.
**                    CONCATENATE lv_clean lv_char INTO lv_clean.
**                  ELSE.
**                    CONCATENATE lv_clean '_' INTO lv_clean.
**                  ENDIF.
**                ENDDO.
**                lv_filename = lv_clean.
**
***               --- put the extension back ----------------------------
**                IF lv_ext IS NOT INITIAL.
**                  lv_filename = |{ lv_filename }.{ to_lower( lv_ext ) }|.
**                ELSE.
**                  lv_filename = |{ lv_filename }.pdf|.
**                ENDIF.
**
**                lv_fullpath = |{ lc_dir }{ lv_filename }|.
**
***               --- write to the application server -------------------
**                OPEN DATASET lv_fullpath FOR OUTPUT IN BINARY MODE
**                                         MESSAGE lv_msg.
**                IF sy-subrc = 0.
**                  TRANSFER lv_xcontent TO lv_fullpath.
**                  CLOSE DATASET lv_fullpath.
**
***                 store EXACTLY the name that was written to disk
**                  ls_final-filename = lv_filename.
**                  ls_final-mimetype = lc_pdf_mime.
**                ENDIF.
**
**              ENDIF.
**            ENDIF.
**
**            APPEND ls_final TO lt_final.
**
**          ENDLOOP.
**
**          IF lt_final IS NOT INITIAL.
**            MODIFY zibd_ses_pro_log FROM TABLE lt_final.
**            COMMIT WORK AND WAIT.
**          ENDIF.
**
***====================================================================*
*** ADMIN BRANCH - create the service entry sheet and attach the
***                document that is already on the application server
***====================================================================*
**        ELSE.
**
**          SELECT a~ebeln,
**                 a~ebelp,
**                 a~eindt,
**                 a~etenr,
**                 b~packno,
**                 c~comments,
**                 c~filename,
**                 c~mimetype
**            FROM eket AS a
**            INNER JOIN ekpo AS b
**              ON  a~ebeln = b~ebeln
**              AND a~ebelp = b~ebelp
**            INNER JOIN zibd_ses_pro_log AS c
**              ON  c~ebeln = b~ebeln
**              AND c~ebelp = b~ebelp
**            FOR ALL ENTRIES IN @ls_data-toprovitems
**            WHERE b~ebeln = @ls_data-toprovitems-ebeln
**              AND b~ebelp = @ls_data-toprovitems-ebelp
**            INTO TABLE @DATA(lt_po_data_admin).
**
**          SORT lt_po_data_admin BY ebeln ebelp etenr.
**          DELETE ADJACENT DUPLICATES FROM lt_po_data_admin
**                 COMPARING ebeln ebelp.
**
**          LOOP AT ls_data-toprovitems ASSIGNING <lfs_provitem>.
**
**            CLEAR ls_final.
**
**            DATA(ls_adm) = VALUE #( lt_po_data_admin[ ebeln = <lfs_provitem>-ebeln
**                                                      ebelp = <lfs_provitem>-ebelp ] OPTIONAL ).
**
**            ls_final-lifnr            = <lfs_provitem>-lifnr.
**            ls_final-ebeln            = <lfs_provitem>-ebeln.
**            ls_final-ebelp            = <lfs_provitem>-ebelp.
**            ls_final-eindt            = ls_adm-eindt.
**            ls_final-packno           = ls_adm-packno.
**            ls_final-zzinv_no         = <lfs_provitem>-zzinv_no.
**            ls_final-zzinv_amt        = <lfs_provitem>-zzinv_amt.
**            ls_final-zinv_date        = <lfs_provitem>-zinv_date.
**            ls_final-delv_conf        = <lfs_provitem>-delv_conf.
**            ls_final-revised_del_date = <lfs_provitem>-eindt.
**            ls_final-revised_del_by   = <lfs_provitem>-email.
**            ls_final-revised_del_on   = sy-datum.
**            ls_final-waers            = <lfs_provitem>-waers.
**            ls_final-email            = ls_data-email.
**            ls_final-comments         = ls_adm-comments.
**
***           carry the stored name straight across - never rebuild it
**            ls_final-filename         = ls_adm-filename.
**            ls_final-mimetype         = COND #( WHEN ls_adm-mimetype CS '/'
**                                                THEN ls_adm-mimetype
**                                                ELSE lc_pdf_mime ).
**
**            APPEND ls_final TO lt_final.
**          ENDLOOP.
**
**          APPEND LINES OF lt_final_tmp TO lt_final.
**
**          IF lt_final IS INITIAL.
**            RETURN.
**          ENDIF.
**
**          SELECT * FROM esll
**            FOR ALL ENTRIES IN @lt_final
**            WHERE packno = @lt_final-packno
**            INTO TABLE @gt_esll.
**
**          IF gt_esll IS NOT INITIAL.
**            SELECT * FROM esll
**              FOR ALL ENTRIES IN @gt_esll
**              WHERE packno = @gt_esll-sub_packno
**              INTO TABLE @gt_esll_final.
**          ENDIF.
**
***--------------------------------------------------------------------*
***         One entry sheet per log row
***--------------------------------------------------------------------*
**          LOOP AT lt_final ASSIGNING FIELD-SYMBOL(<lfs_final>).
**
***           every BAPI work area is reset for every item
**            CLEAR: gs_header, gs_services, gs_esll,
**                   gt_services, gt_accassign, gt_srvaccvalues,
**                   gt_return, gv_entrysheet, gv_has_error.
**
**            READ TABLE gt_esll INTO DATA(gs_esll_tmp)
**                 WITH KEY packno = <lfs_final>-packno.
**            IF sy-subrc <> 0.
**              CONTINUE.                    "no service package
**            ENDIF.
**
**            READ TABLE gt_esll_final INTO gs_esll
**                 WITH KEY packno = gs_esll_tmp-sub_packno.
**            IF sy-subrc <> 0.
**              CONTINUE.                    "no service line
**            ENDIF.
**
***           --- header -------------------------------------------------
**            gs_header-short_text = 'SES created via BAPI'.
**            gs_header-po_number  = <lfs_final>-ebeln.
**            gs_header-po_item    = <lfs_final>-ebelp.
**            gs_header-post_date  = sy-datum.
**            gs_header-doc_date   = sy-datum.
**            gs_header-acceptance = 'X'.
**            gs_header-pckg_no    = <lfs_final>-packno.
**
***           --- outline line -------------------------------------------
**            CLEAR gs_services.
**            gs_services-pckg_no    = <lfs_final>-packno.
**            gs_services-line_no    = '0000000001'.
**            gs_services-outl_level = '0'.
**            gs_services-outl_ind   = 'X'.
**            gs_services-subpckg_no = gs_esll-packno.
**            gs_services-short_text = 'SES Outline'.
**            APPEND gs_services TO gt_services.
**
***           --- service line -------------------------------------------
**            CLEAR gs_services.
**            gs_services-pckg_no    = gs_esll-packno.
**            gs_services-line_no    = gs_esll-introw.
**            gs_services-ext_line   = gs_esll-extrow.
**            gs_services-service    = gs_esll-srvpos.
**            gs_services-quantity   = gs_esll-menge.
**            gs_services-base_uom   = gs_esll-meins.
**            gs_services-gr_price   = gs_esll-tbtwr.
**            gs_services-short_text = gs_esll-ktext1.
**            gs_services-pln_pckg   = gs_esll_tmp-sub_packno.
**            gs_services-pln_line   = gs_esll-introw.
**            APPEND gs_services TO gt_services.
**
**            gv_no_commit = space.
**
**            CALL FUNCTION 'BAPI_ENTRYSHEET_CREATE'
**              EXPORTING
**                entrysheetheader            = gs_header
**                no_commit                   = gv_no_commit
**              IMPORTING
**                entrysheet                  = gv_entrysheet
**              TABLES
**                entrysheetaccountassignment = gt_accassign
**                entrysheetservices          = gt_services
**                entrysheetsrvaccassvalues   = gt_srvaccvalues
**                return                      = gt_return.
**
**            IF line_exists( gt_return[ type = 'E' ] ) OR
**               line_exists( gt_return[ type = 'A' ] ).
**              gv_has_error = abap_true.
**            ENDIF.
**
**            IF gv_has_error = abap_true OR gv_entrysheet IS INITIAL.
**              CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
**              <lfs_final>-admin_aprv_stat = 'P'.
**              CONTINUE.
**            ENDIF.
**
**            CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
**              EXPORTING
**                wait = 'X'.
**
**            <lfs_final>-lblni           = gv_entrysheet.
**            <lfs_final>-ses_created_by  = lv_bname.
**            <lfs_final>-ses_created_on  = sy-datum.
**            <lfs_final>-admin_aprv_stat = 'A'.
**            <lfs_final>-zstatus         = 'AS'.
**
***====================================================================*
***           Attach the AL11 document to the new entry sheet
***           The stored name is used AS IS. Legacy rows are covered by
***           also trying the same name with .pdf added or removed.
***====================================================================*
**            CLEAR: lv_att_stored, lv_att_fname, lv_att_try, lt_att_try,
**                   lv_att_cut, lv_att_path, lv_att_x, lv_att_size,
**                   lv_att_descr, lv_att_msg, lt_solix, lt_objhead,
**                   ls_docdata, ls_docinfo, ls_root,
**                   lv_folder_id, lv_doc_type,
**                   ls_lpor_ses, ls_lpor_doc.
**
**            IF <lfs_final>-filename IS INITIAL.
**              CONTINUE.                     "nothing to attach
**            ENDIF.
**
**            lv_att_stored = <lfs_final>-filename.
**
***           a stored name must never contain a path
**            IF lv_att_stored CS '/' OR lv_att_stored CS '\'
**                                    OR lv_att_stored CS '..'.
**              CONTINUE.
**            ENDIF.
**
***           --- candidate names, in order of preference ---------------
**            APPEND lv_att_stored TO lt_att_try.           "exactly as stored
**
**            IF to_lower( lv_att_stored ) NP '*.pdf'.
**              APPEND |{ lv_att_stored }.pdf| TO lt_att_try.
**            ELSE.
**              lv_att_cut = strlen( lv_att_stored ) - 4.
**              IF lv_att_cut > 0.
**                APPEND lv_att_stored(lv_att_cut) TO lt_att_try.
**              ENDIF.
**            ENDIF.
**
***           --- try each spelling until one opens ---------------------
**            LOOP AT lt_att_try INTO lv_att_try.
**
**              CLEAR lv_att_x.
**              lv_att_path = |{ lc_dir }{ lv_att_try }|.
**
**              OPEN DATASET lv_att_path FOR INPUT IN BINARY MODE
**                                       MESSAGE lv_att_msg.
**              IF sy-subrc <> 0.
**                CONTINUE.                   "try the next spelling
**              ENDIF.
**
**              DO.
**                CLEAR lv_att_chunk.
**                READ DATASET lv_att_path INTO lv_att_chunk
**                     MAXIMUM LENGTH 8192 ACTUAL LENGTH lv_att_len.
**                lv_att_subrc = sy-subrc.    "capture BEFORE the IF
**
**                IF lv_att_len > 0.
**                  CONCATENATE lv_att_x lv_att_chunk(lv_att_len)
**                         INTO lv_att_x IN BYTE MODE.
**                ENDIF.
**
**                IF lv_att_subrc <> 0.
**                  EXIT.
**                ENDIF.
**              ENDDO.
**
**              CLOSE DATASET lv_att_path.
**
**              IF lv_att_x IS INITIAL.
**                CONTINUE.
**              ENDIF.
**
***             refuse a damaged PDF
**              IF xstrlen( lv_att_x ) > 4 AND lv_att_x(4) <> lc_pdf_magic.
**                CLEAR lv_att_x.
**                CONTINUE.
**              ENDIF.
**
**              lv_att_fname = lv_att_try.
**              EXIT.                         "found
**
**            ENDLOOP.
**
**            IF lv_att_x IS INITIAL OR lv_att_fname IS INITIAL.
**              CONTINUE.                     "SES stays created, no attachment
**            ENDIF.
**
***           --- xstring -> binary table --------------------------------
**            CALL FUNCTION 'SCMS_XSTRING_TO_BINARY'
**              EXPORTING
**                buffer        = lv_att_x
**              IMPORTING
**                output_length = lv_att_size
**              TABLES
**                binary_tab    = lt_solix.
**
***           SAPoffice trims the last partial row with DOC_SIZE, so the
***           value has to be the exact byte count
**            lv_att_size = xstrlen( lv_att_x ).
**
***           --- SAPoffice document -------------------------------------
***           the DISPLAY name always carries .pdf, the PATH never changed
**            IF to_lower( lv_att_fname ) CP '*.pdf'.
**              lv_att_descr = lv_att_fname.
**            ELSE.
**              lv_att_descr = |{ lv_att_fname }.pdf|.
**            ENDIF.
**
**            ls_docdata-obj_name   = 'SESATTA'.
**            ls_docdata-obj_descr  = lv_att_descr.
**            ls_docdata-obj_langu  = sy-langu.
**            ls_docdata-doc_size   = lv_att_size.
**            ls_docdata-sensitivty = 'O'.
**
**            APPEND VALUE #( line = |&SO_FILENAME={ lv_att_descr }| ) TO lt_objhead.
**            APPEND VALUE #( line = |&SO_CONTTYPE={ lc_pdf_mime }| )  TO lt_objhead.
**
**            CALL FUNCTION 'SO_FOLDER_ROOT_ID_GET'
**              EXPORTING
**                region                = 'B'
**              IMPORTING
**                folder_id             = ls_root
**              EXCEPTIONS
**                communication_failure = 1
**                owner_not_exist       = 2
**                system_failure        = 3
**                x_error               = 4
**                OTHERS                = 5.
**            IF sy-subrc <> 0.
**              CONTINUE.
**            ENDIF.
**
***           SOODK = OBJTP(3) + OBJYR(2) + OBJNO(12) = the CHAR 17 id
**            CONCATENATE ls_root-objtp ls_root-objyr ls_root-objno
**                   INTO lv_folder_id.
**
**            lv_doc_type = 'PDF'.
**
**            CALL FUNCTION 'SO_DOCUMENT_INSERT_API1'
**              EXPORTING
**                folder_id                  = lv_folder_id
**                document_data              = ls_docdata
**                document_type              = lv_doc_type
**              IMPORTING
**                document_info              = ls_docinfo
**              TABLES
**                object_header              = lt_objhead
**                contents_hex               = lt_solix
**              EXCEPTIONS
**                folder_not_exist           = 1
**                document_type_not_exist    = 2
**                operation_no_authorization = 3
**                parameter_error            = 4
**                x_error                    = 5
**                enqueue_error              = 6
**                OTHERS                     = 7.
**
**            IF sy-subrc <> 0 OR ls_docinfo-doc_id IS INITIAL.
**              CONTINUE.                     "SES stays created
**            ENDIF.
**
***           --- link the document to the entry sheet -------------------
**            lv_lblni_att = gv_entrysheet.
**            CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**              EXPORTING
**                input  = lv_lblni_att
**              IMPORTING
**                output = lv_lblni_att.
**
**            ls_lpor_ses-instid = lv_lblni_att.
**            ls_lpor_ses-typeid = lc_bo_ses.
**            ls_lpor_ses-catid  = 'BO'.
**
**            ls_lpor_doc-instid = ls_docinfo-doc_id.
**            ls_lpor_doc-typeid = 'MESSAGE'.
**            ls_lpor_doc-catid  = 'BO'.
**
**            TRY.
**                cl_binary_relation=>create_link(
**                  is_object_a = ls_lpor_ses
**                  is_object_b = ls_lpor_doc
**                  ip_reltype  = 'ATTA' ).
**
**                COMMIT WORK AND WAIT.
**
**              CATCH cx_obl_parameter_error
**                    cx_obl_model_error
**                    cx_obl_internal_error INTO DATA(lo_obl_exc).
***               the entry sheet is already committed - do NOT roll back,
***               the attachment simply did not get linked
**                CLEAR lo_obl_exc.
**            ENDTRY.
**
**          ENDLOOP.
**
**          IF lt_final IS NOT INITIAL.
**            MODIFY zibd_ses_pro_log FROM TABLE lt_final.
**            COMMIT WORK AND WAIT.
**          ENDIF.
**
**        ENDIF.
**
**    ENDCASE.
**
**    me->copy_data_to_ref(
**      EXPORTING
**        is_data = ls_data
**      CHANGING
**        cr_data = er_deep_entity ).
**
**  ENDMETHOD.
  ENDMETHOD.


  METHOD /iwbep/if_mgw_appl_srv_runtime~get_stream.

    CONSTANTS: lc_al11_dir TYPE string VALUE '/sftproot/testdir/',
               lc_pdf_mime TYPE string VALUE 'application/pdf'.

    DATA: ls_stream   TYPE /iwbep/if_mgw_appl_srv_runtime=>ty_s_media_resource,
          ls_lheader  TYPE ihttpnvp,
          lv_ebeln    TYPE ebeln,
          lv_ebelp    TYPE ebelp,
          lv_path     TYPE string,
          lv_content  TYPE xstring,
          lv_chunk    TYPE xstring,
          lv_len      TYPE i,
          lv_msg      TYPE string,
          lv_mimetype TYPE string.

*--------------------------------------------------------------------*
* 1. keys from the request
*--------------------------------------------------------------------*
    LOOP AT it_key_tab INTO DATA(ls_key).
      CASE ls_key-name.
        WHEN 'Ebeln'. lv_ebeln = ls_key-value.
        WHEN 'Ebelp'. lv_ebelp = ls_key-value.
      ENDCASE.
    ENDLOOP.

    IF lv_ebeln IS INITIAL OR lv_ebelp IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid = /iwbep/cx_mgw_busi_exception=>resource_not_found.
    ENDIF.

*   OData keys arrive without leading zeros -> convert
    lv_ebeln = |{ lv_ebeln ALPHA = IN }|.
    lv_ebelp = |{ lv_ebelp ALPHA = IN }|.

*--------------------------------------------------------------------*
* 2. file details from the log table
*--------------------------------------------------------------------*
    SELECT SINGLE filename, mimetype
      FROM zibd_ses_pro_log
      WHERE ebeln = @lv_ebeln
        AND ebelp = @lv_ebelp
      INTO @DATA(ls_log).

    IF sy-subrc <> 0 OR ls_log-filename IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid = /iwbep/cx_mgw_busi_exception=>resource_not_found.
    ENDIF.

*   reject anything that could escape the folder
    IF ls_log-filename CS '/' OR ls_log-filename CS '\'
                               OR ls_log-filename CS '..'.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid = /iwbep/cx_mgw_busi_exception=>resource_not_found.
    ENDIF.

*   build the path server-side from the constant + stored name only
    lv_path = |{ lc_al11_dir }{ ls_log-filename }|.

*--------------------------------------------------------------------*
* 3. read the file from AL11
*--------------------------------------------------------------------*
    OPEN DATASET lv_path FOR INPUT IN BINARY MODE MESSAGE lv_msg.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid = /iwbep/cx_mgw_busi_exception=>resource_not_found.
    ENDIF.

    DO.
      CLEAR lv_chunk.
      READ DATASET lv_path INTO lv_chunk MAXIMUM LENGTH 8192
                                         ACTUAL  LENGTH lv_len.
      DATA(lv_subrc) = sy-subrc.

      IF lv_len > 0.
        CONCATENATE lv_content lv_chunk(lv_len)
               INTO lv_content IN BYTE MODE.
      ENDIF.

      IF lv_subrc <> 0.
        EXIT.
      ENDIF.
    ENDDO.

    CLOSE DATASET lv_path.

    IF lv_content IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid = /iwbep/cx_mgw_busi_exception=>resource_not_found.
    ENDIF.

*--------------------------------------------------------------------*
* 4. hand the stream back
*--------------------------------------------------------------------*
    lv_mimetype = COND #( WHEN ls_log-mimetype IS NOT INITIAL
                          THEN ls_log-mimetype
                          ELSE lc_pdf_mime ).

    ls_stream-value     = lv_content.
    ls_stream-mime_type = lv_mimetype.

*   original file name on the download / viewer tab
    ls_lheader-name  = 'Content-Disposition'.
    ls_lheader-value = |inline; filename="{ ls_log-filename }"|.
    set_header( is_header = ls_lheader ).

    copy_data_to_ref( EXPORTING is_data = ls_stream
                      CHANGING  cr_data = er_stream ).

  ENDMETHOD.


  METHOD attach_file_to_po.

*&---------------------------------------------------------------------*
*& Creates a SAPoffice document from the bytes passed in and links it
*& to the purchase order header (BUS2012) as a GOS attachment. The
*& document then appears under Services for Object in ME23N.
*&
*& IV_CONTENT holds the RAW BYTES. When the caller is an OData
*& property of type Edm.Binary, Gateway has already base64-decoded it -
*& decoding a second time corrupts the file.
*&
*& OBJECT_HEADER must be a table with a DEFAULT key. An EMPTY KEY
*& declaration raises PERFORM_CONFLICT_TAB_TYPE inside SAPFSSOA.
*&
*& DOC_SIZE must be the exact byte count. SAPoffice trims the last
*& partial SOLIX row with it, so a wrong value pads the file with
*& nulls and produces a PDF that downloads but will not open.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_pdf_mime  TYPE string     VALUE 'application/pdf',
               lc_pdf_magic TYPE xstring    VALUE '25504446',      "%PDF
               lc_bo_po     TYPE swo_objtyp VALUE 'BUS2012'.

    DATA: lv_ebeln     TYPE ebeln,
          lv_size      TYPE i,
          lv_descr     TYPE so_obj_des,
          lv_fname     TYPE string,
          lv_doc_type  TYPE soodk-objtp,
          lv_folder_id TYPE soobjinfi1-object_id,
          lt_solix     TYPE solix_tab,
          lt_objhead   TYPE STANDARD TABLE OF solisti1
                            WITH NON-UNIQUE DEFAULT KEY,
          ls_docdata   TYPE sodocchgi1,
          ls_docinfo   TYPE sofolenti1,
          ls_root      TYPE soodk,
          ls_lpor_po   TYPE sibflporb,
          ls_lpor_doc  TYPE sibflporb.

    CLEAR: ev_doc_id, ev_success, ev_message.

*--------------------------------------------------------------------*
* 1. Validate
*--------------------------------------------------------------------*
    IF iv_ebeln IS INITIAL.
      ev_message = 'No purchase order given'.
      RETURN.
    ENDIF.

    IF iv_content IS INITIAL.
      ev_message = 'The document is empty'.
      RETURN.
    ENDIF.

    lv_ebeln = |{ iv_ebeln ALPHA = IN }|.

    SELECT SINGLE ebeln, loekz FROM ekko
      WHERE ebeln = @lv_ebeln
      INTO @DATA(ls_ekko).

    IF sy-subrc <> 0.
      ev_message = |Purchase order { lv_ebeln } does not exist|.
      RETURN.
    ENDIF.

    IF ls_ekko-loekz IS NOT INITIAL.
      ev_message = |Purchase order { lv_ebeln } is flagged for deletion|.
      RETURN.
    ENDIF.

*   refuse anything that is not actually a PDF
    IF xstrlen( iv_content ) > 4 AND iv_content(4) <> lc_pdf_magic.
      ev_message = 'The uploaded document is not a PDF'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 2. xstring -> binary table, with the exact byte count
*--------------------------------------------------------------------*
    CALL FUNCTION 'SCMS_XSTRING_TO_BINARY'
      EXPORTING
        buffer        = iv_content
      IMPORTING
        output_length = lv_size
      TABLES
        binary_tab    = lt_solix.

*   never trust the reported length - SAPoffice truncates on it
    lv_size = xstrlen( iv_content ).

    IF lt_solix IS INITIAL OR lv_size = 0.
      ev_message = 'The document could not be converted'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 3. File name and display description
*--------------------------------------------------------------------*
    lv_fname = iv_filename.
    CONDENSE lv_fname.

    IF lv_fname IS INITIAL.
      lv_fname = |Quotation_{ lv_ebeln }.pdf|.
    ELSEIF to_lower( lv_fname ) NP '*.pdf'.
      lv_fname = |{ lv_fname }.pdf|.
    ENDIF.

    IF iv_description IS NOT INITIAL.
      lv_descr = iv_description.
    ELSE.
      lv_descr = lv_fname.                 "truncated to 50 chars
    ENDIF.

*--------------------------------------------------------------------*
* 4. SAPoffice document
*--------------------------------------------------------------------*
    ls_docdata-obj_name   = 'POQUOTE'.
    ls_docdata-obj_descr  = lv_descr.
    ls_docdata-obj_langu  = sy-langu.
    ls_docdata-doc_size   = lv_size.
    ls_docdata-sensitivty = 'O'.

    APPEND VALUE #( line = |&SO_FILENAME={ lv_fname }| )    TO lt_objhead.
    APPEND VALUE #( line = |&SO_CONTTYPE={ lc_pdf_mime }| ) TO lt_objhead.

    CALL FUNCTION 'SO_FOLDER_ROOT_ID_GET'
      EXPORTING
        region                = 'B'
      IMPORTING
        folder_id             = ls_root
      EXCEPTIONS
        communication_failure = 1
        owner_not_exist       = 2
        system_failure        = 3
        x_error               = 4
        OTHERS                = 5.
    IF sy-subrc <> 0.
      ev_message = 'Could not determine the SAPoffice folder'.
      RETURN.
    ENDIF.

*   SOODK = OBJTP(3) + OBJYR(2) + OBJNO(12) = the CHAR 17 folder id
    CONCATENATE ls_root-objtp ls_root-objyr ls_root-objno
           INTO lv_folder_id.

    lv_doc_type = 'PDF'.

    CALL FUNCTION 'SO_DOCUMENT_INSERT_API1'
      EXPORTING
        folder_id                  = lv_folder_id
        document_data              = ls_docdata
        document_type              = lv_doc_type
      IMPORTING
        document_info              = ls_docinfo
      TABLES
        object_header              = lt_objhead
        contents_hex               = lt_solix
      EXCEPTIONS
        folder_not_exist           = 1
        document_type_not_exist    = 2
        operation_no_authorization = 3
        parameter_error            = 4
        x_error                    = 5
        enqueue_error              = 6
        OTHERS                     = 7.

    IF sy-subrc <> 0 OR ls_docinfo-doc_id IS INITIAL.
      CASE sy-subrc.
        WHEN 1. ev_message = 'SAPoffice folder does not exist'.
        WHEN 2. ev_message = 'Document type PDF is not registered'.
        WHEN 3. ev_message = 'No authorisation to create the document'.
        WHEN 4. ev_message = 'Parameter error creating the document'.
        WHEN OTHERS.
          ev_message = |SAPoffice document could not be created, sy-subrc = { sy-subrc }|.
      ENDCASE.
      RETURN.
    ENDIF.

    ev_doc_id = ls_docinfo-doc_id.

*--------------------------------------------------------------------*
* 5. Link the document to the PO header
*--------------------------------------------------------------------*
    ls_lpor_po-instid = lv_ebeln.
    ls_lpor_po-typeid = lc_bo_po.
    ls_lpor_po-catid  = 'BO'.

    ls_lpor_doc-instid = ls_docinfo-doc_id.
    ls_lpor_doc-typeid = 'MESSAGE'.
    ls_lpor_doc-catid  = 'BO'.

    TRY.
        cl_binary_relation=>create_link(
          is_object_a = ls_lpor_po
          is_object_b = ls_lpor_doc
          ip_reltype  = 'ATTA' ).

        COMMIT WORK AND WAIT.

        ev_success = abap_true.
        ev_message = |Quotation attached to purchase order { lv_ebeln }|.

      CATCH cx_obl_parameter_error
            cx_obl_model_error
            cx_obl_internal_error INTO DATA(lo_exc).
*       the document exists in SAPoffice but is not linked - do not
*       roll back, the caller decides what to do with the orphan
        ev_message = lo_exc->get_text( ).
    ENDTRY.

  ENDMETHOD.


  METHOD attach_file_to_ses.

*&---------------------------------------------------------------------*
*& Creates a SAPoffice document from the bytes passed in and links it
*& to the service entry sheet (BUS2091) as a GOS attachment.
*&
*& The entry sheet is already committed when this runs, so a failure
*& here NEVER rolls anything back - it only reports.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_pdf_mime TYPE string     VALUE 'application/pdf',
               lc_bo_ses   TYPE swo_objtyp VALUE 'BUS2091'.

    DATA: lv_size      TYPE i,
          lv_descr     TYPE so_obj_des,
          lv_doc_type  TYPE soodk-objtp,
          lv_folder_id TYPE soobjinfi1-object_id,
          lv_lblni     TYPE essr-lblni,
          lt_solix     TYPE solix_tab,
          lt_objhead   TYPE STANDARD TABLE OF solisti1
                            WITH NON-UNIQUE DEFAULT KEY,
          ls_docdata   TYPE sodocchgi1,
          ls_docinfo   TYPE sofolenti1,
          ls_root      TYPE soodk,
          ls_lpor_ses  TYPE sibflporb,
          ls_lpor_doc  TYPE sibflporb.

    CLEAR: ev_doc_id, ev_success, ev_message.

    IF iv_lblni IS INITIAL OR iv_content IS INITIAL.
      ev_message = 'Nothing to attach'.
      RETURN.
    ENDIF.

*   --- xstring -> binary table --------------------------------------
    CALL FUNCTION 'SCMS_XSTRING_TO_BINARY'
      EXPORTING
        buffer        = iv_content
      IMPORTING
        output_length = lv_size
      TABLES
        binary_tab    = lt_solix.

*   SAPoffice trims the last partial row with DOC_SIZE, so the value
*   has to be the exact byte count
    lv_size = xstrlen( iv_content ).

*   --- display name always carries .pdf ------------------------------
    IF to_lower( iv_filename ) CP '*.pdf'.
      lv_descr = iv_filename.
    ELSE.
      lv_descr = |{ iv_filename }.pdf|.
    ENDIF.

    ls_docdata-obj_name   = 'SESATTA'.
    ls_docdata-obj_descr  = lv_descr.
    ls_docdata-obj_langu  = sy-langu.
    ls_docdata-doc_size   = lv_size.
    ls_docdata-sensitivty = 'O'.

    APPEND VALUE #( line = |&SO_FILENAME={ lv_descr }| )    TO lt_objhead.
    APPEND VALUE #( line = |&SO_CONTTYPE={ lc_pdf_mime }| ) TO lt_objhead.

    CALL FUNCTION 'SO_FOLDER_ROOT_ID_GET'
      EXPORTING
        region                = 'B'
      IMPORTING
        folder_id             = ls_root
      EXCEPTIONS
        communication_failure = 1
        owner_not_exist       = 2
        system_failure        = 3
        x_error               = 4
        OTHERS                = 5.
    IF sy-subrc <> 0.
      ev_message = 'Could not determine the SAPoffice folder'.
      RETURN.
    ENDIF.

*   SOODK = OBJTP(3) + OBJYR(2) + OBJNO(12) = the CHAR 17 folder id
    CONCATENATE ls_root-objtp ls_root-objyr ls_root-objno
           INTO lv_folder_id.

    lv_doc_type = 'PDF'.

    CALL FUNCTION 'SO_DOCUMENT_INSERT_API1'
      EXPORTING
        folder_id                  = lv_folder_id
        document_data              = ls_docdata
        document_type              = lv_doc_type
      IMPORTING
        document_info              = ls_docinfo
      TABLES
        object_header              = lt_objhead
        contents_hex               = lt_solix
      EXCEPTIONS
        folder_not_exist           = 1
        document_type_not_exist    = 2
        operation_no_authorization = 3
        parameter_error            = 4
        x_error                    = 5
        enqueue_error              = 6
        OTHERS                     = 7.

    IF sy-subrc <> 0 OR ls_docinfo-doc_id IS INITIAL.
      ev_message = |SAPoffice document could not be created, sy-subrc = { sy-subrc }|.
      RETURN.
    ENDIF.

    ev_doc_id = ls_docinfo-doc_id.

*   --- link the document to the entry sheet --------------------------
    lv_lblni = iv_lblni.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_lblni
      IMPORTING
        output = lv_lblni.

    ls_lpor_ses-instid = lv_lblni.
    ls_lpor_ses-typeid = lc_bo_ses.
    ls_lpor_ses-catid  = 'BO'.

    ls_lpor_doc-instid = ls_docinfo-doc_id.
    ls_lpor_doc-typeid = 'MESSAGE'.
    ls_lpor_doc-catid  = 'BO'.

    TRY.
        cl_binary_relation=>create_link(
          is_object_a = ls_lpor_ses
          is_object_b = ls_lpor_doc
          ip_reltype  = 'ATTA' ).

        COMMIT WORK AND WAIT.

        ev_success = abap_true.
        ev_message = |Document attached to entry sheet { lv_lblni }|.

      CATCH cx_obl_parameter_error
            cx_obl_model_error
            cx_obl_internal_error INTO DATA(lo_exc).
*       the entry sheet is already committed - never roll back here
        ev_message = lo_exc->get_text( ).
    ENDTRY.

  ENDMETHOD.


  METHOD attach_ses_pdfs.

    CONSTANTS: lc_pdf_magic TYPE xstring    VALUE '25504446',   "%PDF
               lc_pdf_mime  TYPE string     VALUE 'application/pdf',
               lc_bo_ses    TYPE swo_objtyp VALUE 'BUS2091',
               lc_max_bytes TYPE i          VALUE 10485760.     "10 MB per file

    DATA: lv_lblni     TYPE essr-lblni,
          lv_bname     TYPE xubname,
          lv_srch      TYPE ad_smtpad2,
          lv_name      TYPE string,
          lv_size      TYPE i,
          lv_ok_cnt    TYPE i,
          lv_folder_id TYPE soobjinfi1-object_id,
          lv_doc_type  TYPE soodk-objtp,
          lt_solix     TYPE solix_tab,
          lt_objhead   TYPE STANDARD TABLE OF solisti1
                            WITH NON-UNIQUE DEFAULT KEY,
          ls_docdata   TYPE sodocchgi1,
          ls_docinfo   TYPE sofolenti1,
          ls_root      TYPE soodk,
          ls_lpor_ses  TYPE sibflporb,
          ls_lpor_doc  TYPE sibflporb.

    ev_success = abap_false.

*--------------------------------------------------------------------*
* 1. Caller must be an ADMIN
*--------------------------------------------------------------------*
    SELECT SINGLE *
      FROM zit_eapps_role
      WHERE email    = @iv_email
        AND app_id   = '01'
        AND app_name = 'PROV_TRACK'
        AND ( role = 'ADMIN' OR role = 'Admin' )
      INTO @DATA(ls_role).
    IF ls_role IS INITIAL.
      ev_message = 'Only administrators can attach documents to a service entry sheet.'.
      RETURN.
    ENDIF.

    lv_srch = CONV ad_smtpad2( to_upper( iv_email ) ).
    SELECT SINGLE u~bname
      FROM usr21 AS u
      INNER JOIN adr6 AS a ON  a~addrnumber = u~addrnumber
                          AND  a~persnumber = u~persnumber
      WHERE a~smtp_srch = @lv_srch
      INTO @lv_bname.
    IF sy-subrc = 0.
      sy-uname = lv_bname.
    ENDIF.

*--------------------------------------------------------------------*
* 2. The SES must exist
*--------------------------------------------------------------------*
    lv_lblni = iv_lblni.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_lblni
      IMPORTING
        output = lv_lblni.

    SELECT SINGLE lblni
      FROM essr
      WHERE lblni = @lv_lblni
      INTO @DATA(lv_ses_exists).
    IF sy-subrc <> 0.
      ev_message = |Service entry sheet { lv_lblni } does not exist.|.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 3. SAPoffice root folder (same as the existing admin attach)
*--------------------------------------------------------------------*
    CALL FUNCTION 'SO_FOLDER_ROOT_ID_GET'
      EXPORTING
        region                = 'B'
      IMPORTING
        folder_id             = ls_root
      EXCEPTIONS
        communication_failure = 1
        owner_not_exist       = 2
        system_failure        = 3
        x_error               = 4
        OTHERS                = 5.
    IF sy-subrc <> 0.
      ev_message = 'Could not open the SAPoffice root folder.'.
      RETURN.
    ENDIF.

    CONCATENATE ls_root-objtp ls_root-objyr ls_root-objno
           INTO lv_folder_id.
    lv_doc_type = 'PDF'.

*--------------------------------------------------------------------*
* 4. Process each file independently: one bad file does not stop others
*--------------------------------------------------------------------*
    LOOP AT ct_files ASSIGNING FIELD-SYMBOL(<lfs_file>).

      CLEAR: <lfs_file>-status, <lfs_file>-message,
             lv_name, lv_size, lt_solix, ls_docdata, ls_docinfo,
             lt_objhead, ls_lpor_ses, ls_lpor_doc.

*     --- content checks -----------------------------------------------
      IF <lfs_file>-filename IS INITIAL OR <lfs_file>-value IS INITIAL.
        <lfs_file>-status  = 'E'.
        <lfs_file>-message = 'No file content received.'.
        CONTINUE.
      ENDIF.

      IF xstrlen( <lfs_file>-value ) > lc_max_bytes.
        <lfs_file>-status  = 'E'.
        <lfs_file>-message = 'File exceeds 10 MB.'.
        CONTINUE.
      ENDIF.

*     the value is Edm.Binary, already decoded by Gateway
      IF xstrlen( <lfs_file>-value ) < 5
      OR <lfs_file>-value(4) <> lc_pdf_magic.
        <lfs_file>-status  = 'E'.
        <lfs_file>-message = 'Not a valid PDF.'.
        CONTINUE.
      ENDIF.

*     --- file name: no paths, always ends in .pdf ---------------------
      lv_name = <lfs_file>-filename.
      IF lv_name CS '/' OR lv_name CS '\' OR lv_name CS '..'.
        <lfs_file>-status  = 'E'.
        <lfs_file>-message = 'Invalid file name.'.
        CONTINUE.
      ENDIF.
      IF to_lower( lv_name ) NP '*.pdf'.
        lv_name = |{ lv_name }.pdf|.
      ENDIF.

*     --- xstring -> binary table --------------------------------------
      CALL FUNCTION 'SCMS_XSTRING_TO_BINARY'
        EXPORTING
          buffer        = <lfs_file>-value
        IMPORTING
          output_length = lv_size
        TABLES
          binary_tab    = lt_solix.
      lv_size = xstrlen( <lfs_file>-value ).

*     --- SAPoffice document -------------------------------------------
      ls_docdata-obj_name   = 'SESPDF'.
      ls_docdata-obj_descr  = CONV so_obj_des( lv_name ).
      ls_docdata-obj_langu  = sy-langu.
      ls_docdata-doc_size   = lv_size.
      ls_docdata-sensitivty = 'O'.

      APPEND VALUE #( line = |&SO_FILENAME={ lv_name }| )      TO lt_objhead.
      APPEND VALUE #( line = |&SO_CONTTYPE={ lc_pdf_mime }| )  TO lt_objhead.

      CALL FUNCTION 'SO_DOCUMENT_INSERT_API1'
        EXPORTING
          folder_id                  = lv_folder_id
          document_data              = ls_docdata
          document_type              = lv_doc_type
        IMPORTING
          document_info              = ls_docinfo
        TABLES
          object_header              = lt_objhead
          contents_hex               = lt_solix
        EXCEPTIONS
          folder_not_exist           = 1
          document_type_not_exist    = 2
          operation_no_authorization = 3
          parameter_error            = 4
          x_error                    = 5
          enqueue_error              = 6
          OTHERS                     = 7.

      IF sy-subrc <> 0 OR ls_docinfo-doc_id IS INITIAL.
        <lfs_file>-status  = 'E'.
        <lfs_file>-message = 'Could not store the document in SAPoffice.'.
        CONTINUE.
      ENDIF.

*     --- link the document to the SES ---------------------------------
      ls_lpor_ses-instid = lv_lblni.
      ls_lpor_ses-typeid = lc_bo_ses.
      ls_lpor_ses-catid  = 'BO'.

      ls_lpor_doc-instid = ls_docinfo-doc_id.
      ls_lpor_doc-typeid = 'MESSAGE'.
      ls_lpor_doc-catid  = 'BO'.

      TRY.
          cl_binary_relation=>create_link(
            is_object_a = ls_lpor_ses
            is_object_b = ls_lpor_doc
            ip_reltype  = 'ATTA' ).

          COMMIT WORK AND WAIT.

          <lfs_file>-status  = 'S'.
          <lfs_file>-message = |Attached to SES { lv_lblni }.|.
          lv_ok_cnt = lv_ok_cnt + 1.

        CATCH cx_obl_parameter_error
              cx_obl_model_error
              cx_obl_internal_error.
          <lfs_file>-status  = 'E'.
          <lfs_file>-message = 'Stored, but could not be linked to the SES.'.
      ENDTRY.

    ENDLOOP.

    ev_success = COND #( WHEN lv_ok_cnt > 0 THEN abap_true ELSE abap_false ).
    ev_message = |{ lv_ok_cnt } of { lines( ct_files ) } file(s) attached to SES { lv_lblni }|.

  ENDMETHOD.


  METHOD change_delivery_date.

*&---------------------------------------------------------------------*
*& Changes the delivery date of the first schedule line of one PO item.
*&
*& The PO must not be released - a released document is locked against
*& changes, so UNRELEASE_PO has to run first.
*&
*& POSCHEDULEX needs PO_ITEM and SCHED_LINE filled as well as the
*& change flags; without the key fields the BAPI silently ignores the
*& schedule change.
*&---------------------------------------------------------------------*

    DATA: lv_ebeln  TYPE ebeln,
          lv_ebelp  TYPE ebelp,
          lv_etenr  TYPE eket-etenr,
          lt_sched  TYPE STANDARD TABLE OF bapimeposchedule WITH DEFAULT KEY,
          lt_schedx TYPE STANDARD TABLE OF bapimeposchedulx WITH DEFAULT KEY,
          lt_item   TYPE STANDARD TABLE OF bapimepoitem     WITH DEFAULT KEY,
          lt_itemx  TYPE STANDARD TABLE OF bapimepoitemx    WITH DEFAULT KEY,
          lt_return TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY.

    CLEAR: ev_success, ev_message, et_return.

    IF iv_ebeln IS INITIAL OR iv_ebelp IS INITIAL OR iv_eindt IS INITIAL.
      ev_message = 'Purchase order, item and delivery date are all required'.
      RETURN.
    ENDIF.

    lv_ebeln = |{ iv_ebeln ALPHA = IN }|.
    lv_ebelp = |{ iv_ebelp ALPHA = IN }|.

*   --- the PO item must exist and not be deleted --------------------
    SELECT SINGLE ebeln, ebelp, loekz FROM ekpo
      WHERE ebeln = @lv_ebeln
        AND ebelp = @lv_ebelp
      INTO @DATA(ls_ekpo).

    IF sy-subrc <> 0.
      ev_message = |PO item { lv_ebeln } / { lv_ebelp } does not exist|.
      RETURN.
    ENDIF.

    IF ls_ekpo-loekz IS NOT INITIAL.
      ev_message = |PO item { lv_ebeln } / { lv_ebelp } is flagged for deletion|.
      RETURN.
    ENDIF.

*   --- the PO must be unreleased ------------------------------------
    SELECT SINGLE frgzu FROM ekko
      WHERE ebeln = @lv_ebeln
      INTO @DATA(lv_frgzu).

    IF count( val = lv_frgzu sub = 'X' ) > 0.
      ev_message = 'The purchase order is still released - reset the release first'.
      RETURN.
    ENDIF.

*   --- first schedule line of the item ------------------------------
*   SELECT SINGLE must not be combined with MIN( ), so the lines are
*   read and sorted in ABAP
    SELECT etenr FROM eket
      WHERE ebeln = @lv_ebeln
        AND ebelp = @lv_ebelp
      INTO TABLE @DATA(lt_eket).

    IF lt_eket IS NOT INITIAL.
      SORT lt_eket BY etenr.
      READ TABLE lt_eket INTO DATA(ls_eket) INDEX 1.
      lv_etenr = ls_eket-etenr.
    ENDIF.

    IF lv_etenr IS INITIAL.
      lv_etenr = '0001'.
    ENDIF.

*   --- item line, so the BAPI knows which item is addressed ---------
    APPEND VALUE #( po_item = lv_ebelp ) TO lt_item.
    APPEND VALUE #( po_item  = lv_ebelp
                    po_itemx = abap_true ) TO lt_itemx.

*   --- the schedule change ------------------------------------------
    APPEND VALUE #( po_item       = lv_ebelp
                    sched_line    = lv_etenr
                    delivery_date = iv_eindt ) TO lt_sched.

*   PO_ITEM and SCHED_LINE must be in the X structure too
    APPEND VALUE #( po_item       = lv_ebelp
                    sched_line    = lv_etenr
                    po_itemx      = abap_true
                    sched_linex   = abap_true
                    delivery_date = abap_true ) TO lt_schedx.

    CALL FUNCTION 'BAPI_PO_CHANGE'
      EXPORTING
        purchaseorder = lv_ebeln
      TABLES
        return        = lt_return
        poitem        = lt_item
        poitemx       = lt_itemx
        poschedule    = lt_sched
        poschedulex   = lt_schedx.

    et_return = lt_return.

*   the RETURN table decides, not SY-SUBRC
    IF line_exists( lt_return[ type = 'E' ] ) OR
       line_exists( lt_return[ type = 'A' ] ).

      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.

      READ TABLE lt_return INTO DATA(ls_ret) WITH KEY type = 'E'.
      IF sy-subrc = 0 AND ls_ret-message IS NOT INITIAL.
        ev_message = ls_ret-message.
      ELSE.
        ev_message = 'The delivery date could not be changed'.
      ENDIF.
      RETURN.
    ENDIF.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = 'X'.

*   --- verify the change actually landed ----------------------------
    SELECT SINGLE eindt FROM eket
      WHERE ebeln = @lv_ebeln
        AND ebelp = @lv_ebelp
        AND etenr = @lv_etenr
      INTO @DATA(lv_eindt_new).

    IF lv_eindt_new <> iv_eindt.
      ev_message = |The BAPI reported no error but the date is still { lv_eindt_new }|.
      RETURN.
    ENDIF.

    ev_success = abap_true.
    ev_message = |Delivery date changed to { iv_eindt DATE = USER }|.

  ENDMETHOD.


  METHOD change_po_delivery_date.

*&---------------------------------------------------------------------*
*& Unreleases the purchase order, changes the delivery date, and puts
*& the release back if IV_RERELEASE is set.
*&
*& If the date change fails the PO is deliberately left UNRELEASED -
*& re-releasing an unchanged document would hide the failure from the
*& approver and make the PO look processed when it is not.
*&---------------------------------------------------------------------*

    DATA: lv_unrel_msg TYPE string,
          lv_chg_msg   TYPE string,
          lv_rel_msg   TYPE string.

    CLEAR: ev_success, ev_message, ev_levels_reset, ev_levels_set.

*--------------------------------------------------------------------*
* 1. Reset every release level
*--------------------------------------------------------------------*
    me->unrelease_po(
      EXPORTING iv_ebeln        = iv_ebeln
      IMPORTING ev_levels_reset = ev_levels_reset
                ev_success      = DATA(lv_unrel_ok)
                ev_message      = lv_unrel_msg ).

    IF lv_unrel_ok = abap_false.
      ev_message = |Release could not be reset: { lv_unrel_msg }|.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 2. Change the delivery date
*--------------------------------------------------------------------*
    me->change_delivery_date(
      EXPORTING iv_ebeln   = iv_ebeln
                iv_ebelp   = iv_ebelp
                iv_eindt   = iv_eindt
      IMPORTING ev_success = DATA(lv_chg_ok)
                ev_message = lv_chg_msg ).

    IF lv_chg_ok = abap_false.
*     the PO stays unreleased on purpose - see the header comment
      ev_message = |Release reset ({ ev_levels_reset } level(s)), |
                && |but the date change failed: { lv_chg_msg }|.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 3. Put the release back
*--------------------------------------------------------------------*
    IF iv_rerelease = abap_false.
      ev_success = abap_true.
      ev_message = |{ lv_chg_msg }. The PO was left unreleased|.
      RETURN.
    ENDIF.

    me->release_po(
      EXPORTING iv_ebeln      = iv_ebeln
      IMPORTING ev_levels_set = ev_levels_set
                ev_success    = DATA(lv_rel_ok)
                ev_message    = lv_rel_msg ).

    IF lv_rel_ok = abap_false.
*     the date IS changed - report the release failure without
*     pretending the whole operation failed
      ev_success = abap_true.
      ev_message = |{ lv_chg_msg }, but the PO could not be re-released: { lv_rel_msg }|.
      RETURN.
    ENDIF.

    ev_success = abap_true.
    ev_message = |{ lv_chg_msg }. Re-released - { ev_levels_set } level(s)|.

  ENDMETHOD.


  METHOD create_service_entry_sheet.

*&---------------------------------------------------------------------*
*& Creates one accepted service entry sheet for a PO item and commits
*& it. Every BAPI work area is local, so the caller cannot leak state
*& between items.
*&---------------------------------------------------------------------*

    DATA: ls_header       TYPE bapiessrc,
          ls_services     TYPE bapiesllc,
          lt_services     TYPE STANDARD TABLE OF bapiesllc WITH DEFAULT KEY,
          lt_accassign    TYPE STANDARD TABLE OF bapiesknc WITH DEFAULT KEY,
          lt_srvaccvalues TYPE STANDARD TABLE OF bapiesklc WITH DEFAULT KEY,
          lv_no_commit    TYPE bapiflag-bapiflag,
          lt_esll         TYPE STANDARD TABLE OF esll WITH DEFAULT KEY,
          lt_esll_sub     TYPE STANDARD TABLE OF esll WITH DEFAULT KEY,
          ls_esll         TYPE esll,
          ls_esll_top     TYPE esll.

    CLEAR: ev_lblni, ev_success, ev_message, et_return.

    IF iv_packno IS INITIAL.
      ev_message = 'No service package on the PO item'.
      RETURN.
    ENDIF.

*   --- service package ----------------------------------------------
    SELECT * FROM esll
      WHERE packno = @iv_packno
      INTO TABLE @lt_esll.

    READ TABLE lt_esll INTO ls_esll_top INDEX 1.
    IF sy-subrc <> 0.
      ev_message = 'No service package found for the PO item'.
      RETURN.
    ENDIF.

    SELECT * FROM esll
      WHERE packno = @ls_esll_top-sub_packno
      INTO TABLE @lt_esll_sub.

    READ TABLE lt_esll_sub INTO ls_esll INDEX 1.
    IF sy-subrc <> 0.
      ev_message = 'No service line found for the PO item'.
      RETURN.
    ENDIF.

*   --- header -------------------------------------------------------
    ls_header-short_text = 'SES created via BAPI'.
    ls_header-po_number  = iv_ebeln.
    ls_header-po_item    = iv_ebelp.
    ls_header-post_date  = sy-datum.
    ls_header-doc_date   = sy-datum.
    ls_header-acceptance = 'X'.
    ls_header-pckg_no    = iv_packno.

*   --- outline line ---------------------------------------------------
    CLEAR ls_services.
    ls_services-pckg_no    = iv_packno.
    ls_services-line_no    = '0000000001'.
    ls_services-outl_level = '0'.
    ls_services-outl_ind   = 'X'.
    ls_services-subpckg_no = ls_esll-packno.
    ls_services-short_text = 'SES Outline'.
    APPEND ls_services TO lt_services.

*   --- service line ---------------------------------------------------
*   GR_PRICE is the price per unit (ESLL-TBTWR), not the net value
    CLEAR ls_services.
    ls_services-pckg_no    = ls_esll-packno.
    ls_services-line_no    = ls_esll-introw.
    ls_services-ext_line   = ls_esll-extrow.
    ls_services-service    = ls_esll-srvpos.
    ls_services-quantity   = ls_esll-menge.
    CALL FUNCTION 'CONVERSION_EXIT_CUNIT_OUTPUT'
      EXPORTING
        input          = ls_esll-meins
        language       = sy-langu
      IMPORTING
        output         = ls_services-base_uom
      EXCEPTIONS
        unit_not_found = 1
        OTHERS         = 2.

    IF sy-subrc = 0.
      ls_services-base_uom   = ls_esll-meins.
    ENDIF.

    ls_services-gr_price   = ls_esll-tbtwr.
    ls_services-short_text = ls_esll-ktext1.
    ls_services-pln_pckg   = ls_esll_top-sub_packno.
    ls_services-pln_line   = ls_esll-introw.
    APPEND ls_services TO lt_services.

    lv_no_commit = space.

    CALL FUNCTION 'BAPI_ENTRYSHEET_CREATE'
      EXPORTING
        entrysheetheader            = ls_header
        no_commit                   = lv_no_commit
      IMPORTING
        entrysheet                  = ev_lblni
      TABLES
        entrysheetaccountassignment = lt_accassign
        entrysheetservices          = lt_services
        entrysheetsrvaccassvalues   = lt_srvaccvalues
        return                      = et_return.

    IF line_exists( et_return[ type = 'E' ] ) OR
       line_exists( et_return[ type = 'A' ] ) OR
       ev_lblni IS INITIAL.

      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.

      CLEAR ev_lblni.
      READ TABLE et_return INTO DATA(ls_ret) WITH KEY type = 'E'.
      IF sy-subrc = 0 AND ls_ret-message IS NOT INITIAL.
        ev_message = ls_ret-message.
      ELSE.
        ev_message = 'Service entry sheet could not be created'.
      ENDIF.
      RETURN.
    ENDIF.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = 'X'.

    ev_success = abap_true.
    ev_message = |Service entry sheet { ev_lblni } created|.

  ENDMETHOD.


  METHOD log_service_po.
*&---------------------------------------------------------------------*
*& One row in ZSRVPO_LOG for a PO the Service PO upload just created.
*& The PO is already committed, so this never fails the upload: any
*& problem here is swallowed and the PO simply has no log row.
*&---------------------------------------------------------------------*
    DATA: ls_log  TYPE zsrvpo_log,
          lv_sum  TYPE netwr,
          lv_cnt  TYPE i.

    TRY.
        ls_log-ebeln    = iv_ebeln.
        ls_log-guid     = iv_guid.
        ls_log-email    = iv_email.
        ls_log-filename = iv_filename.
        ls_log-ernam    = sy-uname.
        ls_log-erdat    = sy-datum.
        ls_log-erzet    = sy-uzeit.
        ls_log-bukrs    = is_group-bukrs.
        ls_log-lifnr    = is_group-lifnr.

        LOOP AT it_rows INTO DATA(ls_row)
             WHERE ebeln = iv_ebeln AND type = 'S'.
          ls_log-waers = ls_row-waers.
          lv_cnt = lv_cnt + 1.
          lv_sum = lv_sum + ls_row-gr_price.
        ENDLOOP.
        ls_log-item_cnt = lv_cnt.

        SELECT SUM( netwr ) FROM ekpo
          WHERE ebeln = @iv_ebeln AND loekz = @space
          INTO @DATA(lv_netwr).
        ls_log-netwr = COND #( WHEN lv_netwr > 0 THEN lv_netwr ELSE lv_sum ).

        MODIFY zsrvpo_log FROM ls_log.
        COMMIT WORK AND WAIT.
      CATCH cx_root.
        ROLLBACK WORK.
    ENDTRY.
  ENDMETHOD.


  METHOD /iwbep/if_mgw_appl_srv_runtime~get_entityset.
*&---------------------------------------------------------------------*
*& ZSrvPOLogSet: the POs created through the Service PO upload (table
*& ZSRVPO_LOG) with their live release state from EKKO. Every other
*& entity set goes to the generated handling unchanged.
*&---------------------------------------------------------------------*
    IF iv_entity_set_name = 'ZPoCopySet'.
*     PDF copy of a PO via the PO Approval form (public method PRINT_FORM); nothing in that service is changed
      DATA: lv_cp_ebeln TYPE ebeln,
            lv_cp_pdf   TYPE fpcontent,
            lt_copy     TYPE zcl_zmm_po_followup_mpc_ext=>tt_pocopy.
      FIELD-SYMBOLS <lt_cp> TYPE STANDARD TABLE.
      LOOP AT it_filter_select_options INTO DATA(ls_cpf) WHERE property = 'EBELN' OR property = 'Ebeln'.
        READ TABLE ls_cpf-select_options INTO DATA(ls_cps) INDEX 1.
        IF sy-subrc = 0.
          lv_cp_ebeln = |{ ls_cps-low ALPHA = IN }|.
        ENDIF.
      ENDLOOP.
      IF lv_cp_ebeln IS NOT INITIAL.
        SELECT SINGLE ebeln FROM ekko WHERE ebeln = @lv_cp_ebeln INTO @DATA(lv_cp_chk).
        IF sy-subrc <> 0.
          CLEAR lv_cp_ebeln.
        ENDIF.
      ENDIF.
      IF lv_cp_ebeln IS NOT INITIAL.
        TRY.
            NEW zcl_zfmpodeviation_dpc_ext( )->print_form(
              EXPORTING iv_ebeln = lv_cp_ebeln
              IMPORTING er_data  = lv_cp_pdf ).
          CATCH cx_root.
            CLEAR lv_cp_pdf.
        ENDTRY.
        IF lv_cp_pdf IS NOT INITIAL.
          APPEND VALUE #( ebeln = lv_cp_ebeln mimetype = 'application/pdf' value = lv_cp_pdf ) TO lt_copy.
        ENDIF.
      ENDIF.
      CREATE DATA er_entityset TYPE zcl_zmm_po_followup_mpc_ext=>tt_pocopy.
      ASSIGN er_entityset->* TO <lt_cp>.
      <lt_cp> = lt_copy.
      RETURN.
    ENDIF.

    IF iv_entity_set_name <> 'ZSrvPOLogSet'.
      super->/iwbep/if_mgw_appl_srv_runtime~get_entityset(
        EXPORTING
          iv_entity_name           = iv_entity_name
          iv_entity_set_name       = iv_entity_set_name
          iv_source_name           = iv_source_name
          it_filter_select_options = it_filter_select_options
          is_paging                = is_paging
          it_key_tab               = it_key_tab
          it_navigation_path       = it_navigation_path
          it_order                 = it_order
          iv_filter_string         = iv_filter_string
          iv_search_string         = iv_search_string
          io_tech_request_context  = io_tech_request_context
        IMPORTING
          er_entityset             = er_entityset
          es_response_context      = es_response_context ).
      RETURN.
    ENDIF.

    FIELD-SYMBOLS <ls_res> TYPE STANDARD TABLE.
    DATA: lt_out TYPE zcl_zmm_po_followup_mpc_ext=>tt_srvpolog,
          lv_mail TYPE string.

*   like every other read of this service the caller identifies itself by Email; no Email, no rows
    LOOP AT it_filter_select_options INTO DATA(ls_f) WHERE property = 'EMAIL' OR property = 'Email'.
      READ TABLE ls_f-select_options INTO DATA(ls_so) INDEX 1.
      IF sy-subrc = 0.
        lv_mail = ls_so-low.
      ENDIF.
    ENDLOOP.
    IF lv_mail IS INITIAL.
      CREATE DATA er_entityset TYPE zcl_zmm_po_followup_mpc_ext=>tt_srvpolog.
      ASSIGN er_entityset->* TO <ls_res>.
      <ls_res> = lt_out.
      RETURN.
    ENDIF.

    SELECT l~ebeln, l~guid, l~email, l~ernam, l~erdat, l~erzet, l~filename, l~bukrs, l~lifnr,
           l~waers, l~netwr, l~item_cnt, a~name1, k~frgrl, k~ebeln AS ekko_ebeln
      FROM zsrvpo_log AS l
      LEFT OUTER JOIN ekko AS k ON k~ebeln = l~ebeln
      LEFT OUTER JOIN lfa1 AS a ON a~lifnr = l~lifnr
      ORDER BY l~erdat DESCENDING, l~erzet DESCENDING
      INTO TABLE @DATA(lt_log)
      UP TO 2000 ROWS.

    LOOP AT lt_log INTO DATA(ls_l).
      APPEND INITIAL LINE TO lt_out ASSIGNING FIELD-SYMBOL(<ls_o>).
      <ls_o>-ebeln    = ls_l-ebeln.
      <ls_o>-guid     = ls_l-guid.
      <ls_o>-email    = ls_l-email.
      <ls_o>-ernam    = ls_l-ernam.
      <ls_o>-erdat    = ls_l-erdat.
      <ls_o>-erzet    = ls_l-erzet.
      <ls_o>-filename = ls_l-filename.
      <ls_o>-bukrs    = ls_l-bukrs.
      <ls_o>-lifnr    = ls_l-lifnr.
      <ls_o>-name1    = ls_l-name1.
      <ls_o>-waers    = ls_l-waers.
      <ls_o>-netwr    = |{ ls_l-netwr DECIMALS = 2 }|.
      <ls_o>-itemcnt  = |{ ls_l-item_cnt }|.
*     released = no release still pending (EKKO-FRGRL blank); a PO without a strategy is released
      IF ls_l-ekko_ebeln IS INITIAL.
        <ls_o>-relstate = 'U'.
        <ls_o>-reltxt   = 'PO not found'.
      ELSEIF ls_l-frgrl = 'X'.
        <ls_o>-relstate = 'U'.
        <ls_o>-reltxt   = 'Unreleased'.
      ELSE.
        <ls_o>-relstate = 'R'.
        <ls_o>-reltxt   = 'Released'.
      ENDIF.
    ENDLOOP.

    CREATE DATA er_entityset TYPE zcl_zmm_po_followup_mpc_ext=>tt_srvpolog.
      ASSIGN er_entityset->* TO <ls_res>.
      <ls_res> = lt_out.
  ENDMETHOD.


  METHOD create_service_po.

*&---------------------------------------------------------------------*
*& Creates ONE service purchase order from every valid row belonging
*& to IS_GROUP (vendor + company code + PO_ID), writes the result
*& back onto those rows and logs them in ZMM_SRV_DOCPO.
*&
*& Package numbering follows the original report: each PO item gets
*& an outline package (POITEM-PCKG_NO) plus a sub package that holds
*& the actual service line. Both counters run continuously across the
*& whole purchase order.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_matkl      TYPE matkl VALUE '500',
               lc_itm_cat    TYPE pstyp VALUE '9',
               lc_accasst    TYPE knttp VALUE 'F',
               lc_percentage TYPE wproz VALUE '100',
               lc_ext_line   TYPE ebelp VALUE '10'.

    DATA: ls_header   TYPE bapimepoheader,
          ls_headerx  TYPE bapimepoheaderx,
          lt_item     TYPE STANDARD TABLE OF bapimepoitem     WITH DEFAULT KEY,
          lt_itemx    TYPE STANDARD TABLE OF bapimepoitemx    WITH DEFAULT KEY,
          lt_account  TYPE STANDARD TABLE OF bapimepoaccount  WITH DEFAULT KEY,
          lt_accountx TYPE STANDARD TABLE OF bapimepoaccountx WITH DEFAULT KEY,
          lt_services TYPE STANDARD TABLE OF bapiesllc        WITH DEFAULT KEY,
          lt_srvacc   TYPE STANDARD TABLE OF bapiesklc        WITH DEFAULT KEY,
          lt_sched    TYPE STANDARD TABLE OF bapimeposchedule WITH DEFAULT KEY,
          lt_schedx   TYPE STANDARD TABLE OF bapimeposchedulx WITH DEFAULT KEY,
          lt_return   TYPE STANDARD TABLE OF bapiret2 WITH DEFAULT KEY,
          lt_docpo    TYPE STANDARD TABLE OF zmm_srv_docpo WITH DEFAULT KEY,
          ls_docpo    TYPE zmm_srv_docpo,
          lv_po_line  TYPE ebelp,
          lv_pack     TYPE packno,
          lv_out_pack TYPE packno,
          lv_sub_pack TYPE packno,
          lv_line_no  TYPE srv_line_no,
          lv_first    TYPE abap_bool VALUE abap_true,
          lv_err_txt  TYPE string.

    CLEAR: ev_ebeln, ev_success, ev_message.

    CLEAR: lv_po_line, lv_pack, lv_line_no.

*--------------------------------------------------------------------*
* Items, account assignment and service packages
*--------------------------------------------------------------------*
    LOOP AT ct_rows ASSIGNING FIELD-SYMBOL(<ls_row>)
         WHERE lifnr = is_group-lifnr
           AND bukrs = is_group-bukrs
           AND po_id = is_group-po_id
           AND type <> 'E'.

*     --- header, taken from the first valid row of the group --------
      IF lv_first = abap_true.
        CLEAR lv_first.

        ls_header-comp_code   = <ls_row>-bukrs.
        ls_header-doc_type    = <ls_row>-bsart.
        ls_header-vendor      = <ls_row>-lifnr.
        ls_header-purch_org   = <ls_row>-ekorg.
        ls_header-pur_group   = <ls_row>-ekgrp.
        ls_header-currency    = <ls_row>-waers.
        ls_header-incoterms1  = <ls_row>-inco1.
        ls_header-incoterms2  = <ls_row>-inco2.
        ls_header-doc_date    = sy-datum.

        IF <ls_row>-vper_start IS NOT INITIAL.
          CONCATENATE <ls_row>-vper_start+6(4)
                      <ls_row>-vper_start+3(2)
                      <ls_row>-vper_start(2) INTO ls_header-vper_start.
        ENDIF.

        IF <ls_row>-vper_end IS NOT INITIAL.
          CONCATENATE <ls_row>-vper_end+6(4)
                      <ls_row>-vper_end+3(2)
                      <ls_row>-vper_end(2) INTO ls_header-vper_end.
        ENDIF.

        ls_headerx-comp_code  = abap_true.
        ls_headerx-doc_type   = abap_true.
        ls_headerx-vendor     = abap_true.
        ls_headerx-purch_org  = abap_true.
        ls_headerx-pur_group  = abap_true.
        ls_headerx-currency   = abap_true.
        ls_headerx-doc_date   = abap_true.
        ls_headerx-incoterms1 = abap_true.
        ls_headerx-incoterms2 = abap_true.
        ls_headerx-vper_start = abap_true.
        ls_headerx-vper_end   = abap_true.
      ENDIF.

*     --- package handles for this item ------------------------------
      lv_po_line  = lv_po_line + 10.
      <ls_row>-ebelp = lv_po_line.

      lv_pack     = lv_pack + 1.
      lv_out_pack = lv_pack.               "outline package
      lv_pack     = lv_pack + 1.
      lv_sub_pack = lv_pack.               "sub package, holds the service

*     --- PO item ----------------------------------------------------
      APPEND VALUE #(
        po_item                    = lv_po_line
        short_text                 = <ls_row>-txz01
        plant                      = <ls_row>-werks
        matl_group                 = lc_matkl
        item_cat                   = lc_itm_cat
        bras_nbm                   = <ls_row>-steuc
        tax_code                   = <ls_row>-mwskz
        acctasscat                 = lc_accasst
        pckg_no                    = lv_out_pack
        quantity                   = <ls_row>-menge
        po_unit                    = <ls_row>-meins
        orderpr_un                 = <ls_row>-meins
        net_price                  = <ls_row>-gr_price
        price_unit                 = '1'
        gr_ind                     = abap_true
        ir_ind                     = abap_true
        gr_basediv                 = abap_true
        period_ind_expiration_date = 'D' ) TO lt_item.

      APPEND VALUE #(
        po_item                    = lv_po_line
        po_itemx                   = abap_true
        short_text                 = abap_true
        plant                      = abap_true
        matl_group                 = abap_true
        item_cat                   = abap_true
        bras_nbm                   = abap_true
        tax_code                   = abap_true
        acctasscat                 = abap_true
        pckg_no                    = abap_true
        quantity                   = abap_true
        po_unit                    = abap_true
        orderpr_un                 = abap_true
        net_price                  = abap_true
        price_unit                 = abap_true
        gr_ind                     = abap_true
        ir_ind                     = abap_true
        gr_basediv                 = abap_true
        period_ind_expiration_date = abap_true ) TO lt_itemx.

*     --- delivery date, only when the template carried one ----------
*      IF <ls_row>-eindt IS NOT INITIAL.
*        APPEND VALUE #( po_item       = lv_po_line
*                        sched_line    = '0001'
*                        delivery_date = <ls_row>-eindt
*                        quantity      = <ls_row>-menge ) TO lt_sched.
*
*        APPEND VALUE #( po_item       = lv_po_line
*                        sched_line    = '0001'
*                        po_itemx      = abap_true
*                        sched_linex   = abap_true
*                        delivery_date = abap_true
*                        quantity      = abap_true ) TO lt_schedx.
*      ENDIF.

*     --- account assignment, one line per item ----------------------
      APPEND VALUE #( po_item    = lv_po_line
                      serial_no  = '01'
                      gl_account = <ls_row>-sakto
                      costcenter = <ls_row>-kostl
                      quantity   = <ls_row>-menge
                      net_value  = <ls_row>-gr_price
                      profit_ctr = <ls_row>-werks
                      orderid    = <ls_row>-orderid ) TO lt_account.

      APPEND VALUE #( po_item    = lv_po_line
                      serial_no  = '01'
                      po_itemx   = abap_true
                      serial_nox = abap_true
                      gl_account = abap_true
                      costcenter = abap_true
                      quantity   = abap_true
                      net_value  = abap_true
                      profit_ctr = abap_true
                      orderid    = xsdbool( <ls_row>-orderid IS NOT INITIAL )
                    ) TO lt_accountx.

*     --- outline service line ---------------------------------------
      lv_line_no = lv_line_no + 1.
      APPEND VALUE #( pckg_no    = lv_out_pack
                      line_no    = lv_line_no
                      outl_ind   = abap_true
                      outl_level = 0
                      subpckg_no = lv_sub_pack
                      from_line  = '1' ) TO lt_services.

*     --- the service itself ------------------------------------------
      lv_line_no = lv_line_no + 1.
      APPEND VALUE #( pckg_no    = lv_sub_pack
                      line_no    = lv_line_no
                      ext_line   = lc_ext_line
                      outl_level = 0
                      quantity   = <ls_row>-menge
                      base_uom   = <ls_row>-meins
                      price_unit = '1'
                      gr_price   = <ls_row>-gr_price
                      short_text = <ls_row>-txz01
                      matl_group = lc_matkl
                      net_value  = <ls_row>-gr_price ) TO lt_services.

      APPEND VALUE #( pckg_no    = lv_sub_pack
                      line_no    = lv_line_no
                      serno_line = '01'
                      serial_no  = '01'
                      percentage = lc_percentage
                      quantity   = <ls_row>-menge
                      net_value  = <ls_row>-gr_price ) TO lt_srvacc.

*     --- ZMM_SRV_DOCPO log line -------------------------------------
      CLEAR ls_docpo.
      ls_docpo-ebelp        = lv_po_line.
      ls_docpo-lifnr        = <ls_row>-lifnr.
      ls_docpo-doctor_name  = <ls_row>-txz01.
      ls_docpo-aedat        = sy-datum.
      ls_docpo-waers        = <ls_row>-waers.
      ls_docpo-sale_value   = <ls_row>-sales.
      ls_docpo-honor_amount = <ls_row>-gr_price.
      APPEND ls_docpo TO lt_docpo.

    ENDLOOP.

    IF lt_item IS INITIAL.
      ev_message = 'No valid item in this group'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* Create
*--------------------------------------------------------------------*
    CALL FUNCTION 'BAPI_PO_CREATE1'
      EXPORTING
        poheader          = ls_header
        poheaderx         = ls_headerx
      IMPORTING
        exppurchaseorder  = ev_ebeln
      TABLES
        return            = lt_return
        poitem            = lt_item
        poitemx           = lt_itemx
*        poschedule        = lt_sched
*        poschedulex       = lt_schedx
        poaccount         = lt_account
        poaccountx        = lt_accountx
        poservices        = lt_services
        posrvaccessvalues = lt_srvacc.

*   the RETURN table decides, not SY-SUBRC
    IF ev_ebeln IS INITIAL
    OR line_exists( lt_return[ type = 'E' ] )
    OR line_exists( lt_return[ type = 'A' ] ).

      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
      CLEAR ev_ebeln.

      READ TABLE lt_return INTO DATA(ls_ret) WITH KEY type = 'E'.
      IF sy-subrc = 0 AND ls_ret-message IS NOT INITIAL.
        lv_err_txt = ls_ret-message.
      ELSE.
        lv_err_txt = 'The purchase order could not be created'.
      ENDIF.

      ev_message = lv_err_txt.

      LOOP AT ct_rows ASSIGNING <ls_row>
           WHERE lifnr = is_group-lifnr
             AND bukrs = is_group-bukrs
             AND po_id = is_group-po_id
             AND type <> 'E'.
        <ls_row>-type    = 'E'.
        <ls_row>-message = lv_err_txt.
        CLEAR <ls_row>-ebelp.
      ENDLOOP.

      RETURN.
    ENDIF.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = 'X'.

*--------------------------------------------------------------------*
* Write the result back
*--------------------------------------------------------------------*
    LOOP AT lt_docpo ASSIGNING FIELD-SYMBOL(<ls_docpo>).
      <ls_docpo>-ebeln  = ev_ebeln.
      <ls_docpo>-status = 'C'.
    ENDLOOP.

    IF lt_docpo IS NOT INITIAL.
      MODIFY zmm_srv_docpo FROM TABLE lt_docpo.
      COMMIT WORK AND WAIT.
    ENDIF.

    LOOP AT ct_rows ASSIGNING <ls_row>
         WHERE lifnr = is_group-lifnr
           AND bukrs = is_group-bukrs
           AND po_id = is_group-po_id
           AND type <> 'E'.
      <ls_row>-ebeln   = ev_ebeln.
      <ls_row>-type    = 'S'.
      <ls_row>-message = |Created as item { <ls_row>-ebelp }|.
    ENDLOOP.

    ev_success = abap_true.
    ev_message = |Purchase order { ev_ebeln } created|.

  ENDMETHOD.


  METHOD get_po_attachment_list.

*&---------------------------------------------------------------------*
*& Lists the GOS attachments of a purchase order header (BUS2012)
*& WITHOUT reading the content, so the app can show the attachment
*& list cheaply and fetch one document only when the user taps it.
*&
*& CLASSNAME has to be passed as BAPIBDS01-CLASSNAME. A constant of
*& type SWO_OBJTYP raises CALL_FUNCTION_CONFLICT_TYPE here, because
*& classic function modules type-check their parameters strictly.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_bo_po    TYPE swo_objtyp VALUE 'BUS2012',
               lc_pdf_mime TYPE string     VALUE 'application/pdf'.

    DATA: lv_ebeln     TYPE ebeln,
          lv_classname TYPE bapibds01-classname,
          lv_objkey    TYPE swotobjid-objkey,
          lt_links     TYPE STANDARD TABLE OF bdn_con WITH DEFAULT KEY,
          ls_attach    TYPE ty_po_attach,
          ls_docdata   TYPE sofolenti1,
          lt_objhdr    TYPE STANDARD TABLE OF solisti1
                            WITH NON-UNIQUE DEFAULT KEY,
          lt_objcont   TYPE solix_tab,
          lv_dummy     TYPE string,
          lv_fname     TYPE string.

    CLEAR: et_attach, ev_count, ev_message.

    IF iv_ebeln IS INITIAL.
      ev_message = 'No purchase order given'.
      RETURN.
    ENDIF.

    lv_ebeln = |{ iv_ebeln ALPHA = IN }|.

    SELECT SINGLE ebeln FROM ekko
      WHERE ebeln = @lv_ebeln
      INTO @DATA(lv_chk).

    IF sy-subrc <> 0.
      ev_message = |Purchase order { lv_ebeln } does not exist|.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* GOS links on the PO header
*--------------------------------------------------------------------*
    lv_classname = lc_bo_po.
    lv_objkey    = lv_ebeln.

    CALL FUNCTION 'BDS_GOS_CONNECTIONS_GET'
      EXPORTING
        classname          = lv_classname
        objkey             = lv_objkey
      TABLES
        gos_connections    = lt_links
      EXCEPTIONS
        no_objects_found   = 1
        internal_error     = 2
        internal_gos_error = 3
        OTHERS             = 4.

    IF sy-subrc <> 0.
      CLEAR lt_links.
    ENDIF.

    IF lt_links IS INITIAL.
      ev_message = 'No attachment found on this purchase order'.
      RETURN.
    ENDIF.
    DATA: lv_doc_id1      TYPE sofolenti1-doc_id.
*--------------------------------------------------------------------*
* Header data per document - the content is NOT read here
*--------------------------------------------------------------------*
    LOOP AT lt_links INTO DATA(ls_link).

      CLEAR: ls_attach, ls_docdata, lt_objhdr, lt_objcont, lv_fname.

      IF ls_link-loio_id IS INITIAL.
        CONTINUE.
      ENDIF.
      lv_doc_id1 = ls_link-loio_id.
*     reading with a blank content table still returns the header
      CALL FUNCTION 'SO_DOCUMENT_READ_API1'
        EXPORTING
          document_id                = lv_doc_id1
        IMPORTING
          document_data              = ls_docdata
        TABLES
          object_header              = lt_objhdr
        EXCEPTIONS
          document_id_not_exist      = 1
          operation_no_authorization = 2
          x_error                    = 3
          OTHERS                     = 4.

      IF sy-subrc <> 0.
        CONTINUE.                        "unreadable document - skip it
      ENDIF.

*     --- original file name from the object header -------------------
      LOOP AT lt_objhdr INTO DATA(ls_hdr).
        IF ls_hdr-line CP '&SO_FILENAME=*'.
          SPLIT ls_hdr-line AT '=' INTO lv_dummy lv_fname.
        ENDIF.
      ENDLOOP.

      IF lv_fname IS INITIAL.
        lv_fname = ls_docdata-obj_descr.
      ENDIF.

      CONDENSE lv_fname.

      IF lv_fname IS NOT INITIAL AND to_lower( lv_fname ) NP '*.pdf'
                                 AND ls_docdata-obj_type = 'PDF'.
        lv_fname = |{ lv_fname }.pdf|.
      ENDIF.

      ls_attach-doc_id   = ls_link-loio_id.
      ls_attach-filename = lv_fname.
      ls_attach-descr    = ls_docdata-obj_descr.
      ls_attach-doc_type = ls_docdata-obj_type.
      ls_attach-doc_size = ls_docdata-doc_size.
      ls_attach-crdate   = ls_docdata-creat_date.
      ls_attach-crtime   = ls_docdata-creat_time.
      ls_attach-creator  = ls_docdata-owner_nam.

*     --- mime type, derived from the document type -------------------
      CASE ls_docdata-obj_type.
        WHEN 'PDF'. ls_attach-mimetype = lc_pdf_mime.
        WHEN 'JPG'. ls_attach-mimetype = 'image/jpeg'.
        WHEN 'PNG'. ls_attach-mimetype = 'image/png'.
        WHEN 'XLS'.
          ls_attach-mimetype =
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'.
        WHEN 'DOC'.
          ls_attach-mimetype =
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'.
        WHEN OTHERS.
          ls_attach-mimetype = lc_pdf_mime.
      ENDCASE.

      APPEND ls_attach TO et_attach.

    ENDLOOP.

    IF et_attach IS INITIAL.
      ev_message = 'No readable attachment found on this purchase order'.
      RETURN.
    ENDIF.

    SORT et_attach BY crdate DESCENDING crtime DESCENDING.

    ev_count   = lines( et_attach ).
    ev_message = |{ ev_count } attachment(s) found|.

  ENDMETHOD.


  METHOD mail_send.

*&---------------------------------------------------------------------*
*& Sends ONE mail covering every item passed in. Each item contributes
*& its own block to the body, and the document attached to its service
*& entry sheet (BUS2091) is added as a separate mail attachment.
*&
*& Body, repeated per item:
*&     ##1002413349
*&     Vendor:-229205
*&     InvoiceNo:-MDU/AT/25-26/0018
*&     InvoiceDate:-13.3.2026
*&     Amount:-4903
*&
*& The recipient comes from TVARVC ZMM_IBD_P2P_MAIL_ID; pass
*& IV_MAIL_ID to override it.
*&
*& ATTACHMENT TYPE
*&   SAPoffice writes &SO_FORMAT=BIN into the object header for any
*&   binary document, so reading the type back from there named the
*&   mail attachment ".BIN" and no client would open it. The stored
*&   document type (SOFOLENTI1-OBJ_TYPE) is used instead, with PDF as
*&   the fallback, and &SO_FILENAME is passed explicitly so the
*&   recipient always gets a proper ".pdf" file name.
*&
*& ATTACHMENT SIZE
*&   I_ATTACHMENT_SIZE must be the exact byte count. A wrong value
*&   truncates or pads the file and produces a PDF that downloads but
*&   will not open, so the size is recomputed with XSTRLEN.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_bo_ses    TYPE swo_objtyp VALUE 'BUS2091',
               lc_pdf_magic TYPE xstring    VALUE '25504446',   "%PDF
               lc_fallback  TYPE ad_smtpadr VALUE 'sayontan.das@emamigroup.com'.

*   one resolved attachment, collected before the document is built
    TYPES: BEGIN OF ty_att,
             lblni   TYPE essr-lblni,
             content TYPE solix_tab,
             ext     TYPE so_obj_tp,
             size    TYPE so_obj_len,
             subject TYPE so_obj_des,
             fname   TYPE string,
           END OF ty_att.

    DATA: lt_att       TYPE STANDARD TABLE OF ty_att WITH DEFAULT KEY,
          ls_att       TYPE ty_att,
          lv_classname TYPE bapibds01-classname,
          lv_objkey    TYPE swotobjid-objkey,
          lv_mail_id   TYPE ad_smtpadr,
          lv_lblni     TYPE essr-lblni,
          lt_links     TYPE TABLE OF bdn_con,
          ls_link      TYPE bdn_con,
          lv_doc_id    TYPE sofolenti1-doc_id,
          ls_docdata   TYPE sofolenti1,
          lt_objhdr    TYPE STANDARD TABLE OF solisti1
                            WITH NON-UNIQUE DEFAULT KEY,
          lt_objcont   TYPE solix_tab,
          lv_bytes     TYPE xstring,
          lt_text      TYPE soli_tab,
          ls_text_line TYPE soli,
          lt_att_hdr   TYPE soli_tab,
          ls_att_hdr   TYPE soli,
          lv_att_nam   TYPE string,
          lv_ext       TYPE so_obj_tp,
          lv_size      TYPE so_obj_len,
          lv_subject   TYPE so_obj_des,
          lv_vendor_c  TYPE char10,
          lv_date_c    TYPE char10,
          lv_dats_c    TYPE char8,
          lv_amount_c  TYPE char25,
          lv_amt_p     TYPE p LENGTH 13 DECIMALS 2,
          lv_amt_i     TYPE p LENGTH 13 DECIMALS 0,
          lv_po_list   TYPE string,
          lo_send_req  TYPE REF TO cl_bcs,
          lo_document  TYPE REF TO cl_document_bcs,
          lo_recipient TYPE REF TO if_recipient_bcs,
          lv_sent      TYPE abap_bool.

    CLEAR: ev_success, ev_message, ev_sent_count.

    IF it_items IS INITIAL.
      ev_message = 'Nothing to send'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 1. Recipient
*--------------------------------------------------------------------*
    IF iv_mail_id IS NOT INITIAL.
      lv_mail_id = iv_mail_id.
    ELSE.
      SELECT SINGLE low FROM tvarvc
        WHERE name = 'ZMM_IBD_P2P_MAIL_ID'
        INTO @DATA(lv_tvarv).

      IF sy-subrc = 0 AND lv_tvarv IS NOT INITIAL.
        lv_mail_id = lv_tvarv.
      ELSE.
        lv_mail_id = lc_fallback.
      ENDIF.
    ENDIF.

*--------------------------------------------------------------------*
* 2. Body block + attachment per item
*--------------------------------------------------------------------*
    CLEAR: lt_text, lt_att, lv_po_list.

    LOOP AT it_items INTO DATA(ls_item).

      IF ls_item-lblni IS INITIAL.
        CONTINUE.
      ENDIF.

      lv_lblni = ls_item-lblni.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = lv_lblni
        IMPORTING
          output = lv_lblni.

*     ---- body block ------------------------------------------------
      CLEAR: lv_vendor_c, lv_date_c, lv_dats_c,
             lv_amount_c, lv_amt_p, lv_amt_i.

*     vendor number without leading zeros
      lv_vendor_c = ls_item-lifnr.
      SHIFT lv_vendor_c LEFT DELETING LEADING '0'.

*     invoice date as dd.mm.yyyy without leading zeros
      IF ls_item-zinv_date IS NOT INITIAL.
        lv_dats_c = ls_item-zinv_date.
        CONCATENATE lv_dats_c+6(2) '.' lv_dats_c+4(2) '.' lv_dats_c(4)
               INTO lv_date_c.
        SHIFT lv_date_c LEFT DELETING LEADING '0'.
        REPLACE ALL OCCURRENCES OF '.0' IN lv_date_c WITH '.'.
      ENDIF.

*     amount without thousand separator; decimals only when non-zero.
*     dropped arithmetically so the result does not depend on the
*     decimal notation of the user profile
      lv_amt_p = ls_item-zzinv_amt.
      IF frac( lv_amt_p ) = 0.
        lv_amt_i    = lv_amt_p.
        lv_amount_c = lv_amt_i.
      ELSE.
        lv_amount_c = lv_amt_p.
      ENDIF.
      CONDENSE lv_amount_c NO-GAPS.

      CLEAR ls_text_line.
      ls_text_line-line = |##{ lv_lblni }|.
      APPEND ls_text_line TO lt_text.

      CLEAR ls_text_line.
      ls_text_line-line = |Vendor:-{ lv_vendor_c }|.
      APPEND ls_text_line TO lt_text.

      CLEAR ls_text_line.
      ls_text_line-line = |InvoiceNo:-{ ls_item-zzinv_no }|.
      APPEND ls_text_line TO lt_text.

      CLEAR ls_text_line.
      ls_text_line-line = |InvoiceDate:-{ lv_date_c }|.
      APPEND ls_text_line TO lt_text.

      CLEAR ls_text_line.
      ls_text_line-line = |Amount:-{ lv_amount_c }|.
      APPEND ls_text_line TO lt_text.

*     blank separator between items
      CLEAR ls_text_line.
      APPEND ls_text_line TO lt_text.

*     ---- subject line accumulator ----------------------------------
      IF lv_po_list IS INITIAL.
        lv_po_list = |{ ls_item-ebeln }/{ ls_item-ebelp }|.
      ELSE.
        lv_po_list = |{ lv_po_list }, { ls_item-ebeln }/{ ls_item-ebelp }|.
      ENDIF.

*     ---- GOS attachment on this entry sheet ------------------------
      CLEAR: lt_links, lt_objhdr, lt_objcont, lv_bytes,
             ls_docdata, lv_ext, lv_size, lv_doc_id.

      lv_classname = lc_bo_ses.        "swo_objtyp -> bapibds01-classname
      lv_objkey    = lv_lblni.

      CALL FUNCTION 'BDS_GOS_CONNECTIONS_GET'
        EXPORTING
          classname       = 'BUS2091'
          objkey          = lv_objkey
        TABLES
          gos_connections = lt_links
        EXCEPTIONS
          OTHERS          = 1.
      IF sy-subrc <> 0.
        CLEAR lt_links.
      ENDIF.

      IF lt_links IS INITIAL.
        CONTINUE.                      "no document - body block stays
      ENDIF.

*     the first attachment of the entry sheet is the invoice
      READ TABLE lt_links INTO ls_link INDEX 1.
      lv_doc_id = ls_link-loio_id.

      CALL FUNCTION 'SO_DOCUMENT_READ_API1'
        EXPORTING
          document_id   = lv_doc_id
        IMPORTING
          document_data = ls_docdata
        TABLES
          object_header = lt_objhdr
          contents_hex  = lt_objcont
        EXCEPTIONS
          OTHERS        = 1.
      IF sy-subrc <> 0 OR lt_objcont IS INITIAL.
        CONTINUE.
      ENDIF.
      DATA:lv_doc_size TYPE i.
      lv_doc_size = ls_docdata-doc_size.
*     ---- exact byte count ------------------------------------------
*     SOLIX rows are 255 bytes each, so the raw table over-states the
*     length. Rebuilding the xstring gives the true size.
      CALL FUNCTION 'SCMS_BINARY_TO_XSTRING'
        EXPORTING
          input_length = lv_doc_size
        IMPORTING
          buffer       = lv_bytes
        TABLES
          binary_tab   = lt_objcont.

      IF lv_bytes IS INITIAL.
        CONTINUE.
      ENDIF.

      lv_size = xstrlen( lv_bytes ).

*     ---- refuse a damaged PDF --------------------------------------
      IF xstrlen( lv_bytes ) > 4 AND lv_bytes(4) <> lc_pdf_magic.
        CONTINUE.
      ENDIF.

*     ---- document type ---------------------------------------------
*     NOT from &SO_FORMAT - that reads BIN for binary content
      lv_ext = ls_docdata-obj_type.

      IF lv_ext IS INITIAL OR lv_ext = 'BIN' OR lv_ext = 'EXT'
                           OR lv_ext = 'RAW'.
        lv_ext = 'PDF'.
      ENDIF.

*     ---- file name the recipient will see --------------------------
      lv_att_nam = |Invoice_{ ls_item-ebeln }_{ ls_item-ebelp }|.
      IF to_lower( lv_att_nam ) NP '*.pdf'.
        lv_att_nam = |{ lv_att_nam }.pdf|.
      ENDIF.

      CLEAR ls_att.
      ls_att-lblni   = lv_lblni.
      ls_att-content = lt_objcont.
      ls_att-ext     = lv_ext.
      ls_att-size    = lv_size.
      ls_att-subject = lv_att_nam.
      ls_att-fname   = lv_att_nam.
      APPEND ls_att TO lt_att.

    ENDLOOP.

    IF lt_text IS INITIAL.
      ev_message = 'No valid item to send'.
      RETURN.
    ENDIF.

    IF lt_att IS INITIAL.
      ev_message = 'No usable attachment found on any of the entry sheets'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 3. Send one mail carrying every block and every attachment
*--------------------------------------------------------------------*
    IF lines( it_items ) = 1.
      lv_subject = |PO { lv_po_list } - Service Entry Sheet|.
    ELSE.
      lv_subject = |Service Entry Sheets - { lines( it_items ) } PO items|.
    ENDIF.

    TRY.
        lo_send_req = cl_bcs=>create_persistent( ).

        lo_document = cl_document_bcs=>create_document(
                        i_type    = 'RAW'
                        i_text    = lt_text
                        i_subject = lv_subject ).

        IF lo_send_req IS NOT BOUND OR lo_document IS NOT BOUND.
          ev_message = 'Mail document could not be created'.
          RETURN.
        ENDIF.

*       one attachment per entry sheet
        LOOP AT lt_att INTO ls_att.

          CLEAR: lt_att_hdr, ls_att_hdr.

*         &SO_FILENAME is what most clients use to name the saved file
          ls_att_hdr-line = |&SO_FILENAME={ ls_att-fname }|.
          APPEND ls_att_hdr TO lt_att_hdr.

          lo_document->add_attachment(
            i_attachment_type    = ls_att-ext
            i_attachment_subject = ls_att-subject
            i_attachment_size    = ls_att-size
            i_att_content_hex    = ls_att-content
            i_attachment_header  = lt_att_hdr ).

        ENDLOOP.

        lo_send_req->set_document( lo_document ).

        lo_recipient = cl_cam_address_bcs=>create_internet_address( lv_mail_id ).

        IF lo_recipient IS NOT BOUND.
          ev_message = |Recipient { lv_mail_id } could not be resolved|.
          RETURN.
        ENDIF.

        lo_send_req->add_recipient(
          i_recipient = lo_recipient
          i_express   = 'X' ).

        lo_send_req->set_send_immediately( 'X' ).

        lv_sent = lo_send_req->send( ).

      CATCH cx_bcs INTO DATA(lx_bcs).
        CLEAR lv_sent.
        ev_message = lx_bcs->get_text( ).
        RETURN.
    ENDTRY.

    IF lv_sent = abap_true.
      COMMIT WORK.
      ev_success    = abap_true.
      ev_sent_count = lines( lt_att ).
      ev_message    = |Mail sent to { lv_mail_id } with { ev_sent_count } attachment(s)|.
    ELSE.
      ev_message = 'Error while sending the mail'.
    ENDIF.

  ENDMETHOD.


  METHOD parse_srv_po_excel.

*&---------------------------------------------------------------------*
*& Reads the uploaded .xlsx and maps the column layout of the old
*& ZALSM upload onto TY_SRV_ROW.
*&
*& The original program used ZALSM_EXCEL_TO_INTERNAL_TABLEN, which
*& reads from the PRESENTATION server. That cannot run inside OData,
*& so the workbook is parsed from the xstring instead. The column
*& order is unchanged, so the same template still works.
*&
*& Column layout (row 1 is the header and is skipped):
*&   A LIFNR   B BUKRS   C TXZ01   D SALES   E MENGE   F GR_PRICE
*&   G MEINS   H WERKS   I STEUC   J SAKTO   K KOSTL   L MWSKZ
*&   M WAERS   N VPER_START (DD.MM.YYYY)     O VPER_END
*&   P BSART   Q EKORG   R EKGRP   S ZTERM   T INCO1   U INCO2
*&   V PO_ID   W ORDERID  X EINDT (optional, DD.MM.YYYY)
*&---------------------------------------------------------------------*

    DATA: lo_excel  TYPE REF TO cl_fdt_xl_spreadsheet,
          lr_data   TYPE REF TO data,
          lt_sheets TYPE if_fdt_doc_spreadsheet=>t_worksheet_names,
          ls_row    TYPE ty_srv_row,
          lv_idx    TYPE i,
          lv_cell   TYPE string,
          lv_num    TYPE string.

    FIELD-SYMBOLS: <lt_tab>  TYPE STANDARD TABLE,
                   <ls_line> TYPE any,
                   <lv_fld>  TYPE any.

    CLEAR: et_rows, ev_success, ev_message.

    IF iv_content IS INITIAL.
      ev_message = 'The uploaded file is empty'.
      RETURN.
    ENDIF.

*   --- open the workbook --------------------------------------------
    TRY.
        lo_excel = NEW cl_fdt_xl_spreadsheet(
                     document_name = iv_filename
                     xdocument     = iv_content ).

        lo_excel->if_fdt_doc_spreadsheet~get_worksheet_names(
          IMPORTING worksheet_names = lt_sheets ).

        IF lt_sheets IS INITIAL.
          ev_message = 'The workbook contains no worksheet'.
          RETURN.
        ENDIF.

        lr_data = lo_excel->if_fdt_doc_spreadsheet~get_itab_from_worksheet(
                    worksheet_name = lt_sheets[ 1 ] ).

      CATCH cx_root INTO DATA(lx_xl).
        ev_message = |The file could not be read as an Excel workbook: { lx_xl->get_text( ) }|.
        RETURN.
    ENDTRY.

    IF lr_data IS NOT BOUND.
      ev_message = 'The worksheet could not be read'.
      RETURN.
    ENDIF.

    ASSIGN lr_data->* TO <lt_tab>.
    IF <lt_tab> IS NOT ASSIGNED OR lines( <lt_tab> ) < 2.
      ev_message = 'The worksheet holds no data rows'.
      RETURN.
    ENDIF.

*   --- map the columns ----------------------------------------------
    LOOP AT <lt_tab> ASSIGNING <ls_line>.

      lv_idx = sy-tabix.
      IF lv_idx = 1.
        CONTINUE.                          "header row
      ENDIF.

      CLEAR ls_row.
      ls_row-rowno = lv_idx.

      DEFINE _cell.
        CLEAR lv_cell.
        ASSIGN COMPONENT &1 OF STRUCTURE <ls_line> TO <lv_fld>.
        IF <lv_fld> IS ASSIGNED.
          lv_cell = <lv_fld>.
          REPLACE ALL OCCURRENCES OF '\N' IN lv_cell WITH space.
          CONDENSE lv_cell.
        ENDIF.
      END-OF-DEFINITION.

      _cell 1.  ls_row-lifnr = |{ lv_cell ALPHA = IN }|.
      _cell 2.  ls_row-bukrs = lv_cell.
      _cell 3.  ls_row-txz01 = lv_cell.

*     --- numeric cells ----------------------------------------------
      _cell 4.
      lv_num = lv_cell. CONDENSE lv_num NO-GAPS.
      REPLACE ALL OCCURRENCES OF ',' IN lv_num WITH ''.
      IF lv_num CO '0123456789.' AND lv_num IS NOT INITIAL.
        ls_row-sales = lv_num.
      ENDIF.

      _cell 5.
      lv_num = lv_cell. CONDENSE lv_num NO-GAPS.
      REPLACE ALL OCCURRENCES OF ',' IN lv_num WITH ''.
      IF lv_num CO '0123456789.' AND lv_num IS NOT INITIAL.
        ls_row-menge = lv_num.
      ELSE.
        ls_row-type    = 'E'.
        ls_row-message = |Quantity "{ lv_cell }" is not numeric|.
      ENDIF.

      _cell 6.
      lv_num = lv_cell. CONDENSE lv_num NO-GAPS.
      REPLACE ALL OCCURRENCES OF ',' IN lv_num WITH ''.
      IF lv_num CO '0123456789.' AND lv_num IS NOT INITIAL.
        ls_row-gr_price = lv_num.
      ELSEIF ls_row-type IS INITIAL.
        ls_row-type    = 'E'.
        ls_row-message = |Honorarium amount "{ lv_cell }" is not numeric|.
      ENDIF.

      _cell 7.  ls_row-meins = lv_cell.
      _cell 8.  ls_row-werks = lv_cell.
      _cell 9.  ls_row-steuc = lv_cell.
      _cell 10.
      IF lv_cell IS NOT INITIAL.
        ls_row-sakto = |{ lv_cell ALPHA = IN }|.
      ENDIF.
      _cell 11.
      IF lv_cell IS NOT INITIAL.
        ls_row-kostl = |{ lv_cell ALPHA = IN }|.
      ENDIF.
      _cell 12. ls_row-mwskz = lv_cell.
      _cell 13. ls_row-waers = lv_cell.
      _cell 14. ls_row-vper_start = lv_cell.
      _cell 15. ls_row-vper_end   = lv_cell.
      _cell 16. ls_row-bsart = lv_cell.
      _cell 17. ls_row-ekorg = lv_cell.
      _cell 18. ls_row-ekgrp = lv_cell.
      _cell 19. ls_row-zterm = lv_cell.
      _cell 20. ls_row-inco1 = lv_cell.
      _cell 21. ls_row-inco2 = lv_cell.

      _cell 22.
      lv_num = lv_cell. CONDENSE lv_num NO-GAPS.
      IF lv_num CO '0123456789' AND lv_num IS NOT INITIAL.
        ls_row-po_id = lv_num.
      ELSE.
        ls_row-po_id = 1.                  "default, one PO per vendor
      ENDIF.

      _cell 23.
      IF lv_cell IS NOT INITIAL.
        ls_row-orderid = |{ lv_cell ALPHA = IN }|.
      ENDIF.

*     --- optional delivery date, DD.MM.YYYY --------------------------
      _cell 24.
      IF lv_cell IS NOT INITIAL.
        CONDENSE lv_cell NO-GAPS.
        IF strlen( lv_cell ) = 10 AND lv_cell+2(1) = '.'.
          CONCATENATE lv_cell+6(4) lv_cell+3(2) lv_cell(2) INTO ls_row-eindt.
        ELSEIF strlen( lv_cell ) = 8 AND lv_cell CO '0123456789'.
          ls_row-eindt = lv_cell.
        ENDIF.
      ENDIF.

*     skip a completely empty line
      IF ls_row-lifnr IS INITIAL AND ls_row-txz01 IS INITIAL.
        CONTINUE.
      ENDIF.

      APPEND ls_row TO et_rows.

    ENDLOOP.

    IF et_rows IS INITIAL.
      ev_message = 'No data row could be read from the worksheet'.
      RETURN.
    ENDIF.

    ev_success = abap_true.
    ev_message = |{ lines( et_rows ) } row(s) read|.

  ENDMETHOD.


  METHOD read_file_from_al11.

*&---------------------------------------------------------------------*
*& Reads a document from /sftproot/testdir/.
*&
*& The stored name is used AS IS. Because legacy rows exist both with
*& and without the .pdf suffix, the same name with .pdf added or
*& removed is tried as a fallback. EV_FILENAME returns the spelling
*& that actually opened.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_dir       TYPE string  VALUE '/sftproot/testdir/',
               lc_pdf_magic TYPE xstring VALUE '25504446'.       "%PDF

    DATA: lt_try   TYPE STANDARD TABLE OF string WITH EMPTY KEY,
          lv_try   TYPE string,
          lv_cut   TYPE i,
          lv_path  TYPE string,
          lv_chunk TYPE xstring,
          lv_len   TYPE i,
          lv_subrc TYPE sy-subrc,
          lv_msg   TYPE string.

    CLEAR: ev_filename, ev_content.

    IF iv_filename IS INITIAL.
      RETURN.
    ENDIF.

*   a stored name must never contain a path
    IF iv_filename CS '/' OR iv_filename CS '\' OR iv_filename CS '..'.
      RETURN.
    ENDIF.

*   --- candidate names, in order of preference ----------------------
    APPEND iv_filename TO lt_try.                    "exactly as stored

    IF to_lower( iv_filename ) NP '*.pdf'.
      APPEND |{ iv_filename }.pdf| TO lt_try.
    ELSE.
      lv_cut = strlen( iv_filename ) - 4.
      IF lv_cut > 0.
        APPEND iv_filename(lv_cut) TO lt_try.
      ENDIF.
    ENDIF.

*   --- try each spelling until one opens ----------------------------
    LOOP AT lt_try INTO lv_try.

      CLEAR ev_content.
      lv_path = |{ lc_dir }{ lv_try }|.

      OPEN DATASET lv_path FOR INPUT IN BINARY MODE MESSAGE lv_msg.
      IF sy-subrc <> 0.
        CONTINUE.
      ENDIF.

      DO.
        CLEAR lv_chunk.
        READ DATASET lv_path INTO lv_chunk MAXIMUM LENGTH 8192
                                           ACTUAL  LENGTH lv_len.
        lv_subrc = sy-subrc.               "capture BEFORE the IF

        IF lv_len > 0.
          CONCATENATE ev_content lv_chunk(lv_len)
                 INTO ev_content IN BYTE MODE.
        ENDIF.

        IF lv_subrc <> 0.
          EXIT.
        ENDIF.
      ENDDO.

      CLOSE DATASET lv_path.

      IF ev_content IS INITIAL.
        CONTINUE.
      ENDIF.

*     refuse a damaged PDF
      IF xstrlen( ev_content ) > 4 AND ev_content(4) <> lc_pdf_magic.
        CLEAR ev_content.
        CONTINUE.
      ENDIF.

      ev_filename = lv_try.
      RETURN.                              "found

    ENDLOOP.

    CLEAR ev_content.

  ENDMETHOD.


  METHOD read_po_attachment.

*&---------------------------------------------------------------------*
*& Reads ONE attachment of a purchase order header and returns the
*& raw bytes.
*&
*& IV_DOC_ID identifies the document. Leave it initial to get the most
*& recently attached one.
*&
*& The document id is always verified against the PO's own GOS links
*& before it is read, so a caller cannot pass an arbitrary SAPoffice
*& id and pull a document belonging to a different object.
*&
*& EV_CONTENT holds RAW BYTES. Assign it straight to an Edm.Binary
*& property - Gateway base64-encodes it when it serialises the
*& response. Encoding it here as well produces an empty field.
*&---------------------------------------------------------------------*

    CONSTANTS lc_pdf_mime TYPE string VALUE 'application/pdf'.

    DATA: lv_doc_id  TYPE sofolenti1-doc_id,
          lt_attach  TYPE tt_po_attach,
          ls_attach  TYPE ty_po_attach,
          ls_docdata TYPE sofolenti1,
          lt_objhdr  TYPE STANDARD TABLE OF solisti1
                          WITH NON-UNIQUE DEFAULT KEY,
          lt_objcont TYPE solix_tab,
          lv_len     TYPE i.

    CLEAR: ev_filename, ev_mimetype, ev_content, ev_success, ev_message.

*--------------------------------------------------------------------*
* 1. The document must belong to THIS purchase order
*--------------------------------------------------------------------*
    me->get_po_attachment_list(
      EXPORTING iv_ebeln   = iv_ebeln
      IMPORTING et_attach  = lt_attach
                ev_message = DATA(lv_list_msg) ).

    IF lt_attach IS INITIAL.
      ev_message = lv_list_msg.
      RETURN.
    ENDIF.

    IF iv_doc_id IS NOT INITIAL.
      READ TABLE lt_attach INTO ls_attach
           WITH KEY doc_id = iv_doc_id.
      IF sy-subrc <> 0.
        ev_message = 'The document does not belong to this purchase order'.
        RETURN.
      ENDIF.
    ELSE.
*     the list is sorted newest first
      READ TABLE lt_attach INTO ls_attach INDEX 1.
    ENDIF.

    lv_doc_id = ls_attach-doc_id.

*--------------------------------------------------------------------*
* 2. Read the content
*--------------------------------------------------------------------*
    CALL FUNCTION 'SO_DOCUMENT_READ_API1'
      EXPORTING
        document_id                = lv_doc_id
      IMPORTING
        document_data              = ls_docdata
      TABLES
        object_header              = lt_objhdr
        contents_hex               = lt_objcont
      EXCEPTIONS
        document_id_not_exist      = 1
        operation_no_authorization = 2
        x_error                    = 3
        OTHERS                     = 4.

    IF sy-subrc <> 0.
      ev_message = |The attachment could not be read, sy-subrc = { sy-subrc }|.
      RETURN.
    ENDIF.

    IF lt_objcont IS INITIAL.
      ev_message = 'The attachment holds no content'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 3. Binary table -> xstring, trimmed to the real length
*--------------------------------------------------------------------*
*   SOLIX rows are 255 bytes each, so the raw table over-states the
*   size. DOC_SIZE is what trims the last partial row.
    lv_len = ls_docdata-doc_size.

    IF lv_len <= 0.
      lv_len = lines( lt_objcont ) * 255.
    ENDIF.

    CALL FUNCTION 'SCMS_BINARY_TO_XSTRING'
      EXPORTING
        input_length = lv_len
      IMPORTING
        buffer       = ev_content
      TABLES
        binary_tab   = lt_objcont.

    IF ev_content IS INITIAL.
      ev_message = 'The attachment could not be converted'.
      RETURN.
    ENDIF.

    ev_filename = ls_attach-filename.
    ev_mimetype = COND #( WHEN ls_attach-mimetype CS '/'
                          THEN ls_attach-mimetype
                          ELSE lc_pdf_mime ).
    ev_success  = abap_true.
    ev_message  = |{ xstrlen( ev_content ) } byte(s) read|.

  ENDMETHOD.


  METHOD release_po.

*&---------------------------------------------------------------------*
*& Releases every remaining level of the release strategy.
*&
*& The number of codes in the strategy is the number of T16FK rows
*& minus one. FRGZU is re-read from the database after each pass, so
*& the next code is always derived from the PO's real state.
*&---------------------------------------------------------------------*

    DATA: lv_ebeln       TYPE ebeln,
          lv_frgzu       TYPE ekko-frgzu,
          lv_level       TYPE i,
          lv_index       TYPE i,
          lv_total       TYPE i,
          lv_rel_code    TYPE bapimmpara-po_rel_cod,
          lv_rel_status  TYPE bapimmpara-rel_status,
          lv_rel_ind     TYPE bapimmpara-rel_ind,
          lv_ret_code    TYPE sy-subrc,
          lv_guard       TYPE i,
          lt_release_fin TYPE STANDARD TABLE OF bapirlcopo WITH DEFAULT KEY,
          ls_release_fin TYPE bapirlcopo,
          ls_rel_info    TYPE bapirlgnpo,
          ls_rel_posted  TYPE bapirlcopo,
          lt_return      TYPE STANDARD TABLE OF bapireturn WITH DEFAULT KEY.

    CLEAR: ev_levels_set, ev_success, ev_message.

    IF iv_ebeln IS INITIAL.
      ev_message = 'No purchase order given'.
      RETURN.
    ENDIF.

    lv_ebeln = |{ iv_ebeln ALPHA = IN }|.

    SELECT SINGLE ebeln, frgzu, frggr, frgsx FROM ekko
      WHERE ebeln = @lv_ebeln
      INTO @DATA(ls_ekko).

    IF sy-subrc <> 0.
      ev_message = |Purchase order { lv_ebeln } does not exist|.
      RETURN.
    ENDIF.

    IF ls_ekko-frgsx IS INITIAL.
      ev_success = abap_true.
      ev_message = 'No release strategy assigned - nothing to release'.
      RETURN.
    ENDIF.

*   --- how many codes does this strategy have? ----------------------
    SELECT COUNT(*) FROM t16fk
      WHERE frggr = @ls_ekko-frggr
        AND frgsx = @ls_ekko-frgsx
      INTO @DATA(lv_t16fk_cnt).

    IF lv_t16fk_cnt > 0.
      lv_total = lv_t16fk_cnt - 1.
    ELSE.
      CLEAR lv_total.
    ENDIF.

*--------------------------------------------------------------------*
* Release one level per pass
*--------------------------------------------------------------------*
    CLEAR lv_guard.

    DO.

      lv_guard = lv_guard + 1.
      IF lv_guard > 9.
        ev_message = 'Release levels could not be set - aborted after 9 passes'.
        EXIT.
      ENDIF.

      SELECT SINGLE frgzu FROM ekko
        WHERE ebeln = @lv_ebeln
        INTO @lv_frgzu.

      lv_level = count( val = lv_frgzu sub = 'X' ).
      lv_index = lv_level + 1.

      IF lv_total > 0 AND lv_index > lv_total.
        EXIT.                              "fully released
      ENDIF.

      CLEAR: ls_rel_info, ls_rel_posted, lt_release_fin,
             ls_release_fin, lt_return, lv_rel_code.

      CALL FUNCTION 'BAPI_PO_GETRELINFO'
        EXPORTING
          purchaseorder          = lv_ebeln
        IMPORTING
          general_release_info   = ls_rel_info
          release_already_posted = ls_rel_posted
        TABLES
          release_final          = lt_release_fin
          return                 = lt_return.

      READ TABLE lt_release_fin INTO ls_release_fin
           WITH KEY po_number = lv_ebeln.
      IF sy-subrc <> 0.
        ev_message = 'Release information could not be determined'.
        EXIT.
      ENDIF.

      CASE lv_index.
        WHEN 1. lv_rel_code = ls_release_fin-rel_code1.
        WHEN 2. lv_rel_code = ls_release_fin-rel_code2.
        WHEN 3. lv_rel_code = ls_release_fin-rel_code3.
        WHEN OTHERS.
          CLEAR lv_rel_code.
      ENDCASE.

      IF lv_rel_code IS INITIAL.
        IF ev_levels_set = 0.
          ev_message = |No release code found for level { lv_index }|.
        ENDIF.
        EXIT.
      ENDIF.

      CLEAR lt_return.
      CALL FUNCTION 'BAPI_PO_RELEASE'
        EXPORTING
          purchaseorder          = lv_ebeln
          po_rel_code            = lv_rel_code
          use_exceptions         = space
        IMPORTING
          rel_status_new         = lv_rel_status
          rel_indicator_new      = lv_rel_ind
          ret_code               = lv_ret_code
        TABLES
          return                 = lt_return
        EXCEPTIONS
          authority_check_fail   = 1
          document_not_found     = 2
          enqueue_fail           = 3
          prerequisite_fail      = 4
          release_already_posted = 5
          responsibility_fail    = 6
          OTHERS                 = 7.

      IF sy-subrc <> 0
      OR lv_ret_code <> 0
      OR line_exists( lt_return[ type = 'E' ] )
      OR line_exists( lt_return[ type = 'A' ] ).

        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.

        READ TABLE lt_return INTO DATA(ls_ret) WITH KEY type = 'E'.
        IF sy-subrc = 0 AND ls_ret-message IS NOT INITIAL.
          ev_message = ls_ret-message.
        ELSE.
          ev_message = |Release code { lv_rel_code } could not be set|.
        ENDIF.
        EXIT.
      ENDIF.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

      ev_levels_set = ev_levels_set + 1.

      IF lv_total = 0.
        EXIT.                              "level count unknown - one pass only
      ENDIF.

    ENDDO.

    IF ev_levels_set > 0.
      ev_success = abap_true.
      ev_message = |Released - { ev_levels_set } level(s) processed|.
    ELSEIF ev_message IS INITIAL.
      ev_success = abap_true.
      ev_message = 'Purchase order is already released at all levels'.
    ENDIF.

  ENDMETHOD.


  METHOD reverse_entry_sheet.

*&---------------------------------------------------------------------*
*& Revokes acceptance of a service entry sheet and deletes it.
*&
*& BAPI_ENTRYSHEET_DELETE revokes the acceptance itself, so the ML81
*& batch input is only attempted when IV_USE_BDC is set. Note that
*& CALL TRANSACTION needs a dialog work process - inside an OData
*& call (RFC-served background task) it will not work reliably, so
*& leave IV_USE_BDC initial when calling from DPC_EXT.
*&---------------------------------------------------------------------*

    DATA: lv_lblni    TYPE essr-lblni,
          lv_date_str TYPE char10,
          lv_row      TYPE i,
          lv_row_char TYPE numc2,
          lv_cursor   TYPE char20,
          lv_bdc_ok   TYPE abap_bool,
          lt_bdcdata  TYPE STANDARD TABLE OF bdcdata WITH DEFAULT KEY,
          ls_bdcdata  TYPE bdcdata,
          lt_msg      TYPE STANDARD TABLE OF bdcmsgcoll WITH DEFAULT KEY.

    CLEAR: ev_success, ev_message, et_return.

*--------------------------------------------------------------------*
* 1. Validate the entry sheet
*--------------------------------------------------------------------*
    IF iv_lblni IS INITIAL.
      ev_message = 'No service entry sheet assigned'.
      RETURN.
    ENDIF.

    lv_lblni = iv_lblni.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_lblni
      IMPORTING
        output = lv_lblni.

    SELECT SINGLE lblni, ebeln, ebelp, kzabn, loekz
      FROM essr
      WHERE lblni = @lv_lblni
      INTO @DATA(ls_essr).

    IF sy-subrc <> 0.
      ev_message = |Entry sheet { lv_lblni } does not exist|.
      RETURN.
    ENDIF.

    IF ls_essr-loekz = 'X'.
      ev_success = abap_true.               "already deleted - nothing to do
      ev_message = |Entry sheet { lv_lblni } is already deleted|.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 2. Optional: revoke acceptance through ML81 (dialog only)
*    The list row that carries the entry sheet is not known in
*    advance, so rows 3..10 are tried in turn.
*--------------------------------------------------------------------*
    IF iv_use_bdc = abap_true AND ls_essr-kzabn = 'X'.

      WRITE sy-datum TO lv_date_str.
      CLEAR lv_bdc_ok.

      DO 8 TIMES.

        lv_row      = sy-index + 2.          "rows 3 .. 10
        lv_row_char = lv_row.
        CONCATENATE lv_row_char '/11' INTO lv_cursor.

        CLEAR: lt_bdcdata, lt_msg.

*       1. Screen 1000 : initial selection screen
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'RM11RL00'.
        ls_bdcdata-dynpro   = '1000'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'S_LBLNI-LOW'.
        ls_bdcdata-fval = lv_lblni.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'P_LIST'.
        ls_bdcdata-fval = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'P_LISTU'.
        ls_bdcdata-fval = 'ENTRY1'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'P_PDATUM'.
        ls_bdcdata-fval = lv_date_str.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=ONLI'.
        APPEND ls_bdcdata TO lt_bdcdata.

*       2. Screen 0120 : list output, dynamic row click
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'SAPMSSY0'.
        ls_bdcdata-dynpro   = '0120'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_CURSOR'.
        ls_bdcdata-fval = lv_cursor.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=SELD'.
        APPEND ls_bdcdata TO lt_bdcdata.

*       3. Screen 0210 : navigate into the SES details
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'SAPLMLSP'.
        ls_bdcdata-dynpro   = '0210'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=ESB'.
        APPEND ls_bdcdata TO lt_bdcdata.

*       4. Screen 0100 : revoke acceptance
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'SAPLMLSR'.
        ls_bdcdata-dynpro   = '0100'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=ACCR'.
        APPEND ls_bdcdata TO lt_bdcdata.

*       5. Screen 0100 : save
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'SAPLMLSR'.
        ls_bdcdata-dynpro   = '0100'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=SAVE'.
        APPEND ls_bdcdata TO lt_bdcdata.

*       6. Screen 0300 : confirm save
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'SAPLSPO1'.
        ls_bdcdata-dynpro   = '0300'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=YES'.
        APPEND ls_bdcdata TO lt_bdcdata.

*       7. Screen 0110 : reversal dates
        CLEAR ls_bdcdata.
        ls_bdcdata-program  = 'SAPLMLSR'.
        ls_bdcdata-dynpro   = '0110'.
        ls_bdcdata-dynbegin = 'X'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'IMKPF-BLDAT'.
        ls_bdcdata-fval = lv_date_str.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'IMKPF-BUDAT'.
        ls_bdcdata-fval = lv_date_str.
        APPEND ls_bdcdata TO lt_bdcdata.

        CLEAR ls_bdcdata.
        ls_bdcdata-fnam = 'BDC_OKCODE'.
        ls_bdcdata-fval = '=ENTE'.
        APPEND ls_bdcdata TO lt_bdcdata.

        CALL TRANSACTION 'ML81' USING lt_bdcdata
                                MODE   'N'
                                UPDATE 'S'
                                MESSAGES INTO lt_msg.

        IF NOT line_exists( lt_msg[ msgtyp = 'E' ] ) AND
           NOT line_exists( lt_msg[ msgtyp = 'A' ] ).
          lv_bdc_ok = abap_true.
          EXIT.
        ENDIF.

      ENDDO.

*     the BDC failing is not fatal - the delete BAPI revokes
*     acceptance itself, so fall through and let it try
      IF lv_bdc_ok = abap_false.
        ev_message = 'Acceptance could not be revoked in ML81'.
      ENDIF.

    ENDIF.

*--------------------------------------------------------------------*
* 3. Delete the entry sheet
*--------------------------------------------------------------------*
    CALL FUNCTION 'BAPI_ENTRYSHEET_DELETE'
      EXPORTING
        entrysheet = lv_lblni
      TABLES
        return     = et_return.

*   SY-SUBRC is meaningless after a BAPI - the RETURN table decides
    IF line_exists( et_return[ type = 'E' ] ) OR
       line_exists( et_return[ type = 'A' ] ).

      CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.

      ev_success = abap_false.
      READ TABLE et_return INTO DATA(ls_ret) WITH KEY type = 'E'.
      IF sy-subrc = 0 AND ls_ret-message IS NOT INITIAL.
        ev_message = ls_ret-message.
      ELSE.
        ev_message = 'Service entry sheet could not be deleted'.
      ENDIF.
      RETURN.
    ENDIF.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = 'X'.

    ev_success = abap_true.
    ev_message = |Service entry sheet { lv_lblni } revoked and deleted|.

  ENDMETHOD.


  METHOD store_file_on_al11.

*&---------------------------------------------------------------------*
*& Writes the uploaded document to the application server as
*&   /sftproot/testdir/EBELN_EBELP_<basename>.<ext>
*& and returns the EXACT name that was written, so the caller can
*& store it verbatim in ZIBD_SES_PRO_LOG-FILENAME.
*&
*& IV_CONTENT holds the RAW BYTES. The OData property is Edm.Binary,
*& so Gateway has already base64-decoded it - decoding again produced
*& the corrupted files previously seen on AL11.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_dir       TYPE string  VALUE '/sftproot/testdir/',
               lc_pdf_mime  TYPE string  VALUE 'application/pdf',
               lc_pdf_magic TYPE xstring VALUE '25504446',      "%PDF
               lc_allowed   TYPE string
                 VALUE 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-'.

    DATA: lv_base     TYPE string,
          lv_ext      TYPE string,
          lv_cut      TYPE i,
          lv_name     TYPE string,
          lv_clean    TYPE string,
          lv_char     TYPE c LENGTH 1,
          lv_i        TYPE i,
          lv_fullpath TYPE string,
          lv_msg      TYPE string,
          lt_part     TYPE STANDARD TABLE OF string WITH EMPTY KEY.

    CLEAR: ev_filename, ev_mimetype, ev_success.

    IF iv_content IS INITIAL OR iv_filename IS INITIAL.
      RETURN.
    ENDIF.

*   refuse anything that is not actually a PDF
    IF xstrlen( iv_content ) > 4 AND iv_content(4) <> lc_pdf_magic.
      RETURN.
    ENDIF.

*   --- split the original name into base + extension ----------------
    lv_base = iv_filename.

    IF lv_base CS '.'.
      SPLIT lv_base AT '.' INTO TABLE lt_part.
      READ TABLE lt_part INTO lv_ext INDEX lines( lt_part ).
      lv_cut = strlen( lv_base ) - strlen( lv_ext ) - 1.
      IF lv_cut > 0.
        lv_base = lv_base(lv_cut).
      ENDIF.
    ENDIF.

*   --- EBELN _ EBELP _ basename -------------------------------------
    lv_name = |{ iv_ebeln }_{ iv_ebelp }_{ lv_base }|.

*   --- strip anything that could break the path ---------------------
    CLEAR lv_clean.
    DO strlen( lv_name ) TIMES.
      lv_i    = sy-index - 1.
      lv_char = lv_name+lv_i(1).
      IF lv_char CA lc_allowed.
        CONCATENATE lv_clean lv_char INTO lv_clean.
      ELSE.
        CONCATENATE lv_clean '_' INTO lv_clean.
      ENDIF.
    ENDDO.
    lv_name = lv_clean.

*   --- put the extension back ---------------------------------------
    IF lv_ext IS NOT INITIAL.
      lv_name = |{ lv_name }.{ to_lower( lv_ext ) }|.
    ELSE.
      lv_name = |{ lv_name }.pdf|.
    ENDIF.

    lv_fullpath = |{ lc_dir }{ lv_name }|.

*   --- write --------------------------------------------------------
    OPEN DATASET lv_fullpath FOR OUTPUT IN BINARY MODE MESSAGE lv_msg.
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.

    TRANSFER iv_content TO lv_fullpath.
    CLOSE DATASET lv_fullpath.

    ev_filename = lv_name.                "exactly what is on disk
    ev_mimetype = lc_pdf_mime.
    ev_success  = abap_true.

  ENDMETHOD.


  METHOD unrelease_po.

*&---------------------------------------------------------------------*
*& Resets EVERY currently released level of a purchase order.
*&
*& BAPI_PO_RESET_RELEASE always resets the topmost released level, so
*& the call is repeated until EKKO-FRGZU carries no 'X' any more.
*& FRGZU is re-read from the database after each pass rather than
*& tracked locally, because a locally maintained copy drifts as soon
*& as the BAPI behaves differently than expected.
*&---------------------------------------------------------------------*

    DATA: lv_ebeln       TYPE ebeln,
          lv_frgzu       TYPE ekko-frgzu,
          lv_level       TYPE i,
          lv_rel_code    TYPE bapimmpara-po_rel_cod,
          lv_status_new  TYPE bapimmpara-rel_status,
          lv_ind_new     TYPE bapimmpara-po_rel_ind,
          lv_guard       TYPE i,
          lt_release_fin TYPE STANDARD TABLE OF bapirlcopo WITH DEFAULT KEY,
          ls_release_fin TYPE bapirlcopo,
          ls_rel_info    TYPE bapirlgnpo,
          ls_rel_posted  TYPE bapirlcopo,
          lt_return      TYPE STANDARD TABLE OF bapireturn WITH DEFAULT KEY.

    CLEAR: ev_levels_reset, ev_success, ev_message, et_return.

    IF iv_ebeln IS INITIAL.
      ev_message = 'No purchase order given'.
      RETURN.
    ENDIF.

    lv_ebeln = |{ iv_ebeln ALPHA = IN }|.

    SELECT SINGLE ebeln, frgke, frgzu, frggr, frgsx
      FROM ekko
      WHERE ebeln = @lv_ebeln
      INTO @DATA(ls_ekko).

    IF sy-subrc <> 0.
      ev_message = |Purchase order { lv_ebeln } does not exist|.
      RETURN.
    ENDIF.

    IF ls_ekko-frgsx IS INITIAL.
      ev_success = abap_true.              "no strategy - nothing to reset
      ev_message = 'No release strategy assigned - nothing to reset'.
      RETURN.
    ENDIF.

    lv_frgzu = ls_ekko-frgzu.
    lv_level = count( val = lv_frgzu sub = 'X' ).

    IF lv_level = 0.
      ev_success = abap_true.              "already fully unreleased
      ev_message = 'Purchase order is not released - nothing to reset'.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* Unwind one level per pass
*--------------------------------------------------------------------*
    CLEAR lv_guard.

    DO.

*     never loop for ever if the BAPI stops changing FRGZU
      lv_guard = lv_guard + 1.
      IF lv_guard > 9.
        ev_message = 'Release levels could not be reset - aborted after 9 passes'.
        EXIT.
      ENDIF.

*     re-read the CURRENT state from the database
      SELECT SINGLE frgzu FROM ekko
        WHERE ebeln = @lv_ebeln
        INTO @lv_frgzu.

      lv_level = count( val = lv_frgzu sub = 'X' ).

      IF lv_level = 0.
        EXIT.                              "fully unreleased
      ENDIF.

      CLEAR: ls_rel_info, ls_rel_posted, lt_release_fin,
             ls_release_fin, lt_return, lv_rel_code.

      CALL FUNCTION 'BAPI_PO_GETRELINFO'
        EXPORTING
          purchaseorder          = lv_ebeln
        IMPORTING
          general_release_info   = ls_rel_info
          release_already_posted = ls_rel_posted
        TABLES
          release_final          = lt_release_fin
          return                 = lt_return.

      READ TABLE lt_release_fin INTO ls_release_fin
           WITH KEY po_number = lv_ebeln.
      IF sy-subrc <> 0.
        ev_message = 'Release information could not be determined'.
        EXIT.
      ENDIF.

*     the level to reset is the topmost one currently set
      CASE lv_level.
        WHEN 1. lv_rel_code = ls_release_fin-rel_code1.
        WHEN 2. lv_rel_code = ls_release_fin-rel_code2.
        WHEN 3. lv_rel_code = ls_release_fin-rel_code3.
        WHEN OTHERS.
          CLEAR lv_rel_code.
      ENDCASE.

      IF lv_rel_code IS INITIAL.
        ev_message = |No release code found for level { lv_level }|.
        EXIT.
      ENDIF.

      CLEAR lt_return.
      CALL FUNCTION 'BAPI_PO_RESET_RELEASE'
        EXPORTING
          purchaseorder            = lv_ebeln
          po_rel_code              = lv_rel_code
        IMPORTING
          rel_status_new           = lv_status_new
          rel_indicator_new        = lv_ind_new
        TABLES
          return                   = lt_return
        EXCEPTIONS
          authority_check_fail     = 1
          document_not_found       = 2
          enqueue_fail             = 3
          prerequisite_fail        = 4
          release_already_posted   = 5
          responsibility_fail      = 6
          no_release_already       = 7
          no_new_release_indicator = 8
          OTHERS                   = 9.

      IF sy-subrc <> 0
      OR line_exists( lt_return[ type = 'E' ] )
      OR line_exists( lt_return[ type = 'A' ] ).

        CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.

        READ TABLE lt_return INTO DATA(ls_ret) WITH KEY type = 'E'.
        IF sy-subrc = 0 AND ls_ret-message IS NOT INITIAL.
          ev_message = ls_ret-message.
        ELSE.
          ev_message = |Release code { lv_rel_code } could not be reset|.
        ENDIF.
        EXIT.
      ELSE.
        ev_success = abap_true.
*        ev_message = '
      ENDIF.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

      ev_levels_reset = ev_levels_reset + 1.

    ENDDO.

*--------------------------------------------------------------------*
* Outcome
*--------------------------------------------------------------------*
*    SELECT SINGLE frgzu FROM ekko
*      WHERE ebeln = @lv_ebeln
*      INTO @lv_frgzu.
*
*    IF count( val = lv_frgzu sub = 'X' ) = 0.
*      ev_success = abap_true.
*      ev_message = |Release reset - { ev_levels_reset } level(s) processed|.
*    ELSE.
*      IF ev_levels_reset > 0.
*        ev_message = |Reset { ev_levels_reset } level(s), then failed - { ev_message }|.
*      ENDIF.
*    ENDIF.

  ENDMETHOD.


  METHOD validate_srv_po_rows.

*&---------------------------------------------------------------------*
*& Mandatory-field and master-data checks. A row already rejected by
*& the parser keeps its first error message.
*&---------------------------------------------------------------------*

    DATA: lv_dats TYPE dats.

    CLEAR ev_error_cnt.

    IF ct_rows IS INITIAL.
      RETURN.
    ENDIF.

    SELECT lifnr FROM lfa1
      FOR ALL ENTRIES IN @ct_rows
      WHERE lifnr = @ct_rows-lifnr
      INTO TABLE @DATA(lt_lfa1).
    SORT lt_lfa1 BY lifnr.

    SELECT bukrs FROM t001
      FOR ALL ENTRIES IN @ct_rows
      WHERE bukrs = @ct_rows-bukrs
      INTO TABLE @DATA(lt_t001).
    SORT lt_t001 BY bukrs.

    SELECT werks FROM t001w
      FOR ALL ENTRIES IN @ct_rows
      WHERE werks = @ct_rows-werks
      INTO TABLE @DATA(lt_t001w).
    SORT lt_t001w BY werks.

    SELECT saknr FROM ska1
      FOR ALL ENTRIES IN @ct_rows
      WHERE saknr = @ct_rows-sakto
        AND ktopl = '1000'
      INTO TABLE @DATA(lt_ska1).
    SORT lt_ska1 BY saknr.

    LOOP AT ct_rows ASSIGNING FIELD-SYMBOL(<ls_row>).

      IF <ls_row>-type = 'E'.
        ev_error_cnt = ev_error_cnt + 1.
        CONTINUE.
      ENDIF.

      IF <ls_row>-lifnr IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Vendor is missing'.
      ELSEIF NOT line_exists( lt_lfa1[ lifnr = <ls_row>-lifnr ] ).
        <ls_row>-type = 'E'. <ls_row>-message = |Vendor { <ls_row>-lifnr } does not exist|.

      ELSEIF <ls_row>-bukrs IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Company code is missing'.
      ELSEIF NOT line_exists( lt_t001[ bukrs = <ls_row>-bukrs ] ).
        <ls_row>-type = 'E'. <ls_row>-message = |Company code { <ls_row>-bukrs } does not exist|.

      ELSEIF <ls_row>-bsart IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Document type is missing'.

      ELSEIF <ls_row>-ekorg IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Purchasing organisation is missing'.

      ELSEIF <ls_row>-ekgrp IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Purchasing group is missing'.

      ELSEIF <ls_row>-waers IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Currency is missing'.

      ELSEIF <ls_row>-werks IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Plant is missing'.
      ELSEIF NOT line_exists( lt_t001w[ werks = <ls_row>-werks ] ).
        <ls_row>-type = 'E'. <ls_row>-message = |Plant { <ls_row>-werks } does not exist|.

      ELSEIF <ls_row>-txz01 IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Short text is missing'.

      ELSEIF <ls_row>-menge IS INITIAL OR <ls_row>-menge <= 0.
        <ls_row>-type = 'E'. <ls_row>-message = 'Quantity must be greater than zero'.

      ELSEIF <ls_row>-gr_price IS INITIAL OR <ls_row>-gr_price <= 0.
        <ls_row>-type = 'E'. <ls_row>-message = 'Honorarium amount must be greater than zero'.

      ELSEIF <ls_row>-meins IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Unit of measure is missing'.

      ELSEIF <ls_row>-sakto IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'G/L account is missing'.
      ELSEIF NOT line_exists( lt_ska1[ saknr = <ls_row>-sakto ] ).
        <ls_row>-type = 'E'. <ls_row>-message = |G/L account { <ls_row>-sakto } does not exist|.

      ELSEIF <ls_row>-kostl IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Cost centre is missing'.

      ELSEIF <ls_row>-mwskz IS INITIAL.
        <ls_row>-type = 'E'. <ls_row>-message = 'Tax code is missing'.
      ENDIF.

*     --- validity period, DD.MM.YYYY ---------------------------------
      IF <ls_row>-type IS INITIAL AND <ls_row>-vper_start IS NOT INITIAL.
        CLEAR lv_dats.
        IF strlen( <ls_row>-vper_start ) = 10.
          CONCATENATE <ls_row>-vper_start+6(4)
                      <ls_row>-vper_start+3(2)
                      <ls_row>-vper_start(2) INTO lv_dats.
        ENDIF.
        IF lv_dats IS INITIAL.
          <ls_row>-type = 'E'.
          <ls_row>-message = |Validity start "{ <ls_row>-vper_start }" is not a valid date|.
        ENDIF.
      ENDIF.

      IF <ls_row>-type IS INITIAL AND <ls_row>-vper_end IS NOT INITIAL.
        CLEAR lv_dats.
        IF strlen( <ls_row>-vper_end ) = 10.
          CONCATENATE <ls_row>-vper_end+6(4)
                      <ls_row>-vper_end+3(2)
                      <ls_row>-vper_end(2) INTO lv_dats.
        ENDIF.
        IF lv_dats IS INITIAL.
          <ls_row>-type = 'E'.
          <ls_row>-message = |Validity end "{ <ls_row>-vper_end }" is not a valid date|.
        ENDIF.
      ENDIF.

      IF <ls_row>-type = 'E'.
        ev_error_cnt = ev_error_cnt + 1.
      ENDIF.

    ENDLOOP.

  ENDMETHOD.


  METHOD zdelvpendposet_get_entityset.
**TRY.
*SUPER->ZDELVPENDPOSET_GET_ENTITYSET(
*  EXPORTING
*    IV_ENTITY_NAME           =
*    IV_ENTITY_SET_NAME       =
*    IV_SOURCE_NAME           =
*    IT_FILTER_SELECT_OPTIONS =
*    IS_PAGING                =
*    IT_KEY_TAB               =
*    IT_NAVIGATION_PATH       =
*    IT_ORDER                 =
*    IV_FILTER_STRING         =
*    IV_SEARCH_STRING         =
**    io_tech_request_context  =
**  IMPORTING
**    et_entityset             =
**    es_response_context      =
*       ).
** CATCH /iwbep/cx_mgw_busi_exception .
** CATCH /iwbep/cx_mgw_tech_exception .
**ENDTRY.
*   ---- service PO (item category D) processing ---------------------
    TYPES: BEGIN OF lty_item,
             ebeln        TYPE ekpo-ebeln,
             ebelp        TYPE ekpo-ebelp,
             bukrs        TYPE ekko-bukrs,
             lifnr        TYPE ekko-lifnr,
             ekgrp        TYPE ekko-ekgrp,
             bedat        TYPE ekko-bedat,
             waers        TYPE ekko-waers,
             txz01        TYPE ekpo-txz01,
             knttp        TYPE ekpo-knttp,
             packno       TYPE ekpo-packno,
             matkl        TYPE ekpo-matkl,
             menge        TYPE ekpo-menge,
             meins        TYPE ekpo-meins,
             netwr        TYPE ekpo-netwr,
             eindt        TYPE eket-eindt,
             schedule_qty TYPE eket-menge,
             dlev_qty     TYPE eket-wemng,
           END OF lty_item,

           BEGIN OF lty_glkey,
             ktopl TYPE skat-ktopl,
             saknr TYPE skat-saknr,
           END OF lty_glkey,

           BEGIN OF lty_cckey,
             kokrs TYPE cskt-kokrs,
             kostl TYPE cskt-kostl,
           END OF lty_cckey.

    DATA: lt_item   TYPE SORTED TABLE OF lty_item
                        WITH UNIQUE KEY ebeln ebelp,
          ls_item   TYPE lty_item,
          lt_glkey  TYPE SORTED TABLE OF lty_glkey
                        WITH UNIQUE KEY ktopl saknr,
          ls_glkey  TYPE lty_glkey,
          lt_cckey  TYPE SORTED TABLE OF lty_cckey
                        WITH UNIQUE KEY kokrs kostl,
          ls_cckey  TYPE lty_cckey,
          lv_signed TYPE ekbe-wrbtr,
          lv_sqty   TYPE ekbe-menge,
          lv_tabix  TYPE sy-tabix,
          lv_ktopl  TYPE t001-ktopl,
          lv_kokrs  TYPE tka02-kokrs.

    CONSTANTS: lc_tol TYPE p LENGTH 8 DECIMALS 3 VALUE '0.001'.

    DATA:
      lt_entityset TYPE TABLE OF  zcl_zmm_po_followup_mpc=>ts_zdelvpendpo,
      ls_entityset TYPE  zcl_zmm_po_followup_mpc=>ts_zdelvpendpo.
    DATA:
      lt_filter_select_options TYPE /iwbep/t_mgw_select_option,
      ls_filter                TYPE /iwbep/s_mgw_select_option,
      lv_vend                  TYPE lifnr,
      lv_email                 TYPE ad_smtpadr,
      lv_action                TYPE zaction,
      lv_fdate                 TYPE datum,
      lv_adate                 TYPE datum,
      lv_tdate                 TYPE datum,
      lv_po_type               TYPE pstyp.

    DATA: gv_date_from TYPE sy-datum,
          gv_date_to   TYPE sy-datum.

    DATA: lt_sel     TYPE STANDARD TABLE OF zmm_delv_pend_po,
          ls_sel     TYPE zmm_delv_pend_po,
          lv_int_tmp TYPE znterval,
          lv_int     TYPE t5a4a-dlydy.

    lt_filter_select_options =
        io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_filter_select_options INTO ls_filter.

      IF ls_filter-property = 'EMAIL'.
        READ TABLE ls_filter-select_options INTO DATA(ls_select) INDEX 1.
        IF sy-subrc = 0.
          lv_email = ls_select-low.
        ENDIF.
      ENDIF.

      IF ls_filter-property = 'ZACTION'.
        READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
        IF sy-subrc = 0.
          lv_action = ls_select-low.
        ENDIF.
      ENDIF.

      IF ls_filter-property = 'ZFDATE'.
        READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
        IF sy-subrc = 0.
          lv_fdate = ls_select-low.
        ENDIF.
      ENDIF.

      IF ls_filter-property = 'ZTDATE'.
        READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
        IF sy-subrc = 0.
          lv_tdate = ls_select-low - 1.
        ENDIF.
      ENDIF.

      IF ls_filter-property = 'ZADATE'.
        READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
        IF sy-subrc = 0.
          lv_adate = ls_select-low.
        ENDIF.
      ENDIF.

      IF ls_filter-property = 'INTERVAL'.
        READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
        IF sy-subrc = 0.
          lv_int_tmp = ls_select-low.
        ENDIF.
      ENDIF.

      IF ls_filter-property = 'POTYPE'.
        READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
        IF sy-subrc = 0.
          lv_po_type = ls_select-low.
        ENDIF.
      ENDIF.

    ENDLOOP.

    IF lv_po_type <> '9'.
      lv_int = lv_int_tmp.

      SELECT SINGLE *
        FROM zcds_vend_mas
        WHERE email = @lv_email
        AND primary_mail = 'X'
        INTO @DATA(ls_active).

      IF lv_action = 'M'. "pending

        CALL FUNCTION 'RP_CALC_DATE_IN_INTERVAL'
          EXPORTING
            date      = sy-datum
            days      = lv_int "ls_pend_del_cutoff-low
            months    = 0
            signum    = '-'
            years     = 0
          IMPORTING
            calc_date = gv_date_to.

        SELECT ekpo~ebeln ekpo~ebelp eket~eindt ekko~lifnr ekpo~txz01 ekpo~meins ekpo~matnr eket~menge AS schedule_qty
          eket~wemng AS dlev_qty mara~matkl ekko~ekgrp makt~maktx
          INTO CORRESPONDING FIELDS OF TABLE lt_sel
          FROM ekpo
          INNER JOIN ekko ON ekko~ebeln = ekpo~ebeln
          INNER JOIN eket ON eket~ebeln = ekpo~ebeln
                         AND eket~ebelp = ekpo~ebelp
          INNER JOIN mara ON ekpo~matnr = mara~matnr
          INNER JOIN makt ON mara~matnr = makt~matnr AND makt~spras = sy-langu
          WHERE ekpo~pstyp  <> '9'                 " not a service item
            AND ekpo~loekz   = ''                  " not deleted
            AND ekpo~elikz   = ''                  " not fully delivered
            AND ekko~bstyp   = 'F'                 " PO (not RFQ/contract)
*              AND ekko~frgke   = 'Y' OR ekko~frgke = ''  " released/no release strategy
            AND ekko~lifnr = ls_active-vendor
            AND eket~eindt BETWEEN gv_date_to AND sy-datum.
        IF sy-subrc = 0.
          LOOP AT lt_sel ASSIGNING FIELD-SYMBOL(<lfs_sel>).
            APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<lfs_entityset>).
            <lfs_entityset>-lifnr = <lfs_sel>-lifnr.
            <lfs_entityset>-ebeln = <lfs_sel>-ebeln.
            <lfs_entityset>-ebelp = <lfs_sel>-ebelp.
            <lfs_entityset>-txz01 = <lfs_sel>-txz01.
            <lfs_entityset>-ord_unit = <lfs_sel>-ord_unit.
            <lfs_entityset>-matnr = <lfs_sel>-matnr.
            <lfs_entityset>-maktx = <lfs_sel>-maktx.
            <lfs_entityset>-eindt = <lfs_sel>-eindt.
            <lfs_entityset>-schedule_qty = <lfs_sel>-schedule_qty.
            <lfs_entityset>-dlev_qty = <lfs_sel>-dlev_qty.
            <lfs_entityset>-matkl = <lfs_sel>-matkl.
            <lfs_entityset>-ekgrp = <lfs_sel>-ekgrp.
          ENDLOOP.
        ENDIF.

      ENDIF.

      IF lv_action = 'A'.

        SELECT SINGLE *
          FROM tvarvc
          WHERE name = 'ZPO_DELV_DATE'
          INTO @DATA(ls_pend_del_cutoff).

        CALL FUNCTION 'RP_CALC_DATE_IN_INTERVAL'
          EXPORTING
            date      = sy-datum
            days      = lv_int "ls_pend_del_cutoff-low
            months    = 0
            signum    = '+'
            years     = 0
          IMPORTING
            calc_date = gv_date_to.


        SELECT ekpo~ebeln ekpo~ebelp eket~eindt ekko~lifnr ekpo~txz01 ekpo~meins ekpo~matnr eket~menge AS schedule_qty
          eket~wemng AS dlev_qty mara~matkl ekko~ekgrp makt~maktx
          INTO CORRESPONDING FIELDS OF TABLE lt_sel
          FROM ekpo
          INNER JOIN ekko ON ekko~ebeln = ekpo~ebeln
          INNER JOIN eket ON eket~ebeln = ekpo~ebeln
                         AND eket~ebelp = ekpo~ebelp
          INNER JOIN mara ON ekpo~matnr = mara~matnr
          INNER JOIN makt ON mara~matnr = makt~matnr AND makt~spras = sy-langu
          WHERE ekpo~pstyp  <> '9'                 " not a service item
            AND ekpo~loekz   = ''                  " not deleted
            AND ekpo~elikz   = ''                  " not fully delivered
            AND ekko~bstyp   = 'F'                 " PO (not RFQ/contract)
*              AND ekko~frgke   = 'Y' OR ekko~frgke = ''  " released/no release strategy
            AND ekko~lifnr = ls_active-vendor
            AND eket~eindt BETWEEN sy-datum AND gv_date_to.
        IF sy-subrc = 0.
          LOOP AT lt_sel ASSIGNING <lfs_sel>.
            APPEND INITIAL LINE TO et_entityset ASSIGNING <lfs_entityset>.
            <lfs_entityset>-lifnr = <lfs_sel>-lifnr.
            <lfs_entityset>-ebeln = <lfs_sel>-ebeln.
            <lfs_entityset>-ebelp = <lfs_sel>-ebelp.
            <lfs_entityset>-txz01 = <lfs_sel>-txz01.
            <lfs_entityset>-ord_unit = <lfs_sel>-ord_unit.
            <lfs_entityset>-matnr = <lfs_sel>-matnr.
            <lfs_entityset>-maktx = <lfs_sel>-maktx.
            <lfs_entityset>-eindt = <lfs_sel>-eindt.
            <lfs_entityset>-schedule_qty = <lfs_sel>-schedule_qty.
            <lfs_entityset>-dlev_qty = <lfs_sel>-dlev_qty.
            <lfs_entityset>-matkl = <lfs_sel>-matkl.
            <lfs_entityset>-ekgrp = <lfs_sel>-ekgrp.
          ENDLOOP.
        ENDIF.

      ENDIF.

      IF lv_action = 'P'. "Missed

      ENDIF.
    ENDIF.

    IF lv_po_type = '9'.

*     ------------------------------------------------------------------
*     0. vendor behind the logged-on e-mail
*     ------------------------------------------------------------------
      SELECT SINGLE *
        FROM zcds_vend_mas
        WHERE email        = @lv_email
          AND primary_mail = 'X'
        INTO @DATA(ls_srv_vend).

      IF sy-subrc <> 0 OR ls_srv_vend-vendor IS INITIAL.
        RETURN.                                  "nothing to report
      ENDIF.

      lv_int = lv_int_tmp.

*     ------------------------------------------------------------------
*     1. delivery date window, same interval logic as the material part
*        M = due / over-due inside the interval  (today-int .. today)
*        A = upcoming inside the interval        (today .. today+int)
*        P = missed, older than the interval     (.. today-int-1)
*     ------------------------------------------------------------------
      CLEAR: gv_date_from, gv_date_to.

      CASE lv_action.

        WHEN 'M'.
          CALL FUNCTION 'RP_CALC_DATE_IN_INTERVAL'
            EXPORTING
              date      = sy-datum
              days      = lv_int
              months    = 0
              signum    = '-'
              years     = 0
            IMPORTING
              calc_date = gv_date_from.
          gv_date_to = sy-datum.

        WHEN 'A'.
          gv_date_from = sy-datum.
          CALL FUNCTION 'RP_CALC_DATE_IN_INTERVAL'
            EXPORTING
              date      = sy-datum
              days      = lv_int
              months    = 0
              signum    = '+'
              years     = 0
            IMPORTING
              calc_date = gv_date_to.

        WHEN 'P'.
          CALL FUNCTION 'RP_CALC_DATE_IN_INTERVAL'
            EXPORTING
              date      = sy-datum
              days      = lv_int
              months    = 0
              signum    = '-'
              years     = 0
            IMPORTING
              calc_date = gv_date_to.
          gv_date_to   = gv_date_to - 1.
          gv_date_from = '19000101'.

        WHEN OTHERS.
*         no action given -> everything that is already due today
          gv_date_from = '19000101'.
          gv_date_to   = sy-datum.

      ENDCASE.

*     an explicit from/to coming from the UI wins over the interval
      IF lv_fdate IS NOT INITIAL.
        gv_date_from = lv_fdate.
      ENDIF.
      IF lv_tdate IS NOT INITIAL.
        gv_date_to = lv_tdate.
      ENDIF.

*     ------------------------------------------------------------------
*     2. service PO items whose delivery date is inside the window
*        deletion indicators are already filtered on the database
*     ------------------------------------------------------------------
      SELECT ekpo~ebeln, ekpo~ebelp, ekpo~txz01, ekpo~knttp, ekpo~packno,
             ekpo~matkl, ekpo~menge, ekpo~meins, ekpo~netwr,
             ekko~bukrs, ekko~lifnr, ekko~ekgrp, ekko~bedat, ekko~waers,
             eket~eindt, eket~menge AS schedule_qty, eket~wemng AS dlev_qty
        FROM ekpo
        INNER JOIN ekko ON ekko~ebeln = ekpo~ebeln
        INNER JOIN eket ON eket~ebeln = ekpo~ebeln
                       AND eket~ebelp = ekpo~ebelp
        WHERE ekpo~pstyp  = '9'                  " service item (cat. D)
          AND ekpo~loekz  = @space               " item not deleted
          AND ekpo~elikz  = @space               " not fully delivered
          AND ekpo~erekz  = @space               " no final invoice
          AND ekko~bstyp  = 'F'                  " PO, not RFQ/contract
          AND ekko~loekz  = @space               " header not deleted
          AND ekko~lifnr  = @ls_srv_vend-vendor
          AND eket~eindt BETWEEN @gv_date_from AND @gv_date_to
        INTO TABLE @DATA(lt_srv).

      IF sy-subrc <> 0.
        RETURN.
      ENDIF.

*     ------------------------------------------------------------------
*     3. compress the schedule lines to one row per PO item,
*        keeping the earliest delivery date and the summed quantities
*     ------------------------------------------------------------------
      SORT lt_srv BY ebeln ebelp eindt.

      LOOP AT lt_srv INTO DATA(ls_srv).

        READ TABLE lt_item ASSIGNING FIELD-SYMBOL(<ls_item>)
             WITH TABLE KEY ebeln = ls_srv-ebeln
                            ebelp = ls_srv-ebelp.
        IF sy-subrc <> 0.
          CLEAR ls_item.
          MOVE-CORRESPONDING ls_srv TO ls_item.
          INSERT ls_item INTO TABLE lt_item.
        ELSE.
          <ls_item>-schedule_qty = <ls_item>-schedule_qty + ls_srv-schedule_qty.
          <ls_item>-dlev_qty     = <ls_item>-dlev_qty     + ls_srv-dlev_qty.
          IF ls_srv-eindt < <ls_item>-eindt.
            <ls_item>-eindt = ls_srv-eindt.
          ENDIF.
        ENDIF.

      ENDLOOP.

      CHECK lt_item IS NOT INITIAL.

*     ------------------------------------------------------------------
*     4. service entry sheet headers
*        deleted sheets (ESSR-LOEKZ) never count as "service performed",
*        a sheet whose acceptance was revoked has KZABN = space
*     ------------------------------------------------------------------
      SELECT lblni, ebeln, ebelp, packno, loekz, kzabn, ernam, erdat
        FROM essr
        FOR ALL ENTRIES IN @lt_item
        WHERE ebeln = @lt_item-ebeln
          AND ebelp = @lt_item-ebelp
        INTO TABLE @DATA(lt_essr).

      SORT lt_essr BY ebeln ebelp erdat lblni.

*     ------------------------------------------------------------------
*     5. PO history - this is what really tells posted vs. reversed
*        VGABE = '9' service entry, SHKZG = 'H' is the reversal record
*     ------------------------------------------------------------------
      SELECT ebeln, ebelp, vgabe, gjahr, belnr, buzei,
             bewtp, budat, menge, wrbtr, shkzg
        FROM ekbe
        FOR ALL ENTRIES IN @lt_item
        WHERE ebeln = @lt_item-ebeln
          AND ebelp = @lt_item-ebelp
          AND vgabe = '9'
        INTO TABLE @DATA(lt_ekbe).

      SORT lt_ekbe BY ebeln ebelp.

*     ------------------------------------------------------------------
*     6. account assignment - GL account / cost center
*     ------------------------------------------------------------------
      SELECT ebeln, ebelp, zekkn, sakto, kostl, aufnr,
             ps_psp_pnr, vproz, netwr, loekz
        FROM ekkn
        FOR ALL ENTRIES IN @lt_item
        WHERE ebeln = @lt_item-ebeln
          AND ebelp = @lt_item-ebelp
        INTO TABLE @DATA(lt_ekkn).

      DELETE lt_ekkn WHERE loekz IS NOT INITIAL.   "deleted assignment
      SORT lt_ekkn BY ebeln ebelp zekkn.

*     ------------------------------------------------------------------
*     7. chart of accounts + controlling area per company code
*     ------------------------------------------------------------------
      SELECT bukrs, ktopl
        FROM t001
        FOR ALL ENTRIES IN @lt_item
        WHERE bukrs = @lt_item-bukrs
        INTO TABLE @DATA(lt_t001).
      SORT lt_t001 BY bukrs.

      SELECT bukrs, kokrs
        FROM tka02
        FOR ALL ENTRIES IN @lt_item
        WHERE bukrs = @lt_item-bukrs
        INTO TABLE @DATA(lt_tka02).
      SORT lt_tka02 BY bukrs kokrs.
      DELETE ADJACENT DUPLICATES FROM lt_tka02 COMPARING bukrs.

*     collect the distinct text keys
      LOOP AT lt_ekkn INTO DATA(ls_ekkn).

        READ TABLE lt_item INTO ls_item
             WITH TABLE KEY ebeln = ls_ekkn-ebeln
                            ebelp = ls_ekkn-ebelp.
        CHECK sy-subrc = 0.

        IF ls_ekkn-sakto IS NOT INITIAL.
          READ TABLE lt_t001 INTO DATA(ls_t001)
               WITH KEY bukrs = ls_item-bukrs BINARY SEARCH.
          IF sy-subrc = 0.
            ls_glkey-ktopl = ls_t001-ktopl.
            ls_glkey-saknr = ls_ekkn-sakto.
            INSERT ls_glkey INTO TABLE lt_glkey.
          ENDIF.
        ENDIF.

        IF ls_ekkn-kostl IS NOT INITIAL.
          READ TABLE lt_tka02 INTO DATA(ls_tka02)
               WITH KEY bukrs = ls_item-bukrs BINARY SEARCH.
          IF sy-subrc = 0.
            ls_cckey-kokrs = ls_tka02-kokrs.
            ls_cckey-kostl = ls_ekkn-kostl.
            INSERT ls_cckey INTO TABLE lt_cckey.
          ENDIF.
        ENDIF.

      ENDLOOP.

*     GL account description
      IF lt_glkey IS NOT INITIAL.
        SELECT ktopl, saknr, txt50
          FROM skat
          FOR ALL ENTRIES IN @lt_glkey
          WHERE spras = @sy-langu
            AND ktopl = @lt_glkey-ktopl
            AND saknr = @lt_glkey-saknr
          INTO TABLE @DATA(lt_skat).
        SORT lt_skat BY ktopl saknr.
      ENDIF.

*     cost center description, time dependent -> the record valid today
      IF lt_cckey IS NOT INITIAL.
        SELECT kokrs, kostl, datbi, ktext, ltext
          FROM cskt
          FOR ALL ENTRIES IN @lt_cckey
          WHERE spras = @sy-langu
            AND kokrs = @lt_cckey-kokrs
            AND kostl = @lt_cckey-kostl
            AND datbi >= @sy-datum
          INTO TABLE @DATA(lt_cskt).
        SORT lt_cskt BY kokrs kostl datbi ASCENDING.
        DELETE ADJACENT DUPLICATES FROM lt_cskt COMPARING kokrs kostl.
      ENDIF.

*     ------------------------------------------------------------------
*     8. evaluate every item and fill the entity set
*     ------------------------------------------------------------------
      LOOP AT lt_item INTO ls_item.

        CLEAR ls_entityset.

*       --- 8a. net entered value / quantity out of the PO history -----
*               posting (SHKZG = S) is added, reversal (H) subtracted.
*               net = 0  =>  everything that was entered was taken back
        READ TABLE lt_ekbe TRANSPORTING NO FIELDS
             WITH KEY ebeln = ls_item-ebeln
                      ebelp = ls_item-ebelp BINARY SEARCH.
        IF sy-subrc = 0.
          lv_tabix = sy-tabix.
          LOOP AT lt_ekbe ASSIGNING FIELD-SYMBOL(<ls_ekbe>) FROM lv_tabix.
            IF <ls_ekbe>-ebeln <> ls_item-ebeln OR
               <ls_ekbe>-ebelp <> ls_item-ebelp.
              EXIT.
            ENDIF.

            IF <ls_ekbe>-shkzg = 'H'.
              lv_signed             = <ls_ekbe>-wrbtr * -1.
              lv_sqty               = <ls_ekbe>-menge * -1.
              ls_entityset-val_rev  = ls_entityset-val_rev  + <ls_ekbe>-wrbtr.
            ELSE.
              lv_signed             = <ls_ekbe>-wrbtr.
              lv_sqty               = <ls_ekbe>-menge.
              ls_entityset-val_post = ls_entityset-val_post + <ls_ekbe>-wrbtr.
            ENDIF.

            ls_entityset-val_net = ls_entityset-val_net + lv_signed.
            ls_entityset-qty_net = ls_entityset-qty_net + lv_sqty.
          ENDLOOP.
        ENDIF.

*       --- 8b. entry sheet counters ------------------------------------
        READ TABLE lt_essr TRANSPORTING NO FIELDS
             WITH KEY ebeln = ls_item-ebeln
                      ebelp = ls_item-ebelp BINARY SEARCH.
        IF sy-subrc = 0.
          lv_tabix = sy-tabix.
          LOOP AT lt_essr ASSIGNING FIELD-SYMBOL(<ls_essr>) FROM lv_tabix.
            IF <ls_essr>-ebeln <> ls_item-ebeln OR
               <ls_essr>-ebelp <> ls_item-ebelp.
              EXIT.
            ENDIF.

            ls_entityset-ses_cnt = ls_entityset-ses_cnt + 1.

            IF <ls_essr>-loekz IS NOT INITIAL.
              ls_entityset-ses_del = ls_entityset-ses_del + 1.   "deleted
            ELSEIF <ls_essr>-kzabn IS NOT INITIAL.
              ls_entityset-ses_acc = ls_entityset-ses_acc + 1.   "accepted
            ENDIF.

            ls_entityset-last_ses = <ls_essr>-lblni.
            ls_entityset-last_dat = <ls_essr>-erdat.
          ENDLOOP.
        ENDIF.

*       --- 8c. pending or not ------------------------------------------
        IF abs( ls_entityset-val_net ) < lc_tol AND
           abs( ls_entityset-qty_net ) < lc_tol AND
           ls_entityset-ses_acc = 0.

          IF ls_entityset-ses_cnt = 0.
            ls_entityset-status   = 'NO_SES'.
            ls_entityset-stat_txt = 'No service entry sheet created'.
          ELSE.
*           sheet was created and afterwards reversed / revoked / deleted
            ls_entityset-status   = 'REVERSED'.
            ls_entityset-stat_txt = 'Entry sheet reversed / revoked / deleted'.
          ENDIF.
          ls_entityset-open_val = ls_item-netwr.

        ELSEIF ls_entityset-val_net < ls_item-netwr - lc_tol.

          ls_entityset-status   = 'PARTIAL'.
          ls_entityset-stat_txt = 'Entry sheet only partly accepted'.
          ls_entityset-open_val = ls_item-netwr - ls_entityset-val_net.

        ELSE.
          CONTINUE.                       "fully accepted -> not pending
        ENDIF.

*       --- 8d. GL account / cost center of the item --------------------
        READ TABLE lt_ekkn TRANSPORTING NO FIELDS
             WITH KEY ebeln = ls_item-ebeln
                      ebelp = ls_item-ebelp BINARY SEARCH.
        IF sy-subrc = 0.
          lv_tabix = sy-tabix.
          LOOP AT lt_ekkn ASSIGNING FIELD-SYMBOL(<ls_ekkn>) FROM lv_tabix.
            IF <ls_ekkn>-ebeln <> ls_item-ebeln OR
               <ls_ekkn>-ebelp <> ls_item-ebelp.
              EXIT.
            ENDIF.

            ls_entityset-acc_cnt = ls_entityset-acc_cnt + 1.

*           first (lowest ZEKKN) assignment is the one displayed
            IF ls_entityset-acc_cnt = 1.
              ls_entityset-sakto = <ls_ekkn>-sakto.
              ls_entityset-kostl = <ls_ekkn>-kostl.
              ls_entityset-aufnr = <ls_ekkn>-aufnr.

              IF <ls_ekkn>-ps_psp_pnr IS NOT INITIAL.
                CALL FUNCTION 'CONVERSION_EXIT_ABPSP_OUTPUT'
                  EXPORTING
                    input  = <ls_ekkn>-ps_psp_pnr
                  IMPORTING
                    output = ls_entityset-ps_posid.
              ENDIF.
            ENDIF.
          ENDLOOP.

          IF ls_entityset-acc_cnt > 1.
            ls_entityset-multi_acc = 'X'.     "item split over several accounts
          ENDIF.
        ENDIF.

*       --- 8e. descriptions --------------------------------------------
        CLEAR: lv_ktopl, lv_kokrs.

        IF ls_entityset-sakto IS NOT INITIAL.
          READ TABLE lt_t001 INTO ls_t001
               WITH KEY bukrs = ls_item-bukrs BINARY SEARCH.
          IF sy-subrc = 0.
            lv_ktopl = ls_t001-ktopl.
            READ TABLE lt_skat INTO DATA(ls_skat)
                 WITH KEY ktopl = lv_ktopl
                          saknr = ls_entityset-sakto BINARY SEARCH.
            IF sy-subrc = 0.
              ls_entityset-sakto_txt = ls_skat-txt50.
            ENDIF.
          ENDIF.
        ENDIF.

        IF ls_entityset-kostl IS NOT INITIAL.
          READ TABLE lt_tka02 INTO ls_tka02
               WITH KEY bukrs = ls_item-bukrs BINARY SEARCH.
          IF sy-subrc = 0.
            lv_kokrs = ls_tka02-kokrs.
            READ TABLE lt_cskt INTO DATA(ls_cskt)
                 WITH KEY kokrs = lv_kokrs
                          kostl = ls_entityset-kostl BINARY SEARCH.
            IF sy-subrc = 0.
              ls_entityset-kostl_txt = ls_cskt-ktext.
            ENDIF.
          ENDIF.
        ENDIF.

*       --- 8f. header / item fields ------------------------------------
        ls_entityset-lifnr        = ls_item-lifnr.
        ls_entityset-ebeln        = ls_item-ebeln.
        ls_entityset-ebelp        = ls_item-ebelp.
        ls_entityset-bukrs        = ls_item-bukrs.
        ls_entityset-txz01        = ls_item-txz01.
        ls_entityset-ord_unit     = ls_item-meins.
        ls_entityset-eindt        = ls_item-eindt.
        ls_entityset-bedat        = ls_item-bedat.
        ls_entityset-schedule_qty = ls_item-schedule_qty.
        ls_entityset-dlev_qty     = ls_item-dlev_qty.
        ls_entityset-matkl        = ls_item-matkl.
        ls_entityset-ekgrp        = ls_item-ekgrp.
        ls_entityset-knttp        = ls_item-knttp.
        ls_entityset-packno       = ls_item-packno.
        ls_entityset-netwr        = ls_item-netwr.
        ls_entityset-waers        = ls_item-waers.
        ls_entityset-days_over    = sy-datum - ls_item-eindt.

        APPEND ls_entityset TO et_entityset.

      ENDLOOP.

      SORT et_entityset BY days_over DESCENDING ebeln ebelp.

    ENDIF.
  ENDMETHOD.


  METHOD zpoattachmentset_create_entity.
**TRY.
*SUPER->ZPOATTACHMENTSET_CREATE_ENTITY(
*  EXPORTING
*    IV_ENTITY_NAME          =
*    IV_ENTITY_SET_NAME      =
*    IV_SOURCE_NAME          =
*    IT_KEY_TAB              =
**    io_tech_request_context =
*    IT_NAVIGATION_PATH      =
**    io_data_provider        =
**  IMPORTING
**    er_entity               =
*       ).
** CATCH /iwbep/cx_mgw_busi_exception .
** CATCH /iwbep/cx_mgw_tech_exception .
**ENDTRY.


    DATA ls_data TYPE zcl_zmm_po_followup_mpc_ext=>ts_zpoattachment.

    io_data_provider->read_entry_data(
      IMPORTING
        es_data = ls_data ).

*    io_data_provider->read_entry_data( IMPORTING es_data = ls_att_req ).

    me->attach_file_to_po(
      EXPORTING iv_ebeln       = ls_data-ebeln
                iv_filename    = CONV string( ls_data-quot_filename )
                iv_content     = ls_data-quot_value
                iv_description = CONV so_obj_des( ls_data-description )
      IMPORTING ev_doc_id      = DATA(lv_doc_id)
                ev_success     = DATA(lv_att_ok_q)
                ev_message     = DATA(lv_att_msg_q) ).

*        ls_att_req-type    = COND #( WHEN lv_att_ok_q = abap_true THEN 'S' ELSE 'E' ).
*        ls_att_req-message = lv_att_msg_q.
*        CLEAR ls_att_req-value.            "never echo the file back

    MOVE-CORRESPONDING ls_data TO er_entity.
  ENDMETHOD.


  METHOD zpoattachmentset_get_entity.

    DATA: lv_ebeln  TYPE ebeln,
          lv_doc_id TYPE sofolenti1-doc_id.

    LOOP AT it_key_tab INTO DATA(ls_key).
      CASE ls_key-name.
        WHEN 'Ebeln'. lv_ebeln  = ls_key-value.
        WHEN 'DocId'. lv_doc_id = ls_key-value.
      ENDCASE.
    ENDLOOP.

    IF lv_ebeln IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid = /iwbep/cx_mgw_busi_exception=>resource_not_found.
    ENDIF.

    lv_ebeln = |{ lv_ebeln ALPHA = IN }|.

    me->read_po_attachment(
      EXPORTING iv_ebeln    = lv_ebeln
                iv_doc_id   = lv_doc_id
      IMPORTING ev_filename = DATA(lv_fname)
                ev_mimetype = DATA(lv_mime)
                ev_content  = DATA(lv_content)
                ev_success  = DATA(lv_ok)
                ev_message  = DATA(lv_msg) ).

    er_entity-ebeln    = lv_ebeln.
*    er_entity-docid    = lv_doc_id.
    er_entity-quot_filename = lv_fname.
    er_entity-quot_mimetype = lv_mime.
*    er_entity-message  = lv_msg.

*    IF lv_ok = abap_false.
*      er_entity-type = 'E'.
*      RETURN.
*    ENDIF.

*    er_entity-type    = 'S'.
*    er_entity-docsize = xstrlen( lv_content ).

*   VALUE is Edm.Binary -> RAW BYTES, Gateway base64-encodes them
    er_entity-quot_value   = lv_content.

  ENDMETHOD.


  METHOD zpoattachmentset_get_entityset.

*&---------------------------------------------------------------------*
*& Lists the attachments of one purchase order. Metadata only - the
*& content comes from GET_ENTITY on demand, so a PO with several large
*& quotations does not blow up the list response.
*&---------------------------------------------------------------------*

    DATA: lv_ebeln   TYPE ebeln,
          lt_filters TYPE /iwbep/t_mgw_select_option.

    lt_filters = io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_filters INTO DATA(ls_filter).
      IF ls_filter-property = 'EBELN'.
        READ TABLE ls_filter-select_options INTO DATA(ls_sel) INDEX 1.
        IF sy-subrc = 0.
          lv_ebeln = |{ ls_sel-low ALPHA = IN }|.
        ENDIF.
      ENDIF.
    ENDLOOP.

    IF lv_ebeln IS INITIAL.
      RETURN.                              "no PO, no list
    ENDIF.

    me->get_po_attachment_list(
      EXPORTING iv_ebeln   = lv_ebeln
      IMPORTING et_attach  = DATA(lt_attach)
                ev_count   = DATA(lv_cnt)
                ev_message = DATA(lv_msg) ).

    LOOP AT lt_attach INTO DATA(ls_att).

      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<lfs_es>).

      me->read_po_attachment(
        EXPORTING
          iv_ebeln    = lv_ebeln                 " Purchasing Document Number
          iv_doc_id   = ls_att-doc_id                 " Folder Entry ID (Obj+Fol+Forwarder Name)
        IMPORTING
          ev_content  = <lfs_es>-quot_value ).

      <lfs_es>-ebeln       = lv_ebeln.
*      <lfs_es>-docid       = ls_att-doc_id.
      <lfs_es>-quot_filename    = ls_att-filename.
      <lfs_es>-quot_mimetype    = ls_att-mimetype.
*      <lfs_es>-doctype     = ls_att-doc_type.
*      <lfs_es>-docsize     = ls_att-doc_size.
*      <lfs_es>-crdate      = ls_att-crdate.
*      <lfs_es>-creator     = ls_att-creator.
      <lfs_es>-description = ls_att-descr.
*      <lfs_es>-type        = 'S'.
*      <lfs_es>-value = ls_att-.                "content on demand only

    ENDLOOP.

  ENDMETHOD.


  METHOD zprovisionlogset_get_entityset.
**TRY.
*SUPER->ZPROVISIONLOGSET_GET_ENTITYSET(
*  EXPORTING
*    IV_ENTITY_NAME           =
*    IV_ENTITY_SET_NAME       =
*    IV_SOURCE_NAME           =
*    IT_FILTER_SELECT_OPTIONS =
*    IS_PAGING                =
*    IT_KEY_TAB               =
*    IT_NAVIGATION_PATH       =
*    IT_ORDER                 =
*    IV_FILTER_STRING         =
*    IV_SEARCH_STRING         =
**    io_tech_request_context  =
**  IMPORTING
**    et_entityset             =
**    es_response_context      =
*       ).
** CATCH /iwbep/cx_mgw_busi_exception .
** CATCH /iwbep/cx_mgw_tech_exception .
**ENDTRY.

    DATA: lv_email                 TYPE ad_smtpadr,
          lt_filter_select_options TYPE /iwbep/t_mgw_select_option.

    lt_filter_select_options =
        io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_filter_select_options INTO DATA(ls_filter).
      IF ls_filter-property = 'EMAIL'.
        READ TABLE ls_filter-select_options INTO DATA(ls_select) INDEX 1.
        IF sy-subrc = 0.
          lv_email = ls_select-low.
        ENDIF.
      ENDIF.
    ENDLOOP.

    SELECT SINGLE *
      FROM zit_eapps_role
      WHERE email    = @lv_email
        AND app_id   = '01'
        AND app_name = 'PROV_TRACK'
        AND ( role = 'ADMIN' OR role = 'Admin' )
      INTO @DATA(ls_prov_role).

    IF ls_prov_role IS INITIAL.

      SELECT SINGLE *
        FROM zcds_vend_mas
        WHERE email = @lv_email
          AND primary_mail = 'X'
        INTO @DATA(ls_active).
      IF sy-subrc NE 0.
        SELECT SINGLE *
          FROM zcds_vend_mas
          WHERE email = @lv_email
          INTO @ls_active.
      ENDIF.

      IF ls_active IS NOT INITIAL.
        SELECT *
          FROM zibd_ses_pro_log
          WHERE lifnr = @ls_active-vendor
          INTO CORRESPONDING FIELDS OF TABLE @et_entityset.
      ENDIF.

    ELSE.

      SELECT *
        FROM zibd_ses_pro_log
        INTO CORRESPONDING FIELDS OF TABLE @et_entityset.

    ENDIF.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<lfs_entityset>).

      me->read_file_from_al11(
        EXPORTING iv_filename = CONV string( <lfs_entityset>-filename )
        IMPORTING ev_filename = DATA(lv_real_name)
                  ev_content  = DATA(lv_file_x) ).

      IF lv_file_x IS INITIAL.
        CONTINUE.                    "SES stays created
      ENDIF.

      <lfs_entityset>-value = lv_file_x.
    ENDLOOP.
  ENDMETHOD.


  METHOD zprovisiontracks_get_entityset.

*----------------------------------------------------------------------*
* Provision Tracking - PO line item wise
*   Delivery date (EKET-EINDT) restricted to the current financial year
*   FY = 01.04.YYYY to 31.03.YYYY+1
*   Pass GJAHR in the filter to report on a different financial year
*----------------------------------------------------------------------*

*----------------------------------------------------------------------*
* 1. Local types
*----------------------------------------------------------------------*
    TYPES: BEGIN OF ty_po,
             ebeln TYPE ekko-ebeln,
             ebelp TYPE ekpo-ebelp,
             ernam TYPE ekko-ernam,
             lifnr TYPE ekko-lifnr,
             waers TYPE ekko-waers,
             bukrs TYPE ekko-bukrs,
             aedat TYPE ekko-aedat,
             werks TYPE ekpo-werks,
             txz01 TYPE ekpo-txz01,
             brtwr TYPE ekpo-brtwr,
             netwr TYPE ekpo-netwr,
             pstyp TYPE ekpo-pstyp,
             knttp TYPE ekpo-knttp,
             elikz TYPE ekpo-elikz,
             erekz TYPE ekpo-erekz,
             name1 TYPE lfa1-name1,
             eindt TYPE eket-eindt,
             etenr TYPE eket-etenr,
           END OF ty_po.

    TYPES: BEGIN OF ty_out.
             INCLUDE TYPE zst_mm_provision_data.
             TYPES: aedat TYPE ekko-aedat,
             waers TYPE ekko-waers,
             pstyp TYPE ekpo-pstyp,
             knttp TYPE ekpo-knttp,
           END OF ty_out.

    CONSTANTS lc_fy_start TYPE i VALUE 4.      " financial year starts April

    DATA: lt_out TYPE STANDARD TABLE OF ty_out,
          ls_out TYPE ty_out.

    DATA: lr_ebeln  TYPE RANGE OF ekko-ebeln,
          lr_ebelp  TYPE RANGE OF ekpo-ebelp,
          lr_lifnr  TYPE RANGE OF ekko-lifnr,
          lr_bukrs  TYPE RANGE OF ekko-bukrs,
          lr_werks  TYPE RANGE OF ekpo-werks,
          lr_ernam  TYPE RANGE OF ekko-ernam,
          lr_aedat  TYPE RANGE OF ekko-aedat,
          lr_sakto  TYPE RANGE OF ekkn-sakto,
          lr_kostl  TYPE RANGE OF ekkn-kostl,
          lr_pstyp  TYPE RANGE OF ekpo-pstyp,
          lr_deldt  TYPE RANGE OF eket-eindt,
          lr_status TYPE RANGE OF char2,
          lr_gjahr  TYPE RANGE OF gjahr.

    DATA: lv_fy_gjahr TYPE gjahr,
          lv_fy_from  TYPE dats,
          lv_fy_to    TYPE dats,
          lv_year     TYPE i,
          lv_month    TYPE i,
          lv_yy2      TYPE n LENGTH 2.

*----------------------------------------------------------------------*
* 2. Read OData filters
*----------------------------------------------------------------------*
    LOOP AT it_filter_select_options INTO DATA(ls_filter).
      CASE to_upper( ls_filter-property ).
        WHEN 'EBELN'.
          lr_ebeln = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = |{ ls-low  ALPHA = IN }|
                                high = |{ ls-high ALPHA = IN }| ) ).
        WHEN 'EBELP'.
          lr_ebelp = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = |{ ls-low  ALPHA = IN }|
                                high = |{ ls-high ALPHA = IN }| ) ).
        WHEN 'LIFNR'.
          lr_lifnr = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = |{ ls-low  ALPHA = IN }|
                                high = |{ ls-high ALPHA = IN }| ) ).
        WHEN 'BUKRS'.
          lr_bukrs = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = ls-low high = ls-high ) ).
        WHEN 'WERKS'.
          lr_werks = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = ls-low high = ls-high ) ).
        WHEN 'ERNAM'.
          lr_ernam = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = to_upper( ls-low )
                                high = to_upper( ls-high ) ) ).
        WHEN 'AEDAT'.
          lr_aedat = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = ls-low high = ls-high ) ).
        WHEN 'SAKTO'.
          lr_sakto = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = |{ ls-low  ALPHA = IN }|
                                high = |{ ls-high ALPHA = IN }| ) ).
        WHEN 'KOSTL'.
          lr_kostl = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = |{ ls-low  ALPHA = IN }|
                                high = |{ ls-high ALPHA = IN }| ) ).
        WHEN 'PSTYP'.
          lr_pstyp = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = ls-low high = ls-high ) ).
        WHEN 'STATUS'.
          lr_status = VALUE #( FOR ls IN ls_filter-select_options
                               ( sign = ls-sign option = ls-option
                                 low  = ls-low high = ls-high ) ).
        WHEN 'EINDT'.
          lr_deldt = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = ls-low high = ls-high ) ).
        WHEN 'GJAHR'.
          lr_gjahr = VALUE #( FOR ls IN ls_filter-select_options
                              ( sign = ls-sign option = ls-option
                                low  = ls-low high = ls-high ) ).
      ENDCASE.
    ENDLOOP.

    IF lr_pstyp IS INITIAL.
      lr_pstyp = VALUE #( sign = 'I' option = 'EQ' ( low = '9' ) ( low = '1' ) ).
    ENDIF.

*----------------------------------------------------------------------*
* 2a. Financial year window for EINDT
*     Current FY by default; GJAHR filter overrides it
*----------------------------------------------------------------------*
    lv_year  = sy-datum+0(4).
    lv_month = sy-datum+4(2).

    lv_fy_gjahr = COND gjahr( WHEN lv_month >= lc_fy_start
                              THEN lv_year
                              ELSE lv_year - 1 ).

    READ TABLE lr_gjahr INTO DATA(ls_gj) INDEX 1.
    IF sy-subrc = 0 AND ls_gj-low IS NOT INITIAL.
      lv_fy_gjahr = ls_gj-low.
    ENDIF.

    lv_fy_from = |{ lv_fy_gjahr }0401|.          " 01.04.YYYY
    lv_fy_to   = |{ lv_fy_gjahr + 1 }0331|.      " 31.03.YYYY+1

*   Any EINDT filter from the UI is applied on top of the FY window
    IF lr_deldt IS INITIAL.
      lr_deldt = VALUE #( ( sign   = 'I'
                            option = 'BT'
                            low    = lv_fy_from
                            high   = lv_fy_to ) ).
    ENDIF.

*----------------------------------------------------------------------*
* 3. PO header + item + schedule line
*    EINDT bounded by the financial year
*----------------------------------------------------------------------*
    SELECT k~ebeln, p~ebelp, k~ernam, k~lifnr, k~waers, k~bukrs, k~aedat,
           p~werks, p~txz01, p~brtwr, p~netwr, p~pstyp, p~knttp,
           p~elikz, p~erekz, l~name1, d~eindt, d~etenr, l~land1
      FROM ekko AS k
           INNER JOIN ekpo AS p       ON p~ebeln = k~ebeln
           INNER JOIN eket AS d       ON d~ebeln = p~ebeln
                                     AND d~ebelp = p~ebelp
           LEFT OUTER JOIN lfa1 AS l  ON l~lifnr = k~lifnr
      WHERE k~bstyp =  'F'
        AND k~loekz =  @space
        AND p~loekz =  @space
        AND d~eindt >= @lv_fy_from
        AND d~eindt <= @lv_fy_to
        AND d~eindt IN @lr_deldt
        AND k~ebeln IN @lr_ebeln
        AND k~bukrs IN @lr_bukrs
        AND k~lifnr IN @lr_lifnr
        AND k~ernam IN @lr_ernam
        AND k~aedat IN @lr_aedat
        AND p~ebelp IN @lr_ebelp
        AND p~werks IN ( 'HD01', 'HD03', 'UB01', 'UL01' ) "@lr_werks
        AND p~pstyp IN @lr_pstyp
      INTO TABLE @DATA(lt_po).

    IF lt_po IS INITIAL.
      RETURN.
    ENDIF.

*   One row per PO item - keep the earliest schedule line in the FY.
*   Without this a multi-schedule item would break the EBELN/EBELP key.
    SORT lt_po BY ebeln ebelp eindt etenr.
    DELETE ADJACENT DUPLICATES FROM lt_po COMPARING ebeln ebelp.

*----------------------------------------------------------------------*
* 4. Account assignment
*----------------------------------------------------------------------*
    SELECT ebeln, ebelp, zekkn, sakto, kostl
      FROM ekkn
      FOR ALL ENTRIES IN @lt_po
      WHERE ebeln = @lt_po-ebeln
        AND ebelp = @lt_po-ebelp
      INTO TABLE @DATA(lt_ekkn).

    SORT lt_ekkn BY ebeln ebelp zekkn.
    DELETE ADJACENT DUPLICATES FROM lt_ekkn COMPARING ebeln ebelp.

*----------------------------------------------------------------------*
* 5. Service entry sheets (up to FY end)
*----------------------------------------------------------------------*
    SELECT lblni, ebeln, ebelp, kzabn, loekz, ernam, erdat, lwert, txz01, waers AS ses_cur
      FROM essr
      FOR ALL ENTRIES IN @lt_po
      WHERE ebeln =  @lt_po-ebeln
        AND ebelp =  @lt_po-ebelp
        AND erdat <= @lv_fy_to
      INTO TABLE @DATA(lt_essr).

    SORT lt_essr BY ebeln ebelp erdat lblni.

*----------------------------------------------------------------------*
* 6. PO history (1 = GR/MIGO, 9 = service entry) up to FY end
*----------------------------------------------------------------------*
    SELECT ebeln, ebelp, vgabe, shkzg, budat, dmbtr, wrbtr, menge, lfbnr, belnr, waers AS gr_cur
      FROM ekbe
      FOR ALL ENTRIES IN @lt_po
      WHERE ebeln =  @lt_po-ebeln
        AND ebelp =  @lt_po-ebelp
        AND vgabe IN ( '1', '9' )
        AND budat <= @lv_fy_to
      INTO TABLE @DATA(lt_ekbe).

    SORT lt_ekbe BY ebeln ebelp budat.

*----------------------------------------------------------------------*
* 7. Texts
*----------------------------------------------------------------------*
    DATA: lt_skat TYPE SORTED TABLE OF skat WITH NON-UNIQUE KEY saknr,
          lt_cskt TYPE SORTED TABLE OF cskt WITH NON-UNIQUE KEY kostl.

    IF lt_ekkn IS NOT INITIAL.
      SELECT spras, ktopl, saknr, txt20, txt50
        FROM skat
        FOR ALL ENTRIES IN @lt_ekkn
        WHERE spras = @sy-langu
          AND saknr = @lt_ekkn-sakto
        INTO CORRESPONDING FIELDS OF TABLE @lt_skat.

      SELECT kokrs, kostl, datbi, spras, ktext, ltext
        FROM cskt
        FOR ALL ENTRIES IN @lt_ekkn
        WHERE spras =  @sy-langu
          AND kokrs =  '1000'
          AND kostl =  @lt_ekkn-kostl
          AND datbi >= @sy-datum
        INTO CORRESPONDING FIELDS OF TABLE @lt_cskt.
    ENDIF.

*----------------------------------------------------------------------*
* 8. Build result - one row per PO line item
*----------------------------------------------------------------------*
    DATA: lv_gr_val  TYPE dmbtr,
          lv_ses_val TYPE dmbtr,
          lv_ses_cnt TYPE i,
          lv_rev_cnt TYPE i.

    LOOP AT lt_po INTO DATA(ls_po).

      CLEAR ls_out.
      ls_out-ebeln  = ls_po-ebeln.
      ls_out-land1  = ls_po-land1.
      ls_out-ebelp  = ls_po-ebelp.
      ls_out-eindt  = ls_po-eindt.
      ls_out-ernam  = ls_po-ernam.
      ls_out-lifnr  = ls_po-lifnr.
      ls_out-name1  = ls_po-name1.
      ls_out-ktext1 = ls_po-txz01.
      ls_out-tbtwr  = ls_po-brtwr.
      ls_out-bukrs  = ls_po-bukrs.
      ls_out-werks  = ls_po-werks.
      ls_out-aedat  = ls_po-aedat.
      ls_out-waers  = ls_po-waers.
      ls_out-pstyp  = ls_po-pstyp.
      ls_out-knttp  = ls_po-knttp.

*     Financial year / period derived from the delivery date
      ls_out-gjahr = lv_fy_gjahr.

      lv_month = ls_po-eindt+4(2).
      lv_year  = ls_po-eindt+0(4).

*     --- comment the next four lines out until the DDIC fields exist ---
      ls_out-monat   = COND #( WHEN lv_month >= lc_fy_start
                               THEN lv_month - ( lc_fy_start - 1 )
                               ELSE lv_month + ( 12 - lc_fy_start + 1 ) ).
      ls_out-quarter = SWITCH #( ls_out-monat
                         WHEN 1 OR 2 OR 3 THEN 'Q1'
                         WHEN 4 OR 5 OR 6 THEN 'Q2'
                         WHEN 7 OR 8 OR 9 THEN 'Q3'
                         ELSE                  'Q4' ).
      lv_yy2 = ( lv_fy_gjahr + 1 ) MOD 100.
      ls_out-fiscyear_txt = |FY { lv_fy_gjahr }-{ lv_yy2 }|.
*     -------------------------------------------------------------------

      READ TABLE lt_ekkn INTO DATA(ls_ekkn)
           WITH KEY ebeln = ls_po-ebeln
                    ebelp = ls_po-ebelp BINARY SEARCH.
      IF sy-subrc = 0.
        ls_out-sakto = ls_ekkn-sakto.
        ls_out-kostl = ls_ekkn-kostl.

        READ TABLE lt_skat INTO DATA(ls_skat) WITH KEY saknr = ls_ekkn-sakto.
        IF sy-subrc = 0.
          ls_out-sakto_txt = ls_skat-txt50.
        ENDIF.

        READ TABLE lt_cskt INTO DATA(ls_cskt) WITH KEY kostl = ls_ekkn-kostl.
        IF sy-subrc = 0.
          ls_out-kostl_txt = ls_cskt-ktext.
        ENDIF.
      ENDIF.

      IF ( lr_sakto IS NOT INITIAL AND ls_out-sakto NOT IN lr_sakto )
      OR ( lr_kostl IS NOT INITIAL AND ls_out-kostl NOT IN lr_kostl ).
        CONTINUE.
      ENDIF.

*     GR / MIGO value net of cancellations
      CLEAR lv_gr_val.
      LOOP AT lt_ekbe INTO DATA(ls_ekbe)
           WHERE ebeln = ls_po-ebeln
             AND ebelp = ls_po-ebelp
             AND vgabe = '1'.
        IF ls_ekbe-shkzg = 'H'.
          lv_gr_val = lv_gr_val - ls_ekbe-dmbtr.
        ELSE.
          lv_gr_val = lv_gr_val + ls_ekbe-dmbtr.
        ENDIF.
        ls_out-gr_cur = ls_ekbe-gr_cur.
      ENDLOOP.
      ls_out-gr_val = lv_gr_val.

*     posting date: the latest GR / service entry posting of the item (blank until one exists)
      CLEAR ls_out-budat.
      LOOP AT lt_ekbe INTO DATA(ls_bud)
           WHERE ebeln = ls_po-ebeln
             AND ebelp = ls_po-ebelp.
        IF ls_bud-budat > ls_out-budat.
          ls_out-budat = ls_bud-budat.
        ENDIF.
      ENDLOOP.

*     Service entry sheet evaluation
      CLEAR: lv_ses_val, lv_ses_cnt, lv_rev_cnt.
      LOOP AT lt_essr INTO DATA(ls_essr)
           WHERE ebeln = ls_po-ebeln
             AND ebelp = ls_po-ebelp.
        lv_ses_cnt   = lv_ses_cnt + 1.
        ls_out-lblni = ls_essr-lblni.
        IF ls_essr-loekz = 'X'.
          lv_rev_cnt = lv_rev_cnt + 1.
        ELSEIF ls_essr-kzabn = 'X'.
          lv_ses_val = lv_ses_val + ls_essr-lwert.
        ENDIF.
        ls_out-ses_cur = ls_essr-ses_cur.
      ENDLOOP.

      ls_out-ses_val      = lv_ses_val.
      ls_out-gr_flag      = COND #( WHEN lv_gr_val  <> 0 THEN 'X' ).
      ls_out-ses_flag     = COND #( WHEN lv_ses_cnt >  0 THEN 'X' ).
      ls_out-ses_rev_flag = COND #( WHEN lv_rev_cnt >  0 THEN 'X' ).

*     Status derivation
      IF lv_ses_cnt = 0.
        IF lv_gr_val <> 0.
          ls_out-status     = '02'.
          ls_out-status_txt = 'GR / MIGO posted - Service Entry Sheet not created'.
        ELSE.
          ls_out-status     = '01'.
          ls_out-status_txt = 'Service Entry Sheet not created'.
        ENDIF.
      ELSEIF lv_rev_cnt = lv_ses_cnt OR lv_ses_val IS INITIAL.
        IF lv_rev_cnt > 0.
          ls_out-status     = '03'.
          ls_out-status_txt = 'Service Entry Sheet created and reversed'.
        ELSE.
          ls_out-status     = '04'.
          ls_out-status_txt = 'Service Entry Sheet created - acceptance pending'.
        ENDIF.
      ELSE.
        ls_out-status     = '05'.
        ls_out-status_txt = 'Service Entry Sheet created and accepted'.
        IF lv_rev_cnt > 0.
          ls_out-status_txt = 'SES accepted - partly reversed'.
        ENDIF.
      ENDIF.

*     Pending provision value
*     NOTE: TBTWR is in PO currency, PEND_VAL references T001-WAERS.
*           Add CONVERT_TO_LOCAL_CURRENCY here if they differ.
      ls_out-pend_val = ls_po-brtwr - lv_ses_val.
      IF ls_out-pend_val < 0.
        CLEAR ls_out-pend_val.
      ENDIF.

      IF ls_po-elikz = 'X' AND ls_po-erekz = 'X'.
        CLEAR ls_out-pend_val.
      ENDIF.

      IF lr_status IS NOT INITIAL AND ls_out-status NOT IN lr_status.
        CONTINUE.
      ENDIF.

      ls_out-bukrs = ls_po-bukrs.
      ls_out-werks = ls_po-werks.
      APPEND ls_out TO lt_out.
    ENDLOOP.

    SORT lt_out BY eindt ebeln ebelp.

*----------------------------------------------------------------------*
* 9. $inlinecount + paging
*----------------------------------------------------------------------*
    IF io_tech_request_context->has_inlinecount( ) = abap_true.
      es_response_context-inlinecount = lines( lt_out ).
    ENDIF.

    IF is_paging-skip > 0.
      DELETE lt_out TO is_paging-skip.
    ENDIF.

    IF is_paging-top > 0 AND lines( lt_out ) > is_paging-top.
      DELETE lt_out FROM is_paging-top + 1.
    ENDIF.

*----------------------------------------------------------------------*
* 10. Map to entity set
*----------------------------------------------------------------------*
    MOVE-CORRESPONDING lt_out TO et_entityset.



*  METHOD zprovisiontracks_get_entityset.
***TRY.
**SUPER->ZPROVISIONTRACKS_GET_ENTITYSET(
**  EXPORTING
**    IV_ENTITY_NAME           =
**    IV_ENTITY_SET_NAME       =
**    IV_SOURCE_NAME           =
**    IT_FILTER_SELECT_OPTIONS =
**    IS_PAGING                =
**    IT_KEY_TAB               =
**    IT_NAVIGATION_PATH       =
**    IT_ORDER                 =
**    IV_FILTER_STRING         =
**    IV_SEARCH_STRING         =
***    io_tech_request_context  =
***  IMPORTING
***    et_entityset             =
***    es_response_context      =
**       ).
*** CATCH /iwbep/cx_mgw_busi_exception .
*** CATCH /iwbep/cx_mgw_tech_exception .
***ENDTRY.
*
**----------------------------------------------------------------------*
** 1. Local types
**----------------------------------------------------------------------*
*    TYPES: BEGIN OF ty_po,
*             ebeln TYPE ekko-ebeln,
*             ebelp TYPE ekpo-ebelp,
*             ernam TYPE ekko-ernam,
*             lifnr TYPE ekko-lifnr,
*             waers TYPE ekko-waers,
*             bukrs TYPE ekko-bukrs,
*             aedat TYPE ekko-aedat,
*             werks TYPE ekpo-werks,
*             txz01 TYPE ekpo-txz01,
*             brtwr TYPE ekpo-brtwr,
*             netwr TYPE ekpo-netwr,
*             pstyp TYPE ekpo-pstyp,
*             knttp TYPE ekpo-knttp,
*             elikz TYPE ekpo-elikz,
*             erekz TYPE ekpo-erekz,
*             name1 TYPE lfa1-name1,
*           END OF ty_po.
*
*    TYPES: BEGIN OF ty_out.
*             INCLUDE TYPE zst_mm_provision_data.
*             TYPES:   bukrs TYPE ekko-bukrs,
*             werks TYPE ekpo-werks,
*             aedat TYPE ekko-aedat,
*             waers TYPE ekko-waers,
*             pstyp TYPE ekpo-pstyp,
*             knttp TYPE ekpo-knttp,
**             status        TYPE c LENGTH 2,
**             status_txt    TYPE c LENGTH 60,
**             gr_flag       TYPE c LENGTH 1,
**             ses_flag      TYPE c LENGTH 1,
**             ses_rev_flag  TYPE c LENGTH 1,
**             gr_val        TYPE dmbtr,
**             ses_val       TYPE dmbtr,
**             ses_count     TYPE i,
**             ses_rev_count TYPE i,
**             erdat_ses     TYPE dats,
*           END OF ty_out.
*
*    DATA: lt_out    TYPE STANDARD TABLE OF ty_out,
*          ls_out    TYPE ty_out,
*          lv_maxrow TYPE i VALUE 50000.
*
*    DATA: lr_ebeln  TYPE RANGE OF ekko-ebeln,
*          lr_ebelp  TYPE RANGE OF ekpo-ebelp,
*          lr_lifnr  TYPE RANGE OF ekko-lifnr,
*          lr_bukrs  TYPE RANGE OF ekko-bukrs,
*          lr_werks  TYPE RANGE OF ekpo-werks,
*          lr_ernam  TYPE RANGE OF ekko-ernam,
*          lr_aedat  TYPE RANGE OF ekko-aedat,
*          lr_sakto  TYPE RANGE OF ekkn-sakto,
*          lr_kostl  TYPE RANGE OF ekkn-kostl,
*          lr_pstyp  TYPE RANGE OF ekpo-pstyp,
*          lr_deldt  TYPE RANGE OF eket-eindt,
*          lr_status TYPE RANGE OF char2.
*
**----------------------------------------------------------------------*
** 2. Read OData filters
**----------------------------------------------------------------------*
*    LOOP AT it_filter_select_options INTO DATA(ls_filter).
*      CASE to_upper( ls_filter-property ).
*        WHEN 'EBELN'.
*          lr_ebeln = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = |{ ls-low  ALPHA = IN }|
*                                high = |{ ls-high ALPHA = IN }| ) ).
*        WHEN 'EBELP'.
*          lr_ebelp = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = |{ ls-low  ALPHA = IN }|
*                                high = |{ ls-high ALPHA = IN }| ) ).
*        WHEN 'LIFNR'.
*          lr_lifnr = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = |{ ls-low  ALPHA = IN }|
*                                high = |{ ls-high ALPHA = IN }| ) ).
*        WHEN 'BUKRS'.
*          lr_bukrs = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = ls-low high = ls-high ) ).
*        WHEN 'WERKS'.
*          lr_werks = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = ls-low high = ls-high ) ).
*        WHEN 'ERNAM'.
*          lr_ernam = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = to_upper( ls-low )
*                                high = to_upper( ls-high ) ) ).
*        WHEN 'AEDAT'.
*          lr_aedat = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = ls-low high = ls-high ) ).
*        WHEN 'SAKTO'.
*          lr_sakto = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = |{ ls-low  ALPHA = IN }|
*                                high = |{ ls-high ALPHA = IN }| ) ).
*        WHEN 'KOSTL'.
*          lr_kostl = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = |{ ls-low  ALPHA = IN }|
*                                high = |{ ls-high ALPHA = IN }| ) ).
*        WHEN 'PSTYP'.
*          lr_pstyp = VALUE #( FOR ls IN ls_filter-select_options
*                              ( sign = ls-sign option = ls-option
*                                low  = ls-low high = ls-high ) ).
*        WHEN 'STATUS'.
*          lr_status = VALUE #( FOR ls IN ls_filter-select_options
*                               ( sign = ls-sign option = ls-option
*                                 low  = ls-low high = ls-high ) ).
*        WHEN 'EINDT'.
*          lr_deldt = VALUE #( FOR ls IN ls_filter-select_options
*                               ( sign = ls-sign option = ls-option
*                                 low  = ls-low high = ls-high ) ).
*      ENDCASE.
*    ENDLOOP.
*
** Default: only service (9) and limit (1) items are provision relevant
*    IF lr_pstyp IS INITIAL.
*      lr_pstyp = VALUE #( sign = 'I' option = 'EQ' ( low = '9' ) ( low = '1' ) ).
*    ENDIF.
*
**----------------------------------------------------------------------*
** 3. PO header + item
**----------------------------------------------------------------------*
*    SELECT k~ebeln, p~ebelp, k~ernam, k~lifnr, k~waers, k~bukrs, k~aedat,
*           p~werks, p~txz01, p~brtwr, p~netwr, p~pstyp, p~knttp,
*           p~elikz, p~erekz, l~name1, d~eindt, d~etenr
*      FROM ekko AS k
*      INNER JOIN ekpo AS p       ON p~ebeln = k~ebeln
*      INNER JOIN eket as d       ON p~ebeln = d~ebeln AND p~ebelp = d~ebelp
*      LEFT OUTER JOIN lfa1 AS l  ON l~lifnr = k~lifnr
*      WHERE k~bstyp =  'F'
*        AND k~loekz =  @space
*        AND p~loekz =  @space
*        AND k~ebeln IN @lr_ebeln
*        AND k~bukrs IN @lr_bukrs
*        AND k~lifnr IN @lr_lifnr
*        AND k~ernam IN @lr_ernam
*        AND k~aedat IN @lr_aedat
*        AND p~ebelp IN @lr_ebelp
*        AND p~werks IN @lr_werks
*        AND p~pstyp IN @lr_pstyp
*        AND d~eindt IN @lr_deldt
*      INTO TABLE @DATA(lt_po).
*
*    IF lt_po IS INITIAL.
*      RETURN.
*    ENDIF.
*
**----------------------------------------------------------------------*
** 4. Account assignment
**----------------------------------------------------------------------*
*    SELECT ebeln, ebelp, zekkn, sakto, kostl
*      FROM ekkn
*      FOR ALL ENTRIES IN @lt_po
*      WHERE ebeln = @lt_po-ebeln
*        AND ebelp = @lt_po-ebelp
*      INTO TABLE @DATA(lt_ekkn).
*
*    SORT lt_ekkn BY ebeln ebelp zekkn.
*    DELETE ADJACENT DUPLICATES FROM lt_ekkn COMPARING ebeln ebelp.
*
**----------------------------------------------------------------------*
** 5. Service entry sheets
**----------------------------------------------------------------------*
*    SELECT lblni, ebeln, ebelp, kzabn, loekz, ernam, erdat, lwert, txz01
*      FROM essr
*      FOR ALL ENTRIES IN @lt_po
*      WHERE ebeln = @lt_po-ebeln
*        AND ebelp = @lt_po-ebelp
*      INTO TABLE @DATA(lt_essr).
*
*    SORT lt_essr BY ebeln ebelp erdat lblni.
*
**----------------------------------------------------------------------*
** 6. PO history (VGABE 1 = GR/MIGO, 9 = service entry)
**----------------------------------------------------------------------*
*    SELECT ebeln, ebelp, vgabe, shkzg, budat, dmbtr, wrbtr, menge, lfbnr, belnr
*      FROM ekbe
*      FOR ALL ENTRIES IN @lt_po
*      WHERE ebeln =  @lt_po-ebeln
*        AND ebelp =  @lt_po-ebelp
*        AND vgabe IN ( '1', '9' )
*      INTO TABLE @DATA(lt_ekbe).
*
*    SORT lt_ekbe BY ebeln ebelp.
*
**----------------------------------------------------------------------*
** 7. Texts
**----------------------------------------------------------------------*
*    DATA: lt_skat TYPE SORTED TABLE OF skat WITH NON-UNIQUE KEY saknr,
*          lt_cskt TYPE SORTED TABLE OF cskt WITH NON-UNIQUE KEY kostl.
*
**    SELECT SINGLE ktopl FROM t001
**      WHERE bukrs = @lt_po[ 1 ]-bukrs INTO @DATA(lv_ktopl).
**
**    SELECT SINGLE kokrs FROM tka02
**      WHERE bukrs = @lt_po[ 1 ]-bukrs INTO @DATA(lv_kokrs).
*
*    IF lt_ekkn IS NOT INITIAL.
*      SELECT spras, ktopl, saknr, txt20, txt50
*        FROM skat
*        FOR ALL ENTRIES IN @lt_ekkn
*        WHERE spras = @sy-langu
**          AND ktopl = @lv_ktopl
*          AND saknr = @lt_ekkn-sakto
*        INTO CORRESPONDING FIELDS OF TABLE @lt_skat.
*
*      SELECT kokrs, kostl, datbi, spras, ktext, ltext
*        FROM cskt
*        FOR ALL ENTRIES IN @lt_ekkn
*        WHERE spras =  @sy-langu
*          AND kokrs =  '1000'
*          AND kostl =  @lt_ekkn-kostl
*          AND datbi >= @sy-datum
*        INTO CORRESPONDING FIELDS OF TABLE @lt_cskt.
*    ENDIF.
*
**----------------------------------------------------------------------*
** 8. Build result - one row per PO line item
**----------------------------------------------------------------------*
*    DATA: lv_gr_val  TYPE dmbtr,
*          lv_ses_val TYPE dmbtr,
*          lv_ses_cnt TYPE i,
*          lv_rev_cnt TYPE i.
*
*    LOOP AT lt_po INTO DATA(ls_po).
*
*      CLEAR ls_out.
*      ls_out-ebeln  = ls_po-ebeln.
*      ls_out-ebelp  = ls_po-ebelp.
*      ls_out-eindt  = ls_po-eindt.
*      ls_out-ernam  = ls_po-ernam.
*      ls_out-lifnr  = ls_po-lifnr.
*      ls_out-name1  = ls_po-name1.
*      ls_out-ktext1 = ls_po-txz01.
*      ls_out-tbtwr  = ls_po-brtwr.
*      ls_out-bukrs  = ls_po-bukrs.
*      ls_out-werks  = ls_po-werks.
*      ls_out-aedat  = ls_po-aedat.
*      ls_out-waers  = ls_po-waers.
*      ls_out-pstyp  = ls_po-pstyp.
*      ls_out-knttp  = ls_po-knttp.
*      ls_out-gjahr  = sy-datum+0(4).
*
*      READ TABLE lt_ekkn INTO DATA(ls_ekkn)
*           WITH KEY ebeln = ls_po-ebeln
*                    ebelp = ls_po-ebelp BINARY SEARCH.
*      IF sy-subrc = 0.
*        ls_out-sakto = ls_ekkn-sakto.
*        ls_out-kostl = ls_ekkn-kostl.
*
*        READ TABLE lt_skat INTO DATA(ls_skat) WITH KEY saknr = ls_ekkn-sakto.
*        IF sy-subrc = 0.
*          ls_out-sakto_txt = ls_skat-txt50.
*        ENDIF.
*
*        READ TABLE lt_cskt INTO DATA(ls_cskt) WITH KEY kostl = ls_ekkn-kostl.
*        IF sy-subrc = 0.
*          ls_out-kostl_txt = ls_cskt-ktext.
*        ENDIF.
*      ENDIF.
*
*      IF ( lr_sakto IS NOT INITIAL AND ls_out-sakto NOT IN lr_sakto )
*      OR ( lr_kostl IS NOT INITIAL AND ls_out-kostl NOT IN lr_kostl ).
*        CONTINUE.
*      ENDIF.
*
**   GR / MIGO value net of cancellations
*      CLEAR lv_gr_val.
*      LOOP AT lt_ekbe INTO DATA(ls_ekbe)
*           WHERE ebeln = ls_po-ebeln
*             AND ebelp = ls_po-ebelp
*             AND vgabe = '1'.
*        IF ls_ekbe-shkzg = 'H'.
*          lv_gr_val = lv_gr_val - ls_ekbe-dmbtr.
*        ELSE.
*          lv_gr_val = lv_gr_val + ls_ekbe-dmbtr.
*        ENDIF.
*      ENDLOOP.
*      ls_out-gr_val = lv_gr_val.
*
**   Service entry sheet evaluation
*      CLEAR: lv_ses_val, lv_ses_cnt, lv_rev_cnt.
*      LOOP AT lt_essr INTO DATA(ls_essr)
*           WHERE ebeln = ls_po-ebeln
*             AND ebelp = ls_po-ebelp.
*        lv_ses_cnt       = lv_ses_cnt + 1.
*        ls_out-lblni     = ls_essr-lblni.
**        ls_out-erdat_ses = ls_essr-erdat.
*        IF ls_essr-loekz = 'X'.
*          lv_rev_cnt = lv_rev_cnt + 1.
*        ELSEIF ls_essr-kzabn = 'X'.
*          lv_ses_val = lv_ses_val + ls_essr-lwert.
*        ENDIF.
*      ENDLOOP.
*
**      ls_out-ses_count     = lv_ses_cnt.
**      ls_out-ses_rev_count = lv_rev_cnt.
*      ls_out-ses_val       = lv_ses_val.
*      ls_out-gr_flag       = COND #( WHEN lv_gr_val  <> 0 THEN 'X' ).
*      ls_out-ses_flag      = COND #( WHEN lv_ses_cnt > 0  THEN 'X' ).
*      ls_out-ses_rev_flag  = COND #( WHEN lv_rev_cnt > 0  THEN 'X' ).
*
**   Status derivation
*      IF lv_ses_cnt = 0.
*        IF lv_gr_val <> 0.
*          ls_out-status     = '02'.
*          ls_out-status_txt = 'GR / MIGO posted - Service Entry Sheet not created'.
*        ELSE.
*          ls_out-status     = '01'.
*          ls_out-status_txt = 'Service Entry Sheet not created'.
*        ENDIF.
*      ELSEIF lv_rev_cnt = lv_ses_cnt OR lv_ses_val IS INITIAL.
*        IF lv_rev_cnt > 0.
*          ls_out-status     = '03'.
*          ls_out-status_txt = 'Service Entry Sheet created and reversed'.
*        ELSE.
*          ls_out-status     = '04'.
*          ls_out-status_txt = 'Service Entry Sheet created - acceptance pending'.
*        ENDIF.
*      ELSE.
*        ls_out-status     = '05'.
*        ls_out-status_txt = 'Service Entry Sheet created and accepted'.
*        IF lv_rev_cnt > 0.
*          ls_out-status_txt = 'SES accepted - partly reversed'.
*        ENDIF.
*      ENDIF.
*
**   Pending provision value
**   NOTE: TBTWR is in PO currency, PEND_VAL references T001-WAERS.
**         Add CONVERT_TO_LOCAL_CURRENCY here if they differ.
*      ls_out-pend_val = ls_po-brtwr - lv_ses_val.
*      IF ls_out-pend_val < 0.
*        CLEAR ls_out-pend_val.
*      ENDIF.
*
*      IF ls_po-elikz = 'X' AND ls_po-erekz = 'X'.
*        CLEAR ls_out-pend_val.
*      ENDIF.
*
*      IF lr_status IS NOT INITIAL AND ls_out-status NOT IN lr_status.
*        CONTINUE.
*      ENDIF.
*
*      APPEND ls_out TO lt_out.
*    ENDLOOP.
*
*    SORT lt_out BY ebeln ebelp.
*
**----------------------------------------------------------------------*
** 9. $inlinecount + paging
**----------------------------------------------------------------------*
*    IF io_tech_request_context->has_inlinecount( ) = abap_true.
*      es_response_context-inlinecount = lines( lt_out ).
*    ENDIF.
*
*    IF is_paging-skip > 0.
*      DELETE lt_out TO is_paging-skip.
*    ENDIF.
*
*    IF is_paging-top > 0 AND lines( lt_out ) > is_paging-top.
*      DELETE lt_out FROM is_paging-top + 1.
*    ENDIF.
*
**----------------------------------------------------------------------*
** 10. Map to entity set
**----------------------------------------------------------------------*
*    MOVE-CORRESPONDING lt_out TO et_entityset.
*  ENDMETHOD.
  ENDMETHOD.


  METHOD zvendorpofollowu_get_entityset.

*&---------------------------------------------------------------------*
*& ZAction = 'U'  -> Upcoming Provision  (SES still pending)
*& ZAction = 'PA' -> Pending Approval    (driven by the log table)
*&
*& ATTACHMENTS
*&   The document is read through READ_FILE_FROM_AL11, the same helper
*&   CREATE_DEEP_ENTITY uses for the SES attachment. Having one
*&   resolver is what stops the two consumers disagreeing about
*&   whether the file is "..._ARTWORK" or "..._ARTWORK.pdf".
*&
*&   VALUE is Edm.Binary (ABAP xstring) - the RAW BYTES are assigned.
*&   Gateway base64-encodes them when it serialises the response.
*&   Encoding here as well produced an empty VALUE in the payload.
*&---------------------------------------------------------------------*

    CONSTANTS: lc_pdf_mime TYPE string VALUE 'application/pdf',
               lc_max_kb   TYPE i      VALUE 2048.         "2 MB

    TYPES: BEGIN OF ty_po,
             ebeln      TYPE ekko-ebeln,
             lifnr      TYPE ekko-lifnr,
             bukrs      TYPE ekko-bukrs,
             ekorg      TYPE ekko-ekorg,
             ekgrp      TYPE ekko-ekgrp,
             bsart      TYPE ekko-bsart,
             bedat      TYPE ekko-bedat,
             waers      TYPE ekko-waers,
             ebelp      TYPE ekpo-ebelp,
             txz01      TYPE ekpo-txz01,
             pstyp      TYPE ekpo-pstyp,
             menge      TYPE ekpo-menge,
             packno     TYPE ekpo-packno,
             meins      TYPE ekpo-meins,
             netwr      TYPE ekpo-netwr,
             werks      TYPE ekpo-werks,
             eindt      TYPE eket-eindt,
             ses_status TYPE char10,
             last_ses   TYPE essr-lblni,
           END OF ty_po.

    TYPES: BEGIN OF ty_key,
             ebeln TYPE ekko-ebeln,
             ebelp TYPE ekpo-ebelp,
           END OF ty_key.

    TYPES: BEGIN OF ty_val,
             ebeln  TYPE ekko-ebeln,
             ebelp  TYPE ekpo-ebelp,
             netval TYPE ekbe-wrbtr,
           END OF ty_val.

    TYPES: BEGIN OF ty_vendor,
             lifnr TYPE lfa1-lifnr,
             name1 TYPE lfa1-name1,
           END OF ty_vendor.

    DATA: lv_email                 TYPE ad_smtpadr,
          lv_action                TYPE char2,
          lv_vendor                TYPE lifnr,
          lv_is_admin              TYPE abap_bool VALUE abap_false,
          lt_filter_select_options TYPE /iwbep/t_mgw_select_option,
          it_po                    TYPE TABLE OF ty_po,
          lt_ses_active            TYPE SORTED TABLE OF ty_key
                                        WITH UNIQUE KEY ebeln ebelp,
          lt_ses_rev               TYPE SORTED TABLE OF ty_key
                                        WITH UNIQUE KEY ebeln ebelp,
          lt_ekbe_sum              TYPE SORTED TABLE OF ty_val
                                        WITH UNIQUE KEY ebeln ebelp,
          lt_log_details           TYPE STANDARD TABLE OF zibd_ses_pro_log
                                        WITH EMPTY KEY,
          lt_lifnr                 TYPE STANDARD TABLE OF lfa1-lifnr
                                        WITH EMPTY KEY,
          lt_vendor                TYPE STANDARD TABLE OF ty_vendor
                                        WITH EMPTY KEY.

*--------------------------------------------------------------------*
* 1. Filters
*--------------------------------------------------------------------*
    lt_filter_select_options =
        io_tech_request_context->get_filter( )->get_filter_select_options( ).

    LOOP AT lt_filter_select_options INTO DATA(ls_filter).
      CASE ls_filter-property.
        WHEN 'EMAIL'.
          READ TABLE ls_filter-select_options INTO DATA(ls_select) INDEX 1.
          IF sy-subrc = 0.
            lv_email = ls_select-low.
          ENDIF.
        WHEN 'ZACTION'.
          READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
          IF sy-subrc = 0.
            lv_action = ls_select-low.
          ENDIF.
      ENDCASE.
    ENDLOOP.

    IF lv_email IS INITIAL OR lv_action IS INITIAL.
      RETURN.
    ENDIF.

*--------------------------------------------------------------------*
* 2. Role
*--------------------------------------------------------------------*
    SELECT SINGLE *
      FROM zit_eapps_role
      WHERE email    = @lv_email
        AND app_id   = '01'
        AND app_name = 'PROV_TRACK'
        AND ( role = 'ADMIN' OR role = 'Admin' )
      INTO @DATA(ls_prov_role).

    IF ls_prov_role IS NOT INITIAL.
      lv_is_admin = abap_true.
    ELSE.
      SELECT SINGLE * FROM zcds_vend_mas
        WHERE email = @lv_email AND primary_mail = 'X'
        INTO @DATA(ls_active).
      IF sy-subrc <> 0.
        SELECT SINGLE * FROM zcds_vend_mas
          WHERE email = @lv_email
          INTO @ls_active.
      ENDIF.

      IF ls_active IS INITIAL.
        RETURN.
      ENDIF.
      lv_vendor = ls_active-vendor.
    ENDIF.

*--------------------------------------------------------------------*
* 3. Fiscal year window
*--------------------------------------------------------------------*
    SELECT SINGLE periv FROM t001
      WHERE bukrs = '1000' INTO @DATA(lv_periv).

    DATA(cv_gjahr) = CONV gjahr( sy-datum+0(4) ).
    DATA: ev_date_fr TYPE sy-datum,
          ev_date_to TYPE sy-datum.

    SELECT SINGLE anzbp FROM t009
      WHERE periv = @lv_periv INTO @DATA(lv_anzbp).

    DATA(lv_last_per) = CONV poper( lv_anzbp ).

    CALL FUNCTION 'FIRST_DAY_IN_PERIOD_GET'
      EXPORTING
        i_gjahr        = cv_gjahr
        i_periv        = lv_periv
        i_poper        = '001'
      IMPORTING
        e_date         = ev_date_fr
      EXCEPTIONS
        input_false    = 1
        t009_notfound  = 2
        t009b_notfound = 3
        OTHERS         = 4.

    CALL FUNCTION 'LAST_DAY_IN_PERIOD_GET'
      EXPORTING
        i_gjahr        = cv_gjahr
        i_periv        = lv_periv
        i_poper        = lv_last_per
      IMPORTING
        e_date         = ev_date_to
      EXCEPTIONS
        input_false    = 1
        t009_notfound  = 2
        t009b_notfound = 3
        OTHERS         = 4.

    IF ev_date_fr IS INITIAL OR ev_date_to IS INITIAL.
      RETURN.
    ENDIF.

*====================================================================*
* BRANCH  U  =  Upcoming Provision  (SES still pending)
*====================================================================*
    IF lv_action = 'U'.

      IF lv_is_admin = abap_true.
        SELECT k~ebeln, k~lifnr, k~bukrs, k~ekorg, k~ekgrp, k~bsart,
               k~bedat, k~waers,
               p~ebelp, p~txz01, p~pstyp, p~menge, p~packno, p~meins,
               p~netwr, p~werks, e~eindt
          FROM ekko AS k
          INNER JOIN ekpo AS p ON p~ebeln = k~ebeln
          INNER JOIN eket AS e ON  p~ebeln = e~ebeln
                              AND  p~ebelp = e~ebelp
          WHERE k~bukrs NE  '1000'
            AND k~loekz =  @space
            AND k~frgke =  'R'
            AND p~pstyp =  '9'
            AND p~loekz =  @space
            AND p~elikz =  @space
            AND p~werks IN ( 'HD01', 'HD03', 'UB01', 'UL01' )
            AND e~eindt BETWEEN @ev_date_fr AND @ev_date_to
          INTO CORRESPONDING FIELDS OF TABLE @it_po.
      ELSE.
        SELECT k~ebeln, k~lifnr, k~bukrs, k~ekorg, k~ekgrp, k~bsart,
               k~bedat, k~waers,
               p~ebelp, p~txz01, p~pstyp, p~menge, p~packno, p~meins,
               p~netwr, p~werks, e~eindt
          FROM ekko AS k
          INNER JOIN ekpo AS p ON p~ebeln = k~ebeln
          INNER JOIN eket AS e ON  p~ebeln = e~ebeln
                              AND  p~ebelp = e~ebelp
          WHERE k~bukrs NE  '1000'
            AND k~lifnr =  @lv_vendor
            AND k~loekz =  @space
            AND k~frgke =  'R'
            AND p~pstyp =  '9'
            AND p~loekz =  @space
            AND p~elikz =  @space
            AND p~werks IN ( 'HD01', 'HD03', 'UB01', 'UL01' )
            AND e~eindt BETWEEN @ev_date_fr AND @ev_date_to
          INTO CORRESPONDING FIELDS OF TABLE @it_po.
      ENDIF.

      IF it_po IS INITIAL.
        RETURN.
      ENDIF.

      SORT it_po BY ebeln ebelp.
      DELETE ADJACENT DUPLICATES FROM it_po COMPARING ebeln ebelp.

*     --- SES headers -----------------------------------------------
      SELECT lblni, ebeln, ebelp, packno, kzabn, loekz, lwert, erdat
        FROM essr
        FOR ALL ENTRIES IN @it_po
        WHERE ebeln = @it_po-ebeln
          AND ebelp = @it_po-ebelp
        INTO TABLE @DATA(lt_essr).

      SORT lt_essr BY ebeln ebelp lblni DESCENDING.

      LOOP AT lt_essr INTO DATA(ls_essr).
        IF ls_essr-loekz IS INITIAL AND ls_essr-kzabn = 'X'.
          INSERT VALUE #( ebeln = ls_essr-ebeln
                          ebelp = ls_essr-ebelp ) INTO TABLE lt_ses_active.
        ELSE.
          INSERT VALUE #( ebeln = ls_essr-ebeln
                          ebelp = ls_essr-ebelp ) INTO TABLE lt_ses_rev.
        ENDIF.
      ENDLOOP.

*     --- accepted value from history -------------------------------
      SELECT ebeln, ebelp, shkzg, wrbtr
        FROM ekbe
        FOR ALL ENTRIES IN @it_po
        WHERE ebeln = @it_po-ebeln
          AND ebelp = @it_po-ebelp
          AND vgabe = '1'
          AND bewtp = 'E'
        INTO TABLE @DATA(lt_ekbe).

      LOOP AT lt_ekbe INTO DATA(ls_ekbe).
        READ TABLE lt_ekbe_sum ASSIGNING FIELD-SYMBOL(<lfs_sum>)
             WITH TABLE KEY ebeln = ls_ekbe-ebeln
                            ebelp = ls_ekbe-ebelp.
        IF sy-subrc <> 0.
          INSERT VALUE #( ebeln = ls_ekbe-ebeln
                          ebelp = ls_ekbe-ebelp ) INTO TABLE lt_ekbe_sum
                 ASSIGNING <lfs_sum>.
        ENDIF.

        IF ls_ekbe-shkzg = 'H'.
          <lfs_sum>-netval = <lfs_sum>-netval - ls_ekbe-wrbtr.
        ELSE.
          <lfs_sum>-netval = <lfs_sum>-netval + ls_ekbe-wrbtr.
        ENDIF.
      ENDLOOP.

*     --- keep only pending items -----------------------------------
      LOOP AT it_po ASSIGNING FIELD-SYMBOL(<ls_chk>).

        DATA(lv_netval) = VALUE ekbe-wrbtr(
            lt_ekbe_sum[ ebeln = <ls_chk>-ebeln
                         ebelp = <ls_chk>-ebelp ]-netval OPTIONAL ).

        IF line_exists( lt_ses_active[ ebeln = <ls_chk>-ebeln
                                       ebelp = <ls_chk>-ebelp ] )
           AND lv_netval > 0.
          <ls_chk>-ses_status = 'DONE'.
          CONTINUE.
        ENDIF.

        IF line_exists( lt_ses_rev[ ebeln = <ls_chk>-ebeln
                                    ebelp = <ls_chk>-ebelp ] )
           OR lv_netval <= 0.
          <ls_chk>-ses_status = 'REVERSED'.
          <ls_chk>-last_ses   = VALUE #(
              lt_essr[ ebeln = <ls_chk>-ebeln
                       ebelp = <ls_chk>-ebelp ]-lblni OPTIONAL ).
        ELSE.
          <ls_chk>-ses_status = 'NOSES'.
        ENDIF.

      ENDLOOP.

      DELETE it_po WHERE ses_status = 'DONE'.

      IF it_po IS INITIAL.
        RETURN.
      ENDIF.

*     --- log rows --------------------------------------------------
      SELECT *
        FROM zibd_ses_pro_log
        FOR ALL ENTRIES IN @it_po
        WHERE ebeln = @it_po-ebeln
          AND ebelp = @it_po-ebelp
        INTO TABLE @lt_log_details.

*     --- vendor names ----------------------------------------------
      lt_lifnr = VALUE #( FOR ls IN it_po ( ls-lifnr ) ).
      SORT lt_lifnr. DELETE ADJACENT DUPLICATES FROM lt_lifnr.

      IF lt_lifnr IS NOT INITIAL.
        SELECT lifnr, name1 FROM lfa1
          FOR ALL ENTRIES IN @lt_lifnr
          WHERE lifnr = @lt_lifnr-table_line
          INTO TABLE @lt_vendor.
      ENDIF.

*     --- fill entityset --------------------------------------------
      LOOP AT it_po ASSIGNING FIELD-SYMBOL(<ls_po>).
        IF NOT line_exists( lt_log_details[ ebeln = <ls_po>-ebeln ebelp = <ls_po>-ebelp ] ).
          APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<lfs_es>).

          <lfs_es>-lifnr = <ls_po>-lifnr.
          <lfs_es>-ebeln = <ls_po>-ebeln.
          <lfs_es>-ebelp = <ls_po>-ebelp.
          <lfs_es>-txz01 = <ls_po>-txz01.
          <lfs_es>-eindt = <ls_po>-eindt.
          <lfs_es>-netwr = <ls_po>-netwr.
          <lfs_es>-waers = <ls_po>-waers.
          <lfs_es>-name1 = VALUE #( lt_vendor[ lifnr = <ls_po>-lifnr ]-name1
                                    OPTIONAL ).

          DATA(ls_log) = VALUE zibd_ses_pro_log(
              lt_log_details[ ebeln = <ls_po>-ebeln
                              ebelp = <ls_po>-ebelp ] OPTIONAL ).

          <lfs_es>-zaction          = ls_log-zstatus.
          <lfs_es>-zzinv_no         = ls_log-zzinv_no.
          <lfs_es>-zinv_date        = ls_log-zinv_date.
          <lfs_es>-zzinv_amt        = ls_log-zzinv_amt.
          <lfs_es>-revised_del_date = ls_log-revised_del_date.
          <lfs_es>-comments         = ls_log-comments.

          <lfs_es>-filename = ls_log-filename.
          <lfs_es>-mimetype = ls_log-mimetype.
        ENDIF.
      ENDLOOP.

*====================================================================*
* BRANCH  PA  =  Pending Approval  (driven by the log table)
*====================================================================*
    ELSEIF lv_action = 'PA'.

      IF lv_is_admin = abap_true.
        SELECT * FROM zibd_ses_pro_log
          WHERE zstatus <> @space
*            AND admin_aprv_stat = 'P'
          INTO TABLE @lt_log_details.
      ELSE.
        SELECT * FROM zibd_ses_pro_log
          WHERE zstatus <> @space
*            AND admin_aprv_stat = 'P'
            AND lifnr           = @lv_vendor
          INTO TABLE @lt_log_details.
      ENDIF.

      SORT lt_log_details BY ebeln DESCENDING ebelp DESCENDING log_date DESCENDING log_time DESCENDING.
      DELETE ADJACENT DUPLICATES FROM lt_log_details COMPARING ebeln ebelp.
      DELETE lt_log_details WHERE admin_aprv_stat NE 'P'.


      IF lt_log_details IS INITIAL.
        RETURN.
      ENDIF.

      SELECT ebeln, ebelp, txz01, netwr
        FROM ekpo
        FOR ALL ENTRIES IN @lt_log_details
        WHERE ebeln = @lt_log_details-ebeln
          AND ebelp = @lt_log_details-ebelp
        INTO TABLE @DATA(lt_item).

      lt_lifnr = VALUE #( FOR ls_lifnr IN lt_log_details ( ls_lifnr-lifnr ) ).
      SORT lt_lifnr. DELETE ADJACENT DUPLICATES FROM lt_lifnr.

      IF lt_lifnr IS NOT INITIAL.
        SELECT lifnr, name1 FROM lfa1
          FOR ALL ENTRIES IN @lt_lifnr
          WHERE lifnr = @lt_lifnr-table_line
          INTO TABLE @lt_vendor.
      ENDIF.

      LOOP AT lt_log_details ASSIGNING FIELD-SYMBOL(<ls_log>).

        APPEND INITIAL LINE TO et_entityset ASSIGNING <lfs_es>.

        <lfs_es>-lifnr = <ls_log>-lifnr.
        <lfs_es>-ebeln = <ls_log>-ebeln.
        <lfs_es>-ebelp = <ls_log>-ebelp.
        <lfs_es>-eindt = <ls_log>-eindt.
        <lfs_es>-waers = <ls_log>-waers.

        DATA(ls_item) = VALUE #( lt_item[ ebeln = <ls_log>-ebeln
                                          ebelp = <ls_log>-ebelp ] OPTIONAL ).
        <lfs_es>-txz01 = ls_item-txz01.
        <lfs_es>-netwr = ls_item-netwr.

        <lfs_es>-name1 = VALUE #( lt_vendor[ lifnr = <ls_log>-lifnr ]-name1
                                  OPTIONAL ).

        <lfs_es>-zaction          = <ls_log>-zstatus.
        <lfs_es>-zzinv_no         = <ls_log>-zzinv_no.
        <lfs_es>-zinv_date        = <ls_log>-zinv_date.
        <lfs_es>-zzinv_amt        = <ls_log>-zzinv_amt.
        <lfs_es>-revised_del_date = <ls_log>-revised_del_date.
        <lfs_es>-comments         = <ls_log>-comments.

        <lfs_es>-filename = <ls_log>-filename.
        <lfs_es>-mimetype = <ls_log>-mimetype.

      ENDLOOP.

    ELSE.
      RETURN.                       "unknown action
    ENDIF.

*====================================================================*
* ATTACHMENTS
*   READ_FILE_FROM_AL11 does the name resolution and the read, so
*   this method and CREATE_DEEP_ENTITY can never disagree about
*   which file belongs to a PO item.
*====================================================================*
    LOOP AT et_entityset ASSIGNING <lfs_es>.

      CLEAR <lfs_es>-value.

      IF <lfs_es>-filename IS INITIAL.
        CLEAR <lfs_es>-mimetype.
        CONTINUE.
      ENDIF.

*     the log may hold 'PDF' instead of a real MIME type
      IF <lfs_es>-mimetype IS INITIAL OR <lfs_es>-mimetype NS '/'.
        <lfs_es>-mimetype = lc_pdf_mime.
      ENDIF.

      me->read_file_from_al11(
        EXPORTING iv_filename = CONV string( <lfs_es>-filename )
        IMPORTING ev_filename = DATA(lv_real_name)
                  ev_content  = DATA(lv_content) ).

      IF lv_content IS INITIAL OR lv_real_name IS INITIAL.
        CLEAR: <lfs_es>-filename, <lfs_es>-mimetype.
        CONTINUE.                          "no usable attachment
      ENDIF.

*     ---- the app always sees a name with an extension -------------
      IF to_lower( lv_real_name ) CP '*.pdf'.
        <lfs_es>-filename = lv_real_name.
      ELSE.
        <lfs_es>-filename = |{ lv_real_name }.pdf|.
      ENDIF.

*     ---- size guard: name stays, content does not -----------------
      IF xstrlen( lv_content ) > ( lc_max_kb * 1024 ).
        CONTINUE.
      ENDIF.

*     ---- VALUE is Edm.Binary -> RAW BYTES, Gateway encodes --------
      <lfs_es>-value = lv_content.

    ENDLOOP.

*"Zaction = ' '  -> No action yet, SES pending
*"Zaction = 'RD' -> Sent for approval of revised delivery date
*"Zaction = 'SA' -> Sent for approval of SES creation
*"Zaction = 'AS' -> SES created from application
*"Zaction = 'RS' -> SES reversed from application
*"Zaction = 'MS' -> Mail sent to P2P




**  METHOD zvendorpofollowu_get_entityset.
**
***&---------------------------------------------------------------------*
***& ZAction = 'U'  -> Upcoming Provision  (SES still pending)
***& ZAction = 'PA' -> Pending Approval    (driven by the log table)
***&
***& ATTACHMENTS
***&   The file name stored in ZIBD_SES_PRO_LOG-FILENAME is used as-is.
***&   Because legacy rows were written both with and without the .pdf
***&   suffix, the read tries the stored name first, then the same name
***&   with .pdf added or removed. Whichever actually opens wins.
***&
***&   VALUE is Edm.Binary (ABAP xstring) - the RAW BYTES are assigned.
***&   Gateway base64-encodes them when it serialises the response.
***&   Encoding here as well produced an empty VALUE in the payload.
***&---------------------------------------------------------------------*
**
**    CONSTANTS: lc_dir       TYPE string  VALUE '/sftproot/testdir/',
**               lc_pdf_mime  TYPE string  VALUE 'application/pdf',
**               lc_pdf_magic TYPE xstring VALUE '25504446',   "%PDF
**               lc_max_kb    TYPE i       VALUE 2048.         "2 MB
**
**    TYPES: BEGIN OF ty_po,
**             ebeln      TYPE ekko-ebeln,
**             lifnr      TYPE ekko-lifnr,
**             bukrs      TYPE ekko-bukrs,
**             ekorg      TYPE ekko-ekorg,
**             ekgrp      TYPE ekko-ekgrp,
**             bsart      TYPE ekko-bsart,
**             bedat      TYPE ekko-bedat,
**             waers      TYPE ekko-waers,
**             ebelp      TYPE ekpo-ebelp,
**             txz01      TYPE ekpo-txz01,
**             pstyp      TYPE ekpo-pstyp,
**             menge      TYPE ekpo-menge,
**             packno     TYPE ekpo-packno,
**             meins      TYPE ekpo-meins,
**             netwr      TYPE ekpo-netwr,
**             werks      TYPE ekpo-werks,
**             eindt      TYPE eket-eindt,
**             ses_status TYPE char10,
**             last_ses   TYPE essr-lblni,
**           END OF ty_po.
**
**    TYPES: BEGIN OF ty_key,
**             ebeln TYPE ekko-ebeln,
**             ebelp TYPE ekpo-ebelp,
**           END OF ty_key.
**
**    TYPES: BEGIN OF ty_val,
**             ebeln  TYPE ekko-ebeln,
**             ebelp  TYPE ekpo-ebelp,
**             netval TYPE ekbe-wrbtr,
**           END OF ty_val.
**
**    TYPES: BEGIN OF ty_vendor,
**             lifnr TYPE lfa1-lifnr,
**             name1 TYPE lfa1-name1,
**           END OF ty_vendor.
**
**    DATA: lv_email                 TYPE ad_smtpadr,
**          lv_action                TYPE char2,
**          lv_vendor                TYPE lifnr,
**          lv_is_admin              TYPE abap_bool VALUE abap_false,
**          lt_filter_select_options TYPE /iwbep/t_mgw_select_option,
**          it_po                    TYPE TABLE OF ty_po,
**          lt_ses_active            TYPE SORTED TABLE OF ty_key
**                                        WITH UNIQUE KEY ebeln ebelp,
**          lt_ses_rev               TYPE SORTED TABLE OF ty_key
**                                        WITH UNIQUE KEY ebeln ebelp,
**          lt_ekbe_sum              TYPE SORTED TABLE OF ty_val
**                                        WITH UNIQUE KEY ebeln ebelp,
**          lt_log_details           TYPE STANDARD TABLE OF zibd_ses_pro_log
**                                        WITH EMPTY KEY,
**          lt_lifnr                 TYPE STANDARD TABLE OF lfa1-lifnr
**                                        WITH EMPTY KEY,
**          lt_vendor                TYPE STANDARD TABLE OF ty_vendor
**                                        WITH EMPTY KEY.
**
***   --- attachment handling ---
**    DATA: lt_try     TYPE STANDARD TABLE OF string WITH EMPTY KEY,
**          lv_try     TYPE string,
**          lv_stored  TYPE string,
**          lv_found   TYPE string,
**          lv_cut     TYPE i,
**          lv_path    TYPE string,
**          lv_content TYPE xstring,
**          lv_chunk   TYPE xstring,
**          lv_len     TYPE i,
**          lv_subrc   TYPE sy-subrc,
**          lv_msg     TYPE string.
**
***--------------------------------------------------------------------*
*** 1. Filters
***--------------------------------------------------------------------*
**    lt_filter_select_options =
**        io_tech_request_context->get_filter( )->get_filter_select_options( ).
**
**    LOOP AT lt_filter_select_options INTO DATA(ls_filter).
**      CASE ls_filter-property.
**        WHEN 'EMAIL'.
**          READ TABLE ls_filter-select_options INTO DATA(ls_select) INDEX 1.
**          IF sy-subrc = 0.
**            lv_email = ls_select-low.
**          ENDIF.
**        WHEN 'ZACTION'.
**          READ TABLE ls_filter-select_options INTO ls_select INDEX 1.
**          IF sy-subrc = 0.
**            lv_action = ls_select-low.
**          ENDIF.
**      ENDCASE.
**    ENDLOOP.
**
**    IF lv_email IS INITIAL OR lv_action IS INITIAL.
**      RETURN.
**    ENDIF.
**
***--------------------------------------------------------------------*
*** 2. Role
***--------------------------------------------------------------------*
**    SELECT SINGLE *
**      FROM zit_eapps_role
**      WHERE email    = @lv_email
**        AND app_id   = '01'
**        AND app_name = 'PROV_TRACK'
**        AND ( role = 'ADMIN' OR role = 'Admin' )
**      INTO @DATA(ls_prov_role).
**
**    IF ls_prov_role IS NOT INITIAL.
**      lv_is_admin = abap_true.
**    ELSE.
**      SELECT SINGLE * FROM zcds_vend_mas
**        WHERE email = @lv_email AND primary_mail = 'X'
**        INTO @DATA(ls_active).
**      IF sy-subrc <> 0.
**        SELECT SINGLE * FROM zcds_vend_mas
**          WHERE email = @lv_email
**          INTO @ls_active.
**      ENDIF.
**
**      IF ls_active IS INITIAL.
**        RETURN.
**      ENDIF.
**      lv_vendor = ls_active-vendor.
**    ENDIF.
**
***--------------------------------------------------------------------*
*** 3. Fiscal year window
***--------------------------------------------------------------------*
**    SELECT SINGLE periv FROM t001
**      WHERE bukrs = '1000' INTO @DATA(lv_periv).
**
**    DATA(cv_gjahr) = CONV gjahr( sy-datum+0(4) ).
**    DATA: ev_date_fr TYPE sy-datum,
**          ev_date_to TYPE sy-datum.
**
**    SELECT SINGLE anzbp FROM t009
**      WHERE periv = @lv_periv INTO @DATA(lv_anzbp).
**
**    DATA(lv_last_per) = CONV poper( lv_anzbp ).
**
**    CALL FUNCTION 'FIRST_DAY_IN_PERIOD_GET'
**      EXPORTING
**        i_gjahr        = cv_gjahr
**        i_periv        = lv_periv
**        i_poper        = '001'
**      IMPORTING
**        e_date         = ev_date_fr
**      EXCEPTIONS
**        input_false    = 1
**        t009_notfound  = 2
**        t009b_notfound = 3
**        OTHERS         = 4.
**
**    CALL FUNCTION 'LAST_DAY_IN_PERIOD_GET'
**      EXPORTING
**        i_gjahr        = cv_gjahr
**        i_periv        = lv_periv
**        i_poper        = lv_last_per
**      IMPORTING
**        e_date         = ev_date_to
**      EXCEPTIONS
**        input_false    = 1
**        t009_notfound  = 2
**        t009b_notfound = 3
**        OTHERS         = 4.
**
**    IF ev_date_fr IS INITIAL OR ev_date_to IS INITIAL.
**      RETURN.
**    ENDIF.
**
***====================================================================*
*** BRANCH  U  =  Upcoming Provision  (SES still pending)
***====================================================================*
**    IF lv_action = 'U'.
**
**      IF lv_is_admin = abap_true.
**        SELECT k~ebeln, k~lifnr, k~bukrs, k~ekorg, k~ekgrp, k~bsart,
**               k~bedat, k~waers,
**               p~ebelp, p~txz01, p~pstyp, p~menge, p~packno, p~meins,
**               p~netwr, p~werks, e~eindt
**          FROM ekko AS k
**          INNER JOIN ekpo AS p ON p~ebeln = k~ebeln
**          INNER JOIN eket AS e ON  p~ebeln = e~ebeln
**                              AND  p~ebelp = e~ebelp
**          WHERE k~bukrs NE  '1000'
**            AND k~loekz =  @space
**            AND k~frgke =  'R'
**            AND p~pstyp =  '9'
**            AND p~loekz =  @space
**            AND p~elikz =  @space
**            AND p~werks IN ( 'HD01', 'HD03', 'UB01', 'UL01' )
**            AND e~eindt BETWEEN @ev_date_fr AND @ev_date_to
**          INTO CORRESPONDING FIELDS OF TABLE @it_po.
**      ELSE.
**        SELECT k~ebeln, k~lifnr, k~bukrs, k~ekorg, k~ekgrp, k~bsart,
**               k~bedat, k~waers,
**               p~ebelp, p~txz01, p~pstyp, p~menge, p~packno, p~meins,
**               p~netwr, p~werks, e~eindt
**          FROM ekko AS k
**          INNER JOIN ekpo AS p ON p~ebeln = k~ebeln
**          INNER JOIN eket AS e ON  p~ebeln = e~ebeln
**                              AND  p~ebelp = e~ebelp
**          WHERE k~bukrs NE  '1000'
**            AND k~lifnr =  @lv_vendor
**            AND k~loekz =  @space
**            AND k~frgke =  'R'
**            AND p~pstyp =  '9'
**            AND p~loekz =  @space
**            AND p~elikz =  @space
**            AND p~werks IN ( 'HD01', 'HD03', 'UB01', 'UL01' )
**            AND e~eindt BETWEEN @ev_date_fr AND @ev_date_to
**          INTO CORRESPONDING FIELDS OF TABLE @it_po.
**      ENDIF.
**
**      IF it_po IS INITIAL.
**        RETURN.
**      ENDIF.
**
**      SORT it_po BY ebeln ebelp.
**      DELETE ADJACENT DUPLICATES FROM it_po COMPARING ebeln ebelp.
**
***     --- SES headers -----------------------------------------------
**      SELECT lblni, ebeln, ebelp, packno, kzabn, loekz, lwert, erdat
**        FROM essr
**        FOR ALL ENTRIES IN @it_po
**        WHERE ebeln = @it_po-ebeln
**          AND ebelp = @it_po-ebelp
**        INTO TABLE @DATA(lt_essr).
**
**      SORT lt_essr BY ebeln ebelp lblni DESCENDING.
**
**      LOOP AT lt_essr INTO DATA(ls_essr).
**        IF ls_essr-loekz IS INITIAL AND ls_essr-kzabn = 'X'.
**          INSERT VALUE #( ebeln = ls_essr-ebeln
**                          ebelp = ls_essr-ebelp ) INTO TABLE lt_ses_active.
**        ELSE.
**          INSERT VALUE #( ebeln = ls_essr-ebeln
**                          ebelp = ls_essr-ebelp ) INTO TABLE lt_ses_rev.
**        ENDIF.
**      ENDLOOP.
**
***     --- accepted value from history -------------------------------
**      SELECT ebeln, ebelp, shkzg, wrbtr
**        FROM ekbe
**        FOR ALL ENTRIES IN @it_po
**        WHERE ebeln = @it_po-ebeln
**          AND ebelp = @it_po-ebelp
**          AND vgabe = '1'
**          AND bewtp = 'E'
**        INTO TABLE @DATA(lt_ekbe).
**
**      LOOP AT lt_ekbe INTO DATA(ls_ekbe).
**        READ TABLE lt_ekbe_sum ASSIGNING FIELD-SYMBOL(<lfs_sum>)
**             WITH TABLE KEY ebeln = ls_ekbe-ebeln
**                            ebelp = ls_ekbe-ebelp.
**        IF sy-subrc <> 0.
**          INSERT VALUE #( ebeln = ls_ekbe-ebeln
**                          ebelp = ls_ekbe-ebelp ) INTO TABLE lt_ekbe_sum
**                 ASSIGNING <lfs_sum>.
**        ENDIF.
**
**        IF ls_ekbe-shkzg = 'H'.
**          <lfs_sum>-netval = <lfs_sum>-netval - ls_ekbe-wrbtr.
**        ELSE.
**          <lfs_sum>-netval = <lfs_sum>-netval + ls_ekbe-wrbtr.
**        ENDIF.
**      ENDLOOP.
**
***     --- keep only pending items -----------------------------------
**      LOOP AT it_po ASSIGNING FIELD-SYMBOL(<ls_chk>).
**
**        DATA(lv_netval) = VALUE ekbe-wrbtr(
**            lt_ekbe_sum[ ebeln = <ls_chk>-ebeln
**                         ebelp = <ls_chk>-ebelp ]-netval OPTIONAL ).
**
**        IF line_exists( lt_ses_active[ ebeln = <ls_chk>-ebeln
**                                       ebelp = <ls_chk>-ebelp ] )
**           AND lv_netval > 0.
**          <ls_chk>-ses_status = 'DONE'.
**          CONTINUE.
**        ENDIF.
**
**        IF line_exists( lt_ses_rev[ ebeln = <ls_chk>-ebeln
**                                    ebelp = <ls_chk>-ebelp ] )
**           OR lv_netval <= 0.
**          <ls_chk>-ses_status = 'REVERSED'.
**          <ls_chk>-last_ses   = VALUE #(
**              lt_essr[ ebeln = <ls_chk>-ebeln
**                       ebelp = <ls_chk>-ebelp ]-lblni OPTIONAL ).
**        ELSE.
**          <ls_chk>-ses_status = 'NOSES'.
**        ENDIF.
**
**      ENDLOOP.
**
**      DELETE it_po WHERE ses_status = 'DONE'.
**
**      IF it_po IS INITIAL.
**        RETURN.
**      ENDIF.
**
***     --- log rows --------------------------------------------------
**      SELECT *
**        FROM zibd_ses_pro_log
**        FOR ALL ENTRIES IN @it_po
**        WHERE ebeln = @it_po-ebeln
**          AND ebelp = @it_po-ebelp
**        INTO TABLE @lt_log_details.
**
***     --- vendor names ----------------------------------------------
**      lt_lifnr = VALUE #( FOR ls IN it_po ( ls-lifnr ) ).
**      SORT lt_lifnr. DELETE ADJACENT DUPLICATES FROM lt_lifnr.
**
**      IF lt_lifnr IS NOT INITIAL.
**        SELECT lifnr, name1 FROM lfa1
**          FOR ALL ENTRIES IN @lt_lifnr
**          WHERE lifnr = @lt_lifnr-table_line
**          INTO TABLE @lt_vendor.
**      ENDIF.
**
***     --- fill entityset --------------------------------------------
**      LOOP AT it_po ASSIGNING FIELD-SYMBOL(<ls_po>).
**
**        APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<lfs_es>).
**
**        <lfs_es>-lifnr = <ls_po>-lifnr.
**        <lfs_es>-ebeln = <ls_po>-ebeln.
**        <lfs_es>-ebelp = <ls_po>-ebelp.
**        <lfs_es>-txz01 = <ls_po>-txz01.
**        <lfs_es>-eindt = <ls_po>-eindt.
**        <lfs_es>-netwr = <ls_po>-netwr.
**        <lfs_es>-waers = <ls_po>-waers.
**        <lfs_es>-name1 = VALUE #( lt_vendor[ lifnr = <ls_po>-lifnr ]-name1
**                                  OPTIONAL ).
**
**        DATA(ls_log) = VALUE zibd_ses_pro_log(
**            lt_log_details[ ebeln = <ls_po>-ebeln
**                            ebelp = <ls_po>-ebelp ] OPTIONAL ).
**
**        <lfs_es>-zaction          = ls_log-zstatus.
**        <lfs_es>-zzinv_no         = ls_log-zzinv_no.
**        <lfs_es>-zinv_date        = ls_log-zinv_date.
**        <lfs_es>-zzinv_amt        = ls_log-zzinv_amt.
**        <lfs_es>-revised_del_date = ls_log-revised_del_date.
**        <lfs_es>-comments         = ls_log-comments.
**
**        <lfs_es>-filename = ls_log-filename.
**        <lfs_es>-mimetype = ls_log-mimetype.
**
**      ENDLOOP.
**
***====================================================================*
*** BRANCH  PA  =  Pending Approval  (driven by the log table)
***====================================================================*
**    ELSEIF lv_action = 'PA'.
**
**      IF lv_is_admin = abap_true.
**        SELECT * FROM zibd_ses_pro_log
**          WHERE zstatus <> @space
**            AND admin_aprv_stat = 'P'
**          INTO TABLE @lt_log_details.
**      ELSE.
**        SELECT * FROM zibd_ses_pro_log
**          WHERE zstatus <> @space
**            AND admin_aprv_stat = 'P'
**            AND lifnr           = @lv_vendor
**          INTO TABLE @lt_log_details.
**      ENDIF.
**
**      IF lt_log_details IS INITIAL.
**        RETURN.
**      ENDIF.
**
**      SELECT ebeln, ebelp, txz01, netwr
**        FROM ekpo
**        FOR ALL ENTRIES IN @lt_log_details
**        WHERE ebeln = @lt_log_details-ebeln
**          AND ebelp = @lt_log_details-ebelp
**        INTO TABLE @DATA(lt_item).
**
**      lt_lifnr = VALUE #( FOR ls_lifnr IN lt_log_details ( ls_lifnr-lifnr ) ).
**      SORT lt_lifnr. DELETE ADJACENT DUPLICATES FROM lt_lifnr.
**
**      IF lt_lifnr IS NOT INITIAL.
**        SELECT lifnr, name1 FROM lfa1
**          FOR ALL ENTRIES IN @lt_lifnr
**          WHERE lifnr = @lt_lifnr-table_line
**          INTO TABLE @lt_vendor.
**      ENDIF.
**
**      LOOP AT lt_log_details ASSIGNING FIELD-SYMBOL(<ls_log>).
**
**        APPEND INITIAL LINE TO et_entityset ASSIGNING <lfs_es>.
**
**        <lfs_es>-lifnr = <ls_log>-lifnr.
**        <lfs_es>-ebeln = <ls_log>-ebeln.
**        <lfs_es>-ebelp = <ls_log>-ebelp.
**        <lfs_es>-eindt = <ls_log>-eindt.
**        <lfs_es>-waers = <ls_log>-waers.
**
**        DATA(ls_item) = VALUE #( lt_item[ ebeln = <ls_log>-ebeln
**                                          ebelp = <ls_log>-ebelp ] OPTIONAL ).
**        <lfs_es>-txz01 = ls_item-txz01.
**        <lfs_es>-netwr = ls_item-netwr.
**
**        <lfs_es>-name1 = VALUE #( lt_vendor[ lifnr = <ls_log>-lifnr ]-name1
**                                  OPTIONAL ).
**
**        <lfs_es>-zaction          = <ls_log>-zstatus.
**        <lfs_es>-zzinv_no         = <ls_log>-zzinv_no.
**        <lfs_es>-zinv_date        = <ls_log>-zinv_date.
**        <lfs_es>-zzinv_amt        = <ls_log>-zzinv_amt.
**        <lfs_es>-revised_del_date = <ls_log>-revised_del_date.
**        <lfs_es>-comments         = <ls_log>-comments.
**
**        <lfs_es>-filename = <ls_log>-filename.
**        <lfs_es>-mimetype = <ls_log>-mimetype.
**
**      ENDLOOP.
**
**    ELSE.
**      RETURN.                       "unknown action
**    ENDIF.
**
***====================================================================*
*** ATTACHMENTS
***   tolerant file-name resolution + raw bytes into VALUE
***====================================================================*
**    LOOP AT et_entityset ASSIGNING <lfs_es>.
**
**      CLEAR: <lfs_es>-value, lt_try, lv_found, lv_content,
**             lv_path, lv_msg, lv_stored, lv_cut.
**
**      IF <lfs_es>-filename IS INITIAL.
**        CLEAR <lfs_es>-mimetype.
**        CONTINUE.
**      ENDIF.
**
***     the log may hold 'PDF' instead of a real MIME type
**      IF <lfs_es>-mimetype IS INITIAL OR <lfs_es>-mimetype NS '/'.
**        <lfs_es>-mimetype = lc_pdf_mime.
**      ENDIF.
**
**      lv_stored = <lfs_es>-filename.
**
***     a stored name must never contain a path
**      IF lv_stored CS '/' OR lv_stored CS '\' OR lv_stored CS '..'.
**        CLEAR: <lfs_es>-filename, <lfs_es>-mimetype.
**        CONTINUE.
**      ENDIF.
**
***     ---- candidate names, in order of preference ------------------
**      APPEND lv_stored TO lt_try.                       "exactly as stored
**
**      IF to_lower( lv_stored ) NP '*.pdf'.
**        APPEND |{ lv_stored }.pdf| TO lt_try.           "stored without .pdf
**      ELSE.
**        lv_cut = strlen( lv_stored ) - 4.
**        IF lv_cut > 0.
**          APPEND lv_stored(lv_cut) TO lt_try.           "stored with .pdf
**        ENDIF.
**      ENDIF.
**
***     ---- try each spelling until one opens ------------------------
**      LOOP AT lt_try INTO lv_try.
**
**        CLEAR lv_content.
**        lv_path = |{ lc_dir }{ lv_try }|.
**
**        OPEN DATASET lv_path FOR INPUT IN BINARY MODE MESSAGE lv_msg.
**        IF sy-subrc <> 0.
**          CONTINUE.                        "try the next spelling
**        ENDIF.
**
**        DO.
**          CLEAR lv_chunk.
**          READ DATASET lv_path INTO lv_chunk MAXIMUM LENGTH 8192
**                                             ACTUAL  LENGTH lv_len.
**          lv_subrc = sy-subrc.             "capture BEFORE the IF
**
**          IF lv_len > 0.
**            CONCATENATE lv_content lv_chunk(lv_len)
**                   INTO lv_content IN BYTE MODE.
**          ENDIF.
**
**          IF lv_subrc <> 0.
**            EXIT.
**          ENDIF.
**        ENDDO.
**
**        CLOSE DATASET lv_path.
**
**        IF lv_content IS INITIAL.
**          CONTINUE.
**        ENDIF.
**
***       refuse a damaged PDF
**        IF xstrlen( lv_content ) > 4 AND lv_content(4) <> lc_pdf_magic.
**          CLEAR lv_content.
**          CONTINUE.
**        ENDIF.
**
**        lv_found = lv_try.
**        EXIT.                              "found
**
**      ENDLOOP.
**
**      IF lv_content IS INITIAL OR lv_found IS INITIAL.
**        CLEAR: <lfs_es>-filename, <lfs_es>-mimetype.
**        CONTINUE.                          "no usable attachment
**      ENDIF.
**
***     ---- the app always sees a name with an extension -------------
**      IF to_lower( lv_found ) CP '*.pdf'.
**        <lfs_es>-filename = lv_found.
**      ELSE.
**        <lfs_es>-filename = |{ lv_found }.pdf|.
**      ENDIF.
**
***     ---- size guard: name stays, content does not -----------------
**      IF xstrlen( lv_content ) > ( lc_max_kb * 1024 ).
**        CONTINUE.
**      ENDIF.
**
***     ---- VALUE is Edm.Binary -> RAW BYTES, Gateway encodes --------
**      <lfs_es>-value = lv_content.
**
**    ENDLOOP.
**
***"Zaction = ' '  -> No action yet, SES pending
***"Zaction = 'RD' -> Sent for approval of revised delivery date
***"Zaction = 'SA' -> Sent for approval of SES creation
***"Zaction = 'AS' -> SES created from application
***"Zaction = 'RS' -> SES reversed from application
***"Zaction = 'MS' -> Mail sent to P2P
**
**  ENDMETHOD.
  ENDMETHOD.
ENDCLASS.