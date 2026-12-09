*=====================================================================*
* Intf.: if_v_bom_gp_main  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_BOM_GP_MAIN> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160628
*=====================================================================*
interface if_v_bom_gp_main.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_bom_gp_mast type string value `BOM_GP_MAST`.
  types:
    begin of Element_bom_gp_mast,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      STLAN  type STLAN,
      EXSTL  type EXSTL,
      ZTEXT  type CSTEXT,
      WTEXT  type WTEXT,
      MAKTX  type MAKTX,
      ANTXT  type ANTXT,
    end of Element_bom_gp_mast,  "#EC NEEDED
    Elements_bom_gp_mast type 
       standard table of Element_bom_gp_mast
       with default key. "#EC NEEDED
  methods DESCRIPTION  ."#EC NEEDED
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

  methods Get_display_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006nzkgrk1f3y1dm3ilwpolv6>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONDISPLAY
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_bom_gp_init_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_BOM_GP_MAIN_Ctr
* Purp.: definitions for application defined methods of controller
*        V_BOM_GP_MAIN (VIEW)
* UDate: 20261208 160629
*=====================================================================*
class CL_V_BOM_GP_MAIN_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_BOM_GP_MAIN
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
  methods DESCRIPTION  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONDISPLAY
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_BOM_GP_MAIN,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_BOM_GP_MAIN_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_BOM_GP_MAIN> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160629
*=====================================================================*
class CL_V_BOM_GP_MAIN_Ctr implementation.
 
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

method WDDOINIT . "#EC NEEDED
endmethod.

METHOD wddomodifyview .

  wd_this->description( ).

ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD description .

  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_bom_gp_mast.

  DATA lv_maktx  TYPE        maktx.
  DATA lv_plant  TYPE        wtext.
  DATA lv_antxt  TYPE        antxt.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_bom_gp_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  IF ls_mast-matnr IS NOT INITIAL.

    SELECT SINGLE maktx
      FROM makt
      INTO lv_maktx
      WHERE matnr EQ ls_mast-matnr.

    IF lv_maktx IS NOT INITIAL.

      le_mast->set_attribute(
        EXPORTING
          name = 'MAKTX'
          value = lv_maktx ).

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct Material number'
          element        = le_mast
          attribute_name = 'MATNR'.

    ENDIF.

  ENDIF.

  IF ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE name1
      FROM t001w
      INTO lv_plant
      WHERE werks EQ ls_mast-werks.

    IF lv_plant IS NOT INITIAL.

      ln_mast->set_attribute(
        EXPORTING
          name = 'WTEXT'
          value = lv_plant ).

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct plant'
          element        = le_mast
          attribute_name = 'WERKS'.

    ENDIF.

  ENDIF.

  IF ls_mast-stlan IS NOT INITIAL.

    SELECT SINGLE antxt
      FROM t416t
      INTO lv_antxt
      WHERE stlan EQ ls_mast-stlan
        AND spras EQ 'EN'.

    IF lv_antxt IS NOT INITIAL.

      ln_mast->set_attribute(
        EXPORTING
          name = 'ANTXT'
          value = lv_antxt ).

    ELSE.
* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct BOM usage'
          element        = le_mast
          attribute_name = 'STLAN'.

    ENDIF.

  ENDIF.

ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method ONACTIONDISPLAY .

    wd_this->fire_to_bom_gp_init_plg( ).

endmethod.

METHOD onactionenter .

  wd_this->description( ).

ENDMETHOD.

method ONACTIONHELP .

  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
  DATA l_appl TYPE REF TO if_wd_application.

  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
  l_appl = l_api_componentcontroller->get_application( ).

  l_appl->open_help_center( ).

endmethod.

endclass.
 