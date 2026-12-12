*=====================================================================*
* Intf.: if_v_display  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_DISPLAY> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160724
*=====================================================================*
interface if_v_display.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_back_to_db type string value `BACK_TO_DB`.
  types:
    begin of Element_back_to_db,
      BACK  type BOOLEAN,
    end of Element_back_to_db,  "#EC NEEDED
    Elements_back_to_db type 
       standard table of Element_back_to_db
       with default key. "#EC NEEDED
  constants:
    wdctx_bomtext type string value `BOMTEXT`.
  types:
    begin of Element_bomtext,
      BOM_TEXT  type STRING,
      ALTER_TEXT  type STRING,
    end of Element_bomtext,  "#EC NEEDED
    Elements_bomtext type 
       standard table of Element_bomtext
       with default key. "#EC NEEDED
  constants:
    wdctx_btn_visi type string value `BTN_VISI`.
  types:
    begin of Element_btn_visi,
      SHOW  type WDY_BOOLEAN,
      HIDE  type WDY_BOOLEAN,
    end of Element_btn_visi,  "#EC NEEDED
    Elements_btn_visi type 
       standard table of Element_btn_visi
       with default key. "#EC NEEDED
  constants:
    wdctx_draft type string value `DRAFT`.
  types:
    begin of Element_draft,
      LV_DRAFT  type BOOLEAN,
    end of Element_draft,  "#EC NEEDED
    Elements_draft type 
       standard table of Element_draft
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_mb_transid type string value `MB_TRANSID`.
  types:
    begin of Element_mb_transid,
      TRANSID  type /INOWITS/TRANSID,
    end of Element_mb_transid,  "#EC NEEDED
    Elements_mb_transid type 
       standard table of Element_mb_transid
       with default key. "#EC NEEDED
  constants:
    wdctx_message type string value `MESSAGE`.
  types:
    begin of Element_message,
      MSGTY  type STRING,
    end of Element_message,  "#EC NEEDED
    Elements_message type 
       standard table of Element_message
       with default key. "#EC NEEDED
  constants:
    wdctx_mode type string value `MODE`.
  types:
    begin of Element_mode,
      CHANGE  type BOOLEAN,
      DISPLAY  type BOOLEAN,
    end of Element_mode,  "#EC NEEDED
    Elements_mode type 
       standard table of Element_mode
       with default key. "#EC NEEDED
  constants:
    wdctx_roadmap type string value `ROADMAP`.
  types:
    begin of Element_roadmap,
      STEP  type STRING,
    end of Element_roadmap,  "#EC NEEDED
    Elements_roadmap type 
       standard table of Element_roadmap
       with default key. "#EC NEEDED
  constants:
    wdctx_search_db type string value `SEARCH_DB`.
  types:
    begin of Element_search_db,
      TRANSID  type /INOWITS/TRANSID,
      APPID  type /INOWITS/MDM_APP_ID,
      USRID  type USER_ID,
      STATUS  type /INOWITS/TRANSID_STATUS,
      OBJVAL  type /INOWITS/OBJ_VALUE,
      ENNDA  type DATS,
      SEARCH_TYPE  type STRING,
      RESULT_MESSAGE  type STRING,
      WERKS  type WERKS_D,
      GEN_TYPE  type /INOWITS/WF_GEN_TYPE,
      GEN_FIELD1  type /INOWITS/WF_GEN_FIELD,
      GEN_FIELD2  type /INOWITS/WF_GEN_FIELD,
      OVRL_TIME  type /INOWITS/OVRL_TIME,
      DUPLICATE  type /INOWITS/M_DUPLICATE,
      ROLE  type STRING,
      EXPAND  type WDY_BOOLEAN,
      COLLAPSE  type WDY_BOOLEAN,
      LEVEL  type /INOWITS/WF_TYPE_LVL,
    end of Element_search_db,  "#EC NEEDED
    Elements_search_db type 
       standard table of Element_search_db
       with default key. "#EC NEEDED
  constants:
    wdctx_stko type string value `STKO`.
  types:
    begin of Element_stko,
      MANDT  type /INOWITS/MB_STKO-MANDT,
      TRANSID  type /INOWITS/MB_STKO-TRANSID,
      STLTY  type /INOWITS/MB_STKO-STLTY,
      STLNR  type /INOWITS/MB_STKO-STLNR,
      STLAL  type /INOWITS/MB_STKO-STLAL,
      STKOZ  type /INOWITS/MB_STKO-STKOZ,
      DATUV  type /INOWITS/MB_STKO-DATUV,
      TECHV  type /INOWITS/MB_STKO-TECHV,
      AENNR  type /INOWITS/MB_STKO-AENNR,
      LKENZ  type /INOWITS/MB_STKO-LKENZ,
      LOEKZ  type /INOWITS/MB_STKO-LOEKZ,
      VGKZL  type /INOWITS/MB_STKO-VGKZL,
      ANDAT  type /INOWITS/MB_STKO-ANDAT,
      ANNAM  type /INOWITS/MB_STKO-ANNAM,
      AEDAT  type /INOWITS/MB_STKO-AEDAT,
      AENAM  type /INOWITS/MB_STKO-AENAM,
      BMEIN  type /INOWITS/MB_STKO-BMEIN,
      BMENG  type /INOWITS/MB_STKO-BMENG,
      CADKZ  type /INOWITS/MB_STKO-CADKZ,
      LABOR  type /INOWITS/MB_STKO-LABOR,
      LTXSP  type /INOWITS/MB_STKO-LTXSP,
      STKTX  type /INOWITS/MB_STKO-STKTX,
      STLST  type /INOWITS/MB_STKO-STLST,
      WRKAN  type /INOWITS/MB_STKO-WRKAN,
      DVDAT  type /INOWITS/MB_STKO-DVDAT,
      DVNAM  type /INOWITS/MB_STKO-DVNAM,
      AEHLP  type /INOWITS/MB_STKO-AEHLP,
      ALEKZ  type /INOWITS/MB_STKO-ALEKZ,
      GUIDX  type /INOWITS/MB_STKO-GUIDX,
      STLBE  type /INOWITS/MB_STKO-STLBE,
      GROES  type /INOWITS/MB_STKO-GROES,
      ZTEXT  type /INOWITS/MB_STKO-ZTEXT,
      LOSVN  type /INOWITS/MB_STKO-LOSVN,
      LOSBS  type /INOWITS/MB_STKO-LOSBS,
      LOSME  type /INOWITS/MB_STKO-LOSME,
      BOM_LTEXT  type /INOWITS/MB_STKO-BOM_LTEXT,
      BOM_ALTEXT  type /INOWITS/MB_STKO-BOM_ALTEXT,
      AUSKZ  type /INOWITS/MB_STKO-AUSKZ,
    end of Element_stko,  "#EC NEEDED
    Elements_stko type 
       standard table of Element_stko
       with default key. "#EC NEEDED
  constants:
    wdctx_stpo type string value `STPO`.
  types:
    begin of Element_stpo,
      MANDT  type /INOWITS/MB_STPO-MANDT,
      TRANSID  type /INOWITS/MB_STPO-TRANSID,
      STLTY  type /INOWITS/MB_STPO-STLTY,
      STLNR  type /INOWITS/MB_STPO-STLNR,
      STLKN  type /INOWITS/MB_STPO-STLKN,
      STPOZ  type /INOWITS/MB_STPO-STPOZ,
      DATUV  type /INOWITS/MB_STPO-DATUV,
      TECHV  type /INOWITS/MB_STPO-TECHV,
      AENNR  type /INOWITS/MB_STPO-AENNR,
      LKENZ  type /INOWITS/MB_STPO-LKENZ,
      VGKNT  type /INOWITS/MB_STPO-VGKNT,
      VGPZL  type /INOWITS/MB_STPO-VGPZL,
      ANDAT  type /INOWITS/MB_STPO-ANDAT,
      ANNAM  type /INOWITS/MB_STPO-ANNAM,
      AEDAT  type /INOWITS/MB_STPO-AEDAT,
      AENAM  type /INOWITS/MB_STPO-AENAM,
      IDNRK  type /INOWITS/MB_STPO-IDNRK,
      PSWRK  type /INOWITS/MB_STPO-PSWRK,
      POSTP  type /INOWITS/MB_STPO-POSTP,
      POSNR  type /INOWITS/MB_STPO-POSNR,
      SORTF  type /INOWITS/MB_STPO-SORTF,
      MEINS  type /INOWITS/MB_STPO-MEINS,
      MENGE  type /INOWITS/MB_STPO-MENGE,
      FMENG  type /INOWITS/MB_STPO-FMENG,
      AUSCH  type /INOWITS/MB_STPO-AUSCH,
      AVOAU  type /INOWITS/MB_STPO-AVOAU,
      NETAU  type /INOWITS/MB_STPO-NETAU,
      SCHGT  type /INOWITS/MB_STPO-SCHGT,
      BEIKZ  type /INOWITS/MB_STPO-BEIKZ,
      ERSKZ  type /INOWITS/MB_STPO-ERSKZ,
      RVREL  type /INOWITS/MB_STPO-RVREL,
      SANFE  type /INOWITS/MB_STPO-SANFE,
      SANIN  type /INOWITS/MB_STPO-SANIN,
      SANKA  type /INOWITS/MB_STPO-SANKA,
      SANKO  type /INOWITS/MB_STPO-SANKO,
      SANVS  type /INOWITS/MB_STPO-SANVS,
      STKKZ  type /INOWITS/MB_STPO-STKKZ,
      REKRI  type /INOWITS/MB_STPO-REKRI,
      REKRS  type /INOWITS/MB_STPO-REKRS,
      CADPO  type /INOWITS/MB_STPO-CADPO,
      NFMAT  type /INOWITS/MB_STPO-NFMAT,
      NLFZT  type /INOWITS/MB_STPO-NLFZT,
      VERTI  type /INOWITS/MB_STPO-VERTI,
      ALPOS  type /INOWITS/MB_STPO-ALPOS,
      EWAHR  type /INOWITS/MB_STPO-EWAHR,
      EKGRP  type /INOWITS/MB_STPO-EKGRP,
      LIFZT  type /INOWITS/MB_STPO-LIFZT,
      LIFNR  type /INOWITS/MB_STPO-LIFNR,
      PREIS  type /INOWITS/MB_STPO-PREIS,
      PEINH  type /INOWITS/MB_STPO-PEINH,
      WAERS  type /INOWITS/MB_STPO-WAERS,
      SAKTO  type /INOWITS/MB_STPO-SAKTO,
      ROANZ  type /INOWITS/MB_STPO-ROANZ,
      ROMS1  type /INOWITS/MB_STPO-ROMS1,
      ROMS2  type /INOWITS/MB_STPO-ROMS2,
      ROMS3  type /INOWITS/MB_STPO-ROMS3,
      ROMEI  type /INOWITS/MB_STPO-ROMEI,
      ROMEN  type /INOWITS/MB_STPO-ROMEN,
      RFORM  type /INOWITS/MB_STPO-RFORM,
      UPSKZ  type /INOWITS/MB_STPO-UPSKZ,
      VALKZ  type /INOWITS/MB_STPO-VALKZ,
      LTXSP  type /INOWITS/MB_STPO-LTXSP,
      POTX1  type /INOWITS/MB_STPO-POTX1,
      POTX2  type /INOWITS/MB_STPO-POTX2,
      OBJTY  type /INOWITS/MB_STPO-OBJTY,
      MATKL  type /INOWITS/MB_STPO-MATKL,
      WEBAZ  type /INOWITS/MB_STPO-WEBAZ,
      DOKAR  type /INOWITS/MB_STPO-DOKAR,
      DOKNR  type /INOWITS/MB_STPO-DOKNR,
      DOKVR  type /INOWITS/MB_STPO-DOKVR,
      DOKTL  type /INOWITS/MB_STPO-DOKTL,
      CSSTR  type /INOWITS/MB_STPO-CSSTR,
      CLASS  type /INOWITS/MB_STPO-CLASS,
      KLART  type /INOWITS/MB_STPO-KLART,
      POTPR  type /INOWITS/MB_STPO-POTPR,
      AWAKZ  type /INOWITS/MB_STPO-AWAKZ,
      INSKZ  type /INOWITS/MB_STPO-INSKZ,
      VCEKZ  type /INOWITS/MB_STPO-VCEKZ,
      VSTKZ  type /INOWITS/MB_STPO-VSTKZ,
      VACKZ  type /INOWITS/MB_STPO-VACKZ,
      EKORG  type /INOWITS/MB_STPO-EKORG,
      CLOBK  type /INOWITS/MB_STPO-CLOBK,
      CLMUL  type /INOWITS/MB_STPO-CLMUL,
      CLALT  type /INOWITS/MB_STPO-CLALT,
      CVIEW  type /INOWITS/MB_STPO-CVIEW,
      KNOBJ  type /INOWITS/MB_STPO-KNOBJ,
      LGORT  type /INOWITS/MB_STPO-LGORT,
      KZKUP  type /INOWITS/MB_STPO-KZKUP,
      INTRM  type /INOWITS/MB_STPO-INTRM,
      TPEKZ  type /INOWITS/MB_STPO-TPEKZ,
      STVKN  type /INOWITS/MB_STPO-STVKN,
      DVDAT  type /INOWITS/MB_STPO-DVDAT,
      DVNAM  type /INOWITS/MB_STPO-DVNAM,
      DSPST  type /INOWITS/MB_STPO-DSPST,
      ALPST  type /INOWITS/MB_STPO-ALPST,
      ALPRF  type /INOWITS/MB_STPO-ALPRF,
      ALPGR  type /INOWITS/MB_STPO-ALPGR,
      KZNFP  type /INOWITS/MB_STPO-KZNFP,
      NFGRP  type /INOWITS/MB_STPO-NFGRP,
      NFEAG  type /INOWITS/MB_STPO-NFEAG,
      KNDVB  type /INOWITS/MB_STPO-KNDVB,
      KNDBZ  type /INOWITS/MB_STPO-KNDBZ,
      KSTTY  type /INOWITS/MB_STPO-KSTTY,
      KSTNR  type /INOWITS/MB_STPO-KSTNR,
      KSTKN  type /INOWITS/MB_STPO-KSTKN,
      KSTPZ  type /INOWITS/MB_STPO-KSTPZ,
      CLSZU  type /INOWITS/MB_STPO-CLSZU,
      KZCLB  type /INOWITS/MB_STPO-KZCLB,
      AEHLP  type /INOWITS/MB_STPO-AEHLP,
      PRVBE  type /INOWITS/MB_STPO-PRVBE,
      NLFZV  type /INOWITS/MB_STPO-NLFZV,
      NLFMV  type /INOWITS/MB_STPO-NLFMV,
      IDPOS  type /INOWITS/MB_STPO-IDPOS,
      IDHIS  type /INOWITS/MB_STPO-IDHIS,
      IDVAR  type /INOWITS/MB_STPO-IDVAR,
      ALEKZ  type /INOWITS/MB_STPO-ALEKZ,
      ITMID  type /INOWITS/MB_STPO-ITMID,
      GUID  type /INOWITS/MB_STPO-GUID,
      ITSOB  type /INOWITS/MB_STPO-ITSOB,
      RFPNT  type /INOWITS/MB_STPO-RFPNT,
      GUIDX  type /INOWITS/MB_STPO-GUIDX,
      CUFACTOR  type /INOWITS/MB_STPO-CUFACTOR,
      FUNCID  type /INOWITS/MB_STPO-FUNCID,
      AENRA  type /INOWITS/MB_STPO-AENRA,
      BOMOB  type /INOWITS/MB_STPO-BOMOB,
      DATUB  type /INOWITS/MB_STPO-DATUB,
      DUMPS  type /INOWITS/MB_STPO-DUMPS,
      IDENT  type /INOWITS/MB_STPO-IDENT,
      KTEXT  type /INOWITS/MB_STPO-KTEXT,
      LTXPO  type /INOWITS/MB_STPO-LTXPO,
      OBTSP  type /INOWITS/MB_STPO-OBTSP,
      OBKTX  type /INOWITS/MB_STPO-OBKTX,
      ROKME  type /INOWITS/MB_STPO-ROKME,
      ROAME  type /INOWITS/MB_STPO-ROAME,
      STLKZ  type /INOWITS/MB_STPO-STLKZ,
      KZAUS  type /INOWITS/MB_STPO-KZAUS,
      SCHKZ  type /INOWITS/MB_STPO-SCHKZ,
      TABLE_POPIN  type STRING,
      FLAG  type WDY_BOOLEAN,
      UPOSZ  type /INOWITS/MB_STPU-UPOSZ,
      UPMNG  type /INOWITS/MB_STPU-UPMNG,
      EBORT  type /INOWITS/MB_STPU-EBORT,
      UPTXT  type /INOWITS/MB_STPU-UPTXT,
      ITEM  type /INOWITS/MB_STPO-ITEM,
      ITEM_TEXT  type /INOWITS/MB_STPO-ITEM_TEXT,
      AUSKZ  type /INOWITS/MB_STPO-AUSKZ,
      READ_QTY  type WDY_BOOLEAN,
      ITEM_READ  type WDY_BOOLEAN,
      ICON  type STRING,
      TOOLTIP  type STRING,
      OLD_MATNR  type MATNR,
    end of Element_stpo,  "#EC NEEDED
    Elements_stpo type 
       standard table of Element_stpo
       with default key. "#EC NEEDED
  constants:
    wdctx_stpu type string value `STPU`.
  types:
    begin of Element_stpu,
      MANDT  type /INOWITS/MB_STPU-MANDT,
      TRANSID  type /INOWITS/MB_STPU-TRANSID,
      STLTY  type /INOWITS/MB_STPU-STLTY,
      STLNR  type /INOWITS/MB_STPU-STLNR,
      STLKN  type /INOWITS/MB_STPU-STLKN,
      STPOZ  type /INOWITS/MB_STPU-STPOZ,
      UPOSZ  type /INOWITS/MB_STPU-UPOSZ,
      UPMNG  type /INOWITS/MB_STPU-UPMNG,
      EBORT  type /INOWITS/MB_STPU-EBORT,
      UPTXT  type /INOWITS/MB_STPU-UPTXT,
      ITEM  type /INOWITS/MB_STPU-ITEM,
      SITEM  type /INOWITS/MB_STPU-SITEM,
      READ_ITEM  type WDY_BOOLEAN,
    end of Element_stpu,  "#EC NEEDED
    Elements_stpu type 
       standard table of Element_stpu
       with default key. "#EC NEEDED
  constants:
    wdctx_text type string value `TEXT`.
  types:
    begin of Element_text,
      MAKTX  type MAKTX,
      WTEXT  type WTEXT,
      ANTXT  type T416T-ANTXT,
      TETYP_T  type TYPTX,
      EWBEZ  type EWBEZ,
    end of Element_text,  "#EC NEEDED
    Elements_text type 
       standard table of Element_text
       with default key. "#EC NEEDED
  constants:
    wdctx_visibility type string value `VISIBILITY`.
  types:
    begin of Element_visibility,
      HEADER  type WDY_BOOLEAN,
    end of Element_visibility,  "#EC NEEDED
    Elements_visibility type 
       standard table of Element_visibility
       with default key. "#EC NEEDED
