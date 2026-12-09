*=====================================================================*
* Intf.: if_v_keydata_mass_chg  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_KEYDATA_MASS_CHG> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160711
*=====================================================================*
interface if_v_keydata_mass_chg.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_key_data type string value `KEY_DATA`.
  types:
    begin of Element_key_data,
      MTART  type MARA-MTART,
      WERKS  type WERKS_D,
      STLAN  type MAST-STLAN,
    end of Element_key_data,  "#EC NEEDED
    Elements_key_data type 
       standard table of Element_key_data
       with default key. "#EC NEEDED
  constants:
    wdctx_mass_chg_desc type string value `MASS_CHG_DESC`.
  types:
    begin of Element_mass_chg_desc,
      NAME1  type NAME1,
      ANTXT  type ANTXT,
      MTBEZ  type MTBEZ,
    end of Element_mass_chg_desc,  "#EC NEEDED
    Elements_mass_chg_desc type 
       standard table of Element_mass_chg_desc
       with default key. "#EC NEEDED
  constants:
    wdctx_tabstrip1 type string value `TABSTRIP1`.
  types:
    begin of Element_tabstrip1,
      SHORT_DESC  type STRING,
      TABLES  type TABNAME,
    end of Element_tabstrip1,  "#EC NEEDED
    Elements_tabstrip1 type 
       standard table of Element_tabstrip1
       with default key. "#EC NEEDED
  constants:
    wdctx_tabstrip2 type string value `TABSTRIP2`.
  types:
    begin of Element_tabstrip2,
      SELECT  type BOOLEAN,
      DESC  type STRING,
      FIELDNAME  type STRING,
      FIELD  type FIELDNAME,
      ROLLNAME  type ROLLNAME,
      DOMNAME  type DOMNAME,
    end of Element_tabstrip2,  "#EC NEEDED
    Elements_tabstrip2 type 
       standard table of Element_tabstrip2
       with default key. "#EC NEEDED
  constants:
    wdctx_text_mass type string value `TEXT_MASS`.
  types:
    begin of Element_text_mass,
      TEXT  type STRING,
    end of Element_text_mass,  "#EC NEEDED
    Elements_text_mass type 
       standard table of Element_text_mass
       with default key. "#EC NEEDED
  methods VALIDATION
    exporting
      EV_ERROR  type Char1  ."#EC NEEDED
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
  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_ok_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_proceed_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o04z1eno54vnkh3l739tvi>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <sel_matnr>
**********
  methods  wd_cpifc_sel_matnr
    returning
      value(Result) type ref to iwci_wdr_select_options.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <sel_matnr>
**********
  methods  wd_cpuse_sel_matnr
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPROCEED
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_BACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_search_Plg  ."#EC NEEDED
  methods Fire_to_initiator_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_KEYDATA_MASS_CHG_Ctr
* Purp.: definitions for application defined methods of controller
*        V_KEYDATA_MASS_CHG (VIEW)
* UDate: 20261208 160711
*=====================================================================*
class CL_V_KEYDATA_MASS_CHG_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_KEYDATA_MASS_CHG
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
  methods VALIDATION
    exporting
      EV_ERROR  type Char1  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPROCEED
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_BACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_KEYDATA_MASS_CHG,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_KEYDATA_MASS_CHG_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_KEYDATA_MASS_CHG> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160711
*=====================================================================*
class CL_V_KEYDATA_MASS_CHG_Ctr implementation.
 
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

  DATA lt_range_table TYPE REF TO data.

  DATA lt_field TYPE salv_wd_t_column_ref.
  DATA ls_field TYPE salv_wd_s_column_ref.

  DATA lo_nd_text_mass TYPE REF TO if_wd_context_node.
  DATA lo_el_text_mass TYPE REF TO if_wd_context_element.
  DATA ls_text_mass TYPE wd_this->element_text_mass.
  DATA lv_text TYPE wd_this->element_text_mass-text.

  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

