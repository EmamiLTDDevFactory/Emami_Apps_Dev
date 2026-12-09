*=====================================================================*
* Intf.: if_stpo_mlb  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <STPO_MLB> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161740
*=====================================================================*
interface if_stpo_mlb.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_bom_items type string value `BOM_ITEMS`.
  types:
    begin of Element_bom_items,
      ICON  type STRING,
      TRANSID  type /INOWITS/MLB_ALL-TRANSID,
      POSNR  type /INOWITS/MLB_ALL-POSNR,
      POSTP  type /INOWITS/MLB_ALL-POSTP,
      IDNRK  type /INOWITS/MLB_ALL-IDNRK,
      KTEXT  type /INOWITS/MLB_ALL-KTEXT,
      MENGE  type /INOWITS/MLB_ALL-MENGE,
      MEINS  type /INOWITS/MLB_ALL-MEINS,
      STLKZ  type /INOWITS/MLB_ALL-STLKZ,
      UPSKZ  type /INOWITS/MLB_ALL-UPSKZ,
      DATUV  type /INOWITS/MLB_ALL-DATUV,
      DATUB  type /INOWITS/MLB_ALL-DATUB,
      DUMPS  type /INOWITS/MLB_ALL-DUMPS,
      SORTF  type /INOWITS/MLB_ALL-SORTF,
      IDENT  type /INOWITS/MLB_ALL-IDENT,
      AENRA  type /INOWITS/MLB_ALL-AENRA,
      ALPGR  type /INOWITS/MLB_ALL-ALPGR,
      FMENG  type /INOWITS/MLB_ALL-FMENG,
      LTXPO  type /INOWITS/MLB_ALL-LTXPO,
      DOKNR  type /INOWITS/MLB_ALL-DOKNR,
      DOKAR  type /INOWITS/MLB_ALL-DOKAR,
      DOKTL  type /INOWITS/MLB_ALL-DOKTL,
      DOKVR  type /INOWITS/MLB_ALL-DOKVR,
      OBTSP  type /INOWITS/MLB_ALL-OBTSP,
      OLD_COMP  type MATNR,
    end of Element_bom_items,  "#EC NEEDED
    Elements_bom_items type 
       standard table of Element_bom_items
       with default key. "#EC NEEDED
  constants:
    wdctx_bom_stack type string value `BOM_STACK`.
  types:
    begin of Element_bom_stack,
      MATNR  type MATNR,
    end of Element_bom_stack,  "#EC NEEDED
    Elements_bom_stack type 
       standard table of Element_bom_stack
       with default key. "#EC NEEDED
  constants:
    wdctx_itm_txt type string value `ITM_TXT`.
  types:
    begin of Element_itm_txt,
      TEXT  type STRING,
    end of Element_itm_txt,  "#EC NEEDED
    Elements_itm_txt type 
       standard table of Element_itm_txt
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_road_map type string value `ROAD_MAP`.
  types:
    begin of Element_road_map,
      DESC  type STRING,
      ENABLE  type WDY_BOOLEAN,
      NAME  type STRING,
      TEXT_DIRECTION  type WDUI_TEXT_DIRECTION,
      TOOLTIP  type STRING,
      TYPE  type WDUI_ROAD_MAP_STEP_TYPE,
      VISIBLE  type WDY_BOOLEAN,
    end of Element_road_map,  "#EC NEEDED
    Elements_road_map type 
       standard table of Element_road_map
       with default key. "#EC NEEDED
  constants:
    wdctx_road_map_step type string value `ROAD_MAP_STEP`.
  types:
    begin of Element_road_map_step,
      STEP  type STRING,
    end of Element_road_map_step,  "#EC NEEDED
    Elements_road_map_step type 
       standard table of Element_road_map_step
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
    wdctx_visible_item type string value `VISIBLE_ITEM`.
  types:
    begin of Element_visible_item,
      VISI_SUB_ITEM  type WDY_BOOLEAN,
    end of Element_visible_item,  "#EC NEEDED
    Elements_visible_item type 
       standard table of Element_visible_item
       with default key. "#EC NEEDED
  methods ADD_MATNR
    importing
      FIRST_TIME  type Boolean optional
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods BOM_STACK_CHANGE
    importing
      IV_NEW_MATNR  type Matnr 
      IV_OLD_MATNR  type Matnr   ."#EC NEEDED
  methods COPY_DISP_TO_BUFFER  ."#EC NEEDED
  methods COPY_MLB_TO_STPO  ."#EC NEEDED
  methods CREATE_SUB_ITEM
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods DESC_OLD
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods DISP_CHILD_NODES
    importing
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods DISP_STACK  ."#EC NEEDED
  methods MAKE_TABLE_EDITABLE  ."#EC NEEDED
  methods OPEN_CS03
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods READ_TOP_STACK
    exporting
      EV_MATNR  type Matnr  ."#EC NEEDED
  methods SAVE_IN_GT  ."#EC NEEDED
  methods VALIDATE_ICAT_QTY  ."#EC NEEDED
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

  methods Get_create_child_bom_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_delete_line_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_icat_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_icat_t_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_item_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_on_desc_click_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_roadmap_select_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_save_items_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_set_data_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_delete_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006nzkgrk1f2j7408lcyoxach>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_PRE_INIT
    importing
      IV_MATNR  type Matnr optional
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_CHILD_BOM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDELETE_LINE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_T
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONON_DESC_CLICK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONROADMAP_SELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE_ITEMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_DELETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_confirmation_Plg  ."#EC NEEDED
  methods Fire_to_pre_init_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    GT_BOM  type /inowits/mlb_All_Tt.
  data: 
    GV_MATNR_TOP  type Matnr.
  data: 
    GV_VAL_ERR  type Boolean.