********
* @Returns:  controller runtime interface
********
  methods wd_get_api
    returning
      value(Result) type ref to IF_WD_VIEW_CONTROLLER. "#EC NEEDED
 
 
********
* @Purpose:  creates an action during runtime
********
   methods wd_create_action
     importing
       Event_Handler   type String
       Is_Validating   type Wdy_Boolean default ''
       Command         type String
       Text_Key        type String
     returning
       value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  action getters                                                   |
* +-------------------------------------------------------------------+

  methods Get_alt_bom_text_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_bom_text_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_collapse_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_detailed_view_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_header_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_item_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_ok_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_submit_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_save_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gj60hj3dvzew>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <attachment>
**********
  methods  wd_cpifc_attachment
    returning
      value(Result) type ref to /inowits/iwci_p_upload_attach.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <comment_object>
**********
  methods  wd_cpifc_comment_object
    returning
      value(Result) type ref to /inowits/iwci_p_comments_obj.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <dashboard>
**********
  methods  wd_cpifc_dashboard
    returning
      value(Result) type ref to /inowits/iwci_mdm_db.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <create_ui>
**********
  methods  wd_cpifc_create_ui
    returning
      value(Result) type ref to /inowits/iwci_mb_create_ui.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <attachment>
**********
  methods  wd_cpuse_attachment
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <comment_object>
**********
  methods  wd_cpuse_comment_object
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <dashboard>
**********
  methods  wd_cpuse_dashboard
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <create_ui>
**********
  methods  wd_cpuse_create_ui
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLECHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONALT_BOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOLLAPSE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDETAILED_VIEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHEADER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SAVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_dashboard_Plg  ."#EC NEEDED
  methods Fire_to_confirm_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    LV_APPID  type /inowits/wf_App_Id.
  data: 
    LV_FIRST_TIME  type C.
