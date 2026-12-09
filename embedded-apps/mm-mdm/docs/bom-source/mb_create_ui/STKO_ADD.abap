*=====================================================================*
* Intf.: if_stko_add  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <STKO_ADD> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161727
*=====================================================================*
interface if_stko_add.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_description type string value `DESCRIPTION`.
  types:
    begin of Element_description,
      COM_TXT  type RC29P-KTEXT,
      CAT_TXT  type RC29P-PTEXT,
      MAKTX  type MAKTX,
      WTEXT  type WTEXT,
      ATEXT  type ATEXT,
      LAB_TEXT  type LBTXT,
      KLATX  type ARTTXT,
      PTEXT  type PTTXT,
      ITEM_TXT  type PTTXT,
    end of Element_description,  "#EC NEEDED
    Elements_description type 
       standard table of Element_description
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_stko type string value `STKO`.
  types:
    begin of Element_stko,
      MANDT  type /INOWITS/MB_STKO-MANDT,
      TRANSID  type /INOWITS/MB_STKO-TRANSID,
      STLTY  type /INOWITS/MB_STKO-STLTY,
      STLNR  type /INOWITS/MB_STKO-STLNR,
      STLAL  type /INOWITS/MB_STKO-STLAL,
      STKOZ  type /INOWITS/MB_STKO-STKOZ,
      DATUV  type /INOWITS/MB_STKO-DATUV,
      TECHV  type /INOWITS/MB_STKO-TECHV,
      AENNR  type /INOWITS/MB_STKO-AENNR,
      LKENZ  type /INOWITS/MB_STKO-LKENZ,
      LOEKZ  type /INOWITS/MB_STKO-LOEKZ,
      VGKZL  type /INOWITS/MB_STKO-VGKZL,
      ANDAT  type /INOWITS/MB_STKO-ANDAT,
      ANNAM  type /INOWITS/MB_STKO-ANNAM,
      AEDAT  type /INOWITS/MB_STKO-AEDAT,
      AENAM  type /INOWITS/MB_STKO-AENAM,
      BMEIN  type /INOWITS/MB_STKO-BMEIN,
      BMENG  type /INOWITS/MB_STKO-BMENG,
      CADKZ  type /INOWITS/MB_STKO-CADKZ,
      LABOR  type /INOWITS/MB_STKO-LABOR,
      LTXSP  type /INOWITS/MB_STKO-LTXSP,
      STKTX  type /INOWITS/MB_STKO-STKTX,
      STLST  type /INOWITS/MB_STKO-STLST,
      WRKAN  type /INOWITS/MB_STKO-WRKAN,
      DVDAT  type /INOWITS/MB_STKO-DVDAT,
      DVNAM  type /INOWITS/MB_STKO-DVNAM,
      AEHLP  type /INOWITS/MB_STKO-AEHLP,
      ALEKZ  type /INOWITS/MB_STKO-ALEKZ,
      GUIDX  type /INOWITS/MB_STKO-GUIDX,
      STLBE  type /INOWITS/MB_STKO-STLBE,
      GROES  type /INOWITS/MB_STKO-GROES,
      ZTEXT  type /INOWITS/MB_STKO-ZTEXT,
      LOSVN  type /INOWITS/MB_STKO-LOSVN,
      LOSBS  type /INOWITS/MB_STKO-LOSBS,
      LOSME  type /INOWITS/MB_STKO-LOSME,
      BOM_LTEXT  type /INOWITS/MB_STKO-BOM_LTEXT,
      BOM_ALTEXT  type /INOWITS/MB_STKO-BOM_ALTEXT,
      AUSKZ  type /INOWITS/MB_STKO-AUSKZ,
    end of Element_stko,  "#EC NEEDED
    Elements_stko type 
       standard table of Element_stko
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

  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8giyfprbvq35a>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
endinterface.
*=====================================================================*
* Class: CL_STKO_ADD_Ctr
* Purp.: definitions for application defined methods of controller
*        STKO_ADD (VIEW)
* UDate: 20261208 161727
*=====================================================================*
class CL_STKO_ADD_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_STKO_ADD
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

  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_STKO_ADD,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_STKO_ADD_Ctr 
* Purp.: explicit definitions derived from application coding
*        <STKO_ADD> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161727
*=====================================================================*
class CL_STKO_ADD_Ctr implementation.
 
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

