*=====================================================================*
* Intf.: if_v_plant_reviewer  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_PLANT_REVIEWER> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160653
*=====================================================================*
interface if_v_plant_reviewer.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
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
    wdctx_curr_assi type string value `CURR_ASSI`.
  types:
    begin of Element_curr_assi,
      AUSKZ  type AUSKZ,
      STLAL  type STLAL,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      LOSVN  type LOSVN,
      LOSBS  type LOSBS,
      CSLTY  type CSLTY,
    end of Element_curr_assi,  "#EC NEEDED
    Elements_curr_assi type 
       standard table of Element_curr_assi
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
    wdctx_message type string value `MESSAGE`.
  types:
    begin of Element_message,
      MSGTY  type STRING,
    end of Element_message,  "#EC NEEDED
    Elements_message type 
       standard table of Element_message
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
  constants:
    wdctx_transaction type string value `TRANSACTION`.
  types:
    begin of Element_transaction,
      TRANS_ID  type /INOWITS/M_TRANS-TRANSID,
    end of Element_transaction,  "#EC NEEDED
    Elements_transaction type 
       standard table of Element_transaction
       with default key. "#EC NEEDED
  constants:
    wdctx_visi_sb type string value `VISI_SB`.
  types:
    begin of Element_visi_sb,
      SB  type WDY_BOOLEAN,
      HDR  type STRING,
    end of Element_visi_sb,  "#EC NEEDED
    Elements_visi_sb type 
       standard table of Element_visi_sb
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

  methods Get_assign_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_get_data_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_new_assignment_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_reject_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_resend_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_submit_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_reject_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_send_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8iiain9beet8cnx>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <attachment>
**********
  methods  wd_cpifc_attachment
    returning
      value(Result) type ref to /inowits/iwci_p_upload_attach.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <comment_object>
**********
  methods  wd_cpifc_comment_object
    returning
      value(Result) type ref to /inowits/iwci_p_comments_obj.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <attachment>
**********
  methods  wd_cpuse_attachment
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <comment_object>
**********
  methods  wd_cpuse_comment_object
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_PLANT_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONASSIGN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNEW_ASSIGNMENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONRESEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_REJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_complete_rev_Plg  ."#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_PLANT_REVIEWER_Ctr
* Purp.: definitions for application defined methods of controller
*        V_PLANT_REVIEWER (VIEW)
* UDate: 20261208 160653
*=====================================================================*
class CL_V_PLANT_REVIEWER_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_PLANT_REVIEWER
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

  methods HANDLEFROM_PLANT_MAIN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONASSIGN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNEW_ASSIGNMENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONRESEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBMIT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_REJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_SEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_PLANT_REVIEWER,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_PLANT_REVIEWER_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_PLANT_REVIEWER> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160653
*=====================================================================*
class CL_V_PLANT_REVIEWER_Ctr implementation.
 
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

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_REV_CP_CP' ).

**************** Read Coments based on Object ID *********************
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
  DATA lv_trans       TYPE string.
  DATA lv_obj_id      TYPE string.
  DATA lv_username    TYPE string.

  l_comp_usage = wd_this->wd_cpuse_comment_object( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

  wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
                                  iv_object_id  = ' '
                                  iv_width = '768' ).

  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

*  wd_comp_controller->gv_user = sy-uname.
  lv_username = sy-uname."wd_comp_controller->gv_user.

  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = ''"lv_obj_id
                                    iv_username   = lv_username
                                    iv_width      = '800' ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
*  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
*  DATA ls_roadmap TYPE wd_this->element_roadmap.
*
*  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
*
*  lo_el_roadmap = lo_nd_roadmap->get_element( ).
*
*  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_REV_CP_CP' ).
*
***************** Read Coments based on Object ID *********************
*  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
*  DATA lv_trans       TYPE string.
*  DATA lv_obj_id      TYPE string.
*  DATA lv_username    TYPE string.
*
*  l_comp_usage = wd_this->wd_cpuse_comment_object( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).
*
*  wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
*                                  iv_object_id  = ' '
*                                  iv_width = '768' ).
*
*  l_comp_usage = wd_this->wd_cpuse_attachment( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
**  wd_comp_controller->gv_user = sy-uname.
*  lv_username = sy-uname."wd_comp_controller->gv_user.
*
*  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*                                    iv_object_id  = ''"lv_obj_id
*                                    iv_username   = lv_username
*                                    iv_width      = '800' ).

ENDMETHOD.