endinterface.
*=====================================================================*
* Class: CL_V_DISPLAY_Ctr
* Purp.: definitions for application defined methods of controller
*        V_DISPLAY (VIEW)
* UDate: 20261208 160725
*=====================================================================*
class CL_V_DISPLAY_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_DISPLAY
      Wd_Context type ref to If_Wd_Context_Node.
* +-------------------------------------------------------------------+
* |  general methods                                                  |
* +-------------------------------------------------------------------+

  methods WDDOAFTERACTION  ."#EC NEEDED
  methods WDDOBEFOREACTION  ."#EC NEEDED
  methods WDDOEXIT  ."#EC NEEDED
  methods WDDOINIT  ."#EC NEEDED
  methods WDDOMODIFYVIEW
    importing
      FIRST_TIME  type Wdy_Boolean 
      VIEW  type ref to If_Wd_View   ."#EC NEEDED
  methods WDDOONCONTEXTMENU
    importing
      CONTEXT_MENU_EVENT  type ref to If_Wd_Context_Menu_Event 
      CONTEXT_MENU_MANAGER  type ref to If_Wd_Context_Menu_Manager 
    returning
      value(MENU)  type ref to Cl_Wd_Menu  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLECHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONALT_BOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOLLAPSE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDETAILED_VIEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHEADER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SAVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_DISPLAY,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_DISPLAY_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_DISPLAY> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160725
