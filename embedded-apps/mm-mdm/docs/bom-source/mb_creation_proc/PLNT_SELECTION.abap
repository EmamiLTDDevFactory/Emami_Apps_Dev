*=====================================================================*
* Intf.: if_plnt_selection  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <PLNT_SELECTION> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160708
*=====================================================================*
interface if_plnt_selection.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_plants type string value `PLANTS`.
  types:
    begin of Element_plants,
      WERKS  type WERKS_D,
      WTEXT  type WTEXT,
      FLAG  type BOOLEAN,
    end of Element_plants,  "#EC NEEDED
    Elements_plants type 
       standard table of Element_plants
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
*            of usage   <00o2sqy03szuc4tc6id3vs5r1>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_PLNT_SELECTION_Ctr
* Purp.: definitions for application defined methods of controller
*        PLNT_SELECTION (VIEW)
* UDate: 20261208 160708
*=====================================================================*
class CL_PLNT_SELECTION_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_PLNT_SELECTION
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
    wd_This             type ref to IF_PLNT_SELECTION,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_PLNT_SELECTION_Ctr 
* Purp.: explicit definitions derived from application coding
*        <PLNT_SELECTION> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160708
*=====================================================================*
class CL_PLNT_SELECTION_Ctr implementation.
 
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

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  DATA lo_nd_plants TYPE REF TO if_wd_context_node.
  DATA lt_plants TYPE wd_this->elements_plants.
  DATA ls_plants TYPE wd_this->element_plants.

  lo_nd_plants = wd_context->get_child_node( name = wd_this->wdctx_plants ).
  lo_nd_plants->get_static_attributes_table( IMPORTING table = lt_plants ).

  IF lt_plants IS INITIAL.

    lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
    lo_el_mast = lo_nd_mast->get_element( ).
    lo_el_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).

    SELECT DISTINCT a~werks,
                    b~name1 FROM mast AS a
                            INNER JOIN t001w AS b ON a~werks EQ b~werks
                            INTO TABLE @DATA(lt_mast)
                            WHERE a~matnr EQ @ls_mast-matnr
                            AND a~stlan EQ @ls_mast-stlan.
    IF sy-subrc EQ 0.
      LOOP AT lt_mast INTO DATA(ls_mast1).
        MOVE ls_mast1-werks TO ls_plants-werks.
        MOVE ls_mast1-name1 TO ls_plants-wtext.
        MOVE 'X'            TO ls_plants-flag.
        APPEND ls_plants TO lt_plants.
        CLEAR ls_plants.
      ENDLOOP.
    ENDIF.

    IF lt_plants IS NOT INITIAL.

      lo_nd_plants->bind_table( new_items = lt_plants set_initial_elements = abap_true ).

    ENDIF.
  ENDIF.
ENDMETHOD.

method WDDOMODIFYVIEW . "#EC NEEDED
endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

endclass.
 