endinterface.
*=====================================================================*
* Class: CL_STPO_MLB_Ctr
* Purp.: definitions for application defined methods of controller
*        STPO_MLB (VIEW)
* UDate: 20261208 161740
*=====================================================================*
class CL_STPO_MLB_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_STPO_MLB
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
  methods ADD_MATNR
    importing
      FIRST_TIME  type Boolean optional
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods BOM_STACK_CHANGE
    importing
      IV_NEW_MATNR  type Matnr 
      IV_OLD_MATNR  type Matnr   ."#EC NEEDED
  methods COPY_DISP_TO_BUFFER  ."#EC NEEDED
  methods COPY_MLB_TO_STPO  ."#EC NEEDED
  methods CREATE_SUB_ITEM
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods DESC_OLD
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods DISP_CHILD_NODES
    importing
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods DISP_STACK  ."#EC NEEDED
  methods MAKE_TABLE_EDITABLE  ."#EC NEEDED
  methods OPEN_CS03
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods READ_TOP_STACK
    exporting
      EV_MATNR  type Matnr  ."#EC NEEDED
  methods SAVE_IN_GT  ."#EC NEEDED
  methods VALIDATE_ICAT_QTY  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_PRE_INIT
    importing
      IV_MATNR  type Matnr optional
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_CHILD_BOM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDELETE_LINE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_T
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONON_DESC_CLICK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONROADMAP_SELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE_ITEMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_DELETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_STPO_MLB,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_STPO_MLB_Ctr 
* Purp.: explicit definitions derived from application coding
*        <STPO_MLB> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161740
*=====================================================================*
class CL_STPO_MLB_Ctr implementation.
 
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

METHOD wddobeforeaction .

  DATA lo_api_controller TYPE REF TO if_wd_view_controller.
  DATA lo_action         TYPE REF TO if_wd_action.

  lo_api_controller = wd_this->wd_get_api( ).
  lo_action = lo_api_controller->get_current_action( ).

  IF lo_action IS BOUND.
    IF lo_action->name eq 'ON_DESC_CLICK'
      or lo_action->name eq 'SUBMIT'
      or lo_action->name eq 'ROADMAP_SELECT' "Added on 30/Sep/15.
      or lo_action->name eq 'ITEM'. "Added on 07/Oct/15.
      wd_comp_controller->validate_mlb( IMPORTING ev_error = wd_this->gv_val_err ).
      wd_comp_controller->validate_mlb_icat( IMPORTING ev_error = wd_this->gv_val_err ).

      IF wd_this->gv_val_err IS INITIAL.
        wd_comp_controller->copy_disp_to_buffer( ).
      ENDIF.

    ENDIF.
  ENDIF.
*  wd_comp_controller->validate( IMPORTING ev_error = wd_this->gv_val_err ).
*
*  IF wd_this->gv_val_err IS INITIAL.
*    wd_comp_controller->copy_disp_to_buffer( ).
*  ENDIF.
ENDMETHOD.

method WDDOEXIT . "#EC NEEDED
endmethod.

METHOD wddoinit .
  DATA: lv_matnr TYPE matnr.
  DATA: lo_nd_mast TYPE REF TO if_wd_context_node.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_nd_mast->get_attribute(
  EXPORTING
    name = 'MATNR'
    IMPORTING
      VALUE = lv_matnr ).

  wd_this->make_table_editable( ).


  "Added by ABhi on 5/Oct/15.
  wd_this->add_matnr(
  iv_matnr =          Lv_matnr                " matnr
  first_time =         abap_true               " boolean
  ).
  "End

  wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
  wd_this->disp_child_nodes( lv_matnr ).


ENDMETHOD.

METHOD wddomodifyview.

  IF first_time EQ abap_true.

    wd_comp_controller->gs_view_readonly-view = 'STPO_MLB'.
    wd_comp_controller->gs_view_readonly-view_ref = view.
    APPEND wd_comp_controller->gs_view_readonly TO
    wd_comp_controller->gt_view_readonly.

  ENDIF.

  IF first_time EQ abap_true.

      DATA lo_nd_mast TYPE REF TO if_wd_context_node.

      DATA lo_el_mast TYPE REF TO if_wd_context_element.
      DATA ls_mast TYPE wd_this->element_mast.

      lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

      lo_el_mast = lo_nd_mast->get_element( ).

      lo_el_mast->get_static_attributes(
        IMPORTING
          static_attributes = ls_mast ).



    IF ls_mast-transid IS NOT INITIAL.

      wd_this->add_matnr(
      EXPORTING "iv_matnr = wd_comp_controller->gv_matnr_top
        first_time = 'X' ).

      wd_this->disp_child_nodes( iv_matnr = ls_mast-matnr ).
    ENDIF.

  ENDIF.
