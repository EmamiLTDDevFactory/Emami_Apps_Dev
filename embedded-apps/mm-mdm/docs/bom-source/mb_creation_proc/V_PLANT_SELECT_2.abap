*=====================================================================*
* Intf.: if_v_plant_select_2  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_PLANT_SELECT_2> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160705
*=====================================================================*
interface if_v_plant_select_2.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_assi_plant type string value `ASSI_PLANT`.
  types:
    begin of Element_assi_plant,
      WERKS  type WERKS_D,
      WTEXT  type WTEXT,
    end of Element_assi_plant,  "#EC NEEDED
    Elements_assi_plant type 
       standard table of Element_assi_plant
       with default key. "#EC NEEDED
  constants:
    wdctx_curr_assi type string value `CURR_ASSI`.
  types:
    begin of Element_curr_assi,
      AUSKZ  type AUSKZ,
      STLAL  type STLAL,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      LOSVN  type LOSVN,
      LOSBS  type LOSBS,
      CSLTY  type CSLTY,
    end of Element_curr_assi,  "#EC NEEDED
    Elements_curr_assi type 
       standard table of Element_curr_assi
       with default key. "#EC NEEDED
  constants:
    wdctx_curr_bom type string value `CURR_BOM`.
  types:
    begin of Element_curr_bom,
      STLNR  type STNUM,
      STLAN  type STLAN,
      BOM_TEXT  type STZU-ZTEXT,
      ANTXT  type ANTXT,
    end of Element_curr_bom,  "#EC NEEDED
    Elements_curr_bom type 
       standard table of Element_curr_bom
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_plant_item_visible type string value `PLANT_ITEM_VISIBLE`.
  types:
    begin of Element_plant_item_visible,
      ALTERNATIVE  type BOOLEAN,
    end of Element_plant_item_visible,  "#EC NEEDED
    Elements_plant_item_visible type 
       standard table of Element_plant_item_visible
       with default key. "#EC NEEDED
  constants:
    wdctx_plt_stko type string value `PLT_STKO`.
  types:
    begin of Element_plt_stko,
      STLNR  type /INOWITS/MB_STKO-STLNR,
      STLAL  type /INOWITS/MB_STKO-STLAL,
      LOEKZ  type /INOWITS/MB_STKO-LOEKZ,
      BMENG  type /INOWITS/MB_STKO-BMENG,
      STKTX  type /INOWITS/MB_STKO-STKTX,
      AUSKZ  type /INOWITS/MB_STKO-AUSKZ,
      CELL_DESIGN  type WDUI_TABLE_CELL_DESIGN,
    end of Element_plt_stko,  "#EC NEEDED
    Elements_plt_stko type 
       standard table of Element_plt_stko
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
  methods GET_ITEM_DATA  ."#EC NEEDED
  methods VALIDATE  ."#EC NEEDED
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

  methods Get_assign_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_details_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_enter_size_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_new_assignment_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_resend_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_submit_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8iiain9beet8cnx>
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

  methods HANDLEFROM_PLANT_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_STEP1
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONASSIGN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDETAILS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER_SIZE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNEW_ASSIGNMENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONRESEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_complete_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_PLANT_SELECT_2_Ctr
* Purp.: definitions for application defined methods of controller
*        V_PLANT_SELECT_2 (VIEW)
* UDate: 20261208 160705
*=====================================================================*
class CL_V_PLANT_SELECT_2_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_PLANT_SELECT_2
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
  methods GET_ITEM_DATA  ."#EC NEEDED
  methods VALIDATE  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_PLANT_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_STEP1
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONASSIGN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDETAILS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER_SIZE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNEW_ASSIGNMENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONRESEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_PLANT_SELECT_2,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_PLANT_SELECT_2_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_PLANT_SELECT_2> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160705
*=====================================================================*
class CL_V_PLANT_SELECT_2_Ctr implementation.
 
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
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).

  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP_CP' ).

