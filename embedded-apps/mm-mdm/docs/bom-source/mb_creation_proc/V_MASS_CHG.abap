*=====================================================================*
* Intf.: if_v_mass_chg  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_MASS_CHG> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160646
*=====================================================================*
interface if_v_mass_chg.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  types:
    begin of Element_context,
      COUNT  type I,
    end of Element_context,  "#EC NEEDED
    Elements_context type 
       standard table of Element_context
       with default key. "#EC NEEDED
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
    wdctx_message type string value `MESSAGE`.
  types:
    begin of Element_message,
      MSGTY  type STRING,
    end of Element_message,  "#EC NEEDED
    Elements_message type 
       standard table of Element_message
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
  constants:
    wdctx_text_mass_chg type string value `TEXT_MASS_CHG`.
  types:
    begin of Element_text_mass_chg,
      HEADER  type CHAR255,
      ROADMAP  type TEXT50,
    end of Element_text_mass_chg,  "#EC NEEDED
    Elements_text_mass_chg type 
       standard table of Element_text_mass_chg
       with default key. "#EC NEEDED
  constants:
    wdctx_vis_mass_chg type string value `VIS_MASS_CHG`.
  types:
    begin of Element_vis_mass_chg,
      VIS_SEBDBACK  type WDUI_VISIBILITY,
      VIS_SUBMIT  type WDUI_VISIBILITY,
      VIS_REJECT  type WDUI_VISIBILITY,
      VIS_APPROVE  type WDUI_VISIBILITY,
      VIS_BACK  type WDUI_VISIBILITY,
      SPACE  type CHAR3,
      VIS_STPO  type WDUI_VISIBILITY,
    end of Element_vis_mass_chg,  "#EC NEEDED
    Elements_vis_mass_chg type 
       standard table of Element_vis_mass_chg
       with default key. "#EC NEEDED
  methods VALIDATION
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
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

  methods Get_approve_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_carry_mass_chg_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_delete_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_del_undo_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_deselect_all2_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_insert_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_reject_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_select_all2_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_sendback_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_submit_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_undo_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_approve_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_back_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_del_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_reject_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_sendback_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_submit_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o04z1eno3elb1urf7iu9pr>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <mass_alv>
**********
  methods  wd_cpifc_mass_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <mass_head_alv>
**********
  methods  wd_cpifc_mass_head_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <mass_alv>
**********
  methods  wd_cpuse_mass_alv
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <mass_head_alv>
**********
  methods  wd_cpuse_mass_head_alv
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_KEYDATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONAPPROVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCARRY_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDELETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDEL_UNDO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDESELECT_ALL2
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONINSERT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT_ALL2
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSENDBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONUNDO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_APPROVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_BACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_DEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_REJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SENDBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONBUTTONCLICK
    importing
      R_PARAM  type ref to If_Salv_Wd_Table_Function 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_complete_Plg  ."#EC NEEDED
  methods Fire_to_mass_keydata_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_MASS_CHG_Ctr
* Purp.: definitions for application defined methods of controller
*        V_MASS_CHG (VIEW)
* UDate: 20261208 160646
*=====================================================================*
class CL_V_MASS_CHG_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_MASS_CHG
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
      LV_ERROR  type Char1  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_KEYDATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONAPPROVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCARRY_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDELETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDEL_UNDO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDESELECT_ALL2
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONINSERT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT_ALL2
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSENDBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONUNDO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_APPROVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_BACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_DEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_REJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SENDBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONBUTTONCLICK
    importing
      R_PARAM  type ref to If_Salv_Wd_Table_Function 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_MASS_CHG,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_MASS_CHG_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_MASS_CHG> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160646
*=====================================================================*
class CL_V_MASS_CHG_Ctr implementation.
 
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

**  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.
**  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
**  DATA lv_value TYPE REF TO cl_salv_wd_config_table.
**
**  lo_cmp_usage =   wd_this->wd_cpuse_mass_head_alv( ).
**  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
**    lo_cmp_usage->create_component( ).
**  ENDIF.
**
**  lo_cmp_usage =   wd_this->wd_cpuse_mass_alv( ).
**  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
**    lo_cmp_usage->create_component( ).
**  ENDIF.
**
**
**  lo_interfacecontroller =   wd_this->wd_cpifc_mass_head_alv( ).
**  lv_value = lo_interfacecontroller->get_model(
**  ).
**
***  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
**  lo_interfacecontroller =   wd_this->wd_cpifc_mass_alv( ).
**
***  DATA lv_value TYPE REF TO cl_salv_wd_config_table.
**  lv_value = lo_interfacecontroller->get_model(
**  ).
**
**  lv_value->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).


