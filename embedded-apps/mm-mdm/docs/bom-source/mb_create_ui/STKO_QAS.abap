*=====================================================================*
* Intf.: if_stko_qas  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <STKO_QAS> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161734
*=====================================================================*
interface if_stko_qas.
 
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
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gixp0u9uegkg>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_STKO_QAS_Ctr
* Purp.: definitions for application defined methods of controller
*        STKO_QAS (VIEW)
* UDate: 20261208 161734
*=====================================================================*
class CL_STKO_QAS_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_STKO_QAS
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
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_STKO_QAS,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_STKO_QAS_Ctr 
* Purp.: explicit definitions derived from application coding
*        <STKO_QAS> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161734
*=====================================================================*
class CL_STKO_QAS_Ctr implementation.
 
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

  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.

  DATA lv_meins TYPE meins.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  le_stko->set_attribute(
    EXPORTING
      name  = 'DATUV'
      value = sy-datum ).

  le_stko->set_attribute(
    EXPORTING
      name  = 'STLST'
      value = '01' ).

*  le_stko->set_attribute(
*    EXPORTING
*      name  = 'BMENG'
*      value = '1.000' ).
*
*  le_stko->set_attribute(
*    EXPORTING
*      name  = 'LOSME'
*      value = 'KG' ).        "commented by vishali

  SELECT SINGLE meins
    FROM mara
    INTO lv_meins
   WHERE matnr = ls_mast-matnr.

  IF lv_meins IS NOT INITIAL.

    le_stko->set_attribute(
      EXPORTING
        name  = 'BMEIN'
        value = lv_meins ).

  ENDIF.
ENDMETHOD.

METHOD wddomodifyview .
  DATA lo_controller TYPE REF TO if_wd_view_controller.
  DATA lo_view_info  TYPE REF TO if_wd_rr_view.
  DATA lv_view       TYPE string.
  DATA lv_view1      TYPE REF TO  if_object_map.
  DATA obj           TYPE REF TO cl_wdy_md_view.
  DATA ref           TYPE REF TO if_wdy_md_view.
  DATA result        TYPE REF TO  if_wdy_md_abstract_view.
  DATA v_type        TYPE  wdy_md_object_type.

  DATA lo_api_interfacecontroller TYPE REF TO if_wd_controller.
  DATA lt_nodes       TYPE wdr_context_child_info_map.
  DATA lo_context  TYPE REF TO if_wd_context.
  DATA lo_root_node  TYPE REF TO if_wd_context_node.
  DATA lo_nd_data  TYPE REF TO if_wd_context_node_info.
  DATA lt_child_nodes TYPE wdr_context_child_map.

*  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
*
*    DATA lo_el_stko TYPE REF TO if_wd_context_element.
*    DATA ls_stko TYPE wd_this->element_stko.
*
**   navigate from <CONTEXT> to <STKO> via lead selection
*    lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).

  lo_controller = wd_this->wd_get_api( ).

  lo_view_info = lo_controller->get_view_info( ).
  IF lo_view_info IS BOUND.
    lv_view = lo_view_info->get_name( ).
  ENDIF.

*  wd_context->get_child_nodes( RECEIVING child_nodes = lt_child_nodes ).
  wd_comp_controller->gv_wd_context->get_child_nodes( RECEIVING child_nodes = lt_child_nodes ).

  "Added by Abhi on 28/Oct/15.

*    lo_el_stko = lo_nd_stko->get_element( ).
*
*    lo_el_stko->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_stko ).
*
*    IF ls_stko-losbs lt ls_stko-losvn.
**       get message manager
*      DATA lo_api_controller     TYPE REF TO if_wd_controller.
*      DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*      lo_api_controller ?= wd_this->wd_get_api( ).
*
*      CALL METHOD lo_api_controller->get_message_manager
*        RECEIVING
*          message_manager = lo_message_manager
*          .
*
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text              = 'Lot size to cannot be less than lot size from'
*          element                   = lo_el_stko
*          attribute_name            = 'LOSVN'.
*      EXIT.
*
*    ENDIF.

    "End



  wd_comp_controller->set_rules(
  lt_child_nodes = lt_child_nodes
  lv_wd_view = view
  lv_viewname =  lv_view                       " String
  ).
ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

endclass.
 