*  wd_comp_controller->validate( IMPORTING ev_error = wd_this->gv_val_err ).
*
*  IF wd_this->gv_val_err IS INITIAL.
*    wd_comp_controller->copy_disp_to_buffer( ).
*  ENDIF.
ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD add_matnr . "#EC NEEDED
*  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.
*
*  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
*  DATA ls_bom_stack TYPE wd_this->element_bom_stack.
*
*  DATA ls_bom_temp TYPE LINE OF /inowits/mlb_all_tt.
*
*  DATA lo_nd_road_map TYPE REF TO if_wd_context_node.
*  DATA lt_road_map TYPE wd_this->elements_road_map.
*  DATA ls_road_map TYPE wd_this->element_road_map.
*  DATA lv_maktx TYPE maktx.
*  DATA LV_MATNR_TRUN TYPE STRING.
*
*  DATA: ls_bom_item TYPE /inowits/mlb_search_res_st.
*  lo_nd_road_map = wd_context->get_child_node(
*  name = wd_this->wdctx_road_map ).
*
*
*  lo_nd_bom_stack = wd_context->get_child_node(
*    name = wd_this->wdctx_bom_stack ).
*
*  CALL METHOD lo_nd_bom_stack->get_static_attributes_table
*    IMPORTING
*      table = lt_bom_stack.
*
*  IF iv_matnr IS NOT INITIAL.
*    ls_bom_stack-matnr = iv_matnr.
*    APPEND ls_bom_stack TO lt_bom_stack.
*  ENDIF.
*
*  DELETE ADJACENT DUPLICATES FROM lt_bom_stack.
*
*  lo_nd_bom_stack->bind_table(
*  new_items = lt_bom_stack
*  set_initial_elements = abap_true ).
*  "Get
*
*
*  DATA lo_nd_bom_header TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_bom_header TYPE REF TO if_wd_context_element.
*  DATA ls_bom_header TYPE wd_this->element_mast.
*
*  lo_nd_bom_header = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*
*  lo_el_bom_header = lo_nd_bom_header->get_element( ).
*
**     get all declared attributes
*  lo_el_bom_header->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_bom_header ).
*
*  IF first_time IS NOT INITIAL.
*    SELECT SINGLE maktx
*    FROM makt
*    INTO lv_maktx
*    WHERE matnr = ls_bom_header-matnr.
*
*MOVE ls_bom_header-matnr TO LV_MATNR_TRUN.
**SHIFT LV_MATNR_TRUN LEFT DELETING LEADING '0'.
*    ls_road_map-desc = LV_MATNR_TRUN.
*    ls_road_map-enable = abap_true.
*    ls_road_map-name = lv_maktx(15).
*    ls_road_map-text_direction = 'inherit'.
*    ls_road_map-tooltip = lv_maktx.
*    ls_road_map-type = 'STANDARD'.
*    ls_road_map-visible = abap_true.
*
*    APPEND ls_road_map TO lt_road_map.
*  ELSE.
*
*    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*    DATA lt_bom_items TYPE wd_this->elements_bom_items.
*    DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*    lo_nd_bom_items = wd_context->get_child_node(
*    name = wd_this->wdctx_bom_items ).
*
*    lo_nd_bom_items->get_static_attributes_table(
*    IMPORTING table = lt_bom_items ).
*
*    DELETE lt_bom_items WHERE idnrk IS INITIAL.
*
*    LOOP AT lt_bom_stack INTO ls_bom_stack.
*      IF sy-tabix EQ 1.
*        SELECT SINGLE maktx
*          FROM makt
*          INTO ls_bom_items-ktext
*          WHERE matnr = ls_bom_stack-matnr.
*      ENDIF.
*
*      READ TABLE lt_bom_items
*      INTO ls_bom_items
*      WITH KEY idnrk = ls_bom_stack-matnr.
*      IF sy-subrc EQ 4.
*        READ TABLE wd_comp_controller->gt_bom_ztable
*        INTO ls_bom_temp WITH KEY
*        idnrk = ls_bom_stack-matnr.
*        IF sy-subrc EQ 0.
*          ls_bom_items-ktext = ls_bom_temp-ktext.
*        ENDIF.
*      ENDIF.
*      MOVE ls_bom_stack-matnr TO LV_MATNR_TRUN.
**      SHIFT LV_MATNR_TRUN LEFT DELETING LEADING '0'.
*      ls_road_map-desc = LV_MATNR_TRUN.
*      ls_road_map-enable = abap_true.
*      ls_road_map-name = ls_bom_items-ktext(15).
*      ls_road_map-text_direction = 'inherit'.
*      ls_road_map-tooltip = ls_bom_items-ktext.
*      ls_road_map-type = 'STANDARD'.
*      ls_road_map-visible = abap_true.
*      APPEND ls_road_map TO lt_road_map.
*      CLEAR ls_bom_items.
*    ENDLOOP.
*  ENDIF.
*  lo_nd_road_map->bind_table(
*    new_items = lt_road_map
*    set_initial_elements = abap_true ).
ENDMETHOD.

method BOM_STACK_CHANGE .
     DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

     DATA lt_bom_stack TYPE wd_this->elements_bom_stack.

     FIELD-SYMBOLS <fs_stk> TYPE wd_this->element_bom_stack.
     lo_nd_bom_stack = wd_context->get_child_node(
     name = wd_this->wdctx_bom_stack ).

     lo_nd_bom_stack->get_static_attributes_table(
     IMPORTING table = lt_bom_stack ).

     READ TABLE lt_bom_stack ASSIGNING <fs_stk>
     WITH KEY matnr = iv_old_matnr.
     IF <fs_stk> IS ASSIGNED.
       <fs_stk>-matnr = iv_new_matnr.
     ENDIF.

     lo_nd_bom_stack->bind_table( EXPORTING new_items = lt_bom_stack ).
     wd_this->add_matnr( ).
endmethod.

method COPY_DISP_TO_BUFFER . "#EC NEEDED
*  DATA: ln_stpo TYPE REF TO if_wd_context_node,
*        lt_stpo TYPE wd_this->elements_stpo,
*        ls_stpo TYPE wd_this->element_stpo.
*
*  DATA ls_bom_ztable TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*  ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
**    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
*  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
*  DELETE lt_stpo WHERE idnrk IS INITIAL.
*
*  LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_ztable.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_bom_ztable-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
*
*  ln_stpo->bind_table( EXPORTING new_items = lt_stpo ).
endmethod.

method COPY_MLB_TO_STPO . "#EC NEEDED
*    DATA: ln_stpo TYPE REF TO if_wd_context_node,
*        lt_stpo TYPE wd_this->elements_stpo,
*        ls_stpo TYPE wd_this->element_stpo.
*
*  DATA ls_bom_ztable TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*  ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
**    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
*  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
**  wd_comp_controller->copy_disp_to_buffer( ).
*
*  LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_ztable.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_bom_ztable-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
*
**    DELETE lt_stpo WHERE postp IS INITIAL AND idnrk IS INITIAL AND ktext IS INITIAL. "Temp
*
*  ln_stpo->bind_table( EXPORTING new_items = lt_stpo ).
endmethod.

method CREATE_SUB_ITEM . "#EC NEEDED
*  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.
*
*  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
*  DATA ls_bom_stack TYPE wd_this->element_bom_stack.
*
*    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*    DATA lt_bom_items TYPE wd_this->elements_bom_items.
*    DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
*
*  DATA ls_bom_item_temp TYPE LINE OF /inowits/mlb_all_tt.
*  DATA : lv_last_ind TYPE int4.
*
*  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).
*
*  lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).
*
*  DESCRIBE TABLE lt_bom_items LINES lv_last_ind.
*
*  READ TABLE lt_bom_stack INTO ls_bom_stack
*  INDEX lv_last_ind.
*
*  IF sy-subrc eq 0.
*    LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_item_temp
*      WHERE head_id = ls_bom_stack-matnr.
*      MOVE-CORRESPONDING ls_bom_item_temp to ls_bom_items.
*      append ls_bom_items to lt_bom_items.
*    ENDLOOP.
*  ENDIF.
*
*      lo_nd_bom_items->bind_table(
*    new_items = lt_bom_items
*    set_initial_elements = abap_true ).


