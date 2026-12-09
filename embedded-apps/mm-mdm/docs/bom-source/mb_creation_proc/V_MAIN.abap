*=====================================================================*
* Intf.: if_v_main  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_MAIN> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160721
*=====================================================================*
interface if_v_main.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_alt type string value `ALT`.
  types:
    begin of Element_alt,
      STLAL  type STLAL,
    end of Element_alt,  "#EC NEEDED
    Elements_alt type 
       standard table of Element_alt
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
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
    wdctx_search_out type string value `SEARCH_OUT`.
  types:
    begin of Element_search_out,
      MATNR  type STRING,
      MAKTX  type MAKTX,
      WERKS  type WERKS_D,
      WTEXT  type WTEXT,
      STLAN  type /INOWITS/MB_MAST-STLAN,
      STLNR  type STRING,
      STLAL  type /INOWITS/MB_MAST-STLAL,
      ANDAT  type /INOWITS/MB_MAST-ANDAT,
      ANNAM  type /INOWITS/MB_MAST-ANNAM,
      EXTWG  type EXTWG,
    end of Element_search_out,  "#EC NEEDED
    Elements_search_out type 
       standard table of Element_search_out
       with default key. "#EC NEEDED
  constants:
    wdctx_stpo_row_sle type string value `STPO_ROW_SLE`.
  types:
    begin of Element_stpo_row_sle,
      SELMODE  type WDUI_TSMODE,
      VAR_BOM_BTN  type WDY_BOOLEAN,
    end of Element_stpo_row_sle,  "#EC NEEDED
    Elements_stpo_row_sle type 
       standard table of Element_stpo_row_sle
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
  constants:
    wdctx_var_matnr type string value `VAR_MATNR`.
  types:
    begin of Element_var_matnr,
      MATNR  type MATNR,
    end of Element_var_matnr,  "#EC NEEDED
    Elements_var_matnr type 
       standard table of Element_var_matnr
       with default key. "#EC NEEDED
  constants:
    wdctx_var_visi type string value `VAR_VISI`.
  types:
    begin of Element_var_visi,
      VARIENT  type WDY_BOOLEAN,
      VISI_TABLE  type WDY_BOOLEAN,
      VISI_CREATE  type WDY_BOOLEAN,
    end of Element_var_visi,  "#EC NEEDED
    Elements_var_visi type 
       standard table of Element_var_visi
       with default key. "#EC NEEDED
  methods AUTH_CHECK
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods DESCRIPTION  ."#EC NEEDED
  methods GET_VAR_BOM_DETAILS  ."#EC NEEDED
  methods VALIDATION
    importing
      FIRST_TIME  type Wdy_Boolean default abap_true
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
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

  methods Get_cancel_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_copy_sel_varient_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_goto_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_varient_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_var_enable_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_cancel_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_varient_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gj5zpqwof7yg>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <create_ui>
**********
  methods  wd_cpifc_create_ui
    returning
      value(Result) type ref to /inowits/iwci_mb_create_ui.      "#EC NEEDED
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

  methods HANDLEFROM_INITIATOR
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEMAIN_INIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEOUT_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCANCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOPY_SEL_VARIENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGOTO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO_VARIENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONVAR_ENABLE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CANCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_VARIENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_main_out_Plg  ."#EC NEEDED
  methods Fire_search_Plg  ."#EC NEEDED
  methods Fire_to_varient_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_MAIN_Ctr
* Purp.: definitions for application defined methods of controller
*        V_MAIN (VIEW)
* UDate: 20261208 160721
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
  methods AUTH_CHECK
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods DESCRIPTION  ."#EC NEEDED
  methods GET_VAR_BOM_DETAILS  ."#EC NEEDED
  methods VALIDATION
    importing
      FIRST_TIME  type Wdy_Boolean default abap_true
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_INITIATOR
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEMAIN_INIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEOUT_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCANCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOPY_SEL_VARIENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGOTO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO_VARIENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONVAR_ENABLE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CANCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_VARIENT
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
* UDate: 20261208 160721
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

METHOD wddoinit .
  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap    TYPE wd_this->element_roadmap.

  DATA lo_nd_mast    TYPE REF TO if_wd_context_node.
  DATA lo_el_mast    TYPE REF TO if_wd_context_element.
  DATA ls_mast       TYPE wd_this->element_mast.
  DATA lv_werks      TYPE wd_this->element_mast-werks.

  wd_comp_controller->get_plant( ).

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP' ).

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).


IF wd_comp_controller->gv_copy_b EQ abap_false .
  IF wd_comp_controller->gv_varient_flag EQ abap_false.
    lo_el_mast->set_attribute(
      name =  `WERKS`
    value = wd_comp_controller->gv_werks ).
  ENDIF.
ENDIF.

  "Added by Abhi to set the Usage.
***  lo_nd_mast->set_attribute( EXPORTING name = 'STLAN' value = 1 ).  commented by vishali
  "End.

  "*****************************************************************************
  "*****************************************************************************
  "*****************************************************************************

*  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
*  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
*  DATA ls_roadmap    TYPE wd_this->element_roadmap.
*
*  DATA lo_nd_mast    TYPE REF TO if_wd_context_node.
*  DATA lo_el_mast    TYPE REF TO if_wd_context_element.
*  DATA ls_mast       TYPE wd_this->element_mast.
*  DATA lv_werks      TYPE wd_this->element_mast-werks.
*
*  wd_comp_controller->get_plant( ).
*
*  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
*  lo_el_roadmap = lo_nd_roadmap->get_element( ).
*
*  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP' ).
*
*  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  lo_el_mast = lo_nd_mast->get_element( ).
*
*  if wd_comp_controller->gv_varient_flag eq abap_false.
*  lo_el_mast->set_attribute(
*    name =  `WERKS`
*  value = wd_comp_controller->gv_werks ).
*  ENDIF.
*
*  "Added by Abhi to set the Usage.
*  lo_nd_mast->set_attribute( EXPORTING name = 'STLAN' VALUE = 1 ).
*  "End.




ENDMETHOD.

METHOD wddomodifyview .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
*    wd_this->description( ).


  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_mast.
  DATA lv_stlan TYPE wd_this->element_mast-stlan.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  DATA ln_text   TYPE REF TO if_wd_context_node.
  DATA le_text   TYPE REF TO if_wd_context_element.
  DATA ls_text   TYPE        wd_this->element_text.

  DATA lv_maktx  TYPE        maktx.
  DATA lv_plant  TYPE        wtext.
  DATA lv_antxt  TYPE        antxt.

  "Added by ABhi on 6/Oct/15.
  DATA ln_alt TYPE REF TO if_wd_context_node.
  DATA lv_alt TYPE stlal.

  ln_alt = wd_context->get_child_node( name = wd_this->wdctx_alt ).
  "End

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

IF ( wd_comp_controller->gv_copy_b EQ abap_true ) AND first_time EQ abap_true.
  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
  DATA lt_search_out TYPE wd_this->elements_search_out.
  DATA lt_search_g      TYPE wdr_context_element_set.
  DATA ls_search_out    TYPE        wd_this->element_search_out.

  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  lo_nd_search_out->get_static_attributes_table( IMPORTING table = lt_search_out ).


IF lt_search_out IS NOT INITIAL.

lo_nd_search_out->get_selected_elements(
RECEIVING
set   = lt_search_g ).
DESCRIBE TABLE lt_search_g LINES DATA(lv_line).
IF lv_line GT 1.
CALL METHOD lo_message_manager->report_error_message
EXPORTING
message_text = 'Select Only Single Line for BOM Copy'.
ELSE.
IF lt_search_g IS NOT INITIAL.
LOOP AT lt_search_g INTO DATA(wa_search_g).
    CALL METHOD wa_search_g->get_static_attributes
        IMPORTING
          static_attributes = ls_search_out.
ENDLOOP.

ELSE.

LOOP AT lt_search_out INTO ls_search_out.

ENDLOOP.

ENDIF.

IF ls_search_out IS NOT INITIAL.
  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).
 MOVE-CORRESPONDING ls_search_out TO ls_mast.

         CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = ls_mast-matnr
          IMPORTING
            output = ls_mast-matnr.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).
  le_mast->set_static_attributes(
     static_attributes = ls_mast ).


ENDIF.
ENDIF.
ENDIF.
    ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
    le_text = ln_text->get_element( ).

    IF ls_mast-matnr IS NOT INITIAL.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
        WHERE matnr EQ ls_mast-matnr
        AND spras EQ 'EN'.

      IF sy-subrc EQ 0.

        ln_text->set_attribute(
          EXPORTING
            name = 'MAKTX'
            value = lv_maktx ).

      ENDIF.

    ENDIF.

    IF ls_search_out-werks IS NOT INITIAL.

      SELECT SINGLE name1
        FROM t001w
        INTO lv_plant
        WHERE werks EQ ls_search_out-werks.

      IF lv_plant IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'WTEXT'
            value = lv_plant ).

      ENDIF.

    ENDIF.

    IF ls_search_out-stlan IS NOT INITIAL.

      SELECT SINGLE antxt
        FROM t416t
        INTO lv_antxt
        WHERE stlan EQ ls_search_out-stlan
          AND spras EQ 'EN'.

      IF lv_antxt IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'ANTXT'
            value = lv_antxt ).

      ENDIF.

    ENDIF.


