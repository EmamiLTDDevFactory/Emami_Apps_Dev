*=====================================================================*
* Intf.: if_stpo_cl_r  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <STPO_CL_R> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161736
*=====================================================================*
interface if_stpo_cl_r.
 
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
    wdctx_stpo type string value `STPO`.
  types:
    begin of Element_stpo,
      MANDT  type /INOWITS/MB_STPO-MANDT,
      TRANSID  type /INOWITS/MB_STPO-TRANSID,
      STLTY  type /INOWITS/MB_STPO-STLTY,
      STLNR  type /INOWITS/MB_STPO-STLNR,
      STLKN  type /INOWITS/MB_STPO-STLKN,
      STPOZ  type /INOWITS/MB_STPO-STPOZ,
      DATUV  type /INOWITS/MB_STPO-DATUV,
      TECHV  type /INOWITS/MB_STPO-TECHV,
      AENNR  type /INOWITS/MB_STPO-AENNR,
      LKENZ  type /INOWITS/MB_STPO-LKENZ,
      VGKNT  type /INOWITS/MB_STPO-VGKNT,
      VGPZL  type /INOWITS/MB_STPO-VGPZL,
      ANDAT  type /INOWITS/MB_STPO-ANDAT,
      ANNAM  type /INOWITS/MB_STPO-ANNAM,
      AEDAT  type /INOWITS/MB_STPO-AEDAT,
      AENAM  type /INOWITS/MB_STPO-AENAM,
      IDNRK  type /INOWITS/MB_STPO-IDNRK,
      PSWRK  type /INOWITS/MB_STPO-PSWRK,
      POSTP  type /INOWITS/MB_STPO-POSTP,
      POSNR  type /INOWITS/MB_STPO-POSNR,
      SORTF  type /INOWITS/MB_STPO-SORTF,
      MEINS  type /INOWITS/MB_STPO-MEINS,
      MENGE  type /INOWITS/MB_STPO-MENGE,
      FMENG  type /INOWITS/MB_STPO-FMENG,
      AUSCH  type /INOWITS/MB_STPO-AUSCH,
      AVOAU  type /INOWITS/MB_STPO-AVOAU,
      NETAU  type /INOWITS/MB_STPO-NETAU,
      SCHGT  type /INOWITS/MB_STPO-SCHGT,
      BEIKZ  type /INOWITS/MB_STPO-BEIKZ,
      ERSKZ  type /INOWITS/MB_STPO-ERSKZ,
      RVREL  type /INOWITS/MB_STPO-RVREL,
      SANFE  type /INOWITS/MB_STPO-SANFE,
      SANIN  type /INOWITS/MB_STPO-SANIN,
      SANKA  type /INOWITS/MB_STPO-SANKA,
      SANKO  type /INOWITS/MB_STPO-SANKO,
      SANVS  type /INOWITS/MB_STPO-SANVS,
      STKKZ  type /INOWITS/MB_STPO-STKKZ,
      REKRI  type /INOWITS/MB_STPO-REKRI,
      REKRS  type /INOWITS/MB_STPO-REKRS,
      CADPO  type /INOWITS/MB_STPO-CADPO,
      NFMAT  type /INOWITS/MB_STPO-NFMAT,
      NLFZT  type /INOWITS/MB_STPO-NLFZT,
      VERTI  type /INOWITS/MB_STPO-VERTI,
      ALPOS  type /INOWITS/MB_STPO-ALPOS,
      EWAHR  type /INOWITS/MB_STPO-EWAHR,
      EKGRP  type /INOWITS/MB_STPO-EKGRP,
      LIFZT  type /INOWITS/MB_STPO-LIFZT,
      LIFNR  type /INOWITS/MB_STPO-LIFNR,
      PREIS  type /INOWITS/MB_STPO-PREIS,
      PEINH  type /INOWITS/MB_STPO-PEINH,
      WAERS  type /INOWITS/MB_STPO-WAERS,
      SAKTO  type /INOWITS/MB_STPO-SAKTO,
      ROANZ  type /INOWITS/MB_STPO-ROANZ,
      ROMS1  type /INOWITS/MB_STPO-ROMS1,
      ROMS2  type /INOWITS/MB_STPO-ROMS2,
      ROMS3  type /INOWITS/MB_STPO-ROMS3,
      ROMEI  type /INOWITS/MB_STPO-ROMEI,
      ROMEN  type /INOWITS/MB_STPO-ROMEN,
      RFORM  type /INOWITS/MB_STPO-RFORM,
      UPSKZ  type /INOWITS/MB_STPO-UPSKZ,
      VALKZ  type /INOWITS/MB_STPO-VALKZ,
      LTXSP  type /INOWITS/MB_STPO-LTXSP,
      POTX1  type /INOWITS/MB_STPO-POTX1,
      POTX2  type /INOWITS/MB_STPO-POTX2,
      OBJTY  type /INOWITS/MB_STPO-OBJTY,
      MATKL  type /INOWITS/MB_STPO-MATKL,
      WEBAZ  type /INOWITS/MB_STPO-WEBAZ,
      DOKAR  type /INOWITS/MB_STPO-DOKAR,
      DOKNR  type /INOWITS/MB_STPO-DOKNR,
      DOKVR  type /INOWITS/MB_STPO-DOKVR,
      DOKTL  type /INOWITS/MB_STPO-DOKTL,
      CSSTR  type /INOWITS/MB_STPO-CSSTR,
      CLASS  type /INOWITS/MB_STPO-CLASS,
      KLART  type /INOWITS/MB_STPO-KLART,
      POTPR  type /INOWITS/MB_STPO-POTPR,
      AWAKZ  type /INOWITS/MB_STPO-AWAKZ,
      INSKZ  type /INOWITS/MB_STPO-INSKZ,
      VCEKZ  type /INOWITS/MB_STPO-VCEKZ,
      VSTKZ  type /INOWITS/MB_STPO-VSTKZ,
      VACKZ  type /INOWITS/MB_STPO-VACKZ,
      EKORG  type /INOWITS/MB_STPO-EKORG,
      CLOBK  type /INOWITS/MB_STPO-CLOBK,
      CLMUL  type /INOWITS/MB_STPO-CLMUL,
      CLALT  type /INOWITS/MB_STPO-CLALT,
      CVIEW  type /INOWITS/MB_STPO-CVIEW,
      KNOBJ  type /INOWITS/MB_STPO-KNOBJ,
      LGORT  type /INOWITS/MB_STPO-LGORT,
      KZKUP  type /INOWITS/MB_STPO-KZKUP,
      INTRM  type /INOWITS/MB_STPO-INTRM,
      TPEKZ  type /INOWITS/MB_STPO-TPEKZ,
      STVKN  type /INOWITS/MB_STPO-STVKN,
      DVDAT  type /INOWITS/MB_STPO-DVDAT,
      DVNAM  type /INOWITS/MB_STPO-DVNAM,
      DSPST  type /INOWITS/MB_STPO-DSPST,
      ALPST  type /INOWITS/MB_STPO-ALPST,
      ALPRF  type /INOWITS/MB_STPO-ALPRF,
      ALPGR  type /INOWITS/MB_STPO-ALPGR,
      KZNFP  type /INOWITS/MB_STPO-KZNFP,
      NFGRP  type /INOWITS/MB_STPO-NFGRP,
      NFEAG  type /INOWITS/MB_STPO-NFEAG,
      KNDVB  type /INOWITS/MB_STPO-KNDVB,
      KNDBZ  type /INOWITS/MB_STPO-KNDBZ,
      KSTTY  type /INOWITS/MB_STPO-KSTTY,
      KSTNR  type /INOWITS/MB_STPO-KSTNR,
      KSTKN  type /INOWITS/MB_STPO-KSTKN,
      KSTPZ  type /INOWITS/MB_STPO-KSTPZ,
      CLSZU  type /INOWITS/MB_STPO-CLSZU,
      KZCLB  type /INOWITS/MB_STPO-KZCLB,
      AEHLP  type /INOWITS/MB_STPO-AEHLP,
      PRVBE  type /INOWITS/MB_STPO-PRVBE,
      NLFZV  type /INOWITS/MB_STPO-NLFZV,
      NLFMV  type /INOWITS/MB_STPO-NLFMV,
      IDPOS  type /INOWITS/MB_STPO-IDPOS,
      IDHIS  type /INOWITS/MB_STPO-IDHIS,
      IDVAR  type /INOWITS/MB_STPO-IDVAR,
      ALEKZ  type /INOWITS/MB_STPO-ALEKZ,
      ITMID  type /INOWITS/MB_STPO-ITMID,
      GUID  type /INOWITS/MB_STPO-GUID,
      ITSOB  type /INOWITS/MB_STPO-ITSOB,
      RFPNT  type /INOWITS/MB_STPO-RFPNT,
      GUIDX  type /INOWITS/MB_STPO-GUIDX,
      CUFACTOR  type /INOWITS/MB_STPO-CUFACTOR,
      FUNCID  type /INOWITS/MB_STPO-FUNCID,
      AENRA  type /INOWITS/MB_STPO-AENRA,
      BOMOB  type /INOWITS/MB_STPO-BOMOB,
      DATUB  type /INOWITS/MB_STPO-DATUB,
      DUMPS  type /INOWITS/MB_STPO-DUMPS,
      IDENT  type /INOWITS/MB_STPO-IDENT,
      KTEXT  type /INOWITS/MB_STPO-KTEXT,
      LTXPO  type /INOWITS/MB_STPO-LTXPO,
      OBTSP  type /INOWITS/MB_STPO-OBTSP,
      OBKTX  type /INOWITS/MB_STPO-OBKTX,
      ROKME  type /INOWITS/MB_STPO-ROKME,
      ROAME  type /INOWITS/MB_STPO-ROAME,
      STLKZ  type /INOWITS/MB_STPO-STLKZ,
      KZAUS  type /INOWITS/MB_STPO-KZAUS,
      SCHKZ  type /INOWITS/MB_STPO-SCHKZ,
      TABLE_POPIN  type STRING,
      FLAG  type WDY_BOOLEAN,
      UPOSZ  type /INOWITS/MB_STPU-UPOSZ,
      UPMNG  type /INOWITS/MB_STPU-UPMNG,
      EBORT  type /INOWITS/MB_STPU-EBORT,
      UPTXT  type /INOWITS/MB_STPU-UPTXT,
      ITEM  type /INOWITS/MB_STPO-ITEM,
      ITEM_TEXT  type /INOWITS/MB_STPO-ITEM_TEXT,
      AUSKZ  type /INOWITS/MB_STPO-AUSKZ,
      READ_QTY  type WDY_BOOLEAN,
      ITEM_READ  type WDY_BOOLEAN,
      ICON  type STRING,
      TOOLTIP  type STRING,
      OLD_MATNR  type MATNR,
    end of Element_stpo,  "#EC NEEDED
    Elements_stpo type 
       standard table of Element_stpo
       with default key. "#EC NEEDED
  constants:
    wdctx_stpo_cls type string value `STPO_CLS`.
  types:
    begin of Element_stpo_cls,
      IDNRK  type /INOWITS/MB_STPO-IDNRK,
      REKRI  type /INOWITS/MB_STPO-REKRI,
      REKRS  type /INOWITS/MB_STPO-REKRS,
      CLASS  type /INOWITS/MB_STPO-CLASS,
      AUSKZ  type /INOWITS/MB_STPO-AUSKZ,
    end of Element_stpo_cls,  "#EC NEEDED
    Elements_stpo_cls type 
       standard table of Element_stpo_cls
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

  methods Get_text_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8ii8q7393nofv9n>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods ONACTIONTEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