endmethod.

method DESC_OLD .

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.

  DATA lv_postp TYPE       postp.
  DATA lv_maktx TYPE       string.

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).

  IF zwdevent IS NOT INITIAL.

    le_stpo = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  ELSE.

    le_stpo = ln_stpo->get_element( ).

  ENDIF.


  IF le_stpo IS NOT INITIAL.

    le_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

    IF ls_stpo-idnrk IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpo-idnrk
        IMPORTING
          output = ls_stpo-idnrk.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
       WHERE matnr EQ ls_stpo-idnrk
         AND spras EQ 'EN'.

      IF lv_maktx IS NOT INITIAL.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'KTEXT'
            value = lv_maktx ).

        "Added by Abhi on 6/Oct/15.
        DATA lv_postp_temp TYPE postp.
        le_stpo->get_attribute(
        EXPORTING
          name = 'POSTP'
          IMPORTING
            VALUE = lv_postp_temp ).

        IF lv_postp_temp IS INITIAL.
          le_stpo->Set_attribute(
        EXPORTING
          name = 'POSTP'
            VALUE = 'L' ).
        ENDIF.
        "End

      ELSE.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please provide the correct component'
            element        = le_stpo
            attribute_name = 'IDNRK'.

      ENDIF.

    ENDIF.

    IF ls_stpo-postp IS NOT INITIAL.

      SELECT SINGLE postp
        FROM t418
        INTO lv_postp
       WHERE postp EQ ls_stpo-postp.

      IF lv_postp IS INITIAL.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please porvide the correct Item category'
            element        = le_stpo
            attribute_name = 'POSTP'.

      ENDIF.

    ENDIF.

  ENDIF.
endmethod.

METHOD disp_child_nodes . "#EC NEEDED
*  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*  DATA lt_bom_items TYPE wd_this->elements_bom_items.
*  DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*  FIELD-SYMBOLS <fs_bom_items> TYPE wd_this->element_bom_items.
*
*
*  DATA: lv_item_id TYPE int4.
*  DATA: lv_count   TYPE int4.
*  DATA: lv_posnr   TYPE posnr.
*
*  DATA ls_bom_items_temp TYPE LINE OF /inowits/mlb_all_tt.
*
*  lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
*
*  READ TABLE wd_comp_controller->gt_bom_ztable INTO ls_bom_items_temp
*  WITH KEY head_id = iv_matnr.
*  IF sy-subrc EQ 0.
**      lv_item_id = ls_bom_items_temp-item_id.
*    LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_items_temp
*      WHERE head_id = iv_matnr.
*      MOVE-CORRESPONDING ls_bom_items_temp TO ls_bom_items.
*      ls_bom_items-old_comp = ls_bom_items-idnrk.
*      APPEND ls_bom_items TO lt_bom_items.
*    ENDLOOP.
*  ENDIF.
*
*
*"    CLEAR lt_bom_items.
*    DESCRIBE TABLE lt_bom_items LINES lv_count.
*
**    lv_count = lv_count - 1.
*    DO 10 TIMES.
*      CLEAR ls_bom_items.
*
*      lv_posnr = lv_count * 10.
*       CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input         = lv_posnr
*     IMPORTING
*       OUTPUT        = ls_bom_items-posnr
*              .
*      APPEND ls_bom_items to lt_bom_items.
*      add 1 to lv_count.
*    ENDDO.
*
*    LOOP AT lt_bom_items ASSIGNING <fs_bom_items>.
*      SHIFT <fs_bom_items>-idnrk LEFT DELETING LEADING '0'.
*    ENDLOOP.
*
*    lo_nd_bom_items->bind_table(
*    EXPORTING new_items = lt_bom_items ).
*
*    wd_comp_controller->set_status( ).

ENDMETHOD.

method DISP_STACK .
    DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

    DATA lt_bom_stack TYPE wd_this->elements_bom_stack.

    lo_nd_bom_stack = wd_context->get_child_node(
    name = wd_this->wdctx_bom_stack ).

    lo_nd_bom_stack->get_static_attributes_table(
    IMPORTING table = lt_bom_stack ).

    lo_nd_bom_stack->bind_table(
    new_items = lt_bom_stack
    set_initial_elements = abap_true ).

endmethod.

METHOD make_table_editable .
*  if wd_comp_controller->gv_app ne 'MLD'.
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
  DATA lv_posnr TYPE SPOSN.
  DATA lt_bom_items TYPE wd_this->elements_bom_items.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  lo_nd_bom_items = wd_context->get_child_node(
  name = wd_this->wdctx_bom_items ).

  DO 10 TIMES.
    CLEAR ls_bom_items.
*    lv_posnr = sy-tabix * 10.
    lv_posnr = sy-index * 10.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input         = lv_posnr
     IMPORTING
       OUTPUT        = ls_bom_items-posnr
              .
*    move lv_posnr to ls_bom_items-posnr.
    APPEND ls_bom_items to lt_bom_items.
  ENDDO.

  lo_nd_bom_items->bind_table(
  new_items = lt_bom_items
  set_initial_elements = abap_true ).
*ENDIF.
ENDMETHOD.

METHOD open_cs03 .
  DATA lv_url            TYPE string.
  DATA lv_werks          TYPE /inowits/mb_mast-werks.
  DATA lv_matnr          TYPE matnr.
  DATA lv_stlan          TYPE stlan.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_transid        TYPE /inowits/transid.

  DATA lv_out_host       TYPE string.
  DATA lv_out_port       TYPE string.
  DATA lv_out_protocol   TYPE string.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  lo_api_controller ?= wd_this->wd_get_api( ).
  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