* ............ Select option...........
  lo_cmp_usage =   wd_this->wd_cpuse_sel_matnr( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->w_select_options = wd_this->wd_cpifc_sel_matnr( ).
  wd_comp_controller->m_handler = wd_this->wd_cpifc_sel_matnr( )->init_selection_screen( ).
  lt_range_table = wd_comp_controller->m_handler->create_range_table( EXPORTING i_typename = 'MATNR' ).
  wd_comp_controller->m_handler->add_selection_field( EXPORTING i_id = 'MATNR'
                                                        it_result = lt_range_table
                                                        i_description = '   Material ' ).
*                                                        i_value_help_structure = 'CSKS'
*                                                        i_value_help_structure_field = 'KOSTL' ).

  wd_comp_controller->m_handler->set_global_options( EXPORTING i_display_btn_cancel = ' '
                                                               i_display_btn_check = ' '
                                                               i_display_btn_execute = ' '
                                                               i_display_btn_reset = ' ' ).




  lo_nd_text_mass = wd_context->get_child_node( name = wd_this->wdctx_text_mass ).
  lo_el_text_mass = lo_nd_text_mass->get_element( ).

  MOVE wd_comp_controller->tab_des TO lv_text.
  lo_el_text_mass->set_attribute(
    name =  `TEXT`
    value = lv_text ).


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
  DATA lo_context     TYPE REF TO if_wd_context.
  DATA lo_root_node   TYPE REF TO if_wd_context_node.
  DATA ln_data     TYPE REF TO if_wd_context_node_info.

  DATA lt_child_nodes TYPE wdr_context_child_map.


  lo_controller = wd_this->wd_get_api( ).

  lo_view_info = lo_controller->get_view_info( ).

  IF lo_view_info IS BOUND.
    lv_view = lo_view_info->get_name( ).
  ENDIF.

  wd_context->get_child_nodes( RECEIVING child_nodes = lt_child_nodes ).

*  wd_comp_controller->gv_wd_context->get_child_nodes(
*        RECEIVING child_nodes = lt_child_nodes ).

  DELETE lt_child_nodes WHERE name NE 'KEY_DATA'.

  wd_comp_controller->get_node_attribute( ).


  DELETE wd_comp_controller->lt_node WHERE node_name NE 'KEY_DATA'.

  wd_comp_controller->set_indicator(
      it_child_nodes = lt_child_nodes
      iv_wd_view     = view
      iv_viewname    =  lv_view                       " String
      iv_first_time  = first_time
      iv_appid       = 'MBX'
      it_node        = wd_comp_controller->lt_node ).

*    wd_comp_controller->set_tooltip(
*        iv_wd_view  = view
*        iv_viewname =  'V_KEYDATA_MASS_CHG'
*        iv_nodename = 'KEY_DATA' ).


*  IF first_time EQ abap_true.
*
*    DATA ln_view_data TYPE REF TO if_wd_context_node.
*    DATA lt_view_data TYPE wd_this->elements_view_data.
*    DATA ls_view_data TYPE wd_this->element_view_data.
*
*    DATA l_view_controller  TYPE REF TO if_wd_view_controller.
*    l_view_controller = wd_this->wd_get_api( ).
*
** navigate from <CONTEXT> to <VIEW_DATA> via lead selection
*    ln_view_data = wd_context->get_child_node( name = wd_this->wdctx_view_data ).
*    ln_view_data->get_static_attributes_table( IMPORTING table = lt_view_data ).
*    ls_view_data-view = 'V_KEYDATA_MASS_CHG'.
*    ls_view_data-lo_api_controller = l_view_controller.
*    APPEND ls_view_data TO lt_view_data.
*
*    ln_view_data->bind_table( lt_view_data ).
*
*  ENDIF.

  DATA lo_nd_text_mass TYPE REF TO if_wd_context_node.
  DATA lo_el_text_mass TYPE REF TO if_wd_context_element.
  DATA ls_text_mass TYPE wd_this->element_text_mass.
  DATA lv_text TYPE wd_this->element_text_mass-text.

  lo_nd_text_mass = wd_context->get_child_node( name = wd_this->wdctx_text_mass ).
  lo_el_text_mass = lo_nd_text_mass->get_element( ).

  MOVE wd_comp_controller->tab_des TO lv_text.
  lo_el_text_mass->set_attribute(
    name =  `TEXT`
    value = lv_text ).


  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  lo_el_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).

  DATA lv_stlan TYPE wd_this->element_key_data-stlan.