endinterface.
*=====================================================================*
* Class: CL_STPO_CL_R_Ctr
* Purp.: definitions for application defined methods of controller
*        STPO_CL_R (VIEW)
* UDate: 20261208 161736
*=====================================================================*
class CL_STPO_CL_R_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_STPO_CL_R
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

  methods ONACTIONTEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_STPO_CL_R,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_STPO_CL_R_Ctr 
* Purp.: explicit definitions derived from application coding
*        <STPO_CL_R> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161736
*=====================================================================*
class CL_STPO_CL_R_Ctr implementation.
 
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
*  TYPES: BEGIN OF ty_matnr,
*    matnr TYPE matnr,
*    END OF ty_matnr.
*
*  TYPES: BEGIN OF ty_objek,
*objek TYPE objnum,
*END OF ty_objek.
*
*  TYPES: BEGIN OF ty_cuobj,
*cuobj TYPE cuobj,
*END OF ty_cuobj.
*
*  DATA lt_cuobj TYPE TABLE OF ty_cuobj.
*  DATA ls_cuobj TYPE  ty_cuobj.
*
*  DATA lt_objek TYPE TABLE OF ty_objek.
*  DATA ls_objek TYPE  ty_objek.
*
*
*  DATA lt_matnr TYPE TABLE OF ty_matnr.
*  DATA ls_matnr TYPE ty_matnr.
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.

  DATA lo_nd_stpo_cls TYPE REF TO if_wd_context_node.

  DATA lt_stpo_cls TYPE wd_this->elements_stpo_cls.
  DATA ls_stpo_cls TYPE wd_this->element_stpo_cls.
  FIELD-SYMBOLS <fs_stpo_cls> TYPE wd_this->element_stpo_cls.

  DATA lv_desc TYPE string.

  lo_nd_stpo_cls = wd_context->get_child_node( name = wd_this->wdctx_stpo_cls ).

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_el_stpo = lo_nd_stpo->get_element( ).

  lo_el_stpo->get_static_attributes(
    IMPORTING
      static_attributes = ls_stpo ).

  CASE ls_stpo-klart.
    WHEN 200.
      SELECT objek AS idnrk
    FROM kssk
    INTO CORRESPONDING FIELDS OF TABLE lt_stpo_cls
    WHERE klart = ls_stpo-klart.

    WHEN 300.
      SELECT objek AS idnrk
        FROM inob INTO CORRESPONDING FIELDS OF TABLE lt_stpo_cls
        WHERE cuobj in ( SELECT objek as cuobj FROM kssk WHERE clint eq
        ( SELECT clint FROM klah WHERE klart = ls_stpo-klart
        AND class = ls_stpo-class ) ).