**************** Read Coments based on Object ID *********************
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
  DATA lv_trans       TYPE string.
  DATA lv_obj_id      TYPE string.
  DATA lv_username    TYPE string.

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

*  wd_comp_controller->gv_user = sy-uname.
  lv_username = sy-uname."wd_comp_controller->gv_user.

  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = ''"lv_obj_id
                                    iv_username   = lv_username
                                    iv_width      = '800' ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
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
***************** Read Coments based on Object ID *********************
*  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
*  DATA lv_trans       TYPE string.
*  DATA lv_obj_id      TYPE string.
*  DATA lv_username    TYPE string.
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
*  l_comp_usage = wd_this->wd_cpuse_attachment( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
**  wd_comp_controller->gv_user = sy-uname.
*  lv_username = sy-uname."wd_comp_controller->gv_user.
*
*  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*                                    iv_object_id  = ''"lv_obj_id
*                                    iv_username   = lv_username
*                                    iv_width      = '800' ).



ENDMETHOD.

method WDDOMODIFYVIEW . "#EC NEEDED
endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD get_item_data .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA lo_nd_plt_stko TYPE REF TO if_wd_context_node.
  DATA lo_el_plt_stko TYPE REF TO if_wd_context_element.
  DATA ls_plt_stko TYPE wd_this->element_plt_stko.

  lo_nd_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
  lo_el_plt_stko = lo_nd_plt_stko->get_element( ).

  IF ls_plt_stko IS NOT INITIAL.

    lo_el_plt_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_plt_stko ).

  ENDIF.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA lt_stpo TYPE wd_this->elements_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  DATA ls_message    TYPE message-msgtx.
  DATA lt_bom_item   TYPE TABLE OF cad_bom_item.
  DATA lt_bom_item1  TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item   TYPE          cad_bom_item.
  DATA ls_bom_item1  TYPE          cad_bom_item.
  DATA lt_sub_item1  TYPE TABLE OF cssubitem.
  DATA lt_sub_item   TYPE TABLE OF cssubitem.
  DATA ls_sub_item   TYPE          cssubitem.
  DATA ls_sub_item1  TYPE          cssubitem.
  DATA lt_dms_class1 TYPE TABLE OF cls_charac.
  DATA lt_dms_class  TYPE TABLE OF cls_charac.
  DATA lt_sap_field  TYPE TABLE OF rfcdmsdata.
  DATA lt_sap_field1 TYPE TABLE OF rfcdmsdata.
  DATA ls_return1    TYPE cad_return-value.
  DATA lv_matnr      TYPE mgv_rfc_matnr.
  DATA lv_werks      TYPE rc29l-werks.
  DATA lv_stlal      TYPE rc29l-stlal.
  DATA lv_stlan      TYPE rc29l-stlan.
  DATA ls_header    TYPE cad_bicsk.


  lv_matnr = ls_mast-matnr.
  lv_werks = ls_mast-werks.
  lv_stlal = ls_plt_stko-stlal.
  lv_stlan = ls_mast-stlan.

  CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
    EXPORTING
      i_material        = lv_matnr
      i_plant           = lv_werks
      i_bom_alternative = lv_stlal
      i_bom_type        = lv_stlan
*     I_CHANGE_NUMBER   = ' '
*     I_VALID_FROM      =
*     I_REVISION_LEVEL  = ' '
      i_display_flag    = 'X'
    IMPORTING
      e_return          = ls_return1
      e_message         = ls_message
