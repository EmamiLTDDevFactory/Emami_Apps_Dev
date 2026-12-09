*=====================================================================*
* Intf.: if_v_chg_initiator  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_CHG_INITIATOR> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160823
*=====================================================================*
interface if_v_chg_initiator.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_app_id type string value `APP_ID`.
  types:
    begin of Element_app_id,
      APP_ID  type /INOWITS/MDM_APP_ID,
      TRANSID  type /INOWITS/TRANSID,
    end of Element_app_id,  "#EC NEEDED
    Elements_app_id type 
       standard table of Element_app_id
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
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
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
    wdctx_roadmap type string value `ROADMAP`.
  types:
    begin of Element_roadmap,
      STEP  type STRING,
    end of Element_roadmap,  "#EC NEEDED
    Elements_roadmap type 
       standard table of Element_roadmap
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
  constants:
    wdctx_visible_matnr type string value `VISIBLE_MATNR`.
  types:
    begin of Element_visible_matnr,
      ADD_MATNR  type WDUI_VISIBILITY,
      REMOVE_BUTTON  type WDUI_VISIBILITY,
    end of Element_visible_matnr,  "#EC NEEDED
    Elements_visible_matnr type 
       standard table of Element_visible_matnr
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
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_ok_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_save_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_submit_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_save_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_plant_selection_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_plant_sel_Act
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
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_SEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_SELECTION
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_BACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SAVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_back_Plg  ."#EC NEEDED
  methods Fire_complete_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    GO_WINDOW  type Ref to if_Wd_Window.
endinterface.
*=====================================================================*
* Class: CL_V_CHG_INITIATOR_Ctr
* Purp.: definitions for application defined methods of controller
*        V_CHG_INITIATOR (VIEW)
* UDate: 20261208 160823
*=====================================================================*
class CL_V_CHG_INITIATOR_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_CHG_INITIATOR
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
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_SEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_SELECTION
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_BACK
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
    wd_This             type ref to IF_V_CHG_INITIATOR,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_CHG_INITIATOR_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_CHG_INITIATOR> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160823
*=====================================================================*
class CL_V_CHG_INITIATOR_Ctr implementation.
 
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

method WDDOBEFOREACTION . "#EC NEEDED
*  data lo_api_controller type ref to if_wd_view_controller.
*  data lo_action         type ref to if_wd_action.

*  lo_api_controller = wd_this->wd_get_api( ).
*  lo_action = lo_api_controller->get_current_action( ).

*  if lo_action is bound.
*    case lo_action->name.
*      when '...'.

*    endcase.
*  endif.
endmethod.

method WDDOEXIT . "#EC NEEDED
endmethod.

METHOD wddoinit .
    DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.
  DATA lt_stko TYPE        wd_this->elements_stko.

  DATA lt_st_stpu TYPE TABLE OF /inowits/mb_stpu_st.
  DATA ls_st_stpu TYPE          /inowits/mb_stpu_st.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  le_stko = ln_stko->get_element( ).

  IF le_stko IS NOT INITIAL.

    le_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_stko ).

    ln_stko->bind_structure( ls_stko ).

  ENDIF.

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

*  IF lt_stpo IS NOT INITIAL.
*
**    ln_stpo->bind_table( lt_stpo ).
*
*  ENDIF.


  DATA ln_stpu TYPE REF TO if_wd_context_node.

  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE wd_this->element_stpu.
  DATA lt_stpu TYPE wd_this->elements_stpu.

*  IF lt_stpu IS INITIAL.
*
*    ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*
*    DO 10 TIMES.
*
*      DATA lv_item1 TYPE numc4.
*
*      lv_item1 = lv_item1 + 1.
*
*      ls_stpu-uposz = lv_item1.
*      ls_stpu-item = '000010'.
*
*      APPEND ls_stpu TO lt_stpu.
*
*    ENDDO.
*
**    ln_stpu->bind_table( lt_stpu ).
**
*
*  ENDIF.

  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).

  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP_CP' ).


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

  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_mast.

  DATA ln_text   TYPE REF TO if_wd_context_node.
  DATA le_text   TYPE REF TO if_wd_context_element.
  DATA ls_text   TYPE        wd_this->element_text.

  DATA lv_maktx  TYPE        maktx.
  DATA lv_plant  TYPE        wtext.
  DATA lv_antxt  TYPE        antxt.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_text = wd_context->get_child_node( name = 'TEXT' ).
  le_text = ln_text->get_element( ).

  IF ls_mast-matnr IS NOT INITIAL.

    SELECT SINGLE maktx
      FROM makt
      INTO lv_maktx
      WHERE matnr EQ ls_mast-matnr
      AND spras EQ sy-langu.

    IF lv_maktx IS NOT INITIAL.

      le_text->set_attribute(
        EXPORTING
          name = 'MAKTX'
          value = lv_maktx ).

    ENDIF.

  ENDIF.

  IF ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE name1
      FROM t001w
      INTO lv_plant
      WHERE werks EQ ls_mast-werks.

    IF lv_plant IS NOT INITIAL.

      le_text->set_attribute(
        EXPORTING
          name = 'WTEXT'
          value = lv_plant ).

    ENDIF.

  ENDIF.

  IF ls_mast-stlan IS NOT INITIAL.

    SELECT SINGLE antxt
      FROM t416t
      INTO lv_antxt
      WHERE stlan EQ ls_mast-stlan
        AND spras EQ 'EN'.

    IF lv_antxt IS NOT INITIAL.

      le_text->set_attribute(
        EXPORTING
          name = 'ANTXT'
          value = lv_antxt ).

    ENDIF.

  ENDIF.

  DATA lv_stlal   TYPE stalt.
  DATA lv_varst   TYPE varst.
  DATA lv_stlnr   TYPE stnum.

  lv_stlnr = ls_stko-stlnr.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = lv_stlnr
    IMPORTING
      output = lv_stlnr.

  SELECT SINGLE varst
    FROM stzu
    INTO lv_varst
  WHERE stlnr EQ lv_stlnr.

  IF lv_varst NE 'X'.

    SELECT SINGLE MAX( stlal )
        FROM mast
        INTO lv_stlal
       WHERE matnr = ls_mast-matnr
         AND werks = ls_mast-werks
         AND stlan = ls_mast-stlan.

    IF lv_stlal NE 1.

      le_mast->set_attribute(
        EXPORTING
          name = 'TETYP'
          value = 'M' ).

      le_text->set_attribute(
        EXPORTING
          name  = 'TETYP_T'
          value = 'Multiple BOM' ).

    ELSE.

      le_mast->set_attribute(
        EXPORTING
          name = 'TETYP'
          value = ' ' ).

      le_text->set_attribute(
        EXPORTING
          name  = 'TETYP_T'
          value = 'Simple BOM' ).


    ENDIF.

  ELSE.

    le_mast->set_attribute(
          EXPORTING
            name = 'TETYP'
            value = 'V' ).

    le_text->set_attribute(
      EXPORTING
        name  = 'TETYP_T'
        value = 'Variant BOM' ).

  ENDIF.


