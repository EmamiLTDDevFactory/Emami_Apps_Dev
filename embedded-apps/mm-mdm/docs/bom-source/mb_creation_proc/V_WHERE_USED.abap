*=====================================================================*
* Intf.: if_v_where_used  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_WHERE_USED> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160702
*=====================================================================*
interface if_v_where_used.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_stpov_alv type string value `STPOV_ALV`.
  types:
    begin of Element_stpov_alv,
      LEVEL  type STPOV_ALV-LEVEL,
      STLAN  type STPOV_ALV-STLAN,
      WERKS  type STPOV_ALV-WERKS,
      OJTXB  type STPOV_ALV-OJTXB,
      VWALT  type STPOV_ALV-VWALT,
      POSNR  type STPOV_ALV-POSNR,
      EMENG  type STPOV_ALV-EMENG,
      MEINS  type STPOV_ALV-MEINS,
      MENGE  type STPOV_ALV-MENGE,
      EMEIH  type STPOV_ALV-EMEIH,
      BMENG  type STPOV_ALV-BMENG,
      STLST  type STPOV_ALV-STLST,
      BMEIN  type STPOV_ALV-BMEIN,
      BMTYP  type STPOV_ALV-BMTYP,
      TTIDX  type STPOV_ALV-TTIDX,
      CSLTY  type STPOV_ALV-CSLTY,
      LSTFG  type STPOV_ALV-LSTFG,
      STKOZ  type STPOV_ALV-STKOZ,
      LOEKZ  type STPOV_ALV-LOEKZ,
      FXMNG  type STPOV_ALV-FXMNG,
      MSIGN  type STPOV_ALV-MSIGN,
      CRTFG  type STPOV_ALV-CRTFG,
      SUMFG  type STPOV_ALV-SUMFG,
      EXCPT  type STPOV_ALV-EXCPT,
      STLTY  type STPOV_ALV-STLTY,
      STLNR  type STPOV_ALV-STLNR,
      STLKN  type STPOV_ALV-STLKN,
      STPOZ  type STPOV_ALV-STPOZ,
      DATUV  type STPOV_ALV-DATUV,
      AENNR  type STPOV_ALV-AENNR,
      ANDAT  type STPOV_ALV-ANDAT,
      ANNAM  type STPOV_ALV-ANNAM,
      AEDAT  type STPOV_ALV-AEDAT,
      AENAM  type STPOV_ALV-AENAM,
      IDNRK  type STPOV_ALV-IDNRK,
      PSWRK  type STPOV_ALV-PSWRK,
      POSTP  type STPOV_ALV-POSTP,
      SORTF  type STPOV_ALV-SORTF,
      FMENG  type STPOV_ALV-FMENG,
      AUSCH  type STPOV_ALV-AUSCH,
      AVOAU  type STPOV_ALV-AVOAU,
      NETAU  type STPOV_ALV-NETAU,
      SCHGT  type STPOV_ALV-SCHGT,
      BEIKZ  type STPOV_ALV-BEIKZ,
      ERSKZ  type STPOV_ALV-ERSKZ,
      RVREL  type STPOV_ALV-RVREL,
      SANFE  type STPOV_ALV-SANFE,
      SANIN  type STPOV_ALV-SANIN,
      SANKA  type STPOV_ALV-SANKA,
      SANKO  type STPOV_ALV-SANKO,
      SANVS  type STPOV_ALV-SANVS,
      STKKZ  type STPOV_ALV-STKKZ,
      REKRI  type STPOV_ALV-REKRI,
      REKRS  type STPOV_ALV-REKRS,
      CADPO  type STPOV_ALV-CADPO,
      NLFZT  type STPOV_ALV-NLFZT,
      VERTI  type STPOV_ALV-VERTI,
      ALPOS  type STPOV_ALV-ALPOS,
      EWAHR  type STPOV_ALV-EWAHR,
      EKGRP  type STPOV_ALV-EKGRP,
      LIFZT  type STPOV_ALV-LIFZT,
      LIFNR  type STPOV_ALV-LIFNR,
      PREIS  type STPOV_ALV-PREIS,
      PEINH  type STPOV_ALV-PEINH,
      WAERS  type STPOV_ALV-WAERS,
      SAKTO  type STPOV_ALV-SAKTO,
      ROANZ  type STPOV_ALV-ROANZ,
      ROMS1  type STPOV_ALV-ROMS1,
      ROMS2  type STPOV_ALV-ROMS2,
      ROMS3  type STPOV_ALV-ROMS3,
      ROMEI  type STPOV_ALV-ROMEI,
      ROMEN  type STPOV_ALV-ROMEN,
      RFORM  type STPOV_ALV-RFORM,
      UPSKZ  type STPOV_ALV-UPSKZ,
      LTXSP  type STPOV_ALV-LTXSP,
      POTX1  type STPOV_ALV-POTX1,
      POTX2  type STPOV_ALV-POTX2,
      OBJTY  type STPOV_ALV-OBJTY,
      MATKL  type STPOV_ALV-MATKL,
      WEBAZ  type STPOV_ALV-WEBAZ,
      CSSTR  type STPOV_ALV-CSSTR,
      POTPR  type STPOV_ALV-POTPR,
      EKORG  type STPOV_ALV-EKORG,
      CLOBK  type STPOV_ALV-CLOBK,
      CLMUL  type STPOV_ALV-CLMUL,
      KNOBJ  type STPOV_ALV-KNOBJ,
      LGORT  type STPOV_ALV-LGORT,
      KZKUP  type STPOV_ALV-KZKUP,
      INTRM  type STPOV_ALV-INTRM,
      DVDAT  type STPOV_ALV-DVDAT,
      DVNAM  type STPOV_ALV-DVNAM,
      DSPST  type STPOV_ALV-DSPST,
      ALPST  type STPOV_ALV-ALPST,
      ALPRF  type STPOV_ALV-ALPRF,
      ALPGR  type STPOV_ALV-ALPGR,
      DATUB  type STPOV_ALV-DATUB,
      AENRA  type STPOV_ALV-AENRA,
      AENKZ  type STPOV_ALV-AENKZ,
      MTBME  type STPOV_ALV-MTBME,
      MTAME  type STPOV_ALV-MTAME,
      UMREZ  type STPOV_ALV-UMREZ,
      UMREN  type STPOV_ALV-UMREN,
      INDEX  type STPOV_ALV-INDEX,
      DOBJT  type STPOV_ALV-DOBJT,
      OBJIC  type STPOV_ALV-OBJIC,
      OVFLS  type STPOV_ALV-OVFLS,
      BOMFL  type STPOV_ALV-BOMFL,
      DSTUF  type STPOV_ALV-DSTUF,
      DGLVL  type STPOV_ALV-DGLVL,
      TLINE  type STPOV_ALV-TLINE,
      DUPMG  type STPOV_ALV-DUPMG,
      CLOBJ  type STPOV_ALV-CLOBJ,
      CLOTX  type STPOV_ALV-CLOTX,
      DOKNR  type STPOV_ALV-DOKNR,
      DOKAR  type STPOV_ALV-DOKAR,
      DOKTL  type STPOV_ALV-DOKTL,
      DOKVR  type STPOV_ALV-DOKVR,
      EQUNR  type STPOV_ALV-EQUNR,
      IWERK  type STPOV_ALV-IWERK,
      VBELN  type STPOV_ALV-VBELN,
      VBPOS  type STPOV_ALV-VBPOS,
      MATNR  type STPOV_ALV-MATNR,
      REVLV  type STPOV_ALV-REVLV,
      STOBJ  type STPOV_ALV-STOBJ,
      TPLNR  type STPOV_ALV-TPLNR,
      CLASS  type STPOV_ALV-CLASS,
      KLART  type STPOV_ALV-KLART,
      DSTAL  type STPOV_ALV-DSTAL,
      DPOSN  type STPOV_ALV-DPOSN,
      DIMNG  type STPOV_ALV-DIMNG,
      DRMNG  type STPOV_ALV-DRMNG,
      MEOPO  type STPOV_ALV-MEOPO,
      DUNIT  type STPOV_ALV-DUNIT,
      IMOVF  type STPOV_ALV-IMOVF,
      RMOVF  type STPOV_ALV-RMOVF,
      COMFX  type STPOV_ALV-COMFX,
      CLAFG  type STPOV_ALV-CLAFG,
      LOEFG  type STPOV_ALV-LOEFG,
      TOKNZ  type STPOV_ALV-TOKNZ,
      KNOFL  type STPOV_ALV-KNOFL,
      SELNM  type STPOV_ALV-SELNM,
      SELVL  type STPOV_ALV-SELVL,
      SLDTV  type STPOV_ALV-SLDTV,
      PSPNR  type STPOV_ALV-PSPNR,
      CUFACTOR  type STPOV_ALV-CUFACTOR,
    end of Element_stpov_alv,  "#EC NEEDED
    Elements_stpov_alv type 
       standard table of Element_stpov_alv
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
*            of usage   <006o01bcsg8ii9vv3gaq9cgos>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
endinterface.
*=====================================================================*
* Class: CL_V_WHERE_USED_Ctr
* Purp.: definitions for application defined methods of controller
*        V_WHERE_USED (VIEW)
* UDate: 20261208 160702
*=====================================================================*
class CL_V_WHERE_USED_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_WHERE_USED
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
    wd_This             type ref to IF_V_WHERE_USED,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_WHERE_USED_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_WHERE_USED> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160702
*=====================================================================*
class CL_V_WHERE_USED_Ctr implementation.
 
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

method WDDOMODIFYVIEW . "#EC NEEDED
endmethod.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

endclass.
 