**** Validation for User ID *****

  IF sy-uname IS NOT INITIAL.

    DATA lv_ustyp TYPE xuustyp.

    SELECT SINGLE ustyp FROM usr02 INTO lv_ustyp WHERE bname EQ sy-uname.

    IF lv_ustyp IS NOT INITIAL AND lv_ustyp NE 'A'.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'You are not authorized to perform this action'.


    ELSE.

**** End of Code by Reny ****

      CALL METHOD cl_wd_utilities=>construct_wd_url
        EXPORTING
          application_name = 'XK03'
        IMPORTING
          out_host         = lv_out_host
          out_port         = lv_out_port
          out_protocol     = lv_out_protocol.

* RC29N-MATNR

***CC=> Customer Creation,CE => Extension,CX=> Customer Change, CB=> Customer Block , CU=> Customer Unblock  **********


*      CONCATENATE lv_out_protocol'://' lv_out_host ':' lv_out_port '/sap/bc/gui/sap/its/webgui/?&~transaction=*CS03%RC29N-MATNR='
*      iv_matnr ';DYNP_OKCODE=/00'
*      INTO lv_url.

        SELECT SINGLE werks stlan FROM mast INTO (lv_werks,lv_stlan) WHERE matnr = iv_matnr.

        CONCATENATE lv_out_protocol '://' lv_out_host ':' lv_out_port '/sap/bc/gui/sap/its/webgui/?&~transaction=*CS03%20RC29N-MATNR='
        iv_matnr ';RC29N-WERKS=' lv_werks ';RC29N-STLAN=' lv_stlan '&~NOHEADEROKCODE=1&~OKCODE=ENT1'
        INTO lv_url.

      IF lv_url IS NOT INITIAL.

        lo_window_manager->create_external_window(
        EXPORTING
          url    = lv_url
          RECEIVING
          window = lo_window ).


        lo_window->open( ).

      ENDIF.
    ENDIF.
  ENDIF.

ENDMETHOD.

method READ_TOP_STACK .
    DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

    DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
    DATA ls_bom_stack TYPE wd_this->element_bom_stack.
    DATA ls_top_index TYPE int4.

*   navigate from <CONTEXT> to <BOM_STACK> via lead selection
    lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).


    lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).

    DESCRIBE TABLE lt_bom_stack LINES ls_top_index.

    READ TABLE lt_bom_stack INTO ls_bom_stack INDEX ls_top_index.

    ev_matnr = ls_bom_stack-matnr.

endmethod.

method SAVE_IN_GT . "#EC NEEDED
*    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*    DATA lt_bom_items TYPE wd_this->elements_bom_items.
*    DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*    DATA ls_bom_items_temp TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
*
*    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).
*
*    LOOP AT lt_bom_items INTO ls_bom_items.
*      READ TABLE wd_comp_controller->gt_bom_ztable INTO ls_bom_items_temp
*      WITH KEY ident = ls_bom_items-ident head_id = ls_bom_items-head_id.
*      IF sy-subrc eq 4.
*        MOVE-CORRESPONDING ls_bom_items to ls_bom_items_temp.
*        APPEND ls_bom_items_temp to wd_comp_controller->gt_bom_ztable.
*      ENDIF.
*    ENDLOOP.

endmethod.

method VALIDATE_ICAT_QTY . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_PRE_INIT .
  wd_this->add_matnr(
    iv_matnr =          iv_matnr                " matnr
   first_time =         abap_true               " boolean
  ).

endmethod.

method HANDLEFROM_SEARCH . "#EC NEEDED
endmethod.

METHOD onactioncreate_child_bom .
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  IF wd_this->gv_val_err IS INITIAL.

    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
    lo_el_bom_items = lo_nd_bom_items->get_element( ) .
*    lo_nd_bom_items->get_lead_selection( RECEIVING element = lo_el_bom_items ).

    lo_el_bom_items->get_static_attributes(
      IMPORTING
        static_attributes = ls_bom_items ).


    wd_this->add_matnr(
      iv_matnr =    ls_bom_items-idnrk ).

    wd_this->disp_child_nodes(
    iv_matnr = ls_bom_items-idnrk ).

*      wd_comp_controller->save_new_data_to_gt(
*      iv_matnr = ls_bom_items-idnrk
*      ).
  ENDIF.

ENDMETHOD.

METHOD onactiondelete_line .

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.
*   get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  lo_api_controller ?= wd_this->wd_get_api( ).


  lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).

