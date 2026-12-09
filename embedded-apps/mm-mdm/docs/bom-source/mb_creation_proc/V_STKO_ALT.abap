*=====================================================================*
* Intf.: if_v_stko_alt  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_STKO_ALT> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160659
*=====================================================================*
interface if_v_stko_alt.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_mat type string value `MAT`.
  types:
    begin of Element_mat,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      STLAN  type STLAN,
    end of Element_mat,  "#EC NEEDED
    Elements_mat type 
       standard table of Element_mat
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
    wdctx_stko_pre type string value `STKO_PRE`.
  types:
    begin of Element_stko_pre,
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
    end of Element_stko_pre,  "#EC NEEDED
    Elements_stko_pre type 
       standard table of Element_stko_pre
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
    wdctx_sts_flg type string value `STS_FLG`.
  types:
    begin of Element_sts_flg,
      FLAG  type WDY_BOOLEAN,
    end of Element_sts_flg,  "#EC NEEDED
    Elements_sts_flg type 
       standard table of Element_sts_flg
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

  methods Get_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_reference_itms_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8ii9vq95rp5gge6>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEALTERNATIVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREFERENCE_ITMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_search_Plg  ."#EC NEEDED
  methods Fire_cpy_initiator_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_STKO_ALT_Ctr
* Purp.: definitions for application defined methods of controller
*        V_STKO_ALT (VIEW)
* UDate: 20261208 160659
*=====================================================================*
class CL_V_STKO_ALT_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_STKO_ALT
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

  methods HANDLEALTERNATIVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREFERENCE_ITMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_STKO_ALT,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_STKO_ALT_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_STKO_ALT> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160659
*=====================================================================*
class CL_V_STKO_ALT_Ctr implementation.
 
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

METHOD wddoafteraction . "#EC NEEDED
*  IF wd_comp_controller->sts_flag = 'X'.
*    wd_comp_controller->c_window->close( ).
**    wd_this->fire_cpy_initiator_plg( ).
*
*  ELSE.
*
*    CLEAR :wd_comp_controller->sts_flag.
*
*  ENDIF.
ENDMETHOD.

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

method WDDOINIT . "#EC NEEDED
endmethod.

METHOD wddomodifyview . "#EC NEEDED
ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEALTERNATIVE . "#EC NEEDED
endmethod.

METHOD onactionback .

*  wd_comp_controller->gv_window->close( ).

  wd_this->fire_to_search_plg( ).
ENDMETHOD.

method ONACTIONHELP .

  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
  DATA l_appl TYPE REF TO if_wd_application.

  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
  l_appl = l_api_componentcontroller->get_application( ).

  l_appl->open_help_center( ).

endmethod.

METHOD onactionreference_itms .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_mat        TYPE REF TO if_wd_context_node.
  DATA le_mat        TYPE REF TO if_wd_context_element.
  DATA ls_mat        TYPE        wd_this->element_mat.

  DATA ln_stko       TYPE REF TO if_wd_context_node.
  DATA le_stko       TYPE REF TO if_wd_context_element.
  DATA ls_stko       TYPE        wd_this->element_stko_pre.
  DATA lt_stko       TYPE        wd_this->elements_stko_pre.
  DATA lt_stko1      TYPE TABLE OF  stko_api02.
  DATA ls_stko1      TYPE           stko_api02.

  DATA lt_stpo1       TYPE TABLE OF stpo_api02.
  DATA ls_stpo1       TYPE          stpo_api02.

  DATA ls_stpu1       TYPE          stpu_api01.
  DATA lt_stpu1       TYPE TABLE OF stpu_api01.

  DATA ln_stpo       TYPE REF TO if_wd_context_node.
  DATA le_stpo       TYPE REF TO if_wd_context_element.
  DATA ls_stpo       TYPE        wd_this->element_stpo.
  DATA lt_stpo       TYPE        wd_this->elements_stpo.

  DATA ln_stpu       TYPE REF TO if_wd_context_node.
  DATA le_stpu       TYPE REF TO if_wd_context_element.
  DATA ls_stpu       TYPE        wd_this->element_stpu.
  DATA lt_stpu       TYPE        wd_this->elements_stpu.

  DATA ln_mast       TYPE REF TO if_wd_context_node.
  DATA le_mast       TYPE REF TO if_wd_context_element.
  DATA ls_mast       TYPE        wd_this->element_mast.
  DATA lt_mast       TYPE        wd_this->elements_mast.

  DATA lv_stlal      TYPE        stlal.
* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko_pre ).
  le_stko = ln_stko->get_element( ).

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  le_stpu = ln_stpu->get_element( ).

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  ln_mat = wd_context->get_child_node( name = wd_this->wdctx_mat ).
  le_mat = ln_mat->get_element( ).

  IF le_stko IS NOT INITIAL.

    ln_stko->get_static_attributes_table(
      IMPORTING
        table = lt_stko ).

    ln_mat->get_static_attributes(
      IMPORTING
        static_attributes = ls_mat ).

    ln_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_stko ).

    CALL FUNCTION 'CSAP_MAT_BOM_READ'
      EXPORTING
        material    = ls_mat-matnr
        plant       = ls_mat-werks
        bom_usage   = ls_mat-stlan
        alternative = ls_stko-stlal
*       VALID_FROM  =
*       VALID_TO    =
*       CHANGE_NO   =
*       REVISION_LEVEL       =
*       FL_DOC_LINKS         =
*       FL_DMU_TMX  =
* IMPORTING
*       FL_WARNING  =
      TABLES
        t_stpo      = lt_stpo1
        t_stko      = lt_stko1
*       T_DEP_DATA  =
*       T_DEP_DESCR =
*       T_DEP_ORDER =
*       T_DEP_SOURCE         =
*       T_DEP_DOC   =
*       T_DOC_LINK  =
*       T_DMU_TMX   =
*       T_LTX_LINE  =
        t_stpu      = lt_stpu1
      EXCEPTIONS
        error       = 1
        OTHERS      = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.

    MOVE ls_mat-matnr TO ls_mast-matnr.
    MOVE ls_mat-werks TO ls_mast-werks.
    MOVE ls_mat-stlan TO ls_mast-stlan.

    IF ls_mat-matnr IS NOT INITIAL AND ls_mat-werks IS NOT INITIAL.

      SELECT SINGLE MAX( stlal )
          FROM mast
          INTO lv_stlal
         WHERE matnr = ls_mat-matnr
           AND werks = ls_mat-werks.

    ELSE.

      SELECT SINGLE MAX( stlal )
        FROM mast
        INTO lv_stlal
       WHERE matnr = ls_mat-matnr.

    ENDIF.

    IF lv_stlal IS NOT INITIAL.

      ADD 1 TO lv_stlal.
      MOVE lv_stlal TO ls_mast-stlal.

    ENDIF.


    LOOP AT lt_stpo1 INTO ls_stpo1.

      MOVE ls_stpo1-item_categ TO ls_stpo-postp.
      MOVE ls_stpo1-item_no TO ls_stpo-posnr.
      MOVE ls_stpo1-component TO ls_stpo-idnrk.
      MOVE ls_stpo1-comp_qty TO ls_stpo-menge.
      MOVE ls_stpo1-comp_unit TO ls_stpo-meins.
      MOVE ls_stpo1-fixed_qty TO ls_stpo-fmeng.
      MOVE ls_stpo1-item_text1 TO ls_stpo-potx1.
      MOVE ls_stpo1-item_text2 TO ls_stpo-potx2.
      MOVE ls_stpo1-sortstring TO ls_stpo-sortf.
      MOVE ls_stpo1-rel_cost TO ls_stpo-sanka.
      MOVE ls_stpo1-rel_engin TO ls_stpo-sanko.
      MOVE ls_stpo1-rel_pmaint TO ls_stpo-sanin.
      MOVE ls_stpo1-rel_prod TO ls_stpo-sanfe.
      MOVE ls_stpo1-rel_sales TO ls_stpo-rvrel.
      MOVE ls_stpo1-spare_part TO ls_stpo-erskz.
      MOVE ls_stpo1-mat_provis TO ls_stpo-beikz.
      MOVE ls_stpo1-bulk_mat TO ls_stpo-schgt.
      MOVE ls_stpo1-rec_allowd TO ls_stpo-rekrs.
      MOVE ls_stpo1-comp_scrap TO ls_stpo-ausch.
      MOVE ls_stpo1-op_scrap TO ls_stpo-avoau.
      MOVE ls_stpo1-op_net_ind TO ls_stpo-netau.
      MOVE ls_stpo1-distr_key TO ls_stpo-verti.
      MOVE ls_stpo1-expl_type TO ls_stpo-dspst.
      MOVE ls_stpo1-spproctype TO ls_stpo-itsob.
      MOVE ls_stpo1-supplyarea TO ls_stpo-prvbe.
      MOVE ls_stpo1-issue_loc TO ls_stpo-lgort.
      MOVE ls_stpo1-lead_time TO ls_stpo-nlfzt.
      MOVE ls_stpo1-op_lead_tm TO ls_stpo-nlfzv.
      MOVE ls_stpo1-op_lt_unit TO ls_stpo-nlfmv.
      MOVE ls_stpo1-co_product TO ls_stpo-kzkup.
      MOVE ls_stpo1-discon_grp TO ls_stpo-nfeag.
      MOVE ls_stpo1-follow_grp TO ls_stpo-nfgrp.
      MOVE ls_stpo1-ai_group TO ls_stpo-alpgr.
      MOVE ls_stpo1-ai_strateg TO ls_stpo-alpst.
      MOVE ls_stpo1-ai_prio TO ls_stpo-alprf.
      MOVE ls_stpo1-usage_prob TO ls_stpo-ewahr.
      MOVE ls_stpo1-refpoint TO ls_stpo-rfpnt.
      MOVE ls_stpo1-pm_assmbly TO ls_stpo-stkkz.
      MOVE ls_stpo1-cost_elem TO ls_stpo-sakto.
      MOVE ls_stpo1-deliv_time TO ls_stpo-lifzt.
      MOVE ls_stpo1-grp_time TO ls_stpo-webaz.
      MOVE ls_stpo1-mat_group TO ls_stpo-matkl.
      MOVE ls_stpo1-price TO ls_stpo-preis.
      MOVE ls_stpo1-price_unit TO ls_stpo-peinh.
      MOVE ls_stpo1-currency TO ls_stpo-waers.
      MOVE ls_stpo1-purch_grp TO ls_stpo-ekgrp.
      MOVE ls_stpo1-purch_org TO ls_stpo-ekorg.
      MOVE ls_stpo1-vendor TO ls_stpo-lifnr.
      MOVE ls_stpo1-vsi_no TO ls_stpo-roanz.
      MOVE ls_stpo1-vsi_qty TO ls_stpo-romen.
      MOVE ls_stpo1-vsi_size1 TO ls_stpo-roms1.
      MOVE ls_stpo1-vsi_size2 TO ls_stpo-roms2.
      MOVE ls_stpo1-vsi_size3 TO ls_stpo-roms3.
      MOVE ls_stpo1-vsi_szunit TO ls_stpo-romei.
      MOVE ls_stpo1-vsi_formul TO ls_stpo-rform.
      MOVE ls_stpo1-document TO ls_stpo-doknr.
      MOVE ls_stpo1-doc_type TO ls_stpo-dokar.
      MOVE ls_stpo1-doc_part TO ls_stpo-doktl.
      MOVE ls_stpo1-doc_vers TO ls_stpo-dokvr.
      MOVE ls_stpo1-class TO ls_stpo-class.
      MOVE ls_stpo1-class_type TO ls_stpo-klart.
      MOVE ls_stpo1-res_itm_ct TO ls_stpo-potpr.
      MOVE ls_stpo1-sel_cond TO ls_stpo-kzclb.
      MOVE ls_stpo1-reqd_comp TO ls_stpo-clobk.
      MOVE ls_stpo1-mult_selec TO ls_stpo-clmul.
      MOVE ls_stpo1-rel_hlconf TO ls_stpo-sanvs.
      MOVE ls_stpo1-cad_ind TO ls_stpo-cadpo.
      MOVE ls_stpo1-itm_ident TO ls_stpo-itmid.
      MOVE ls_stpo1-item_guid TO ls_stpo-guid.
      MOVE ls_stpo1-valid_from TO ls_stpo-datuv.
      MOVE ls_stpo1-change_no TO ls_stpo-aennr.
      MOVE ls_stpo1-identifier TO ls_stpo-ident.