ENDMETHOD.

METHOD wddomodifyview .


  DATA lo_el_context TYPE REF TO if_wd_context_element.
  DATA ls_context TYPE wd_this->element_context.
  DATA lv_count TYPE wd_this->element_context-count.

  lo_el_context = wd_context->get_element( ).

  DATA lo_nd_text_mass TYPE REF TO if_wd_context_node.
  DATA lo_el_text_mass TYPE REF TO if_wd_context_element.
  DATA lv_text TYPE wd_this->element_text_mass-text.

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  DATA lo_nd_mass_chg_desc TYPE REF TO if_wd_context_node.
  DATA lo_el_mass_chg_desc TYPE REF TO if_wd_context_element.
  DATA ls_mass_chg_desc TYPE wd_this->element_mass_chg_desc.

  DATA lo_nd_text_mass_chg TYPE REF TO if_wd_context_node.
  DATA lo_el_text_mass_chg TYPE REF TO if_wd_context_element.
  DATA ls_text_mass_chg TYPE wd_this->element_text_mass_chg.

  DATA lo_nd_vis_mass_chg TYPE REF TO if_wd_context_node.
  DATA lo_el_vis_mass_chg TYPE REF TO if_wd_context_element.
  DATA ls_vis_mass_chg TYPE wd_this->element_vis_mass_chg.

  lo_nd_vis_mass_chg = wd_context->get_child_node( name = wd_this->wdctx_vis_mass_chg ).
  lo_el_vis_mass_chg = lo_nd_vis_mass_chg->get_element( ).


  lo_nd_text_mass_chg = wd_context->get_child_node( name = wd_this->wdctx_text_mass_chg ).
  lo_el_text_mass_chg = lo_nd_text_mass_chg->get_element( ).


  lo_nd_text_mass = wd_context->get_child_node( name = wd_this->wdctx_text_mass ).
  lo_el_text_mass = lo_nd_text_mass->get_element( ).

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  IF lo_el_tabstrip1 IS NOT INITIAL.
    lo_el_tabstrip1->get_static_attributes(
      IMPORTING
        static_attributes = ls_tabstrip1 ).
  ENDIF.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  IF lo_el_key_data IS NOT INITIAL.
    lo_el_key_data->get_static_attributes(
      IMPORTING
        static_attributes = ls_key_data ).
  ENDIF.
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

  IF wd_comp_controller->gv_level EQ 'L0' AND
     wd_comp_controller->gv_wid   IS NOT INITIAL.

    ls_text_mass_chg-header       = 'BOM Mass Change : Initial Process'.
    ls_text_mass_chg-roadmap      = 'INITIATOR'.
    ls_vis_mass_chg-vis_submit    = 02.
    ls_vis_mass_chg-vis_sebdback  = 01.
    ls_vis_mass_chg-vis_approve   = 01.
    ls_vis_mass_chg-vis_reject    = 01.
    ls_vis_mass_chg-vis_back      = 01.
    ls_vis_mass_chg-space = '925'.

  ELSEIF "wd_comp_controller->gv_level EQ 'L0' AND
     wd_comp_controller->gv_wid   IS INITIAL.

    ls_text_mass_chg-header       = 'BOM Mass Change : Initial Process'.
    ls_text_mass_chg-roadmap      = 'INITIATOR'.
    ls_vis_mass_chg-vis_submit    = 02.
    ls_vis_mass_chg-vis_sebdback  = 01.
    ls_vis_mass_chg-vis_approve   = 01.
    ls_vis_mass_chg-vis_reject    = 01.
    ls_vis_mass_chg-vis_back      = 02.
    ls_vis_mass_chg-space = '845'.

  ELSEIF wd_comp_controller->gv_level EQ 'L1'.

    ls_text_mass_chg-header       = 'BOM Mass Change : Review Process'.
    ls_text_mass_chg-roadmap      = 'REVIEWER'.
    ls_vis_mass_chg-vis_submit    = 02.
    ls_vis_mass_chg-vis_sebdback  = 02.
    ls_vis_mass_chg-vis_approve   = 01.
    ls_vis_mass_chg-vis_reject    = 02.
    ls_vis_mass_chg-vis_back      = 01.
    ls_vis_mass_chg-space = '755'.

  ELSEIF wd_comp_controller->gv_level EQ 'DB'. "Dashboard

    ls_text_mass_chg-header = 'Bill Of Material Mass Change : Dashboard'.
    ls_vis_mass_chg-vis_submit    = 01.
    ls_vis_mass_chg-vis_sebdback  = 01.
    ls_vis_mass_chg-vis_approve   = 01.
    ls_vis_mass_chg-vis_reject    = 01.
    ls_vis_mass_chg-vis_back      = 01.

  ELSEIF wd_comp_controller->gv_level EQ 'L2'.

    ls_text_mass_chg-header       = 'BOM Mass Change : Approval Process'.
    ls_text_mass_chg-roadmap      = 'APPROVER'.
    ls_vis_mass_chg-vis_submit    = 01.
    ls_vis_mass_chg-vis_sebdback  = 02.
    ls_vis_mass_chg-vis_approve   = 02.
    ls_vis_mass_chg-vis_reject    = 02.
    ls_vis_mass_chg-vis_back      = 01.
    ls_vis_mass_chg-space = '750'.
  ENDIF.

  IF lo_el_text_mass IS NOT INITIAL.

    IF ls_tabstrip1-tables EQ 'STPO'.

      ls_vis_mass_chg-vis_stpo      = 02.

    ELSE.
      ls_vis_mass_chg-vis_stpo      = 01.

    ENDIF.


  ENDIF.

  IF wd_comp_controller->tabname EQ 'STPO'.

    ls_vis_mass_chg-vis_stpo      = 02.

  ELSE.
    ls_vis_mass_chg-vis_stpo      = 01.

  ENDIF.


  lo_el_text_mass_chg->set_static_attributes(
   static_attributes = ls_text_mass_chg ).

  lo_el_vis_mass_chg->set_static_attributes(
     static_attributes = ls_vis_mass_chg ).


  DATA lo_item                    TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  FIELD-SYMBOLS: <fs_data>  TYPE table.

  wd_comp_controller->get_node_info(
       EXPORTING
           io_node_name =   'MASS_ITEM'
       IMPORTING
           eo_node      =      lo_item
           ).

  wd_comp_controller->get_data(
   EXPORTING
     io_node  =   lo_item
     lv_lead  =   'X'
   IMPORTING
     eo_data  =   lo_item_data
 ).
  IF lo_item_data IS NOT INITIAL.

    ASSIGN lo_item_data->* TO <fs_data>.

  ENDIF.

  IF <fs_data> IS ASSIGNED.

    DESCRIBE TABLE <fs_data> LINES lv_count.

  ENDIF.

  IF lo_el_context IS NOT INITIAL.
    lo_el_context->set_attribute(
      name =  `COUNT`
      value = lv_count ).
  ENDIF.


  IF first_time IS NOT INITIAL.

    IF lo_el_text_mass IS NOT INITIAL.

      MOVE ls_tabstrip1-short_desc TO lv_text.

      lo_el_text_mass->set_attribute(
       name =  `TEXT`
       value = lv_text ).

    ENDIF.

    IF wd_comp_controller->tabname IS NOT INITIAL.

      SELECT SINGLE ddtext FROM dd02t
                           INTO lv_text
                           WHERE tabname = wd_comp_controller->tabname
                           AND ddlanguage = sy-langu.
      lo_el_text_mass->set_attribute(
       name =  `TEXT`
       value = lv_text ).

    ENDIF.

  ENDIF.



ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD validation .


