*=====================================================================*
* Intf.: if_v_plant_main  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_PLANT_MAIN> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160819
*=====================================================================*
interface if_v_plant_main.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_assigned_plant type string value `ASSIGNED_PLANT`.
  types:
    begin of Element_assigned_plant,
      WERKS  type WERKS_D,
    end of Element_assigned_plant,  "#EC NEEDED
    Elements_assigned_plant type 
       standard table of Element_assigned_plant
       with default key. "#EC NEEDED
  constants:
    wdctx_assi_plant type string value `ASSI_PLANT`.
  types:
    begin of Element_assi_plant,
      WERKS  type WERKS_D,
      WTEXT  type WTEXT,
    end of Element_assi_plant,  "#EC NEEDED
    Elements_assi_plant type 
       standard table of Element_assi_plant
       with default key. "#EC NEEDED
  constants:
    wdctx_curr_bom type string value `CURR_BOM`.
  types:
    begin of Element_curr_bom,
      STLNR  type STNUM,
      STLAN  type STLAN,
      BOM_TEXT  type STZU-ZTEXT,
      ANTXT  type ANTXT,
    end of Element_curr_bom,  "#EC NEEDED
    Elements_curr_bom type 
       standard table of Element_curr_bom
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_plt_stko type string value `PLT_STKO`.
  types:
    begin of Element_plt_stko,
      STLNR  type /INOWITS/MB_STKO-STLNR,
      STLAL  type /INOWITS/MB_STKO-STLAL,
      LOEKZ  type /INOWITS/MB_STKO-LOEKZ,
      BMENG  type /INOWITS/MB_STKO-BMENG,
      STKTX  type /INOWITS/MB_STKO-STKTX,
      AUSKZ  type /INOWITS/MB_STKO-AUSKZ,
      CELL_DESIGN  type WDUI_TABLE_CELL_DESIGN,
    end of Element_plt_stko,  "#EC NEEDED
    Elements_plt_stko type 
       standard table of Element_plt_stko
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
  methods DESCRIPTION  ."#EC NEEDED
  methods VALIDATION  ."#EC NEEDED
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
  methods Get_create_assignment_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_cancel_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8iiaij2twhyy2fa>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLECREATE_PLANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_INITIATOR
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_ASSIGNMENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CANCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_search_Plg  ."#EC NEEDED
  methods Fire_to_plant_select_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    FLAG  type Wdy_Boolean.
endinterface.
*=====================================================================*
* Class: CL_V_PLANT_MAIN_Ctr
* Purp.: definitions for application defined methods of controller
*        V_PLANT_MAIN (VIEW)
* UDate: 20261208 160819
*=====================================================================*
class CL_V_PLANT_MAIN_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_PLANT_MAIN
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
  methods VALIDATION  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLECREATE_PLANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_INITIATOR
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBACK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_ASSIGNMENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CANCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_PLANT_MAIN,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_PLANT_MAIN_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_PLANT_MAIN> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160819
*=====================================================================*
class CL_V_PLANT_MAIN_Ctr implementation.
 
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
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP_CP' ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
*  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
*  DATA ls_roadmap TYPE wd_this->element_roadmap.
*
*  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
*  lo_el_roadmap = lo_nd_roadmap->get_element( ).
*
*  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP_CP' ).

ENDMETHOD.

METHOD wddomodifyview .
  wd_this->description( ).
  wd_this->validation( ).


  DATA lo_nd_assi_plant TYPE REF TO if_wd_context_node.
  DATA lo_el_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE wd_this->element_assi_plant.

  lo_nd_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  lo_el_assi_plant = lo_nd_assi_plant->get_element( ).
  lo_el_assi_plant->get_static_attributes(
    IMPORTING
      static_attributes = ls_assi_plant ).

  DATA lo_nd_assigned_plant TYPE REF TO if_wd_context_node.
  DATA lo_el_assigned_plant TYPE REF TO if_wd_context_element.
  DATA ls_assigned_plant TYPE wd_this->element_assigned_plant.

  lo_nd_assigned_plant = wd_context->get_child_node( name = wd_this->wdctx_assigned_plant ).
  lo_el_assigned_plant = lo_nd_assigned_plant->get_element( ).

  MOVE ls_assi_plant-werks TO ls_assigned_plant-werks.

  lo_el_assigned_plant->set_static_attributes(
     static_attributes = ls_assigned_plant ).

ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD description .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_mast.

  DATA ln_text   TYPE REF TO if_wd_context_node.
  DATA le_text   TYPE REF TO if_wd_context_element.
  DATA ls_text   TYPE        wd_this->element_text.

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

  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
  DATA le_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE wd_this->element_assi_plant.

  DATA lv_plant1  TYPE        wtext.

  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  le_assi_plant = ln_assi_plant->get_element( ).

  IF le_assi_plant IS NOT INITIAL.

    le_assi_plant->get_static_attributes(
      IMPORTING
        static_attributes = ls_assi_plant ).

    IF ls_assi_plant-werks IS NOT INITIAL.

      SELECT SINGLE name1
        FROM t001w
        INTO lv_plant1
        WHERE werks EQ ls_assi_plant-werks.

      IF lv_plant1 IS NOT INITIAL.

        ln_assi_plant->set_attribute(
          EXPORTING
            name = 'WTEXT'
            value = lv_plant1 ).

