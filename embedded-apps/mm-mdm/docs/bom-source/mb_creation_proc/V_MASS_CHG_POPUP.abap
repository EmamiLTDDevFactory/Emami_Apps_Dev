*=====================================================================*
* Intf.: if_v_mass_chg_popup  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_MASS_CHG_POPUP> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160649
*=====================================================================*
interface if_v_mass_chg_popup.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_bind_strip type string value `BIND_STRIP`.
  types:
    begin of Element_bind_strip,
      BIND_STRIP  type CHAR10,
    end of Element_bind_strip,  "#EC NEEDED
    Elements_bind_strip type 
       standard table of Element_bind_strip
       with default key. "#EC NEEDED
  constants:
    wdctx_filter type string value `FILTER`.
  types:
    begin of Element_filter,
      FIELDNAME  type STRING,
      DESC  type STRING,
    end of Element_filter,  "#EC NEEDED
    Elements_filter type 
       standard table of Element_filter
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

  methods Get_dsel_all_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_select_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_sel_all_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o04z1eno54vn8rftj0eh3b>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONDSEL_ALL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSEL_ALL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
endinterface.
*=====================================================================*
* Class: CL_V_MASS_CHG_POPUP_Ctr
* Purp.: definitions for application defined methods of controller
*        V_MASS_CHG_POPUP (VIEW)
* UDate: 20261208 160649
*=====================================================================*
class CL_V_MASS_CHG_POPUP_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_MASS_CHG_POPUP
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

  methods ONACTIONDSEL_ALL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSEL_ALL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_MASS_CHG_POPUP,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_MASS_CHG_POPUP_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_MASS_CHG_POPUP> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160649
*=====================================================================*
class CL_V_MASS_CHG_POPUP_Ctr implementation.
 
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

  DATA lo_nd_bind_strip TYPE REF TO if_wd_context_node.
  DATA lo_el_bind_strip TYPE REF TO if_wd_context_element.

  lo_nd_bind_strip = wd_context->get_child_node( name = wd_this->wdctx_bind_strip ).
  lo_el_bind_strip = lo_nd_bind_strip->get_element( ).
  lo_el_bind_strip->set_attribute(
    name =  `BIND_STRIP`
    value = 'TAB' ).

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip1 TYPE wd_this->elements_tabstrip1.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).

  ls_tabstrip1-short_desc = 'Material to BOM Link'.
  ls_tabstrip1-tables     = 'MAST'.
  APPEND ls_tabstrip1 TO lt_tabstrip1.
  CLEAR: ls_tabstrip1.

  ls_tabstrip1-short_desc = 'BOM Header'.
  ls_tabstrip1-tables     = 'STKO'.
  APPEND ls_tabstrip1 TO lt_tabstrip1.
  CLEAR: ls_tabstrip1.

  ls_tabstrip1-short_desc = 'BOM Item'.
  ls_tabstrip1-tables     = 'STPO'.
  APPEND ls_tabstrip1 TO lt_tabstrip1.
  CLEAR: ls_tabstrip1.

  lo_nd_tabstrip1->bind_table( new_items = lt_tabstrip1 set_initial_elements = abap_true ).

ENDMETHOD.

method WDDOMODIFYVIEW . "#EC NEEDED
endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

METHOD onactiondsel_all .

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2 TYPE wd_this->elements_tabstrip2.
  DATA ls_tabstrip2 TYPE wd_this->element_tabstrip2.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).
  lo_nd_tabstrip2->get_static_attributes_table( IMPORTING table = lt_tabstrip2 ).

  IF lt_tabstrip2 IS NOT INITIAL.
    LOOP AT lt_tabstrip2 INTO ls_tabstrip2.
      MOVE ' ' TO ls_tabstrip2-select.
      MODIFY lt_tabstrip2 FROM ls_tabstrip2.
    ENDLOOP.

    lo_nd_tabstrip2->bind_table( lt_tabstrip2 ).
  ENDIF.
ENDMETHOD.