ELSE.

  wd_comp_controller->gv_flag = 'X'.

  IF le_mast IS NOT INITIAL.

    le_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).

****
****    IF ls_mast-stlan IS INITIAL.
****      IF le_mast IS NOT INITIAL.
****        le_mast->set_attribute(
****      name =  `STLAN`
****      value =  '1' ).
****      ENDIF.
****    ENDIF.

    ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
    le_text = ln_text->get_element( ).

    IF ls_mast-matnr IS NOT INITIAL.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
        WHERE matnr EQ ls_mast-matnr
        AND spras EQ 'EN'.

      IF sy-subrc EQ 0.

        ln_text->set_attribute(
          EXPORTING
            name = 'MAKTX'
            value = lv_maktx ).

      ENDIF.

    ENDIF.

    IF ls_mast-werks IS NOT INITIAL.

      SELECT SINGLE name1
        FROM t001w
        INTO lv_plant
        WHERE werks EQ ls_mast-werks.

      IF lv_plant IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'WTEXT'
            value = lv_plant ).

      ENDIF.

    ENDIF.

    IF ls_mast-stlan IS NOT INITIAL.

      SELECT SINGLE antxt
        FROM t416t
        INTO lv_antxt
        WHERE stlan EQ ls_mast-stlan
          AND spras EQ 'EN'.

      IF lv_antxt IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'ANTXT'
            value = lv_antxt ).

      ENDIF.

    ENDIF.

  ENDIF.


ENDIF.

***  "Added by Abhi on 6/oct/15.
***  IF ls_mast-matnr IS NOT INITIAL
***    AND ls_mast-werks IS NOT INITIAL
***    AND ls_mast-stlan IS NOT INITIAL.
***
****    DATA: LV_WERKS_T TYPE werks_D.
****
****    SELECT SINGLE werks
****      FROM MARC
****      INTO LV_WERKS_T
****      WHERE matnr = ls_mast-matnr
****      AND werks = ls_mast-werks.
****
****      IF SY-subrc EQ 4.
****
****      ENDIF.
****
***
***    SELECT MAX( stlal )
***      FROM mast
***      INTO lv_alt
***      WHERE matnr = ls_mast-matnr
***      AND werks = ls_mast-werks
***      AND stlan = ls_mast-stlan.
***
***    IF lv_alt IS NOT INITIAL.
***      add 1 to lv_alt.
***
***      ln_alt->set_attribute(
***      EXPORTING
***        name = 'STLAL'
***        value = lv_alt ).
***    ELSE.
***  ln_alt->set_attribute(
***EXPORTING
***  name = 'STLAL'
***  value = 1 ).

***    ENDIF.
***  ENDIF.

  "End
  "********************************************************************************
  "********************************************************************************
  "********************************************************************************
**  wd_this->description( ).
*
*
*  DATA ln_mast   TYPE REF TO if_wd_context_node.
*  DATA le_mast   TYPE REF TO if_wd_context_element.
*  DATA ls_mast   TYPE        wd_this->element_mast.
*
*  DATA ln_text   TYPE REF TO if_wd_context_node.
*  DATA le_text   TYPE REF TO if_wd_context_element.
*  DATA ls_text   TYPE        wd_this->element_text.
*
*  DATA lv_maktx  TYPE        maktx.
*  DATA lv_plant  TYPE        wtext.
*  DATA lv_antxt  TYPE        antxt.
*
*  "Added by ABhi on 6/Oct/15.
*  DATA ln_alt TYPE REF TO if_wd_context_node.
*  DATA lv_alt TYPE stlal.
*
*  ln_alt = wd_context->get_child_node( name = wd_this->wdctx_alt ).
*  "End
*
*** get message manager
**  DATA lo_api_controller     TYPE REF TO if_wd_controller.
**  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
**
**  lo_api_controller ?= wd_this->wd_get_api( ).
**
**  CALL METHOD lo_api_controller->get_message_manager
**    RECEIVING
**      message_manager = lo_message_manager.
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  wd_comp_controller->gv_flag = 'X'.
*
*  IF le_mast IS NOT INITIAL.
*
*    le_mast->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_mast ).
*
*    ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
*    le_text = ln_text->get_element( ).
*
*    IF ls_mast-matnr IS NOT INITIAL.
*
*      SELECT SINGLE maktx
*        FROM makt
*        INTO lv_maktx
*        WHERE matnr EQ ls_mast-matnr
*        and spras eq 'EN'.
*
*      IF sy-subrc EQ 0.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'MAKTX'
*            value = lv_maktx ).
*
*      ENDIF.
*
*    ENDIF.
*
*    IF ls_mast-werks IS NOT INITIAL.
*
*      SELECT SINGLE name1
*        FROM t001w
*        INTO lv_plant
*        WHERE werks EQ ls_mast-werks.
*
*      IF lv_plant IS NOT INITIAL.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'WTEXT'
*            value = lv_plant ).
*
*      ENDIF.
*
*    ENDIF.
*
*    IF ls_mast-stlan IS NOT INITIAL.
*
*      SELECT SINGLE antxt
*        FROM t416t
*        INTO lv_antxt
*        WHERE stlan EQ ls_mast-stlan
*          AND spras EQ 'EN'.
*
*      IF lv_antxt IS NOT INITIAL.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'ANTXT'
*            value = lv_antxt ).
*
*      ENDIF.
*
*    ENDIF.
*
*  ENDIF.
*
*  "Added by Abhi on 6/oct/15.
*  IF ls_mast-matnr IS NOT INITIAL
*    AND ls_mast-werks IS NOT INITIAL
*    AND ls_mast-stlan IS NOT INITIAL.
*
**    DATA: LV_WERKS_T TYPE werks_D.
**
**    SELECT SINGLE werks
**      FROM MARC
**      INTO LV_WERKS_T
**      WHERE matnr = ls_mast-matnr
**      AND werks = ls_mast-werks.
**
**      IF SY-subrc EQ 4.
**
**      ENDIF.
**
*
*    SELECT MAX( stlal )
*      FROM mast
*      INTO lv_alt
*      WHERE matnr = ls_mast-matnr
*      AND werks = ls_mast-werks
*      AND stlan = ls_mast-stlan.
*
*    IF lv_alt IS NOT INITIAL.
*      add 1 to lv_alt.
*
*      ln_alt->set_attribute(
*      EXPORTING
*        name = 'STLAL'
*        value = lv_alt ).
*    ELSE.
*      ln_alt->set_attribute(
*    EXPORTING
*      name = 'STLAL'
*      value = 1 ).
*
*    ENDIF.
*  ENDIF.
*
*  "End


ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD auth_check .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************\
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

*     get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_el_mast = lo_nd_mast->get_element( ).

*   get all declared attributes
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  IF ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE mtart FROM mara
                        INTO @DATA(lv_mtart)
                        WHERE matnr EQ @ls_mast-matnr.

    AUTHORITY-CHECK OBJECT 'ZMDM_B2'
             ID 'ACTVT' FIELD '01'
             ID 'MTART' FIELD lv_mtart
             ID 'STLAN' FIELD ls_mast-stlan .
    IF sy-subrc <> 0.

      CONCATENATE 'You are not Authorized for the given material type' lv_mtart
                  'and BOM usage' ls_mast-stlan INTO DATA(lv_msg).

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_msg
          element        = lo_el_mast
          attribute_name = 'MTART'.
      ev_err = abap_true.
    ENDIF.

  ENDIF.

ENDMETHOD.

METHOD description .
  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_mast.

  DATA ln_text   TYPE REF TO if_wd_context_node.
  DATA le_text   TYPE REF TO if_wd_context_element.
  DATA ls_text   TYPE        wd_this->element_text.

  DATA lv_maktx  TYPE        maktx.
  DATA lv_plant  TYPE        wtext.
  DATA lv_antxt  TYPE        antxt.
  DATA lv_ewbez  TYPE        ewbez."Added By Abinash(16.07.2025)

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  wd_comp_controller->gv_flag = 'X'.

  IF le_mast IS NOT INITIAL.

    le_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).

    ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
    le_text = ln_text->get_element( ).

    IF ls_mast-matnr IS NOT INITIAL.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
        WHERE matnr EQ ls_mast-matnr
        AND spras EQ 'EN'.

      IF lv_maktx IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'MAKTX'
            value = lv_maktx ).

*        wd_comp_controller->gv_flag = 'X'.

      ELSE.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the correct Material number'
            element        = le_mast
            attribute_name = 'MATNR'.

        ln_text->set_attribute(
          EXPORTING
            name = 'MAKTX'
            value = ' ' ).

*        ln_text->invalidate( ).

        wd_comp_controller->gv_flag = ' '.

      ENDIF.

    ELSE.

      "Commented by Austin on 14/4/2016
      "As the error message is handled by methos validation