*=====================================================================*
class CL_V_DISPLAY_Ctr implementation.
 
*=======================
method 
Constructor. "#EC NEEDED
*=======================
" Do NOT modify the Constructor, any changes will not be saved !
 
  Me->Wd_This =    Wd_This.
  Me->Wd_Context = Wd_Context.
  Me->Wd_Comp_Controller = Wd_This->get_ComponentController_Ctr( ).
endmethod.
 
* +-------------------------------------------------------------------+
* |  general methods                                                  |
* +-------------------------------------------------------------------+

method WDDOAFTERACTION . "#EC NEEDED
endmethod.

method WDDOBEFOREACTION .
  data lo_api_controller type ref to if_wd_view_controller.
  data lo_action         type ref to if_wd_action.

  lo_api_controller = wd_this->wd_get_api( ).
  lo_action = lo_api_controller->get_current_action( ).

  if lo_action is bound.
    case lo_action->name.
      when 'SUBMIT'.
        DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
        lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

          lo_interfacecontroller->copy_disp_to_buffer(
*           iv_matnr =                          " matnr
          ).

    endcase.
  endif.
endmethod.

method WDDOEXIT . "#EC NEEDED
endmethod.

METHOD wddoinit . "#EC NEEDED

*  DATA lo_nd_mb_transid         TYPE REF TO if_wd_context_node.
*  DATA lo_el_mb_transid         TYPE REF TO if_wd_context_element.
*  DATA ls_mb_transid            TYPE wd_this->element_mb_transid.
*  DATA lv_transid               TYPE wd_this->element_mb_transid-transid.
*
*  DATA lo_nd_mode               TYPE REF TO if_wd_context_node.
*  DATA lo_el_mode               TYPE REF TO if_wd_context_element.
*  DATA ls_mode                  TYPE wd_this->element_mode.
*
*  DATA lt_lvl                   TYPE TABLE OF /inowits/wf_lvl.
*  DATA ls_lvl                   TYPE /inowits/wf_lvl.
*
*  DATA lo_el_context            TYPE REF TO if_wd_context_element.
*  DATA ls_context               TYPE wd_this->element_context.
*  DATA lv_lv_draft              TYPE wd_this->element_context-lv_draft.
*
*  DATA lv_gen_type              TYPE string.
*  DATA lv_status                TYPE /inowits/m_trans-status.
*  DATA lv_wid                   TYPE /inowits/m_trans-top_wi_id.
*
*  DATA lo_nd_search_db          TYPE REF TO if_wd_context_node.
*  DATA lo_el_search_db          TYPE REF TO if_wd_context_element.
*  DATA ls_search_db             TYPE wd_this->element_search_db.
*  DATA lv_appid                 TYPE wd_this->element_search_db-appid.
*
*  DATA lv_trans                 TYPE string.
*  DATA lv_obj_id                TYPE string.
*  DATA lv_username              TYPE string.
*  DATA l_comp_usage             TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_maktx                 TYPE maktx.
*  DATA lv_plant                 TYPE wtext.
*  DATA lv_antxt                 TYPE antxt.
*
*  DATA lo_stko                  TYPE REF TO /inowits/mb_cl_stko_crud.
*  DATA lo_stpo                  TYPE REF TO /inowits/mb_cl_stpo_crud.
*  DATA lo_stpu                  TYPE REF TO /inowits/mb_cl_stpu_crud.
*  DATA lo_mast                  TYPE REF TO /inowits/mb_cl_mast_crud.
*
*  DATA ln_stpo                  TYPE REF TO if_wd_context_node.
*  DATA le_stpo                  TYPE REF TO if_wd_context_element.
*  DATA ls_stpo                  TYPE /inowits/mb_stpo_st.
*  DATA lt_stpo                  TYPE TABLE OF /inowits/mb_stpo_st.
*
*  DATA ln_stko                  TYPE REF TO if_wd_context_node.
*  DATA le_stko                  TYPE REF TO if_wd_context_element.
*  DATA ls_stko                  TYPE        wd_this->element_stko.
*  DATA lt_stko                  TYPE TABLE OF /inowits/mb_stko_st.
*
*  DATA ln_stpu                  TYPE REF TO if_wd_context_node.
*  DATA le_stpu                  TYPE REF TO if_wd_context_element.
*  DATA ls_stpu                  TYPE        wd_this->element_stpu.
*  DATA lt_stpu                  TYPE TABLE OF /inowits/mb_stpu_st.
*
*  DATA ln_mast                  TYPE REF TO if_wd_context_node.
*  DATA le_mast                  TYPE REF TO if_wd_context_element.
*  DATA ls_mast                  TYPE        wd_this->element_mast.
*  DATA lt_mast                  TYPE TABLE OF /inowits/mb_mast_st.
*
*  DATA ln_text                  TYPE REF TO if_wd_context_node.
*  DATA le_text                  TYPE REF TO if_wd_context_element.
*  DATA ls_text                  TYPE        wd_this->element_text.
*
*  DATA i_stko                   TYPE /inowits/mb_stko_st.
*  DATA i_stpo                   TYPE /inowits/mb_stpo_st.
*  DATA i_stpu                   TYPE /inowits/mb_stpu_st.
*  DATA i_mast                   TYPE /inowits/mb_mast_st.
*
*  lo_nd_search_db = wd_context->get_child_node( name = wd_this->wdctx_search_db ).
*  lo_el_search_db = lo_nd_search_db->get_element( ).
*
*  lo_nd_mode = wd_context->get_child_node( name = wd_this->wdctx_mode ).
*  lo_el_mode = lo_nd_mode->get_element( ).
*  lo_el_mode->set_attribute(
*  name =  `DISPLAY`
*  value = 'X' ).
*
*  lo_nd_mb_transid = wd_context->get_child_node( name = wd_this->wdctx_mb_transid ).
*  lo_el_mb_transid = lo_nd_mb_transid->get_element( ).
*  lo_el_mb_transid->get_attribute(
*  EXPORTING
*    name =  `TRANSID`
*  IMPORTING
*    value = lv_transid ).
*
*  IF lv_transid IS NOT INITIAL AND wd_this->lv_first_time NE '1'.
*    wd_this->lv_first_time = '1'.
*  ENDIF.
*
*
*  IF wd_this->lv_first_time = '1'.
*
*    SELECT SINGLE app_id FROM /inowits/m_trans
*      INTO lv_appid
*    WHERE transid = lv_transid.
*
*    wd_comp_controller->lv_transid = lv_transid.
*
*    wd_comp_controller->lv_transid = lv_transid.
*    wd_this->lv_appid              = lv_appid.
*
*
*    SELECT SINGLE status top_wi_id
*      FROM /inowits/m_trans
*      INTO (lv_status,lv_wid)
*    WHERE transid = lv_transid.
*    IF  sy-subrc  = 0 .
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*        EXPORTING
*          input  = lv_wid
*        IMPORTING
*          output = lv_wid.
*
*
*      IF lv_status IS INITIAL AND lv_wid EQ 0.
*
*        lo_el_context = wd_context->get_element( ).
*        lo_el_context->set_attribute(
*        name =  `LV_DRAFT`
*        value = 'X' ).
*
*      ENDIF.
*    ENDIF.
*
*    i_stko-transid = wd_comp_controller->lv_transid.
*
*    CREATE OBJECT lo_stko.
*    CALL METHOD lo_stko->read
*      EXPORTING
*        i_stko   = i_stko
*      IMPORTING
**       e_return =
*        et_stko  = lt_stko.
*
*    READ TABLE lt_stko INTO ls_stko INDEX 1.
*
*    i_stpo-transid = wd_comp_controller->lv_transid.
*
*    CREATE OBJECT lo_stpo.
*    CALL METHOD lo_stpo->read
*      EXPORTING
*        i_stpo   = i_stpo
*      IMPORTING
**       e_return =
*        et_stpo  = lt_stpo.
*
*    READ TABLE lt_stpo INTO ls_stpo INDEX 1.
*
*    i_stpu-transid = wd_comp_controller->lv_transid.
*
*    CREATE OBJECT lo_stpu.
*    CALL METHOD lo_stpu->read
*      EXPORTING
*        i_stpu   = i_stpu
*      IMPORTING
**       e_return =
*        et_stpu  = lt_stpu.
*
*    READ TABLE lt_stpu INTO ls_stpu INDEX 1.
*
*    i_mast-transid = wd_comp_controller->lv_transid.
*
*    CREATE OBJECT lo_mast.
*    CALL METHOD lo_mast->read
*      EXPORTING
*        i_mast   = i_mast
*      IMPORTING
**       e_return =
*        et_mast  = lt_mast.
*
*    READ TABLE lt_mast INTO ls_mast INDEX 1.
*
*    ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*    ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
*    le_stko = ln_stko->get_element( ).
*
*    IF le_stko IS NOT INITIAL.
*
*      ln_stko->bind_structure( ls_stko ).
*
*    ENDIF.
*
*    IF lt_stpo IS NOT INITIAL.
*
*      ln_stpo->bind_table( lt_stpo ).
*
*    ENDIF.
*
*
*    IF lt_stpu IS INITIAL.
*
*      ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*
*      DO 10 TIMES.
*
*        DATA lv_item1 TYPE numc4.
*
*        lv_item1 = lv_item1 + 1.
*
*        ls_stpu-uposz = lv_item1.
*        ls_stpu-item = '000010'.
*
*        APPEND ls_stpu TO lt_stpu.
*
*      ENDDO.
*
*      ln_stpu->bind_table( lt_stpu ).
**
*
*    ENDIF.
*
*    ln_mast = wd_context->get_child_node( name = 'MAST' ).
*    le_mast = ln_mast->get_element( ).
*
*    IF ls_mast IS NOT INITIAL.
*      le_mast->set_static_attributes(
*      EXPORTING
*        static_attributes = ls_mast
*        ).
*    ENDIF.
*
*    ln_text = wd_context->get_child_node( name = 'TEXT' ).
*    le_text = ln_text->get_element( ).
*
*    IF ls_mast-matnr IS NOT INITIAL.
*
*      SELECT SINGLE maktx
*      FROM makt
*      INTO lv_maktx
*      WHERE matnr EQ ls_mast-matnr.
*
*      IF lv_maktx IS NOT INITIAL.
*
*        le_text->set_attribute(
*        EXPORTING
*          name = 'MAKTX'
*          value = lv_maktx ).
*
*      ENDIF.
*
*    ENDIF.
*
*    IF ls_mast-werks IS NOT INITIAL.
*
*      SELECT SINGLE name1
*      FROM t001w
*      INTO lv_plant
*      WHERE werks EQ ls_mast-werks.
*
*      IF lv_plant IS NOT INITIAL.
*
*        le_text->set_attribute(
*        EXPORTING
*          name = 'WTEXT'
*          value = lv_plant ).
*
*      ENDIF.
*
*    ENDIF.
*
*    IF ls_mast-stlan IS NOT INITIAL.
*
*      SELECT SINGLE antxt
*      FROM t416t
*      INTO lv_antxt
*      WHERE stlan EQ ls_mast-stlan
*      AND spras EQ 'EN'.
*
*      IF lv_antxt IS NOT INITIAL.
*
*        le_text->set_attribute(
*        EXPORTING
*          name = 'ANTXT'
*          value = lv_antxt ).
*
*      ENDIF.
*
*    ENDIF.
*
*    DATA lv_stlal TYPE stalt.
*
*    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
*
*
*      IF lv_stlal IS NOT INITIAL.
*
*        IF lv_stlal NE 1.
*
*          le_mast->set_attribute(
*          EXPORTING
*            name = 'TETYP'
*            value = 'M' ).
*
*          le_text->set_attribute(
*          EXPORTING
*            name  = 'TETYP_T'
*            value = 'Multiple BOM' ).
*
*        ENDIF.
*
*      ENDIF.
*
*      EXIT.
*
*    ENDIF.
*
*    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
*
*      SELECT MAX( stlal ) FROM mast
*      INTO lv_stlal
*      WHERE matnr EQ ls_mast-matnr
*      AND stlan EQ ls_mast-stlan.
*
*      lv_stlal = lv_stlal + 1.
*
*    ENDIF.
*
*    IF lv_stlal IS NOT INITIAL.
*
**    le_mast->set_attribute(
**      EXPORTING
**        name = 'STLAL'
**        value = lv_stlal ).
*
*      IF lv_stlal NE 1.
*
*        le_mast->set_attribute(
*        EXPORTING
*          name = 'TETYP'
*          value = 'M' ).
*
*        le_text->set_attribute(
*        EXPORTING
*          name  = 'TETYP_T'
*          value = 'Multiple BOM' ).
*
*      ENDIF.
*
*    ENDIF.
*
*    IF ls_mast-tetyp NE 'M' AND ls_mast-stlal = 1.
*
*      le_mast->set_attribute(
*      EXPORTING
*        name = 'TETYP'
*        value = ' ' ).
*
*      le_text->set_attribute(
*      EXPORTING
*        name  = 'TETYP_T'
*        value = 'Simple BOM' ).
*
*
*    ENDIF.
***************** Read Coments based on Object ID *********************
*
*    l_comp_usage = wd_this->wd_cpuse_comment_object( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).
*
*    wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
*    iv_object_id  = ' '
*    iv_width = '768' ).
*
*
*    l_comp_usage = wd_this->wd_cpuse_attachment( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*    lv_username = sy-uname.
*
*
*    wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*    iv_object_id  = ''"lv_obj_id
*    iv_username   = lv_username
*    iv_width      = '800' ).
*
*    wd_this->lv_first_time = '2'.
*
*  ENDIF.

