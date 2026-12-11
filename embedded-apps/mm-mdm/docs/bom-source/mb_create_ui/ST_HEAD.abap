*=====================================================================*
* Intf.: if_st_head  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <ST_HEAD> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161724
*=====================================================================*
interface if_st_head.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_drad type string value `DRAD`.
  types:
    Element_drad type /INOWITS/MB_DRAD,
    Elements_drad type 
       standard table of Element_drad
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
  methods VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods VALIDATION_DRAD
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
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

  methods Get_ok_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gktjnzqd6dtg>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <process_ui>
**********
  methods  wd_cpifc_process_ui
    returning
      value(Result) type ref to /inowits/iwci_mb_creation_proc.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <process_ui>
**********
  methods  wd_cpuse_process_ui
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_in_out_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_ST_HEAD_Ctr
* Purp.: definitions for application defined methods of controller
*        ST_HEAD (VIEW)
* UDate: 20261208 161724
*=====================================================================*
class CL_ST_HEAD_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_ST_HEAD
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
      EV_ERR  type Boolean  ."#EC NEEDED
  methods VALIDATION_DRAD
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_ST_HEAD,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_ST_HEAD_Ctr 
* Purp.: explicit definitions derived from application coding
*        <ST_HEAD> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161724
*=====================================================================*
class CL_ST_HEAD_Ctr implementation.
 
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
  DATA lo_context  TYPE REF TO if_wd_context.
  DATA lo_root_node  TYPE REF TO if_wd_context_node.
  DATA lo_nd_data  TYPE REF TO if_wd_context_node_info.
  DATA lt_child_nodes TYPE wdr_context_child_map.

  lo_controller = wd_this->wd_get_api( ).

  lo_view_info = lo_controller->get_view_info( ).
  IF lo_view_info IS BOUND.
    lv_view = lo_view_info->get_name( ).
  ENDIF.

*  wd_context->get_child_nodes( RECEIVING child_nodes = lt_child_nodes ).
  wd_comp_controller->gv_wd_context->get_child_nodes( RECEIVING child_nodes = lt_child_nodes ).

  wd_comp_controller->set_rules(
  lt_child_nodes = lt_child_nodes
  lv_wd_view = view
  lv_viewname =  lv_view                       " String
  ).

ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

method VALIDATION .
  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  DATA lo_el_stko TYPE REF TO if_wd_context_element.
  DATA LS_STKO TYPE wd_this->element_stko.

  lo_nd_stko = wd_context->get_child_node( name = 'STKO' ).
  lo_el_stko = lo_nd_stko->get_element( ).

    lo_el_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_stko ).

    IF ls_stko-losbs lt ls_stko-losvn.
*       get message manager
      DATA lo_api_controller     TYPE REF TO if_wd_controller.
      DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

      lo_api_controller ?= wd_this->wd_get_api( ).

      CALL METHOD lo_api_controller->get_message_manager
        RECEIVING
          message_manager = lo_message_manager
          .

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text              = 'Lot size to cannot be less than lot size from'
          element                   = lo_el_stko
          attribute_name            = 'LOSVN'.
      ev_err = abap_true.

    ENDIF.

endmethod.

METHOD validation_drad .
  DATA lo_nd_drad TYPE REF TO if_wd_context_node.
  DATA lo_el_drad TYPE REF TO if_wd_context_element.

  DATA lt_drad TYPE wd_this->elements_drad.
  DATA ls_drad TYPE wd_this->element_drad.

  TYPES: BEGIN OF ty_dokar_ver,
    dokar TYPE dokar,
    doknr TYPE doknr,
    END OF ty_dokar_ver.

  DATA lt_dokar_ver TYPE TABLE OF ty_dokar_ver.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_drad = wd_context->get_child_node( name = wd_this->wdctx_drad ).

  lo_nd_drad->get_static_attributes_table( IMPORTING table = lt_drad ).

  IF lt_drad IS NOT INITIAL.
    DELETE lt_drad WHERE dokar IS INITIAL AND doknr IS INITIAL.
    SELECT DISTINCT tdwo~dokar doknr
      FROM tdwo INNER JOIN drat
      ON tdwo~dokar EQ drat~dokar
      INTO TABLE lt_dokar_ver
      FOR ALL ENTRIES IN lt_drad
      WHERE tdwo~dokar = lt_drad-dokar
      AND dokob = 'STPO_DOC'.

    LOOP AT lt_drad INTO ls_drad. "WHERE "dokar IS NOT INITIAL.
      lo_el_drad = lo_nd_drad->get_element( index = sy-tabix ).
      lo_el_drad->get_static_attributes( IMPORTING static_attributes = ls_drad ).
      "Version Validation.
      IF ls_drad-dokar IS INITIAL.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Enter Document Type.'
            element        = lo_el_drad
            attribute_name = 'DOKAR'.
        ev_error = abap_true.
        EXIT.
      ENDIF.

      IF ls_drad-doknr IS INITIAL.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Enter Document Number.'
            element        = lo_el_drad
            attribute_name = 'DOKNR'.
        ev_error = abap_true.
        EXIT.
      ENDIF.

      READ TABLE lt_dokar_ver TRANSPORTING NO FIELDS
      WITH KEY dokar = ls_drad-dokar.
      IF sy-subrc EQ 4.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Enter valid Document Type.'
            element        = lo_el_drad
            attribute_name = 'DOKAR'.
        ev_error = abap_true.
      ENDIF.
      "Replaced after finding appropriate Logic.

      READ TABLE lt_dokar_ver TRANSPORTING NO FIELDS
      WITH KEY doknr = ls_drad-doknr.
      IF sy-subrc EQ 4.
        DATA lv_doc_err TYPE string.
        CONCATENATE 'Document' ls_drad-doknr 'does not exist' INTO
        lv_doc_err SEPARATED BY space.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_doc_err
            element        = lo_el_drad
            attribute_name = 'DOKNR'.
        ev_error = abap_true.
      ENDIF.
    ENDLOOP.
  ENDIF.

ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

METHOD onactionok .

*    wd_this->fire_in_out_plg(
*    ).
  DATA lv_wc TYPE REF TO if_wd_window_controller.

  DATA lv_view TYPE REF TO if_wd_view_controller.

  DATA lo_window  TYPE REF TO if_wd_window.

  "Added by Abhi on 29/Oct/15.
  DATA lv_err TYPE boolean.

  wd_this->validation( IMPORTING ev_err = lv_err ).
  IF lv_err IS INITIAL.
    wd_this->validation_drad( IMPORTING ev_error = lv_err ).
  ENDIF.

  if lv_err IS INITIAL.


  lv_view = wd_this->wd_get_api( ).

  lv_wc = lv_view->get_embedding_window_ctlr( ).

  lo_window =  lv_wc->get_window( ).

  lo_window->close( ).
  ENDIF. "Abhi on 29/Oct/15.
ENDMETHOD.

endclass.
 