**  DATA lv_groes TYPE string.
**  DATA lv_labor TYPE string.
**
**  DATA ln_mast TYPE REF TO if_wd_context_node.
**  DATA le_mast TYPE REF TO if_wd_context_element.
**  DATA ls_mast TYPE        wd_this->element_mast.
**
**  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**  le_mast = ln_mast->get_element( ).
**
**  DATA ln_stko TYPE REF TO if_wd_context_node.
**  DATA le_stko TYPE REF TO if_wd_context_element.
**  DATA ls_stko TYPE        wd_this->element_stko.
**
**  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
**  le_stko = ln_stko->get_element( ).
**
**  le_mast->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_mast ).
**
**  IF le_stko IS NOT INITIAL.
**
**    IF ls_mast-matnr IS NOT INITIAL .
**
**      SELECT SINGLE groes labor
**        FROM mara
**        INTO (lv_groes , lv_labor)
**       WHERE matnr EQ ls_mast-matnr.
**
**      IF lv_groes  IS NOT INITIAL.
**
**        le_stko->set_attribute(
**          EXPORTING
**            name  = 'GROES'
**            value = lv_groes ).
**
**      ENDIF.
**
**      IF lv_labor  IS NOT INITIAL.
**
**        le_stko->set_attribute(
**          EXPORTING
**            name  = 'LABOR'
**            value = lv_labor ).
**
**      ENDIF.
**    ENDIF.
**
***  DATA ln_stko TYPE REF TO if_wd_context_node.
***  DATA le_stko TYPE REF TO if_wd_context_element.
***  DATA ls_stko TYPE        wd_this->element_stko.
***
***  ln_stko = wd_context->get_child_node( name = 'STKO' ).
***  le_stko = ln_stko->get_element( ).
***
***  DATA ln_mast TYPE REF TO if_wd_context_node.
***  DATA le_mast TYPE REF TO if_wd_context_element.
***  DATA ls_mast TYPE        wd_this->element_mast.
**
**    DATA lv_meins TYPE meins.
**
***  ln_mast = wd_context->get_child_node( name = 'MAST' ).
***  le_mast = ln_mast->get_element( ).
***
***  le_mast->get_static_attributes(
***    IMPORTING
***      static_attributes = ls_mast ).
**
**    le_stko->set_attribute(
**      EXPORTING
**        name  = 'DATUV'
**        value = sy-datum ).
**
**    le_stko->set_attribute(
**      EXPORTING
**        name  = 'STLST'
**        value = '01' ).
**
**    le_stko->set_attribute(
**      EXPORTING
**        name  = 'BMENG'
**        value = '1.000' ).
**
**    SELECT SINGLE meins
**      FROM mara
**      INTO lv_meins
**     WHERE matnr = ls_mast-matnr.
**
**    IF lv_meins IS NOT INITIAL.
**
**      le_stko->set_attribute(
**        EXPORTING
**          name  = 'BMEIN'
**          value = lv_meins ).
**
**    ENDIF.
**
**  ENDIF.

ENDMETHOD.

METHOD wddomodifyview .

  IF first_time EQ abap_true.

    wd_comp_controller->gs_view_readonly-view = 'STKO_ADD'.
    wd_comp_controller->gs_view_readonly-view_ref = view.
    APPEND wd_comp_controller->gs_view_readonly TO
    wd_comp_controller->gt_view_readonly.

  ENDIF.

  "Added from doiint on 29.11.2016

  DATA lv_groes TYPE string.
  DATA lv_labor TYPE string.

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.

  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  le_stko = ln_stko->get_element( ).

  le_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  IF le_stko IS NOT INITIAL.

    "added for BOM Status
    IF ls_stko-stlst IS INITIAL.
      le_stko->set_attribute(
         EXPORTING
           name  = 'STLST'
           value = '01' ).

    ENDIF.

    IF ls_mast-matnr IS NOT INITIAL .

      SELECT SINGLE groes labor
        FROM mara
        INTO (lv_groes , lv_labor)
       WHERE matnr EQ ls_mast-matnr.

      IF lv_groes  IS NOT INITIAL.

        le_stko->set_attribute(
          EXPORTING
            name  = 'GROES'
            value = lv_groes ).

      ENDIF.

      IF lv_labor  IS NOT INITIAL.

        le_stko->set_attribute(
          EXPORTING
            name  = 'LABOR'
            value = lv_labor ).

      ENDIF.
    ENDIF.