METHOD wddomodifyview .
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

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_text = wd_context->get_child_node( name = 'TEXT' ).
  le_text = ln_text->get_element( ).

  IF ls_mast-matnr IS NOT INITIAL.

    SELECT SINGLE maktx
      FROM makt
      INTO lv_maktx
      WHERE matnr EQ ls_mast-matnr
      AND spras EQ sy-langu.

    IF lv_maktx IS NOT INITIAL.

      le_text->set_attribute(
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

      le_text->set_attribute(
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

      le_text->set_attribute(
        EXPORTING
          name = 'ANTXT'
          value = lv_antxt ).

    ENDIF.

  ENDIF.

  DATA ln_curr_bom TYPE REF TO if_wd_context_node.
  DATA le_curr_bom TYPE REF TO if_wd_context_element.
  DATA ls_curr_bom TYPE        wd_this->element_curr_bom.

  DATA lv_ztext    TYPE        string.

  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
  le_curr_bom = ln_curr_bom->get_element( ).

  IF le_curr_bom IS NOT INITIAL.

    le_curr_bom->get_static_attributes(
      IMPORTING
        static_attributes = ls_curr_bom ).

    IF ls_curr_bom-stlnr IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_curr_bom-stlnr
        IMPORTING
          output = ls_curr_bom-stlnr.

      SELECT SINGLE ztext
        FROM stzu
        INTO ls_curr_bom-bom_text
       WHERE stlnr = ls_curr_bom-stlnr.

      IF  ls_curr_bom-bom_text IS NOT INITIAL.

        le_curr_bom->set_attribute(
         EXPORTING
           name  = 'BOM_TEXT'
           value =  ls_curr_bom-bom_text ).

      ENDIF.

    ENDIF.

  ENDIF.

  "Added by Abhi on 20/Oct/15 to distinguish b/w Initiator and Reviewer in Sendback
  IF first_time IS NOT INITIAL.

    DATA lo_nd_sb TYPE REF TO if_wd_context_node.
    DATA lo_el_sb TYPE REF TO if_wd_context_element.
    DATA ls_sb TYPE wd_this->element_visi_sb.

    lo_nd_sb = wd_context->get_child_node( name = wd_this->wdctx_visi_sb ).
    lo_el_sb = lo_nd_sb->get_element( ).

    IF wd_comp_controller->gv_level_new EQ 'L0'.
      DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
      DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
      DATA ls_roadmap TYPE wd_this->element_roadmap.

      lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).

      lo_el_roadmap = lo_nd_roadmap->get_element( ).

      lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP_CP' ).
      ls_sb-hdr = 'Master Data Workbench - Bill of Materials Master - Copy - Initiate'.
      ls_sb-sb = abap_false.
    ELSE.
      ls_sb-hdr = 'Master Data Workbench - Bill of Materials Master - Copy - Review'.
      ls_sb-sb = abap_true.
    ENDIF.

    lo_el_sb->set_static_attributes( EXPORTING static_attributes = ls_sb ).

  ENDIF.
  "End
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
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  ln_text = wd_context->get_child_node( name = 'TEXT' ).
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
*      le_text->set_attribute(
*        EXPORTING
*          name = 'MAKTX'
*          value = lv_maktx ).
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
*      le_text->set_attribute(
*        EXPORTING
*          name = 'WTEXT'
*          value = lv_plant ).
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
*      le_text->set_attribute(
*        EXPORTING
*          name = 'ANTXT'
*          value = lv_antxt ).
*
*    ENDIF.
*
*  ENDIF.
*
*  DATA ln_curr_bom TYPE REF TO if_wd_context_node.
*  DATA le_curr_bom TYPE REF TO if_wd_context_element.
*  DATA ls_curr_bom TYPE        wd_this->element_curr_bom.
*
*  DATA lv_ztext    TYPE        string.
*
*  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
*  le_curr_bom = ln_curr_bom->get_element( ).
*
*  IF le_curr_bom IS NOT INITIAL.
*
*    le_curr_bom->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_curr_bom ).
*
*    IF ls_curr_bom-stlnr IS NOT INITIAL.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input  = ls_curr_bom-stlnr
*        IMPORTING
*          output = ls_curr_bom-stlnr.
*
*      SELECT SINGLE ztext
*        FROM stzu
*        INTO ls_curr_bom-bom_text
*       WHERE stlnr = ls_curr_bom-stlnr.
*
*      IF  ls_curr_bom-bom_text IS NOT INITIAL.
*
*        le_curr_bom->set_attribute(
*         EXPORTING
*           name  = 'BOM_TEXT'
*           value =  ls_curr_bom-bom_text ).
*
*      ENDIF.
*
*    ENDIF.
*
*  ENDIF.
*
*    "Added by Abhi on 20/Oct/15 to distinguish b/w Initiator and Reviewer in Sendback
*  IF first_time IS NOT INITIAL.
*
*    DATA lo_nd_sb TYPE REF TO if_wd_context_node.
*    DATA lo_el_sb TYPE REF TO if_wd_context_element.
*    DATA ls_sb TYPE wd_this->element_visi_sb.
*
*    lo_nd_sb = wd_context->get_child_node( name = wd_this->wdctx_visi_sb ).
*    lo_el_sb = lo_nd_sb->get_element( ).
*
*    IF wd_comp_controller->gv_level_new EQ 'L0'.
*      DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
*      DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
*      DATA ls_roadmap TYPE wd_this->element_roadmap.
*
*      lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
*
*      lo_el_roadmap = lo_nd_roadmap->get_element( ).
*
*      lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP_CP' ).
*      ls_sb-hdr = 'Master Data Workbench - Bill of Materials Master - Copy - Initiate'.
*      ls_sb-sb = abap_false.
*    ELSE.
*      ls_sb-hdr = 'Master Data Workbench - Bill of Materials Master - Copy - Review'.
*      ls_sb-sb = abap_true.
*    ENDIF.
*
*    lo_el_sb->set_static_attributes( EXPORTING static_attributes = ls_sb ).
*
*  ENDIF.
*  "End
ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_PLANT_MAIN . "#EC NEEDED
endmethod.

