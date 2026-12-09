*=====================================================================*
* Intf.: if_v_item  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_ITEM> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161731
*=====================================================================*
interface if_v_item.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_lta_visi type string value `LTA_VISI`.
  types:
    begin of Element_lta_visi,
      SHOW  type WDY_BOOLEAN,
      HIDE  type WDY_BOOLEAN,
    end of Element_lta_visi,  "#EC NEEDED
    Elements_lta_visi type 
       standard table of Element_lta_visi
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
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
    wdctx_stpo_in type string value `STPO_IN`.
  types:
    begin of Element_stpo_in,
      MANDT  type /INOWITS/MB_STPO-MANDT,
      TRANSID  type /INOWITS/MB_STPO-TRANSID,
      SL_NO  type INT4,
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
      ITEM_TEXT  type /INOWITS/MB_STPO-ITEM_TEXT,
      AUSKZ  type /INOWITS/MB_STPO-AUSKZ,
      ITEM  type /INOWITS/MB_STPO_ST-ITEM,
    end of Element_stpo_in,  "#EC NEEDED
    Elements_stpo_in type 
       standard table of Element_stpo_in
       with default key. "#EC NEEDED
  constants:
    wdctx_stpu type string value `STPU`.
  types:
    begin of Element_stpu,
      MANDT  type /INOWITS/MB_STPU-MANDT,
      TRANSID  type /INOWITS/MB_STPU-TRANSID,
      STLTY  type /INOWITS/MB_STPU-STLTY,
      STLNR  type /INOWITS/MB_STPU-STLNR,
      STLKN  type /INOWITS/MB_STPU-STLKN,
      STPOZ  type /INOWITS/MB_STPU-STPOZ,
      UPOSZ  type /INOWITS/MB_STPU-UPOSZ,
      UPMNG  type /INOWITS/MB_STPU-UPMNG,
      EBORT  type /INOWITS/MB_STPU-EBORT,
      UPTXT  type /INOWITS/MB_STPU-UPTXT,
      ITEM  type /INOWITS/MB_STPU-ITEM,
      SITEM  type /INOWITS/MB_STPU-SITEM,
      READ_ITEM  type WDY_BOOLEAN,
    end of Element_stpu,  "#EC NEEDED
    Elements_stpu type 
       standard table of Element_stpu
       with default key. "#EC NEEDED
  constants:
    wdctx_visibility type string value `VISIBILITY`.
  types:
    begin of Element_visibility,
      ITEM  type WDY_BOOLEAN,
      CLASS  type WDY_BOOLEAN,
    end of Element_visibility,  "#EC NEEDED
    Elements_visibility type 
       standard table of Element_visibility
       with default key. "#EC NEEDED
  constants:
    wdctx_visible_item type string value `VISIBLE_ITEM`.
  types:
    begin of Element_visible_item,
      VISI_SUB_ITEM  type WDY_BOOLEAN,
    end of Element_visible_item,  "#EC NEEDED
    Elements_visible_item type 
       standard table of Element_visible_item
       with default key. "#EC NEEDED
  methods DISPLAY
    importing
      FIRST_TIME  type Wdy_Boolean optional  ."#EC NEEDED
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

  methods Get_collapse_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_expand_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_generate_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8ii6m0qwog4x1hg>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEITEM_IN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOLLAPSE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONEXPAND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGENERATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
endinterface.
*=====================================================================*
* Class: CL_V_ITEM_Ctr
* Purp.: definitions for application defined methods of controller
*        V_ITEM (VIEW)
* UDate: 20261208 161731
*=====================================================================*
class CL_V_ITEM_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_ITEM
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
  methods DISPLAY
    importing
      FIRST_TIME  type Wdy_Boolean optional  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEITEM_IN
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOLLAPSE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONEXPAND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGENERATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_ITEM,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_ITEM_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_ITEM> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161731
*=====================================================================*
class CL_V_ITEM_Ctr implementation.
 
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

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_lta_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'LTA_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_true ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'HIDE'
    value = abap_false ).

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes(
    IMPORTING
      static_attributes = ls_stpo ).

  IF ls_stpo-postp = 'R'.


  ENDIF.