*   get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lo_item                    TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.
  FIELD-SYMBOLS: <fs_data>  TYPE table.

  wd_comp_controller->get_node_info(
       EXPORTING
           io_node_name =   'MASS_ITEM'
       IMPORTING
           eo_node      =      lo_item
           ).

  wd_comp_controller->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  ASSIGN lo_item_data->* TO <fs_data>.

  IF  <fs_data> IS ASSIGNED.


    DATA lv_query TYPE string.

    MOVE 'select IS INITIAL' TO lv_query.

    DELETE <fs_data> WHERE (lv_query).

    IF <fs_data> IS INITIAL.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'Select atleast one material to proceed'.
      lv_error = 'X'.

    ENDIF.
  ENDIF.
ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

METHOD handlefrom_keydata .

  DATA lo_nd_vis_mass_chg TYPE REF TO if_wd_context_node.
  DATA lo_el_vis_mass_chg TYPE REF TO if_wd_context_element.
  DATA ls_vis_mass_chg TYPE wd_this->element_vis_mass_chg.

  DATA lo_nd_text_mass_chg TYPE REF TO if_wd_context_node.
  DATA lo_el_text_mass_chg TYPE REF TO if_wd_context_element.
  DATA ls_text_mass_chg TYPE wd_this->element_text_mass_chg.

  lo_nd_text_mass_chg = wd_context->get_child_node( name = wd_this->wdctx_text_mass_chg ).
  lo_el_text_mass_chg = lo_nd_text_mass_chg->get_element( ).

  lo_nd_vis_mass_chg = wd_context->get_child_node( name = wd_this->wdctx_vis_mass_chg ).
  lo_el_vis_mass_chg = lo_nd_vis_mass_chg->get_element( ).

  ls_text_mass_chg-header = 'BOM Mass Change : Initial Process '.
  ls_text_mass_chg-roadmap = 'INITIATOR'.

  lo_el_text_mass_chg->set_static_attributes(
   static_attributes = ls_text_mass_chg ).

  ls_vis_mass_chg-vis_back = 02.
  ls_vis_mass_chg-vis_approve = 01.
  ls_vis_mass_chg-vis_reject = 01.
  ls_vis_mass_chg-vis_sebdback = 01.
  ls_vis_mass_chg-vis_submit = 02.
  ls_vis_mass_chg-space = '835'.


  lo_el_vis_mass_chg->set_static_attributes(
     static_attributes = ls_vis_mass_chg ).