METHOD onactionselect .

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2  TYPE wd_this->elements_tabstrip2.
  DATA ls_tabstrip2  TYPE wd_this->element_tabstrip2.
  DATA lv_table_name TYPE ddobjname.

  DATA lt_fields       TYPE TABLE OF dfies.
  DATA ls_fields       TYPE          dfies.
  DATA lt_fixed_values TYPE          ddfixvalues.
  DATA lv_field        TYPE          string.

  DATA lv_tabname  TYPE dcobjdef-name.
  DATA lt_keyfield TYPE TABLE OF cacs_s_cond_keyfields.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).

  DATA lo_nd_bind_strip TYPE REF TO if_wd_context_node.
  DATA lo_el_bind_strip TYPE REF TO if_wd_context_element.
  DATA lv_bind_strip TYPE wd_this->element_bind_strip-bind_strip.
  DATA ls_node       TYPE /inowits/mdm_rule_node_st.

  lo_nd_bind_strip = wd_context->get_child_node( name = wd_this->wdctx_bind_strip ).
  lo_el_bind_strip = lo_nd_bind_strip->get_element( ).

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  IF lo_el_tabstrip1 IS INITIAL.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please select view to change'.

    lo_el_bind_strip->set_attribute(
      name =  `BIND_STRIP`
      value = 'TAB' ).

  ELSE.

    lo_el_tabstrip1->get_static_attributes(
      IMPORTING
        static_attributes = ls_tabstrip1 ).

    lv_table_name = ls_tabstrip1-tables.
    wd_comp_controller->tabname = ls_tabstrip1-tables.
    wd_comp_controller->tab_des = ls_tabstrip1-short_desc.
***
***    CALL FUNCTION 'DDIF_FIELDINFO_GET'
***      EXPORTING
***        tabname        = lv_table_name
***      TABLES
***        dfies_tab      = lt_fields
***      EXCEPTIONS
***        not_found      = 1
***        internal_error = 2
***        OTHERS         = 3.
***
***    lv_tabname = ls_tabstrip1-tables.
***
***    CALL FUNCTION 'CACS_GET_TABLE_FIELDS'
***      EXPORTING
***        i_tabname  = lv_tabname
***      TABLES
***        t_keyfield = lt_keyfield.
***
***    LOOP AT lt_keyfield INTO DATA(ls_keyfield).
***
***      DELETE lt_fields WHERE fieldname = ls_keyfield-fieldname.
***
***    ENDLOOP.

  ENDIF.

*  wd_comp_controller->get_node_attribute( ).

*  DELETE lt_fields WHERE fieldname = 'MANDT'.

  DATA lt_fieldnames TYPE TABLE OF dd03p.
  DATA ls_fieldnames TYPE dd03p.

  DATA lt_all_fields TYPE mass_allfields.
  DATA ls_all_fields TYPE massdfies.

  DATA lv_tabname1 TYPE dcobjdef-name.

  MOVE lv_table_name TO lv_tabname1.


  CALL FUNCTION 'MASS_DDIC_CACHE_GLOBALIZE'.

  CALL FUNCTION 'MASS_DDIC_CACHE'
    EXPORTING
      structname = lv_tabname1
    TABLES
      fieldnames = lt_fieldnames
    EXCEPTIONS
      not_found  = 1
      OTHERS     = 2.

  LOOP AT lt_fieldnames INTO ls_fieldnames WHERE fieldname EQ 'MENGE'
                                              OR fieldname EQ 'MEINS'
                                              OR fieldname EQ 'SORTF'
                                              OR fieldname EQ 'STKTX'
*                                              OR fieldname EQ 'IDNRK'
                                              OR fieldname EQ 'BMENG'
                                              OR fieldname EQ 'LOSVN'
                                              OR fieldname EQ 'LOSBS'
                                              OR fieldname EQ 'STLST'
                                              OR fieldname EQ 'LOEKZ'
                                              OR fieldname EQ 'LABOR'