ENDMETHOD.

METHOD wddomodifyview . "#EC NEEDED

*  IF first_time = abap_true.
*
***************** Read Coments based on Object ID *********************
*    DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
*
*    l_comp_usage = wd_this->wd_cpuse_comment_object( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).
*
*    wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
*                                    iv_object_id  = ' '
*                                    iv_width = '768' ).
*
*
*  l_comp_usage = wd_this->wd_cpuse_attachment( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*
*  DATA lv_trans TYPE string.
*  DATA lv_obj_id TYPE string.
**  lv_obj_id = lv_trans.
*  DATA lv_username    TYPE          string.
**  wd_comp_controller->gv_user = sy-uname.
*  lv_username = sy-uname."wd_comp_controller->gv_user.
*
*
*  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*                                    iv_object_id  = ''"lv_obj_id
*                                    iv_username   = lv_username
*                                    iv_width      = '800' ).
*
*
*  ENDIF.


ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLECHANGE . "#EC NEEDED
endmethod.

method ONACTIONALT_BOM_TEXT .
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                     window_name            = 'W_ALTTEXT'
*                    title                  =
*                    close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                    close_button           = abap_true
                     button_kind            = if_wd_window=>co_buttons_ok
                     message_type           = if_wd_window=>co_msg_type_none
                     default_button         = if_wd_window=>co_button_ok
                     ).

  lo_window->open( ).