ENDMETHOD.

METHOD onactionapprove .


  DATA lv_error TYPE char1.

  wd_this->validation(
  IMPORTING
    lv_error = lv_error ).

  wd_comp_controller->validation_mbx(
 IMPORTING
   ev_err = lv_error ).

  IF lv_error IS INITIAL.

    DATA lt_text TYPE string_table.

    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.
    DATA lt_buttons        TYPE        wdr_popup_button_list.
    DATA ls_canc_action    TYPE        wdr_popup_button_action.
    DATA l_api             TYPE REF TO if_wd_view_controller.

    lo_api_component           = wd_comp_controller->wd_get_api( ).
    lo_window_manager          = lo_api_component->get_window_manager( ).
* create the cancel icon, but without any action handler
    ls_canc_action-action_name = '*'.
* Simple example, see docu of method create_and_open_popup for details
    lt_buttons                 = lo_window_manager->get_buttons_ok(
*    default_button       = if_wd_window=>co_button_ok
     ).
    INSERT ` `  INTO TABLE lt_text.
    INSERT `Do you want to Approve the Request?` INTO TABLE lt_text.
    INSERT `Please click Yes to Continue No to Cancel` INTO TABLE lt_text.

    CALL METHOD lo_window_manager->create_popup_to_confirm
      EXPORTING
        text           = lt_text
        button_kind    = 4
        message_type   = 1
*       close_button   = ABAP_TRUE
        window_title   = 'Approve:  Confirmation'
*       window_left_position =
*       window_top_position  =
*       window_position      =
*       window_width   =
*       window_height  =
        default_button = 7
      RECEIVING
        result         = lo_window.
    l_api = wd_this->wd_get_api( ).

    lo_window->subscribe_to_button_event(
        EXPORTING action_name = 'YES_APPROVE'
                   button_text = 'Yes'
                  action_view = l_api
                  button      = if_wd_window=>co_button_yes ).

    lo_window->open( ).

  ENDIF.

ENDMETHOD.

METHOD onactionback .
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA lt_buttons        TYPE wdr_popup_button_list.
  DATA ls_canc_action    TYPE wdr_popup_button_action.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lt_text TYPE string_table.
  DATA ls_text TYPE string.

  lo_api_component           = wd_comp_controller->wd_get_api( ).
  lo_window_manager          = lo_api_component->get_window_manager( ).
  ls_canc_action-action_name = '*'.
  lt_buttons                 = lo_window_manager->get_buttons_ok(
   ).

  l_api = wd_this->wd_get_api( ).

  MOVE 'You will be navigated to keydata screen. Do you want to continue ?' TO ls_text.

  APPEND ls_text TO lt_text.

  CALL METHOD lo_window_manager->create_popup_to_confirm
    EXPORTING
      text           = lt_text
      button_kind    = 4
      message_type   = 2
      close_button   = abap_true
      window_title   = 'Back: Confirmation '
*     window_left_position =
*     window_top_position  =
*     window_position      =
*     window_width   =
*     window_height  =
      default_button = 7
    RECEIVING
      result         = lo_window.

  lo_window->subscribe_to_button_event(
      EXPORTING action_name = 'YES_BACK'
                 button_text = 'Yes'
                action_view = l_api
                button      = if_wd_window=>co_button_yes ).

  lo_window->open( ).
ENDMETHOD.