*   get element via lead selection
  lo_el_bom_items = lo_nd_bom_items->get_lead_selection( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  IF lo_el_bom_items IS INITIAL.


    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = ' Please select any Component '.

  ELSE.

*   get all declared attributes
    lo_el_bom_items->get_static_attributes(
      IMPORTING
        static_attributes = ls_bom_items ).

    READ TABLE wd_comp_controller->gt_bom_ztable
    TRANSPORTING NO FIELDS WITH KEY head_id = ls_bom_items-idnrk.

    IF sy-subrc NE 0.

      l_cmp_api = wd_comp_controller->wd_get_api( ).
      l_window_manager = l_cmp_api->get_window_manager( ).


      INSERT `Are you sure to delete ` INTO TABLE l_text.


      l_popup = l_window_manager->create_popup_to_confirm(
      text = l_text
      button_kind = if_wd_window=>co_buttons_yesno
      message_type = if_wd_window=>co_msg_type_information
      window_title = 'Submit:  Confirmation'
      window_position = if_wd_window=>co_center ).


      l_api = wd_this->wd_get_api( ).
      l_popup->subscribe_to_button_event(
      button = if_wd_window=>co_button_yes
      action_name = 'YES_DELETE'
      action_view = l_api
      is_default_button = abap_true ).


      l_popup->subscribe_to_button_event(
      button = if_wd_window=>co_button_no
      action_name = 'NO'
      action_view = l_api
      is_default_button = abap_false ).

      l_popup->open( ).
    ELSE.
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = ' Please delete child components first '
          show_as_popup = abap_true.

    ENDIF.
  ENDIF.
ENDMETHOD.

METHOD onactionicat .

  DATA: lr_element TYPE REF TO if_wd_context_element,
        ls_sel_bom TYPE wd_this->element_bom_items.
    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
    DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

    DATA lt_bom_items TYPE wd_this->elements_bom_items.

    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).


  lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  wd_this->copy_mlb_to_stpo( ).

  lr_element->get_static_attributes(
  IMPORTING static_attributes = ls_sel_bom ).

  READ TABLE lt_bom_items TRANSPORTING NO FIELDS
  WITH KEY posnr = ls_sel_bom-posnr.
  IF sy-subrc eq 0.
    lo_nd_bom_items->set_lead_selection_index( EXPORTING index = sy-tabix ).
    lo_nd_stpo->set_lead_selection_index( EXPORTING index = sy-tabix ).
  ENDIF.

  IF ls_sel_bom-postp = 'T'.
    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_view_controller TYPE REF TO if_wd_view_controller.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.

    lo_view_controller ?= wd_this->wd_get_api( ).

    lo_api_component  = wd_comp_controller->wd_get_api( ).
    lo_window_manager = lo_api_component->get_window_manager( ).
    lo_window         = lo_window_manager->create_window(
                       window_name            = 'W_ICAT_T'
                       title                  = 'Create Material BOM: Item : Status/long text'
                       close_in_any_case      = abap_true
                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                       close_button           = abap_true
                       button_kind            = if_wd_window=>co_buttons_ok
                       message_type           = if_wd_window=>co_msg_type_none
                       default_button         = if_wd_window=>co_button_ok
                       ).

     lo_window->subscribe_to_button_event(
    button = if_wd_window=>co_button_ok
    action_name = 'ICAT_T'
    action_view = lo_view_controller
    is_default_button = abap_true ).

    lo_window->open( ).

  ENDIF.
  wd_comp_controller->validate_mlb( ).
  wd_comp_controller->validate_mlb_icat( ).
ENDMETHOD.

METHOD onactionicat_t .

  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.

  DATA lt_bom_items TYPE wd_this->elements_bom_items.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
  lo_el_bom_items = lo_nd_bom_items->get_element( ).

  IF lo_el_bom_items IS NOT INITIAL.
    lo_el_bom_items->get_static_attributes( IMPORTING static_attributes = ls_bom_items ).
  ENDIF.

  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
  lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).

  add 10 to ls_bom_items-posnr.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
    EXPORTING
      input         = ls_bom_items-posnr
   IMPORTING
     OUTPUT        = ls_bom_items-posnr.

  IF ls_bom_items IS NOT INITIAL.
    READ TABLE lt_stpo INTO ls_stpo WITH KEY posnr = ls_bom_items-posnr.
    IF sy-subrc EQ 0.
      lo_el_bom_items->set_attribute( EXPORTING name = 'KTEXT' value = ls_stpo-potx1 ).
    ENDIF.

  ENDIF.



ENDMETHOD.

  METHOD onactionitem. "#EC NEEDED
*
*    DATA ln_stpo          TYPE REF TO if_wd_context_node.
*    DATA le_stpo          TYPE REF TO if_wd_context_element.
*    DATA ls_stpo          TYPE        wd_this->element_stpo.
*    DATA lt_stpo          TYPE        wd_this->elements_stpo.
*    DATA lt_stpo1         TYPE        wd_this->elements_stpo.
*
*    "Added by Abhi on 6/Oct/15.
*    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*    DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
*
*    DATA lt_bom_items TYPE wd_this->elements_bom_items.
*    DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*    DATA ln_stpu          TYPE REF TO if_wd_context_node.
*    DATA le_stpu          TYPE REF TO if_wd_context_element.
*    DATA ls_stpu          TYPE        wd_this->element_stpu.
*    DATA lt_stpu          TYPE        wd_this->elements_stpu.
*
*    DATA ln_itm_txt       TYPE REF TO if_wd_context_node.
*    DATA le_itm_txt       TYPE REF TO if_wd_context_element.
*    DATA ls_itm_txt       TYPE        wd_this->element_itm_txt.
*
*    DATA ln_visible_item  TYPE REF TO if_wd_context_node.
*    DATA ls_st_stpu TYPE /inowits/mb_stpu_st.
*
*    DATA lv_text    TYPE string.
*    DATA lv_lines   TYPE i.
*    DATA lv_item1   TYPE uposz.
*    DATA lv_flag1   TYPE boolean.
*    DATA lv_stlkn   TYPE stlkn.
*
*    DATA LS_BOM_ZTABLE TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*
**        get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
*    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
*    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).
*
*    ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
*    ln_stpu         = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*    ln_itm_txt      = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
*    ln_visible_item = wd_context->get_child_node( name = wd_this->wdctx_visible_item ).
*
*    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
*    le_itm_txt = ln_itm_txt->get_element( ).
*
*    ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
*    DELETE LT_STPO WHERE idnrk IS INITIAL.
*
*    LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_ztable.
*      READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = LS_BOM_ZTABLE-idnrk.
*      IF SY-subrc EQ 0.
*        MOVE-CORRESPONDING LS_BOM_ZTABLE to ls_stpo.
*        MODIFY lt_stpo FROM LS_STPO INDEX SY-tabix.
*        ELSE.
*           MOVE-CORRESPONDING LS_BOM_ZTABLE to ls_stpo.
*          APPEND ls_stpo to lt_stpo.
*      ENDIF.
*    ENDLOOP.
*
*    ln_stpo->bind_table( EXPORTING new_items = lt_stpo ).
*
*    lo_el_bom_items = lo_nd_bom_items->get_lead_selection( ).
*
*      lo_el_bom_items->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_bom_items ).
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input         = ls_bom_items-idnrk
*       IMPORTING
*         OUTPUT        = ls_bom_items-idnrk.
*
*      READ TABLE lt_stpo TRANSPORTING NO FIELDS WITH KEY idnrk = ls_bom_items-idnrk.
*      IF SY-subrc EQ 0.
*        ln_stpo->set_lead_selection_index( EXPORTING index = SY-tabix ).
*      ENDIF.
*
**    lv_flag1 = wd_comp_controller->validation( zwdevent = wdevent ). "Comm
*
*    IF wd_comp_controller->gv_initial NE 'X'.
*
*
*
**      le_stpo->get_static_attributes(
**        IMPORTING
**          static_attributes = ls_stpo ).
*
*      IF ls_bom_items-postp NE 'D'
*       AND ls_bom_items-postp NE 'T'.
*
*        LOOP AT wd_comp_controller->lt_stpu
*          INTO ls_st_stpu
*         WHERE stlkn EQ ls_stpo-itmid.
*
*          MOVE-CORRESPONDING ls_st_stpu TO ls_stpu.
*
*          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*            EXPORTING
*              input  = ls_stpu-uposz
*            IMPORTING
*              output = ls_stpu-uposz.
*
*          ls_stpu-read_item = abap_true.
*
*          APPEND ls_stpu TO lt_stpu.
*
*        ENDLOOP.
*
*        SORT lt_stpu ASCENDING BY uposz.
*
*        DESCRIBE TABLE lt_stpu LINES lv_lines.
*
*        READ TABLE lt_stpu
*          INTO ls_stpu
*         INDEX lv_lines.
*
*        lv_item1 = ls_stpu-uposz.
*
*
*
*
*
*        CLEAR ls_stpu.
**
*        DO 10 TIMES.
*
*          lv_item1 = lv_item1 + 1.
*
**      IF lv_lines LT sy-index.
*
*          ls_stpu-uposz     = lv_item1.
*          ls_stpu-item      = ls_stpo-item.
*          ls_stpu-read_item = abap_false.
*          ls_stpu-stlkn     = ls_stpo-itmid."lv_stlkn.
*
*          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*            EXPORTING
*              input  = ls_stpu-uposz
*            IMPORTING
*              output = ls_stpu-uposz.
*
*          APPEND ls_stpu TO lt_stpu.
*
*          CLEAR ls_stpu.
*
*
*        ENDDO.
*
*        ln_stpu->bind_table( lt_stpu ).
*
*        ln_visible_item->set_attribute(
*          EXPORTING
*            name  = 'VISI_SUB_ITEM'
*            value = abap_true ).
*
*      ELSE.
*
*        ln_visible_item->set_attribute(
*          EXPORTING
*            name  = 'VISI_SUB_ITEM'
*            value = abap_false ).
*
*      ENDIF.
*
**    CLEAR lt_stpu1.
*
*      IF lo_el_bom_items IS NOT INITIAL.
*
*
*        DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*        DATA lo_api_component  TYPE REF TO if_wd_component.
*        DATA lo_window         TYPE REF TO if_wd_window.
*
*        lo_api_component  = wd_comp_controller->wd_get_api( ).
*        lo_window_manager = lo_api_component->get_window_manager( ).
*        lo_window         = lo_window_manager->create_window(
*                           window_name            = 'W_ITEM'
**                    title                  =
**                    close_in_any_case      = abap_true
*                           message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                           close_button           = abap_false
*                           button_kind            = if_wd_window=>co_buttons_none
*                           message_type           = if_wd_window=>co_msg_type_none
*                           default_button         = if_wd_window=>co_button_none
*                           ).
*
*        lo_window->open( ).
*
*        wd_comp_controller->lv_win_item = lo_window.
*
*      ENDIF.
*
*    ENDIF.
*
*
  ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