method HANDLEFROM_SEARCH . "#EC NEEDED
endmethod.

METHOD onactionassign .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
  DATA le_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE wd_this->element_assi_plant.

  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  le_assi_plant = ln_assi_plant->get_element( ).

  le_assi_plant->get_static_attributes(
    IMPORTING
      static_attributes = ls_assi_plant ).

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

  DATA ln_plt_stko TYPE REF TO if_wd_context_node.
  DATA le_plt_stko TYPE REF TO if_wd_context_element.
  DATA ls_plt_stko TYPE        wd_this->element_plt_stko.
  DATA lt_plt_stko TYPE        wd_this->elements_plt_stko.

  DATA lv_plant    TYPE        werks_d.

  ln_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
  le_plt_stko = ln_plt_stko->get_element( ).

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
  le_curr_assi = ln_curr_assi->get_element( ).

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_plt_stko->get_static_attributes_table(
    IMPORTING
      table = lt_plt_stko ).

  IF lt_plt_stko IS NOT INITIAL.

    LOOP AT lt_plt_stko INTO ls_plt_stko WHERE auskz = 'X'.

      SELECT SINGLE werks
        FROM mast
        INTO lv_plant
       WHERE werks EQ ls_assi_plant-werks
         AND stlal EQ ls_plt_stko-stlal
         AND matnr EQ ls_mast-matnr.

      IF lv_plant IS NOT INITIAL.

*        ln_plt_stko->set_attribute( EXPORTING name = 'CELL_DESIGN' value = 01 ).
*       report message
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'Alternative is already allocated in plant'.

      ELSE.

        MOVE ls_plt_stko-stlal TO ls_curr_assi-stlal.
        MOVE ls_mast-matnr TO ls_curr_assi-matnr.
        MOVE ls_assi_plant-werks TO ls_curr_assi-werks.
        APPEND ls_curr_assi TO lt_curr_assi.

      ENDIF.


    ENDLOOP.

    IF ls_plt_stko-auskz IS INITIAL.
*       report message
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'First select alternative(s)'.

    ENDIF.
    IF lt_curr_assi IS NOT INITIAL.

      ln_curr_assi->bind_table( lt_curr_assi ).

    ELSE.

    ENDIF.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_assi_plant TYPE REF TO if_wd_context_node.
*  DATA le_assi_plant TYPE REF TO if_wd_context_element.
*  DATA ls_assi_plant TYPE wd_this->element_assi_plant.
*
*  ln_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
*  le_assi_plant = ln_assi_plant->get_element( ).
*
*  le_assi_plant->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_assi_plant ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  le_mast->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_mast ).
*
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  DATA ln_plt_stko TYPE REF TO if_wd_context_node.
*  DATA le_plt_stko TYPE REF TO if_wd_context_element.
*  DATA ls_plt_stko TYPE        wd_this->element_plt_stko.
*  DATA lt_plt_stko TYPE        wd_this->elements_plt_stko.
*
*  DATA lv_plant    TYPE        werks_d.
*
*  ln_plt_stko = wd_context->get_child_node( name = wd_this->wdctx_plt_stko ).
*  le_plt_stko = ln_plt_stko->get_element( ).
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*  le_curr_assi = ln_curr_assi->get_element( ).
*
**       get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_plt_stko->get_static_attributes_table(
*    IMPORTING
*      table = lt_plt_stko ).
*
*  IF lt_plt_stko IS NOT INITIAL.
*
*    LOOP AT lt_plt_stko INTO ls_plt_stko WHERE auskz = 'X'.
*
*      SELECT SINGLE werks
*        FROM mast
*        INTO lv_plant
*       WHERE werks EQ ls_assi_plant-werks
*         AND stlal EQ ls_plt_stko-stlal
*         AND matnr EQ ls_mast-matnr.
*
*      IF lv_plant IS NOT INITIAL.
*
**        ln_plt_stko->set_attribute( EXPORTING name = 'CELL_DESIGN' value = 01 ).
**       report message
*        CALL METHOD lo_message_manager->report_error_message
*          EXPORTING
*            message_text = 'Alternative is already allocated in plant'.
*
*      ELSE.
*
*        MOVE ls_plt_stko-stlal TO ls_curr_assi-stlal.
*        MOVE ls_mast-matnr TO ls_curr_assi-matnr.
*        MOVE ls_assi_plant-werks TO ls_curr_assi-werks.
*        APPEND ls_curr_assi TO lt_curr_assi.
*
*      ENDIF.
*
*
*    ENDLOOP.
*
*    IF ls_plt_stko-auskz IS INITIAL.
**       report message
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = 'First select alternative(s)'.
*
*    ENDIF.
*    IF lt_curr_assi IS NOT INITIAL.
*
*      ln_curr_assi->bind_table( lt_curr_assi ).
*
*    ELSE.
*
*    ENDIF.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionget_data .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA lv_trans_c     TYPE string.
  DATA lv_trans       TYPE        /inowits/transid.

  ln_transaction = wd_context->get_child_node( name = 'TRANSACTION' ).
  le_transaction = ln_transaction->get_element( ).