*     E_MESSAGE_LEN     =
      e_bom_header      = ls_header
    TABLES
      bom_item          = lt_bom_item1
      bom_sub_item      = lt_sub_item1
      dms_class_data    = lt_dms_class
      sap_field_data    = lt_sap_field.

  LOOP AT lt_bom_item1 INTO ls_bom_item1.
    MOVE-CORRESPONDING ls_bom_item1 TO ls_stpo.
    APPEND ls_stpo TO lt_stpo.
    CLEAR : ls_bom_item1,ls_stpo.
  ENDLOOP.

  lo_nd_stpo->bind_table( lt_stpo ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
*  DATA lo_el_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE wd_this->element_mast.
*
*  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  lo_el_mast = lo_nd_mast->get_element( ).
*  lo_el_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  DATA lo_nd_plt_stko TYPE REF TO if_wd_context_node.
*  DATA lo_el_plt_stko TYPE REF TO if_wd_context_element.
*  DATA ls_plt_stko TYPE wd_this->element_plt_stko.
*
*  lo_nd_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
*  lo_el_plt_stko = lo_nd_plt_stko->get_element( ).
*
*  IF ls_plt_stko IS NOT INITIAL.
*
*    lo_el_plt_stko->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_plt_stko ).
*
*  ENDIF.
*
*  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE wd_this->element_stpo.
*  DATA lt_stpo TYPE wd_this->elements_stpo.
*
*  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
*  DATA ls_message    TYPE message-msgtx.
*  DATA lt_bom_item   TYPE TABLE OF cad_bom_item.
*  DATA lt_bom_item1  TYPE TABLE OF cad_bom_item.
*  DATA ls_bom_item   TYPE          cad_bom_item.
*  DATA ls_bom_item1  TYPE          cad_bom_item.
*  DATA lt_sub_item1  TYPE TABLE OF cssubitem.
*  DATA lt_sub_item   TYPE TABLE OF cssubitem.
*  DATA ls_sub_item   TYPE          cssubitem.
*  DATA ls_sub_item1  TYPE          cssubitem.
*  DATA lt_dms_class1 TYPE TABLE OF cls_charac.
*  DATA lt_dms_class  TYPE TABLE OF cls_charac.
*  DATA lt_sap_field  TYPE TABLE OF rfcdmsdata.
*  DATA lt_sap_field1 TYPE TABLE OF rfcdmsdata.
*  DATA ls_return1    TYPE cad_return-value.
*  DATA lv_matnr      TYPE mgv_rfc_matnr.
*  DATA lv_werks      TYPE rc29l-werks.
*  DATA lv_stlal      TYPE rc29l-stlal.
*  DATA lv_stlan      TYPE rc29l-stlan.
*  DATA ls_header    TYPE cad_bicsk.
*
*
*  lv_matnr = ls_mast-matnr.
*  lv_werks = ls_mast-werks.
*  lv_stlal = ls_plt_stko-stlal.
*  lv_stlan = ls_mast-stlan.
*
*  CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
*    EXPORTING
*      i_material        = lv_matnr
*      i_plant           = lv_werks
*      i_bom_alternative = lv_stlal
*      i_bom_type        = lv_stlan
**     I_CHANGE_NUMBER   = ' '
**     I_VALID_FROM      =
**     I_REVISION_LEVEL  = ' '
*      i_display_flag    = 'X'
*    IMPORTING
*      e_return          = ls_return1
*      e_message         = ls_message
**     E_MESSAGE_LEN     =
*      e_bom_header      = ls_header
*    TABLES
*      bom_item          = lt_bom_item1
*      bom_sub_item      = lt_sub_item1
*      dms_class_data    = lt_dms_class
*      sap_field_data    = lt_sap_field.
*
*  LOOP AT lt_bom_item1 INTO ls_bom_item1.
*    MOVE-CORRESPONDING ls_bom_item1 TO ls_stpo.
*    APPEND ls_stpo TO lt_stpo.
*    CLEAR : ls_bom_item1,ls_stpo.
*  ENDLOOP.
*
*  lo_nd_stpo->bind_table( lt_stpo ).


ENDMETHOD.

METHOD validate . "#EC NEEDED


ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_PLANT_MAIN . "#EC NEEDED
endmethod.