*        wd_this->flag = 'X'.

      ELSE.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the correct plant'
            element        = le_assi_plant
            attribute_name = 'WERKS'.

*        wd_this->flag = ' '.

*        ln_t->invalidate( ).

      ENDIF.

    ENDIF.

  ENDIF.
  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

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
      AND spras EQ sy-langu.

    IF lv_maktx IS NOT INITIAL.

      ln_text->set_attribute(
        EXPORTING
          name = 'MAKTX'
          value = lv_maktx ).

*      wd_this->flag = 'X'.

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct Material number'
          element        = le_mast
          attribute_name = 'MATNR'.

*      wd_this->flag = ' '.

      ln_text->invalidate( ).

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

*      wd_this->flag = 'X'.

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct plant'
          element        = le_mast
          attribute_name = 'WERKS'.

      ln_text->invalidate( ).

*      wd_this->flag = ' '.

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

*      wd_this->flag = 'X'.

    ELSE.
* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct BOM usage'
          element        = le_mast
          attribute_name = 'STLAN'.

*      wd_this->flag = ' '.

      ln_text->invalidate( ).

    ENDIF.

  ELSE.
* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter the BOM usage'
        element        = le_mast
        attribute_name = 'STLAN'.

    ln_text->invalidate( ).

*    wd_this->flag = ' '.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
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
*  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
*  DATA le_assi_plant TYPE REF TO if_wd_context_element.
*  DATA ls_assi_plant TYPE wd_this->element_assi_plant.
*
*  DATA lv_plant1  TYPE        wtext.
*
*  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
*  le_assi_plant = ln_assi_plant->get_element( ).
*
*  IF le_assi_plant IS NOT INITIAL.
*
*    le_assi_plant->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_assi_plant ).
*
*    IF ls_assi_plant-werks IS NOT INITIAL.
*
*      SELECT SINGLE name1
*        FROM t001w
*        INTO lv_plant1
*        WHERE werks EQ ls_assi_plant-werks.
*
*      IF lv_plant1 IS NOT INITIAL.
*
*        ln_assi_plant->set_attribute(
*          EXPORTING
*            name = 'WTEXT'
*            value = lv_plant1 ).
*
**        wd_this->flag = 'X'.
*
*      ELSE.
*
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the correct plant'
*            element        = le_assi_plant
*            attribute_name = 'WERKS'.
*
**        wd_this->flag = ' '.
*
**        ln_t->invalidate( ).
*
*      ENDIF.
*
*    ENDIF.
*
*  ENDIF.
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
*  le_text = ln_text->get_element( ).
*
*  IF ls_mast-matnr IS NOT INITIAL.
*
*    SELECT SINGLE maktx
*      FROM makt
*      INTO lv_maktx
*      WHERE matnr EQ ls_mast-matnr
*      and spras eq sy-langu.
*
*    IF lv_maktx IS NOT INITIAL.
*
*      ln_text->set_attribute(
*        EXPORTING
*          name = 'MAKTX'
*          value = lv_maktx ).
*
**      wd_this->flag = 'X'.
*
*    ELSE.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter the correct Material number'
*          element        = le_mast
*          attribute_name = 'MATNR'.
*
**      wd_this->flag = ' '.
*
*      ln_text->invalidate( ).
*
*    ENDIF.
*
*  ENDIF.
*
*  IF ls_mast-werks IS NOT INITIAL.
*
*    SELECT SINGLE name1
*      FROM t001w
*      INTO lv_plant
*      WHERE werks EQ ls_mast-werks.
*
*    IF lv_plant IS NOT INITIAL.
*
*      ln_text->set_attribute(
*        EXPORTING
*          name = 'WTEXT'
*          value = lv_plant ).
*
**      wd_this->flag = 'X'.
*
*    ELSE.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter the correct plant'
*          element        = le_mast
*          attribute_name = 'WERKS'.
*
*      ln_text->invalidate( ).
*
**      wd_this->flag = ' '.
*
*    ENDIF.
*
*  ENDIF.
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
**      wd_this->flag = 'X'.
*
*    ELSE.
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please enter the correct BOM usage'
*          element        = le_mast
*          attribute_name = 'STLAN'.
*
**      wd_this->flag = ' '.
*
*      ln_text->invalidate( ).
*
*    ENDIF.
*
*  ELSE.
** report message
*    CALL METHOD lo_message_manager->report_attribute_error_message
*      EXPORTING
*        message_text   = 'Please enter the BOM usage'
*        element        = le_mast
*        attribute_name = 'STLAN'.
*
*    ln_text->invalidate( ).
*
**    wd_this->flag = ' '.
*
*  ENDIF.