endmethod.

METHOD onactionback .

*  wd_this->fire_to_dashboard_plg( ).

  DATA lo_nd_back_to_db TYPE REF TO if_wd_context_node.
  DATA lo_el_back_to_db TYPE REF TO if_wd_context_element.
  DATA ls_back_to_db TYPE wd_this->element_back_to_db.
  DATA lv_back TYPE wd_this->element_back_to_db-back.

  lo_nd_back_to_db = wd_context->get_child_node( name = wd_this->wdctx_back_to_db ).

  lo_el_back_to_db = lo_nd_back_to_db->get_element( ).
  lo_el_back_to_db->set_attribute(
    name =  `BACK`
    value = 'X' ).

ENDMETHOD.

METHOD onactionbom_text .
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                     window_name            = 'W_BOMTEXT'
*                  title                  =
*                  close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                  close_button           = abap_true
                     button_kind            = if_wd_window=>co_buttons_ok
                     message_type           = if_wd_window=>co_msg_type_none
                     default_button         = if_wd_window=>co_button_ok
                     ).

  lo_window->open( ).

ENDMETHOD.

METHOD onactioncollapse .

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name  = 'HEADER'
      value = abap_false ).

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_btn_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'BTN_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_true ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'HIDE'
    value = abap_false ).

ENDMETHOD.

METHOD onactiondetailed_view .

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name  = 'HEADER'
      value = abap_true ).

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_btn_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'BTN_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_true ).

*  le_btn_visi->set_attribute(
*  EXPORTING
*    name = 'HIDE'
*    value = abap_true ).

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window_for_cmp_usage(
                     interface_view_name    = 'W_HEADER'
                     component_usage_name   = 'CREATE_UI'
*                    title                  =
*                    close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                     button_kind            = if_wd_window=>co_buttons_ok
*                     message_type           = if_wd_window=>co_msg_type_none
*                     default_button         = if_wd_window=>co_button_ok
                     ).

  lo_window->open( ).

ENDMETHOD.

method ONACTIONHEADER . "#EC NEEDED
endmethod.

method ONACTIONHELP .

  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
  DATA l_appl TYPE REF TO if_wd_application.

  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
  l_appl = l_api_componentcontroller->get_application( ).

  l_appl->open_help_center( ).

endmethod.

method ONACTIONITEM . "#EC NEEDED
endmethod.

METHOD onactionok .

*    wd_this->fire_to_dashboard_plg( ).

  DATA ln_draft TYPE REF TO if_wd_context_node.

  ln_draft = wd_context->get_child_node( name = wd_this->wdctx_draft ).

  ln_draft->set_attribute(
    EXPORTING
      name  = 'LV_DRAFT'
      value = abap_false ).


ENDMETHOD.

METHOD onactionsubmit .

  DATA lv_appid              TYPE /inowits/wf_app_id.
  DATA lv_wid                TYPE sww_wiid.

  DATA lo_wf                 TYPE REF TO /inowits/cl_wf.
  DATA lt_container          TYPE /inowits/wf_container_tt.
  DATA ls_container          LIKE LINE OF lt_container.
  DATA lt_message            TYPE /inowits/wf_msg_tt.
  DATA lv_transid            TYPE /inowits/transid.
  DATA lv_top_id             TYPE swfrtwiid.

  DATA lv_status             TYPE string.
  DATA lv_level              TYPE string.
  DATA lv_kunnr              TYPE kunnr.

  DATA lv_gen_type           TYPE string.
  DATA lv_gen_f1             TYPE string.
  DATA lv_gen_f2             TYPE string.

  DATA lv_errors             TYPE boolean.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA l_cmp_api             TYPE REF TO if_wd_component.
  DATA l_window_manager      TYPE REF TO if_wd_window_manager.
  DATA l_popup               TYPE REF TO if_wd_window.
  DATA l_text                TYPE        string_table.
  DATA l_api                 TYPE REF TO if_wd_view_controller.
  DATA lv_text               TYPE string.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lv_gv_flag1 TYPE wdy_boolean.
  lv_gv_flag1 = lo_interfacecontroller->validation_all(
  ).

*  SELECT SINGLE app_id top_wi_id
*  FROM /inowits/m_trans
*  INTO (lv_appid,lv_wid)
*  WHERE transid = wd_comp_controller->lv_transid.
*
*
*  SELECT SINGLE wi_stat
*  FROM swwwihead
*  INTO lv_status
*  WHERE wi_id = lv_wid.
*  IF sy-subrc = 0."WORKFLOW ALREADY STARTED

* Do nothing

IF lv_gv_flag1 = 'X'.


    l_cmp_api        = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

    INSERT `Do you want to submit the request ? Please click YES to submit ,NO to cancel.` INTO TABLE l_text.

    l_popup = l_window_manager->create_popup_to_confirm(
    text = l_text
    button_kind = if_wd_window=>co_buttons_yesno
    message_type = if_wd_window=>co_msg_type_information
    window_title = 'Save:  Confirmation'
    window_position = if_wd_window=>co_center ).


    l_api = wd_this->wd_get_api( ).

    l_popup->subscribe_to_button_event(
    button = if_wd_window=>co_button_yes
    action_name = 'YES_SAVE'
    action_view = l_api
    is_default_button = abap_true ).

    l_popup->open( ).

  ENDIF.

ENDMETHOD.

METHOD onactionyes_save .
  DATA lv_errors             TYPE boolean.
  DATA lv_text               TYPE string.

  DATA ln_mast          TYPE REF TO if_wd_context_node.
  DATA lv_werks         TYPE        werks.
  DATA lv_matnr         TYPE        matnr.
  DATA lv_stlan         TYPE        stlan.