*      wd_comp_controller->gv_flag = ' '.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter Material number'
*          element        = le_mast
*          attribute_name = 'MATNR'.
*
*      ln_text->set_attribute(
*        EXPORTING
*          name = 'MAKTX'
*          value = ' ' ).

      "end comment

    ENDIF.

    IF ls_mast-werks IS NOT INITIAL.

      SELECT SINGLE name1
        FROM t001w
        INTO lv_plant
        WHERE werks EQ ls_mast-werks.

      IF lv_plant IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'WTEXT'
            value = lv_plant ).

*        wd_comp_controller->gv_flag = 'X'.

      ELSE.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the correct plant'
            element        = le_mast
            attribute_name = 'WERKS'.

        ln_text->set_attribute(
          EXPORTING
            name = 'WTEXT'
            value = ' ' ).

*        ln_text->invalidate( ).
        wd_comp_controller->gv_flag = ' '.
      ENDIF.

    ELSE.

      wd_comp_controller->gv_flag = ' '.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter Plant'
          element        = le_mast
          attribute_name = 'WERKS'.

      ln_text->set_attribute(
        EXPORTING
          name = 'WTEXT'
          value = ' ' ).

    ENDIF.

    IF ls_mast-stlan IS NOT INITIAL.

      SELECT SINGLE antxt
        FROM t416t
        INTO lv_antxt
        WHERE stlan EQ ls_mast-stlan
          AND spras EQ 'EN'.

      IF lv_antxt IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'ANTXT'
            value = lv_antxt ).

*        wd_comp_controller->gv_flag = 'X'.

      ELSE.
* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the correct BOM usage'
            element        = le_mast
            attribute_name = 'STLAN'.

        ln_text->set_attribute(
          EXPORTING
            name = 'ANTXT'
            value = ' ' ).

*        ln_text->invalidate( ).

        wd_comp_controller->gv_flag = ' '.

      ENDIF.

    ELSE.
* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the BOM usage'
          element        = le_mast
          attribute_name = 'STLAN'.

      ln_text->set_attribute(
        EXPORTING
          name  = 'ANTXT'
          value = ' ' ).
*      ln_text->invalidate( ).

      wd_comp_controller->gv_flag = ' '.

    ENDIF.

  ELSE.
* report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please enter Mandatory fields'.

    wd_comp_controller->gv_flag = ' '.
    ln_text->invalidate( ).
  ENDIF.

  "Added by ABhi on 6/oct/15.
  DATA: lv_werks_temp TYPE werks_d,
        lv_mess       TYPE string.

  IF ls_mast-matnr IS NOT INITIAL AND
    ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE werks
      FROM marc
      INTO lv_werks_temp
      WHERE matnr = ls_mast-matnr

      AND werks = ls_mast-werks.

    IF sy-subrc EQ 4.

      CONCATENATE 'Material '
                  ls_mast-matnr
                  'does not maintained in plant '
                  ls_mast-werks
                  INTO lv_mess SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_mess
          element        = le_mast
          attribute_name = 'MATNR'.
      EXIT.
    ENDIF.
  ENDIF.
  "*************************************************************************
  "*************************************************************************
  "*************************************************************************

*  DATA ln_mast   TYPE REF TO if_wd_context_node.
*  DATA le_mast   TYPE REF TO if_wd_context_element.
*  DATA ls_mast   TYPE        wd_this->element_mast.
*
*  DATA ln_text   TYPE REF TO if_wd_context_node.
*  DATA le_text   TYPE REF TO if_wd_context_element.
*  DATA ls_text   TYPE        wd_this->element_text.
*
*  DATA lv_maktx  TYPE        maktx.
*  DATA lv_plant  TYPE        wtext.
*  DATA lv_antxt  TYPE        antxt.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  wd_comp_controller->gv_flag = 'X'.
*
*  IF le_mast IS NOT INITIAL.
*
*    le_mast->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_mast ).
*
*    ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
*    le_text = ln_text->get_element( ).
*
*    IF ls_mast-matnr IS NOT INITIAL.
*
*      SELECT SINGLE maktx
*        FROM makt
*        INTO lv_maktx
*        WHERE matnr EQ ls_mast-matnr
*        and spras eq 'EN'.
*
*      IF lv_maktx IS NOT INITIAL.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'MAKTX'
*            value = lv_maktx ).
*
**        wd_comp_controller->gv_flag = 'X'.
*
*      ELSE.
*
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the correct Material number'
*            element        = le_mast
*            attribute_name = 'MATNR'.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'MAKTX'
*            value = ' ' ).
*
**        ln_text->invalidate( ).
*
*        wd_comp_controller->gv_flag = ' '.
*
*      ENDIF.
*
*    ELSE.
*
*"Commented by Austin on 14/4/2016
*"As the error message is handled by methos validation
*
**      wd_comp_controller->gv_flag = ' '.
**
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please enter Material number'
**          element        = le_mast
**          attribute_name = 'MATNR'.
**
**      ln_text->set_attribute(
**        EXPORTING
**          name = 'MAKTX'
**          value = ' ' ).
*
*"end comment
*
*    ENDIF.
*
*    IF ls_mast-werks IS NOT INITIAL.
*
*      SELECT SINGLE name1
*        FROM t001w
*        INTO lv_plant
*        WHERE werks EQ ls_mast-werks.
*
*      IF lv_plant IS NOT INITIAL.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'WTEXT'
*            value = lv_plant ).
*
**        wd_comp_controller->gv_flag = 'X'.
*
*      ELSE.
*
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the correct plant'
*            element        = le_mast
*            attribute_name = 'WERKS'.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'WTEXT'
*            value = ' ' ).
*
**        ln_text->invalidate( ).
*        wd_comp_controller->gv_flag = ' '.
*      ENDIF.
*
*    ELSE.
*
*      wd_comp_controller->gv_flag = ' '.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter Plant'
*          element        = le_mast
*          attribute_name = 'WERKS'.
*
*      ln_text->set_attribute(
*        EXPORTING
*          name = 'WTEXT'
*          value = ' ' ).
*
*    ENDIF.
*
*    IF ls_mast-stlan IS NOT INITIAL.
*
*      SELECT SINGLE antxt
*        FROM t416t
*        INTO lv_antxt
*        WHERE stlan EQ ls_mast-stlan
*          AND spras EQ 'EN'.
*
*      IF lv_antxt IS NOT INITIAL.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'ANTXT'
*            value = lv_antxt ).
*
**        wd_comp_controller->gv_flag = 'X'.
*
*      ELSE.
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the correct BOM usage'
*            element        = le_mast
*            attribute_name = 'STLAN'.
*
*        ln_text->set_attribute(
*          EXPORTING
*            name = 'ANTXT'
*            value = ' ' ).
*
**        ln_text->invalidate( ).
*
*        wd_comp_controller->gv_flag = ' '.
*
*      ENDIF.
*
*    ELSE.
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter the BOM usage'
*          element        = le_mast
*          attribute_name = 'STLAN'.
*
*      ln_text->set_attribute(
*        EXPORTING
*          name  = 'ANTXT'
*          value = ' ' ).
**      ln_text->invalidate( ).
*
*      wd_comp_controller->gv_flag = ' '.
*
*    ENDIF.
*
*  ELSE.
** report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'Please enter Mandatory fields'.
*
*    wd_comp_controller->gv_flag = ' '.
*    ln_text->invalidate( ).
*  ENDIF.
*
*  "Added by ABhi on 6/oct/15.
*  DATA: lv_werks_temp TYPE werks_d,
*        LV_MESS TYPE string.
*
*  IF ls_mast-matnr IS NOT INITIAL AND
*    ls_mast-werks IS NOT INITIAL.
*
*    SELECT SINGLE werks
*      FROM marc
*      INTO lv_werks_temp
*      WHERE matnr = ls_mast-matnr
*
*      AND werks = ls_mast-werks.
*
*      IF SY-subrc EQ 4.
*
*        CONCATENATE 'Material '
*                    ls_mast-matnr
*                    'does not maintained in plant '
*                    ls_mast-werks
*                    INTO LV_MESS SEPARATED BY space.
*
*        CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = LV_MESS
*          element        = le_mast
*          attribute_name = 'MATNR'.
*        EXIT.
*      ENDIF.
*  ENDIF.
**********************Added By Abinash(16.07.2025)**************************************
  IF ls_mast-extwg IS NOT INITIAL.
    SELECT SINGLE extwg
             FROM mara
             INTO @DATA(lv_extwg)
             WHERE matnr = @ls_mast-matnr.
    IF lv_extwg IS INITIAL.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Ext. Matl Group Not Mantained For This Material number'
          element        = le_mast
          attribute_name = 'EXTWG'.

      ln_text->set_attribute(
  EXPORTING
    name = 'EWBEZ'
    value = ' ' ).
      wd_comp_controller->gv_flag = ' '.

    ELSE.
      SELECT SINGLE ewbez
        FROM twewt
        INTO lv_ewbez
        WHERE extwg EQ ls_mast-extwg
        AND spras EQ 'EN'.

      IF lv_ewbez IS NOT INITIAL.

        ln_text->set_attribute(
          EXPORTING
            name = 'EWBEZ'
            value = lv_ewbez ).
      ENDIF.
    ENDIF.
  ENDIF.
**********************Added By Abinash(16.07.2025)**************************************
ENDMETHOD.