METHOD onactionon_desc_click .
  DATA: lr_element TYPE REF TO if_wd_context_element,
        ls_sel_bom TYPE wd_this->element_bom_items.

  IF wd_this->gv_val_err IS INITIAL.

    lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

    lr_element->get_static_attributes(
    IMPORTING static_attributes = ls_sel_bom ).

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input         = ls_sel_bom-idnrk
     IMPORTING
       OUTPUT        = ls_sel_bom-idnrk.

    READ TABLE wd_comp_controller->gt_matnr
    TRANSPORTING NO FIELDS WITH KEY matnr = ls_sel_bom-idnrk.

    IF sy-subrc EQ 4 .

*      IF wd_comp_controller->gv_app EQ 'MLC' OR
*        wd_comp_controller->gv_app EQ 'MLB'.
        wd_this->add_matnr( iv_matnr = ls_sel_bom-idnrk ).
        wd_this->disp_child_nodes( iv_matnr = ls_sel_bom-idnrk ).
*    ENDIF.

*    IF sy-subrc EQ 0 .
      ELSE.

*        IF wd_comp_controller->gv_app EQ 'MLD'.
          wd_this->add_matnr( iv_matnr = ls_sel_bom-idnrk ).
          wd_this->disp_child_nodes( iv_matnr = ls_sel_bom-idnrk ).
*        ENDIF.

*        IF wd_comp_controller->gv_app EQ 'MLC' OR wd_comp_controller->gv_app EQ 'MLB'.
          wd_this->open_cs03( iv_matnr = ls_sel_bom-idnrk ).
*        ENDIF.
      ENDIF.
    ENDIF.
  ENDMETHOD.

METHOD onactionroadmap_select .

  DATA lo_nd_road_map TYPE REF TO if_wd_context_node.
  DATA lo_el_road_map TYPE REF TO if_wd_context_element.

  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.
  DATA lv_count   TYPE int4.


  DATA lt_road_map TYPE wd_this->elements_road_map.
  DATA ls_road_map TYPE wd_this->element_road_map.

  DATA: lr_element TYPE REF TO if_wd_context_element.
  DATA lv_matnr TYPE matnr. " For Casting.

  DATA lo_nd_road_map_step TYPE REF TO if_wd_context_node.

  DATA lo_el_road_map_step TYPE REF TO if_wd_context_element.
  DATA ls_road_map_step TYPE wd_this->element_road_map_step.

  IF wd_this->gv_val_err IS INITIAL.

    lo_nd_road_map_step = wd_context->get_child_node(
    name = wd_this->wdctx_road_map_step ).

    lo_el_road_map_step = lo_nd_road_map_step->get_element( ).

    lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

    lr_element->get_static_attributes(
    IMPORTING static_attributes = ls_road_map ).