*  DATA ln_stko TYPE REF TO if_wd_context_node.
*  DATA le_stko TYPE REF TO if_wd_context_element.
*  DATA ls_stko TYPE        wd_this->element_stko.
*
*  ln_stko = wd_context->get_child_node( name = 'STKO' ).
*  le_stko = ln_stko->get_element( ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.

    DATA lv_meins TYPE meins.
    DATA lv_stlnr TYPE stnum.
    DATA lv_bmeng TYPE bmeng.
    DATA lv_stlal TYPE stlal.

    SELECT SINGLE stlnr
      FROM mast
      INTO lv_stlnr
      WHERE matnr EQ ls_mast-matnr
      AND werks EQ ls_mast-werks.

    IF lv_stlnr IS NOT INITIAL.
      SELECT SINGLE bmeng
        FROM stko
        INTO lv_bmeng
        WHERE stlnr EQ lv_stlnr
        AND stlal EQ ls_mast-stlal.
      IF sy-subrc NE 0.
        SELECT SINGLE bmeng
      FROM stko
      INTO lv_bmeng
      WHERE stlnr EQ lv_stlnr
     .

      ENDIF.
    ENDIF.

*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).

    le_stko->set_attribute(
      EXPORTING
        name  = 'DATUV'
        value = sy-datum ).

*    le_stko->set_attribute(
*      exporting
*        name  = 'STLST'
*        value = '01' ).
    IF ls_stko-bmeng IS INITIAL.

      MOVE 1 TO lv_bmeng.

      IF lv_bmeng IS NOT INITIAL.
        le_stko->set_attribute(
          EXPORTING
            name  = 'BMENG'
            value = lv_bmeng ).
      ENDIF.
    ENDIF.

    SELECT SINGLE meins
      FROM mara
      INTO lv_meins
     WHERE matnr = ls_mast-matnr.

    IF lv_meins IS NOT INITIAL.

      le_stko->set_attribute(
        EXPORTING
          name  = 'BMEIN'
          value = lv_meins ).

    ENDIF.

  ENDIF.

  "Ends
  wd_this->description( ).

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
  DATA lo_context  TYPE REF TO if_wd_context.
  DATA lo_root_node  TYPE REF TO if_wd_context_node.
  DATA lo_nd_data  TYPE REF TO if_wd_context_node_info.
  DATA lt_child_nodes TYPE wdr_context_child_map.

  lo_controller = wd_this->wd_get_api( ).

  lo_view_info = lo_controller->get_view_info( ).
  IF lo_view_info IS BOUND.
    lv_view = lo_view_info->get_name( ).
  ENDIF.

*  wd_context->get_child_nodes( RECEIVING child_nodes = lt_child_nodes
*  ).
  wd_comp_controller->gv_wd_context->get_child_nodes( RECEIVING
child_nodes = lt_child_nodes ).

  wd_comp_controller->set_rules(
  lt_child_nodes = lt_child_nodes
  lv_wd_view = view
  lv_viewname =  lv_view                       " String
  ).


ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD description .
* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lv_txt  TYPE        string.
  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.

  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  le_stko = ln_stko->get_element( ).

  DATA ln_description TYPE REF TO if_wd_context_node.
  DATA le_description TYPE REF TO if_wd_context_element.
  DATA ls_description TYPE        wd_this->element_description.

  ln_description = wd_context->get_child_node( name = wd_this->wdctx_description ).
  le_description = ln_description->get_element( ).

  le_stko->get_attribute(
    EXPORTING
      name  = 'LABOR'
    IMPORTING
      value = ls_stko-labor ).

  IF ls_stko-labor IS NOT INITIAL.

    SELECT SINGLE lbtxt
      FROM t024x
      INTO lv_txt
     WHERE labor EQ ls_stko-labor
       AND spras EQ 'EN'.

    IF lv_txt IS NOT INITIAL.

      le_description->set_attribute(
        EXPORTING
          name = 'LAB_TEXT'
          value = lv_txt ).

    ELSE.

      le_description->set_attribute(
        EXPORTING
          name = 'LAB_TEXT'
          value = ' ' ).


* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the valid entry'
          element        = le_stko
          attribute_name = 'LABOR'.

    ENDIF.

  ENDIF.

  IF ls_stko-stlst IS NOT INITIAL.
    DATA lv_stlst TYPE stlst.
    SELECT SINGLE stlst
      FROM T415S
      INTO lv_stlst
      WHERE stlst = ls_stko-stlst.
      IF sy-subrc eq 4.
        CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid BOM Status'
          element        = le_stko
          attribute_name = 'LABOR'.
        exit.
      ENDIF.
  ENDIF.

ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method ONACTIONENTER .

    wd_this->description( ).

endmethod.

endclass.
 