*      DATA: lv_clint TYPE clint.
*      SELECT SINGLE clint FROM klah INTO lv_clint WHERE klart = ls_stpo-klart
*        AND class = ls_stpo-class.
*      IF sy-subrc EQ 0.
*        SELECT objek  FROM kssk
*          INTO TABLE lt_objek
*          WHERE clint = lv_clint.
*        IF sy-subrc EQ 0.
*          LOOP AT lt_objek INTO ls_objek.
*            MOVE ls_objek-objek TO ls_cuobj-cuobj.
*            APPEND ls_cuobj TO lt_cuobj.
*          ENDLOOP.
*          SELECT matnr
*            FROM inob INTO TABLE lt_matnr
*            FOR ALL ENTRIES IN lt_cuobj
*            WHERE cuobj = lt_cuobj-cuobj.
*        ENDIF.
*      ENDIF.
*
*      LOOP AT lt_matnr INTO ls_matnr.
*        MOVE ls_matnr-matnr TO ls_stpo_cls-idnrk.
*        APPEND ls_stpo_cls TO lt_stpo_cls.
*      ENDLOOP.
  ENDCASE.


  CONCATENATE ls_stpo-klart ls_stpo-class INTO lv_desc.
  CONDENSE lv_desc NO-GAPS.

  LOOP AT lt_stpo_cls ASSIGNING <fs_stpo_cls>.
    MOVE lv_desc TO <fs_stpo_cls>-class.
  ENDLOOP.

  lo_nd_stpo_cls->bind_table( new_items = lt_stpo_cls )." set_initial_elements = abap_true ).