ENDMETHOD.

METHOD validation .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
   DATA ln_assi_plant TYPE REF TO if_wd_context_node.
  DATA le_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE        wd_this->element_assi_plant.

  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  le_assi_plant = ln_assi_plant->get_element( ).

  IF le_assi_plant IS NOT INITIAL.

    le_assi_plant->get_static_attributes(
      IMPORTING
        static_attributes = ls_assi_plant ).

  ENDIF.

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

  TYPES : BEGIN OF ty_mat,
            matnr TYPE matnr,
            werks TYPE werks_d,
          END OF ty_mat.
  DATA ls_mat TYPE ty_mat."m_mat1b.
  DATA lt_mat TYPE TABLE OF ty_mat."m_mat1b.
  DATA lt_marc TYPE TABLE OF ty_mat."m_mat1b.
  DATA lv_text TYPE string.
  DATA lv_mtart TYPE mtart.


  IF ls_assi_plant-werks IS NOT INITIAL.

    SELECT matnr werks"mast_werks
      FROM mard"m_mat1b
      INTO TABLE lt_mat
     WHERE matnr EQ ls_mast-matnr.

    SELECT matnr werks
      FROM marc
    INTO TABLE lt_marc
   WHERE matnr EQ ls_mast-matnr
     AND werks EQ ls_assi_plant-werks.


    IF lt_marc IS INITIAL OR lt_mat IS INITIAL.

      IF sy-subrc NE 0.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = ls_mast-matnr
          IMPORTING
            output = ls_mast-matnr.

        CLEAR : lv_text.

        CONCATENATE 'Material : ' ls_mast-matnr ' not maintained in plant : ' ls_assi_plant-werks
          INTO lv_text SEPARATED BY space.
* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text"'Material selected not maintained for the plant'
            element        = le_assi_plant
            attribute_name = 'WERKS'.

        wd_this->flag = ' '.

      ELSE.

        wd_this->flag = 'X'.

      ENDIF.

    ELSE.

      wd_this->flag = 'X'.

    ENDIF.

  ENDIF.

  IF ls_mast-matnr IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the Material number'
        element        = le_mast
        attribute_name = 'MATNR'.

*    wd_this->flag = ' '.
*    ENDIF.

  ELSEIF ls_mast-stlan IS INITIAL.

* report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please fill the Usage'
*          element        = le_mast
*          attribute_name = 'STLAN'.

  ENDIF.
  IF ls_mast-werks IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter the Plant'
        element        = le_mast
        attribute_name = 'WERKS'.

*    wd_this->flag = ' '.
  ELSE.
*    wd_this->flag = 'X'.
  ENDIF.

*  ENDIF.

*  ELSEIF ls_mast-stlan = '8' OR ls_mast-stlan = 'M' OR ls_mast-stlan = 'C'.
*
*    SELECT SINGLE mtart
*      FROM mara
*      INTO lv_mtart
*     WHERE matnr = ls_mast-matnr.
*
*    IF lv_mtart = 'ROH'.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Material type ROH not supported for BOM usage M/8/C'
*          element        = le_mast
*          attribute_name = 'MATNR'.
*
*    ENDIF.
*
    "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