*  IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
*
**    SELECT MAX( stlal ) FROM mast
**      INTO lv_stlal
**     WHERE matnr EQ ls_mast-matnr
**       AND werks EQ ls_mast-werks
**       AND stlan EQ ls_mast-stlan.
**
**    lv_stlal = lv_stlal + 1.
*
*    IF lv_stlal IS NOT INITIAL.
*
**      le_mast->set_attribute(
**        EXPORTING
**          name = 'STLAL'
**          value = lv_stlal ).
*
*      IF lv_stlal NE 1.
*
*        le_mast->set_attribute(
*          EXPORTING
*            name = 'TETYP'
*            value = 'M' ).
*
*        le_text->set_attribute(
*          EXPORTING
*            name  = 'TETYP_T'
*            value = 'Multiple BOM' ).
*
*      ENDIF.
*
*    ENDIF.
*
*    EXIT.
*
*  ENDIF.
*
*  IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
*
*    SELECT MAX( stlal ) FROM mast
*      INTO lv_stlal
*     WHERE matnr EQ ls_mast-matnr
*       AND stlan EQ ls_mast-stlan.
*
*    lv_stlal = lv_stlal + 1.
*
*  ENDIF.
*
*  IF lv_stlal IS NOT INITIAL.
*
**    le_mast->set_attribute(
**      EXPORTING
**        name = 'STLAL'
**        value = lv_stlal ).
*
*    IF lv_stlal NE 1.
*
*      le_mast->set_attribute(
*        EXPORTING
*          name = 'TETYP'
*          value = 'M' ).
*
*      le_text->set_attribute(
*        EXPORTING
*          name  = 'TETYP_T'
*          value = 'Multiple BOM' ).
*
*    ENDIF.
*
*  ENDIF.
*
*  IF ls_mast-tetyp NE 'M' AND ls_mast-stlal = 1.
*
*    le_mast->set_attribute(
*      EXPORTING
*        name = 'TETYP'
*        value = ' ' ).
*
*    le_text->set_attribute(
*      EXPORTING
*        name  = 'TETYP_T'
*        value = 'Simple BOM' ).
*
*  ENDIF.
**************** Read Coments based on Object ID *********************
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.

  l_comp_usage = wd_this->wd_cpuse_comment_object( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

  wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
                                  iv_object_id  = ' '
                                  iv_width = '768' ).


*  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
*  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.
*
*  lo_cmp_usage =   wd_this->wd_cpuse_r_comment( ).
*
*  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
*    lo_cmp_usage->create_component( ).
*  ENDIF.
*
*  lo_interfacecontroller =   wd_this->wd_cpifc_r_comment( ).
*
*  lo_interfacecontroller->call_init(
*    iv_app_name = 'MCC'                      " string
**     iv_key =                            " string
*    iv_object_id = ''                     " string
*  ).


  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).


  DATA lv_trans TYPE string.
  DATA lv_obj_id TYPE string.
*  lv_obj_id = lv_trans.
  DATA lv_username    TYPE          string.
*  wd_comp_controller->gv_user = sy-uname.
  lv_username = sy-uname."wd_comp_controller->gv_user.


  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = ''"lv_obj_id
                                    iv_username   = lv_username
                                    iv_width      = '800' ).

  IF ls_mast-tetyp IS INITIAL.

    le_mast->set_attribute(
    EXPORTING
      name = 'TETYP'
      value = 'M' ).

  ENDIF.
"***************************************************************************************
  "***************************************************************************************
  "***************************************************************************************