method GET_VAR_BOM_DETAILS . "#EC NEEDED

endmethod.

METHOD validation .
  DATA ln_mast               TYPE REF TO if_wd_context_node.
  DATA le_mast               TYPE REF TO if_wd_context_element.
  DATA ls_mast               TYPE        wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.


  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*  IF ls_mast-matnr IS INITIAL AND ls_mast-stlan IS INITIAL.

  TYPES : BEGIN OF ty_mat,
            matnr TYPE matnr,
            werks TYPE werks_d,
          END OF ty_mat.
  DATA ls_mat TYPE ty_mat."m_mat1b.
  DATA lt_mat TYPE TABLE OF ty_mat."m_mat1b.
  DATA lt_marc TYPE TABLE OF ty_mat."m_mat1b.
  DATA lv_text TYPE string.
  DATA lv_mtart TYPE mtart.
  IF ls_mast-werks NE ' '.

    SELECT matnr werks"mast_werks
      FROM mard"m_mat1b
      INTO TABLE lt_mat
     WHERE matnr EQ ls_mast-matnr.

    SELECT matnr werks
      FROM marc
    INTO TABLE lt_marc
   WHERE matnr EQ ls_mast-matnr
     AND werks EQ ls_mast-werks.


    IF lt_marc IS INITIAL OR lt_mat IS INITIAL.

      IF sy-subrc NE 0.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = ls_mast-matnr
          IMPORTING
            output = ls_mast-matnr.

        CLEAR : lv_text.

        CONCATENATE 'Material : ' ls_mast-matnr ' not maintained in plant : ' ls_mast-werks INTO lv_text SEPARATED BY space.
* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text "'Material selected not maintained for the plant'
            element        = le_mast
            attribute_name = 'MATNR'.
        ev_err = abap_true.

      ENDIF.

    ENDIF.

  ENDIF.

  IF ls_mast-matnr IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the Material number'
        element        = le_mast
        attribute_name = 'MATNR'.
    ev_err = abap_true.
  ELSE.

    SELECT SINGLE beskz ,
                  sobsl FROM marc
                        INTO ( @DATA(lv_beskz) , @DATA(lv_sobsl) )
                        WHERE werks = @ls_mast-werks
                        AND   matnr  = @ls_mast-matnr.

    IF lv_beskz EQ 'F' AND lv_sobsl NE '30'.

    ENDIF.

    SELECT SINGLE lvorm FROM mara
                        INTO @DATA(lv_lvorm)
                        WHERE matnr = @ls_mast-matnr
                        AND lvorm EQ 'X'.
    IF sy-subrc NE 0.

      SELECT SINGLE lvorm FROM marc
                        INTO lv_lvorm
                        WHERE matnr = ls_mast-matnr
                        AND   werks = ls_mast-werks
                        AND lvorm EQ 'X'.
    ENDIF.

    IF sy-subrc EQ 0.
      CONCATENATE 'Material'
                  ls_mast-matnr
                  'has been marked for deletion'
                  INTO DATA(lv_del_str) SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_del_str
          element        = le_mast
          attribute_name = 'MATNR'.

      ev_err = abap_true.

    ENDIF.
  ENDIF.
  IF ls_mast-matnr IS NOT INITIAL AND
     ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE mmsta FROM marc
                        INTO @DATA(lv_mmsta)
                        WHERE werks = @ls_mast-werks
                        AND   matnr = @ls_mast-matnr
                        AND   mmsta = 'BL'.
    IF sy-subrc EQ 0.
      CONCATENATE 'For Material' ls_mast-matnr
                   'material status BL (Block for All Transations) does not allow BOM maintenance'
                   INTO DATA(lv_msg1) SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_msg1
          element        = le_mast
          attribute_name = 'MATNR'.

      ev_err = abap_true.
    ENDIF.
  ENDIF.
  IF ls_mast-stlan IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the Usage'
        element        = le_mast
        attribute_name = 'STLAN'.
    ev_err = abap_true.
  ENDIF.

  IF ls_mast-matnr IS NOT INITIAL AND
   ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE schgt FROM marc
                        INTO @DATA(lv_schgt)
                        WHERE werks = @ls_mast-werks
                        AND   matnr = @ls_mast-matnr
                        AND   schgt EQ 'X'.
    IF sy-subrc EQ 0.

      CONCATENATE 'Material' ls_mast-matnr
                  'is marked as bulk material'
                  INTO DATA(lv_message) SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_message
          element        = le_mast
          attribute_name = 'MATNR'.

      ev_err = abap_true.

    ENDIF.

  ENDIF.
  IF ls_mast-matnr IS NOT INITIAL AND
     ls_mast-werks IS NOT INITIAL AND
     ls_mast-stlan IS NOT INITIAL.

    SELECT SINGLE mtart FROM mara
                        INTO @DATA(lv_mtart1)
                        WHERE matnr EQ @ls_mast-matnr.
    IF sy-subrc EQ 0.

      SELECT SINGLE * FROM /inowits/wf_role
                      INTO @DATA(ls_role)
                      WHERE app_id = 'BC'
                        AND gen_type = @lv_mtart1
                        AND gen_field = @ls_mast-stlan.
     IF sy-subrc NE 0.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Workflow not maintained for this combination'
          element        = le_mast
          attribute_name = 'MATNR'.

      ev_err = abap_true.

     ENDIF.

    ENDIF.

  ENDIF.

  IF ls_mast-matnr IS NOT INITIAL AND
     ls_mast-stlan EQ '1'.
  ENDIF.

ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_INITIATOR .
  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap    TYPE wd_this->element_roadmap.


  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP' ).
endmethod.

method HANDLEMAIN_INIT .
    DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap    TYPE wd_this->element_roadmap.


  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP' ).
endmethod.

method HANDLEOUT_MAIN .
    DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap    TYPE wd_this->element_roadmap.


  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP' ).
endmethod.