*  DATA ln_message       TYPE REF TO if_wd_context_node.

  DATA lv_id            TYPE /inowits/transid.
  DATA lv_app_id        TYPE /inowits/wf_app_id.
  DATA lv_username      TYPE string.
  DATA lv_obj_id        TYPE string.
  DATA lv_trans_com     TYPE string.
  DATA lv_gen_type      TYPE /inowits/wf_gen_type.
  DATA lv_gen_field     TYPE /inowits/wf_gen_field.
  DATA lv_gen_field2    TYPE /inowits/wf_gen_field2.

  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.

  DATA lt_mess          TYPE TABLE OF swr_messag.
  DATA ls_mess          TYPE          swr_messag.

  DATA lv_workitem_text_init    TYPE string.
  DATA lv_workitem_text_review  TYPE string.
  DATA lv_workitem_text_appr    TYPE string.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA l_cmp_api             TYPE REF TO if_wd_component.
  DATA l_window_manager      TYPE REF TO if_wd_window_manager.
  DATA l_popup               TYPE REF TO if_wd_window.
  DATA l_text                TYPE        string_table.
  DATA l_api                 TYPE REF TO if_wd_view_controller.

  DATA lv_trans              TYPE /inowits/transid.

  DATA l_comp_usage             TYPE REF TO   if_wd_component_usage.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_mast     = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  ln_message  = wd_context->get_child_node( name = wd_this->wdctx_message ).

  ln_mast->get_attribute(
    EXPORTING
      name = 'WERKS'
    IMPORTING
      value = lv_werks ).

  ln_mast->get_attribute(
    EXPORTING
      name = 'MATNR'
    IMPORTING
      value = lv_matnr ).

  ln_mast->get_attribute(
    EXPORTING
      name = 'STLAN'
    IMPORTING
      value = lv_stlan ).

  SELECT SINGLE mtart FROM mara
                      INTO @DATA(lv_mtart)
                      WHERE matnr = @lv_matnr.

  lv_gen_type = lv_mtart.
  lv_gen_field = lv_stlan.
**  lv_gen_field2 = lv_stlan.

  lv_mat      = lv_matnr.
  lv_usage    = lv_stlan.

  CALL METHOD /inowits/cl_wf=>start
    EXPORTING
      iv_app_id        = wd_comp_controller->gv_appid "'BC'"lv_app_id
      iv_gen_type      = lv_gen_type   "'TEST'
      iv_gen_field     = lv_gen_field  "'TEST'
**      iv_gen_field2    = lv_gen_field2 "'TEST'
      iv_trans_id      = lv_trans
      iv_workitem_text = lv_workitem_text_init
      iv_simulate      = 'X'
    IMPORTING
      et_message       = lt_mess.

  READ TABLE lt_mess
    TRANSPORTING NO FIELDS
    WITH KEY  msg_type = 'E'.
  IF sy-subrc NE 0.

    lv_trans = wd_comp_controller->lv_transid.

    CASE wd_comp_controller->gv_appid."wd_this->lv_appid.
      WHEN 'BC'.

        wd_comp_controller->resubmit( ).

        CONCATENATE 'BOM Creation Req from' sy-uname 'with ref to Transcation ID' lv_trans INTO lv_text SEPARATED BY space.

*        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*          EXPORTING
*            input  = lv_mat
*          IMPORTING
*            output = lv_mat.

        CONCATENATE 'BOM Creation Request for Material'
                lv_mat',Plant' lv_gen_type'and Usage' lv_usage
                 'with reference to transcation ID' lv_trans
*    'is pending for Approval'
      INTO lv_workitem_text_init SEPARATED BY space.

      WHEN 'BX'.

        wd_comp_controller->resubmit_chg( ).

        CONCATENATE 'BOM Change Req from'
                    sy-uname 'with ref to Transcation ID' lv_trans INTO lv_text SEPARATED BY space.

        CONCATENATE 'BOM Change Request for Material'
                    lv_mat
                    ',Plant'
                    lv_gen_type
                    'and Usage'
                    lv_usage
                    'with reference to transcation ID'
                    lv_trans
*    'is pending for Approval'
        INTO lv_workitem_text_init  SEPARATED BY space.

      WHEN 'BP'.

        wd_comp_controller->resubmit( ).

        CONCATENATE 'BOM Copy Req from' sy-uname 'with ref to Transcation ID' lv_trans INTO lv_text SEPARATED BY space.

        CONCATENATE 'BOM Copy Request for Material'
                    lv_mat
                    ',Plant'
                    lv_gen_type
                    'and Usage'
                    lv_usage
                    'with reference to transcation ID'
                    lv_trans
*    'is pending for Approval'
        INTO lv_workitem_text_init  SEPARATED BY space.

    ENDCASE.

    CALL METHOD /inowits/cl_wf=>start
      EXPORTING
        iv_app_id        = wd_comp_controller->gv_appid "'BC'"lv_app_id
        iv_gen_type      = lv_gen_type "'TEST'
        iv_gen_field     = lv_gen_field "'TEST'
**        iv_gen_field2    = lv_gen_field2 "'TEST'
        iv_trans_id      = lv_trans
        iv_workitem_text = lv_workitem_text_init
        iv_simulate      = ' '.

    UPDATE /inowits/m_trans
    SET status = '01'
    WHERE transid = wd_comp_controller->lv_transid.


    lv_obj_id = lv_trans.

    lv_username = sy-uname.

    l_comp_usage = wd_this->wd_cpuse_comment_object( ).
    IF l_comp_usage->has_active_component( ) IS INITIAL.
      l_comp_usage->create_component( ).
    ENDIF.

    wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

    l_comp_usage = wd_this->wd_cpuse_attachment( ).
    IF l_comp_usage->has_active_component( ) IS INITIAL.
      l_comp_usage->create_component( ).
    ENDIF.

    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
                                  obj_id    = lv_obj_id ).

    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
                                                 iv_key        = ' '
                                                  iv_is_final = ' '
                                                 iv_object_id  = lv_obj_id
                                                 iv_username   = lv_username ).

    wd_comp_controller->gv_m_attach->invalidate( ).
    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).


    l_cmp_api = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

    INSERT lv_text INTO TABLE l_text.

*"Commented by Abhi on 12/Nov/15
*    l_popup = l_window_manager->create_popup_to_confirm(
*                text            = l_text
*                button_kind     = if_wd_window=>co_buttons_ok
*                message_type    = if_wd_window=>co_msg_type_information
*                window_title    = 'Confirmation'
*                window_position = if_wd_window=>co_center ).
*
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*
*    l_popup->open( ).
    "End.
    DATA lo_nd_message TYPE REF TO if_wd_context_node.

    DATA lo_el_message TYPE REF TO if_wd_context_element.
    DATA ls_message TYPE wd_this->element_message.

    lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
    lo_el_message = lo_nd_message->get_element( ).

    MOVE lv_workitem_text_init TO ls_message-msgty.

    lo_el_message->set_static_attributes(
       static_attributes = ls_message ).

    wd_this->fire_to_confirm_plg( ).



  ELSE.

    LOOP AT lt_mess
      INTO ls_mess
     WHERE msg_type EQ 'E'.

      lv_text = ls_mess-line.
      APPEND lv_text TO l_text.

    ENDLOOP.
    l_cmp_api = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

    l_popup = l_window_manager->create_popup_to_confirm(
                          text            = l_text
                          button_kind     = if_wd_window=>co_buttons_ok
                          message_type    = if_wd_window=>co_msg_type_error
                          window_title    = 'Error'
                          window_position = if_wd_window=>co_center ).

*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).

    l_popup->open( ).

  ENDIF.

  "****************************************************************************
  "****************************************************************************
  "****************************************************************************