*  wd_comp_controller->get_transaction( ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  lv_trans = ls_transaction-trans_id.

  DATA ls_mast_ret TYPE bapiret2.

  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.

  DATA ls_mast_st  TYPE /inowits/mb_mast_st.

  DATA lt_mast_t   TYPE TABLE OF /inowits/mb_mast_st.

  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  DATA ln_curr_bom TYPE REF TO if_wd_context_node.
  DATA le_curr_bom TYPE REF TO if_wd_context_element.
  DATA ls_curr_bom TYPE        wd_this->element_curr_bom.

  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
  le_curr_bom = ln_curr_bom->get_element( ).

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  DATA lv_draft     TYPE        i.
  DATA lv_obj_id    TYPE        string.

  MOVE lv_trans TO wd_comp_controller->gv_trans.

  CREATE OBJECT lo_mast.

  ls_mast_st-transid = lv_trans.

  CALL METHOD lo_mast->read
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret
      et_mast  = lt_mast_t.

  IF ls_mast_ret-type = 'E'.

  ELSE.

    SORT lt_mast_t ASCENDING BY stlal matnr werks.
    DELETE ADJACENT DUPLICATES FROM lt_mast_t COMPARING stlal matnr werks.

    ln_curr_assi->bind_table( lt_mast_t ).

    LOOP AT lt_mast_t INTO ls_mast_st.


      MOVE-CORRESPONDING ls_mast_st TO ls_mast.
      MOVE-CORRESPONDING ls_mast_st TO ls_curr_bom.

    ENDLOOP.


    CLEAR:ls_mast-werks.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_mast-stlnr
      IMPORTING
        output = ls_mast-stlnr.

    SELECT SINGLE werks
      FROM mast
      INTO ls_mast-werks
     WHERE matnr = ls_mast-matnr
       AND stlnr = ls_mast-stlnr
       AND stlan = ls_mast-stlan
       AND stlal = ls_mast-stlal.

    ln_mast->bind_structure( ls_mast ).
    ln_curr_bom->bind_structure( ls_curr_bom ).

  ENDIF.


  lv_trans_c = ls_transaction-trans_id.
  wd_comp_controller->init_obj( lv_trans_c ).

  DATA lv_username    TYPE          string.
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.

*  lv_username = wd_comp_controller->gv_user.
  lv_username = sy-uname.

  lv_obj_id = lv_trans_c.
  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                        iv_object_id  = lv_obj_id
                                        iv_username   = lv_username
                                        iv_width = '800' ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_transaction TYPE REF TO if_wd_context_node.
*  DATA le_transaction TYPE REF TO if_wd_context_element.
*  DATA ls_transaction TYPE        wd_this->element_transaction.
*
*  DATA lv_trans_c     TYPE string.
*  DATA lv_trans       TYPE        /inowits/transid.
*
*  ln_transaction = wd_context->get_child_node( name = 'TRANSACTION' ).
*  le_transaction = ln_transaction->get_element( ).
*
**  wd_comp_controller->get_transaction( ).
*
*  le_transaction->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_transaction ).
*
*  lv_trans = ls_transaction-trans_id.
*
*  DATA ls_mast_ret TYPE bapiret2.
*
*  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
*
*  DATA ls_mast_st  TYPE /inowits/mb_mast_st.
*
*  DATA lt_mast_t   TYPE TABLE OF /inowits/mb_mast_st.
*
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  DATA ln_mast      TYPE REF TO if_wd_context_node.
*  DATA le_mast      TYPE REF TO if_wd_context_element.
*  DATA ls_mast      TYPE        wd_this->element_mast.
*  DATA lt_mast      TYPE        wd_this->elements_mast.
*
*  DATA ln_curr_bom TYPE REF TO if_wd_context_node.
*  DATA le_curr_bom TYPE REF TO if_wd_context_element.
*  DATA ls_curr_bom TYPE        wd_this->element_curr_bom.
*
*  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
*  le_curr_bom = ln_curr_bom->get_element( ).
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  DATA lv_draft     TYPE        i.
*  DATA lv_obj_id    TYPE        string.
*
*  MOVE lv_trans TO wd_comp_controller->gv_trans.
*
*  CREATE OBJECT lo_mast.
*
*  ls_mast_st-transid = lv_trans.
*
*  CALL METHOD lo_mast->read
*    EXPORTING
*      i_mast   = ls_mast_st
*    IMPORTING
*      e_return = ls_mast_ret
*      et_mast  = lt_mast_t.
*
*  IF ls_mast_ret-type = 'E'.
*
*  ELSE.
*
*    sort lt_mast_t ASCENDING by stlal matnr werks.
*    DELETE ADJACENT DUPLICATES FROM lt_mast_t COMPARING stlal matnr werks.
*
*    ln_curr_assi->bind_table( lt_mast_t ).
*
*    LOOP AT lt_mast_t INTO ls_mast_st.
*
*
*      MOVE-CORRESPONDING ls_mast_st TO ls_mast.
*      MOVE-CORRESPONDING ls_mast_st TO ls_curr_bom.
*
*    ENDLOOP.
*
*
*    CLEAR:ls_mast-werks.
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_mast-stlnr
*      IMPORTING
*        output = ls_mast-stlnr.
*
*    SELECT SINGLE werks
*      FROM mast
*      INTO ls_mast-werks
*     WHERE matnr = ls_mast-matnr
*       AND stlnr = ls_mast-stlnr
*       AND stlan = ls_mast-stlan
*       AND stlal = ls_mast-stlal.
*
*    ln_mast->bind_structure( ls_mast ).
*    ln_curr_bom->bind_structure( ls_curr_bom ).
*
*  ENDIF.
*
*
*  lv_trans_c = ls_transaction-trans_id.
*  wd_comp_controller->init_obj( lv_trans_c ).
*
*  DATA lv_username    TYPE          string.
*  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
*
**  lv_username = wd_comp_controller->gv_user.
*  lv_username = sy-uname.
*
*  lv_obj_id = lv_trans_c.
*  l_comp_usage = wd_this->wd_cpuse_attachment( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*                                        iv_object_id  = lv_obj_id
*                                        iv_username   = lv_username
*                                        iv_width = '800' ).

