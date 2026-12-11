*=====================================================================*
* Intf.: if_emptyview  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <EMPTYVIEW> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160614
*=====================================================================*
interface if_emptyview.
 
* missing context?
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
 
endinterface.
*=====================================================================*
* Class: CL_EMPTYVIEW_Ctr
* Purp.: definitions for application defined methods of controller
*        EMPTYVIEW (VIEW)
* UDate: 20261208 160614
*=====================================================================*
class CL_EMPTYVIEW_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_EMPTYVIEW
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
      VIEW  type ref to If_Wd_View 
      FIRST_TIME  type Wdy_Boolean   ."#EC NEEDED
  methods WDDOONCONTEXTMENU
    importing
      CONTEXT_MENU_MANAGER  type ref to If_Wd_Context_Menu_Manager 
      CONTEXT_MENU_EVENT  type ref to If_Wd_Context_Menu_Event 
    returning
      value(MENU)  type ref to Cl_Wd_Menu  ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_EMPTYVIEW,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node.     "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_EMPTYVIEW_Ctr 
* Purp.: explicit definitions derived from application coding
*        <EMPTYVIEW> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160614
*=====================================================================*
class CL_EMPTYVIEW_Ctr implementation.
 
*=======================
method 
Constructor. "#EC NEEDED
*=======================
" Do NOT modify the Constructor, any changes will not be saved !
 
  Me->Wd_This =    Wd_This.
  Me->Wd_Context = Wd_Context.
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

endclass.
 