*  lo_el_key_data->set_attribute(
*    name =  `STLAN`
*    value = '1' ).

  DATA lo_nd_mass_chg_desc TYPE REF TO if_wd_context_node.
  DATA lo_el_mass_chg_desc TYPE REF TO if_wd_context_element.
  DATA ls_mass_chg_desc TYPE wd_this->element_mass_chg_desc.

  lo_nd_mass_chg_desc = wd_context->get_child_node( name = wd_this->wdctx_mass_chg_desc ).
  lo_el_mass_chg_desc = lo_nd_mass_chg_desc->get_element( ).

  IF ls_key_data-werks IS NOT INITIAL.

    SELECT SINGLE name1 FROM t001w
                        INTO ls_mass_chg_desc-name1
                        WHERE werks EQ ls_key_data-werks.

  ENDIF.

*  IF ls_key_data-mtart IS NOT INITIAL.
*
*    SELECT SINGLE mtbez FROM t134t
*                        INTO ls_mass_chg_desc-mtbez
*                        WHERE mtart EQ ls_key_data-mtart
*                          AND spras EQ sy-langu.
*
*  ENDIF.

  IF ls_key_data-stlan IS NOT INITIAL.

    SELECT SINGLE antxt FROM t416t
                        INTO ls_mass_chg_desc-antxt
                        WHERE stlan EQ ls_key_data-stlan
                          AND spras EQ sy-langu.

  ENDIF.

  lo_el_mass_chg_desc->set_static_attributes(
      static_attributes = ls_mass_chg_desc ).




ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD validation .

*  DATA lt_range_table TYPE REF TO data.
*  FIELD-SYMBOLS <ft_range> TYPE table.
*  FIELD-SYMBOLS <fs_range> TYPE any.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  lo_el_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).

  DATA lo_nd_mass_chg_desc TYPE REF TO if_wd_context_node.
  DATA lo_el_mass_chg_desc TYPE REF TO if_wd_context_element.
  DATA ls_mass_chg_desc TYPE wd_this->element_mass_chg_desc.

  lo_nd_mass_chg_desc = wd_context->get_child_node( name = wd_this->wdctx_mass_chg_desc ).
  lo_el_mass_chg_desc = lo_nd_mass_chg_desc->get_element( ).

*   get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*  *....select option......

*  lt_range_table = wd_comp_controller->m_handler->get_range_table_of_sel_field( EXPORTING i_id = 'FKDAT' ).
*  ASSIGN lt_range_table->* TO <ft_range>.

*  IF ls_key_data-mtart IS INITIAL.
**   report message
*    CALL METHOD lo_message_manager->report_attribute_error_message
*      EXPORTING
*        message_text   = 'Please enter material type'
*        element        = lo_el_key_data
*        attribute_name = 'MTART'.
*    ev_error = 'X'.
*
*  ENDIF.

*  IF <ft_range> IS INITIAL.
*
**  report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text   = 'Please select atleast one material'.
**        element        = lo_el_key_data
**        attribute_name = 'MATNR'.
*    ev_error = 'X'.
*
*  ENDIF.

  IF ls_key_data-werks IS INITIAL.
*   report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter plant'
        element        = lo_el_key_data
        attribute_name = 'WERKS'.
    ev_error = 'X'.

  ENDIF.

  IF ls_key_data-stlan IS INITIAL.