METHOD onactioncancel .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA lv_string TYPE string.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.


  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  lv_string = 'This will navigate to search screen'.
  INSERT lv_string INTO TABLE l_text.

  INSERT `Do you want to continue ?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text = l_text button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_question
  window_title = 'Cancel:  Confirmation'
  window_position = if_wd_window=>co_center ).


  l_api = wd_this->wd_get_api( ).
  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES_CANCEL'
  action_view = l_api
  is_default_button = abap_true ).


  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_no
  action_name = 'NO'
  action_view = l_api
  is_default_button = abap_false ).

  l_popup->open( ).

  "Commented by Abhi on 12/oct/15.
**  wd_this->fire_search_plg(
**  ).
**
**  DATA ln_mast TYPE REF TO if_wd_context_node.
**  DATA le_mast TYPE REF TO if_wd_context_element.
**  DATA ls_mast TYPE        wd_this->element_mast.
**
**  DATA ln_text   TYPE REF TO if_wd_context_node.
**  DATA le_text   TYPE REF TO if_wd_context_element.
**  DATA ls_text   TYPE        wd_this->element_text.
**
*** get message manager
**  DATA lo_api_controller     TYPE REF TO if_wd_controller.
**  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
**
**  lo_api_controller ?= wd_this->wd_get_api( ).
**
**  CALL METHOD lo_api_controller->get_message_manager
**    RECEIVING
**      message_manager = lo_message_manager.
**
**  DATA lv_antxt TYPE string.
**
**  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**
**  ln_mast->invalidate( ).
**
**  ln_mast->set_attribute(
**    EXPORTING
**      name  = 'STLAN'
**      value = '1' ).
**
***  DATA ln_text TYPE REF TO if_wd_context_node.
***  DATA le_text TYPE REF TO if_wd_context_element.
***  DATA ls_text TYPE        wd_this->element_text.
**
**  ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
**
**  ln_text->invalidate( ).
**
**  IF ls_mast-stlan IS NOT INITIAL.
**
**    SELECT SINGLE antxt
**      FROM t416t
**      INTO lv_antxt
**      WHERE stlan EQ ls_mast-stlan
**        AND spras EQ 'EN'.
**
**    IF lv_antxt IS NOT INITIAL.
**
**      ln_text->set_attribute(
**        EXPORTING
**          name = 'ANTXT'
**          value = lv_antxt ).
**
**    ELSE.
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please enter the correct BOM usage'
**          element        = le_mast
**          attribute_name = 'STLAN'.
**
**      ln_text->invalidate( ).
**
**    ENDIF.
**
**  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA lv_string TYPE string.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  lv_string = 'This will navigate to search screen'.
*  INSERT lv_string INTO TABLE l_text.
*
*  INSERT `Do you want to continue ?` INTO TABLE l_text.
*
*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text button_kind = if_wd_window=>co_buttons_yesno
*  message_type = if_wd_window=>co_msg_type_question
*  window_title = 'Cancel:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*
*  l_api = wd_this->wd_get_api( ).
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_yes
*  action_name = 'YES_CANCEL'
*  action_view = l_api
*  is_default_button = abap_true ).
*
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_no
*  action_name = 'NO'
*  action_view = l_api
*  is_default_button = abap_false ).
*
*  l_popup->open( ).
*
*  "Commented by Abhi on 12/oct/15.
***  wd_this->fire_search_plg(
***  ).
***
***  DATA ln_mast TYPE REF TO if_wd_context_node.
***  DATA le_mast TYPE REF TO if_wd_context_element.
***  DATA ls_mast TYPE        wd_this->element_mast.
***
***  DATA ln_text   TYPE REF TO if_wd_context_node.
***  DATA le_text   TYPE REF TO if_wd_context_element.
***  DATA ls_text   TYPE        wd_this->element_text.
***
**** get message manager
***  DATA lo_api_controller     TYPE REF TO if_wd_controller.
***  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
***
***  lo_api_controller ?= wd_this->wd_get_api( ).
***
***  CALL METHOD lo_api_controller->get_message_manager
***    RECEIVING
***      message_manager = lo_message_manager.
***
***  DATA lv_antxt TYPE string.
***
***  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
***
***  ln_mast->invalidate( ).
***
***  ln_mast->set_attribute(
***    EXPORTING
***      name  = 'STLAN'
***      value = '1' ).
***
****  DATA ln_text TYPE REF TO if_wd_context_node.
****  DATA le_text TYPE REF TO if_wd_context_element.
****  DATA ls_text TYPE        wd_this->element_text.
***
***  ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
***
***  ln_text->invalidate( ).
***
***  IF ls_mast-stlan IS NOT INITIAL.
***
***    SELECT SINGLE antxt
***      FROM t416t
***      INTO lv_antxt
***      WHERE stlan EQ ls_mast-stlan
***        AND spras EQ 'EN'.
***
***    IF lv_antxt IS NOT INITIAL.
***
***      ln_text->set_attribute(
***        EXPORTING
***          name = 'ANTXT'
***          value = lv_antxt ).
***
***    ELSE.
**** report message
***      CALL METHOD lo_message_manager->report_attribute_error_message
***        EXPORTING
***          message_text   = 'Please enter the correct BOM usage'
***          element        = le_mast
***          attribute_name = 'STLAN'.
***
***      ln_text->invalidate( ).
***
***    ENDIF.
***
***  ENDIF.

ENDMETHOD.

METHOD onactioncopy_sel_varient .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  wd_comp_controller->copy_sel_varient( ).

* wd_this->fire_main_out_plg( ).
  wd_this->fire_to_varient_plg( ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
* wd_comp_controller->copy_sel_varient( ).
*
** wd_this->fire_main_out_plg( ).
* wd_this->fire_to_varient_plg( ).
ENDMETHOD.

METHOD onactionenter .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  wd_this->description( ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  wd_this->description( ).

ENDMETHOD.

METHOD onactiongoto .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_stlal         TYPE        stlal.
  DATA lv_stlal1        TYPE        stlal.
  DATA lv_stlal2        TYPE        stlal.
  DATA lv_key           TYPE        stlal.
  DATA lv_key1           TYPE        numc5.
  DATA lv_stlal3         TYPE        stlal.
  DATA lv_stlnr         TYPE        stnum.
  DATA lv_stlnr1        TYPE        stnum.
  DATA lv_varst         TYPE        varst.

  DATA ln_mast          TYPE REF TO if_wd_context_node.
  DATA le_mast          TYPE REF TO if_wd_context_element.
  DATA ls_mast          TYPE        wd_this->element_mast.

  DATA ln_text          TYPE REF TO if_wd_context_node.
  DATA le_text          TYPE REF TO if_wd_context_element.
  DATA ls_text          TYPE        wd_this->element_text.

  DATA lv_maktx         TYPE        maktx.
  DATA lv_plant         TYPE        wtext.
  DATA lv_antxt         TYPE        antxt.

  DATA lv_error         TYPE        boolean VALUE abap_false.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_err TYPE boolean.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  wd_this->auth_check( IMPORTING ev_err = lv_err ).
  IF lv_err IS NOT INITIAL.
    EXIT.
  ENDIF.

  wd_this->description( ).

  "Added by Abhi on 28/Oct/15.
  wd_this->validation( IMPORTING ev_err = lv_err ).
  "End.

*( Changes Start Manikandan. S
  IF lv_err = abap_false.

    IF wd_comp_controller->gv_flag EQ 'X'.

      le_mast->get_static_attributes(
        IMPORTING
          static_attributes = ls_mast ).

      SELECT SINGLE stlnr stlal
      FROM mast
      INTO (lv_stlnr,lv_stlal)
      WHERE matnr = ls_mast-matnr
      AND werks = ls_mast-werks
      AND stlan = ls_mast-stlan
      AND stlal =  ( SELECT MAX( stlal )
      FROM mast
      WHERE matnr = ls_mast-matnr
      AND werks = ls_mast-werks
      AND stlan = ls_mast-stlan ).

      DATA lv_transid TYPE /inowits/transid.

      SELECT MAX( transid ) FROM /inowits/m_trans
                            INTO lv_transid
                            WHERE app_id EQ 'BC'
                            AND ( status NE '03' AND status NE '05' ).

      SELECT MAX( stlal )
             FROM /inowits/mb_mast
             INTO (lv_stlal1)
             WHERE transid = lv_transid
             AND   matnr = ls_mast-matnr
             AND   werks = ls_mast-werks
             AND   stlan = ls_mast-stlan.

      IF sy-subrc EQ 0.

        SHIFT lv_stlal LEFT DELETING LEADING '0'.
        DATA lv_num_stlal TYPE numc2.
        DATA lv_num_stlal1 TYPE numc2.

        MOVE lv_stlal TO lv_num_stlal.
        MOVE lv_stlal1 TO lv_num_stlal1.

        IF lv_num_stlal1 GT lv_num_stlal.

          lv_stlal = lv_stlal1.

        ENDIF.
      ENDIF.
      lv_stlal2 = lv_stlal.

      SELECT SINGLE key_value FROM /inowits/mdm_key
                              INTO lv_key
                              WHERE app_id = 'BC'
                              AND   field = 'STLAL'.
      MOVE lv_key TO lv_key1.

      IF sy-subrc EQ 0.

        SHIFT lv_key1   LEFT DELETING LEADING '0'.
        SHIFT lv_stlal2 LEFT DELETING LEADING '0'.

        IF  lv_stlal2 GE lv_key1 .

          CONCATENATE  'Alternative BOM maximum version count is' lv_key1
                       '. can`t create new version'
                       INTO DATA(lv_msg) SEPARATED BY space.

          CALL METHOD lo_message_manager->report_error_message
            EXPORTING
              message_text = lv_msg.
          EXIT.
        ENDIF.
      ENDIF.
      IF lv_stlal EQ 1.

        SELECT SINGLE varst
          FROM stzu
          INTO lv_varst
         WHERE stlnr EQ lv_stlnr.
        IF lv_varst EQ 'X'.

          l_text1 = `Variant BOM already exists for this Material/Plant/Usage`.

          INSERT l_text1
            INTO TABLE l_text.

          l_popup = l_window_manager->create_popup_to_confirm(
                    text            = l_text
                    button_kind     = if_wd_window=>co_buttons_ok
                    message_type    = if_wd_window=>co_msg_type_error
                    window_title    = 'Error'
                    window_position = if_wd_window=>co_center ).

          l_popup->open( ).

          EXIT.

        ENDIF.
      ENDIF.


      ADD 1 TO lv_stlal .

      IF lv_stlal > '1'.

        CONCATENATE `BoM already exist for this Material/Plant/Usage.`
           `Are you sure you want to create Alternative ` lv_stlal `?`
            INTO l_text1
            SEPARATED BY space.

      ELSE.

        CONCATENATE `Are you sure you want to create BOM for the Alternative ` lv_stlal `?`
          INTO l_text1
          SEPARATED BY space.
      ENDIF.

      wd_comp_controller->gv_stlal = lv_stlal.

      INSERT l_text1 INTO TABLE l_text.

      l_popup = l_window_manager->create_popup_to_confirm(
                text            = l_text
                button_kind     = if_wd_window=>co_buttons_yesno
                message_type    = if_wd_window=>co_msg_type_information
                window_title    = 'BOM: Confirmation'
                window_position = if_wd_window=>co_center ).

      l_api = wd_this->wd_get_api( ).

      l_popup->subscribe_to_button_event(
                button            = if_wd_window=>co_button_yes
                action_name       = 'YES'
                action_view       = l_api
                is_default_button = abap_true ).

      l_popup->subscribe_to_button_event(
                button            = if_wd_window=>co_button_no
                action_name       = 'NO'
                action_view       = l_api
                is_default_button = abap_false ).

      l_popup->open( ).


    ENDIF.
  ENDIF. "Abhi on 28/Sep/15.