method ONACTIONCARRY_MASS_CHG .

    wd_comp_controller->carry_mass_cng( ).

endmethod.

METHOD onactiondelete .


  DATA lv_error TYPE char1.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <lt_item1>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <ls_item1>   TYPE          any.

  DATA: lo_item_data TYPE REF TO data.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA lv_query      TYPE string.
  DATA lv_count TYPE i.

  wd_comp_controller->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_comp_controller->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  ASSIGN lo_item_data->* TO <lt_item>.

  MOVE 'select IS not INITIAL' TO lv_query.

  CLEAR lv_error.
  CLEAR lv_count.

  LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).

  ENDLOOP.

  IF sy-subrc NE 0.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Select atleast one material to delete'.
    lv_error = 'X'.
    EXIT.

  ENDIF.

  CLEAR lv_query.
  CONCATENATE 'VBKZ eq ' '''' 'D' '''' ' and select is not initial' INTO lv_query RESPECTING BLANKS.

  LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Selected component is already marked for delete'.
    lv_error = 'X'.
    EXIT.
  ENDLOOP.

  IF lv_error IS INITIAL.
    DATA lt_text TYPE string_table.

    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.
    DATA lt_buttons        TYPE        wdr_popup_button_list.
    DATA ls_canc_action    TYPE        wdr_popup_button_action.
    DATA l_api             TYPE REF TO if_wd_view_controller.

    lo_api_component           = wd_comp_controller->wd_get_api( ).
    lo_window_manager          = lo_api_component->get_window_manager( ).
* create the cancel icon, but without any action handler
    ls_canc_action-action_name = '*'.
* Simple example, see docu of method create_and_open_popup for details
    lt_buttons                 = lo_window_manager->get_buttons_ok(
*    default_button       = if_wd_window=>co_button_ok
     ).
    INSERT ` `  INTO TABLE lt_text.
    INSERT `Do you want to delete the selected component(s)?` INTO TABLE lt_text.
    INSERT `Please click Yes to Continue No to Cancel` INTO TABLE lt_text.

    CALL METHOD lo_window_manager->create_popup_to_confirm
      EXPORTING
        text           = lt_text
        button_kind    = 4
        message_type   = 1
*       close_button   = ABAP_TRUE
        window_title   = 'Delete:  Confirmation'
*       window_left_position =
*       window_top_position  =
*       window_position      =
*       window_width   =
*       window_height  =
        default_button = 7
      RECEIVING
        result         = lo_window.
    l_api = wd_this->wd_get_api( ).

    lo_window->subscribe_to_button_event(
        EXPORTING action_name = 'YES_DEL'
                   button_text = 'Yes'
                  action_view = l_api
                  button      = if_wd_window=>co_button_yes ).

    lo_window->open( ).


  ENDIF.



ENDMETHOD.

METHOD onactiondel_undo .

  DATA lv_error TYPE char1.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <lt_item1>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <ls_item1>   TYPE          any.
  FIELD-SYMBOLS: <lv_value>   TYPE          any.
  FIELD-SYMBOLS: <lv_value1>   TYPE         any.
  FIELD-SYMBOLS: <lv_value2>   TYPE         any.
  FIELD-SYMBOLS: <lv_value5>   TYPE         any.

  DATA: lo_item_data TYPE REF TO data.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA lv_query      TYPE string.
  DATA lv_count TYPE i.

  wd_comp_controller->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_comp_controller->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  ASSIGN lo_item_data->* TO <lt_item>.

  MOVE 'select IS not INITIAL' TO lv_query.

  CLEAR lv_error.
  CLEAR lv_count.

  LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).

  ENDLOOP.

  IF sy-subrc NE 0.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Select atleast one deleted component to undo'.
    lv_error = 'X'.
    EXIT.

  ENDIF.

  CLEAR lv_query.
  CONCATENATE 'VBKZ ne ' '''' 'D' '''' ' and select IS not INITIAL' INTO lv_query RESPECTING BLANKS.

  LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Select deleted component to undo'.
    lv_error = 'X'.
    EXIT.

  ENDLOOP.

  IF lv_error IS INITIAL.

    CLEAR lv_query.
    CONCATENATE 'VBKZ eq ' '''' 'D' '''' ' and select IS not INITIAL' INTO lv_query RESPECTING BLANKS.

    LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).

      ASSIGN COMPONENT 'STLNR' OF STRUCTURE <ls_item> TO <lv_value1>.
      ASSIGN COMPONENT 'STLKN' OF STRUCTURE <ls_item> TO <lv_value2>.
      ASSIGN COMPONENT 'STPOZ' OF STRUCTURE <ls_item> TO <lv_value5>.

      ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <ls_item> TO <lv_value>.