*  DATA le_assi_plant TYPE REF TO if_wd_context_element.
*  DATA ls_assi_plant TYPE        wd_this->element_assi_plant.
*
*  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
*  le_assi_plant = ln_assi_plant->get_element( ).
*
*  IF le_assi_plant IS NOT INITIAL.
*
*    le_assi_plant->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_assi_plant ).
*
*  ENDIF.
*
*  DATA ln_mast               TYPE REF TO if_wd_context_node.
*  DATA le_mast               TYPE REF TO if_wd_context_element.
*  DATA ls_mast               TYPE        wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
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
*  TYPES : BEGIN OF ty_mat,
*            matnr TYPE matnr,
*            werks TYPE werks_d,
*          END OF ty_mat.
*  DATA ls_mat TYPE ty_mat."m_mat1b.
*  DATA lt_mat TYPE TABLE OF ty_mat."m_mat1b.
*  DATA lt_marc TYPE TABLE OF ty_mat."m_mat1b.
*  DATA lv_text TYPE string.
*  DATA lv_mtart TYPE mtart.
*
*
*  IF ls_assi_plant-werks IS NOT INITIAL.
*
*    SELECT matnr werks"mast_werks
*      FROM mard"m_mat1b
*      INTO TABLE lt_mat
*     WHERE matnr EQ ls_mast-matnr.
*
*    SELECT matnr werks
*      FROM marc
*    INTO TABLE lt_marc
*   WHERE matnr EQ ls_mast-matnr
*     AND werks EQ ls_assi_plant-werks.
*
*
*    IF lt_marc IS INITIAL OR lt_mat IS INITIAL.
*
*      IF sy-subrc NE 0.
*
*        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*          EXPORTING
*            input  = ls_mast-matnr
*          IMPORTING
*            output = ls_mast-matnr.
*
*        CLEAR : lv_text.
*
*        CONCATENATE 'Material : ' ls_mast-matnr ' not maintained in plant : ' ls_assi_plant-werks
*          INTO lv_text SEPARATED BY space.
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = lv_text"'Material selected not maintained for the plant'
*            element        = le_assi_plant
*            attribute_name = 'WERKS'.
*
*        wd_this->flag = ' '.
*
*      ELSE.
*
*        wd_this->flag = 'X'.
*
*      ENDIF.
*
*    ELSE.
*
*      wd_this->flag = 'X'.
*
*    ENDIF.
*
*  ENDIF.
*
*  IF ls_mast-matnr IS INITIAL.
*
** report message
*    CALL METHOD lo_message_manager->report_attribute_error_message
*      EXPORTING
*        message_text   = 'Please fill the Material number'
*        element        = le_mast
*        attribute_name = 'MATNR'.
*
**    wd_this->flag = ' '.
**    ENDIF.
*
*  ELSEIF ls_mast-stlan IS INITIAL.
*
** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Please fill the Usage'
**          element        = le_mast
**          attribute_name = 'STLAN'.
*
*  ENDIF.
*  IF ls_mast-werks IS INITIAL.
*
** report message
*    CALL METHOD lo_message_manager->report_attribute_error_message
*      EXPORTING
*        message_text   = 'Please enter the Plant'
*        element        = le_mast
*        attribute_name = 'WERKS'.
*
**    wd_this->flag = ' '.
*  ELSE.
**    wd_this->flag = 'X'.
*  ENDIF.
*
**  ENDIF.
*
**  ELSEIF ls_mast-stlan = '8' OR ls_mast-stlan = 'M' OR ls_mast-stlan = 'C'.
**
**    SELECT SINGLE mtart
**      FROM mara
**      INTO lv_mtart
**     WHERE matnr = ls_mast-matnr.
**
**    IF lv_mtart = 'ROH'.
**
*** report message
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Material type ROH not supported for BOM usage M/8/C'
**          element        = le_mast
**          attribute_name = 'MATNR'.
**
**    ENDIF.
**
ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLECREATE_PLANT .
    DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP_CP' ).
endmethod.

method HANDLEFROM_INITIATOR .
    DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_KEY_DATA_CP_CP' ).
endmethod.

METHOD onactionback .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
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


ENDMETHOD.

METHOD onactioncreate_assignment .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_curr_bom      TYPE REF TO if_wd_context_node.
  DATA le_curr_bom      TYPE REF TO if_wd_context_element.
  DATA ls_curr_bom      TYPE        wd_this->element_curr_bom.

  DATA ln_assi_plant    TYPE REF TO if_wd_context_node.
  DATA le_assi_plant    TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant    TYPE        wd_this->element_assi_plant.

  DATA lv_stlal         TYPE        stlal.
  DATA lv_plant         TYPE        werks_d.
* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.

  DATA lt_stko TYPE TABLE OF stko.
  DATA ls_stko TYPE stko.

  DATA ln_plt_stko TYPE REF TO if_wd_context_node.
  DATA le_plt_stko TYPE REF TO if_wd_context_element.
  DATA ls_plt_stko TYPE        wd_this->element_plt_stko.
  DATA lt_plt_stko TYPE        wd_this->elements_plt_stko.

  ln_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
  le_plt_stko = ln_plt_stko->get_element( ).

  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
  le_curr_bom = ln_curr_bom->get_element( ).

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  le_assi_plant = ln_assi_plant->get_element( ).

  IF le_assi_plant IS NOT INITIAL.

    le_assi_plant->get_static_attributes(
      IMPORTING
        static_attributes = ls_assi_plant ).
  ENDIF.
  IF le_mast IS NOT INITIAL.

    le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ENDIF.

  IF ls_assi_plant-werks IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter the Assignment Plant'
        element        = le_assi_plant
        attribute_name = 'WERKS'.
  ELSE.
**    SELECT SINGLE werks
**      FROM mast INTO lv_plant
**    WHERE werks EQ ls_assi_plant-werks
**      AND stlal EQ ls_mast-stlal
**      AND matnr EQ ls_mast-matnr.
**
**    IF lv_plant IS NOT INITIAL.
**
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = 'Alternative is already allocated in the plant'
**          attribute_name = 'WERKS'
**          element        = le_assi_plant.
**
**      EXIT.
**
**    ENDIF.
  ENDIF.


  IF le_mast IS NOT INITIAL.

    "----------- Start of Comment by R.M on 12th Jan. 2020 -----------------

*    IF ls_assi_plant-werks = ls_mast-werks.

* report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = '(Initial) plant same as allocated plant'
*          element        = le_mast
*          attribute_name = 'WERKS'.
*
*      EXIT.
*    ENDIF.

    "------------ End of Comment by R.M on 12th Jan. 2020 -------------------

    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_mast-stlnr
        IMPORTING
          output = ls_mast-stlnr.

      SELECT * FROM stko
        INTO TABLE lt_stko
       WHERE stlnr = ls_mast-stlnr.


      MOVE ls_mast-stlnr TO ls_curr_bom-stlnr.
      SELECT SINGLE ztext
        FROM stzu
        INTO ls_curr_bom-bom_text
       WHERE stlnr = ls_curr_bom-stlnr.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = ls_curr_bom-stlnr
        IMPORTING
          output = ls_curr_bom-stlnr.

      MOVE ls_mast-stlan TO ls_curr_bom-stlan.
      ln_curr_bom->bind_structure( ls_curr_bom ).

      ln_mast->bind_structure( ls_mast ).

      LOOP AT lt_stko INTO ls_stko.
        IF ( ls_mast-stlal IS NOT INITIAL AND ls_stko-stlal = ls_mast-stlal )
          OR ls_mast-stlal IS INITIAL.
          MOVE-CORRESPONDING ls_stko TO ls_plt_stko.
          APPEND ls_plt_stko TO lt_plt_stko.
        ENDIF.
      ENDLOOP.

      IF wd_this->flag = 'X'.

        ln_plt_stko->bind_table( lt_plt_stko ).
        wd_this->fire_to_plant_select_plg( ).

      ENDIF.

    ELSE.

      IF ls_mast-stlan IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the BOM usage'
            element        = le_mast
            attribute_name = 'STLAN'.

      ENDIF.

      IF ls_mast-matnr IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the Material number'
            element        = le_mast
            attribute_name = 'MATNR'.

      ENDIF.

      IF ls_mast-werks IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter the Plant'
            element        = le_mast
            attribute_name = 'WERKS'.

      ENDIF.

    ENDIF.

  ELSE.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

