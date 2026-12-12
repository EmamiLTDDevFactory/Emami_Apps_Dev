*=====================================================================*
* Intf.: if_v_main  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_MAIN> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161713
*=====================================================================*
interface if_v_main.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_visibility type string value `VISIBILITY`.
  types:
    begin of Element_visibility,
      HEADER  type WDY_BOOLEAN,
      ITEM  type WDY_BOOLEAN,
      SUBITEM  type WDY_BOOLEAN,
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

  methods Get_header_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_item_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_subitems_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gil2ccyr60qp>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONHEADER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBITEMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
endinterface.
*=====================================================================*
* Class: CL_V_MAIN_Ctr
* Purp.: definitions for application defined methods of controller
*        V_MAIN (VIEW)
* UDate: 20261208 161713
*=====================================================================*
class CL_V_MAIN_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_MAIN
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

  methods ONACTIONHEADER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBITEMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_MAIN,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_MAIN_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_MAIN> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161713
*=====================================================================*
class CL_V_MAIN_Ctr implementation.
 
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

method WDDOMODIFYVIEW . "#EC NEEDED

endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

METHOD onactionheader . "#EC NEEDED
*  DATA ln_visibility TYPE REF TO if_wd_context_node.
*  DATA le_visibility TYPE REF TO if_wd_context_element.
*  DATA ls_visibility TYPE        wd_this->element_visibility.
*
*  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
*  le_visibility = ln_visibility->get_element( ).
*
*  le_visibility->set_attribute(
*    EXPORTING
*      name = 'ITEM'
*      value = abap_false ).
*
*  le_visibility->set_attribute(
*    EXPORTING
*      name = 'SUBITEM'
*      value = abap_false ).
*
*  le_visibility->set_attribute(
*    EXPORTING
*      name = 'HEADER'
*      value = abap_true ).

ENDMETHOD.

METHOD onactionitem . "#EC NEEDED
*  DATA ln_visibility TYPE REF TO if_wd_context_node.
*  DATA le_visibility TYPE REF TO if_wd_context_element.
*  DATA ls_visibility TYPE        wd_this->element_visibility.
*
*  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
*  le_visibility = ln_visibility->get_element( ).
*
*  le_visibility->set_attribute(
*    EXPORTING
*      name = 'HEADER'
*      value = abap_false ).
*
*  le_visibility->set_attribute(
*    EXPORTING
*      name = 'SUBITEM'
*      value = abap_false ).
*
*  le_visibility->set_attribute(
*    EXPORTING
*      name = 'ITEM'
*      value = abap_true ).

ENDMETHOD.

METHOD onactionsubitems .
  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name = 'HEADER'
      value = abap_false ).

  le_visibility->set_attribute(
    EXPORTING
      name = 'ITEM'
      value = abap_false ).

  le_visibility->set_attribute(
    EXPORTING
      name = 'SUBITEM'
      value = abap_true ).

ENDMETHOD.

endclass.
 