*   report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter usage'
        element        = lo_el_key_data
        attribute_name = 'STLAN'.
    ev_error = 'X'.

  ENDIF.

  IF ls_key_data-werks IS NOT INITIAL.

    SELECT SINGLE name1 FROM t001w
                        INTO ls_mass_chg_desc-name1
                        WHERE werks EQ ls_key_data-werks.
    IF sy-subrc NE 0.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid plant'
          element        = lo_el_key_data
          attribute_name = 'WERKS'.
      ev_error = 'X'.

    ENDIF.

  ENDIF.

  IF ls_key_data-stlan IS NOT INITIAL.

    SELECT SINGLE antxt FROM t416t
                        INTO ls_mass_chg_desc-antxt
                        WHERE stlan EQ ls_key_data-stlan
                          AND spras EQ sy-langu.
    IF sy-subrc NE 0.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid Usage'
          element        = lo_el_key_data
          attribute_name = 'STLAN'.
      ev_error = 'X'.

    ENDIF.

  ENDIF.

  lo_el_mass_chg_desc->set_static_attributes(
      static_attributes = ls_mass_chg_desc ).


ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_MASS_CHG . "#EC NEEDED
endmethod.

method HANDLEFROM_SEARCH . "#EC NEEDED
endmethod.

METHOD onactionback .

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  INSERT `This will clear key data and description and navigates to search screen Do you want to continue?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text  = l_text
  button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_information
  window_title = 'Back:  Confirmation'
  window_position = if_wd_window=>co_center ).

  l_api = wd_this->wd_get_api( ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES_BACK'
  action_view = l_api
  is_default_button = abap_true ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_no
  action_name = 'NO'
  action_view = l_api
  is_default_button = abap_false ).

  l_popup->open( ).
ENDMETHOD.

METHOD onactionenter .

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  lo_el_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).

  DATA lo_nd_mass_chg_desc TYPE REF TO if_wd_context_node.
  DATA lo_el_mass_chg_desc TYPE REF TO if_wd_context_element.
  DATA ls_mass_chg_desc TYPE wd_this->element_mass_chg_desc.

  lo_nd_mass_chg_desc = wd_context->get_child_node( name = wd_this->wdctx_mass_chg_desc ).
  lo_el_mass_chg_desc = lo_nd_mass_chg_desc->get_element( ).

  IF ls_key_data-werks IS NOT INITIAL.

    SELECT SINGLE name1 FROM t001w
                        INTO ls_mass_chg_desc-name1
                        WHERE werks EQ ls_key_data-werks.

  ENDIF.


  IF ls_key_data-stlan IS NOT INITIAL.

    SELECT SINGLE antxt FROM t416t
                        INTO ls_mass_chg_desc-antxt
                        WHERE stlan EQ ls_key_data-stlan
                          AND spras EQ sy-langu.

  ENDIF.

  lo_el_mass_chg_desc->set_static_attributes(
      static_attributes = ls_mass_chg_desc ).

ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONOK . "#EC NEEDED
endmethod.

METHOD onactionproceed .

  DATA lv_error TYPE char1.
  DATA lv_count  TYPE i.
  DATA lv_count1 TYPE string.
  DATA lv_tab TYPE string.

  DATA lt_range_table TYPE REF TO data.
  FIELD-SYMBOLS <ft_range> TYPE table.
  FIELD-SYMBOLS <fs_range> TYPE any.


  DATA ls_string              TYPE        string.
  DATA lt_string              TYPE        string_table.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lo_window_manager      TYPE REF TO if_wd_window_manager.
  DATA lo_api_component       TYPE REF TO if_wd_component.
  DATA lo_window              TYPE REF TO if_wd_window.
  DATA lo_api_v_main          TYPE REF TO if_wd_view_controller.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_api_v_main     = wd_this->wd_get_api( ).


  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.



  TYPES: BEGIN OF ty_mara,
           matnr TYPE matnr,
         END OF ty_mara.

  TYPES: BEGIN OF ty_mast,
           matnr TYPE matnr,
           stlan TYPE stlan,
           stlnr TYPE stnum,
           stlal TYPE stalt,
           losvn TYPE losvn,
           losbs TYPE losbs,
         END OF ty_mast.

  TYPES: BEGIN OF ty_stpo,
           stlnr TYPE stnum,
           stlal TYPE stalt,
           menge TYPE   kmpmg,
           meins TYPE   kmpme,
           sortf TYPE   sortp,
           idnrk TYPE   idnrk,
           avoau TYPE   avoau,
           fmeng TYPE   fmnge,
           netau TYPE   netau,
           ausch TYPE   kausf,
           kzkup TYPE   kzkup,
           alpgr TYPE   cs_alpgr,
           rekrs TYPE   rekrs,
           rfpnt TYPE   cn_rfpnt,
           nlfzt TYPE   nlfzt,
           nlfzv TYPE   cs_nlfzv,
           verti TYPE   sa_verti,
           dspst TYPE   cs_dispo,
           itsob TYPE   cs_sobsl,
           potx1 TYPE   potx1,
           potx2 TYPE   potx2,
           sanko TYPE   sanko,
           erskz TYPE   erskz,
           sanka TYPE   ck_selkz,
           beikz TYPE   beikz,
           schgt TYPE   schgt,
           lgort TYPE   cslgo,
           prvbe TYPE   prvbe,

         END OF ty_stpo.

  TYPES: BEGIN OF ty_stko,
           stlnr TYPE stnum,
           loekz TYPE loekz,
           bmeng TYPE bmeng,
           stlty TYPE stlty,
           labor TYPE labor,
           stktx TYPE stktx,
           stlst TYPE stlst,
         END OF ty_stko.

  DATA lt_stko TYPE TABLE OF ty_stko.
  DATA ls_stko TYPE ty_stko.

  DATA lt_stpo TYPE TABLE OF ty_stpo.
  DATA ls_stpo TYPE ty_stpo.

  DATA lt_mara TYPE TABLE OF ty_mara.
  DATA ls_mara TYPE ty_mara.

  DATA lt_mast TYPE TABLE OF ty_mast.
  DATA ls_mast TYPE ty_mast.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  lo_el_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).
  lo_el_tabstrip1->get_static_attributes(
    IMPORTING
      static_attributes = ls_tabstrip1 ).

*  *....select option......

  lt_range_table = wd_comp_controller->m_handler->get_range_table_of_sel_field( EXPORTING i_id = 'MATNR' ).
  ASSIGN lt_range_table->* TO <ft_range>.

  wd_this->validation(
  IMPORTING
    ev_error = lv_error ).

  IF <ft_range> IS INITIAL.

*  report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please select atleast one material'.
*        element        = lo_el_key_data
*        attribute_name = 'MATNR'.
    lv_error = 'X'.

  ENDIF.

  IF lv_error IS INITIAL.

*    SELECT matnr FROM mara
*                 INTO CORRESPONDING FIELDS OF TABLE lt_mara
*                 WHERE mtart EQ ls_key_data-mtart.



    IF <ft_range> IS NOT INITIAL .

      SELECT matnr
             stlan
             stlnr
             stlal
             losvn
             losbs FROM mast
                   INTO CORRESPONDING FIELDS OF TABLE lt_mast
                   WHERE matnr IN <ft_range>
                     AND werks EQ ls_key_data-werks
                     AND stlan EQ ls_key_data-stlan.

    ENDIF.

    IF lt_mast IS NOT INITIAL.
      IF wd_comp_controller->tabname EQ 'STKO'.

        SELECT COUNT(*)
*               stlnr
*               stlal
*               loekz
*               bmeng
*               stlty
*               labor
*               stktx
*               stlst
                     FROM stko
                     INTO lv_count "CORRESPONDING FIELDS OF TABLE lt_stko
                     FOR ALL ENTRIES IN lt_mast
                     WHERE stlnr EQ lt_mast-stlnr
                       AND stlal EQ lt_mast-stlal.

      ENDIF.

      IF wd_comp_controller->tabname EQ 'STPO'.
        SELECT COUNT(*)
*                stlnr
*                menge
*                meins
*                sortf
*                idnrk
*                avoau
*                fmeng
*                netau
*                ausch
*                kzkup
*                alpgr
*                rekrs
*                rfpnt
*                nlfzt
*                nlfzv
*                verti
*                dspst
*                itsob
*                potx1
*                potx2
*                sanko
*                erskz
*                sanka
*                beikz
*                schgt
*                lgort
*                prvbe
                       FROM stpo
                       INTO lv_count"CORRESPONDING FIELDS OF TABLE lt_stpo
                       FOR ALL ENTRIES IN lt_mast
                       WHERE stlnr EQ lt_mast-stlnr.
      ENDIF.
    ENDIF.

*    CONCATENATE 'lt_' wd_comp_controller->tabname INTO lv_tab.

    IF wd_comp_controller->tabname EQ 'MAST'.
      DESCRIBE TABLE lt_mast LINES lv_count.
*    ELSEIF wd_comp_controller->tabname EQ 'STKO'.
*      DESCRIBE TABLE lt_stko LINES lv_count.
*    ELSEIF wd_comp_controller->tabname EQ 'STPO'.
*      DESCRIBE TABLE lt_stpo LINES lv_count.
    ENDIF.


    IF lv_count NE 0.

      lv_count1 = lv_count.
      CONCATENATE 'You Have Selected up to' lv_count1 'Records'
          INTO ls_string SEPARATED BY space.

      APPEND ls_string TO lt_string.

      " Method to create Confirmation POP UP
      CALL METHOD lo_window_manager->create_popup_to_confirm
        EXPORTING
          window_title = 'Material record(s) found'
          text         = lt_string
          message_type = 5
          button_kind  = 4
        RECEIVING
          result       = lo_window.

      " Method to call Action 'YES'
      CALL METHOD lo_window->subscribe_to_button_event
        EXPORTING
          button      = if_wd_window=>co_button_yes
          button_text = 'Display All Records'
          tooltip     = 'Displays all the records'
          action_name = 'YES'
          action_view = lo_api_v_main.
      lo_window->open( ).

      CALL METHOD lo_window->subscribe_to_button_event
        EXPORTING
          button      = if_wd_window=>co_button_no
          button_text = 'Cancel'
          action_name = 'NO'
          tooltip     = 'Close the popup'
          action_view = lo_api_v_main.
      lo_window->open( ).

    ELSEIF lv_count EQ 0.

      CONCATENATE 'No Data meet the selection creteria' ''
         INTO ls_string SEPARATED BY space.

      APPEND ls_string TO lt_string.

      " Method to create Confirmation POP UP
      CALL METHOD lo_window_manager->create_popup_to_confirm
        EXPORTING
          window_title = 'Material record(s) found'
          text         = lt_string
          message_type = 1
          button_kind  = 1
        RECEIVING
          result       = lo_window.

      " Method to call Action 'YES'
      CALL METHOD lo_window->subscribe_to_button_event
        EXPORTING
          button      = if_wd_window=>co_button_ok
          button_text = 'OK'
          tooltip     = 'No Material(s) Found!'
          action_name = 'OK'
          action_view = lo_api_v_main.
      lo_window->open( ).

    ENDIF.




  ENDIF.
ENDMETHOD.

method ONACTIONYES .


  wd_comp_controller->mass_chg_read( ).
*
  wd_comp_controller->gv_level = 'L0'.

  wd_this->fire_to_initiator_plg(
  ).


endmethod.

METHOD onactionyes_back .

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_nd_key_data->invalidate( ).

  DATA lo_nd_text_mass TYPE REF TO if_wd_context_node.
  lo_nd_text_mass = wd_context->get_child_node( name = wd_this->wdctx_text_mass ).
  lo_nd_text_mass->invalidate( ).

  DATA lo_nd_mass_chg_desc TYPE REF TO if_wd_context_node.
  lo_nd_mass_chg_desc = wd_context->get_child_node( name = wd_this->wdctx_mass_chg_desc ).
  lo_nd_mass_chg_desc->invalidate( ).

  wd_this->fire_to_search_plg(
  ).

ENDMETHOD.

endclass.
 