*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*  DATA lt_stpo TYPE        wd_this->elements_stpo.
*
*  DATA ln_stko TYPE REF TO if_wd_context_node.
*  DATA le_stko TYPE REF TO if_wd_context_element.
*  DATA ls_stko TYPE        wd_this->element_stko.
*  DATA lt_stko TYPE        wd_this->elements_stko.
*
*  DATA lt_st_stpu TYPE TABLE OF /inowits/mb_stpu_st.
*  DATA ls_st_stpu TYPE          /inowits/mb_stpu_st.
*
*  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
*  le_stko = ln_stko->get_element( ).
*
*  IF le_stko IS NOT INITIAL.
*
*    le_stko->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_stko ).
*
*    ln_stko->bind_structure( ls_stko ).
*
*  ENDIF.
*
*  ln_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
*
**  IF lt_stpo IS NOT INITIAL.
**
***    ln_stpo->bind_table( lt_stpo ).
**
**  ENDIF.
*
*
*  DATA ln_stpu TYPE REF TO if_wd_context_node.
*
*  DATA le_stpu TYPE REF TO if_wd_context_element.
*  DATA ls_stpu TYPE wd_this->element_stpu.
*  DATA lt_stpu TYPE wd_this->elements_stpu.
*
**  IF lt_stpu IS INITIAL.
**
**    ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
**
**    DO 10 TIMES.
**
**      DATA lv_item1 TYPE numc4.
**
**      lv_item1 = lv_item1 + 1.
**
**      ls_stpu-uposz = lv_item1.
**      ls_stpu-item = '000010'.
**
**      APPEND ls_stpu TO lt_stpu.
**
**    ENDDO.
**
***    ln_stpu->bind_table( lt_stpu ).
***
**
**  ENDIF.
*
*  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
*  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
*  DATA ls_roadmap TYPE wd_this->element_roadmap.
*
*  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
*
*  lo_el_roadmap = lo_nd_roadmap->get_element( ).
*
*  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP_CP' ).
*
*
*  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
*  DATA le_btn_visi TYPE REF TO if_wd_context_element.
*  DATA ls_btn_visi TYPE        wd_this->element_btn_visi.
*
*  ln_btn_visi = wd_context->get_child_node( name = 'BTN_VISI' ).
*  le_btn_visi = ln_btn_visi->get_element( ).
*
*  le_btn_visi->set_attribute(
*  EXPORTING
*    name = 'SHOW'
*    value = abap_true ).
*
*  le_btn_visi->set_attribute(
*  EXPORTING
*    name = 'HIDE'
*    value = abap_false ).
*
*  DATA ln_mast   TYPE REF TO if_wd_context_node.
*  DATA le_mast   TYPE REF TO if_wd_context_element.
*  DATA ls_mast   TYPE        wd_this->element_mast.
*
*  DATA ln_text   TYPE REF TO if_wd_context_node.
*  DATA le_text   TYPE REF TO if_wd_context_element.
*  DATA ls_text   TYPE        wd_this->element_text.
*
*  DATA lv_maktx  TYPE        maktx.
*  DATA lv_plant  TYPE        wtext.
*  DATA lv_antxt  TYPE        antxt.
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  ln_text = wd_context->get_child_node( name = 'TEXT' ).
*  le_text = ln_text->get_element( ).
*
*  IF ls_mast-matnr IS NOT INITIAL.
*
*    SELECT SINGLE maktx
*      FROM makt
*      INTO lv_maktx
*      WHERE matnr EQ ls_mast-matnr
*      and spras eq sy-langu.
*
*    IF lv_maktx IS NOT INITIAL.
*
*      le_text->set_attribute(
*        EXPORTING
*          name = 'MAKTX'
*          value = lv_maktx ).
*
*    ENDIF.
*
*  ENDIF.
*
*  IF ls_mast-werks IS NOT INITIAL.
*
*    SELECT SINGLE name1
*      FROM t001w
*      INTO lv_plant
*      WHERE werks EQ ls_mast-werks.
*
*    IF lv_plant IS NOT INITIAL.
*
*      le_text->set_attribute(
*        EXPORTING
*          name = 'WTEXT'
*          value = lv_plant ).
*
*    ENDIF.
*
*  ENDIF.
*
*  IF ls_mast-stlan IS NOT INITIAL.
*
*    SELECT SINGLE antxt
*      FROM t416t
*      INTO lv_antxt
*      WHERE stlan EQ ls_mast-stlan
*        AND spras EQ 'EN'.
*
*    IF lv_antxt IS NOT INITIAL.
*
*      le_text->set_attribute(
*        EXPORTING
*          name = 'ANTXT'
*          value = lv_antxt ).
*
*    ENDIF.
*
*  ENDIF.
*
*  DATA lv_stlal   TYPE stalt.
*  DATA lv_varst   TYPE varst.
*  DATA lv_stlnr   TYPE stnum.
*
*  lv_stlnr = ls_stko-stlnr.
*
*  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*    EXPORTING
*      input  = lv_stlnr
*    IMPORTING
*      output = lv_stlnr.
*
*  SELECT SINGLE varst
*    FROM stzu
*    INTO lv_varst
*  WHERE stlnr EQ lv_stlnr.
*
*  IF lv_varst NE 'X'.
*
*    SELECT SINGLE MAX( stlal )
*        FROM mast
*        INTO lv_stlal
*       WHERE matnr = ls_mast-matnr
*         AND werks = ls_mast-werks
*         AND stlan = ls_mast-stlan.
*
*    IF lv_stlal NE 1.
*
*      le_mast->set_attribute(
*        EXPORTING
*          name = 'TETYP'
*          value = 'M' ).
*
*      le_text->set_attribute(
*        EXPORTING
*          name  = 'TETYP_T'
*          value = 'Multiple BOM' ).
*
*    ELSE.
*
*      le_mast->set_attribute(
*        EXPORTING
*          name = 'TETYP'
*          value = ' ' ).
*
*      le_text->set_attribute(
*        EXPORTING
*          name  = 'TETYP_T'
*          value = 'Simple BOM' ).
*
*
*    ENDIF.
*
*  ELSE.
*
*    le_mast->set_attribute(
*          EXPORTING
*            name = 'TETYP'
*            value = 'V' ).
*
*    le_text->set_attribute(
*      EXPORTING
*        name  = 'TETYP_T'
*        value = 'Variant BOM' ).
*
*  ENDIF.
*
*
**  IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
**
***    SELECT MAX( stlal ) FROM mast
***      INTO lv_stlal
***     WHERE matnr EQ ls_mast-matnr
***       AND werks EQ ls_mast-werks
***       AND stlan EQ ls_mast-stlan.
***
***    lv_stlal = lv_stlal + 1.
**
**    IF lv_stlal IS NOT INITIAL.
**
***      le_mast->set_attribute(
***        EXPORTING
***          name = 'STLAL'
***          value = lv_stlal ).
**
**      IF lv_stlal NE 1.
**
**        le_mast->set_attribute(
**          EXPORTING
**            name = 'TETYP'
**            value = 'M' ).
**
**        le_text->set_attribute(
**          EXPORTING
**            name  = 'TETYP_T'
**            value = 'Multiple BOM' ).
**
**      ENDIF.
**
**    ENDIF.
**
**    EXIT.
**
**  ENDIF.
**
**  IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
**
**    SELECT MAX( stlal ) FROM mast
**      INTO lv_stlal
**     WHERE matnr EQ ls_mast-matnr
**       AND stlan EQ ls_mast-stlan.
**
**    lv_stlal = lv_stlal + 1.
**
**  ENDIF.
**
**  IF lv_stlal IS NOT INITIAL.
**
***    le_mast->set_attribute(
***      EXPORTING
***        name = 'STLAL'
***        value = lv_stlal ).
**
**    IF lv_stlal NE 1.
**
**      le_mast->set_attribute(
**        EXPORTING
**          name = 'TETYP'
**          value = 'M' ).
**
**      le_text->set_attribute(
**        EXPORTING
**          name  = 'TETYP_T'
**          value = 'Multiple BOM' ).
**
**    ENDIF.
**
**  ENDIF.
**
**  IF ls_mast-tetyp NE 'M' AND ls_mast-stlal = 1.
**
**    le_mast->set_attribute(
**      EXPORTING
**        name = 'TETYP'
**        value = ' ' ).
**
**    le_text->set_attribute(
**      EXPORTING
**        name  = 'TETYP_T'
**        value = 'Simple BOM' ).
**
**  ENDIF.
***************** Read Coments based on Object ID *********************
*  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
*
*  l_comp_usage = wd_this->wd_cpuse_comment_object( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).
*
*  wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
*                                  iv_object_id  = ' '
*                                  iv_width = '768' ).
*
*
**  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
**  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.
**
**  lo_cmp_usage =   wd_this->wd_cpuse_r_comment( ).
**
**  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
**    lo_cmp_usage->create_component( ).
**  ENDIF.
**
**  lo_interfacecontroller =   wd_this->wd_cpifc_r_comment( ).
**
**  lo_interfacecontroller->call_init(
**    iv_app_name = 'MCC'                      " string
***     iv_key =                            " string
**    iv_object_id = ''                     " string
**  ).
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