*      MOVE ls_stpo1-cufactor TO ls_stpo-
      MOVE ls_stpo1-bom_no TO ls_stpo-stlnr.
      MOVE ls_stpo1-item_node TO ls_stpo-stlkn.
      MOVE ls_stpo1-item_count TO ls_stpo-stpoz.
      MOVE ls_stpo1-recursive TO ls_stpo-rekri.
      MOVE ls_stpo1-dep_link TO ls_stpo-knobj.
      MOVE ls_stpo1-ale_ind TO ls_stpo-alekz.
      MOVE ls_stpo1-valid_to TO ls_stpo-datub.
      MOVE ls_stpo1-chg_no_to TO ls_stpo-aenra.
      MOVE ls_stpo1-created_on TO ls_stpo-andat.
      MOVE ls_stpo1-created_by TO ls_stpo-annam.
      MOVE ls_stpo1-changed_on TO ls_stpo-aedat.
      MOVE ls_stpo1-changed_by TO ls_stpo-aenam.
*      MOVE ls_stpo1-bom_alt TO ls_stpo-stalt.
      MOVE ls_stpo1-fldelete TO ls_stpo-lkenz.
*      MOVE ls_stpo1-ktext TO ls_stpo-
*      MOVE ls_stpo1-mstae TO ls_stpo-mstae.
*      MOVE ls_stpo1-revision_level TO ls_stpo-revlv.

      APPEND ls_stpo TO lt_stpo.

    ENDLOOP.

    LOOP AT lt_stko1 INTO ls_stko1.

      MOVE ls_stko1-base_quan TO ls_stko-bmeng.
      MOVE ls_stko1-base_unit TO ls_stko-bmein.
      MOVE ls_stko1-bom_status TO ls_stko-stlst.
      MOVE ls_stko1-alt_text TO ls_stko-stktx.
      MOVE ls_stko1-laboratory TO ls_stko-labor.
      MOVE ls_stko1-delete_ind TO ls_stko-lkenz.
      MOVE ls_stko1-bom_text TO ls_stko-ztext.