*     report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No Records Selected'.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_curr_bom      TYPE REF TO if_wd_context_node.
*  DATA le_curr_bom      TYPE REF TO if_wd_context_element.
*  DATA ls_curr_bom      TYPE        wd_this->element_curr_bom.
*
*  DATA ln_assi_plant    TYPE REF TO if_wd_context_node.
*  DATA le_assi_plant    TYPE REF TO if_wd_context_element.
*  DATA ls_assi_plant    TYPE        wd_this->element_assi_plant.
*
*  DATA lv_stlal         TYPE        stlal.
*  DATA lv_plant         TYPE        werks_d.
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
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
*  DATA lt_stko TYPE TABLE OF stko.
*  DATA ls_stko TYPE stko.
*
*  DATA ln_plt_stko TYPE REF TO if_wd_context_node.
*  DATA le_plt_stko TYPE REF TO if_wd_context_element.
*  DATA ls_plt_stko TYPE        wd_this->element_plt_stko.
*  DATA lt_plt_stko TYPE        wd_this->elements_plt_stko.
*
*  ln_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
*  le_plt_stko = ln_plt_stko->get_element( ).
*
*  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
*  le_curr_bom = ln_curr_bom->get_element( ).
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
*  le_assi_plant = ln_assi_plant->get_element( ).
*
*  IF le_assi_plant IS NOT INITIAL.
*
*    le_assi_plant->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_assi_plant ).
*  ENDIF.
*  IF le_mast IS NOT INITIAL.
*
*    le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  ENDIF.
*  IF ls_assi_plant-werks IS INITIAL.
*
** report message
*    CALL METHOD lo_message_manager->report_attribute_error_message
*      EXPORTING
*        message_text   = 'Please enter the Assignment Plant'
*        element        = le_assi_plant
*        attribute_name = 'WERKS'.
*  ELSE.
*    SELECT SINGLE werks
*      FROM mast INTO lv_plant
*    WHERE werks EQ ls_assi_plant-werks
*      AND stlal EQ ls_mast-stlal
*      AND matnr EQ ls_mast-matnr.
*
*    IF lv_plant IS NOT INITIAL.
*
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Alternative is already allocated in the plant'
*          attribute_name = 'WERKS'
*          element        = le_assi_plant.
*
*      EXIT.
*
*    ENDIF.
*  ENDIF.
*
*
*  IF le_mast IS NOT INITIAL.
*
*    IF ls_assi_plant-werks = ls_mast-werks.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = '(Initial) plant same as allocated plant'
*          element        = le_mast
*          attribute_name = 'WERKS'.
*
*      EXIT.
*    ENDIF.
*
*    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input  = ls_mast-stlnr
*        IMPORTING
*          output = ls_mast-stlnr.
*
*      SELECT * FROM stko
*        INTO TABLE lt_stko
*       WHERE stlnr = ls_mast-stlnr.
*
*
*      MOVE ls_mast-stlnr TO ls_curr_bom-stlnr.
*      SELECT SINGLE ztext
*        FROM stzu
*        INTO ls_curr_bom-bom_text
*       WHERE stlnr = ls_curr_bom-stlnr.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*        EXPORTING
*          input  = ls_curr_bom-stlnr
*        IMPORTING
*          output = ls_curr_bom-stlnr.
*
*      MOVE ls_mast-stlan TO ls_curr_bom-stlan.
*      ln_curr_bom->bind_structure( ls_curr_bom ).
*
*      ln_mast->bind_structure( ls_mast ).
*
*      LOOP AT lt_stko INTO ls_stko.
*        IF ( ls_mast-stlal IS NOT INITIAL AND ls_stko-stlal = ls_mast-stlal )
*          OR ls_mast-stlal IS INITIAL.
*          MOVE-CORRESPONDING ls_stko TO ls_plt_stko.
*          APPEND ls_plt_stko TO lt_plt_stko.
*        ENDIF.
*      ENDLOOP.
*
*      IF wd_this->flag = 'X'.
*
*        ln_plt_stko->bind_table( lt_plt_stko ).
*        wd_this->fire_to_plant_select_plg( ).
*
*      ENDIF.
*
*    ELSE.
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
*            message_text   = 'Please enter the Material number'
*            element        = le_mast
*            attribute_name = 'MATNR'.
*
*      ENDIF.
*
*      IF ls_mast-werks IS INITIAL.
*
** report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please enter the Plant'
*            element        = le_mast
*            attribute_name = 'WERKS'.
*
*      ENDIF.
*
*    ENDIF.
*
*  ELSE.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionenter .
  wd_this->description( ).
  wd_this->validation( ).
ENDMETHOD.

method ONACTIONHELP .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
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

endmethod.

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONYES_CANCEL .
  wd_this->fire_to_search_plg( ).
endmethod.

endclass.
 