*                                              OR fieldname EQ 'DOKAR'
*                                              OR fieldname EQ 'DOKNR'
                                              OR fieldname EQ 'AVOAU'
                                              OR fieldname EQ 'FMENG'
                                              OR fieldname EQ 'NETAU'
                                              OR fieldname EQ 'AUSCH'
                                              OR fieldname EQ 'KZKUP'
                                              OR fieldname EQ 'ALPGR'
                                              OR fieldname EQ 'REKRS'
                                              OR fieldname EQ 'RFPNT'
                                              OR fieldname EQ 'NLFZT'
                                              OR fieldname EQ 'NLFZV'
                                              OR fieldname EQ 'VERTI'
                                              OR fieldname EQ 'DSPST'
                                              OR fieldname EQ 'ITSOB'
                                              OR fieldname EQ 'POTX1'
                                              OR fieldname EQ 'POTX2'
                                              OR fieldname EQ 'POSNR'
                                              OR fieldname EQ 'SANKO'
                                              OR fieldname EQ 'ERSKZ'
                                              OR fieldname EQ 'SANKA'
                                              OR fieldname EQ 'BEIKZ'
                                              OR fieldname EQ 'SCHGT'
                                              OR fieldname EQ 'LGORT'
                                              OR fieldname EQ 'PRVBE'.
*                                              OR fieldname EQ 'DOKTL'
*                                              OR fieldname EQ 'DOKVR'.
    CHECK ls_fieldnames-fieldname(1) NE '.'.
    CHECK ls_fieldnames-keyflag IS INITIAL.
    ls_all_fields-tabname = lv_table_name.
    ls_all_fields-fieldname = ls_fieldnames-fieldname.
    ls_all_fields-scrtext_m = ls_fieldnames-scrtext_m.
    ls_all_fields-datatype = ls_fieldnames-datatype. "wk/Hg
    ls_all_fields-reftable = ls_fieldnames-reftable.        "note841802
    ls_all_fields-reffield = ls_fieldnames-reffield.        "note841802
    CONCATENATE ls_all_fields-tabname '-'
      ls_all_fields-fieldname INTO ls_all_fields-lfieldname.
    APPEND ls_all_fields TO lt_all_fields.
    CLEAR ls_all_fields.
  ENDLOOP.

****  CALL FUNCTION 'I_MASS_LIMIT_FIELDS'
****    EXPORTING
****      object_name = 'BUS1001'
****    TABLES
****      all_fields  = lt_all_fields.
****
****  DATA  massappexit TYPE massappex.
****
****  SELECT SINGLE * FROM  massappex INTO massappexit
****       WHERE  object      = 'BUS1001'
****       AND    aename      = 'LIMIT_FIELDS'.
****
****  IF sy-subrc IS INITIAL.
****    IF 1 = 1.
****      CALL FUNCTION massappexit-func
****        TABLES
****          all_fields = lt_all_fields.
****    ENDIF.
****  ENDIF.
  LOOP AT lt_all_fields INTO ls_all_fields.

    READ TABLE lt_fieldnames INTO ls_fieldnames WITH KEY fieldname = ls_all_fields-fieldname.
    IF sy-subrc EQ 0.
      CONCATENATE ls_all_fields-tabname '-' ls_all_fields-fieldname
      INTO lv_field.

      MOVE ls_all_fields-scrtext_m TO ls_tabstrip2-desc.
      MOVE ls_all_fields-fieldname TO ls_tabstrip2-field.
      MOVE ls_fieldnames-domname   TO ls_tabstrip2-domname.
      MOVE ls_fieldnames-rollname  TO ls_tabstrip2-rollname.
      MOVE lv_field TO ls_tabstrip2-fieldname.

      APPEND ls_tabstrip2 TO lt_tabstrip2.

    ENDIF.
    CLEAR ls_tabstrip2.
    CLEAR ls_fieldnames.
    CLEAR ls_all_fields.
  ENDLOOP.

  lo_nd_tabstrip2->bind_table( new_items = lt_tabstrip2 set_initial_elements = abap_true ).

ENDMETHOD.

METHOD onactionsel_all .

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2 TYPE wd_this->elements_tabstrip2.
  DATA ls_tabstrip2 TYPE wd_this->element_tabstrip2.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).
  lo_nd_tabstrip2->get_static_attributes_table( IMPORTING table = lt_tabstrip2 ).

  IF lt_tabstrip2 IS NOT INITIAL.
    LOOP AT lt_tabstrip2 INTO ls_tabstrip2.
      MOVE 'X' TO ls_tabstrip2-select.
      MODIFY lt_tabstrip2 FROM ls_tabstrip2.
    ENDLOOP.

    lo_nd_tabstrip2->bind_table( lt_tabstrip2 ).
  ENDIF.

ENDMETHOD.

endclass.
 