method HANDLEFROM_SEARCH . "#EC NEEDED
endmethod.

method HANDLEFROM_STEP1 . "#EC NEEDED
endmethod.

METHOD onactionassign .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
  DATA le_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE wd_this->element_assi_plant.

  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  le_assi_plant = ln_assi_plant->get_element( ).

  le_assi_plant->get_static_attributes(
    IMPORTING
      static_attributes = ls_assi_plant ).

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

  DATA ln_plt_stko TYPE REF TO if_wd_context_node.
  DATA le_plt_stko TYPE REF TO if_wd_context_element.
  DATA ls_plt_stko TYPE        wd_this->element_plt_stko.
  DATA lt_plt_stko TYPE        wd_this->elements_plt_stko.

  DATA lv_plant    TYPE        werks_d.

  ln_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
  le_plt_stko = ln_plt_stko->get_element( ).

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
  le_curr_assi = ln_curr_assi->get_element( ).

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_plt_stko->get_static_attributes_table(
    IMPORTING
      table = lt_plt_stko ).

  IF lt_plt_stko IS NOT INITIAL.

    LOOP AT lt_plt_stko INTO ls_plt_stko WHERE auskz = 'X'.

      SELECT SINGLE werks
        FROM mast
        INTO lv_plant
       WHERE werks EQ ls_assi_plant-werks
         AND stlal EQ ls_plt_stko-stlal
         AND matnr EQ ls_mast-matnr.

      IF lv_plant IS NOT INITIAL.

*        ln_plt_stko->set_attribute( EXPORTING name = 'CELL_DESIGN' value = 01 ).
*       report message
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'Alternative is already allocated in plant'.

      ELSE.

        MOVE ls_plt_stko-stlal TO ls_curr_assi-stlal.
        MOVE ls_mast-matnr TO ls_curr_assi-matnr.
        MOVE ls_assi_plant-werks TO ls_curr_assi-werks.
        APPEND ls_curr_assi TO lt_curr_assi.

      ENDIF.


    ENDLOOP.

    IF ls_plt_stko-auskz IS INITIAL.
*       report message
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'First select alternative(s)'.

    ENDIF.
    IF lt_curr_assi IS NOT INITIAL.

      ln_curr_assi->bind_table( lt_curr_assi ).

    ELSE.

    ENDIF.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