*    MOVE ' ' TO <lv_value>.
      IF <lv_value> IS  ASSIGNED.
        CLEAR <lv_value>.
      ENDIF.

    ENDLOOP.

    IF <lt_item> IS NOT INITIAL.
      lo_item->bind_table( <lt_item> ).
    ENDIF.

    CLEAR lv_query.
    CONCATENATE 'VBKZ eq ' '''' 'D' '''' ' and '
                'stlnr eq <lv_value1> and stlkn eq <lv_value2> and stpoz eq <lv_value5>'
                 INTO lv_query RESPECTING BLANKS.

    DELETE wd_comp_controller->gt_mbx_del WHERE (lv_query)." where


  ENDIF.

ENDMETHOD.

method ONACTIONDESELECT_ALL2 .

   wd_comp_controller->select_deselect( EXPORTING lv_select = ' ').

endmethod.

METHOD onactioninsert .

  DATA lv_error TYPE char1.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <lt_item1>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <ls_item1>   TYPE          any.

  DATA: lo_item_data TYPE REF TO data.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA lv_query      TYPE string.
  DATA lv_count TYPE i.

  wd_comp_controller->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_comp_controller->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  ASSIGN lo_item_data->* TO <lt_item>.

  MOVE 'select IS not INITIAL' TO lv_query.

  CLEAR lv_error.
  CLEAR lv_count.

  LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).
    lv_count = lv_count + 1.
    IF lv_count GT 1.
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'Select any one material to insert'.
      lv_error = 'X'.
      EXIT.

    ENDIF.

  ENDLOOP.

  IF sy-subrc NE 0.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Select any one material to insert'.
    lv_error = 'X'.
    EXIT.

  ENDIF.

  IF lv_error IS INITIAL.

    wd_comp_controller->mbx_insert( ).

  ENDIF.


ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

METHOD onactionreject .

  DATA lo_api_controller      TYPE REF TO if_wd_controller.
  DATA lo_message_manager     TYPE REF TO if_wd_message_manager.
  DATA lo_window_manager      TYPE REF TO if_wd_window_manager.
  DATA lo_api_component       TYPE REF TO if_wd_component.
  DATA lo_window              TYPE REF TO if_wd_window.
  DATA lo_api_v_main          TYPE REF TO if_wd_view_controller.
  DATA lt_string              TYPE        string_table.
  DATA ls_string              TYPE        string.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_api_v_main     = wd_this->wd_get_api( ).

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  wd_comp_controller->read_comment(
   IMPORTING
     ev_comment = DATA(lv_comment) ).

  IF lv_comment IS INITIAL.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please enter comments'.
    EXIT.
  ENDIF.

  ls_string = 'Do you want to Reject? Click Yes to Continue or No to Cancel'.
  INSERT ls_string INTO TABLE lt_string.

  " Method to create Confirmation POP UP
  CALL METHOD lo_window_manager->create_popup_to_confirm
    EXPORTING
      text         = lt_string
      message_type = if_wd_window=>co_msg_type_question
      button_kind  = if_wd_window=>co_buttons_yesno
      window_title = 'Reject : Confirmation'
    RECEIVING
      result       = lo_window.

  " Method to call Action 'YES'
  CALL METHOD lo_window->subscribe_to_button_event
    EXPORTING
      button      = if_wd_window=>co_button_yes
      tooltip     = 'Reject'
      action_name = 'YES_REJECT'
      action_view = lo_api_v_main.
  lo_window->open( ).

  CALL METHOD lo_window->subscribe_to_button_event
    EXPORTING
      button      = if_wd_window=>co_button_no
      tooltip     = 'No'
      action_name = 'NO'
      action_view = lo_api_v_main.
  lo_window->open( ).

ENDMETHOD.

method ONACTIONSELECT_ALL2 .

  wd_comp_controller->select_deselect( EXPORTING lv_select = 'X').

endmethod.

METHOD onactionsendback .

  DATA lv_error TYPE char1.

  wd_this->validation(
  IMPORTING
    lv_error = lv_error ).

  wd_comp_controller->validation_mbx(
 IMPORTING
   ev_err = lv_error ).

  IF lv_error IS INITIAL.

    DATA lt_text TYPE string_table.

    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.
    DATA lt_buttons        TYPE        wdr_popup_button_list.
    DATA ls_canc_action    TYPE        wdr_popup_button_action.
    DATA l_api             TYPE REF TO if_wd_view_controller.

    lo_api_component           = wd_comp_controller->wd_get_api( ).
    lo_window_manager          = lo_api_component->get_window_manager( ).