ENDMETHOD.

METHOD wddomodifyview .


  wd_comp_controller->visible_item( ).


*  wd_this->display( ).
*
*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*  DATA lt_stpo TYPE        wd_this->elements_stpo.
*
*  DATA ln_visibility TYPE REF TO if_wd_context_node.
*  DATA le_visibility TYPE REF TO if_wd_context_element.
*  DATA ls_visibility TYPE        wd_this->element_visibility.
*
*  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
*  le_visibility = ln_visibility->get_element( ).
*
*  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
*  le_stpo = ln_stpo->get_element( ).
*
*  ln_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
*
*  READ TABLE lt_stpo INTO ls_stpo WITH KEY postp = 'R'.
*
*  IF sy-subrc EQ 0.
*
*    le_visibility->set_attribute(
*      EXPORTING
*        name  = 'ITEM'
*        value = abap_true ).
*
*  ELSE.
*
*    le_visibility->set_attribute(
*      EXPORTING
*        name  = 'ITEM'
*        value = abap_false ).
*
*  ENDIF.
ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD display . "#EC NEEDED


*
*  DATA lv_lines TYPE i.
*  DATA lv_item1 TYPE numc4.
**  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
**  DATA le_show_tbl TYPE REF TO if_wd_context_element.
**  DATA ls_show_tbl TYPE        wd_this->element_show_tbl.
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*  DATA ls_stpo1 TYPE        wd_this->element_stpo.
*  DATA lt_stpo TYPE        wd_this->elements_stpo.
*  DATA lt_stpo1 TYPE TABLE OF       wd_this->elements_stpo_in.
*
*  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
*  DATA le_stpo_in TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
*  DATA ls_stpo_in1 TYPE        wd_this->element_stpo_in.
*  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.
*
**  DATA ln_visi TYPE REF TO if_wd_context_node.
**  DATA le_visi TYPE REF TO if_wd_context_element.
**  DATA ls_visi TYPE wd_this->element_visi.
**  DATA lv_bool TYPE wd_this->element_visi-bool.
*
**  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
**  le_visi = ln_visi->get_element( ).
*
**  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
**  le_show_tbl = ln_show_tbl->get_element( ).
*
*  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
*  le_stpo = ln_stpo->get_element( ).
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ) .
*  le_mast = ln_mast->get_element( ).
*
*  ln_mast->get_static_attributes( IMPORTING static_attributes = ls_mast ).
*
*  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
*  le_stpo_in = ln_stpo_in->get_element( ).
*
*  ln_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
*
**  DATA ln_stpu TYPE REF TO if_wd_context_node.
**  DATA le_stpu TYPE REF TO if_wd_context_element.
**  DATA ls_stpu TYPE wd_this->element_stpu.
**  DATA lt_stpu TYPE wd_this->elements_stpu.
**  DATA lt_stpu1 TYPE wd_this->elements_stpu.
*
**  DATA ln_itm_txt TYPE REF TO if_wd_context_node.
**  DATA le_itm_txt TYPE REF TO if_wd_context_element.
**  DATA ls_itm_txt TYPE wd_this->element_itm_txt.
*
*  DATA lv_text TYPE string.
**        get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
**  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
**  ln_itm_txt = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
**  le_itm_txt = ln_itm_txt->get_element( ).
*
***  le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).
*
**  le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*  le_stpo_in = ln_stpo_in->get_element( ).
*
*  le_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).
*
*  LOOP AT lt_stpo INTO ls_stpo.
*
*    le_stpo->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_stpo ).
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*      EXPORTING
*        input  = ls_stpo-idnrk
*      IMPORTING
*        output = ls_stpo-idnrk.
*
*    CONCATENATE 'The selected item : ' ls_stpo-posnr 'for the component is : '
*     ls_stpo-idnrk '( Item category is' ls_stpo-postp ')' INTO lv_text SEPARATED BY space.
*
**    le_itm_txt->set_attribute( EXPORTING name = 'TEXT' value = lv_text ).
*
*    IF first_time = abap_true.
*
*    ELSE.
*      IF ls_stpo-postp = 'L' ."AND ls_stpo-postp > 1.
*
**        report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please fill the recursive allowed check box'
*            element        = le_stpo_in
*            attribute_name = 'REKRS'.
*
*      ELSEIF ls_stpo-postp = 'C' ."AND ls_stpo-postp > 1.
**        report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please fill the recursive allowed check box'
*            element        = le_stpo_in
*            attribute_name = 'REKRS'.
*
*      ENDIF.
*
*    ENDIF.
*
*  ENDLOOP.
*
*
*  IF ls_stpo_in-idnrk = ls_mast-matnr.
*
**        report message
*    CALL METHOD lo_message_manager->report_attribute_error_message
*      EXPORTING
*        message_text   = 'Please fill the recursive allowed check box'
*        element        = le_stpo_in
*        attribute_name = 'REKRS'.
*
*
*  ENDIF.
*  IF ls_stpo_in-rekrs IS NOT INITIAL.
*
*
*    le_stpo_in->set_attribute(
*      EXPORTING
*        name  = 'REKRS'
*        value = 'X' ).
*
*  ENDIF.
*
*  MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
*
*  APPEND ls_stpo_in TO lt_stpo_in.
*
*
**
**  APPEND ls_stpo_in TO lt_stpo1.
**
*  READ TABLE lt_stpo_in INTO ls_stpo_in1 WITH KEY posnr = ls_stpo_in-posnr.
*  IF sy-subrc = 0.
*
*    MOVE-CORRESPONDING ls_stpo_in1 TO ls_stpo_in.
*    ln_stpo_in->bind_structure( ls_stpo_in ).
*    MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
*
*    IF ls_stpo-menge NE '0.000'.
*
*      DESCRIBE TABLE lt_stpo LINES lv_lines.
*
*      CLEAR ls_stpo.
*
*      DO 17 TIMES.
*
*        lv_item1 = lv_item1 + 1.
*
*        IF lv_lines GT sy-index.
*
*          MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
**          APPEND ls_stpo TO lt_stpo.
*          MODIFY TABLE lt_stpo FROM ls_stpo.
*          CLEAR ls_stpo.
*
*        ENDIF.
*
*      ENDDO.
*
*      ln_stpo->bind_table( new_items =  lt_stpo
*       set_initial_elements = abap_true ).
*
**      CLEAR lt_stp1.
*
**      ln_stpo->bind_structure( ls_stpo ).
*
*    ENDIF.
**    ln_stpo->bind_structure( ls_stpo ).
*
*  ENDIF.
*
**
**  FREE lt_stpu1.
**
**  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.
**
**  LOOP AT lt_stpu INTO ls_stpu WHERE upmng NE '0.000'.
**
**    READ TABLE lt_stpu1 TRANSPORTING NO FIELDS
**    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.
**
**    IF sy-subrc NE 0.
**      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
**    ELSE.
**
**      MODIFY wd_comp_controller->lt_stpu FROM ls_stpu
**      TRANSPORTING uposz upmng ebort uptxt item
**      WHERE item = ls_stpu-item AND uposz = ls_stpu-uposz.
**
**    ENDIF.
**
**  ENDLOOP.
**
**  FREE lt_stpu.
**
**  MOVE wd_comp_controller->lt_stpu TO lt_stpu.
**
**  DELETE lt_stpu WHERE item NE ls_stpo_in-posnr.
**
**  DESCRIBE TABLE lt_stpu LINES lv_lines.
**
**  CLEAR ls_stpu.
**
**  DO 10 TIMES.
**
**    lv_item1 = lv_item1 + 1.
**
**    IF lv_lines LT sy-index.
**
**      ls_stpu-uposz = lv_item1.
**      ls_stpu-item  = ls_stpo_in-posnr.
**
**      APPEND ls_stpu TO lt_stpu.
**
**      CLEAR ls_stpu.
**
**    ENDIF.
**
**  ENDDO.
**
**  ln_stpu->bind_table( new_items =  lt_stpu
**   set_initial_elements = abap_true ).
**
**  CLEAR lt_stpu1.
**
**  le_show_tbl->get_static_attributes( IMPORTING  static_attributes = ls_show_tbl ).
**
**  IF ls_show_tbl-graph_visible = 'X'.
**    ls_show_tbl-tbl_visible = 'X'.
**    ls_show_tbl-graph_visible = ''.
**    ls_show_tbl-text = 'Show Item'.
**    ls_show_tbl-icon = 'ICON_DETAIL'.
**
**    le_visi->set_attribute(
**       name =  `BOOL`
**       value = abap_true ).
***       value = abap_false ).
**
**  ELSEIF ls_show_tbl-tbl_visible = 'X'.
**
**    le_visi->set_attribute(
**       name =  `BOOL`
**       value = abap_true ).
***       value = abap_true ).
**
**    ls_show_tbl-graph_visible = 'X'.
**    ls_show_tbl-tbl_visible = ''.
**    ls_show_tbl-text = 'Hide Item'.
**    ls_show_tbl-icon = 'ICON_DETAIL'.
**
**  ENDIF.
**
**  le_show_tbl->set_static_attributes( static_attributes = ls_show_tbl ).
**


ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEITEM_IN . "#EC NEEDED
endmethod.