*
**  DATA ln_search_out TYPE REF TO if_wd_context_node.
**  DATA le_search_out TYPE REF TO if_wd_context_element.
**  DATA ls_search_out TYPE        wd_this->element_search_out.
**
**  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
**  le_search_out = ln_search_out->get_element( ).
**
*  IF le_mast IS NOT INITIAL.
*
*    le_mast->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_mast ).
*
**    IF wd_comp_controller->gv_flag = 'X'.
*
*
**    le_MAST = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
**    ln_search_out->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_search_out ).
*
*
*
*    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
*
*      IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL.
*
*        SELECT SINGLE MAX( stlal )
*          FROM mast
*          INTO lv_stlal
*         WHERE matnr = ls_mast-matnr
*           AND werks = ls_mast-werks.
*
*      ELSE.
*
*        SELECT SINGLE MAX( stlal )
*          FROM mast
*          INTO lv_stlal
*         WHERE matnr  = ls_mast-matnr.
*
*      ENDIF.
*
*      ADD 1 TO lv_stlal .
*      CONCATENATE `Are you sure you want to create BOM for the alternative ?` lv_stlal INTO l_text1.
*      INSERT l_text1 INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*      text = l_text
*      button_kind = if_wd_window=>co_buttons_yesno
*      message_type = if_wd_window=>co_msg_type_question
*      window_title = 'Create Bill of Material:  Confirmation'
*      window_position = if_wd_window=>co_center ).
*
*      l_api = wd_this->wd_get_api( ).
*
*      l_popup->subscribe_to_button_event(
*      button = if_wd_window=>co_button_yes
*      action_name = 'YES'
*      action_view = l_api
*      is_default_button = abap_true ).
*
*      l_popup->subscribe_to_button_event(
*      button = if_wd_window=>co_button_no
*      action_name = 'NO'
*      action_view = l_api
*      is_default_button = abap_false ).
*
*      l_popup->open( ).
*
*
*    ELSE.
*
*
*      lo_api_controller ?= wd_this->wd_get_api( ).
*
*      CALL METHOD lo_api_controller->get_message_manager
*        RECEIVING
*          message_manager = lo_message_manager.
*
*      IF ls_mast-stlan IS INITIAL.
*
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the BOM usage'
*            element        = le_mast
*            attribute_name = 'STLAN'.
*
*      ENDIF.
*
*      IF ls_mast-matnr IS INITIAL.
*
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the correct Material number'
*            element        = le_mast
*            attribute_name = 'MATNR'.
*
*      ENDIF.
*
**
*** report message
**      CALL METHOD lo_message_manager->report_error_message
**        EXPORTING
**          message_text = 'No records has been selected'.
*
*    ENDIF.
**    ENDIF.
*  ELSE.
*
*    IF ls_mast-stlan IS INITIAL.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter the BOM usage'
*          element        = le_mast
*          attribute_name = 'STLAN'.
*
*    ENDIF.
*
*    IF ls_mast-matnr IS INITIAL.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter Material number'
*          element        = le_mast
*          attribute_name = 'MATNR'.
*
*    ENDIF.
*
*  ENDIF.
*) End of Changes Manikandan. S
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_stlal         TYPE        stlal.
*  DATA lv_stlnr         TYPE        stnum.
*  DATA lv_varst         TYPE        varst.
*
*  DATA ln_mast          TYPE REF TO if_wd_context_node.
*  DATA le_mast          TYPE REF TO if_wd_context_element.
*  DATA ls_mast          TYPE        wd_this->element_mast.
*
*  DATA ln_text          TYPE REF TO if_wd_context_node.
*  DATA le_text          TYPE REF TO if_wd_context_element.
*  DATA ls_text          TYPE        wd_this->element_text.
*
*  DATA lv_maktx         TYPE        maktx.
*  DATA lv_plant         TYPE        wtext.
*  DATA lv_antxt         TYPE        antxt.
*
*  DATA lv_error         TYPE        boolean VALUE abap_false.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  DATA lv_err TYPE boolean.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  wd_this->auth_check( IMPORTING ev_err = lv_err ).
*  IF lv_err IS NOT INITIAL.
*    EXIT.
*  ENDIF.
*
*  wd_this->description( ).
*
*  "Added by Abhi on 28/Oct/15.
*  wd_this->validation( IMPORTING ev_err = lv_err ).
*  "End.
*
**( Changes Start Manikandan. S
*  IF lv_err = abap_false.
*
*    IF wd_comp_controller->gv_flag EQ 'X'.
*
*      le_mast->get_static_attributes(
*        IMPORTING
*          static_attributes = ls_mast ).
*
**    IF ls_mast-werks IS NOT INITIAL.
**    SELECT SINGLE MAX( stlal )
**      FROM mast
**        INTO lv_stlal
**       WHERE matnr = ls_mast-matnr
**         AND werks = ls_mast-werks
**         AND stlan = ls_mast-stlan.
**    ELSE.
**      SELECT SINGLE MAX( stlal )
**        FROM mast
**        INTO lv_stlal
**       WHERE matnr  = ls_mast-matnr
**        AND werks   = ' '
**         AND stlan  = ls_mast-stlan.
**
**    ENDIF.
*
*      SELECT SINGLE stlnr stlal
*                FROM mast
*                INTO (lv_stlnr,lv_stlal)
*               WHERE matnr = ls_mast-matnr
*                AND werks = ls_mast-werks
*                AND stlan = ls_mast-stlan
*                 AND stlal =  ( SELECT MAX( stlal )
*                FROM mast
*               WHERE matnr = ls_mast-matnr
*                AND werks = ls_mast-werks
*                AND stlan = ls_mast-stlan ).
*
*      IF lv_stlal EQ 1.
*
*        SELECT SINGLE varst
*          FROM stzu
*          INTO lv_varst
*         WHERE stlnr EQ lv_stlnr.
*        IF lv_varst EQ 'X'.
*
*          l_text1 = `Variant BOM already exists for this Material/Plant/Usage`.
*
*          INSERT l_text1
*            INTO TABLE l_text.
*
*          l_popup = l_window_manager->create_popup_to_confirm(
*                    text            = l_text
*                    button_kind     = if_wd_window=>co_buttons_ok
*                    message_type    = if_wd_window=>co_msg_type_error
*                    window_title    = 'Error'
*                    window_position = if_wd_window=>co_center ).
*
*          l_popup->open( ).
*
*          EXIT.
*
*        ENDIF.
*      ENDIF.
*
*
*      ADD 1 TO lv_stlal .
*
*      IF lv_stlal > '1'.
*
*        CONCATENATE `BoM already exist for this Material/Plant/Usage.`
*           `Are you sure you want to create Alternative ` lv_stlal `?`
*            INTO l_text1
*            SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE `Are you sure you want to create BOM for the Alternative ` lv_stlal `?`
*          INTO l_text1
*          SEPARATED BY space.
*      ENDIF.
*
*      INSERT l_text1 INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*                text            = l_text
*                button_kind     = if_wd_window=>co_buttons_yesno
*                message_type    = if_wd_window=>co_msg_type_information
*                window_title    = 'Create Bill of Material:  Confirmation'
*                window_position = if_wd_window=>co_center ).
*
*      l_api = wd_this->wd_get_api( ).
*
*      l_popup->subscribe_to_button_event(
*                button            = if_wd_window=>co_button_yes
*                action_name       = 'YES'
*                action_view       = l_api
*                is_default_button = abap_true ).
*
*      l_popup->subscribe_to_button_event(
*                button            = if_wd_window=>co_button_no
*                action_name       = 'NO'
*                action_view       = l_api
*                is_default_button = abap_false ).
*
*      l_popup->open( ).
*
*
*    ENDIF.
*  ENDIF. "Abhi on 28/Sep/15.
**
***  DATA ln_search_out TYPE REF TO if_wd_context_node.
***  DATA le_search_out TYPE REF TO if_wd_context_element.
***  DATA ls_search_out TYPE        wd_this->element_search_out.
***
***  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
***  le_search_out = ln_search_out->get_element( ).
***
**  IF le_mast IS NOT INITIAL.
**
**    le_mast->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_mast ).
**
***    IF wd_comp_controller->gv_flag = 'X'.
**
**
***    le_MAST = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**
***    ln_search_out->get_static_attributes(
***    IMPORTING
***      static_attributes = ls_search_out ).
**
**
**
**    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
**
**      IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL.
**
**        SELECT SINGLE MAX( stlal )
**          FROM mast
**          INTO lv_stlal
**         WHERE matnr = ls_mast-matnr
**           AND werks = ls_mast-werks.
**
**      ELSE.
**
**        SELECT SINGLE MAX( stlal )
**          FROM mast
**          INTO lv_stlal
**         WHERE matnr  = ls_mast-matnr.
**
**      ENDIF.
**
**      ADD 1 TO lv_stlal .
**      CONCATENATE `Are you sure you want to create BOM for the alternative ?` lv_stlal INTO l_text1.
**      INSERT l_text1 INTO TABLE l_text.
**
**      l_popup = l_window_manager->create_popup_to_confirm(
**      text = l_text
**      button_kind = if_wd_window=>co_buttons_yesno
**      message_type = if_wd_window=>co_msg_type_question
**      window_title = 'Create Bill of Material:  Confirmation'
**      window_position = if_wd_window=>co_center ).
**
**      l_api = wd_this->wd_get_api( ).
**
**      l_popup->subscribe_to_button_event(
**      button = if_wd_window=>co_button_yes
**      action_name = 'YES'
**      action_view = l_api
**      is_default_button = abap_true ).
**
**      l_popup->subscribe_to_button_event(
**      button = if_wd_window=>co_button_no
**      action_name = 'NO'
**      action_view = l_api
**      is_default_button = abap_false ).
**
**      l_popup->open( ).
**
**
**    ELSE.
**
**
**      lo_api_controller ?= wd_this->wd_get_api( ).
**
**      CALL METHOD lo_api_controller->get_message_manager
**        RECEIVING
**          message_manager = lo_message_manager.
**
**      IF ls_mast-stlan IS INITIAL.
**
*** report message
**        CALL METHOD lo_message_manager->report_attribute_error_message
**          EXPORTING
**            message_text   = 'Please enter the BOM usage'
**            element        = le_mast
**            attribute_name = 'STLAN'.
**
**      ENDIF.
**
**      IF ls_mast-matnr IS INITIAL.
**
*** report message
**        CALL METHOD lo_message_manager->report_attribute_error_message
**          EXPORTING
**            message_text   = 'Please enter the correct Material number'
**            element        = le_mast
**            attribute_name = 'MATNR'.
**
**      ENDIF.
**
***
**** report message
***      CALL METHOD lo_message_manager->report_error_message
***        EXPORTING
***          message_text = 'No records has been selected'.
**
**    ENDIF.
***    ENDIF.
**  ELSE.
**
**    IF ls_mast-stlan IS INITIAL.
**
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please enter the BOM usage'
**          element        = le_mast
**          attribute_name = 'STLAN'.
**
**    ENDIF.
**
**    IF ls_mast-matnr IS INITIAL.
**
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please enter Material number'
**          element        = le_mast
**          attribute_name = 'MATNR'.
**
**    ENDIF.
**
**  ENDIF.
**) End of Changes Manikandan. S
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_stlal         TYPE        stlal.
*  DATA lv_stlnr         TYPE        stnum.
*  DATA lv_varst         TYPE        varst.
*
*  DATA ln_mast          TYPE REF TO if_wd_context_node.
*  DATA le_mast          TYPE REF TO if_wd_context_element.
*  DATA ls_mast          TYPE        wd_this->element_mast.
*
*  DATA ln_text          TYPE REF TO if_wd_context_node.
*  DATA le_text          TYPE REF TO if_wd_context_element.
*  DATA ls_text          TYPE        wd_this->element_text.
*
*  DATA lv_maktx         TYPE        maktx.
*  DATA lv_plant         TYPE        wtext.
*  DATA lv_antxt         TYPE        antxt.
*
*  DATA lv_error         TYPE        boolean VALUE abap_false.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  DATA lv_err TYPE boolean.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  wd_this->auth_check( IMPORTING ev_err = lv_err ).
*  IF lv_err IS NOT INITIAL.
*    EXIT.
*  ENDIF.
*
*  wd_this->description( ).
*
*  "Added by Abhi on 28/Oct/15.
*  wd_this->validation( IMPORTING ev_err = lv_err ).
*  "End.
*
**( Changes Start Manikandan. S
*  IF lv_err = abap_false.
*
*    IF wd_comp_controller->gv_flag EQ 'X'.
*
*      le_mast->get_static_attributes(
*        IMPORTING
*          static_attributes = ls_mast ).
*
**    IF ls_mast-werks IS NOT INITIAL.
**    SELECT SINGLE MAX( stlal )
**      FROM mast
**        INTO lv_stlal
**       WHERE matnr = ls_mast-matnr
**         AND werks = ls_mast-werks
**         AND stlan = ls_mast-stlan.
**    ELSE.
**      SELECT SINGLE MAX( stlal )
**        FROM mast
**        INTO lv_stlal
**       WHERE matnr  = ls_mast-matnr
**        AND werks   = ' '
**         AND stlan  = ls_mast-stlan.
**
**    ENDIF.
*
*      SELECT SINGLE stlnr stlal
*                FROM mast
*                INTO (lv_stlnr,lv_stlal)
*               WHERE matnr = ls_mast-matnr
*                AND werks = ls_mast-werks
*                AND stlan = ls_mast-stlan
*                 AND stlal =  ( SELECT MAX( stlal )
*                FROM mast
*               WHERE matnr = ls_mast-matnr
*                AND werks = ls_mast-werks
*                AND stlan = ls_mast-stlan ).
*
*      IF lv_stlal EQ 1.
*
*        SELECT SINGLE varst
*          FROM stzu
*          INTO lv_varst
*         WHERE stlnr EQ lv_stlnr.
*        IF lv_varst EQ 'X'.
*
*          l_text1 = `Variant BOM already exists for this Material/Plant/Usage`.
*
*          INSERT l_text1
*            INTO TABLE l_text.
*
*          l_popup = l_window_manager->create_popup_to_confirm(
*                    text            = l_text
*                    button_kind     = if_wd_window=>co_buttons_ok
*                    message_type    = if_wd_window=>co_msg_type_error
*                    window_title    = 'Error'
*                    window_position = if_wd_window=>co_center ).
*
*          l_popup->open( ).
*
*          EXIT.
*
*        ENDIF.
*      ENDIF.
*
*
*      ADD 1 TO lv_stlal .
*
*      IF lv_stlal > '1'.
*
*        CONCATENATE `BoM already exist for this Material/Plant/Usage.`
*           `Are you sure you want to create Alternative ` lv_stlal `?`
*            INTO l_text1
*            SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE `Are you sure you want to create BOM for the Alternative ` lv_stlal `?`
*          INTO l_text1
*          SEPARATED BY space.
*      ENDIF.
*
*      INSERT l_text1 INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*                text            = l_text
*                button_kind     = if_wd_window=>co_buttons_yesno
*                message_type    = if_wd_window=>co_msg_type_information
*                window_title    = 'Create Bill of Material:  Confirmation'
*                window_position = if_wd_window=>co_center ).
*
*      l_api = wd_this->wd_get_api( ).
*
*      l_popup->subscribe_to_button_event(
*                button            = if_wd_window=>co_button_yes
*                action_name       = 'YES'
*                action_view       = l_api
*                is_default_button = abap_true ).
*
*      l_popup->subscribe_to_button_event(
*                button            = if_wd_window=>co_button_no
*                action_name       = 'NO'
*                action_view       = l_api
*                is_default_button = abap_false ).
*
*      l_popup->open( ).
*
*
*    ENDIF.
*  ENDIF. "Abhi on 28/Sep/15.
**
***  DATA ln_search_out TYPE REF TO if_wd_context_node.
***  DATA le_search_out TYPE REF TO if_wd_context_element.
***  DATA ls_search_out TYPE        wd_this->element_search_out.
***
***  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
***  le_search_out = ln_search_out->get_element( ).
***
**  IF le_mast IS NOT INITIAL.
**
**    le_mast->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_mast ).
**
***    IF wd_comp_controller->gv_flag = 'X'.
**
**
***    le_MAST = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**
***    ln_search_out->get_static_attributes(
***    IMPORTING
***      static_attributes = ls_search_out ).
**
**
**
**    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
**
**      IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL.
**
**        SELECT SINGLE MAX( stlal )
**          FROM mast
**          INTO lv_stlal
**         WHERE matnr = ls_mast-matnr
**           AND werks = ls_mast-werks.
**
**      ELSE.
**
**        SELECT SINGLE MAX( stlal )
**          FROM mast
**          INTO lv_stlal
**         WHERE matnr  = ls_mast-matnr.
**
**      ENDIF.
**
**      ADD 1 TO lv_stlal .
**      CONCATENATE `Are you sure you want to create BOM for the alternative ?` lv_stlal INTO l_text1.
**      INSERT l_text1 INTO TABLE l_text.
**
**      l_popup = l_window_manager->create_popup_to_confirm(
**      text = l_text
**      button_kind = if_wd_window=>co_buttons_yesno
**      message_type = if_wd_window=>co_msg_type_question
**      window_title = 'Create Bill of Material:  Confirmation'
**      window_position = if_wd_window=>co_center ).
**
**      l_api = wd_this->wd_get_api( ).
**
**      l_popup->subscribe_to_button_event(
**      button = if_wd_window=>co_button_yes
**      action_name = 'YES'
**      action_view = l_api
**      is_default_button = abap_true ).
**
**      l_popup->subscribe_to_button_event(
**      button = if_wd_window=>co_button_no
**      action_name = 'NO'
**      action_view = l_api
**      is_default_button = abap_false ).
**
**      l_popup->open( ).
**
**
**    ELSE.
**
**
**      lo_api_controller ?= wd_this->wd_get_api( ).
**
**      CALL METHOD lo_api_controller->get_message_manager
**        RECEIVING
**          message_manager = lo_message_manager.
**
**      IF ls_mast-stlan IS INITIAL.
**
*** report message
**        CALL METHOD lo_message_manager->report_attribute_error_message
**          EXPORTING
**            message_text   = 'Please enter the BOM usage'
**            element        = le_mast
**            attribute_name = 'STLAN'.
**
**      ENDIF.
**
**      IF ls_mast-matnr IS INITIAL.
**
*** report message
**        CALL METHOD lo_message_manager->report_attribute_error_message
**          EXPORTING
**            message_text   = 'Please enter the correct Material number'
**            element        = le_mast
**            attribute_name = 'MATNR'.
**
**      ENDIF.
**
***
**** report message
***      CALL METHOD lo_message_manager->report_error_message
***        EXPORTING
***          message_text = 'No records has been selected'.
**
**    ENDIF.
***    ENDIF.
**  ELSE.
**
**    IF ls_mast-stlan IS INITIAL.
**
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please enter the BOM usage'
**          element        = le_mast
**          attribute_name = 'STLAN'.
**
**    ENDIF.
**
**    IF ls_mast-matnr IS INITIAL.
**
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please enter Material number'
**          element        = le_mast
**          attribute_name = 'MATNR'.
**
**    ENDIF.
**
**  ENDIF.
**) End of Changes Manikandan. S
ENDMETHOD.