* create the cancel icon, but without any action handler
    ls_canc_action-action_name = '*'.
* Simple example, see docu of method create_and_open_popup for details
    lt_buttons                 = lo_window_manager->get_buttons_ok(
*    default_button       = if_wd_window=>co_button_ok
     ).
    INSERT ` `  INTO TABLE lt_text.
    INSERT `Do you want to Sendback the Request?` INTO TABLE lt_text.
    INSERT `Please click Yes to Continue No to Cancel` INTO TABLE lt_text.

    CALL METHOD lo_window_manager->create_popup_to_confirm
      EXPORTING
        text           = lt_text
        button_kind    = 4
        message_type   = 1
*       close_button   = ABAP_TRUE
        window_title   = 'Sendback:  Confirmation'
*       window_left_position =
*       window_top_position  =
*       window_position      =
*       window_width   =
*       window_height  =
        default_button = 7
      RECEIVING
        result         = lo_window.
    l_api = wd_this->wd_get_api( ).

    lo_window->subscribe_to_button_event(
        EXPORTING action_name = 'YES_SENDBACK'
                   button_text = 'Yes'
                  action_view = l_api
                  button      = if_wd_window=>co_button_yes ).

    lo_window->open( ).

  ENDIF.
ENDMETHOD.

METHOD onactionsubmit .

  DATA lv_error TYPE char1.

  wd_this->validation(
  IMPORTING
    lv_error = lv_error ).

  wd_comp_controller->validation_mbx(
  IMPORTING
    ev_err = lv_error ).

  IF lv_error IS INITIAL.

    DATA lt_text TYPE string_table.

    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.
    DATA lt_buttons        TYPE        wdr_popup_button_list.
    DATA ls_canc_action    TYPE        wdr_popup_button_action.
    DATA l_api             TYPE REF TO if_wd_view_controller.

    lo_api_component           = wd_comp_controller->wd_get_api( ).
    lo_window_manager          = lo_api_component->get_window_manager( ).
* create the cancel icon, but without any action handler
    ls_canc_action-action_name = '*'.
* Simple example, see docu of method create_and_open_popup for details
    lt_buttons                 = lo_window_manager->get_buttons_ok(
*    default_button       = if_wd_window=>co_button_ok
     ).
    INSERT ` `  INTO TABLE lt_text.
    INSERT `Do you want to Submit the Request?` INTO TABLE lt_text.
    INSERT `Please click Yes to Continue No to Cancel` INTO TABLE lt_text.

    CALL METHOD lo_window_manager->create_popup_to_confirm
      EXPORTING
        text           = lt_text
        button_kind    = 4
        message_type   = 1
*       close_button   = ABAP_TRUE
        window_title   = 'Submit:  Confirmation'
*       window_left_position =
*       window_top_position  =
*       window_position      =
*       window_width   =
*       window_height  =
        default_button = 7
      RECEIVING
        result         = lo_window.
    l_api = wd_this->wd_get_api( ).

    lo_window->subscribe_to_button_event(
        EXPORTING action_name = 'YES'
                   button_text = 'Yes'
                  action_view = l_api
                  button      = if_wd_window=>co_button_yes ).

    lo_window->open( ).

  ENDIF.

ENDMETHOD.

method ONACTIONUNDO .

  wd_comp_controller->mass_chg_read( ).

endmethod.

METHOD onactionyes .

  wd_comp_controller->submit_mass_chg( IMPORTING lv_error = DATA(lv_error) ).

  IF lv_error IS INITIAL.

    DATA lv_transid TYPE /inowits/transid.

    DATA lo_nd_message TYPE REF TO if_wd_context_node.
    DATA lo_el_message TYPE REF TO if_wd_context_element.
    DATA ls_message TYPE wd_this->element_message.
    DATA lv_msgty TYPE wd_this->element_message-msgty.

    lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
    lo_el_message = lo_nd_message->get_element( ).

    lv_transid  = wd_comp_controller->gv_trans.

    SHIFT lv_transid LEFT DELETING LEADING '0'.

    IF  wd_comp_controller->gv_c_level EQ 'I'. "added by vishali.

      CONCATENATE 'Mass BOM change request has been raised successfully with ref. to transaction ID is '
                  lv_transid
             INTO lv_msgty SEPARATED BY space.

    ELSEIF  wd_comp_controller->gv_c_level EQ 'R'. "added by vishali.

      CONCATENATE 'Mass BOM change request has been reviewed successfully with ref to transaction ID is '
               lv_transid
          INTO lv_msgty SEPARATED BY space.

    ENDIF.

    lo_el_message->set_attribute(
      name =  `MSGTY`
      value =  lv_msgty  ).


    wd_this->fire_to_complete_plg(
    ).

  ENDIF.

