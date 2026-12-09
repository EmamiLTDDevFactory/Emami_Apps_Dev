*=====================================================================*
* Intf.: if_v_duplicate  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_DUPLICATE> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160642
*=====================================================================*
interface if_v_duplicate.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_duplicate type string value `DUPLICATE`.
  types:
    begin of Element_duplicate,
      STLAL  type STLAL,
      IDNRK  type IDNRK,
      MENGE  type KMPMG,
      MEINS  type KMPME,
      DATUV  type DATUV,
      DATUB  type DATUB,
      POSTP  type POSTP,
      LGORT  type LGORT,
      TRANSID  type /INOWITS/TRANSID,
    end of Element_duplicate,  "#EC NEEDED
    Elements_duplicate type 
       standard table of Element_duplicate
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
*            of usage   <006o04z1eno3e5cwq9fnzhopn>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <duplicate_alv>
**********
  methods  wd_cpifc_duplicate_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <duplicate_alv>
**********
  methods  wd_cpuse_duplicate_alv
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_DUPLICATE_Ctr
* Purp.: definitions for application defined methods of controller
*        V_DUPLICATE (VIEW)
* UDate: 20261208 160642
*=====================================================================*
class CL_V_DUPLICATE_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_DUPLICATE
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
    wd_This             type ref to IF_V_DUPLICATE,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_DUPLICATE_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_DUPLICATE> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160642
*=====================================================================*
class CL_V_DUPLICATE_Ctr implementation.
 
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

method WDDOINIT .
  DATA lv_cnt                 TYPE        string.
  DATA lo_cmp_usage           TYPE REF TO if_wd_component_usage.
  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
  DATA lo_value               TYPE REF TO cl_salv_wd_config_table.
  DATA lo_col                 TYPE REF TO if_salv_wd_column_hierarchy.
  DATA lr_table_setting       TYPE REF TO if_salv_wd_table_settings.

  DATA lr_col                 TYPE REF TO cl_salv_wd_column.
  DATA lr_setting             TYPE REF TO cl_salv_wd_function_std.
  DATA lo_col_header          TYPE REF TO cl_salv_wd_column_header.
  DATA lr_column_settings     TYPE REF TO if_salv_wd_column_settings.
  DATA lr_column              TYPE REF TO cl_salv_wd_column.

  "activate component
  lo_cmp_usage =   wd_this->wd_cpuse_duplicate_alv( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_duplicate_alv( ).

  lo_value = lo_interfacecontroller->get_model(
  ).

  lr_table_setting ?= lo_value.

  lo_value->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).

* default filter option in alv display and filter btn hidden
* and enable/disable some standard functions
  lr_setting = lo_value->if_salv_wd_function_settings~get_function_std(
  if_salv_wd_c_std_functions=>filter ).
  lr_setting->set_visible( cl_wd_uielement=>e_visible-none ).
  lr_setting = lo_value->if_salv_wd_function_settings~get_function_std( id = if_salv_wd_c_std_functions=>export_excel ).
  lr_setting->set_visible( value = '01' ).
  lo_value->if_salv_wd_std_functions~set_pdf_allowed( abap_false ).
  lo_value->if_salv_wd_std_functions~set_view_list_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_count_records_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_dialog_settings_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_view_quick_save_allowed( abap_true ).
endmethod.

method WDDOMODIFYVIEW . "#EC NEEDED
endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

endclass.
 