ENDMETHOD.

METHOD onactionhelp .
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

ENDMETHOD.

METHOD onactionnew_assignment .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE wd_this->elements_curr_assi.

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).

  ln_curr_assi->get_static_attributes_table(
    IMPORTING
      table = lt_curr_assi ).

  DO 5 TIMES.

    APPEND INITIAL LINE TO lt_curr_assi.

  ENDDO.

  ln_curr_assi->bind_table( lt_curr_assi ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE wd_this->elements_curr_assi.
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*
*  ln_curr_assi->get_static_attributes_table(
*    IMPORTING
*      table = lt_curr_assi ).
*
*  DO 5 TIMES.
*
*    APPEND INITIAL LINE TO lt_curr_assi.
*
*  ENDDO.
*
*  ln_curr_assi->bind_table( lt_curr_assi ).

ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

METHOD onactionreject .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA lv_com_status    TYPE          boolean VALUE ' '.

  DATA l_api_controller TYPE REF TO   if_wd_controller.
  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.

******** Standard method to display the Message **********************

  l_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD l_api_controller->get_message_manager
    RECEIVING
      message_manager = l_msg_manage.

  l_cmp_api        = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

**************** Validate Coments ************************************

  wd_comp_controller->gv_m_comm->is_filled(
  IMPORTING
    ex_is_empty = lv_com_status ).


*  IF lv_com_status EQ 'X'. " Check for comment status
*
**     Display report message
*    CALL METHOD l_msg_manage->report_error_message
*      EXPORTING
*        message_text = 'Please enter comments'.
*
*  ELSE.

  INSERT `Do you want to Reject the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text = l_text
  button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_information
  window_title = 'Reject:  Confirmation'
  window_position = if_wd_window=>co_center ).

  l_api = wd_this->wd_get_api( ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES_REJECT'
  action_view = l_api
  is_default_button = abap_true ).

*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_no
*    action_name = 'NO'
*    action_view = l_api
*    is_default_button = abap_false ).

  l_popup->open( ).

*  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  DATA lv_com_status    TYPE          boolean VALUE ' '.
*
*  DATA l_api_controller TYPE REF TO   if_wd_controller.
*  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.
*
********* Standard method to display the Message **********************
*
*  l_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD l_api_controller->get_message_manager
*    RECEIVING
*      message_manager = l_msg_manage.
*
*  l_cmp_api        = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
***************** Validate Coments ************************************
*
*  wd_comp_controller->gv_m_comm->is_filled(
*  IMPORTING
*    ex_is_empty = lv_com_status ).
*
*
**  IF lv_com_status EQ 'X'. " Check for comment status
**
***     Display report message
**    CALL METHOD l_msg_manage->report_error_message
**      EXPORTING
**        message_text = 'Please enter comments'.
**
**  ELSE.
*
*  INSERT `Do you want to Reject the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.
*
*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text
*  button_kind = if_wd_window=>co_buttons_yesno
*  message_type = if_wd_window=>co_msg_type_information
*  window_title = 'Reject:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*  l_api = wd_this->wd_get_api( ).
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_yes
*  action_name = 'YES_REJECT'
*  action_view = l_api
*  is_default_button = abap_true ).
*
**    l_popup->subscribe_to_button_event(
**    button = if_wd_window=>co_button_no
**    action_name = 'NO'
**    action_view = l_api
**    is_default_button = abap_false ).
*
*  l_popup->open( ).
*
**  ENDIF.



ENDMETHOD.

METHOD onactionresend .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA lv_com_status    TYPE          boolean VALUE ' '.

  DATA l_api_controller TYPE REF TO   if_wd_controller.
  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.

******** Standard method to display the Message **********************

  l_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD l_api_controller->get_message_manager
    RECEIVING
      message_manager = l_msg_manage.

  l_cmp_api        = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

**************** Validate Coments ************************************

  wd_comp_controller->gv_m_comm->is_filled(
  IMPORTING
    ex_is_empty = lv_com_status ).