ENDMETHOD.

METHOD wddomodifyview .

  IF first_time = abap_true.

**************** Read Coments based on Object ID *********************
    DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.

    l_comp_usage = wd_this->wd_cpuse_comment_object( ).
    IF l_comp_usage->has_active_component( ) IS INITIAL.
      l_comp_usage->create_component( ).
    ENDIF.

    wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

    wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = ' '
                                    iv_width = '768' ).


  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).


  DATA lv_trans TYPE string.
  DATA lv_obj_id TYPE string.
*  lv_obj_id = lv_trans.
  DATA lv_username    TYPE          string.
*  wd_comp_controller->gv_user = sy-uname.
  lv_username = sy-uname."wd_comp_controller->gv_user.


  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = ''"lv_obj_id
                                    iv_username   = lv_username
                                    iv_width      = '800' ).


  ENDIF.

ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLECHANGE .
  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).

  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP_CP' ).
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


  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA lt_buttons        TYPE wdr_popup_button_list.
  DATA ls_canc_action    TYPE wdr_popup_button_action.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lt_text TYPE string_table.
  DATA ls_text TYPE string.

  lo_api_component           = wd_comp_controller->wd_get_api( ).
  lo_window_manager          = lo_api_component->get_window_manager( ).
  ls_canc_action-action_name = '*'.
  lt_buttons                 = lo_window_manager->get_buttons_ok(
   ).

  l_api = wd_this->wd_get_api( ).

  MOVE 'You will be navigated to keydata screen. Do you want to continue ?' TO ls_text.

  APPEND ls_text TO lt_text.

  CALL METHOD lo_window_manager->create_popup_to_confirm
    EXPORTING
      text           = lt_text
      button_kind    = 4
      message_type   = 2
      close_button   = abap_true
      window_title   = 'Back: Confirmation '
*     window_left_position =
*     window_top_position  =
*     window_position      =
*     window_width   =
*     window_height  =
      default_button = 7
    RECEIVING
      result         = lo_window.

  lo_window->subscribe_to_button_event(
      EXPORTING action_name = 'YES_BACK'
                 button_text = 'Yes'
                action_view = l_api
                button      = if_wd_window=>co_button_yes ).

  lo_window->open( ).

*  wd_this->fire_back_plg( ).  "commented by vishali on 26/12/2017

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

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONOK . "#EC NEEDED
endmethod.

METHOD onactionplant_sel .

  wd_this->go_window->close( ).

ENDMETHOD.

METHOD onactionplant_selection .

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA lt_buttons        TYPE wdr_popup_button_list.
  DATA ls_canc_action    TYPE wdr_popup_button_action.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  lo_api_component           = wd_comp_controller->wd_get_api( ).
  lo_window_manager          = lo_api_component->get_window_manager( ).
  ls_canc_action-action_name = '*'.
  lt_buttons                 = lo_window_manager->get_buttons_ok(
   ).

  lo_window                  = lo_window_manager->create_and_open_popup(
      window_name          = 'W_PLANT_SEL'
      title                = ''
      message_type         = if_wd_window=>co_msg_type_none
      message_display_mode = if_wd_window=>co_msg_display_mode_selected
      buttons              = lt_buttons
      cancel_action        = ls_canc_action

  ).

  l_api = wd_this->wd_get_api( ).

  lo_window->subscribe_to_button_event( EXPORTING action_name = 'PLANT_SEL'
                                                  action_view = l_api
                                                  button = if_wd_window=>co_button_ok ).

  lo_window->open( ).

  MOVE lo_window TO wd_this->go_window.


ENDMETHOD.

METHOD onactionsave .

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  INSERT `Do you want to Save the Request,Please click YES to Continue NO to cancel ?` INTO TABLE l_text.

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

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_no
  action_name = 'NO'
  action_view = l_api
  is_default_button = abap_false ).

  l_popup->open( ).

ENDMETHOD.

METHOD onactionsubmit .
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lv_gv_flag1 TYPE wdy_boolean.
  DATA lv_error TYPE boolean." SONAL

*  ********************Added by veera for NO Changes made

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA lt_stpo1 TYPE wd_this->elements_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).


*  APPEND LINES OF lt_stpo TO lt_stpo1.
  APPEND LINES OF lt_stpo TO lt_stpo1.
  APPEND LINES OF wd_comp_controller->gt_stpo TO lt_stpo1.

*-----start of SPOC validation

  SELECT idnrk
  FROM zbomact
  INTO TABLE @DATA(lt_bomact)
  FOR ALL ENTRIES IN @lt_stpo1
  WHERE idnrk = @lt_stpo1-idnrk
    AND ( matkl <> '311' AND matkl <> '214' )
    and  ( mtart eq 'PKGN' or mtart eq 'VERP' ).

  " 2. Key table with CHAR70 field (same type as INSTID_A)
  TYPES: BEGIN OF ty_key,
           instid_a TYPE srgbtbrel-instid_a,
         END OF ty_key.
  DATA lt_key TYPE STANDARD TABLE OF ty_key.

  lt_key = VALUE #( FOR ls IN lt_bomact ( instid_a = ls-idnrk ) ).

  " 3. Plain select – no right()
  IF lt_key IS NOT INITIAL.

    SORT lt_bomact BY idnrk.
    SELECT instid_a, instid_b
      FROM srgbtbrel
      INTO TABLE @DATA(lt_srgbtbrel)
      FOR ALL ENTRIES IN @lt_key
      WHERE instid_a = @lt_key-instid_a.
  ENDIF.

  " 4. Keep only last 17 characters of INSTID_B
  LOOP AT lt_srgbtbrel ASSIGNING FIELD-SYMBOL(<fs>).
    DATA(lv_len) = strlen( <fs>-instid_b ).
    IF lv_len > 17.
      DATA(lv_off) = lv_len - 17.
      <fs>-instid_b = <fs>-instid_b+lv_off(17).
    ENDIF.
  ENDLOOP.

  IF lt_srgbtbrel IS NOT INITIAL.

    SORT lt_srgbtbrel BY instid_a.
    SELECT objtp,
           objyr,
           objno,
           objdes,
           crdat
      FROM sood
      INTO TABLE @DATA(lt_sood)
      FOR ALL ENTRIES IN @lt_srgbtbrel
      WHERE objtp  = @lt_srgbtbrel-instid_b+0(3)
      AND   objyr  = @lt_srgbtbrel-instid_b+3(2)
      AND   objno  = @lt_srgbtbrel-instid_b+6(12)
      AND   objdes = 'SPEC'.

    IF lt_sood IS NOT INITIAL.
      SORT lt_sood BY objtp objyr objno.
    ENDIF.
  ENDIF.