*  lo_el_road_map_step->set_attribute(
*   name = 'STEP' value = 'MLT_ROAD_MAP_CP' ).

    MOVE ls_road_map-desc TO lv_matnr.


    "Delete Road Map items.

    lo_nd_bom_stack = wd_context->get_child_node(
      name = wd_this->wdctx_bom_stack ).

    lo_nd_bom_stack->get_static_attributes_table(
    IMPORTING table = lt_bom_stack ).

    READ TABLE lt_bom_stack INTO ls_bom_stack
    WITH KEY matnr = lv_matnr.

    IF sy-subrc EQ 0.
      MOVE sy-tabix TO lv_count.
      LOOP AT lt_bom_stack INTO ls_bom_stack.
        IF sy-tabix GT lv_count.
          DELETE lt_bom_stack INDEX sy-tabix.
        ENDIF.
      ENDLOOP.
    ENDIF.

    lo_nd_bom_stack->bind_table(
    new_items = lt_bom_stack
    set_initial_elements = abap_true ).

    wd_this->add_matnr( ).

    wd_this->disp_child_nodes( iv_matnr = lv_matnr ).
  ENDIF.
ENDMETHOD.

method ONACTIONSAVE_ITEMS .

  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.
  DATA lv_stk_lvl TYPE int4.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.

  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).

  lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).

  DESCRIBE TABLE lt_bom_stack LINES lv_stk_lvl.

  READ TABLE lt_bom_stack INTO ls_bom_stack INDEX lv_stk_lvl.
  IF sy-subrc eq 0.
    " Creating Child Item for Sub Item
    wd_comp_controller->save_new_data_to_gt( iv_matnr = ls_bom_stack-matnr ).
  ENDIF.


endmethod.

METHOD onactionset_data .
  " Set Modified Flag
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lt_bom_items TYPE wd_this->elements_bom_items.
  DATA ls_bom_items TYPE wd_this->element_bom_items.
  FIELD-SYMBOLS <fs_bom_items> TYPE wd_this->element_bom_items.

  DATA lv_err TYPE boolean.
  DATA lv_matnr TYPE matnr.

  DATA: lr_element TYPE REF TO if_wd_context_element,
        ls_sel_bom TYPE wd_this->element_bom_items.


  lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  lo_nd_bom_items = wd_context->get_child_node(
  name = wd_this->wdctx_bom_items ).

  lr_element->get_static_attributes(
  IMPORTING static_attributes = ls_sel_bom ).

  IF ls_sel_bom-ktext IS NOT INITIAL.

    lo_nd_bom_items->get_static_attributes_table(
    IMPORTING table = lt_bom_items ).

    "Added on 7/Oct/15.
    LOOP AT lt_bom_items ASSIGNING <fs_bom_items>.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input         = <fs_bom_items>-idnrk
       IMPORTING
         OUTPUT        = <fs_bom_items>-idnrk
                .
    ENDLOOP.

    " Check weather the material data alrdy exist

*    READ TABLE lt_bom_items INTO ls_bom_items
*      WITH KEY old_comp = ls_sel_bom-old_comp.

    READ TABLE lt_bom_items INTO ls_bom_items
    WITH KEY idnrk = ls_sel_bom-old_comp.

    IF sy-subrc EQ 0.
      "User has not modified component Number (Matnr )field
*      IF ls_bom_items-idnrk eq ls_bom_items-old_comp AND
*        ls_bom_items-meins EQ ls_sel_bom-meins
*        AND ls_bom_items-menge EQ ls_sel_bom-menge. 16/jUNE

      "User as not modified any field so no need to save
    ELSE.
*        User as modified some field.
      "Commented on 16/Nov/15.
*      wd_comp_controller->modify_buffer(
*        EXPORTING io_element =    lr_element
*          iv_old_matnr = ls_sel_bom-old_comp
*          IMPORTING ev_errors = lv_err
*      ).

    ENDIF. " 16/JUNE

  ELSE.
*  wd_comp_controller->comp_modified_flag( EXPORTING ls_sel_bom = ls_sel_bom ).
    wd_comp_controller->set_mat_details( ).
    wd_this->read_top_stack( IMPORTING ev_matnr =  lv_matnr ).
    wd_comp_controller->save_new_data_to_gt( iv_matnr = lv_matnr ).

  ENDIF.

  wd_comp_controller->set_status( ).
ENDMETHOD.

METHOD onactionyes_delete .
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  FIELD-SYMBOLS <fs_bom_items> TYPE wd_this->element_bom_items.
  DATA lt_bom_items TYPE wd_this->elements_bom_items.
  DATA lv_error TYPE boolean.
  DATA lv_count TYPE int4.
  DATA lv_posnr TYPE posnr.

  lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).

  lo_nd_bom_items->get_lead_selection( RECEIVING element = lo_el_bom_items ).

  IF lo_el_bom_items IS NOT INITIAL.
    lo_el_bom_items->get_static_attributes(
    IMPORTING
      static_attributes = ls_bom_items ).

    "Added on 9/Oct/15.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input         = ls_bom_items-idnrk
     IMPORTING
       OUTPUT        = ls_bom_items-idnrk
              .
    "End

    wd_comp_controller->delete_buffer(
    EXPORTING
      iv_matnr = ls_bom_items-idnrk
    IMPORTING
      ev_error = lv_error ).

    IF lv_error IS INITIAL.
      lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).

      DELETE lt_bom_items WHERE  idnrk IS INITIAL.
       "Added on 9/Oct/15.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input         = ls_bom_items-idnrk
     IMPORTING
       OUTPUT        = ls_bom_items-idnrk
              .
    "End
      DELETE lt_bom_items WHERE idnrk EQ ls_bom_items-idnrk.

      DESCRIBE TABLE lt_bom_items LINES lv_count.
      DO 10 TIMES.
        CLEAR ls_bom_items.
        lv_posnr = lv_count * 10.
        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = lv_posnr
          IMPORTING
            output = ls_bom_items-posnr.
        APPEND ls_bom_items TO lt_bom_items.
      ENDDO.
      lo_nd_bom_items->bind_table( EXPORTING new_items = lt_bom_items ).
    ENDIF.
  ELSE.

  ENDIF.



ENDMETHOD.

endclass.
 