*      MOVE ls_stko1-bom_group to ls_stko-
      MOVE ls_stko1-auth_group TO ls_stko-stlbe.
      MOVE ls_stko1-cad_ind TO ls_stko-cadkz.
      MOVE ls_stko1-id_guid TO ls_stko-guidx.
      MOVE ls_stko1-bom_no TO ls_stko-stlnr.
      MOVE ls_stko1-ale_ind TO ls_stko-alekz.
*     MOVE ls_stko1-valid_to to ls_stko-
*     MOVE ls_stko1-chg_no_to to ls_stko-
      MOVE ls_stko1-created_on TO ls_stko-andat.
      MOVE ls_stko1-created_by TO ls_stko-annam.
      MOVE ls_stko1-changed_on TO ls_stko-aedat.
      MOVE ls_stko1-changed_by TO ls_stko-aenam.
      MOVE ls_stko1-valid_from TO ls_stko-datuv.
*MOVE ls_stko1-chg_no to ls_stko-

    ENDLOOP.

    LOOP AT lt_stpu1 INTO ls_stpu1.

      IF ls_stpu1-pointer = '1'.
        MOVE '0010' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '2'.
        MOVE '0020' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '3'.
        MOVE '0030' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '4'.
        MOVE '0040' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '5'.
        MOVE '0050' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '6'.
        MOVE '0060' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '7'.
        MOVE '0070' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '8'.
        MOVE '0080' TO ls_stpu-item.

      ENDIF.
      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.

      APPEND ls_stpu TO lt_stpu.

    ENDLOOP.

    ln_mast->bind_structure( ls_mast ).

    IF lt_stpo IS NOT INITIAL.

      ln_stpo->bind_table( lt_stpo ).

    ENDIF.

    IF ls_stko IS NOT INITIAL.

      ln_stko->bind_structure( ls_stko ).

    ENDIF.

    IF lt_stpu IS NOT INITIAL.

      ln_stpu->bind_table( lt_stpu ).

    ENDIF.