*-----end of spoc validation

  LOOP AT lt_stpo1 INTO DATA(ls_stpo1).

    READ TABLE lt_bomact TRANSPORTING NO FIELDS
     WITH KEY idnrk = ls_stpo1-idnrk BINARY SEARCH.
    IF sy-subrc = 0.
      READ TABLE lt_srgbtbrel ASSIGNING FIELD-SYMBOL(<fs_srgb>)
           WITH KEY instid_a = ls_stpo1-idnrk BINARY SEARCH.
      IF sy-subrc = 0.
        READ TABLE lt_sood TRANSPORTING NO FIELDS
             WITH KEY objtp = <fs_srgb>-instid_b+0(3)
                      objyr = <fs_srgb>-instid_b+3(2)
                      objno = <fs_srgb>-instid_b+5(12)
             BINARY SEARCH.
      ENDIF.

      IF sy-subrc <> 0.                       " no link or no document found
        lv_error = 'X'.
        lo_message_manager->report_error_message(
          message_text = | Artwork not present for { ls_stpo1-idnrk } | ).
*        EXIT.
        CONTINUE.
      ENDIF.
    ENDIF.


    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo1-idnrk
      IMPORTING
        output = ls_stpo1-idnrk.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo1-posnr
      IMPORTING
        output = ls_stpo1-posnr.

    MODIFY lt_stpo1 FROM ls_stpo1 TRANSPORTING idnrk posnr.
    CLEAR  ls_stpo1.

  ENDLOOP.

  SORT lt_stpo1 ASCENDING BY idnrk.

  DELETE ADJACENT DUPLICATES FROM lt_stpo1 COMPARING  idnrk posnr menge meins
                                                      lgort postp.

  DATA lv_count  TYPE i.
  DATA lv_count1 TYPE i.
  DATA lv_count11 TYPE i.

  DESCRIBE TABLE lt_stpo1 LINES lv_count.
  DESCRIBE TABLE lt_stpo LINES lv_count11.
  DESCRIBE TABLE wd_comp_controller->gt_stpo LINES lv_count1.

**  IF lv_count EQ lv_count1." or lv_count1 eq lv_count11.
**
**
**    CALL METHOD lo_message_manager->report_error_message
**      EXPORTING
**        message_text = 'No changes made'.
**    EXIT.
**
**  ENDIF.


*  lv_gv_flag1 = lo_interfacecontroller->validation(
*  ).
*
*DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).x`

  lv_gv_flag1 = lo_interfacecontroller->validation_all( gv_app = wd_comp_controller->gv_appid ).

  "Un Commented by Abhi on 31/Oct/15.
  IF lv_gv_flag1 = 'X'.

*    wd_comp_controller->val_change_bapi( IMPORTING LV_ERR = lv_ERROR ). "SONAL.

    IF lv_error IS INITIAL. "SONAL.


      DATA lv_com_status    TYPE          boolean VALUE ' '.

      DATA l_api_controller TYPE REF TO   if_wd_controller.
      DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.

******** Standard method to display the Message **********************

      l_api_controller ?= wd_this->wd_get_api( ).

      CALL METHOD l_api_controller->get_message_manager
        RECEIVING
          message_manager = l_msg_manage.

      l_cmp_api        = wd_comp_controller->wd_get_api( ).
      l_window_manager = l_cmp_api->get_window_manager( ).

**************** Validate Coments ************************************

      wd_comp_controller->gv_m_comm->is_filled(
        IMPORTING
          ex_is_empty = lv_com_status ).


*    IF lv_com_status EQ 'X'. " Check for comment status
*
**     Display report message
*      CALL METHOD l_msg_manage->report_error_message
*        EXPORTING
*          message_text = 'Please enter comments'.
*
*    ELSE.

      INSERT `Do you want to Submit the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.

      l_popup = l_window_manager->create_popup_to_confirm(
      text  = l_text
      button_kind = if_wd_window=>co_buttons_yesno
      message_type = if_wd_window=>co_msg_type_information
      window_title = 'Submit:  Confirmation'
      window_position = if_wd_window=>co_center ).

      l_api = wd_this->wd_get_api( ).

      l_popup->subscribe_to_button_event(
      button = if_wd_window=>co_button_yes
      action_name = 'YES'
      action_view = l_api
      is_default_button = abap_true ).

      l_popup->subscribe_to_button_event(
      button = if_wd_window=>co_button_no
      action_name = 'NO'
      action_view = l_api
      is_default_button = abap_false ).

      l_popup->open( ).

    ENDIF.
  ENDIF.
  "*****************************************************************************
  "*****************************************************************************
  "*****************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
*
*  DATA lv_gv_flag1 TYPE wdy_boolean.
*  DATA LV_ERROR TYPE BOOLEAN." SONAL
**  lv_gv_flag1 = lo_interfacecontroller->validation(
**  ).
**
**DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
**lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).x`
*
*  lv_gv_flag1 = lo_interfacecontroller->validation_all( ).
*
*"Un Commented by Abhi on 31/Oct/15.
*  IF lv_gv_flag1 = 'X'.
*
**    wd_comp_controller->val_change_bapi( IMPORTING LV_ERR = lv_ERROR ). "SONAL.
*
*    IF LV_ERROR IS INITIAL. "SONAL.
*
*
*    DATA lv_com_status    TYPE          boolean VALUE ' '.
*
*    DATA l_api_controller TYPE REF TO   if_wd_controller.
*    DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.
*
********* Standard method to display the Message **********************
*
*    l_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD l_api_controller->get_message_manager
*      RECEIVING
*        message_manager = l_msg_manage.
*
*    l_cmp_api        = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
***************** Validate Coments ************************************
*
*    wd_comp_controller->gv_m_comm->is_filled(
*      IMPORTING
*        ex_is_empty = lv_com_status ).
*
*
**    IF lv_com_status EQ 'X'. " Check for comment status
**
***     Display report message
**      CALL METHOD l_msg_manage->report_error_message
**        EXPORTING
**          message_text = 'Please enter comments'.
**
**    ELSE.
*
*      INSERT `Do you want to Submit the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*      text  = l_text
*      button_kind = if_wd_window=>co_buttons_yesno
*      message_type = if_wd_window=>co_msg_type_information
*      window_title = 'Submit:  Confirmation'
*      window_position = if_wd_window=>co_center ).
*
*      l_api = wd_this->wd_get_api( ).
*
*      l_popup->subscribe_to_button_event(
*      button = if_wd_window=>co_button_yes
*      action_name = 'YES'
*      action_view = l_api
*      is_default_button = abap_true ).
*
*      l_popup->subscribe_to_button_event(
*      button = if_wd_window=>co_button_no
*      action_name = 'NO'
*      action_view = l_api
*      is_default_button = abap_false ).
*
*      l_popup->open( ).
*
*    ENDIF.
*  ENDIF.