*  DATA le_assi_plant TYPE REF TO if_wd_context_element.
*  DATA ls_assi_plant TYPE wd_this->element_assi_plant.
*
*  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
*  le_assi_plant = ln_assi_plant->get_element( ).
*
*  le_assi_plant->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_assi_plant ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  DATA ln_plt_stko TYPE REF TO if_wd_context_node.
*  DATA le_plt_stko TYPE REF TO if_wd_context_element.
*  DATA ls_plt_stko TYPE        wd_this->element_plt_stko.
*  DATA lt_plt_stko TYPE        wd_this->elements_plt_stko.
*
*  DATA lv_plant    TYPE        werks_d.
*
*  ln_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
*  le_plt_stko = ln_plt_stko->get_element( ).
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*  le_curr_assi = ln_curr_assi->get_element( ).
*
**       get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_plt_stko->get_static_attributes_table(
*    IMPORTING
*      table = lt_plt_stko ).
*
*  IF lt_plt_stko IS NOT INITIAL.
*
*    LOOP AT lt_plt_stko INTO ls_plt_stko WHERE auskz = 'X'.
*
*      SELECT SINGLE werks
*        FROM mast
*        INTO lv_plant
*       WHERE werks EQ ls_assi_plant-werks
*         AND stlal EQ ls_plt_stko-stlal
*         AND matnr EQ ls_mast-matnr.
*
*      IF lv_plant IS NOT INITIAL.
*
**        ln_plt_stko->set_attribute( EXPORTING name = 'CELL_DESIGN' value = 01 ).
**       report message
*        CALL METHOD lo_message_manager->report_error_message
*          EXPORTING
*            message_text = 'Alternative is already allocated in plant'.
*
*      ELSE.
*
*        MOVE ls_plt_stko-stlal TO ls_curr_assi-stlal.
*        MOVE ls_mast-matnr TO ls_curr_assi-matnr.
*        MOVE ls_assi_plant-werks TO ls_curr_assi-werks.
*        APPEND ls_curr_assi TO lt_curr_assi.
*
*      ENDIF.
*
*
*    ENDLOOP.
*
*    IF ls_plt_stko-auskz IS INITIAL.
**       report message
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = 'First select alternative(s)'.
*
*    ENDIF.
*    IF lt_curr_assi IS NOT INITIAL.
*
*      ln_curr_assi->bind_table( lt_curr_assi ).
*
*    ELSE.
*
*    ENDIF.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionback .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_nd_plant_item_visible TYPE REF TO if_wd_context_node.
  DATA lo_el_plant_item_visible TYPE REF TO if_wd_context_element.
  DATA ls_plant_item_visible TYPE wd_this->element_plant_item_visible.
  DATA lv_alternative TYPE wd_this->element_plant_item_visible-alternative.

  lo_nd_plant_item_visible = wd_context->get_child_node( name = wd_this->wdctx_plant_item_visible ).
  lo_el_plant_item_visible = lo_nd_plant_item_visible->get_element( ).
  lo_el_plant_item_visible->set_attribute(
    name =  `ALTERNATIVE`
    value = 'X' ).

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_stpo->invalidate( ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_plant_item_visible TYPE REF TO if_wd_context_node.
*  DATA lo_el_plant_item_visible TYPE REF TO if_wd_context_element.
*  DATA ls_plant_item_visible TYPE wd_this->element_plant_item_visible.
*  DATA lv_alternative TYPE wd_this->element_plant_item_visible-alternative.
*
*  lo_nd_plant_item_visible = wd_context->get_child_node( name = wd_this->wdctx_plant_item_visible ).
*  lo_el_plant_item_visible = lo_nd_plant_item_visible->get_element( ).
*  lo_el_plant_item_visible->set_attribute(
*    name =  `ALTERNATIVE`
*    value = 'X' ).
*
*  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*
*  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  lo_nd_stpo->invalidate( ).

ENDMETHOD.

METHOD onactiondetails .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                     window_name            = 'W_ITEMS'
                     title                  = 'Item Details'
*                  close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                  close_button           = abap_true
                     button_kind            = if_wd_window=>co_buttons_none
                     message_type           = if_wd_window=>co_msg_type_none
                     default_button         = if_wd_window=>co_button_none
                     ).

  lo_window->open( ).


  wd_this->get_item_data( ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*  DATA lo_api_component  TYPE REF TO if_wd_component.
*  DATA lo_window         TYPE REF TO if_wd_window.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*  lo_window         = lo_window_manager->create_window(
*                     window_name            = 'W_ITEMS'
*                     title                  = 'Item Details'
**                  close_in_any_case      = abap_true
*                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
**                  close_button           = abap_true
*                     button_kind            = if_wd_window=>co_buttons_none
*                     message_type           = if_wd_window=>co_msg_type_none
*                     default_button         = if_wd_window=>co_button_none
*                     ).
*
*  lo_window->open( ).
*
*
*  wd_this->get_item_data( ).



ENDMETHOD.

METHOD onactionenter_size .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

  DATA a TYPE string.
  DATA c TYPE i.
  DATA d TYPE c.
  DATA e TYPE p VALUE 0 DECIMALS 3.

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).

  le_curr_assi = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  ln_curr_assi->get_static_attributes_table(
    IMPORTING
      table = lt_curr_assi ).

  IF le_curr_assi IS NOT INITIAL.

    le_curr_assi->get_static_attributes(
      IMPORTING
        static_attributes = ls_curr_assi ).

    a = ls_curr_assi-losvn.
    c = strlen( a ).
    DO c TIMES.
      d = a+e(1).
      e = e + 1.
      IF d CA '0123456789'.

      ENDIF.

    ENDDO.

    IF ls_curr_assi-losvn > ls_curr_assi-losbs.