*  IF lv_com_status EQ 'X'. " Check for comment status
*
**     Display report message
*    CALL METHOD l_msg_manage->report_error_message
*      EXPORTING
*        message_text = 'Please enter comments'.
*
*  ELSE.

  INSERT `Do you want to Sendback the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text = l_text
  button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_information
  window_title = 'Sendback:  Confirmation'
  window_position = if_wd_window=>co_center ).

  l_api = wd_this->wd_get_api( ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES_SEND'
  action_view = l_api
  is_default_button = abap_true ).

  l_popup->open( ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  DATA lv_com_status    TYPE          boolean VALUE ' '.
*
*  DATA l_api_controller TYPE REF TO   if_wd_controller.
*  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.
*
********* Standard method to display the Message **********************
*
*  l_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD l_api_controller->get_message_manager
*    RECEIVING
*      message_manager = l_msg_manage.
*
*  l_cmp_api        = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
***************** Validate Coments ************************************
*
*  wd_comp_controller->gv_m_comm->is_filled(
*  IMPORTING
*    ex_is_empty = lv_com_status ).
*
*
**  IF lv_com_status EQ 'X'. " Check for comment status
**
***     Display report message
**    CALL METHOD l_msg_manage->report_error_message
**      EXPORTING
**        message_text = 'Please enter comments'.
**
**  ELSE.
*
*  INSERT `Do you want to Sendback the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.
*
*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text
*  button_kind = if_wd_window=>co_buttons_yesno
*  message_type = if_wd_window=>co_msg_type_information
*  window_title = 'Sendback:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*  l_api = wd_this->wd_get_api( ).
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_yes
*  action_name = 'YES_SEND'
*  action_view = l_api
*  is_default_button = abap_true ).
*
*  l_popup->open( ).

ENDMETHOD.

METHOD onactionsubmit .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

  DATA lv_com_status    TYPE          boolean VALUE ' '.
  DATA l_api_controller TYPE REF TO   if_wd_controller.
  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.

******** Standard method to display the Message **********************

  l_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD l_api_controller->get_message_manager
    RECEIVING
      message_manager = l_msg_manage.

  l_cmp_api        = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
  le_curr_assi = ln_curr_assi->get_element( ).

  ln_curr_assi->get_static_attributes_table(
    IMPORTING
      table = lt_curr_assi ).

**************** Validate Coments ************************************

  wd_comp_controller->gv_m_comm->is_filled(
    IMPORTING
      ex_is_empty = lv_com_status ).


*  IF lv_com_status EQ 'X'. " Check for comment status
*
**     Display report message
*    CALL METHOD l_msg_manage->report_error_message
*      EXPORTING
*        message_text = 'Please enter comments'.
*
*  ELSE.

  INSERT `Do you want to Review the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text  = l_text
  button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_question
  window_title = 'Reviewer:  Confirmation'
  window_position = if_wd_window=>co_center ).

  l_api = wd_this->wd_get_api( ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES'
  action_view = l_api
  is_default_button = abap_true ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_no
  action_name = 'NO'
  action_view = l_api
  is_default_button = abap_false ).

  l_popup->open( ).

*  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  DATA lv_com_status    TYPE          boolean VALUE ' '.
*  DATA l_api_controller TYPE REF TO   if_wd_controller.
*  DATA l_msg_manage     TYPE REF TO   if_wd_message_manager.
*
********* Standard method to display the Message **********************
*
*  l_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD l_api_controller->get_message_manager
*    RECEIVING
*      message_manager = l_msg_manage.
*
*  l_cmp_api        = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*  le_curr_assi = ln_curr_assi->get_element( ).
*
*  ln_curr_assi->get_static_attributes_table(
*    IMPORTING
*      table = lt_curr_assi ).
*
***************** Validate Coments ************************************
*
*  wd_comp_controller->gv_m_comm->is_filled(
*    IMPORTING
*      ex_is_empty = lv_com_status ).
*
*
**  IF lv_com_status EQ 'X'. " Check for comment status
**
***     Display report message
**    CALL METHOD l_msg_manage->report_error_message
**      EXPORTING
**        message_text = 'Please enter comments'.
**
**  ELSE.
*
*    INSERT `Do you want to Review the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text  = l_text
*    button_kind = if_wd_window=>co_buttons_yesno
*    message_type = if_wd_window=>co_msg_type_question
*    window_title = 'Reviewer:  Confirmation'
*    window_position = if_wd_window=>co_center ).
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_yes
*    action_name = 'YES'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_no
*    action_name = 'NO'
*    action_view = l_api
*    is_default_button = abap_false ).
*
*    l_popup->open( ).
*
**  ENDIF.

ENDMETHOD.

METHOD onactionyes .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  wd_comp_controller->plnt_update( EXPORTING iv_status = 'SUBMIT' ).

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_trans         TYPE        /inowits/transid.

  MOVE wd_comp_controller->gv_trans TO lv_trans.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.

  DATA lv_username    TYPE          string.
*  lv_username = wd_comp_controller->gv_user.
  lv_username = sy-uname."wd_comp_controller->gv_user.

  lv_obj_id = lv_trans.
  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
                                        iv_key = ''"'TEST'
                                        iv_object_id  = lv_obj_id
                                        iv_username   = lv_username ).

  DATA lv_trans_com TYPE string.

  lv_trans_com = lv_trans.

  wd_comp_controller->create_comm( lv_trans_com ).

  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

  DATA ls_receivers TYPE /inowits/p_alert_agent.
  DATA ls_keyvalues TYPE /inowits/p_key_values.