*    wd_comp_controller->gv_window->close( ).

    wd_this->fire_cpy_initiator_plg( ).

  ELSE.

*     report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please select an item to proceed'.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_mat        TYPE REF TO if_wd_context_node.
*  DATA le_mat        TYPE REF TO if_wd_context_element.
*  DATA ls_mat        TYPE        wd_this->element_mat.
*
*  DATA ln_stko       TYPE REF TO if_wd_context_node.
*  DATA le_stko       TYPE REF TO if_wd_context_element.
*  DATA ls_stko       TYPE        wd_this->element_stko_pre.
*  DATA lt_stko       TYPE        wd_this->elements_stko_pre.
*  DATA lt_stko1      TYPE TABLE OF  stko_api02.
*  DATA ls_stko1      TYPE           stko_api02.
*
*  DATA lt_stpo1       TYPE TABLE OF stpo_api02.
*  DATA ls_stpo1       TYPE          stpo_api02.
*
*  DATA ls_stpu1       TYPE          stpu_api01.
*  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
*
*  DATA ln_stpo       TYPE REF TO if_wd_context_node.
*  DATA le_stpo       TYPE REF TO if_wd_context_element.
*  DATA ls_stpo       TYPE        wd_this->element_stpo.
*  DATA lt_stpo       TYPE        wd_this->elements_stpo.
*
*  DATA ln_stpu       TYPE REF TO if_wd_context_node.
*  DATA le_stpu       TYPE REF TO if_wd_context_element.
*  DATA ls_stpu       TYPE        wd_this->element_stpu.
*  DATA lt_stpu       TYPE        wd_this->elements_stpu.
*
*  DATA ln_mast       TYPE REF TO if_wd_context_node.
*  DATA le_mast       TYPE REF TO if_wd_context_element.
*  DATA ls_mast       TYPE        wd_this->element_mast.
*  DATA lt_mast       TYPE        wd_this->elements_mast.
*
*  DATA lv_stlal      TYPE        stlal.
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko_pre ).
*  le_stko = ln_stko->get_element( ).
*
*  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  le_stpo = ln_stpo->get_element( ).
*
*  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*  le_stpu = ln_stpu->get_element( ).
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_mat = wd_context->get_child_node( name = wd_this->wdctx_mat ).
*  le_mat = ln_mat->get_element( ).
*
*  IF le_stko IS NOT INITIAL.
*
*    ln_stko->get_static_attributes_table(
*      IMPORTING
*        table = lt_stko ).
*
*    ln_mat->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_mat ).
*
*    ln_stko->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_stko ).
*
*    CALL FUNCTION 'CSAP_MAT_BOM_READ'
*      EXPORTING
*        material             = ls_mat-matnr
*        plant                = ls_mat-werks
*        bom_usage            = ls_mat-stlan
*        alternative          = ls_stko-stlal
**   VALID_FROM           =
**   VALID_TO             =
**   CHANGE_NO            =
**   REVISION_LEVEL       =
**   FL_DOC_LINKS         =
**   FL_DMU_TMX           =
** IMPORTING
**   FL_WARNING           =
*   TABLES
*     t_stpo               = lt_stpo1
*     t_stko               = lt_stko1
**   T_DEP_DATA           =
**   T_DEP_DESCR          =
**   T_DEP_ORDER          =
**   T_DEP_SOURCE         =
**   T_DEP_DOC            =
**   T_DOC_LINK           =
**   T_DMU_TMX            =
**   T_LTX_LINE           =
*     t_stpu               = lt_stpu1
*   EXCEPTIONS
*     error                = 1
*     OTHERS               = 2
*              .
*    IF sy-subrc <> 0.
** Implement suitable error handling here
*    ENDIF.
*
*    MOVE ls_mat-matnr TO ls_mast-matnr.
*    MOVE ls_mat-werks TO ls_mast-werks.
*    MOVE ls_mat-stlan TO ls_mast-stlan.
*
*    IF ls_mat-matnr IS NOT INITIAL AND ls_mat-werks IS NOT INITIAL.
*
*      SELECT SINGLE MAX( stlal )
*          FROM mast
*          INTO lv_stlal
*         WHERE matnr = ls_mat-matnr
*           AND werks = ls_mat-werks.
*
*    ELSE.
*
*      SELECT SINGLE MAX( stlal )
*        FROM mast
*        INTO lv_stlal
*       WHERE matnr = ls_mat-matnr.
*
*    ENDIF.
*
*    IF lv_stlal IS NOT INITIAL.
*
*      ADD 1 TO lv_stlal.
*      MOVE lv_stlal TO ls_mast-stlal.
*
*    ENDIF.
*
*
*    LOOP AT lt_stpo1 INTO ls_stpo1.
*
*      MOVE ls_stpo1-item_categ TO ls_stpo-postp.
*      MOVE ls_stpo1-item_no TO ls_stpo-posnr.
*      MOVE ls_stpo1-component TO ls_stpo-idnrk.
*      MOVE ls_stpo1-comp_qty TO ls_stpo-menge.
*      MOVE ls_stpo1-comp_unit TO ls_stpo-meins.
*      MOVE ls_stpo1-fixed_qty TO ls_stpo-fmeng.
*      MOVE ls_stpo1-item_text1 TO ls_stpo-potx1.
*      MOVE ls_stpo1-item_text2 TO ls_stpo-potx2.
*      MOVE ls_stpo1-sortstring TO ls_stpo-sortf.
*      MOVE ls_stpo1-rel_cost TO ls_stpo-sanka.
*      MOVE ls_stpo1-rel_engin TO ls_stpo-sanko.
*      MOVE ls_stpo1-rel_pmaint TO ls_stpo-sanin.
*      MOVE ls_stpo1-rel_prod TO ls_stpo-sanfe.
*      MOVE ls_stpo1-rel_sales TO ls_stpo-rvrel.
*      MOVE ls_stpo1-spare_part TO ls_stpo-erskz.
*      MOVE ls_stpo1-mat_provis TO ls_stpo-beikz.
*      MOVE ls_stpo1-bulk_mat TO ls_stpo-schgt.
*      MOVE ls_stpo1-rec_allowd TO ls_stpo-rekrs.
*      MOVE ls_stpo1-comp_scrap TO ls_stpo-ausch.
*      MOVE ls_stpo1-op_scrap TO ls_stpo-avoau.
*      MOVE ls_stpo1-op_net_ind TO ls_stpo-netau.
*      MOVE ls_stpo1-distr_key TO ls_stpo-verti.
*      MOVE ls_stpo1-expl_type TO ls_stpo-dspst.
*      MOVE ls_stpo1-spproctype TO ls_stpo-itsob.
*      MOVE ls_stpo1-supplyarea TO ls_stpo-prvbe.
*      MOVE ls_stpo1-issue_loc TO ls_stpo-lgort.
*      MOVE ls_stpo1-lead_time TO ls_stpo-nlfzt.
*      MOVE ls_stpo1-op_lead_tm TO ls_stpo-nlfzv.
*      MOVE ls_stpo1-op_lt_unit TO ls_stpo-nlfmv.
*      MOVE ls_stpo1-co_product TO ls_stpo-kzkup.
*      MOVE ls_stpo1-discon_grp TO ls_stpo-nfeag.
*      MOVE ls_stpo1-follow_grp TO ls_stpo-nfgrp.
*      MOVE ls_stpo1-ai_group TO ls_stpo-alpgr.
*      MOVE ls_stpo1-ai_strateg TO ls_stpo-alpst.
*      MOVE ls_stpo1-ai_prio TO ls_stpo-alprf.
*      MOVE ls_stpo1-usage_prob TO ls_stpo-ewahr.
*      MOVE ls_stpo1-refpoint TO ls_stpo-rfpnt.
*      MOVE ls_stpo1-pm_assmbly TO ls_stpo-stkkz.
*      MOVE ls_stpo1-cost_elem TO ls_stpo-sakto.
*      MOVE ls_stpo1-deliv_time TO ls_stpo-lifzt.
*      MOVE ls_stpo1-grp_time TO ls_stpo-webaz.
*      MOVE ls_stpo1-mat_group TO ls_stpo-matkl.
*      MOVE ls_stpo1-price TO ls_stpo-preis.
*      MOVE ls_stpo1-price_unit TO ls_stpo-peinh.
*      MOVE ls_stpo1-currency TO ls_stpo-waers.
*      MOVE ls_stpo1-purch_grp TO ls_stpo-ekgrp.
*      MOVE ls_stpo1-purch_org TO ls_stpo-ekorg.
*      MOVE ls_stpo1-vendor TO ls_stpo-lifnr.
*      MOVE ls_stpo1-vsi_no TO ls_stpo-roanz.
*      MOVE ls_stpo1-vsi_qty TO ls_stpo-romen.
*      MOVE ls_stpo1-vsi_size1 TO ls_stpo-roms1.
*      MOVE ls_stpo1-vsi_size2 TO ls_stpo-roms2.
*      MOVE ls_stpo1-vsi_size3 TO ls_stpo-roms3.
*      MOVE ls_stpo1-vsi_szunit TO ls_stpo-romei.
*      MOVE ls_stpo1-vsi_formul TO ls_stpo-rform.
*      MOVE ls_stpo1-document TO ls_stpo-doknr.
*      MOVE ls_stpo1-doc_type TO ls_stpo-dokar.
*      MOVE ls_stpo1-doc_part TO ls_stpo-doktl.
*      MOVE ls_stpo1-doc_vers TO ls_stpo-dokvr.
*      MOVE ls_stpo1-class TO ls_stpo-class.
*      MOVE ls_stpo1-class_type TO ls_stpo-klart.
*      MOVE ls_stpo1-res_itm_ct TO ls_stpo-potpr.
*      MOVE ls_stpo1-sel_cond TO ls_stpo-kzclb.
*      MOVE ls_stpo1-reqd_comp TO ls_stpo-clobk.
*      MOVE ls_stpo1-mult_selec TO ls_stpo-clmul.
*      MOVE ls_stpo1-rel_hlconf TO ls_stpo-sanvs.
*      MOVE ls_stpo1-cad_ind TO ls_stpo-cadpo.
*      MOVE ls_stpo1-itm_ident TO ls_stpo-itmid.
*      MOVE ls_stpo1-item_guid TO ls_stpo-guid.
*      MOVE ls_stpo1-valid_from TO ls_stpo-datuv.
*      MOVE ls_stpo1-change_no TO ls_stpo-aennr.
*      MOVE ls_stpo1-identifier TO ls_stpo-ident.
**      MOVE ls_stpo1-cufactor TO ls_stpo-
*      MOVE ls_stpo1-bom_no TO ls_stpo-stlnr.
*      MOVE ls_stpo1-item_node TO ls_stpo-stlkn.
*      MOVE ls_stpo1-item_count TO ls_stpo-stpoz.
*      MOVE ls_stpo1-recursive TO ls_stpo-rekri.
*      MOVE ls_stpo1-dep_link TO ls_stpo-knobj.
*      MOVE ls_stpo1-ale_ind TO ls_stpo-alekz.
*      MOVE ls_stpo1-valid_to TO ls_stpo-datub.
*      MOVE ls_stpo1-chg_no_to TO ls_stpo-aenra.
*      MOVE ls_stpo1-created_on TO ls_stpo-andat.
*      MOVE ls_stpo1-created_by TO ls_stpo-annam.
*      MOVE ls_stpo1-changed_on TO ls_stpo-aedat.
*      MOVE ls_stpo1-changed_by TO ls_stpo-aenam.
**      MOVE ls_stpo1-bom_alt TO ls_stpo-stalt.
*      MOVE ls_stpo1-fldelete TO ls_stpo-lkenz.
**      MOVE ls_stpo1-ktext TO ls_stpo-
**      MOVE ls_stpo1-mstae TO ls_stpo-mstae.
**      MOVE ls_stpo1-revision_level TO ls_stpo-revlv.
*
*      APPEND ls_stpo TO lt_stpo.
*
*    ENDLOOP.
*
*    LOOP AT lt_stko1 INTO ls_stko1.
*
*      MOVE ls_stko1-base_quan TO ls_stko-bmeng.
*      MOVE ls_stko1-base_unit TO ls_stko-bmein.
*      MOVE ls_stko1-bom_status TO ls_stko-stlst.
*      MOVE ls_stko1-alt_text TO ls_stko-stktx.
*      MOVE ls_stko1-laboratory TO ls_stko-labor.
*      MOVE ls_stko1-delete_ind TO ls_stko-lkenz.
*      MOVE ls_stko1-bom_text TO ls_stko-ztext.
**      MOVE ls_stko1-bom_group to ls_stko-
*      MOVE ls_stko1-auth_group TO ls_stko-stlbe.
*      MOVE ls_stko1-cad_ind TO ls_stko-cadkz.
*      MOVE ls_stko1-id_guid TO ls_stko-guidx.
*      MOVE ls_stko1-bom_no TO ls_stko-stlnr.
*      MOVE ls_stko1-ale_ind TO ls_stko-alekz.
**     MOVE ls_stko1-valid_to to ls_stko-
**     MOVE ls_stko1-chg_no_to to ls_stko-
*      MOVE ls_stko1-created_on TO ls_stko-andat.
*      MOVE ls_stko1-created_by TO ls_stko-annam.
*      MOVE ls_stko1-changed_on TO ls_stko-aedat.
*      MOVE ls_stko1-changed_by TO ls_stko-aenam.
*      MOVE ls_stko1-valid_from TO ls_stko-datuv.
**MOVE ls_stko1-chg_no to ls_stko-
*
*    ENDLOOP.
*
*    LOOP AT lt_stpu1 INTO ls_stpu1.
*
*      IF ls_stpu1-pointer = '1'.
*        MOVE '0010' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '2'.
*        MOVE '0020' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '3'.
*        MOVE '0030' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '4'.
*        MOVE '0040' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '5'.
*        MOVE '0050' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '6'.
*        MOVE '0060' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '7'.
*        MOVE '0070' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '8'.
*        MOVE '0080' TO ls_stpu-item.
*
*      ENDIF.
*      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
*      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
*      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
*      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
*      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
*      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
*      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
*      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
*
*      APPEND ls_stpu TO lt_stpu.
*
*    ENDLOOP.
*
*    ln_mast->bind_structure( ls_mast ).
*
*    IF lt_stpo IS NOT INITIAL.
*
*      ln_stpo->bind_table( lt_stpo ).
*
*    ENDIF.
*
*    IF ls_stko IS NOT INITIAL.
*
*      ln_stko->bind_structure( ls_stko ).
*
*    ENDIF.
*
*    IF lt_stpu IS NOT INITIAL.
*
*      ln_stpu->bind_table( lt_stpu ).
*
*    ENDIF.
*
**    wd_comp_controller->gv_window->close( ).
*
*    wd_this->fire_cpy_initiator_plg( ).
*
*  ELSE.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'Please select an item to proceed'.
*
*  ENDIF.

ENDMETHOD.

endclass.
 