METHOD onactionhelp .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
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

method ONACTIONNO . "#EC NEEDED
endmethod.

METHOD onactionno_varient .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.

  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
  DATA ls_var_visi TYPE wd_this->element_var_visi.

  DATA lo_nd_var_matnr TYPE REF TO if_wd_context_node.

  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).

  lo_nd_var_matnr = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).

  lo_nd_var_matnr->invalidate( ).

  lo_el_var_visi = lo_nd_var_visi->get_element( ).

  ls_var_visi-varient = abap_false.
  ls_var_visi-visi_table = abap_false.

  lo_el_var_visi->set_static_attributes(
     static_attributes = ls_var_visi ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
*  DATA ls_var_visi TYPE wd_this->element_var_visi.
*
*  DATA lo_nd_var_matnr TYPE REF TO if_wd_context_node.
*
*  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*
*  lo_nd_var_matnr = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*
*  lo_nd_var_matnr->invalidate( ).
*
*  lo_el_var_visi = lo_nd_var_visi->get_element( ).
*
*  ls_var_visi-varient = abap_false.
*  ls_var_visi-visi_table = abap_false.
*
*  lo_el_var_visi->set_static_attributes(
*     static_attributes = ls_var_visi ).
ENDMETHOD.

method ONACTIONVAR_ENABLE .
    "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
   DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.

    DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
    DATA ls_var_visi TYPE wd_this->element_var_visi.

    lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).

    lo_el_var_visi = lo_nd_var_visi->get_element( ).

    ls_var_visi-varient = abap_true.

    lo_el_var_visi->set_static_attributes(
       static_attributes = ls_var_visi ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*    DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
*
*    DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
*    DATA ls_var_visi TYPE wd_this->element_var_visi.
*
*    lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*
*    lo_el_var_visi = lo_nd_var_visi->get_element( ).
*
*    ls_var_visi-varient = abap_true.
*
*    lo_el_var_visi->set_static_attributes(
*       static_attributes = ls_var_visi ).


endmethod.

METHOD onactionyes .
  wd_this->fire_main_out_plg( ).
ENDMETHOD.

METHOD onactionyes_cancel .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  "Added by Abhi on 9/Nov/15.
  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
  DATA ls_var_visi TYPE wd_this->element_var_visi.

  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
  lo_el_var_visi = lo_nd_var_visi->get_element( ).
  wd_comp_controller->gv_varient_flag = abap_false.

  ls_var_visi-varient = abap_false.
  ls_var_visi-visi_create = abap_true.

  lo_el_var_visi->set_static_attributes(
     static_attributes = ls_var_visi ).
*  Commented by Abhi on 12/oct/15.
  wd_this->fire_search_plg(
  ).

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.

  DATA ln_text   TYPE REF TO if_wd_context_node.
  DATA le_text   TYPE REF TO if_wd_context_element.
  DATA ls_text   TYPE        wd_this->element_text.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lv_antxt TYPE string.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  ln_mast->invalidate( ).

  ln_mast->set_attribute(
    EXPORTING
      name  = 'STLAN'
      value = '1' ).

*  DATA ln_text TYPE REF TO if_wd_context_node.
*  DATA le_text TYPE REF TO if_wd_context_element.
*  DATA ls_text TYPE        wd_this->element_text.

  ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).

  ln_text->invalidate( ).

  IF ls_mast-stlan IS NOT INITIAL.

    SELECT SINGLE antxt
      FROM t416t
      INTO lv_antxt
      WHERE stlan EQ ls_mast-stlan
        AND spras EQ 'EN'.

    IF lv_antxt IS NOT INITIAL.

      ln_text->set_attribute(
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

      ln_text->invalidate( ).

    ENDIF.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  "Added by Abhi on 9/Nov/15.
*  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
*  DATA ls_var_visi TYPE wd_this->element_var_visi.
*
*  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*
*  lo_el_var_visi = lo_nd_var_visi->get_element( ).
*
*  wd_comp_controller->gv_varient_flag = abap_false.
*
*  ls_var_visi-varient = abap_false.
*  ls_var_visi-visi_create = abap_true.
*
*  lo_el_var_visi->set_static_attributes(
*     static_attributes = ls_var_visi ).
**  Commented by Abhi on 12/oct/15.
*  wd_this->fire_search_plg(
*  ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
*  DATA ln_text   TYPE REF TO if_wd_context_node.
*  DATA le_text   TYPE REF TO if_wd_context_element.
*  DATA ls_text   TYPE        wd_this->element_text.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  DATA lv_antxt TYPE string.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*
*  ln_mast->invalidate( ).
*
*  ln_mast->set_attribute(
*    EXPORTING
*      name  = 'STLAN'
*      value = '1' ).
*
**  DATA ln_text TYPE REF TO if_wd_context_node.
**  DATA le_text TYPE REF TO if_wd_context_element.
**  DATA ls_text TYPE        wd_this->element_text.
*
*  ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
*
*  ln_text->invalidate( ).
*
*  IF ls_mast-stlan IS NOT INITIAL.
*
*    SELECT SINGLE antxt
*      FROM t416t
*      INTO lv_antxt
*      WHERE stlan EQ ls_mast-stlan
*        AND spras EQ 'EN'.
*
*    IF lv_antxt IS NOT INITIAL.
*
*      ln_text->set_attribute(
*        EXPORTING
*          name = 'ANTXT'
*          value = lv_antxt ).
*
*    ELSE.
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter the correct BOM usage'
*          element        = le_mast
*          attribute_name = 'STLAN'.
*
*      ln_text->invalidate( ).
*
*    ENDIF.
*
*  ENDIF.
ENDMETHOD.

METHOD onactionyes_varient .
  "********************************************************************************
  "---------------------------Copied from Gabriel----------------------------------
  "********************************************************************************
  DATA lv_err TYPE boolean.
  DATA lo_nd_stpo_row_sle TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo_row_sle TYPE REF TO if_wd_context_element.
  DATA ls_stpo_row_sle TYPE wd_this->element_stpo_row_sle.
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
  DATA ls_var_visi TYPE wd_this->element_var_visi.


  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).

  lo_el_var_visi = lo_nd_var_visi->get_element( ).

  lo_nd_stpo_row_sle = wd_context->get_child_node( name = wd_this->wdctx_stpo_row_sle ).
  lo_el_stpo_row_sle = lo_nd_stpo_row_sle->get_element( ).


  wd_comp_controller->varient_bom_validation( IMPORTING ev_err = lv_err ).
  IF lv_err IS INITIAL.
    MOVE 04 TO ls_stpo_row_sle-selmode.
    ls_stpo_row_sle-var_bom_btn = abap_true.
    lo_el_stpo_row_sle->set_static_attributes(
   static_attributes = ls_stpo_row_sle ).

    ls_var_visi-varient = abap_true.
    ls_var_visi-visi_table = abap_true.
    lo_el_var_visi->set_static_attributes(
   static_attributes = ls_var_visi ).

    wd_comp_controller->get_var_bom_details( ).


  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_err TYPE boolean.
*  DATA lo_nd_stpo_row_sle TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_stpo_row_sle TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_row_sle TYPE wd_this->element_stpo_row_sle.
*  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*  DATA lo_api_component  TYPE REF TO if_wd_component.
*  DATA lo_window         TYPE REF TO if_wd_window.
*
*  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
*  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
*  DATA ls_var_visi TYPE wd_this->element_var_visi.
*
*
*  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*
*  lo_el_var_visi = lo_nd_var_visi->get_element( ).
*
*  lo_nd_stpo_row_sle = wd_context->get_child_node( name = wd_this->wdctx_stpo_row_sle ).
*  lo_el_stpo_row_sle = lo_nd_stpo_row_sle->get_element( ).
*
*
*  wd_comp_controller->varient_bom_validation( IMPORTING ev_err = lv_err ).
*  IF lv_err IS INITIAL.
*    MOVE 04 TO ls_stpo_row_sle-selmode.
*    ls_stpo_row_sle-var_bom_btn = abap_true.
*    lo_el_stpo_row_sle->set_static_attributes(
*   static_attributes = ls_stpo_row_sle ).
*
*    ls_var_visi-varient = abap_true.
*    ls_var_visi-visi_table = abap_true.
*    lo_el_var_visi->set_static_attributes(
*   static_attributes = ls_var_visi ).
*
*    wd_comp_controller->get_var_bom_details( ).
*
*
*  ENDIF.
ENDMETHOD.

endclass.
 