ENDMETHOD.

METHOD onactionyes_approve .

  wd_comp_controller->approve_mass_chg( IMPORTING lv_error = DATA(lv_error) ).


  IF lv_error IS INITIAL.

    DATA lv_transid TYPE /inowits/transid.

    DATA lo_nd_message TYPE REF TO if_wd_context_node.
    DATA lo_el_message TYPE REF TO if_wd_context_element.
    DATA ls_message TYPE wd_this->element_message.
    DATA lv_msgty TYPE wd_this->element_message-msgty.

    lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
    lo_el_message = lo_nd_message->get_element( ).

    lv_transid  = wd_comp_controller->gv_trans.

    SHIFT lv_transid LEFT DELETING LEADING '0'.


    CONCATENATE 'Mass BOM change request has been approved successfully with ref. to transaction ID is '
                lv_transid
           INTO lv_msgty SEPARATED BY space.

    lo_el_message->set_attribute(
      name =  `MSGTY`
      value =  lv_msgty  ).


    wd_this->fire_to_complete_plg(
    ).

  ENDIF.
ENDMETHOD.

method ONACTIONYES_BACK .


    wd_this->fire_to_mass_keydata_plg(
    ).

endmethod.

method ONACTIONYES_DEL .

   wd_comp_controller->mbx_delete( ).

endmethod.

METHOD onactionyes_reject .

  DATA lv_error TYPE char1.


  wd_comp_controller->reject_mass_chg( IMPORTING lv_error = lv_error ).

  IF lv_error IS INITIAL.

    DATA lv_transid TYPE /inowits/transid.

    DATA lo_nd_message TYPE REF TO if_wd_context_node.
    DATA lo_el_message TYPE REF TO if_wd_context_element.
    DATA ls_message TYPE wd_this->element_message.
    DATA lv_msgty TYPE wd_this->element_message-msgty.

    lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
    lo_el_message = lo_nd_message->get_element( ).

    lv_transid  = wd_comp_controller->gv_trans.

    SHIFT lv_transid LEFT DELETING LEADING '0'.


    CONCATENATE 'Mass BOM change request has been rejected successfully with ref. to transaction ID is '
                lv_transid
           INTO lv_msgty SEPARATED BY space.

    lo_el_message->set_attribute(
      name =  `MSGTY`
      value =  lv_msgty  ).


    wd_this->fire_to_complete_plg(
    ).

  ENDIF.



ENDMETHOD.

METHOD onactionyes_sendback .

  wd_comp_controller->sendback_mass_chg( IMPORTING lv_error = DATA(lv_error) ).


  IF lv_error IS INITIAL.

    DATA lv_transid TYPE /inowits/transid.

    DATA lo_nd_message TYPE REF TO if_wd_context_node.
    DATA lo_el_message TYPE REF TO if_wd_context_element.
    DATA ls_message TYPE wd_this->element_message.
    DATA lv_msgty TYPE wd_this->element_message-msgty.

    lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
    lo_el_message = lo_nd_message->get_element( ).

    lv_transid  = wd_comp_controller->gv_trans.

    SHIFT lv_transid LEFT DELETING LEADING '0'.


    CONCATENATE 'Mass BOM change request has been sendback successfully with ref. to transaction ID is '
                lv_transid
           INTO lv_msgty SEPARATED BY space.

    lo_el_message->set_attribute(
      name =  `MSGTY`
      value =  lv_msgty  ).


    wd_this->fire_to_complete_plg(
    ).

  ENDIF.
ENDMETHOD.

method ONACTIONYES_SUBMIT . "#EC NEEDED


endmethod.

METHOD onbuttonclick .

  DATA temp TYPE string.
  temp = r_param->id.

  CASE temp.
    WHEN 'LBTN1'.
      wd_this->onactionselect_all2( wdevent ).
    WHEN 'LBTN2'.
      wd_this->onactiondeselect_all2( wdevent ).
    WHEN 'LBTN3'.
      wd_this->onactioninsert( wdevent ).
    WHEN 'LBTN4'.
      wd_this->onactiondelete( wdevent ).
    WHEN 'LBTN5'.
      wd_this->onactiondel_undo( wdevent ).
  ENDCASE.

ENDMETHOD.

endclass.
 