METHOD onactioncollapse .

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name  = 'ITEM'
      value = abap_false ).

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_LTA_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'LTA_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_true ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'HIDE'
    value = abap_false ).

ENDMETHOD.

METHOD onactionexpand .

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name  = 'ITEM'
      value = abap_true ).

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_lta_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'LTA_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_false ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'HIDE'
    value = abap_true ).

ENDMETHOD.

METHOD onactiongenerate .

  DATA ln_stpu  TYPE REF TO if_wd_context_node.
  DATA le_stpu  TYPE REF TO if_wd_context_element.
  DATA ls_stpu  TYPE        wd_this->element_stpu.
  DATA lt_stpu  TYPE        wd_this->elements_stpu.

  DATA ln_stpo  TYPE REF TO if_wd_context_node.
  DATA le_stpo  TYPE REF TO if_wd_context_element.
  DATA ls_stpo  TYPE        wd_this->element_stpo.
  DATA lt_stpo  TYPE        wd_this->elements_stpo.

  DATA lv_error TYPE        boolean.
  DATA lv_qty   TYPE        kmpmg.

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .

  le_stpo = ln_stpo->get_element( ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).

  "Added by Abhi on 10/Oct/15.

  wd_comp_controller->validate_item_basic(
  IMPORTING ev_error = lv_error ).
  "End.

