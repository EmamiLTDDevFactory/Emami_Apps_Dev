*=====================================================================*
* Intf.: if_v_bom_gp_init  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_BOM_GP_INIT> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160626
*=====================================================================*
interface if_v_bom_gp_init.
 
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
  constants:
    wdctx_bom_gp_stpo type string value `BOM_GP_STPO`.
  types:
    Element_bom_gp_stpo type /INOWITS/MB_STPO,
    Elements_bom_gp_stpo type 
       standard table of Element_bom_gp_stpo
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

  methods Get_alternatives_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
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
*            of usage   <006nzkgrk1f3y1dn4208fxcr1>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_BOM_GP_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONALTERNATIVES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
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
* Class: CL_V_BOM_GP_INIT_Ctr
* Purp.: definitions for application defined methods of controller
*        V_BOM_GP_INIT (VIEW)
* UDate: 20261208 160626
*=====================================================================*
class CL_V_BOM_GP_INIT_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_BOM_GP_INIT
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

  methods HANDLEFROM_BOM_GP_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONALTERNATIVES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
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
    wd_This             type ref to IF_V_BOM_GP_INIT,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_BOM_GP_INIT_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_BOM_GP_INIT> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160626
*=====================================================================*
class CL_V_BOM_GP_INIT_Ctr implementation.
 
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

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_bom_gp_mast.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_bom_gp_stpo.
  DATA lt_stpo TYPE        wd_this->elements_bom_gp_stpo.

  DATA lt_stpo_tab TYPE TABLE OF stpo.
  DATA ls_stpo_tab TYPE stpo.

  DATA lv_stlnr TYPE stnum.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_bom_gp_mast ).
  le_mast = ln_mast->get_element( ).

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_bom_gp_stpo ).
  le_stpo = ln_stpo->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  IF ls_mast IS NOT INITIAL.

    SELECT SINGLE stlnr
      FROM mast
      INTO lv_stlnr
     WHERE matnr EQ ls_mast-matnr
       AND werks EQ ls_mast-werks
       AND stlan EQ ls_mast-stlan.

    IF lv_stlnr IS NOT INITIAL.

      SELECT SINGLE exstl ztext
        FROM stzu
        INTO (ls_mast-exstl,ls_mast-ztext)
       WHERE stlnr = lv_stlnr
         AND stlan = ls_mast-stlan.

      le_mast->set_attribute(
        EXPORTING
          name  = 'EXSTL'
          value = ls_mast-exstl ).

      le_mast->set_attribute(
        EXPORTING
          name  = 'ZTEXT'
          value = ls_mast-ztext ).

    ENDIF.

    IF lv_stlnr IS NOT INITIAL.

      SELECT *
        FROM stpo
        INTO TABLE lt_stpo_tab
       WHERE stlnr EQ lv_stlnr.

      IF lt_stpo_tab IS NOT INITIAL.

        LOOP AT lt_stpo_tab INTO ls_stpo_tab.

          MOVE-CORRESPONDING ls_stpo_tab TO ls_stpo.
          MOVE ls_stpo_tab-stvkn TO ls_stpo-itmid.

          APPEND ls_stpo TO lt_stpo.

        ENDLOOP.

        ln_stpo->bind_table( lt_stpo ).

      ENDIF.

    ENDIF.

  ENDIF.

ENDMETHOD.

METHOD wddomodifyview . "#EC NEEDED
ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_BOM_GP_MAIN . "#EC NEEDED
endmethod.

METHOD onactionalternatives .

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_bom_gp_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_bom_gp_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  IF ls_mast IS NOT INITIAL.

    le_mast->set_static_attributes(
      EXPORTING
        static_attributes = ls_mast ).

    ln_mast->bind_structure( ls_mast ).

  ENDIF.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window_for_cmp_usage(
                     interface_view_name    = 'W_BOM_GP_ALTER'
                     component_usage_name   = 'EXT_CREATE_PROC1'
*                  title                  =
*                  close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                     ).

  lo_window->open( ).

ENDMETHOD.

method ONACTIONHELP .

  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
  DATA l_appl TYPE REF TO if_wd_application.

  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
  l_appl = l_api_componentcontroller->get_application( ).

  l_appl->open_help_center( ).

endmethod.

method ONACTIONITEM . "#EC NEEDED
endmethod.

method ONACTIONSUBITEMS . "#EC NEEDED
endmethod.

endclass.
 