*  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
*  APPEND ls_receivers TO lt_receivers.


  ls_keyvalues-object_key = 'TRANS_ID'.
  ls_keyvalues-object_value = lv_trans.
  APPEND ls_keyvalues TO lt_keyvalues.


  CALL FUNCTION '/INOWITS/P_ALERT'
    EXPORTING
      iv_alert_template  = '/INOWITS/P_MDM_B'
*     IV_APP_NAME        =
      iv_subject         = 'Bill of Material Creation'
*   IMPORTING
*     ES_RETURN          =
    TABLES
      it_reciever_detail = lt_receivers
      it_key_value       = lt_keyvalues.
  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  CONCATENATE `The Request has been Reviewed Successfully and Transaction ID is` lv_trans
    INTO l_text1.

  INSERT l_text1 INTO TABLE l_text.

  wd_this->fire_complete_rev_plg(
  ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  wd_comp_controller->plnt_update( EXPORTING iv_status = 'SUBMIT' ).
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_trans         TYPE        /inowits/transid.
*
*  MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_obj_id          TYPE string.
*
*  DATA lv_username    TYPE          string.
**  lv_username = wd_comp_controller->gv_user.
*  lv_username = sy-uname."wd_comp_controller->gv_user.
*
*  lv_obj_id = lv_trans.
*  l_comp_usage = wd_this->wd_cpuse_attachment( ).
*  IF l_comp_usage->has_active_component( ) IS INITIAL.
*    l_comp_usage->create_component( ).
*  ENDIF.
*
*  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*                                        iv_key = ''"'TEST'
*                                        iv_object_id  = lv_obj_id
*                                        iv_username   = lv_username ).
*
*  DATA lv_trans_com TYPE string.
*
*  lv_trans_com = lv_trans.
*
*  wd_comp_controller->create_comm( lv_trans_com ).
*
*  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*  DATA ls_receivers TYPE /inowits/p_alert_agent.
*  DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
**  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
**  APPEND ls_receivers TO lt_receivers.
*
*
*  ls_keyvalues-object_key = 'TRANS_ID'.
*  ls_keyvalues-object_value = lv_trans.
*  APPEND ls_keyvalues TO lt_keyvalues.
*
*
*  CALL FUNCTION '/INOWITS/P_ALERT'
*   EXPORTING
*     iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*     iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*   TABLES
*     it_reciever_detail       = lt_receivers
*     it_key_value             = lt_keyvalues
*            .
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  CONCATENATE `The Request has been Reviewed Successfully and Transaction ID is` lv_trans
*    INTO l_text1.
*
*  INSERT l_text1 INTO TABLE l_text.
*
*  wd_this->fire_complete_rev_plg(
*  ).

ENDMETHOD.

METHOD onactionyes_reject .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  wd_comp_controller->plnt_update( iv_status = 'REJECT' ).

  DATA ln_message       TYPE REF TO if_wd_context_node.

  DATA lv_text          TYPE        string.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_trans         TYPE        /inowits/transid.


  MOVE wd_comp_controller->gv_trans TO lv_trans.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.

*********************************

  DATA lv_username    TYPE          string.

  ln_message = wd_context->get_child_node( name = wd_this->wdctx_message ).

  lv_username = sy-uname.

  lv_obj_id = lv_trans.

  wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
  obj_id    = lv_obj_id ).

  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
  iv_key        = ' '
  iv_object_id  = lv_obj_id
  iv_username   = lv_username ).

  wd_comp_controller->gv_m_attach->invalidate( ).
  wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).

  DATA lv_trans_com TYPE string.

  lv_trans_com = lv_trans.

  wd_comp_controller->create_comm( lv_trans_com ).

  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

  DATA ls_receivers TYPE /inowits/p_alert_agent.
  DATA ls_keyvalues TYPE /inowits/p_key_values.


  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
  APPEND ls_receivers TO lt_receivers.


  ls_keyvalues-object_key = 'TRANS_ID'.
  ls_keyvalues-object_value = lv_trans.
  APPEND ls_keyvalues TO lt_keyvalues.


  CALL FUNCTION '/INOWITS/P_ALERT'
    EXPORTING
      iv_alert_template  = '/INOWITS/P_MDM_B'
*     IV_APP_NAME        =
      iv_subject         = 'Bill of Material Creation'