ENDMETHOD.

METHOD onactionyes .
  DATA ln_mast          TYPE REF TO if_wd_context_node.
  DATA lv_werks         TYPE        werks.
  DATA lv_matnr         TYPE        matnr.
  DATA lv_stlan         TYPE        stlan.
  DATA lv_text          TYPE        string.

  DATA lt_mail_id                 TYPE /inowits/m_mail_id_tt.
  DATA lv_init_mail               TYPE string.
  DATA ls_mail_id                 LIKE LINE OF lt_mail_id.

  DATA lv_mat      TYPE char18.
  DATA lv_usage    TYPE string.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_trans         TYPE        /inowits/transid.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA ln_message       TYPE REF TO if_wd_context_node.

  DATA lv_id            TYPE /inowits/transid.
  DATA lv_app_id        TYPE /inowits/wf_app_id.
  DATA lv_username      TYPE string.
  DATA lv_obj_id        TYPE string.
  DATA lv_trans_com     TYPE string.
  DATA lv_gen_type      TYPE /inowits/wf_gen_type.
  DATA lv_gen_field     TYPE /inowits/wf_gen_field.
  DATA lv_gen_field2     TYPE /inowits/wf_gen_field2.

  DATA lt_mess          TYPE TABLE OF swr_messag.
  DATA ls_mess          TYPE          swr_messag.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

*  DATA lv_obj_id          TYPE string.

  DATA lv_workitem_text_init    TYPE string.

  DATA lv_comm TYPE string.
  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

  lo_cmp_usage =   wd_this->wd_cpuse_comment_object( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_comment_object( ).

  lo_interfacecontroller->read(
     IMPORTING
       comments =  lv_comm  ).

  ln_mast     = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  ln_message  = wd_context->get_child_node( name = wd_this->wdctx_message ).

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).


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

  DATA lv_stlal TYPE stlal.

  ln_mast->get_attribute(
    EXPORTING
      name = 'STLAL'
    IMPORTING
      value = lv_stlal ).

  SELECT SINGLE mtart FROM mara
                      INTO @DATA(lv_mtart)
                      WHERE matnr = @lv_matnr.
*****************Added By Abinash(25.07.2025)**********************
  DATA lv_extwg TYPE extwg.

  ln_mast->get_attribute(
    EXPORTING
      name = 'EXTWG'
    IMPORTING
      value = lv_extwg ).
  lv_gen_field2 = lv_extwg.
*****************Added By Abinash(25.07.2025)**********************
  lv_gen_type = lv_mtart .
**  lv_gen_field = lv_werks .
  lv_gen_field = lv_stlan .
  lv_mat      = lv_matnr.
  lv_usage    = lv_stlan.

  CALL METHOD /inowits/cl_wf=>start
    EXPORTING
      iv_app_id        = 'BX' "lv_app_id
      iv_gen_type      = lv_gen_type "'TEST'
      iv_gen_field     = lv_gen_field "'TEST'
      iv_gen_field2    = lv_gen_field2 "'TEST' "Uncommented By Abinash(25.07.2025)
      iv_trans_id      = lv_trans
      iv_workitem_text = lv_workitem_text_init
      iv_simulate      = 'X'
    IMPORTING
      et_message       = lt_mess.

  READ TABLE lt_mess
    TRANSPORTING NO FIELDS
    WITH KEY  msg_type = 'E'.

  IF sy-subrc NE 0.

    wd_comp_controller->submit_chg( ).

    MOVE wd_comp_controller->gv_trans TO lv_trans.

    MOVE lv_trans TO lv_id.

    SHIFT lv_id LEFT DELETING LEADING '0'.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.

    DATA lv_transc TYPE /inowits/transid.

    lv_transc = lv_trans.

    SHIFT lv_transc LEFT DELETING LEADING '0'.

    CONCATENATE 'BOM Change - Material' lv_mat ',Plant' lv_gen_field ', Usage'  lv_usage
    ', alternate' lv_stlal ':trans ID' lv_transc
    'is pending for reviewer'   "changed by vishali
    INTO lv_workitem_text_init  SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>start
      EXPORTING
        iv_app_id            = 'BX' "lv_app_id
        iv_gen_type          = lv_gen_type "'TEST'
        iv_gen_field         = lv_gen_field "'TEST'
        iv_gen_field2        = lv_gen_field2 "'TEST' "Uncommented By Abinash(25.07.2025)
        iv_trans_id          = lv_trans
        iv_workitem_text     = lv_workitem_text_init
        iv_simulate          = ' '
      IMPORTING
        ev_initiator_mail_id = lv_init_mail
        et_mail_id           = lt_mail_id.


    l_comp_usage = wd_this->wd_cpuse_attachment( ).
    IF l_comp_usage->has_active_component( ) IS INITIAL.
      l_comp_usage->create_component( ).
    ENDIF.

    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

    lv_obj_id = lv_trans.
*  wd_comp_controller->gv_user = sy-uname.
    lv_username = sy-uname."wd_comp_controller->gv_user.

***    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
***    iv_key = ' '
***    iv_object_id  = lv_obj_id
***    iv_username   = lv_username ).
***
***    wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
***                                      iv_object_id  = lv_obj_id
***                                      iv_username   = lv_username
***                                      iv_width = '800' ).
***
***
***    lv_trans_com = lv_trans.
***    wd_comp_controller->create_comm( lv_trans_com ).

*******************************************************************************************
    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
    obj_id    = lv_obj_id ).

    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
    iv_key        = ' '
    iv_object_id  = lv_obj_id
    iv_username   = lv_username ).

    wd_comp_controller->gv_m_attach->invalidate( ).
    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).

    lv_trans_com = lv_trans.
    wd_comp_controller->create_comm( lv_trans_com ).
*******************************************************************************************
**************Started By Abinash(11.02.2025)**************
    DATA lo_nd_stko TYPE REF TO if_wd_context_node.
    DATA lo_el_stko TYPE REF TO if_wd_context_element.
    DATA ls_stko TYPE wd_this->element_stko.
    DATA lv_stktx TYPE wd_this->element_stko-stktx.
    lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
    lo_el_stko = lo_nd_stko->get_element( ).
    lo_el_stko->get_attribute(
      EXPORTING
        name =  `STKTX`
      IMPORTING
        value = lv_stktx ).