*       report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Lot size to cannot be less than lot size from'
          element        = le_curr_assi
          attribute_name = 'LOSVN'.

    ENDIF.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  DATA a TYPE string.
*  DATA c TYPE i.
*  DATA d TYPE c.
*  DATA e TYPE p VALUE 0 DECIMALS 3.
*
**       get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*
*  le_curr_assi = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*  ln_curr_assi->get_static_attributes_table(
*    IMPORTING
*      table = lt_curr_assi ).
*
*  IF le_curr_assi IS NOT INITIAL.
*
*    le_curr_assi->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_curr_assi ).
*
*    a = ls_curr_assi-losvn.
*    c = strlen( a ).
*    DO c TIMES.
*      d = a+e(1).
*      e = e + 1.
*      IF d CA '0123456789'.
*
*      ENDIF.
*
*    ENDDO.
*
*    IF ls_curr_assi-losvn > ls_curr_assi-losbs.
*
**       report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Lot size to cannot be less than lot size from'
*          element        = le_curr_assi
*          attribute_name = 'LOSVN'.
*
*    ENDIF.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionhelp .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
  DATA l_appl TYPE REF TO if_wd_application.

  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
  l_appl = l_api_componentcontroller->get_application( ).

  l_appl->open_help_center( ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
*  DATA l_appl TYPE REF TO if_wd_application.
*
*  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
*  l_appl = l_api_componentcontroller->get_application( ).
*
*  l_appl->open_help_center( ).

ENDMETHOD.

METHOD onactionnew_assignment .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE wd_this->elements_curr_assi.

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).

  ln_curr_assi->get_static_attributes_table(
    IMPORTING
      table = lt_curr_assi ).

  DO 5 TIMES.

    APPEND INITIAL LINE TO lt_curr_assi.

  ENDDO.

  ln_curr_assi->bind_table( lt_curr_assi ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE wd_this->elements_curr_assi.
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*
*  ln_curr_assi->get_static_attributes_table(
*    IMPORTING
*      table = lt_curr_assi ).
*
*  DO 5 TIMES.
*
*    APPEND INITIAL LINE TO lt_curr_assi.
*
*  ENDDO.
*
*  ln_curr_assi->bind_table( lt_curr_assi ).

ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONRESEND . "#EC NEEDED
endmethod.

METHOD onactionsubmit .

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lv_gv_flag1 TYPE wdy_boolean.
  lv_gv_flag1 = lo_interfacecontroller->validation_all(
  ).

  IF lv_gv_flag1 IS NOT INITIAL.

  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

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

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
  le_curr_assi = ln_curr_assi->get_element( ).

  ln_curr_assi->get_static_attributes_table(
    IMPORTING
      table = lt_curr_assi ).

**************** Validate Coments ************************************

  wd_comp_controller->gv_m_comm->is_filled(
    IMPORTING
      ex_is_empty = lv_com_status ).


*  IF lv_com_status EQ 'X'. " Check for comment status
*
**     Display report message
*    CALL METHOD l_msg_manage->report_error_message
*      EXPORTING
*        message_text = 'Please enter comments'.
*
*  ELSE.

  INSERT `Do you want to Submit the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text  = l_text
  button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_question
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

*  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  DATA lv_com_status    TYPE          boolean VALUE ' '.
*  DATA l_api_controller TYPE REF TO   if_wd_controller.
*  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.
*
********* Standard method to display the Message **********************
*
*  l_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD l_api_controller->get_message_manager
*    RECEIVING
*      message_manager = l_msg_manage.
*
*  l_cmp_api        = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*  le_curr_assi = ln_curr_assi->get_element( ).
*
*  ln_curr_assi->get_static_attributes_table(
*    IMPORTING
*      table = lt_curr_assi ).
*
***************** Validate Coments ************************************
*
*  wd_comp_controller->gv_m_comm->is_filled(
*    IMPORTING
*      ex_is_empty = lv_com_status ).
*
*
**  IF lv_com_status EQ 'X'. " Check for comment status
**
***     Display report message
**    CALL METHOD l_msg_manage->report_error_message
**      EXPORTING
**        message_text = 'Please enter comments'.
**
**  ELSE.
*
*    INSERT `Do you want to Submit the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text  = l_text
*    button_kind = if_wd_window=>co_buttons_yesno
*    message_type = if_wd_window=>co_msg_type_question
*    window_title = 'Submit:  Confirmation'
*    window_position = if_wd_window=>co_center ).
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_yes
*    action_name = 'YES'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_no
*    action_name = 'NO'
*    action_view = l_api
*    is_default_button = abap_false ).
*
*    l_popup->open( ).
*
**  ENDIF.

  ENDIF.