*  DATA lv_errors             TYPE boolean.
*  DATA lv_text               TYPE string.
*
*  DATA ln_mast          TYPE REF TO if_wd_context_node.
*  DATA lv_werks         TYPE        werks.
*  DATA lv_matnr         TYPE        matnr.
*  DATA lv_stlan         TYPE        stlan.
*
**  DATA ln_message       TYPE REF TO if_wd_context_node.
*
*  DATA lv_id            TYPE /inowits/transid.
*  DATA lv_app_id        TYPE /inowits/wf_app_id.
*  DATA lv_username      TYPE string.
*  DATA lv_obj_id        TYPE string.
*  DATA lv_trans_com     TYPE string.
*  DATA lv_gen_type      TYPE /inowits/wf_gen_type.
*
*  DATA lv_mat      TYPE string.
*  DATA lv_usage    TYPE string.
*
*  DATA lt_mess          TYPE TABLE OF swr_messag.
*  DATA ls_mess          TYPE          swr_messag.
*
*  DATA lv_workitem_text_init    TYPE string.
*  DATA lv_workitem_text_review  TYPE string.
*  DATA lv_workitem_text_appr    TYPE string.
*
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  DATA l_cmp_api             TYPE REF TO if_wd_component.
*  DATA l_window_manager      TYPE REF TO if_wd_window_manager.
*  DATA l_popup               TYPE REF TO if_wd_window.
*  DATA l_text                TYPE        string_table.
*  DATA l_api                 TYPE REF TO if_wd_view_controller.
*
*  DATA lv_trans              TYPE /inowits/transid.
*
*  DATA l_comp_usage             TYPE REF TO   if_wd_component_usage.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_mast     = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**  ln_message  = wd_context->get_child_node( name = wd_this->wdctx_message ).
*
*  ln_mast->get_attribute(
*    EXPORTING
*      name = 'WERKS'
*    IMPORTING
*      value = lv_werks ).
*
*  ln_mast->get_attribute(
*    EXPORTING
*      name = 'MATNR'
*    IMPORTING
*      value = lv_matnr ).
*
*  ln_mast->get_attribute(
*    EXPORTING
*      name = 'STLAN'
*    IMPORTING
*      value = lv_stlan ).
*
*  lv_gen_type = lv_werks.
*  lv_mat      = lv_matnr.
*  lv_usage    = lv_stlan.
*
*  CALL METHOD /inowits/cl_wf=>start
*    EXPORTING
*      iv_app_id        = wd_comp_controller->gv_appid"'BC'"lv_app_id
*      iv_gen_type      = lv_gen_type"'TEST'
*      iv_trans_id      = lv_trans
*      iv_workitem_text = lv_workitem_text_init
*      iv_simulate      = 'X'
*    IMPORTING
*      et_message       = lt_mess.
*
*  READ TABLE lt_mess
*    TRANSPORTING NO FIELDS
*    WITH KEY  msg_type = 'E'.
*  IF sy-subrc NE 0.
*
*    lv_trans = wd_comp_controller->lv_transid.
*
*    CASE wd_comp_controller->gv_appid."wd_this->lv_appid.
*      WHEN 'BC'.
*
*        wd_comp_controller->resubmit( ).
*
*        CONCATENATE 'BOM Creation Req from' sy-uname 'with ref to Transcation ID' lv_trans INTO lv_text SEPARATED BY space.
*
**        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**          EXPORTING
**            input  = lv_mat
**          IMPORTING
**            output = lv_mat.
*
*            CONCATENATE 'BOM Creation Request for Material'
*                    lv_mat',Plant' lv_gen_type'and Usage' lv_usage
*                     'with reference to transcation ID' lv_trans
**    'is pending for Approval'
*          INTO lv_workitem_text_init SEPARATED BY space.
*
*      WHEN 'BX'.
*
*        wd_comp_controller->resubmit_chg( ).
*
*        CONCATENATE 'BOM Change Req from'
*                    sy-uname 'with ref to Transcation ID' lv_trans INTO lv_text SEPARATED BY space.
*
*        CONCATENATE 'BOM Change Request for Material'
*                    lv_mat
*                    ',Plant'
*                    lv_gen_type
*                    'and Usage'
*                    lv_usage
*                    'with reference to transcation ID'
*                    lv_trans
**    'is pending for Approval'
*        INTO lv_workitem_text_init  SEPARATED BY space.
*
*      WHEN 'BP'.
*
*        wd_comp_controller->resubmit( ).
*
*        CONCATENATE 'BOM Copy Req from' sy-uname 'with ref to Transcation ID' lv_trans INTO lv_text SEPARATED BY space.
*
*        CONCATENATE 'BOM Copy Request for Material'
*                    lv_mat
*                    ',Plant'
*                    lv_gen_type
*                    'and Usage'
*                    lv_usage
*                    'with reference to transcation ID'
*                    lv_trans
**    'is pending for Approval'
*        INTO lv_workitem_text_init  SEPARATED BY space.
*
*    ENDCASE.
*
*    CALL METHOD /inowits/cl_wf=>start
*      EXPORTING
*        iv_app_id        = wd_comp_controller->gv_appid "'BC'"lv_app_id
*        iv_gen_type      = lv_gen_type"'TEST'
*        iv_trans_id      = lv_trans
*        iv_workitem_text = lv_workitem_text_init
*        iv_simulate      = ' '.
*
*    UPDATE /inowits/m_trans
*    SET status = '01'
*  WHERE transid = wd_comp_controller->lv_transid.
*
*
*    lv_obj_id = lv_trans.
*
*    lv_username = sy-uname.
*
*    l_comp_usage = wd_this->wd_cpuse_comment_object( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).
*
*    l_comp_usage = wd_this->wd_cpuse_attachment( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*                                  obj_id    = lv_obj_id ).
*
*    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*                                                 iv_key        = ' '
*                                                  iv_is_final = ' '
*                                                 iv_object_id  = lv_obj_id
*                                                 iv_username   = lv_username ).
*
*    wd_comp_controller->gv_m_attach->invalidate( ).
*    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
*    INSERT lv_text INTO TABLE l_text.
*
**"Commented by Abhi on 12/Nov/15
**    l_popup = l_window_manager->create_popup_to_confirm(
**                text            = l_text
**                button_kind     = if_wd_window=>co_buttons_ok
**                message_type    = if_wd_window=>co_msg_type_information
**                window_title    = 'Confirmation'
**                window_position = if_wd_window=>co_center ).
**
**
**    l_api = wd_this->wd_get_api( ).
**
**    l_popup->subscribe_to_button_event(
**    button = if_wd_window=>co_button_ok
**    action_name = 'OK'
**    action_view = l_api
**    is_default_button = abap_true ).
**
**
**    l_popup->open( ).
*"End.
*  DATA lo_nd_message TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_message TYPE REF TO if_wd_context_element.
*  DATA ls_message TYPE wd_this->element_message.
*
*  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
*  lo_el_message = lo_nd_message->get_element( ).
*
*  move lv_workitem_text_init to ls_message-msgty.
*
*  lo_el_message->set_static_attributes(
*     static_attributes = ls_message ).
*
*wd_this->fire_to_confirm_plg( ).
*
*
*
*  ELSE.
*
*    LOOP AT lt_mess
*      INTO ls_mess
*     WHERE msg_type EQ 'E'.
*
*      lv_text = ls_mess-line.
*      APPEND lv_text TO l_text.
*
*    ENDLOOP.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*                          text            = l_text
*                          button_kind     = if_wd_window=>co_buttons_ok
*                          message_type    = if_wd_window=>co_msg_type_error
*                          window_title    = 'Error'
*                          window_position = if_wd_window=>co_center ).
*
**    l_api = wd_this->wd_get_api( ).
**
**    l_popup->subscribe_to_button_event(
**    button = if_wd_window=>co_button_ok
**    action_name = 'OK'
**    action_view = l_api
**    is_default_button = abap_true ).
*
*    l_popup->open( ).
*
*  ENDIF.


ENDMETHOD.

endclass.
 