*   IMPORTING
*     ES_RETURN          =
    TABLES
      it_reciever_detail = lt_receivers
      it_key_value       = lt_keyvalues.
  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  CONCATENATE `The Request has been Rejected Successfully and Transaction ID is` lv_trans
  INTO l_text1.

  INSERT l_text1 INTO TABLE l_text.

  CONCATENATE 'BOM Plant Assignment Request has been Rejected successfully.Reference Transcation ID is'
  lv_trans INTO lv_text SEPARATED BY space.

  ln_message->set_attribute(
  EXPORTING
    name = 'MSGTY'
    value = lv_text ).

  wd_this->fire_complete_rev_plg(
  ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  wd_comp_controller->plnt_update( iv_status = 'REJECT' ).
*
*  DATA ln_message       TYPE REF TO if_wd_context_node.
*
*  DATA lv_text          TYPE        string.
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_trans         TYPE        /inowits/transid.
*
*
*  MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_obj_id          TYPE string.
*
**********************************
*
*  DATA lv_username    TYPE          string.
*
*  ln_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
*
*  lv_username = sy-uname.
*
*  lv_obj_id = lv_trans.
*
*  wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*  obj_id    = lv_obj_id ).
*
*  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*  iv_key        = ' '
*  iv_object_id  = lv_obj_id
*  iv_username   = lv_username ).
*
*  wd_comp_controller->gv_m_attach->invalidate( ).
*  wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
*  DATA lv_trans_com TYPE string.
*
*  lv_trans_com = lv_trans.
*
*  wd_comp_controller->create_comm( lv_trans_com ).
*
*  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*  DATA ls_receivers TYPE /inowits/p_alert_agent.
*  DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
*  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
*  APPEND ls_receivers TO lt_receivers.
*
*
*  ls_keyvalues-object_key = 'TRANS_ID'.
*  ls_keyvalues-object_value = lv_trans.
*  APPEND ls_keyvalues TO lt_keyvalues.
*
*
*  CALL FUNCTION '/INOWITS/P_ALERT'
*  EXPORTING
*    iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*    iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*  TABLES
*    it_reciever_detail       = lt_receivers
*    it_key_value             = lt_keyvalues
*    .
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  CONCATENATE `The Request has been Rejected Successfully and Transaction ID is` lv_trans
*  INTO l_text1.
*
*  INSERT l_text1 INTO TABLE l_text.
*
*  CONCATENATE 'BOM Plant Assignment Request has been Rejected successfully.Reference Transcation ID is'
*  lv_trans INTO lv_text SEPARATED BY space.
*
*  ln_message->set_attribute(
*  EXPORTING
*    name = 'MSGTY'
*    value = lv_text ).
*
*  wd_this->fire_complete_rev_plg(
*  ).

ENDMETHOD.

METHOD onactionyes_send .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  wd_comp_controller->plnt_update( iv_status = 'SENDBACK' ).

  DATA ln_message       TYPE REF TO if_wd_context_node.

  DATA lv_text          TYPE        string.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_trans         TYPE        /inowits/transid.


  MOVE wd_comp_controller->gv_trans TO lv_trans.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.

*********************************

  DATA lv_username    TYPE          string.

  ln_message = wd_context->get_child_node( name = wd_this->wdctx_message ).

  lv_username = sy-uname.

  lv_obj_id = lv_trans.

  wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
  obj_id    = lv_obj_id ).

  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
  iv_key        = ' '
  iv_object_id  = lv_obj_id
  iv_username   = lv_username ).

  wd_comp_controller->gv_m_attach->invalidate( ).
  wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).

  DATA lv_trans_com TYPE string.

  lv_trans_com = lv_trans.

  wd_comp_controller->create_comm( lv_trans_com ).

  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

  DATA ls_receivers TYPE /inowits/p_alert_agent.
  DATA ls_keyvalues TYPE /inowits/p_key_values.


  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
  APPEND ls_receivers TO lt_receivers.


  ls_keyvalues-object_key = 'TRANS_ID'.
  ls_keyvalues-object_value = lv_trans.
  APPEND ls_keyvalues TO lt_keyvalues.


  CALL FUNCTION '/INOWITS/P_ALERT'
    EXPORTING
      iv_alert_template  = '/INOWITS/P_MDM_B'
*     IV_APP_NAME        =
      iv_subject         = 'Bill of Material Creation'
*   IMPORTING
*     ES_RETURN          =
    TABLES
      it_reciever_detail = lt_receivers
      it_key_value       = lt_keyvalues.


  wd_this->fire_complete_rev_plg(
  ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  wd_comp_controller->plnt_update( iv_status = 'SENDBACK' ).
*
*  DATA ln_message       TYPE REF TO if_wd_context_node.
*
*  DATA lv_text          TYPE        string.
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_trans         TYPE        /inowits/transid.
*
*
*  MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_obj_id          TYPE string.
*
**********************************
*
*  DATA lv_username    TYPE          string.
*
*  ln_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
*
*  lv_username = sy-uname.
*
*  lv_obj_id = lv_trans.
*
*  wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*  obj_id    = lv_obj_id ).
*
*  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*  iv_key        = ' '
*  iv_object_id  = lv_obj_id
*  iv_username   = lv_username ).
*
*  wd_comp_controller->gv_m_attach->invalidate( ).
*  wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
*  DATA lv_trans_com TYPE string.
*
*  lv_trans_com = lv_trans.
*
*  wd_comp_controller->create_comm( lv_trans_com ).
*
*  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*  DATA ls_receivers TYPE /inowits/p_alert_agent.
*  DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
*  ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
*  APPEND ls_receivers TO lt_receivers.
*
*
*  ls_keyvalues-object_key = 'TRANS_ID'.
*  ls_keyvalues-object_value = lv_trans.
*  APPEND ls_keyvalues TO lt_keyvalues.
*
*
*  CALL FUNCTION '/INOWITS/P_ALERT'
*  EXPORTING
*    iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*    iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*  TABLES
*    it_reciever_detail       = lt_receivers
*    it_key_value             = lt_keyvalues
*    .
*
*
*  wd_this->fire_complete_rev_plg(
*  ).

ENDMETHOD.

endclass.
 