ENDMETHOD.

METHOD wddomodifyview .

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

METHOD description .
  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.

  DATA ln_desc TYPE REF TO if_wd_context_node.
  DATA le_desc TYPE REF TO if_wd_context_element.
  DATA ls_desc TYPE        wd_this->element_description.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  ln_desc = wd_context->get_child_node( name = wd_this->wdctx_description ).

  le_desc = ln_desc->get_element( ).
  le_stpo = ln_stpo->get_element( ).

  IF le_stpo IS NOT INITIAL.

    le_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

    IF ls_stpo-klart IS NOT INITIAL.

      SELECT SINGLE artxt
        FROM tclat
        INTO ls_desc-klatx
       WHERE klart = ls_stpo-klart
         AND spras = 'EN'.

      IF ls_desc-klatx IS NOT INITIAL.

        le_desc->set_attribute(
          EXPORTING
            name  = 'KLATX'
            value = ls_desc-klatx ).

      ENDIF.

    ENDIF.

    IF ls_stpo-postp IS NOT INITIAL.

      SELECT SINGLE ptext
        FROM t418t
        INTO ls_desc-ptext
       WHERE postp = ls_stpo-postp
         AND spras = 'EN'.

      IF ls_desc-ptext IS NOT INITIAL.

        le_desc->set_attribute(
          EXPORTING
            name  = 'PTEXT'
            value = ls_desc-ptext ).

      ENDIF.

    ENDIF.

    IF ls_stpo-potpr IS NOT INITIAL.

      SELECT SINGLE ptext
        FROM t418t
        INTO ls_desc-item_txt
       WHERE postp = ls_stpo-potpr
         AND spras = 'EN'.

      IF ls_desc-item_txt IS NOT INITIAL.

        le_desc->set_attribute(
          EXPORTING
            name  = 'ITEM_TXT'
            value = ls_desc-item_txt ).

      ENDIF.

    ENDIF.
  else.

  ENDIF.