ENDMETHOD.

METHOD onactionyes .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  wd_comp_controller->plnt_submit( ).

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


*  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
*  APPEND ls_receivers TO lt_receivers.

  ls_keyvalues-object_key = 'TRANS_ID'.
  ls_keyvalues-object_value = lv_trans.
  APPEND ls_keyvalues TO lt_keyvalues.


  CALL FUNCTION '/INOWITS/P_ALERT'
    EXPORTING
      iv_alert_template  = '/INOWITS/P_MDM_B'
*     IV_APP_NAME        =
      iv_subject         = 'Bill of Material Creation'
*   IMPORTING
*     ES_RETURN          =
    TABLES
      it_reciever_detail = lt_receivers
      it_key_value       = lt_keyvalues.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  CONCATENATE `Your Request has been submitted Successfully and Transaction ID is` lv_trans
    INTO l_text1.

  INSERT l_text1 INTO TABLE l_text.

  MOVE lv_trans TO wd_comp_controller->gv_trans.
  wd_this->fire_complete_plg(
  ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  wd_comp_controller->plnt_submit( ).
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
*  MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_obj_id          TYPE string.
*
*  l_comp_usage = wd_this->wd_cpuse_attachment( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*  lv_obj_id = lv_trans.
*  DATA lv_username    TYPE          string.
**  wd_comp_controller->gv_user = sy-uname.
*  lv_username = sy-uname."wd_comp_controller->gv_user.
*
*  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*  iv_key = ' '
*  iv_object_id  = lv_obj_id
*  iv_username   = lv_username ).
*
*  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*                                    iv_object_id  = lv_obj_id
*                                    iv_username   = lv_username
*                                    iv_width = '800' ).
*
*  DATA lv_trans_com TYPE string.
*
*  lv_trans_com = lv_trans.
*  wd_comp_controller->create_comm( lv_trans_com ).
*
*  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*  DATA ls_receivers TYPE /inowits/p_alert_agent.
*  DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
**  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
**  APPEND ls_receivers TO lt_receivers.
*
*  ls_keyvalues-object_key = 'TRANS_ID'.
*  ls_keyvalues-object_value = lv_trans.
*  APPEND ls_keyvalues TO lt_keyvalues.
*
*
*  CALL FUNCTION '/INOWITS/P_ALERT'
*   EXPORTING
*     iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*     iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*   TABLES
*     it_reciever_detail       = lt_receivers
*     it_key_value             = lt_keyvalues.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  CONCATENATE `Your Request has been submitted Successfully and Transaction ID is` lv_trans
*    INTO l_text1.
*
*  INSERT l_text1 INTO TABLE l_text.
*
*  MOVE lv_trans TO wd_comp_controller->gv_trans.
*  wd_this->fire_complete_plg(
*  ).

ENDMETHOD.

endclass.
 