**************Ended By Abinash(11.02.2025)**************

    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

    DATA ls_receivers TYPE /inowits/p_alert_agent.
    DATA ls_keyvalues TYPE /inowits/p_key_values.
    DATA lv_subject   TYPE string.
    DATA lv_msg       TYPE string.

    SHIFT ls_mast-matnr LEFT DELETING LEADING '0'.
    SHIFT lv_trans LEFT DELETING LEADING '0'.

    LOOP AT lt_mail_id INTO ls_mail_id.
      ls_receivers-reciever = ls_mail_id.
      APPEND ls_receivers TO lt_receivers.
      CLEAR : ls_mail_id,ls_mail_id.

    ENDLOOP.
    ls_receivers-reciever = lv_init_mail. "Initiator mail id
    APPEND ls_receivers TO lt_receivers.

    ls_keyvalues-object_key = 'LV_SUBJECT'.
*    CONCATENATE 'BOM Change - Material' ls_mast-matnr
*         ',Plant' ls_mast-werks ', Usage' ls_mast-stlan
*    INTO lv_subject  SEPARATED BY space.
    CONCATENATE 'BOM Change req with ref Trans ID: ' lv_trans
    INTO lv_subject  SEPARATED BY space.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    "added by vishali

    CONCATENATE 'BOM change request is raised with Transaction ID' lv_trans
    'is waiting for reviewer' INTO lv_msg  SEPARATED BY space.
    ls_keyvalues-object_key = 'LV_MSG'.
    ls_keyvalues-object_value = lv_msg.
    APPEND ls_keyvalues TO lt_keyvalues.


*    ls_keyvalues-object_key = 'LV_SUBJECT1'.
*    CONCATENATE ', alternate' ls_mast-stlal ': Trans ID' lv_trans
*    'is waiting for review'
*    INTO lv_subject  SEPARATED BY space.
*    ls_keyvalues-object_value = lv_subject.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
*    ls_keyvalues-object_key = 'LV_BODY1'.
*    ls_keyvalues-object_value = lv_subject.
*    APPEND ls_keyvalues TO lt_keyvalues.

    "ends
*******************Started By Abinash(11.02.2026)*********************
  ls_keyvalues-object_key = 'STKTX'.
  ls_keyvalues-object_value = lv_stktx.
  APPEND ls_keyvalues TO lt_keyvalues.
*******************Ended By Abinash(11.02.2026)************************
    ls_keyvalues-object_key = 'MATNR'.
    ls_keyvalues-object_value = ls_mast-matnr.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'WERKS'.
    ls_keyvalues-object_value = ls_mast-werks.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'STLAN'.
    ls_keyvalues-object_value = ls_mast-stlan.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'STLAL'.
    ls_keyvalues-object_value = ls_mast-stlal.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'COMMENTS'.
    ls_keyvalues-object_value = lv_comm.
    APPEND ls_keyvalues TO lt_keyvalues.

    CALL FUNCTION '/INOWITS/P_ALERT'
      EXPORTING
        iv_alert_template  = '/INOWITS/P_MDM_B'
*       IV_APP_NAME        =
        iv_subject         = 'Bill of Material Change'
*   IMPORTING
*       ES_RETURN          =
      TABLES
        it_reciever_detail = lt_receivers
        it_key_value       = lt_keyvalues.


    CONCATENATE `Your Request has been submitted Successfully and Transaction ID is` lv_trans
      INTO l_text1.

    INSERT l_text1 INTO TABLE l_text.

    CONCATENATE 'Bill of Material Change Request has been raised successfully.Reference Transcation ID is'
      lv_trans INTO lv_text SEPARATED BY space.

    ln_message->set_attribute(
      EXPORTING
        name = 'MSGTY'
        value = lv_text ).

    MOVE lv_trans TO wd_comp_controller->gv_trans.

    wd_this->fire_complete_plg( ).

  ELSE.

    LOOP AT lt_mess
      INTO ls_mess
     WHERE msg_type EQ 'E'.

      l_text1 = ls_mess-line.
      APPEND l_text1 TO l_text.

    ENDLOOP.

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



*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text
*  button_kind = if_wd_window=>co_buttons_ok
*  message_type = if_wd_window=>co_msg_type_question
*  window_title = 'Submit:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*  l_api = wd_this->wd_get_api( ).
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_ok
*  action_name = 'OK'
*  action_view = l_api
*  is_default_button = abap_true ).
*
*  l_popup->open( ).

  "****************************************************************************
  "****************************************************************************
  "****************************************************************************