*  Added by Vishali on 27/12/2017
  IF lv_error IS INITIAL.

     wd_comp_controller->validation( ).

    lv_error = wd_comp_controller->gv_err_item.

  ENDIF.
  "Ends..

  IF lv_error IS INITIAL.  "Added by Abhi on 10/Oct/15.

    wd_comp_controller->stpu_validation(
      IMPORTING
        ev_error = lv_error ).
  ENDIF.  "Added by Abhi on 10/Oct/15.

  IF lv_error NE 'X'.

    DELETE lt_stpu
     WHERE ebort IS INITIAL
        AND upmng IS INITIAL
        AND uptxt IS INITIAL.

    CLEAR lv_qty.

    LOOP AT lt_stpu INTO ls_stpu.

      lv_qty = lv_qty + ls_stpu-upmng.

    ENDLOOP.

    IF lv_qty GT '0.000'.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'MENGE'
          value = lv_qty ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'READ_QTY'
          value = abap_true ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'UPSKZ'
          value = 'X' ).

      DELETE wd_comp_controller->lt_stpu
        WHERE stlkn = ls_stpu-stlkn.

      APPEND LINES OF lt_stpu TO wd_comp_controller->lt_stpu.

    ENDIF.

    wd_comp_controller->lv_win_item->close( ).

  ENDIF.


ENDMETHOD.

endclass.
 