*=====================================================================*
* Intf.: if_v_complete  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_COMPLETE> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160636
*=====================================================================*
interface if_v_complete.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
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
    wdctx_visible type string value `VISIBLE`.
  types:
    begin of Element_visible,
      TIMER  type WDY_BOOLEAN,
      VISI_COM_TC  type WDY_BOOLEAN,
      VISI_COM_UWL  type WDY_BOOLEAN,
    end of Element_visible,  "#EC NEEDED
    Elements_visible type 
       standard table of Element_visible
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
*            of usage   <006o01bcsg8ii9yz6z0qm6tom>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLECOMPLETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
endinterface.
*=====================================================================*
* Class: CL_V_COMPLETE_Ctr
* Purp.: definitions for application defined methods of controller
*        V_COMPLETE (VIEW)
* UDate: 20261208 160636
*=====================================================================*
class CL_V_COMPLETE_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_COMPLETE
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

  methods HANDLECOMPLETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_COMPLETE,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_COMPLETE_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_COMPLETE> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160636
*=====================================================================*
class CL_V_COMPLETE_Ctr implementation.
 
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

METHOD wddoinit . "#EC NEEDED

*  DATA lo_nd_message TYPE REF TO if_wd_context_node.
*  DATA lo_el_message TYPE REF TO if_wd_context_element.
*  DATA ls_message TYPE wd_this->element_message.
*
*  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
*  lo_el_message = lo_nd_message->get_element( ).
*
*  IF wd_comp_controller->gv_trans IS NOT INITIAL.
*
*    CONCATENATE `The Request has been Submitted Successfully with Transaction ID :` wd_comp_controller->gv_trans
*      INTO ls_message-msgty.
**
**    INSERT l_text1 INTO TABLE l_text.
*
*  ENDIF.
*  lo_el_message->set_static_attributes(
*   EXPORTING
*     static_attributes = ls_message ).
ENDMETHOD.

method WDDOMODIFYVIEW . "#EC NEEDED
endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLECOMPLETE . "#EC NEEDED
endmethod.

method HANDLEFROM_MASS_CHG . "#EC NEEDED
endmethod.

METHOD handlefrom_search .
  DATA lo_nd_message TYPE REF TO if_wd_context_node.

  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA ls_message TYPE wd_this->element_message.

*   navigate from <CONTEXT> to <MESSAGE> via lead selection
  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).

  lo_el_message = lo_nd_message->get_element( ).

*   set all declared attributes
  ls_message-msgty = 'You are not Authorized for MDM: BOM Master'.
  lo_el_message->set_static_attributes(
     static_attributes = ls_message ).


ENDMETHOD.

endclass.
 