*  DATA ln_mast          TYPE REF TO if_wd_context_node.
*  DATA lv_werks         TYPE        werks.
*  DATA lv_matnr         TYPE        matnr.
*  DATA lv_stlan         TYPE        stlan.
*  DATA lv_text          TYPE        string.
*
*  DATA lv_mat      TYPE string.
*  DATA lv_usage    TYPE string.
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_trans         TYPE        /inowits/transid.
*
*  DATA ln_message       TYPE REF TO if_wd_context_node.
*
*  DATA lv_id            TYPE /inowits/transid.
*  DATA lv_app_id        TYPE /inowits/wf_app_id.
*  DATA lv_username      TYPE string.
*  DATA lv_obj_id        TYPE string.
*  DATA lv_trans_com     TYPE string.
*  DATA lv_gen_type      TYPE /inowits/wf_gen_type.
*
*  DATA lt_mess          TYPE TABLE OF swr_messag.
*  DATA ls_mess          TYPE          swr_messag.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
**  DATA lv_obj_id          TYPE string.
*
*  DATA lv_workitem_text_init    TYPE string.
*
*
*  ln_mast     = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  ln_message  = wd_context->get_child_node( name = wd_this->wdctx_message ).
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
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
*
*
*  CALL METHOD /inowits/cl_wf=>start
*    EXPORTING
*      iv_app_id        = 'BX'"lv_app_id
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
*    wd_comp_controller->submit_chg( ).
*
*    MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*    MOVE lv_trans TO lv_id.
*
*    SHIFT lv_id LEFT DELETING LEADING '0'.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*      EXPORTING
*        input  = lv_mat
*      IMPORTING
*        output = lv_mat.
*
*    CONCATENATE 'BOM Change Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage'  lv_usage 'with reference to transcation ID' lv_trans
**    'is pending for Approval'
*    INTO lv_workitem_text_init  SEPARATED BY space.
*
*    CALL METHOD /inowits/cl_wf=>start
*      EXPORTING
*        iv_app_id        = 'BX'"lv_app_id
*        iv_gen_type      = lv_gen_type"'TEST'
*        iv_trans_id      = lv_trans
*        iv_workitem_text = lv_workitem_text_init
*        iv_simulate      = ' '.
*
*
*    l_comp_usage = wd_this->wd_cpuse_attachment( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*    lv_obj_id = lv_trans.
**  wd_comp_controller->gv_user = sy-uname.
*    lv_username = sy-uname."wd_comp_controller->gv_user.
*
****    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
****    iv_key = ' '
****    iv_object_id  = lv_obj_id
****    iv_username   = lv_username ).
****
****    wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
****                                      iv_object_id  = lv_obj_id
****                                      iv_username   = lv_username
****                                      iv_width = '800' ).
****
****
****    lv_trans_com = lv_trans.
****    wd_comp_controller->create_comm( lv_trans_com ).
*
********************************************************************************************
*    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*    obj_id    = lv_obj_id ).
*
*    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*    iv_key        = ' '
*    iv_object_id  = lv_obj_id
*    iv_username   = lv_username ).
*
*    wd_comp_controller->gv_m_attach->invalidate( ).
*    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
*    lv_trans_com = lv_trans.
*    wd_comp_controller->create_comm( lv_trans_com ).
********************************************************************************************
*
*
*    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*    DATA ls_receivers TYPE /inowits/p_alert_agent.
*    DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
**    ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
**    APPEND ls_receivers TO lt_receivers.
*
*
*    ls_keyvalues-object_key = 'TRANS_ID'.
*    ls_keyvalues-object_value = lv_trans.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
*
*    CALL FUNCTION '/INOWITS/P_ALERT'
*     EXPORTING
*       iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*       iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*     TABLES
*       it_reciever_detail       = lt_receivers
*       it_key_value             = lt_keyvalues.
*
*
*    CONCATENATE `Your Request has been submitted Successfully and Transaction ID is` lv_trans
*      INTO l_text1.
*
*    INSERT l_text1 INTO TABLE l_text.
*
*    CONCATENATE 'Bill of Material Change Request has been raised successfully.Reference Transcation ID is'
*      lv_trans INTO lv_text SEPARATED BY space.
*
*    ln_message->set_attribute(
*      EXPORTING
*        name = 'MSGTY'
*        value = lv_text ).
*
*    MOVE lv_trans TO wd_comp_controller->gv_trans.
*
*    wd_this->fire_complete_plg( ).
*
*  ELSE.
*
*    LOOP AT lt_mess
*      INTO ls_mess
*     WHERE msg_type EQ 'E'.
*
*      l_text1 = ls_mess-line.
*      APPEND l_text1 TO l_text.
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
*
*
*
**  l_popup = l_window_manager->create_popup_to_confirm(
**  text = l_text
**  button_kind = if_wd_window=>co_buttons_ok
**  message_type = if_wd_window=>co_msg_type_question
**  window_title = 'Submit:  Confirmation'
**  window_position = if_wd_window=>co_center ).
**
**  l_api = wd_this->wd_get_api( ).
**
**  l_popup->subscribe_to_button_event(
**  button = if_wd_window=>co_button_ok
**  action_name = 'OK'
**  action_view = l_api
**  is_default_button = abap_true ).
**
**  l_popup->open( ).

ENDMETHOD.

method ONACTIONYES_BACK .

*  added by vishali on 26/12/2017

   DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_nd_mast->invalidate( ).

  DATA lo_nd_text TYPE REF TO if_wd_context_node.
  lo_nd_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
  lo_nd_text->invalidate( ).

  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  lo_nd_stko->invalidate( ).

  DATA lo_nd_stpu TYPE REF TO if_wd_context_node.
  lo_nd_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  lo_nd_stpu->invalidate( ).

*  DATA lo_nd_drad TYPE REF TO if_wd_context_node.
*  lo_nd_drad = wd_context->get_child_node( name = wd_this->wdctx_drad ).
*  lo_nd_drad->invalidate( ).

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_stpo->invalidate( ).

  wd_this->fire_back_plg( ).

endmethod.

METHOD onactionyes_save .

  wd_comp_controller->submit_chg( ).

  UPDATE /inowits/m_trans
    SET status = '00'
  WHERE transid = wd_comp_controller->lv_transid.

  DATA ln_message       TYPE REF TO  if_wd_context_node.

  DATA lv_text          TYPE         string.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_trans         TYPE        /inowits/transid.

  MOVE wd_comp_controller->gv_trans TO lv_trans.


  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.


  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  lv_obj_id = lv_trans.
  DATA lv_username    TYPE          string.
*  wd_comp_controller->gv_user = sy-uname.
  lv_username = sy-uname."wd_comp_controller->gv_user.

  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
  iv_key = ' '
  iv_object_id  = lv_obj_id
  iv_username   = lv_username ).

  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = lv_obj_id
                                    iv_username   = lv_username
                                    iv_width = '800' ).

  DATA lv_trans_com TYPE string.

  lv_trans_com = lv_trans.
  wd_comp_controller->create_comm( lv_trans_com ).

  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

  DATA ls_receivers TYPE /inowits/p_alert_agent.
  DATA ls_keyvalues TYPE /inowits/p_key_values.


**  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
**  APPEND ls_receivers TO lt_receivers.


  ls_keyvalues-object_key = 'TRANS_ID'.
  ls_keyvalues-object_value = lv_trans.
  APPEND ls_keyvalues TO lt_keyvalues.


  CALL FUNCTION '/INOWITS/P_ALERT'
   EXPORTING
     iv_alert_template        = '/INOWITS/P_MDM_B'
*     IV_APP_NAME              =
     iv_subject               = 'Bill of Material Creation'
*   IMPORTING
*     ES_RETURN                =
   TABLES
     it_reciever_detail       = lt_receivers
     it_key_value             = lt_keyvalues.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  CONCATENATE `The Request has been Saved Successfully with Transaction ID :` lv_trans
    INTO l_text1.

  INSERT l_text1 INTO TABLE l_text.

  CONCATENATE 'Bill of Material Change Request has been Saved successfully.Reference Transcation ID is'
    lv_trans INTO lv_text SEPARATED BY space.

  ln_message->set_attribute(
    EXPORTING
      name = 'MSGTY'
      value = lv_text ).


  wd_this->fire_complete_plg( ).

*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text
*  button_kind = if_wd_window=>co_buttons_ok
*  message_type = if_wd_window=>co_msg_type_question
*  window_title = 'Save:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*  l_api = wd_this->wd_get_api( ).
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_ok
*  action_name = 'OK'
*  action_view = l_api
*  is_default_button = abap_true ).
*
*  l_popup->open( ).

ENDMETHOD.

endclass.
 