*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*
*  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  le_stpo = ln_stpo->get_element( ).
*  le_stpo->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_stpo ).
"Commented by Abhi on 6/Nov/15.
*  DATA ln_stpo_cls TYPE REF TO if_wd_context_node.
*  DATA le_stpo_cls TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_cls TYPE        wd_this->element_stpo_cls.
*  DATA lt_stpo_cls TYPE        wd_this->elements_stpo_cls.
*
*  ln_stpo_cls = wd_context->get_child_node( name = wd_this->wdctx_stpo_cls ).
*  le_stpo_cls = ln_stpo_cls->get_element( ).
**  le_stpo->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_stpo ).
*
*  TYPES : BEGIN OF ty_inob,
*            klart TYPE klassenart,
*            objek TYPE cuobn,
*          END OF ty_inob.
*
*  DATA lt_inob TYPE TABLE OF ty_inob.
*  DATA ls_inob TYPE ty_inob.
*
*  IF ls_stpo-klart = '300'.
*
*    SELECT klart objek
*      FROM inob
*      INTO TABLE lt_inob
*     WHERE klart = ls_stpo-klart.
*
*    IF lt_inob IS NOT INITIAL.
*
*      LOOP AT lt_inob INTO ls_inob.
*
*        MOVE ls_inob-objek TO ls_stpo_cls-idnrk.
*        CONCATENATE ls_inob-klart ls_stpo-class INTO ls_stpo_cls-class.
*        SELECT SINGLE rekri
*          FROM kssk
*          INTO ls_stpo_cls-rekri
*          WHERE klart = ls_inob-klart.
*
**        MOVE ' ' TO ls_stpo_cls-rekri.
*        MOVE ' ' TO ls_stpo_cls-rekrs.
*        MOVE ' ' TO ls_stpo_cls-auskz.
*
*        APPEND ls_stpo_cls TO lt_stpo_cls.
**          le_stpo->set_attribute
*      ENDLOOP.
*
*      ln_stpo_cls->bind_table( lt_stpo_cls ).
*
*    ENDIF.
"End

*  ENDIF.
ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

METHOD onactiontext .
  wd_this->description( ).
ENDMETHOD.

endclass.
 