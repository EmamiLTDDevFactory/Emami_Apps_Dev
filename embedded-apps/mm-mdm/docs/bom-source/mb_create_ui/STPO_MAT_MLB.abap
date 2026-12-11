*=====================================================================*
* Intf.: if_stpo_mat_mlb  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <STPO_MAT_MLB> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161732
*=====================================================================*
interface if_stpo_mat_mlb.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_add_matnr type string value `ADD_MATNR`.
  types:
    begin of Element_add_matnr,
      MATNR  type MATNR,
      MENGE  type KMPMG,
      MEINS  type STPO-MEINS,
      AUSCH  type KAUSF,
    end of Element_add_matnr,  "#EC NEEDED
    Elements_add_matnr type 
       standard table of Element_add_matnr
       with default key. "#EC NEEDED
  constants:
    wdctx_bom_items type string value `BOM_ITEMS`.
  types:
    begin of Element_bom_items,
      ICON  type STRING,
      TRANSID  type /INOWITS/MLB_ALL-TRANSID,
      POSNR  type /INOWITS/MLB_ALL-POSNR,
      POSTP  type /INOWITS/MLB_ALL-POSTP,
      IDNRK  type /INOWITS/MLB_ALL-IDNRK,
      KTEXT  type /INOWITS/MLB_ALL-KTEXT,
      MENGE  type /INOWITS/MLB_ALL-MENGE,
      MEINS  type /INOWITS/MLB_ALL-MEINS,
      STLKZ  type /INOWITS/MLB_ALL-STLKZ,
      UPSKZ  type /INOWITS/MLB_ALL-UPSKZ,
      DATUV  type /INOWITS/MLB_ALL-DATUV,
      DATUB  type /INOWITS/MLB_ALL-DATUB,
      DUMPS  type /INOWITS/MLB_ALL-DUMPS,
      SORTF  type /INOWITS/MLB_ALL-SORTF,
      IDENT  type /INOWITS/MLB_ALL-IDENT,
      AENRA  type /INOWITS/MLB_ALL-AENRA,
      ALPGR  type /INOWITS/MLB_ALL-ALPGR,
      FMENG  type /INOWITS/MLB_ALL-FMENG,
      LTXPO  type /INOWITS/MLB_ALL-LTXPO,
      DOKNR  type /INOWITS/MLB_ALL-DOKNR,
      DOKAR  type /INOWITS/MLB_ALL-DOKAR,
      DOKTL  type /INOWITS/MLB_ALL-DOKTL,
      DOKVR  type /INOWITS/MLB_ALL-DOKVR,
      OBTSP  type /INOWITS/MLB_ALL-OBTSP,
      OLD_COMP  type MATNR,
    end of Element_bom_items,  "#EC NEEDED
    Elements_bom_items type 
       standard table of Element_bom_items
       with default key. "#EC NEEDED
  constants:
    wdctx_bom_stack type string value `BOM_STACK`.
  types:
    begin of Element_bom_stack,
      MATNR  type MATNR,
    end of Element_bom_stack,  "#EC NEEDED
    Elements_bom_stack type 
       standard table of Element_bom_stack
       with default key. "#EC NEEDED
  constants:
    wdctx_file type string value `FILE`.
  types:
    begin of Element_file,
      FILE_NAME  type STRING,
      FILE_TYPE  type STRING,
      FILE_CONTENT  type XSTRING,
    end of Element_file,  "#EC NEEDED
    Elements_file type 
       standard table of Element_file
       with default key. "#EC NEEDED
  constants:
    wdctx_itm_txt type string value `ITM_TXT`.
  types:
    begin of Element_itm_txt,
      TEXT  type STRING,
    end of Element_itm_txt,  "#EC NEEDED
    Elements_itm_txt type 
       standard table of Element_itm_txt
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_road_map type string value `ROAD_MAP`.
  types:
    begin of Element_road_map,
      DESC  type STRING,
      ENABLE  type WDY_BOOLEAN,
      NAME  type STRING,
      TEXT_DIRECTION  type WDUI_TEXT_DIRECTION,
      TOOLTIP  type STRING,
      TYPE  type WDUI_ROAD_MAP_STEP_TYPE,
      VISIBLE  type WDY_BOOLEAN,
    end of Element_road_map,  "#EC NEEDED
    Elements_road_map type 
       standard table of Element_road_map
       with default key. "#EC NEEDED
  constants:
    wdctx_road_map_step type string value `ROAD_MAP_STEP`.
  types:
    begin of Element_road_map_step,
      STEP  type STRING,
    end of Element_road_map_step,  "#EC NEEDED
    Elements_road_map_step type 
       standard table of Element_road_map_step
       with default key. "#EC NEEDED
  constants:
    wdctx_show_item type string value `SHOW_ITEM`.
  types:
    begin of Element_show_item,
      TEXT  type STRING,
      SITEM  type STRING,
      GRAPH_VISIBLE  type WDY_BOOLEAN,
      TBL_VISIBLE  type WDY_BOOLEAN,
    end of Element_show_item,  "#EC NEEDED
    Elements_show_item type 
       standard table of Element_show_item
       with default key. "#EC NEEDED
  constants:
    wdctx_show_tbl type string value `SHOW_TBL`.
  types:
    begin of Element_show_tbl,
      TEXT  type STRING,
      ICON  type STRING,
      GRAPH_VISIBLE  type WDY_BOOLEAN,
      TBL_VISIBLE  type WDY_BOOLEAN,
      SITEM  type STRING,
    end of Element_show_tbl,  "#EC NEEDED
    Elements_show_tbl type 
       standard table of Element_show_tbl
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
    wdctx_stpu1 type string value `STPU1`.
  types:
    begin of Element_stpu1,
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
    end of Element_stpu1,  "#EC NEEDED
    Elements_stpu1 type 
       standard table of Element_stpu1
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
    wdctx_visi type string value `VISI`.
  types:
    begin of Element_visi,
      BOOL  type WDY_BOOLEAN,
      SUBITEM  type WDY_BOOLEAN,
    end of Element_visi,  "#EC NEEDED
    Elements_visi type 
       standard table of Element_visi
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
  constants:
    wdctx_visible_matnr type string value `VISIBLE_MATNR`.
  types:
    begin of Element_visible_matnr,
      ADD_MATNR  type WDUI_VISIBILITY,
      REMOVE_BUTTON  type WDUI_VISIBILITY,
    end of Element_visible_matnr,  "#EC NEEDED
    Elements_visible_matnr type 
       standard table of Element_visible_matnr
       with default key. "#EC NEEDED
  constants:
    wdctx_visi_icat_k type string value `VISI_ICAT_K`.
  types:
    begin of Element_visi_icat_k,
      VISI  type WDY_BOOLEAN,
    end of Element_visi_icat_k,  "#EC NEEDED
    Elements_visi_icat_k type 
       standard table of Element_visi_icat_k
       with default key. "#EC NEEDED
  constants:
    wdctx_visi_mlb_rm type string value `VISI_MLB_RM`.
  types:
    begin of Element_visi_mlb_rm,
      VISI  type BOOLEAN,
    end of Element_visi_mlb_rm,  "#EC NEEDED
    Elements_visi_mlb_rm type 
       standard table of Element_visi_mlb_rm
       with default key. "#EC NEEDED
  constants:
    wdctx_visi_upld type string value `VISI_UPLD`.
  types:
    begin of Element_visi_upld,
      VISI  type WDY_BOOLEAN,
    end of Element_visi_upld,  "#EC NEEDED
    Elements_visi_upld type 
       standard table of Element_visi_upld
       with default key. "#EC NEEDED
  methods ADD_MATNR
    importing
      FIRST_TIME  type Boolean optional
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods BOM_STACK_CHANGE
    importing
      IV_NEW_MATNR  type Matnr 
      IV_OLD_MATNR  type Matnr   ."#EC NEEDED
  methods COPY_DISP_TO_BUFFER  ."#EC NEEDED
  methods COPY_MLB_TO_STPO  ."#EC NEEDED
  methods CREATE_SUB_ITEM
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods DESCRIPTION
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods DESCRIPTION_ALL  ."#EC NEEDED
  methods DESC_OLD
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods DISP_CHILD_NODES
    importing
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods DISP_STACK  ."#EC NEEDED
  methods ITEM_DETAIL
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods MAKE_TABLE_EDITABLE  ."#EC NEEDED
  methods ON_ENTER
    importing
      GV_EVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods OPEN_CS03
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods READ_TOP_STACK
    exporting
      EV_MATNR  type Matnr  ."#EC NEEDED
  methods SAVE_IN_GT  ."#EC NEEDED
  methods STPO_ENTER  ."#EC NEEDED
  methods VALIDATE_ICAT_QTY  ."#EC NEEDED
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

  methods Get_add_component_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_add_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_create_child_bom_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_delete_line_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_download_excel_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_icat_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_icat_d_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_icat_k_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_icat_t_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_item_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_ok_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_on_desc_click_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_open_mm03_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_remove_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_roadmap_select_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_save_items_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_select_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_set_data_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_status_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_subitem_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_upload_excel_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_validate_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_delete_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_add_comp_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006nzkgrk1f2j7408lcyoxach>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <duplicate_alv>
**********
  methods  wd_cpifc_duplicate_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <duplicate_alv>
**********
  methods  wd_cpuse_duplicate_alv
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_PRE_INIT
    importing
      IV_MATNR  type Matnr optional
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONADD
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONADD_COMP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONADD_COMPONENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_CHILD_BOM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDELETE_LINE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDOWNLOAD_EXCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_D
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_K
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_T
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONON_DESC_CLICK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOPEN_MM03
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREMOVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONROADMAP_SELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE_ITEMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSTATUS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONUPLOAD_EXCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONVALIDATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_DELETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_to_confirmation_Plg  ."#EC NEEDED
  methods Fire_to_pre_init_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    GD_WINDOW  type Ref to if_Wd_Window.
  data: 
    GO_WINDOW  type Ref to if_Wd_Window.
  data: 
    GT_BOM  type /inowits/mlb_All_Tt.
  data: 
    GV_MATNR_TOP  type Matnr.
  data: 
    GV_VAL_ERR  type Boolean.
endinterface.
*=====================================================================*
* Class: CL_STPO_MAT_MLB_Ctr
* Purp.: definitions for application defined methods of controller
*        STPO_MAT_MLB (VIEW)
* UDate: 20261208 161732
*=====================================================================*
class CL_STPO_MAT_MLB_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_STPO_MAT_MLB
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
  methods ADD_MATNR
    importing
      FIRST_TIME  type Boolean optional
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods BOM_STACK_CHANGE
    importing
      IV_NEW_MATNR  type Matnr 
      IV_OLD_MATNR  type Matnr   ."#EC NEEDED
  methods COPY_DISP_TO_BUFFER  ."#EC NEEDED
  methods COPY_MLB_TO_STPO  ."#EC NEEDED
  methods CREATE_SUB_ITEM
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods DESCRIPTION
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods DESCRIPTION_ALL  ."#EC NEEDED
  methods DESC_OLD
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods DISP_CHILD_NODES
    importing
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods DISP_STACK  ."#EC NEEDED
  methods ITEM_DETAIL
    importing
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods MAKE_TABLE_EDITABLE  ."#EC NEEDED
  methods ON_ENTER
    importing
      GV_EVENT  type ref to Cl_Wd_Custom_Event optional  ."#EC NEEDED
  methods OPEN_CS03
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods READ_TOP_STACK
    exporting
      EV_MATNR  type Matnr  ."#EC NEEDED
  methods SAVE_IN_GT  ."#EC NEEDED
  methods STPO_ENTER  ."#EC NEEDED
  methods VALIDATE_ICAT_QTY  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFROM_PRE_INIT
    importing
      IV_MATNR  type Matnr optional
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_SEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONADD
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONADD_COMP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONADD_COMPONENT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_CHILD_BOM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDELETE_LINE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDOWNLOAD_EXCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_D
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_K
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONICAT_T
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONON_DESC_CLICK
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONOPEN_MM03
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREMOVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONROADMAP_SELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE_ITEMS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSTATUS
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSUBITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONUPLOAD_EXCEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONVALIDATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_DELETE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_STPO_MAT_MLB,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_STPO_MAT_MLB_Ctr 
* Purp.: explicit definitions derived from application coding
*        <STPO_MAT_MLB> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161733
*=====================================================================*
class CL_STPO_MAT_MLB_Ctr implementation.
 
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

METHOD wddobeforeaction .

  DATA lo_api_controller TYPE REF TO if_wd_view_controller.
  DATA lo_action         TYPE REF TO if_wd_action.

  DATA lv_matnr TYPE matnr.
  DATA lv_err TYPE boolean.

  lo_api_controller = wd_this->wd_get_api( ).
  lo_action = lo_api_controller->get_current_action( ).

  IF lo_action IS BOUND.

    IF lo_action->name EQ 'ON_DESC_CLICK'
      OR lo_action->name EQ 'ROADMAP_SELECT' "Added on 30/Sep/15.
*      OR lo_action->name EQ 'ITEM' "Added on 07/Oct/15.
      OR lo_action->name EQ 'STATUS'. "Added on 07/Dec/15.

      wd_comp_controller->validate_mlb( IMPORTING ev_error = lv_err ).

      IF lv_err IS NOT INITIAL.
        exit.
      ENDIF.

      wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
      wd_comp_controller->copy_disp_to_buffer( EXPORTING iv_matnr = lv_matnr ).
*      ENDIF.

    ENDIF.
  ENDIF.
ENDMETHOD.

method WDDOEXIT . "#EC NEEDED
endmethod.

METHOD wddoinit .

  DATA: lv_matnr TYPE matnr.
  DATA: lo_nd_mast TYPE REF TO if_wd_context_node.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_nd_mast->get_attribute(
  EXPORTING
    name = 'MATNR'
    IMPORTING
      VALUE = lv_matnr ).

  wd_this->make_table_editable( ).


  "Added by ABhi on 5/Oct/15.
  wd_this->add_matnr(
  iv_matnr =          Lv_matnr                " matnr
  first_time =         abap_true               " boolean
  ).
  "End

  wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
*  wd_this->disp_child_nodes( lv_matnr ).

"new


ENDMETHOD.

METHOD wddomodifyview.

  IF first_time EQ abap_true.

    wd_comp_controller->gs_view_readonly-view = 'STPO_MAT_MLB'.
    wd_comp_controller->gs_view_readonly-view_ref = view.
    APPEND wd_comp_controller->gs_view_readonly TO
    wd_comp_controller->gt_view_readonly.

  ENDIF.

  DATA ln_visi TYPE REF TO if_wd_context_node.
  DATA le_visi TYPE REF TO if_wd_context_element.
  DATA ls_visi TYPE wd_this->element_visi.
  DATA lv_bool TYPE wd_this->element_visi-bool.

  DATA ln_visi_upld TYPE REF TO if_wd_context_node.

  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).

  le_visi = ln_visi->get_element( ).

  IF ls_visi-bool EQ first_time.

*    le_visi->set_attribute(
*      name =  `BOOL`
*      value = abap_true ).

  ELSE.

    le_visi->set_attribute(
      name =  `BOOL`
      value = abap_false ).

  ENDIF.


  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
  le_stpo_in = ln_stpo_in->get_element( ).

**************************************commented to test------------------------*
  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).
*-------------------------------------------------------------------------
  "Added by Abhi on 15/Oct/15.
  LOOP AT lt_stpo INTO ls_stpo WHERE postp IS NOT INITIAL.
    le_stpo = ln_stpo->get_element( sy-tabix ).
    "Added by Abhi on 15/Oct/15.
    IF ls_stpo-postp = 'T' OR ls_stpo-postp = 't'.
      le_stpo->set_attribute( EXPORTING name = 'IDNRK' value = '').
      le_stpo->set_attribute_property( EXPORTING attribute_name = 'IDNRK'
        property = '3' value = abap_true ).
    ENDIF.
    "End
  ENDLOOP.
  CLEAR: ls_stpo,le_stpo.
  "End
  le_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).

  IF wd_comp_controller->gv_flag EQ ' '.

    LOOP AT lt_stpo
      INTO ls_stpo.

      le_stpo = ln_stpo->get_element( sy-tabix ).


      le_stpo->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo ).

      IF ls_stpo-postp IS NOT INITIAL .

        le_stpo->set_attribute(
        EXPORTING
          name = 'ITEM_READ'
          value = abap_true ).

      ENDIF.

      IF ls_stpo-upskz EQ 'X'.

        le_stpo->set_attribute(
        EXPORTING
          name = 'READ_QTY'
          value = abap_true ).

      ELSE.

        le_stpo->set_attribute(
        EXPORTING
          name = 'READ_QTY'
          value = abap_false ).

      ENDIF.
    ENDLOOP.

  ENDIF.

***************************** Rules Engine *********************************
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

  IF first_time EQ abap_true.

    DATA lo_nd_mast TYPE REF TO if_wd_context_node.

    DATA lo_el_mast TYPE REF TO if_wd_context_element.
    DATA ls_mast TYPE wd_this->element_mast.

    ln_visi_upld = wd_context->get_child_node( name = wd_this->wdctx_visi_upld ).

    lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

    lo_el_mast = lo_nd_mast->get_element( ).

    lo_el_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).



    IF ls_mast-transid IS NOT INITIAL.

      wd_this->add_matnr(
      EXPORTING "iv_matnr = wd_comp_controller->gv_matnr_top
        first_time = 'X' ).

*      wd_this->disp_child_nodes( iv_matnr = ls_mast-matnr ).
      "Added by Abhi on 18/Nov/15.
      ln_visi_upld->set_attribute( EXPORTING name = 'VISI' value = abap_false ).
    ELSE.
      ln_visi_upld->set_attribute( EXPORTING name = 'VISI' value = abap_true ).
    ENDIF.
    "End



  ENDIF.

*  wd_comp_controller->set_status( ).
*  wd_comp_controller->validate( IMPORTING ev_error = wd_this->gv_val_err ).
*
*  IF wd_this->gv_val_err IS INITIAL.
*    wd_comp_controller->copy_disp_to_buffer( ).
*  ENDIF.

  wd_this->stpo_enter( ).


ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD add_matnr .
 DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.
  DATA ls_stpo_temp TYPE wd_this->element_stpo.

  DATA ls_bom_temp TYPE /inowits/mb_head.

  DATA lo_nd_road_map TYPE REF TO if_wd_context_node.
  DATA lt_road_map TYPE wd_this->elements_road_map.
  DATA ls_road_map TYPE wd_this->element_road_map.
  DATA lv_maktx TYPE maktx.
  DATA LV_MATNR_TRUN TYPE STRING.

  DATA: ls_bom_item TYPE /inowits/mlb_search_res_st.
  lo_nd_road_map = wd_context->get_child_node(
  name = wd_this->wdctx_road_map ).


  lo_nd_bom_stack = wd_context->get_child_node(
    name = wd_this->wdctx_bom_stack ).

  CALL METHOD lo_nd_bom_stack->get_static_attributes_table
    IMPORTING
      table = lt_bom_stack.

  IF iv_matnr IS NOT INITIAL.
    ls_bom_stack-matnr = iv_matnr.
    APPEND ls_bom_stack TO lt_bom_stack.
  ENDIF.

  DELETE ADJACENT DUPLICATES FROM lt_bom_stack.

  lo_nd_bom_stack->bind_table(
  new_items = lt_bom_stack
  set_initial_elements = abap_true ).
  "Get


  DATA lo_nd_bom_header TYPE REF TO if_wd_context_node.

  DATA lo_el_bom_header TYPE REF TO if_wd_context_element.
  DATA ls_bom_header TYPE wd_this->element_mast.

  lo_nd_bom_header = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_el_bom_header = lo_nd_bom_header->get_element( ).

*     get all declared attributes
  lo_el_bom_header->get_static_attributes(
    IMPORTING
      static_attributes = ls_bom_header ).

  IF first_time IS NOT INITIAL.
    SELECT SINGLE maktx
    FROM makt
    INTO lv_maktx
    WHERE matnr = ls_bom_header-matnr.

MOVE ls_bom_header-matnr TO LV_MATNR_TRUN.
*SHIFT LV_MATNR_TRUN LEFT DELETING LEADING '0'.
    ls_road_map-desc = LV_MATNR_TRUN.
    ls_road_map-enable = abap_true.
    ls_road_map-name = lv_maktx(15).
    ls_road_map-text_direction = 'inherit'.
    ls_road_map-tooltip = lv_maktx.
    ls_road_map-type = 'STANDARD'.
    ls_road_map-visible = abap_true.

    APPEND ls_road_map TO lt_road_map.
  ELSE.

    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

    DATA lt_stpo TYPE wd_this->elements_stpo.
    DATA ls_stpo TYPE wd_this->element_stpo.

    lo_nd_stpo = wd_context->get_child_node(
    name = wd_this->wdctx_stpo ).

    lo_nd_stpo->get_static_attributes_table(
    IMPORTING table = lt_stpo ).

    DELETE lt_stpo WHERE idnrk IS INITIAL.

    LOOP AT lt_bom_stack INTO ls_bom_stack.
      IF sy-tabix EQ 1.
        SELECT SINGLE maktx
          FROM makt
          INTO ls_stpo-ktext
          WHERE matnr = ls_bom_stack-matnr.
      ENDIF.

      READ TABLE lt_stpo
      INTO ls_stpo
      WITH KEY idnrk = ls_bom_stack-matnr.
      IF sy-subrc EQ 4.
        READ TABLE wd_comp_controller->gt_stpo_item
        INTO ls_stpo_temp WITH KEY
        idnrk = ls_bom_stack-matnr.
        IF sy-subrc EQ 0.
          ls_stpo-ktext = ls_stpo_temp-ktext.
        ENDIF.
      ENDIF.
      MOVE ls_bom_stack-matnr TO LV_MATNR_TRUN.
*      SHIFT LV_MATNR_TRUN LEFT DELETING LEADING '0'.
      ls_road_map-desc = LV_MATNR_TRUN.
      ls_road_map-enable = abap_true.
      ls_road_map-name = ls_stpo-ktext(15).
      ls_road_map-text_direction = 'inherit'.
      ls_road_map-tooltip = ls_stpo-ktext.
      ls_road_map-type = 'STANDARD'.
      ls_road_map-visible = abap_true.
      APPEND ls_road_map TO lt_road_map.
      CLEAR ls_stpo.
    ENDLOOP.
  ENDIF.
  lo_nd_road_map->bind_table(
    new_items = lt_road_map
    set_initial_elements = abap_true ).

ENDMETHOD.

method BOM_STACK_CHANGE .
     DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

     DATA lt_bom_stack TYPE wd_this->elements_bom_stack.

     FIELD-SYMBOLS <fs_stk> TYPE wd_this->element_bom_stack.
     lo_nd_bom_stack = wd_context->get_child_node(
     name = wd_this->wdctx_bom_stack ).

     lo_nd_bom_stack->get_static_attributes_table(
     IMPORTING table = lt_bom_stack ).

     READ TABLE lt_bom_stack ASSIGNING <fs_stk>
     WITH KEY matnr = iv_old_matnr.
     IF <fs_stk> IS ASSIGNED.
       <fs_stk>-matnr = iv_new_matnr.
     ENDIF.

     lo_nd_bom_stack->bind_table( EXPORTING new_items = lt_bom_stack ).
     wd_this->add_matnr( ).
endmethod.

method COPY_DISP_TO_BUFFER . "#EC NEEDED
*  DATA: ln_stpo TYPE REF TO if_wd_context_node,
*        lt_stpo TYPE wd_this->elements_stpo,
*        ls_stpo TYPE wd_this->element_stpo.
*
*  DATA ls_bom_ztable TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*  ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
**    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
*  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
*  DELETE lt_stpo WHERE idnrk IS INITIAL.
*
*  LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_ztable.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_bom_ztable-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
*
*  ln_stpo->bind_table( EXPORTING new_items = lt_stpo ).
endmethod.

method COPY_MLB_TO_STPO . "#EC NEEDED
*    DATA: ln_stpo TYPE REF TO if_wd_context_node,
*        lt_stpo TYPE wd_this->elements_stpo,
*        ls_stpo TYPE wd_this->element_stpo.
*
*  DATA ls_bom_ztable TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*  ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
**    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
*  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
**  wd_comp_controller->copy_disp_to_buffer( ).
*
*  LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_ztable.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_bom_ztable-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_bom_ztable TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
*
**    DELETE lt_stpo WHERE postp IS INITIAL AND idnrk IS INITIAL AND ktext IS INITIAL. "Temp
*
*  ln_stpo->bind_table( EXPORTING new_items = lt_stpo ).
endmethod.

method CREATE_SUB_ITEM .
*  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*
*  DATA lt_stpo TYPE wd_this->elements_stpo.
*  DATA ls_stpo TYPE wd_this->element_stpo.
*
*    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*
*    DATA lt_stpo TYPE wd_this->elements_
*    DATA ls_stpo TYPE wd_this->element_stpo.
*
*    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
*  DATA ls_bom_item_temp TYPE LINE OF /inowits/mlb_all_tt.
*  DATA : lv_last_ind TYPE int4.
*
*  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
*  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
*  DESCRIBE TABLE lt_stpo LINES lv_last_ind.
*
*  READ TABLE lt_stpo INTO ls_stpo
*  INDEX lv_last_ind.
*
*  IF sy-subrc eq 0.
*    LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_item_temp
*      WHERE head_id = ls_stpo-matnr.
*      READ TABLE wd_comp_controller->gt_stpo_item INTO ls_stpo
*      WITH KEY idnrk = ls_bom_item_temp-idnrk.
*      IF sy-subrc eq 0.
*        append ls_stpo to lt_stpo.
*      ENDIF.
*    ENDLOOP.
*  ENDIF.
*
*      lo_nd_stpo->bind_table(
*    new_items = lt_stpo
*    set_initial_elements = abap_true ).

  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.

    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

    DATA lt_stpo TYPE wd_this->elements_stpo.
    DATA ls_stpo TYPE wd_this->element_stpo.

    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  DATA ls_bom_item_temp TYPE /inowits/mb_head.
  DATA : lv_last_ind TYPE int4.

  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).

  lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).

  DESCRIBE TABLE lt_stpo LINES lv_last_ind.

  READ TABLE lt_bom_stack INTO ls_bom_stack
  INDEX lv_last_ind.

  IF sy-subrc eq 0.
    LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_item_temp
      WHERE head_id = ls_bom_stack-matnr.
      MOVE-CORRESPONDING ls_bom_item_temp to ls_stpo.
      append ls_stpo to lt_stpo.
    ENDLOOP.
  ENDIF.

      lo_nd_stpo->bind_table(
    new_items = lt_stpo
    set_initial_elements = abap_true ).


endmethod.

method DESCRIPTION .

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.

  DATA lv_postp TYPE       postp.
  DATA lv_maktx TYPE       string.

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).

  IF zwdevent IS NOT INITIAL.

    le_stpo = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  ELSE.

    le_stpo = ln_stpo->get_element( ).

  ENDIF.


  IF le_stpo IS NOT INITIAL.

    le_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

    IF ls_stpo-idnrk IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpo-idnrk
        IMPORTING
          output = ls_stpo-idnrk.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
       WHERE matnr EQ ls_stpo-idnrk
         AND spras EQ 'EN'.

        "Added by Abhi on 14/oct/15
        SELECT matnr
          FROM mast
          APPENDING TABLE wd_comp_controller->gt_matnr
          WHERE matnr = ls_stpo-idnrk.
          "End.

      IF lv_maktx IS NOT INITIAL.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'KTEXT'
            value = lv_maktx ).

        "Added by Abhi on 6/Oct/15.
        DATA lv_postp_temp TYPE postp.
        le_stpo->get_attribute(
        EXPORTING
          name = 'POSTP'
          IMPORTING
            VALUE = lv_postp_temp ).

        IF lv_postp_temp IS INITIAL.
          le_stpo->Set_attribute(
        EXPORTING
          name = 'POSTP'
            VALUE = 'L' ).
        ENDIF.
        "End

      ELSE.

*       report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please provide the correct component'
*            element        = le_stpo
*            attribute_name = 'IDNRK'.

      ENDIF.

    ENDIF.

    IF ls_stpo-postp IS NOT INITIAL.

      SELECT SINGLE postp
        FROM t418
        INTO lv_postp
       WHERE postp EQ ls_stpo-postp.

      IF lv_postp IS INITIAL.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please porvide the correct Item category'
            element        = le_stpo
            attribute_name = 'POSTP'.

*      ELSE.
*
*        le_stpo->set_attribute(
*          EXPORTING
*            name  = 'ITEM_READ'
*            value = abap_true ).

      ENDIF.

    ENDIF.

*  ELSE.
***     get message manager
**    DATA lo_api_controller     TYPE REF TO if_wd_controller.
**    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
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
*        message_text = 'No Records to delete'.

  ENDIF.
endmethod.

METHOD description_all .

  DATA ln_stpo  TYPE REF TO if_wd_context_node.
  DATA le_stpo  TYPE REF TO if_wd_context_element.
  DATA lt_stpo  TYPE        wd_this->elements_stpo.
  DATA lt_stpo1 TYPE        wd_this->elements_stpo.
  DATA ls_stpo  TYPE        wd_this->element_stpo.

  DATA lv_postp TYPE       postp.
  DATA lv_maktx TYPE       string.

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).

**  IF zwdevent IS NOT INITIAL.
**
**    le_stpo = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**
**  ELSE.
**
  le_stpo = ln_stpo->get_element( ).
**
**  ENDIF.

  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

*    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*    DATA lo_el_stpo TYPE REF TO if_wd_context_element.
*    DATA ls_stpo TYPE wd_this->element_stpo.
*
**   navigate from <CONTEXT> to <STPO> via lead selection
*    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
**   @TODO handle non existant child
**   IF lo_nd_stpo IS INITIAL.
**   ENDIF.
*
**   get element via lead selection
*    lo_el_stpo = lo_nd_stpo->get_element( ).
**   alternative access  via index
**   lo_el_stpo = lo_nd_stpo->get_element( index = 1 ).
**   @TODO handle not set lead selection
*    IF lo_el_stpo IS INITIAL.
*    ENDIF.
*
**   get all declared attributes



**  IF le_stpo IS NOT INITIAL.
**
**    le_stpo->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_stpo ).

  LOOP AT lt_stpo INTO ls_stpo WHERE idnrk IS NOT INITIAL.

    le_stpo = ln_stpo->get_element( index = sy-tabix ).

    IF ls_stpo-idnrk IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpo-idnrk
        IMPORTING
          output = ls_stpo-idnrk.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
       WHERE matnr EQ ls_stpo-idnrk
         AND spras EQ 'EN'.

      "Added by Abhi on 14/oct/15
      SELECT matnr
        FROM mast
        APPENDING TABLE wd_comp_controller->gt_matnr
        WHERE matnr = ls_stpo-idnrk.
      "End.

      IF lv_maktx IS NOT INITIAL.

**        le_stpo->set_attribute(
**          EXPORTING
**            name  = 'KTEXT'
**            value = lv_maktx ).

        ls_stpo-ktext = lv_maktx.

        "Added by Abhi on 6/Oct/15.
        DATA lv_postp_temp TYPE postp.
***        le_stpo->get_attribute(
***        EXPORTING
***          name = 'POSTP'
***          IMPORTING
***            value = lv_postp_temp ).

        lv_postp_temp = ls_stpo-postp.

**        IF lv_postp_temp IS INITIAL.
**          le_stpo->set_attribute(
**        EXPORTING
**          name = 'POSTP'
**            value = 'L' ).
**        ENDIF.

        ls_stpo-postp = 'L'.

        "End

      ELSE.

*       report message
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Please provide the correct component'
*            element        = le_stpo
*            attribute_name = 'IDNRK'.

      ENDIF.

    ENDIF.

    IF ls_stpo-postp IS NOT INITIAL.

      SELECT SINGLE postp
        FROM t418
        INTO lv_postp
       WHERE postp EQ ls_stpo-postp.

      IF lv_postp IS INITIAL.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please porvide the correct Item category'
            element        = le_stpo
            attribute_name = 'POSTP'.

      ELSE.
*
*        le_stpo->set_attribute(
*          EXPORTING
*            name  = 'ITEM_READ'
*            value = abap_true ).
        ls_stpo-item_read = abap_true.

      ENDIF.

    ENDIF.

*  ELSE.
***     get message manager
**    DATA lo_api_controller     TYPE REF TO if_wd_controller.
**    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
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
*        message_text = 'No Records to delete'.

**  ENDIF.


    MODIFY lt_stpo FROM ls_stpo.
    le_stpo->set_static_attributes(
           static_attributes = ls_stpo ).
    CLEAR ls_stpo.



  ENDLOOP.

*  ln_stpo->bind_table( new_items = lt_stpo set_initial_elements = abap_true ).

ENDMETHOD.

method DESC_OLD .

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.

  DATA lv_postp TYPE       postp.
  DATA lv_maktx TYPE       string.

*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).

  IF zwdevent IS NOT INITIAL.

    le_stpo = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  ELSE.

    le_stpo = ln_stpo->get_element( ).

  ENDIF.


  IF le_stpo IS NOT INITIAL.

    le_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

    IF ls_stpo-idnrk IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpo-idnrk
        IMPORTING
          output = ls_stpo-idnrk.

      SELECT SINGLE maktx
        FROM makt
        INTO lv_maktx
       WHERE matnr EQ ls_stpo-idnrk
         AND spras EQ 'EN'.

      IF lv_maktx IS NOT INITIAL.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'KTEXT'
            value = lv_maktx ).

        "Added by Abhi on 6/Oct/15.
        DATA lv_postp_temp TYPE postp.
        le_stpo->get_attribute(
        EXPORTING
          name = 'POSTP'
          IMPORTING
            VALUE = lv_postp_temp ).

        IF lv_postp_temp IS INITIAL.
          le_stpo->Set_attribute(
        EXPORTING
          name = 'POSTP'
            VALUE = 'L' ).
        ENDIF.
        "End

      ELSE.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please provide the correct component'
            element        = le_stpo
            attribute_name = 'IDNRK'.

      ENDIF.

    ENDIF.

    IF ls_stpo-postp IS NOT INITIAL.

      SELECT SINGLE postp
        FROM t418
        INTO lv_postp
       WHERE postp EQ ls_stpo-postp.

      IF lv_postp IS INITIAL.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please porvide the correct Item category'
            element        = le_stpo
            attribute_name = 'POSTP'.

      ENDIF.

    ENDIF.

  ENDIF.
endmethod.

METHOD disp_child_nodes .
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

*  DATA lt_bom_items TYPE wd_this->elements_bom_items.
*  DATA ls_bom_items TYPE wd_this->element_bom_items.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  FIELD-SYMBOLS <fs_stpo> TYPE wd_this->element_stpo.


  DATA: lv_item_id TYPE int4.
  DATA: lv_count   TYPE int4.
  DATA: lv_posnr   TYPE posnr.

  DATA ls_bom_items_temp TYPE /inowits/mb_head.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).


  LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_items_temp
    WHERE head_id = iv_matnr.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = ls_bom_items_temp-idnrk
      IMPORTING
        output = ls_bom_items_temp-idnrk.

    READ TABLE wd_comp_controller->gt_stpo_item INTO ls_stpo
      WITH KEY idnrk = ls_bom_items_temp-idnrk
      posnr = ls_bom_items_temp-posnr ktext = ls_bom_items_temp-potx1 "Added on 19/Oct/15.
      postp = ls_bom_items_temp-postp. "Added on 2/Nov/15.
    IF sy-subrc EQ 0.
      APPEND ls_stpo TO lt_stpo.
    ENDIF.
  ENDLOOP.
*  ENDLOOP.


  "    CLEAR lt_bom_items.
  DESCRIBE TABLE lt_stpo LINES lv_count.

*    lv_count = lv_count - 1.

  DO 8 TIMES.

    CLEAR ls_stpo.

    ADD 1 TO lv_count.

    lv_posnr = lv_count * 10.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_posnr
      IMPORTING
        output = ls_stpo-posnr.

    MOVE 'L' TO ls_stpo-postp.

    APPEND ls_stpo TO lt_stpo.

  ENDDO.

*  LOOP AT lt_bom_items ASSIGNING <fs_bom_items>.
*    SHIFT <fs_bom_items>-idnrk LEFT DELETING LEADING '0'.
*  ENDLOOP.

  lo_nd_stpo->bind_table(
  EXPORTING new_items = lt_stpo ).

  wd_comp_controller->set_status( ).

ENDMETHOD.

method DISP_STACK .
    DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

    DATA lt_bom_stack TYPE wd_this->elements_bom_stack.

    lo_nd_bom_stack = wd_context->get_child_node(
    name = wd_this->wdctx_bom_stack ).

    lo_nd_bom_stack->get_static_attributes_table(
    IMPORTING table = lt_bom_stack ).

    lo_nd_bom_stack->bind_table(
    new_items = lt_bom_stack
    set_initial_elements = abap_true ).

endmethod.

method ITEM_DETAIL .

  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
  DATA le_show_tbl TYPE REF TO if_wd_context_element.
  DATA ls_show_tbl TYPE        wd_this->element_show_tbl.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

  DATA ln_visi TYPE REF TO if_wd_context_node.
  DATA le_visi TYPE REF TO if_wd_context_element.
  DATA ls_visi TYPE wd_this->element_visi.
  DATA lv_bool TYPE wd_this->element_visi-bool.

  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
  le_visi = ln_visi->get_element( ).

  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
  le_show_tbl = ln_show_tbl->get_element( ).

  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
  le_stpo_in = ln_stpo_in->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA ln_stpu TYPE REF TO if_wd_context_node.
  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE wd_this->element_stpu.
  DATA lt_stpu TYPE wd_this->elements_stpu.
  DATA lt_stpu1 TYPE wd_this->elements_stpu.

  DATA ln_itm_txt TYPE REF TO if_wd_context_node.
  DATA le_itm_txt TYPE REF TO if_wd_context_element.
  DATA ls_itm_txt TYPE wd_this->element_itm_txt.

  DATA ls_st_stpu TYPE    /inowits/mb_stpu_st.

  DATA lv_text TYPE string.

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  ln_itm_txt = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
  le_itm_txt = ln_itm_txt->get_element( ).

  le_stpu = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).
  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

  le_stpo_in = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  le_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).

  LOOP AT lt_stpo INTO ls_stpo.

    le_stpo->get_static_attributes(
    IMPORTING
      static_attributes = ls_stpo ).
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = ls_stpo-idnrk
      IMPORTING
        output = ls_stpo-idnrk.

    CONCATENATE 'The selected item : ' ls_stpo-posnr 'for the component is : '
     ls_stpo-idnrk '( Item category is' ls_stpo-postp ')' INTO lv_text SEPARATED BY space.

    le_itm_txt->set_attribute( EXPORTING name = 'TEXT' value = lv_text ).

  ENDLOOP.

  ln_stpo_in->bind_structure( ls_stpo_in ).

  DATA lv_lines TYPE i.
  DATA lv_item1 TYPE numc4.

  FREE lt_stpu1.

  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.

  LOOP AT lt_stpu INTO ls_stpu WHERE upmng NE '0.000'.

    READ TABLE lt_stpu1 TRANSPORTING NO FIELDS
    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.

    IF sy-subrc NE 0.
      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
    ELSE.

      MOVE-CORRESPONDING ls_stpu TO ls_st_stpu.

      MODIFY wd_comp_controller->lt_stpu FROM ls_st_stpu
      TRANSPORTING uposz upmng ebort uptxt item
      WHERE item = ls_st_stpu-item AND uposz = ls_st_stpu-uposz.

    ENDIF.

  ENDLOOP.

  FREE lt_stpu.

  MOVE wd_comp_controller->lt_stpu TO lt_stpu.

  DELETE lt_stpu WHERE item NE ls_stpo_in-posnr.

  DESCRIBE TABLE lt_stpu LINES lv_lines.

  CLEAR ls_stpu.

  DO 10 TIMES.

    lv_item1 = lv_item1 + 1.

    IF lv_lines LT sy-index.

      ls_stpu-uposz = lv_item1.
      ls_stpu-item  = ls_stpo_in-posnr.

      APPEND ls_stpu TO lt_stpu.

      CLEAR ls_stpu.

    ENDIF.

  ENDDO.

  ln_stpu->bind_table( new_items =  lt_stpu
   set_initial_elements = abap_true ).

  CLEAR lt_stpu1.

  le_show_tbl->get_static_attributes( IMPORTING  static_attributes = ls_show_tbl ).

  IF ls_show_tbl-graph_visible = 'X'.
    ls_show_tbl-tbl_visible = 'X'.
    ls_show_tbl-graph_visible = ''.
    ls_show_tbl-text = 'Show Item'.
    ls_show_tbl-icon = 'ICON_DETAIL'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).
*       value = abap_false ).

  ELSEIF ls_show_tbl-tbl_visible = 'X'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).
*       value = abap_true ).

    ls_show_tbl-graph_visible = 'X'.
    ls_show_tbl-tbl_visible = ''.
    ls_show_tbl-text = 'Hide Item'.
    ls_show_tbl-icon = 'ICON_DETAIL'.

  ENDIF.

  le_show_tbl->set_static_attributes( static_attributes = ls_show_tbl ).
*
*  le_stpu = ln_stpu->get_lead_selection( ).
*
*  CALL METHOD ln_stpu->get_selected_elements( ).

*  LOOP AT lt_stpo INTO ls_stpo.
*
*    le_stpo = ln_stpo->get_element( index = -1 ).
*    le_stpo   = ln_stpo->get_lead_selection( ).
*
*    CALL METHOD le_stpo->get_static_attributes
*      IMPORTING
*        static_attributes = ls_stpo.

*    le_stpo_in = ln_stpo_in->get_lead_selection( ).
*
*    CALL METHOD ln_stpo_in->get_selected_elements( ).

*    MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
*    MOVE ls_stpo-posnr TO ls_stpo-item.


*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).

*  CLEAR:lt_stpu1.
*  LOOP AT lt_stpu INTO ls_stpu.
*
*    DO 1 TIMES.
*
*      MOVE ls_stpo_in-posnr TO ls_stpu-item.
*
*      IF ls_stpu-item = ls_stpo_in-posnr.
*
*        MOVE ls_stpu-uposz TO ls_stpu-uposz.
*
*        APPEND ls_stpu TO lt_stpu1.
*
*        CLEAR ls_stpu.
*
*      ELSE.
*
*        DO 1 TIMES.
*
*          DATA lv_item1 TYPE numc4.
*
*          lv_item1 = lv_item1 + 1.
*
*          ls_stpu-uposz = lv_item1.
*
*          APPEND ls_stpu TO lt_stpu1.
*
*        ENDDO.
*
*        ln_stpu->invalidate( ).
*
*      ENDIF.
*
*    ENDDO.
*
*  ENDLOOP.

*
*  DELETE lt_stpu1 WHERE item = '000000'.
*
*  DELETE lt_stpu WHERE item = '000000'.

endmethod.

METHOD make_table_editable .
*  if wd_comp_controller->gv_app ne 'MLD'.
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
  DATA lv_posnr TYPE sposn.
  DATA lt_bom_items TYPE wd_this->elements_bom_items.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  lo_nd_bom_items = wd_context->get_child_node(
  name = wd_this->wdctx_bom_items ).

  DO 10 TIMES.
    CLEAR ls_bom_items.
*    lv_posnr = sy-tabix * 10.
    lv_posnr = sy-index * 10.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_posnr
      IMPORTING
        output = ls_bom_items-posnr.

    MOVE 'L' TO ls_bom_items-postp.
    APPEND ls_bom_items TO lt_bom_items.
  ENDDO.

  lo_nd_bom_items->bind_table(
  new_items = lt_bom_items
  set_initial_elements = abap_true ).

*ENDIF.

ENDMETHOD.

METHOD on_enter .
  DATA ln_show_tbl  TYPE REF TO if_wd_context_node.
  DATA le_show_tbl  TYPE REF TO if_wd_context_element.
  DATA ls_show_tbl  TYPE        wd_this->element_show_tbl.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.

  DATA ln_stpo      TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA ls_stpo1     TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.
*  DATA lt_stpo1     TYPE        wd_this->elements_stpo_in.

  DATA ln_stpo_in   TYPE REF TO if_wd_context_node.
  DATA le_stpo_in   TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in   TYPE        wd_this->element_stpo_in.
  DATA ls_stpo_in1  TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in   TYPE        wd_this->elements_stpo_in.

  DATA ln_visi      TYPE REF TO if_wd_context_node.
  DATA le_visi      TYPE REF TO if_wd_context_element.
  DATA ls_visi      TYPE        wd_this->element_visi.
  DATA lv_bool      TYPE        wd_this->element_visi-bool.

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.
  DATA lt_stpu1     TYPE        wd_this->elements_stpu.

  DATA ls_st_stpu   TYPE        /inowits/mb_stpu_st.

  DATA ln_itm_txt   TYPE REF TO if_wd_context_node.
  DATA le_itm_txt   TYPE REF TO if_wd_context_element.
  DATA ls_itm_txt   TYPE        wd_this->element_itm_txt.

  DATA lv_text      TYPE string.
  DATA lv_lines     TYPE i.
  DATA lv_item1     TYPE numc4.

  DATA lv_matnr TYPE matnr.
*        get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  "Added by Abhi on 29/Oct/15.

  DATA: lr_element TYPE REF TO if_wd_context_element,
*       ls_sel_bom TYPE wd_this->element_bom_items.
        ls_sel_bom TYPE wd_this->element_stpo.

  DATA: lv_open_poput TYPE boolean VALUE 'X'.

  ln_stpo     = wd_context->get_child_node( name = 'STPO' ) .

  lr_element = gv_event->get_context_element( 'CONTEXT_ELEMENT' ).
  IF lr_element IS INITIAL.
    lr_element = ln_stpo->get_element( ).
  ENDIF.

  IF lr_element IS NOT INITIAL.
    lr_element->get_static_attributes(
    IMPORTING static_attributes = ls_sel_bom ).
  ENDIF.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_visi     = wd_context->get_child_node( name = 'VISI' ).
  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
  ln_mast     = wd_context->get_child_node( name = 'MAST' ) .
  ln_stpo_in  = wd_context->get_child_node( name = 'STPO_IN' ) .
  ln_stpu     = wd_context->get_child_node( name = 'STPU' ).
  ln_itm_txt  = wd_context->get_child_node( name = 'ITM_TXT' ).

  le_stpo_in  = gv_event->get_context_element( 'CONTEXT_ELEMENT' ).
  le_stpu     = gv_event->get_context_element( 'CONTEXT_ELEMENT' ).
  le_stpo     = gv_event->get_context_element( 'CONTEXT_ELEMENT' ).

  le_visi     = ln_visi->get_element( ).
  le_show_tbl = ln_show_tbl->get_element( ).
  le_stpo     = ln_stpo->get_element( ).
  le_mast     = ln_mast->get_element( ).
  le_itm_txt  = ln_itm_txt->get_element( ).
*  le_stpo_in  = ln_stpo_in->get_element( ).

  ln_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).

  "Added by Abhi on 15/Oct/15.
  LOOP AT lt_stpo INTO ls_stpo WHERE postp IS NOT INITIAL.

    IF ls_stpo-ktext IS INITIAL.
      le_stpo = ln_stpo->get_element( sy-tabix ).
      "Added by Abhi on 15/Oct/15.



      IF ls_stpo-postp = 'T' OR ls_stpo-postp = 't'.
        le_stpo->set_attribute( EXPORTING name = 'IDNRK' value = '').
        le_stpo->set_attribute_property( EXPORTING attribute_name = 'IDNRK'
          property = '3' value = abap_true ).
      ENDIF.
    ENDIF.
    "End
  ENDLOOP.
  CLEAR: ls_stpo.
  "End

  IF lr_element IS NOT INITIAL.
    lr_element->get_static_attributes( IMPORTING static_attributes = ls_stpo ).

    IF ls_stpo-postp = 'D' OR ls_stpo-postp = 'T'
      OR ls_stpo-postp = 'K'.
      IF ls_stpo-postp = 'K'.
        DATA lv_kzkfg TYPE kzkfg.
        SELECT SINGLE kzkfg
          INTO lv_kzkfg
          FROM mara
          WHERE matnr = ls_mast-matnr.
        IF lv_kzkfg IS INITIAL.
          CLEAR lv_open_poput.
        ENDIF.
      ENDIF.

      IF lv_open_poput IS NOT INITIAL.
        IF ls_stpo-ktext IS INITIAL.
          DATA lo_window_manager TYPE REF TO if_wd_window_manager.
          DATA lo_view_controller TYPE REF TO if_wd_view_controller.
          DATA lo_api_component  TYPE REF TO if_wd_component.
          DATA lo_window         TYPE REF TO if_wd_window.
          DATA lv_view_name TYPE string.
          DATA lv_action TYPE string.
          CASE ls_stpo-postp.
            WHEN 'D'.
              MOVE 'W_DOC_TEXT' TO lv_view_name.
              MOVE 'ICAT_D' TO lv_action.
            WHEN 'T'.
              MOVE 'W_ICAT_T' TO lv_view_name.
              MOVE 'ICAT_T' TO lv_action.
            WHEN 'K'.
              MOVE 'W_CLASS_POPUP' TO lv_view_name.
              MOVE 'ICAT_K' TO lv_action.
          ENDCASE.

          ln_stpo->set_lead_selection( lr_element ).
          lo_view_controller ?= wd_this->wd_get_api( ).

          lo_api_component  = wd_comp_controller->wd_get_api( ).
          lo_window_manager = lo_api_component->get_window_manager( ).
          lo_window         = lo_window_manager->create_window(
                             window_name            = lv_view_name
                             title                  = 'Create Material BOM: Item : Status/long text'
                             close_in_any_case      = abap_false
                             message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                             close_button           = abap_false
                             button_kind            = if_wd_window=>co_buttons_ok
                             message_type           = if_wd_window=>co_msg_type_none
                             default_button         = if_wd_window=>co_button_ok
                             ).

          lo_window->subscribe_to_button_event(
         button = if_wd_window=>co_button_ok
         action_name = lv_action
         action_view = lo_view_controller
         is_default_button = abap_true ).

          wd_this->go_window = lo_window.
          lo_window->open( ).
        ENDIF.
      ENDIF.
    ENDIF.
  ENDIF.

  "End

  wd_this->description( zwdevent = gv_event ).
  "Added by Abhi on 14/oct/15.
*  wd_comp_controller->set_status( ).
  "End.
  wd_comp_controller->validation( zwdevent = gv_event ).

  IF wd_comp_controller->gv_error_item = 'X'. " added by gokul
    EXIT.
  ENDIF.

  SORT lt_stpo ASCENDING BY posnr.

  IF ls_stpo_in-idnrk EQ ls_mast-matnr.

*        report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the recursive allowed check box'
        element        = le_stpo_in
        attribute_name = 'REKRS'.

  ENDIF.

  IF ls_stpo_in-rekrs IS NOT INITIAL.

    le_stpo_in->set_attribute(
      EXPORTING
        name  = 'REKRS'
        value = 'X' ).

  ENDIF.

  MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.

  APPEND ls_stpo_in TO lt_stpo_in.

  READ TABLE lt_stpo_in
    INTO ls_stpo_in1
   WITH KEY posnr = ls_stpo_in-posnr.

  IF sy-subrc = 0.

    MOVE-CORRESPONDING ls_stpo_in1 TO ls_stpo_in.
    ln_stpo_in->bind_structure( ls_stpo_in ).

  ENDIF.

  FREE lt_stpu1.

  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.

  LOOP AT lt_stpu
    INTO ls_stpu
   WHERE upmng NE '0.000'.

    READ TABLE lt_stpu1
    TRANSPORTING NO FIELDS
    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.

    IF sy-subrc NE 0.
      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
    ELSE.

      MOVE-CORRESPONDING ls_stpu TO ls_st_stpu.

      MODIFY wd_comp_controller->lt_stpu
        FROM ls_st_stpu
        TRANSPORTING  uposz
                      upmng
                      ebort
                      uptxt
                      item
       WHERE item EQ ls_st_stpu-item
         AND uposz EQ ls_st_stpu-uposz.

    ENDIF.

  ENDLOOP.

  FREE lt_stpu.

  MOVE wd_comp_controller->lt_stpu TO lt_stpu.

  DELETE lt_stpu
    WHERE item NE ls_stpo_in-posnr.

  DESCRIBE TABLE lt_stpu LINES lv_lines.

  CLEAR ls_stpu.

  DO 10 TIMES.

    lv_item1 = lv_item1 + 1.

    IF lv_lines LT sy-index.

      ls_stpu-uposz = lv_item1.
      ls_stpu-item  = ls_stpo_in-posnr.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = ls_stpu-uposz
        IMPORTING
          output = ls_stpu-uposz.

      APPEND ls_stpu TO lt_stpu.

      CLEAR ls_stpu.

    ENDIF.

  ENDDO.

  ln_stpu->bind_table( new_items =  lt_stpu
   set_initial_elements = abap_true ).

  CLEAR lt_stpu1.

  le_show_tbl->get_static_attributes(
    IMPORTING
      static_attributes = ls_show_tbl ).

  IF ls_show_tbl-graph_visible EQ 'X'.

    ls_show_tbl-tbl_visible   = 'X'.
    ls_show_tbl-graph_visible = ''.
    ls_show_tbl-text          = 'Show Item'.
    ls_show_tbl-icon          = 'ICON_DETAIL'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).

  ELSEIF ls_show_tbl-tbl_visible = 'X'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).

    ls_show_tbl-graph_visible = 'X'.
    ls_show_tbl-tbl_visible   = ''.
    ls_show_tbl-text          = 'Hide Item'.
    ls_show_tbl-icon          = 'ICON_DETAIL'.

  ENDIF.

  ln_show_tbl->bind_structure( ls_show_tbl ).

  "Added on 16/Nov/15.
  IF ls_sel_bom-old_matnr IS NOT INITIAL.
    IF ls_sel_bom-idnrk NE ls_sel_bom-old_matnr.
      wd_comp_controller->modify_buffer( EXPORTING iv_old_matnr = ls_sel_bom-old_matnr
        iv_new_matnr = ls_sel_bom-idnrk ).
    ENDIF.
  ENDIF.

  "End.
  "Added by Abhi on 14/Oct/15
  wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
  wd_comp_controller->copy_disp_to_buffer( EXPORTING iv_matnr = lv_matnr ).

  "Added by Abhi on 31/Oct/15.
  IF ls_sel_bom-postp EQ 'D'.
    lr_element->set_attribute( EXPORTING name = 'IDNRK' value = '').
    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKAR'
      property = '3' value = abap_true ).
    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKNR'
      property = '3' value = abap_true ).
    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKTL'
      property = '3' value = abap_true ).
    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKVR'
      property = '3' value = abap_true ).
    lr_element->set_attribute_property( EXPORTING attribute_name = 'POSTP'
      property = '3' value = abap_true ).

    lr_element->set_attribute_property( EXPORTING attribute_name = 'IDNRK'
      property = '3' value = abap_true ).
    lr_element->set_attribute_property( EXPORTING attribute_name = 'MEINS'
      property = '3' value = abap_true ).
  ENDIF.


  IF ls_sel_bom-postp NE 'T' AND
     ls_sel_bom-postp NE 'D' AND
     ls_sel_bom-postp NE 'K'.

    "Check for BOM
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_sel_bom-idnrk
      IMPORTING
        output = ls_sel_bom-idnrk.
    "End.

    READ TABLE wd_comp_controller->gt_matnr TRANSPORTING NO FIELDS
    WITH KEY matnr = ls_sel_bom-idnrk.

    IF sy-subrc EQ 0.
      lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_VARIANTS' ).
      lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Bom already exists for this component' ).


    ELSE.   " No BOM

      READ TABLE wd_comp_controller->gt_bom_ztable TRANSPORTING NO FIELDS
        WITH KEY head_id = ls_sel_bom-idnrk.

      IF sy-subrc EQ 0.
        "Parent ICon
        lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_YELLOW_LIGHT' ).
        lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Child component exists' ).

        "Added on 16/Nov/15.
        lr_element->set_attribute_property(
          EXPORTING
            attribute_name = 'IDNRK'
                  property = '02'
                     value = 'X' ).

      ELSE.
        "Child Icon
        lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_GREEN_LIGHT' ).
        lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Child component does not exists' ).
      ENDIF.

    ENDIF.
*    wd_comp_controller->set_status( ).
  ELSE.

    lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_DISPLAY_TEXT' ).
    lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Document' ).

    IF ls_sel_bom-meins IS INITIAL.
      MOVE 'ST' TO ls_sel_bom-meins.
      MOVE '1.00' TO ls_sel_bom-menge.
    ENDIF.

    lr_element->set_attribute( EXPORTING name = 'MEINS' value = ls_sel_bom-meins ).
    lr_element->set_attribute( EXPORTING name = 'MENGE' value = ls_sel_bom-menge ).
  ENDIF.


  "Added on 30/Oct/15.
  IF ls_sel_bom-idnrk IS NOT INITIAL.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = ls_sel_bom-idnrk
      IMPORTING
        output = ls_sel_bom-idnrk.
    lr_element->set_attribute( EXPORTING name = 'IDNRK' value = ls_sel_bom-idnrk ).
    "Added on 16/Nov/15.
    lr_element->set_attribute( EXPORTING name = 'OLD_MATNR' value = ls_sel_bom-idnrk ).
  ENDIF.
  "End


ENDMETHOD.

METHOD open_cs03 .
  DATA lv_url            TYPE string.
  DATA lv_werks          TYPE /inowits/mb_mast-werks.
  DATA lv_matnr          TYPE matnr.
  DATA lv_stlan          TYPE stlan.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_transid        TYPE /inowits/transid.

  DATA lv_out_host       TYPE string.
  DATA lv_out_port       TYPE string.
  DATA lv_out_protocol   TYPE string.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  lo_api_controller ?= wd_this->wd_get_api( ).
  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

**** Validation for User ID *****

  IF sy-uname IS NOT INITIAL.

    DATA lv_ustyp TYPE xuustyp.

    SELECT SINGLE ustyp FROM usr02 INTO lv_ustyp WHERE bname EQ sy-uname.

    IF lv_ustyp IS NOT INITIAL AND lv_ustyp NE 'A'.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'You are not authorized to perform this action'.


    ELSE.

**** End of Code by Reny ****

      CALL METHOD cl_wd_utilities=>construct_wd_url
        EXPORTING
          application_name = 'XK03'
        IMPORTING
          out_host         = lv_out_host
          out_port         = lv_out_port
          out_protocol     = lv_out_protocol.

* RC29N-MATNR

***CC=> Customer Creation,CE => Extension,CX=> Customer Change, CB=> Customer Block , CU=> Customer Unblock  **********


*      CONCATENATE lv_out_protocol'://' lv_out_host ':' lv_out_port '/sap/bc/gui/sap/its/webgui/?&~transaction=*CS03%RC29N-MATNR='
*      iv_matnr ';DYNP_OKCODE=/00'
*      INTO lv_url.

        SELECT SINGLE werks stlan FROM mast INTO (lv_werks,lv_stlan) WHERE matnr = iv_matnr.

        CONCATENATE lv_out_protocol '://' lv_out_host ':' lv_out_port '/sap/bc/gui/sap/its/webgui/?&~transaction=*CS03%20RC29N-MATNR='
        iv_matnr ';RC29N-WERKS=' lv_werks ';RC29N-STLAN=' lv_stlan '&~NOHEADEROKCODE=1&~OKCODE=ENT1'
        INTO lv_url.

      IF lv_url IS NOT INITIAL.

        lo_window_manager->create_external_window(
        EXPORTING
          url    = lv_url
          RECEIVING
          window = lo_window ).


        lo_window->open( ).

      ENDIF.
    ENDIF.
  ENDIF.

ENDMETHOD.

method READ_TOP_STACK .
    DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

    DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
    DATA ls_bom_stack TYPE wd_this->element_bom_stack.
    DATA ls_top_index TYPE int4.

*   navigate from <CONTEXT> to <BOM_STACK> via lead selection
    lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).


    lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).

    DESCRIBE TABLE lt_bom_stack LINES ls_top_index.

    READ TABLE lt_bom_stack INTO ls_bom_stack INDEX ls_top_index.

    ev_matnr = ls_bom_stack-matnr.

endmethod.

method SAVE_IN_GT . "#EC NEEDED
*    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*    DATA lt_bom_items TYPE wd_this->elements_bom_items.
*    DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*    DATA ls_bom_items_temp TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
*
*    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).
*
*    LOOP AT lt_bom_items INTO ls_bom_items.
*      READ TABLE wd_comp_controller->gt_bom_ztable INTO ls_bom_items_temp
*      WITH KEY ident = ls_bom_items-ident head_id = ls_bom_items-head_id.
*      IF sy-subrc eq 4.
*        MOVE-CORRESPONDING ls_bom_items to ls_bom_items_temp.
*        APPEND ls_bom_items_temp to wd_comp_controller->gt_bom_ztable.
*      ENDIF.
*    ENDLOOP.

endmethod.

METHOD stpo_enter .

  DATA ln_show_tbl  TYPE REF TO if_wd_context_node.
  DATA le_show_tbl  TYPE REF TO if_wd_context_element.
  DATA ls_show_tbl  TYPE        wd_this->element_show_tbl.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.

  DATA ln_stpo      TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA ls_stpo1     TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.
*  DATA lt_stpo1     TYPE        wd_this->elements_stpo_in.

  DATA ln_stpo_in   TYPE REF TO if_wd_context_node.
  DATA le_stpo_in   TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in   TYPE        wd_this->element_stpo_in.
  DATA ls_stpo_in1  TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in   TYPE        wd_this->elements_stpo_in.

  DATA ln_visi      TYPE REF TO if_wd_context_node.
  DATA le_visi      TYPE REF TO if_wd_context_element.
  DATA ls_visi      TYPE        wd_this->element_visi.
  DATA lv_bool      TYPE        wd_this->element_visi-bool.

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.
  DATA lt_stpu1     TYPE        wd_this->elements_stpu.

  DATA ls_st_stpu   TYPE        /inowits/mb_stpu_st.

  DATA ln_itm_txt   TYPE REF TO if_wd_context_node.
  DATA le_itm_txt   TYPE REF TO if_wd_context_element.
  DATA ls_itm_txt   TYPE        wd_this->element_itm_txt.

  DATA lv_text      TYPE string.
  DATA lv_lines     TYPE i.
  DATA lv_item1     TYPE numc4.

  DATA lv_matnr TYPE matnr.
*        get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  "Added by Abhi on 29/Oct/15.

  DATA: lr_element TYPE REF TO if_wd_context_element,
*       ls_sel_bom TYPE wd_this->element_bom_items.
        ls_sel_bom TYPE wd_this->element_stpo.

  DATA: lv_open_poput TYPE boolean VALUE 'X'.

*  lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*  lr_element->get_static_attributes(
*  IMPORTING static_attributes = ls_sel_bom ).



  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_visi     = wd_context->get_child_node( name = 'VISI' ).
  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
  ln_stpo     = wd_context->get_child_node( name = 'STPO' ) .
  ln_mast     = wd_context->get_child_node( name = 'MAST' ) .
  ln_stpo_in  = wd_context->get_child_node( name = 'STPO_IN' ) .
  ln_stpu     = wd_context->get_child_node( name = 'STPU' ).
  ln_itm_txt  = wd_context->get_child_node( name = 'ITM_TXT' ).

*  le_stpo_in  = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*  le_stpu     = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*  le_stpo     = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  le_visi     = ln_visi->get_element( ).
  le_show_tbl = ln_show_tbl->get_element( ).
  le_stpo     = ln_stpo->get_element( ).
  le_mast     = ln_mast->get_element( ).
  le_itm_txt  = ln_itm_txt->get_element( ).
*  le_stpo_in  = ln_stpo_in->get_element( ).

  ln_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).

  "Added by Abhi on 15/Oct/15.
  LOOP AT lt_stpo INTO ls_stpo WHERE postp IS NOT INITIAL.

    le_stpo = ln_stpo->get_element( sy-tabix ).

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo-idnrk
      IMPORTING
        output = ls_stpo-idnrk.

    le_stpo->set_attribute( EXPORTING name = 'IDNRK' value = ls_stpo-idnrk ).

    IF ls_stpo-ktext IS INITIAL.
      IF ls_stpo-postp = 'T' OR ls_stpo-postp = 't'.
        le_stpo->set_attribute( EXPORTING name = 'IDNRK' value = '').
        le_stpo->set_attribute_property( EXPORTING attribute_name = 'IDNRK'
          property = '3' value = abap_true ).
      ENDIF.
    ENDIF.
    "End
  ENDLOOP.
  CLEAR: ls_stpo.
  "End

  IF lr_element IS NOT INITIAL.
    lr_element->get_static_attributes( IMPORTING static_attributes = ls_stpo ).

    IF ls_stpo-postp = 'D' OR ls_stpo-postp = 'T'
      OR ls_stpo-postp = 'K'.
      IF ls_stpo-postp = 'K'.
        DATA lv_kzkfg TYPE kzkfg.
        SELECT SINGLE kzkfg
          INTO lv_kzkfg
          FROM mara
          WHERE matnr = ls_mast-matnr.
        IF lv_kzkfg IS INITIAL.
          CLEAR lv_open_poput.
        ENDIF.
      ENDIF.

      IF lv_open_poput IS NOT INITIAL.
        IF ls_stpo-ktext IS INITIAL.
          DATA lo_window_manager TYPE REF TO if_wd_window_manager.
          DATA lo_view_controller TYPE REF TO if_wd_view_controller.
          DATA lo_api_component  TYPE REF TO if_wd_component.
          DATA lo_window         TYPE REF TO if_wd_window.
          DATA lv_view_name TYPE string.
          DATA lv_action TYPE string.
          CASE ls_stpo-postp.
            WHEN 'D'.
              MOVE 'W_DOC_TEXT' TO lv_view_name.
              MOVE 'ICAT_D' TO lv_action.
            WHEN 'T'.
              MOVE 'W_ICAT_T' TO lv_view_name.
              MOVE 'ICAT_T' TO lv_action.
            WHEN 'K'.
              MOVE 'W_CLASS_POPUP' TO lv_view_name.
              MOVE 'ICAT_K' TO lv_action.
          ENDCASE.

          ln_stpo->set_lead_selection( lr_element ).
          lo_view_controller ?= wd_this->wd_get_api( ).

          lo_api_component  = wd_comp_controller->wd_get_api( ).
          lo_window_manager = lo_api_component->get_window_manager( ).
          lo_window         = lo_window_manager->create_window(
                             window_name            = lv_view_name
                             title                  = 'Create Material BOM: Item : Status/long text'
                             close_in_any_case      = abap_false
                             message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                             close_button           = abap_false
                             button_kind            = if_wd_window=>co_buttons_ok
                             message_type           = if_wd_window=>co_msg_type_none
                             default_button         = if_wd_window=>co_button_ok
                             ).

          lo_window->subscribe_to_button_event(
         button = if_wd_window=>co_button_ok
         action_name = lv_action
         action_view = lo_view_controller
         is_default_button = abap_true ).

          wd_this->go_window = lo_window.
          "Written on 17.11.2017
*          IF lo_window IS BOUND.
*            lo_window->close( ).
*          ENDIF.
          lo_window->open( ).
        ENDIF.
      ENDIF.
    ENDIF.
  ENDIF.

  "End



***  wd_this->description( zwdevent = wdevent ).
  wd_this->description_all( ).
  "Added by Abhi on 14/oct/15.
*  wd_comp_controller->set_status( ).
  "End.

  ln_stpo     = wd_context->get_child_node( name = 'STPO' ) .

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  LOOP AT lt_stpo INTO ls_stpo WHERE idnrk NE ' '.

    le_stpo = ln_stpo->get_element( index = sy-tabix ).
    wd_comp_controller->validation( ie_le_stpo = le_stpo ).

  ENDLOOP.

***  wd_comp_controller->validation( zwdevent = wdevent ).

  IF wd_comp_controller->gv_error_item = 'X'. " added by gokul
    EXIT.
  ENDIF.

  SORT lt_stpo ASCENDING BY posnr.

  IF ls_stpo_in-idnrk EQ ls_mast-matnr.

*        report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the recursive allowed check box'
        element        = le_stpo_in
        attribute_name = 'REKRS'.

  ENDIF.

  IF ls_stpo_in-rekrs IS NOT INITIAL.

    le_stpo_in->set_attribute(
      EXPORTING
        name  = 'REKRS'
        value = 'X' ).

  ENDIF.

  MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.

  APPEND ls_stpo_in TO lt_stpo_in.

  READ TABLE lt_stpo_in
    INTO ls_stpo_in1
   WITH KEY posnr = ls_stpo_in-posnr.

  IF sy-subrc = 0.

    MOVE-CORRESPONDING ls_stpo_in1 TO ls_stpo_in.
    ln_stpo_in->bind_structure( ls_stpo_in ).

  ENDIF.

  FREE lt_stpu1.

  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.

  LOOP AT lt_stpu
    INTO ls_stpu
   WHERE upmng NE '0.000'.

    READ TABLE lt_stpu1
    TRANSPORTING NO FIELDS
    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.

    IF sy-subrc NE 0.
      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
    ELSE.

      MOVE-CORRESPONDING ls_stpu TO ls_st_stpu.

      MODIFY wd_comp_controller->lt_stpu
        FROM ls_st_stpu
        TRANSPORTING  uposz
                      upmng
                      ebort
                      uptxt
                      item
       WHERE item EQ ls_st_stpu-item
         AND uposz EQ ls_st_stpu-uposz.

    ENDIF.

  ENDLOOP.

  FREE lt_stpu.

  MOVE wd_comp_controller->lt_stpu TO lt_stpu.

  DELETE lt_stpu
    WHERE item NE ls_stpo_in-posnr.

  DESCRIBE TABLE lt_stpu LINES lv_lines.

  CLEAR ls_stpu.

  DO 10 TIMES.

    lv_item1 = lv_item1 + 1.

    IF lv_lines LT sy-index.

      ls_stpu-uposz = lv_item1.
      ls_stpu-item  = ls_stpo_in-posnr.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = ls_stpu-uposz
        IMPORTING
          output = ls_stpu-uposz.

      APPEND ls_stpu TO lt_stpu.

      CLEAR ls_stpu.

    ENDIF.

  ENDDO.

  ln_stpu->bind_table( new_items =  lt_stpu
   set_initial_elements = abap_true ).

  CLEAR lt_stpu1.

  le_show_tbl->get_static_attributes(
    IMPORTING
      static_attributes = ls_show_tbl ).

  IF ls_show_tbl-graph_visible EQ 'X'.

    ls_show_tbl-tbl_visible   = 'X'.
    ls_show_tbl-graph_visible = ''.
    ls_show_tbl-text          = 'Show Item'.
    ls_show_tbl-icon          = 'ICON_DETAIL'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).

  ELSEIF ls_show_tbl-tbl_visible = 'X'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).

    ls_show_tbl-graph_visible = 'X'.
    ls_show_tbl-tbl_visible   = ''.
    ls_show_tbl-text          = 'Hide Item'.
    ls_show_tbl-icon          = 'ICON_DETAIL'.

  ENDIF.

  ln_show_tbl->bind_structure( ls_show_tbl ).

  "Added on 16/Nov/15.
  IF ls_sel_bom-old_matnr IS NOT INITIAL.
    IF ls_sel_bom-idnrk NE ls_sel_bom-old_matnr.
      wd_comp_controller->modify_buffer( EXPORTING iv_old_matnr = ls_sel_bom-old_matnr
        iv_new_matnr = ls_sel_bom-idnrk ).
    ENDIF.
  ENDIF.

  "End.
  "Added by Abhi on 14/Oct/15
  wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
  wd_comp_controller->copy_disp_to_buffer( EXPORTING iv_matnr = lv_matnr ).

  "Added by Abhi on 31/Oct/15.
  IF ls_sel_bom-postp EQ 'D'.
*    lr_element->set_attribute( EXPORTING name = 'IDNRK' value = '').
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKAR'
*      property = '3' value = abap_true ).
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKNR'
*      property = '3' value = abap_true ).
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKTL'
*      property = '3' value = abap_true ).
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'DOKVR'
*      property = '3' value = abap_true ).
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'POSTP'
*      property = '3' value = abap_true ).
*
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'IDNRK'
*      property = '3' value = abap_true ).
*    lr_element->set_attribute_property( EXPORTING attribute_name = 'MEINS'
*      property = '3' value = abap_true ).
  ENDIF.
  IF ls_sel_bom-postp NE 'T' AND ls_sel_bom-postp NE 'D' AND ls_sel_bom-postp NE 'K'.
    "Check for BOM
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_sel_bom-idnrk
      IMPORTING
        output = ls_sel_bom-idnrk.
    "End.

    READ TABLE wd_comp_controller->gt_matnr TRANSPORTING NO FIELDS
    WITH KEY matnr = ls_sel_bom-idnrk.
    IF sy-subrc EQ 0.
      "commented due to no use and run time error are triggering on 16.11.2017
*      lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_VARIANTS' ).
*      lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Bom already exists for this component' ).
    ELSE.
      "No BOM
      READ TABLE wd_comp_controller->gt_bom_ztable TRANSPORTING NO FIELDS
      WITH KEY head_id = ls_sel_bom-idnrk.
      IF sy-subrc EQ 0.
        "Parent ICon
        "commented due to no use and run time error are triggering on 16.11.2017
*        lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_YELLOW_LIGHT' ).
*        lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Child component exists' ).
        "Added on 16/Nov/15.
*        lr_element->set_attribute_property( EXPORTING attribute_name = 'IDNRK' property = '02'
*          value = 'X' ).

      ELSE.
        "Child Icon
        "commented due to no use and run time error are triggering on 16.11.2017
*        lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_GREEN_LIGHT' ).
*        lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Child component does not exists' ).
      ENDIF.

    ENDIF.
*    wd_comp_controller->set_status( ).
  ELSE.
    "commented due to no use and run time error are triggering on 16.11.2017
*    lr_element->set_attribute( EXPORTING name = 'ICON' value = 'ICON_DISPLAY_TEXT' ).
*    lr_element->set_attribute( EXPORTING name = 'TOOLTIP' value = 'Document' ).
    IF ls_sel_bom-meins IS INITIAL.
      MOVE 'ST' TO ls_sel_bom-meins.
      MOVE '1.00' TO ls_sel_bom-menge.
    ENDIF.
*    lr_element->set_attribute( EXPORTING name = 'MEINS' value = ls_sel_bom-meins ).
*    lr_element->set_attribute( EXPORTING name = 'MENGE' value = ls_sel_bom-menge ).
  ENDIF.


  "Added on 30/Oct/15.
  IF ls_sel_bom-idnrk IS NOT INITIAL.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = ls_sel_bom-idnrk
      IMPORTING
        output = ls_sel_bom-idnrk.
*    lr_element->set_attribute( EXPORTING name = 'IDNRK' value = ls_sel_bom-idnrk ).
*    "Added on 16/Nov/15.
*    lr_element->set_attribute( EXPORTING name = 'OLD_MATNR' value = ls_sel_bom-idnrk ).
  ENDIF.
  "End

  "End.

  ln_stpo->get_static_attributes_table(
   IMPORTING
     table = lt_stpo ).

  CLEAR wd_comp_controller->gt_stpo_item.
  LOOP AT lt_stpo INTO ls_stpo WHERE postp IS NOT INITIAL.

    APPEND ls_stpo TO wd_comp_controller->gt_stpo_item.

  ENDLOOP.

ENDMETHOD.

method VALIDATE_ICAT_QTY . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFROM_PRE_INIT .

  wd_this->add_matnr(
    iv_matnr =          iv_matnr                " matnr
   first_time =         abap_true               " boolean
  ).



endmethod.

method HANDLEFROM_SEARCH . "#EC NEEDED
endmethod.

method ONACTIONADD .
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA: lo_nd_stpo     TYPE REF TO if_wd_context_node,
        le_stpo        TYPE REF TO if_wd_context_element,
        ls_stpo        TYPE wd_this->element_stpo,
        lt_stpo        TYPE wd_this->elements_stpo,
        ls_stpo1       TYPE wd_this->element_stpo,
        lo_new_element TYPE REF TO if_wd_context_element.
  FIELD-SYMBOLS <ls_stpo> TYPE wd_this->element_stpo.

  DATA maxval TYPE i.
  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  le_stpo = lo_nd_stpo->get_element( ).

*  le_stpo->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_stpo ).

  DATA lv_item1  TYPE numc4.
  lo_nd_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

*  SORT lt_stpo BY posnr DESCENDING.
*  READ TABLE lt_stpo INTO ls_stpo1 INDEX 1."sy-index + 1.
*  lv_item1 = ls_stpo1-posnr.
*  LOOP AT lt_stpo INTO ls_stpo.
*    READ TABLE lt_stpo INTO ls_stpo1 INDEX sy-index + 1.
*    IF ls_stpo1-posnr > ls_stpo-posnr.
*      maxval = ls_stpo1-posnr.
*      lv_item1 = maxval.
*    ENDIF.
*  ENDLOOP.\

  LOOP AT lt_stpo ASSIGNING <ls_stpo>.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = <ls_stpo>-posnr
      IMPORTING
        output = <ls_stpo>-posnr.

  ENDLOOP.

  SORT lt_stpo DESCENDING BY posnr.

  CLEAR ls_stpo1.
  READ TABLE lt_stpo INTO ls_stpo1 INDEX 1.

  lv_item1 = ls_stpo1-posnr.

  SELECT SINGLE mtart FROM mara
                      INTO @DATA(lv_mtart)
                      WHERE matnr = @ls_mast-matnr.

  SELECT * FROM /inowits/fld_def
           INTO TABLE @DATA(lt_fld)
           WHERE app_id = 'BC'
           AND   gen_type = @lv_mtart
           AND   gen_field = @ls_mast-werks
           AND   gen_field2 = @ls_mast-stlan.

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.
  DATA lt_names                   TYPE              wdr_context_attr_info_map.
  DATA ls_names                   LIKE LINE OF      lt_names.

  FIELD-SYMBOLS : <fs_stpo>   TYPE any .
  FIELD-SYMBOLS : <lv_field>  TYPE any .
  FIELD-SYMBOLS : <lv_field1> TYPE any .

  ln_nodeinfo = lo_nd_stpo->get_node_info( ).

  CALL METHOD ln_nodeinfo->get_attributes
    RECEIVING
      attributes = lt_names.

  DO 5 TIMES.
    lv_item1 = lv_item1 + 10.

    ASSIGN ls_stpo TO <fs_stpo>.

    LOOP AT lt_fld INTO DATA(ls_fld).

      READ TABLE lt_names INTO ls_names WITH KEY name = ls_fld-field.
      IF sy-subrc EQ 0.

        ASSIGN COMPONENT 'KEY_VALUE' OF STRUCTURE ls_fld TO <lv_field>.

        ASSIGN COMPONENT ls_names-name OF STRUCTURE <fs_stpo> TO <lv_field1>.
        IF <lv_field> IS ASSIGNED AND
           <lv_field1> IS ASSIGNED.

          MOVE <lv_field> TO <lv_field1>.

        ENDIF.

      ENDIF.

    ENDLOOP.

    ls_stpo-posnr = lv_item1.
    ls_stpo-datuv = sy-datum.
    ls_stpo-datub = '99991231'.
***    ls_stpo-postp = 'L'.
***    ls_stpo-menge = '1'.
    APPEND ls_stpo TO lt_stpo.

  ENDDO.

  SORT lt_stpo ASCENDING BY posnr.

  LOOP AT lt_stpo ASSIGNING <ls_stpo>.

*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*      EXPORTING
*        input  = <ls_stpo>-posnr
*      IMPORTING
*        output = <ls_stpo>-posnr.

    "Added by Abhi on 5/Oct/15.

*    <ls_stpo>-postp = 'L'. "Commented on 6/Sep/15.

  ENDLOOP.

*  APPEND ls_stpu TO lt_stpu.
* append a line to the node
*  lo_new_element =
*  SORT lt_stpo BY posnr ASCENDING.
  lo_nd_stpo->bind_table( lt_stpo ).
*  lo_new_element =  lo_nd_stpo->bind_table( new_item = lt_stpo
*                                  set_initial_elements = abap_false
*                                  index =  sy-index ).
  "*************************************************************************
  "*************************************************************************
  "*************************************************************************
*  DATA: lo_nd_stpo TYPE REF TO if_wd_context_node,
*        le_stpo TYPE REF TO if_wd_context_element,
*        ls_stpo TYPE wd_this->element_stpo,
*        lt_stpo TYPE wd_this->elements_stpo,
*        ls_stpo1 TYPE wd_this->element_stpo,
*        lo_new_element TYPE REF TO if_wd_context_element.
*  FIELD-SYMBOLS <ls_stpo> TYPE wd_this->element_stpo.
*
*  DATA maxval TYPE i.
*  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
*  le_stpo = lo_nd_stpo->get_element( ).
*
**  le_stpo->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_stpo ).
*
*  DATA lv_item1  TYPE numc4.
*  lo_nd_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
*
**  SORT lt_stpo BY posnr DESCENDING.
**  READ TABLE lt_stpo INTO ls_stpo1 INDEX 1."sy-index + 1.
**  lv_item1 = ls_stpo1-posnr.
**  LOOP AT lt_stpo INTO ls_stpo.
**    READ TABLE lt_stpo INTO ls_stpo1 INDEX sy-index + 1.
**    IF ls_stpo1-posnr > ls_stpo-posnr.
**      maxval = ls_stpo1-posnr.
**      lv_item1 = maxval.
**    ENDIF.
**  ENDLOOP.\
*
*  LOOP AT lt_stpo ASSIGNING <ls_stpo>.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = <ls_stpo>-posnr
*      IMPORTING
*        output = <ls_stpo>-posnr.
*
*  ENDLOOP.
*
*  SORT lt_stpo DESCENDING BY posnr.
*
*  CLEAR ls_stpo1.
*  READ TABLE lt_stpo INTO ls_stpo1 INDEX 1.
*
*  lv_item1 = ls_stpo1-posnr.
*
*  DO 5 TIMES.
*    lv_item1 = lv_item1 + 10.
*
*    ls_stpo-posnr = lv_item1.
*
*    APPEND ls_stpo TO lt_stpo.
*
*  ENDDO.
*
*  SORT lt_stpo ASCENDING BY posnr.
*
*  LOOP AT lt_stpo ASSIGNING <ls_stpo>.
*
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**      EXPORTING
**        input  = <ls_stpo>-posnr
**      IMPORTING
**        output = <ls_stpo>-posnr.
*
*    "Added by Abhi on 5/Oct/15.
*
**    <ls_stpo>-postp = 'L'. "Commented on 6/Sep/15.
*
*  ENDLOOP.
*
**  APPEND ls_stpu TO lt_stpu.
** append a line to the node
**  lo_new_element =
**  SORT lt_stpo BY posnr ASCENDING.
*  lo_nd_stpo->bind_table( lt_stpo ).
**  lo_new_element =  lo_nd_stpo->bind_table( new_item = lt_stpo
**                                  set_initial_elements = abap_false
**                                  index =  sy-index ).
endmethod.

METHOD onactionadd_comp .

  DATA lo_nd_add_matnr TYPE REF TO if_wd_context_node.
  lo_nd_add_matnr = wd_context->get_child_node( name = wd_this->wdctx_add_matnr ).
  lo_nd_add_matnr->invalidate( ).

  DATA lo_window_manager    TYPE REF TO if_wd_window_manager.
  DATA lo_api_component     TYPE REF TO if_wd_component.
  DATA lo_window            TYPE REF TO if_wd_window.
  DATA l_api                TYPE REF TO if_wd_view_controller.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                     window_name            = 'W_ADD_MATNR'
                     title                  = 'Adding Additional Component'
                     close_in_any_case      = abap_false
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                     button_kind            = if_wd_window=>co_buttons_ok
                     message_type           = if_wd_window=>co_msg_type_none
                     default_button         = if_wd_window=>co_button_ok
                     ).

  l_api = wd_this->wd_get_api( ).

  lo_window->subscribe_to_button_event(
  button = if_wd_window=>co_button_ok
  button_text = 'Add Component'
  action_name = 'ADD_COMPONENT'
  tooltip     = 'Add Component'
  action_view = l_api ).

  MOVE lo_window TO wd_this->gd_window.

  lo_window->open( ).

ENDMETHOD.

METHOD onactionadd_component .

  wd_comp_controller->validate_addmatnr( IMPORTING lv_error = DATA(lv_error) ).
  IF lv_error IS INITIAL.
    DATA lo_nd_add_matnr TYPE REF TO if_wd_context_node.
    DATA lo_el_add_matnr TYPE REF TO if_wd_context_element.
    DATA ls_add_matnr TYPE wd_this->element_add_matnr.

    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
    DATA lt_stpo TYPE wd_this->elements_stpo.
    DATA ls_stpo TYPE wd_this->element_stpo.

    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
    lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

    lo_nd_add_matnr = wd_context->get_child_node( name = wd_this->wdctx_add_matnr ).
    lo_el_add_matnr = lo_nd_add_matnr->get_element( ).
    IF lo_el_add_matnr IS NOT INITIAL.
      lo_el_add_matnr->get_static_attributes(
        IMPORTING
          static_attributes = ls_add_matnr ).
    ENDIF.
    IF ls_add_matnr-matnr IS NOT INITIAL.
      DESCRIBE TABLE lt_stpo LINES DATA(lv_count).
      READ TABLE lt_stpo INTO ls_stpo INDEX lv_count.
      IF sy-subrc EQ 0.
        ls_stpo-posnr = ls_stpo-posnr + 10.
      ENDIF.

      MOVE ls_add_matnr-matnr TO ls_stpo-idnrk.
      MOVE ls_add_matnr-menge TO ls_stpo-menge.
      MOVE ls_add_matnr-meins TO ls_stpo-meins.
      MOVE ls_add_matnr-ausch TO ls_stpo-ausch.
      APPEND ls_stpo TO lt_stpo.
    ENDIF.
    IF lt_stpo IS NOT INITIAL.
      lo_nd_stpo->bind_table( new_items = lt_stpo set_initial_elements = abap_true ).

      DESCRIBE TABLE lt_stpo LINES lv_count.
      lo_nd_stpo->set_lead_selection_index( lv_count ).
    ENDIF.

    wd_this->on_enter( gv_event = wdevent ).
    wd_this->gd_window->close( ).
  ENDIF.
ENDMETHOD.

METHOD onactioncreate_child_bom .
   DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  IF wd_this->gv_val_err IS INITIAL.

    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
    lo_el_bom_items = lo_nd_bom_items->get_element( ) .
*    lo_nd_bom_items->get_lead_selection( RECEIVING element = lo_el_bom_items ).

    lo_el_bom_items->get_static_attributes(
      IMPORTING
        static_attributes = ls_bom_items ).


    wd_this->add_matnr(
      iv_matnr =    ls_bom_items-idnrk ).

    wd_this->disp_child_nodes(
    iv_matnr = ls_bom_items-idnrk ).

*      wd_comp_controller->save_new_data_to_gt(
*      iv_matnr = ls_bom_items-idnrk
*      ).
  ENDIF.
ENDMETHOD.

METHOD onactiondelete_line .

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.
*   get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
  DATA ls_bom_items TYPE wd_this->element_bom_items.

  lo_api_controller ?= wd_this->wd_get_api( ).


  lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).

*   get element via lead selection
  lo_el_bom_items = lo_nd_bom_items->get_lead_selection( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  IF lo_el_bom_items IS INITIAL.


    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = ' Please select any Component '.

  ELSE.

*   get all declared attributes
    lo_el_bom_items->get_static_attributes(
      IMPORTING
        static_attributes = ls_bom_items ).

    READ TABLE wd_comp_controller->gt_bom_ztable
    TRANSPORTING NO FIELDS WITH KEY head_id = ls_bom_items-idnrk.

    IF sy-subrc NE 0.

      l_cmp_api = wd_comp_controller->wd_get_api( ).
      l_window_manager = l_cmp_api->get_window_manager( ).


      INSERT `Are you sure to delete ` INTO TABLE l_text.


      l_popup = l_window_manager->create_popup_to_confirm(
      text = l_text
      button_kind = if_wd_window=>co_buttons_yesno
      message_type = if_wd_window=>co_msg_type_information
      window_title = 'Submit:  Confirmation'
      window_position = if_wd_window=>co_center ).


      l_api = wd_this->wd_get_api( ).
      l_popup->subscribe_to_button_event(
      button = if_wd_window=>co_button_yes
      action_name = 'YES_DELETE'
      action_view = l_api
      is_default_button = abap_true ).


      l_popup->subscribe_to_button_event(
      button = if_wd_window=>co_button_no
      action_name = 'NO'
      action_view = l_api
      is_default_button = abap_false ).

      l_popup->open( ).
    ELSE.
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = ' Please delete child components first '
          show_as_popup = abap_true.

    ENDIF.
  ENDIF.

ENDMETHOD.

method ONACTIONDOWNLOAD_EXCEL .
  wd_comp_controller->download_excel( ).
endmethod.

METHOD onactionenter .

  wd_this->on_enter( gv_event = wdevent ).

ENDMETHOD.

METHOD onactionicat .

  DATA: lr_element TYPE REF TO if_wd_context_element,
        ls_sel_bom TYPE wd_this->element_bom_items.
    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
    DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

    DATA lt_bom_items TYPE wd_this->elements_bom_items.

    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).


  lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  wd_this->copy_mlb_to_stpo( ).

  lr_element->get_static_attributes(
  IMPORTING static_attributes = ls_sel_bom ).

  READ TABLE lt_bom_items TRANSPORTING NO FIELDS
  WITH KEY posnr = ls_sel_bom-posnr.
  IF sy-subrc eq 0.
    lo_nd_bom_items->set_lead_selection_index( EXPORTING index = sy-tabix ).
    lo_nd_stpo->set_lead_selection_index( EXPORTING index = sy-tabix ).
  ENDIF.

  IF ls_sel_bom-postp = 'T'.
    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_view_controller TYPE REF TO if_wd_view_controller.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.

    lo_view_controller ?= wd_this->wd_get_api( ).

    lo_api_component  = wd_comp_controller->wd_get_api( ).
    lo_window_manager = lo_api_component->get_window_manager( ).
    lo_window         = lo_window_manager->create_window(
                       window_name            = 'W_ICAT_T'
                       title                  = 'Create Material BOM: Item : Status/long text'
                       close_in_any_case      = abap_true
                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                       close_button           = abap_true
                       button_kind            = if_wd_window=>co_buttons_ok
                       message_type           = if_wd_window=>co_msg_type_none
                       default_button         = if_wd_window=>co_button_ok
                       ).

     lo_window->subscribe_to_button_event(
    button = if_wd_window=>co_button_ok
    action_name = 'ICAT_T'
    action_view = lo_view_controller
    is_default_button = abap_true ).

    lo_window->open( ).

  ENDIF.
  wd_comp_controller->validate_mlb( ).
  wd_comp_controller->validate_mlb_icat( ).
ENDMETHOD.

METHOD onactionicat_d .
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA lv_dktxt TYPE dktxt.
  DATA lv_matnr TYPE matnr.
  DATA lv_err TYPE boolean.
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

*   report message

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_el_stpo = lo_nd_stpo->get_element( ).

  IF lo_el_stpo IS NOT INITIAL.

    lo_el_stpo->get_static_attributes( IMPORTING static_attributes = ls_stpo ).

*    IF ls_stpo-doknr IS NOT INITIAL.
    IF ls_stpo-doknr IS INITIAL.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter Document Number'
          element        = lo_el_stpo
          attribute_name = 'DOKNR'.
      lv_err = abap_true.
    ENDIF.
    "Added on 23/Nov/15.
    IF ls_stpo-dokar IS INITIAL.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter Document Type'
          element        = lo_el_stpo
          attribute_name = 'DOKAR'.
      lv_err = abap_true.
    ENDIF.
    "End
    SELECT SINGLE dktxt
      FROM drat
      INTO lv_dktxt
      WHERE doknr = ls_stpo-doknr.


*    SELECT DISTINCT tdwo~dokar doknr
*      FROM tdwo INNER JOIN drat
*      ON tdwo~dokar EQ drat~dokar
*      INTO TABLE lt_dokar_ver
*      WHERE tdwo~dokar = ls_stpo-dokar
*      AND dokob = 'STPO_DOC'.

    SELECT DISTINCT dokar doknr
      FROM drat
      INTO CORRESPONDING FIELDS OF TABLE lt_dokar_ver
      WHERE dokar = ls_stpo-dokar AND doknr = ls_stpo-doknr.

    IF sy-subrc EQ 0.
      READ TABLE lt_dokar_ver TRANSPORTING NO FIELDS
      WITH KEY dokar = ls_stpo-dokar.
      IF sy-subrc EQ 4.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Enter valid Document Type.'
            element        = lo_el_stpo
            attribute_name = 'DOKAR'.
        lv_err = abap_true.
      ENDIF.
    ELSE.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Document Type.'
          element        = lo_el_stpo
          attribute_name = 'DOKAR'.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Document Number.'
          element        = lo_el_stpo
          attribute_name = 'DOKNR'.

      lv_err = abap_true.

    ENDIF.

    IF lv_err IS INITIAL.

      lo_el_stpo->set_attribute( EXPORTING name = 'KTEXT' value = lv_dktxt ).

      wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
      wd_comp_controller->copy_disp_to_buffer( EXPORTING iv_matnr = lv_matnr ).

      wd_this->go_window->close( ).
    ENDIF.
*    ELSE.
*
*    ENDIF.
  ENDIF.
ENDMETHOD.

METHOD onactionicat_k .
  DATA lo_nd_visi_icat_k TYPE REF TO if_wd_context_node.

  DATA lo_el_visi_icat_k TYPE REF TO if_wd_context_element.
  DATA ls_visi_icat_k TYPE wd_this->element_visi_icat_k.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.

  DATA lv_err TYPE boolean.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*       report message


  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_el_stpo = lo_nd_stpo->get_element( ).


  lo_el_stpo->get_static_attributes(
    IMPORTING
      static_attributes = ls_stpo ).

  lo_nd_visi_icat_k = wd_context->get_child_node( name = wd_this->wdctx_visi_icat_k ).
  lo_el_visi_icat_k = lo_nd_visi_icat_k->get_element( ).

  ls_visi_icat_k-visi = abap_true.

  lo_el_visi_icat_k->set_static_attributes(
     static_attributes = ls_visi_icat_k ).

  "Class type validation.
  IF ls_stpo-klart IS INITIAL.
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill Class Type'
        element        = lo_el_stpo
        attribute_name = 'KLART'.
    lv_err = abap_true.
  ELSE.
    DATA lv_klart TYPE klassenart.
    SELECT SINGLE klart
      FROM tcla
      INTO lv_klart
      WHERE klart = ls_stpo-klart.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid Class Type'
          element        = lo_el_stpo
          attribute_name = 'KLART'.
      lv_err = abap_true.
    ENDIF.
  ENDIF.

  "Class Validation.
  IF ls_stpo-class IS INITIAL.
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill Class'
        element        = lo_el_stpo
        attribute_name = 'CLASS'.
    lv_err = abap_true.
  ELSE.
    DATA lv_class TYPE klasse_d.
    SELECT SINGLE class
      FROM klah
      INTO lv_class
      WHERE klart = ls_stpo-klart
      AND class = ls_stpo-class.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid Class Type'
          element        = lo_el_stpo
          attribute_name = 'CLASS'.
      lv_err = abap_true.
    ENDIF.
  ENDIF.

  IF lv_err IS INITIAL.
    IF ls_stpo-klart IS NOT INITIAL.
      DATA lv_arttxt TYPE arttxt.
      SELECT SINGLE
        artxt FROM tclat
        INTO lv_arttxt
        WHERE klart = ls_stpo-klart
        AND spras = sy-langu.
      IF sy-subrc EQ 0.
        lo_el_stpo->set_attribute( EXPORTING name = 'KTEXT' value = lv_arttxt ).

        IF ls_stpo-meins IS INITIAL.
          lo_el_stpo->set_attribute( EXPORTING name = 'MEINS' value = 'ST' ).
        ENDIF.
        IF ls_stpo-menge IS INITIAL.
          lo_el_stpo->set_attribute( EXPORTING name = 'MENGE' value = '1.000' ).
        ENDIF.
      ENDIF.
    ENDIF.

    wd_this->go_window->close( ).
  ENDIF.
ENDMETHOD.

METHOD onactionicat_t .

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA lv_matnr TYPE matnr.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*   report message

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_el_stpo = lo_nd_stpo->get_element( ).

  IF lo_el_stpo IS NOT INITIAL.

    lo_el_stpo->get_static_attributes( IMPORTING static_attributes = ls_stpo ).

    IF ls_stpo-potx1 IS NOT INITIAL.
      lo_el_stpo->set_attribute( EXPORTING name = 'KTEXT' value = ls_stpo-potx1 ).


*

      wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
      wd_comp_controller->copy_disp_to_buffer( EXPORTING iv_matnr = lv_matnr ).

      wd_this->go_window->close( ).
    ELSE.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter Item TEXT1'
          element        = lo_el_stpo
          attribute_name = 'POTX1'.
    ENDIF.
  ENDIF.


ENDMETHOD.

  METHOD onactionitem.

    DATA ln_stpo          TYPE REF TO if_wd_context_node.
    DATA le_stpo          TYPE REF TO if_wd_context_element.
    DATA ls_stpo          TYPE        wd_this->element_stpo.
    DATA lt_stpo          TYPE        wd_this->elements_stpo.
    DATA lt_stpo1         TYPE        wd_this->elements_stpo.

    DATA ln_stpu          TYPE REF TO if_wd_context_node.
    DATA le_stpu          TYPE REF TO if_wd_context_element.
    DATA ls_stpu          TYPE        wd_this->element_stpu.
    DATA lt_stpu          TYPE        wd_this->elements_stpu.
*  DATA lt_stpu1       TYPE        wd_this->elements_stpu.

    DATA ln_itm_txt       TYPE REF TO if_wd_context_node.
    DATA le_itm_txt       TYPE REF TO if_wd_context_element.
    DATA ls_itm_txt       TYPE        wd_this->element_itm_txt.

    DATA ln_visible_item  TYPE REF TO if_wd_context_node.


    DATA ls_st_stpu TYPE /inowits/mb_stpu_st.

    DATA lv_text    TYPE string.
    DATA lv_lines   TYPE i.
    DATA lv_item1   TYPE uposz.
    DATA lv_flag1   TYPE boolean.
    DATA lv_stlkn   TYPE stlkn.


*        get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

    ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
    ln_stpu         = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
    ln_itm_txt      = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
    ln_visible_item = wd_context->get_child_node( name = wd_this->wdctx_visible_item ).

*  le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).


    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
    le_itm_txt = ln_itm_txt->get_element( ).

    ln_stpo->get_static_attributes_table(
        IMPORTING
          table = lt_stpo ).

*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).

    wd_this->description( zwdevent = wdevent ).
    lv_flag1 = wd_comp_controller->validation( zwdevent = wdevent ).

    IF wd_comp_controller->gv_initial NE 'X'.

      ln_stpo->set_lead_selection( le_stpo ).

      le_stpo->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo ).

      IF ls_stpo-postp NE 'D'
       AND ls_stpo-postp NE 'T'.

*      lv_stlkn = ls_stpo-itmid.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input  = lv_stlkn
*        IMPORTING
*          output = lv_stlkn.

        LOOP AT wd_comp_controller->lt_stpu
          INTO ls_st_stpu
         WHERE stlkn EQ ls_stpo-itmid.

          MOVE-CORRESPONDING ls_st_stpu TO ls_stpu.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = ls_stpu-uposz
            IMPORTING
              output = ls_stpu-uposz.

          ls_stpu-read_item = abap_true.

          APPEND ls_stpu TO lt_stpu.

        ENDLOOP.

        SORT lt_stpu ASCENDING BY uposz.

        DESCRIBE TABLE lt_stpu LINES lv_lines.

        READ TABLE lt_stpu
          INTO ls_stpu
         INDEX lv_lines.

        lv_item1 = ls_stpu-uposz.




*    DESCRIBE TABLE lt_stpo LINES lv_lines.
*
*    READ TABLE lt_stpo
*      INTO ls_stpo
*      INDEX lv_lines.
*
*    CLEAR lv_lines.
*
*    FREE lt_stpu1.
*
*    MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.
*
*    LOOP AT lt_stpu INTO ls_stpu WHERE upmng NE '0.000'.
*
*      READ TABLE lt_stpu1 TRANSPORTING NO FIELDS
*      WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.
*
*      IF sy-subrc NE 0.
*        APPEND ls_stpu TO wd_comp_controller->lt_stpu.
*        APPEND ls_stpu TO wd_comp_controller->lt_stpu1.
*      ELSE.
*
*        MOVE-CORRESPONDING  ls_stpu TO ls_st_stpu.
*
*        MODIFY wd_comp_controller->lt_stpu FROM ls_st_stpu
*        TRANSPORTING uposz upmng ebort uptxt item
*        WHERE item = ls_st_stpu-item AND uposz = ls_st_stpu-uposz.
*
*      ENDIF.
*
*    ENDLOOP.
*
*    FREE lt_stpu.
*
*    MOVE wd_comp_controller->lt_stpu TO lt_stpu.
*
*    DELETE lt_stpu WHERE item NE ls_stpo-posnr.
*
*    DESCRIBE TABLE lt_stpu LINES lv_lines.
*
        CLEAR ls_stpu.
*
        DO 10 TIMES.

          lv_item1 = lv_item1 + 1.

*      IF lv_lines LT sy-index.

          ls_stpu-uposz     = lv_item1.
          ls_stpu-item      = ls_stpo-item.
          ls_stpu-read_item = abap_false.
          ls_stpu-stlkn     = ls_stpo-itmid."lv_stlkn.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = ls_stpu-uposz
            IMPORTING
              output = ls_stpu-uposz.

          APPEND ls_stpu TO lt_stpu.

          CLEAR ls_stpu.

*      ENDIF.

        ENDDO.

        ln_stpu->bind_table( lt_stpu ).

        ln_visible_item->set_attribute(
          EXPORTING
            name  = 'VISI_SUB_ITEM'
            value = abap_true ).

      ELSE.

        ln_visible_item->set_attribute(
          EXPORTING
            name  = 'VISI_SUB_ITEM'
            value = abap_false ).

      ENDIF.

*    CLEAR lt_stpu1.

      IF le_stpo IS NOT INITIAL.


        DATA lo_window_manager TYPE REF TO if_wd_window_manager.
        DATA lo_api_component  TYPE REF TO if_wd_component.
        DATA lo_window         TYPE REF TO if_wd_window.

        lo_api_component  = wd_comp_controller->wd_get_api( ).
        lo_window_manager = lo_api_component->get_window_manager( ).
        lo_window         = lo_window_manager->create_window(
                           window_name            = 'W_ITEM'
*                    title                  =
*                    close_in_any_case      = abap_true
                           message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                           close_button           = abap_false
                           button_kind            = if_wd_window=>co_buttons_none
                           message_type           = if_wd_window=>co_msg_type_none
                           default_button         = if_wd_window=>co_button_none
                           ).

        lo_window->open( ).

        wd_comp_controller->lv_win_item = lo_window.

      ENDIF.

    ENDIF.

**  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
**  DATA le_show_tbl TYPE REF TO if_wd_context_element.
**  DATA ls_show_tbl TYPE        wd_this->element_show_tbl.
**
**  DATA ln_stpo TYPE REF TO if_wd_context_node.
**  DATA le_stpo TYPE REF TO if_wd_context_element.
**  DATA ls_stpo TYPE        wd_this->element_stpo.
**  DATA lt_stpo TYPE        wd_this->elements_stpo.
**
**  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
**  DATA le_stpo_in TYPE REF TO if_wd_context_element.
**  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
**  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.
**
**  DATA ln_visi TYPE REF TO if_wd_context_node.
**  DATA le_visi TYPE REF TO if_wd_context_element.
**  DATA ls_visi TYPE wd_this->element_visi.
**  DATA lv_bool TYPE wd_this->element_visi-bool.
**
**  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
**  le_visi = ln_visi->get_element( ).
**
**  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
**  le_show_tbl = ln_show_tbl->get_element( ).
**
**  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
**  le_stpo = ln_stpo->get_element( ).
**
**  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
**  le_stpo_in = ln_stpo_in->get_element( ).
**
**  ln_stpo->get_static_attributes_table(
**    IMPORTING
**      table = lt_stpo ).
**
**  DATA ln_stpu TYPE REF TO if_wd_context_node.
**  DATA le_stpu TYPE REF TO if_wd_context_element.
**  DATA ls_stpu TYPE wd_this->element_stpu.
**  DATA lt_stpu TYPE wd_this->elements_stpu.
**  DATA lt_stpu1 TYPE wd_this->elements_stpu.
**
**  DATA ln_itm_txt TYPE REF TO if_wd_context_node.
**  DATA le_itm_txt TYPE REF TO if_wd_context_element.
**  DATA ls_itm_txt TYPE wd_this->element_itm_txt.
**
**  DATA lv_text TYPE string.
**
**  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
**  ln_itm_txt = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
**  le_itm_txt = ln_itm_txt->get_element( ).
**
**  le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).
**
**  le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**
**  le_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).
**
**  LOOP AT lt_stpo INTO ls_stpo.
**
**    le_stpo->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_stpo ).
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**      EXPORTING
**        input  = ls_stpo-idnrk
**      IMPORTING
**        output = ls_stpo-idnrk.
**
**    CONCATENATE 'The selected item : ' ls_stpo-posnr 'for the component is : '
**     ls_stpo-idnrk '( Item category is' ls_stpo-postp ')' INTO lv_text SEPARATED BY space.
**
**    le_itm_txt->set_attribute( EXPORTING name = 'TEXT' value = lv_text ).
**
**  ENDLOOP.
**
**  ln_stpo_in->bind_structure( ls_stpo_in ).
**
**  DATA lv_lines TYPE i.
**  DATA lv_item1 TYPE numc4.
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
***
***  le_stpu = ln_stpu->get_lead_selection( ).
***
***  CALL METHOD ln_stpu->get_selected_elements( ).
**
***  LOOP AT lt_stpo INTO ls_stpo.
***
***    le_stpo = ln_stpo->get_element( index = -1 ).
***    le_stpo   = ln_stpo->get_lead_selection( ).
***
***    CALL METHOD le_stpo->get_static_attributes
***      IMPORTING
***        static_attributes = ls_stpo.
**
***    le_stpo_in = ln_stpo_in->get_lead_selection( ).
***
***    CALL METHOD ln_stpo_in->get_selected_elements( ).
**
***    MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
***    MOVE ls_stpo-posnr TO ls_stpo-item.
**
**
***  ln_stpu->get_static_attributes_table(
***    IMPORTING
***      table = lt_stpu ).
**
***  CLEAR:lt_stpu1.
***  LOOP AT lt_stpu INTO ls_stpu.
***
***    DO 1 TIMES.
***
***      MOVE ls_stpo_in-posnr TO ls_stpu-item.
***
***      IF ls_stpu-item = ls_stpo_in-posnr.
***
***        MOVE ls_stpu-uposz TO ls_stpu-uposz.
***
***        APPEND ls_stpu TO lt_stpu1.
***
***        CLEAR ls_stpu.
***
***      ELSE.
***
***        DO 1 TIMES.
***
***          DATA lv_item1 TYPE numc4.
***
***          lv_item1 = lv_item1 + 1.
***
***          ls_stpu-uposz = lv_item1.
***
***          APPEND ls_stpu TO lt_stpu1.
***
***        ENDDO.
***
***        ln_stpu->invalidate( ).
***
***      ENDIF.
***
***    ENDDO.
***
***  ENDLOOP.
**
***
***  DELETE lt_stpu1 WHERE item = '000000'.
***
***  DELETE lt_stpu WHERE item = '000000'.


*    DATA ln_stpo          TYPE REF TO if_wd_context_node.
*    DATA le_stpo          TYPE REF TO if_wd_context_element.
*    DATA ls_stpo          TYPE        wd_this->element_stpo.
*    DATA lt_stpo          TYPE        wd_this->elements_stpo.
*    DATA lt_stpo1         TYPE        wd_this->elements_stpo.
*
*    "Added by Abhi on 6/Oct/15.
**    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
**    DATA lo_el_bom_items TYPE REF TO if_wd_context_element.
**
**    DATA lt_bom_items TYPE wd_this->elements_bom_items.
**    DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*    DATA ln_stpu          TYPE REF TO if_wd_context_node.
*    DATA le_stpu          TYPE REF TO if_wd_context_element.
*    DATA ls_stpu          TYPE        wd_this->element_stpu.
*    DATA lt_stpu          TYPE        wd_this->elements_stpu.
*
*    DATA ln_itm_txt       TYPE REF TO if_wd_context_node.
*    DATA le_itm_txt       TYPE REF TO if_wd_context_element.
*    DATA ls_itm_txt       TYPE        wd_this->element_itm_txt.
*
*    DATA ln_visible_item  TYPE REF TO if_wd_context_node.
*    DATA ls_st_stpu TYPE /inowits/mb_stpu_st.
*
*    DATA lv_text    TYPE string.
*    DATA lv_lines   TYPE i.
*    DATA lv_item1   TYPE uposz.
*    DATA lv_flag1   TYPE boolean.
*    DATA lv_stlkn   TYPE stlkn.
*
*    DATA LS_BOM_ZTABLE TYPE LINE OF /INOWITS/MLB_ALL_TT.
*
*
**        get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
**    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
**    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).
*
*    ln_stpo         = wd_context->get_child_node( name = 'STPO' ) .
*    ln_stpu         = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*    ln_itm_txt      = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
*    ln_visible_item = wd_context->get_child_node( name = wd_this->wdctx_visible_item ).
*
*    le_stpo    = wdevent->get_context_element( 'CONTEXT_ELEMENT' )."ln_stpo->get_element( ).
*    le_itm_txt = ln_itm_txt->get_element( ).
*
*    ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
**    DELETE LT_STPO WHERE idnrk IS INITIAL.
**
**    LOOP AT wd_comp_controller->gt_bom_ztable INTO ls_bom_ztable.
**      READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = LS_BOM_ZTABLE-idnrk.
**      IF SY-subrc EQ 0.
**        MOVE-CORRESPONDING LS_BOM_ZTABLE to ls_stpo.
**        MODIFY lt_stpo FROM LS_STPO INDEX SY-tabix.
**        ELSE.
**           MOVE-CORRESPONDING LS_BOM_ZTABLE to ls_stpo.
**          APPEND ls_stpo to lt_stpo.
**      ENDIF.
**    ENDLOOP.
**
**    ln_stpo->bind_table( EXPORTING new_items = lt_stpo ).
*
**    lo_el_bom_items = lo_nd_bom_items->get_lead_selection( ).
**
**      lo_el_bom_items->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_bom_items ).
*
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input         = ls_bom_items-idnrk
**       IMPORTING
**         OUTPUT        = ls_bom_items-idnrk.
*
**      READ TABLE lt_stpo TRANSPORTING NO FIELDS WITH KEY idnrk = ls_bom_items-idnrk.
**      IF SY-subrc EQ 0.
**        ln_stpo->set_lead_selection_index( EXPORTING index = SY-tabix ).
**      ENDIF.
*
**    lv_flag1 = wd_comp_controller->validation( zwdevent = wdevent ). "Comm
*
*    IF wd_comp_controller->gv_initial NE 'X'.
*
*
*
**      le_stpo->get_static_attributes(
**        IMPORTING
**          static_attributes = ls_stpo ).
*
*      IF ls_bom_items-postp NE 'D'
*       AND ls_bom_items-postp NE 'T'.
*
*        LOOP AT wd_comp_controller->lt_stpu
*          INTO ls_st_stpu
*         WHERE stlkn EQ ls_stpo-itmid.
*
*          MOVE-CORRESPONDING ls_st_stpu TO ls_stpu.
*
*          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*            EXPORTING
*              input  = ls_stpu-uposz
*            IMPORTING
*              output = ls_stpu-uposz.
*
*          ls_stpu-read_item = abap_true.
*
*          APPEND ls_stpu TO lt_stpu.
*
*        ENDLOOP.
*
*        SORT lt_stpu ASCENDING BY uposz.
*
*        DESCRIBE TABLE lt_stpu LINES lv_lines.
*
*        READ TABLE lt_stpu
*          INTO ls_stpu
*         INDEX lv_lines.
*
*        lv_item1 = ls_stpu-uposz.
*
*
*
*
*
*        CLEAR ls_stpu.
**
*        DO 10 TIMES.
*
*          lv_item1 = lv_item1 + 1.
*
**      IF lv_lines LT sy-index.
*
*          ls_stpu-uposz     = lv_item1.
*          ls_stpu-item      = ls_stpo-item.
*          ls_stpu-read_item = abap_false.
*          ls_stpu-stlkn     = ls_stpo-itmid."lv_stlkn.
*
*          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*            EXPORTING
*              input  = ls_stpu-uposz
*            IMPORTING
*              output = ls_stpu-uposz.
*
*          APPEND ls_stpu TO lt_stpu.
*
*          CLEAR ls_stpu.
*
*
*        ENDDO.
*
*        ln_stpu->bind_table( lt_stpu ).
*
*        ln_visible_item->set_attribute(
*          EXPORTING
*            name  = 'VISI_SUB_ITEM'
*            value = abap_true ).
*
*      ELSE.
*
*        ln_visible_item->set_attribute(
*          EXPORTING
*            name  = 'VISI_SUB_ITEM'
*            value = abap_false ).
*
*      ENDIF.
*
**    CLEAR lt_stpu1.
*
*      IF lo_el_bom_items IS NOT INITIAL.
*
*
*        DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*        DATA lo_api_component  TYPE REF TO if_wd_component.
*        DATA lo_window         TYPE REF TO if_wd_window.
*
*        lo_api_component  = wd_comp_controller->wd_get_api( ).
*        lo_window_manager = lo_api_component->get_window_manager( ).
*        lo_window         = lo_window_manager->create_window(
*                           window_name            = 'W_ITEM'
**                    title                  =
**                    close_in_any_case      = abap_true
*                           message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                           close_button           = abap_false
*                           button_kind            = if_wd_window=>co_buttons_none
*                           message_type           = if_wd_window=>co_msg_type_none
*                           default_button         = if_wd_window=>co_button_none
*                           ).
*
*        lo_window->open( ).
*
*        wd_comp_controller->lv_win_item = lo_window.
*
*      ENDIF.
*
*    ENDIF.


  ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONOK .
   DATA lo_nd_stpu TYPE REF TO if_wd_context_node.

  DATA lt_stpu TYPE wd_this->elements_stpu.

  lo_nd_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).

  lo_nd_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).
endmethod.

METHOD onactionon_desc_click .

  DATA: lr_element TYPE REF TO if_wd_context_element,
        ls_sel_bom TYPE wd_this->element_stpo.

  "Added on 29/Oct/15.
  DATA lo_nd_mlb_rm_visi TYPE REF TO if_wd_context_node.

  lo_nd_mlb_rm_visi = wd_context->get_child_node( name = wd_this->wdctx_visi_mlb_rm ).

  IF wd_this->gv_val_err IS INITIAL.

    lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

    lr_element->get_static_attributes(
    IMPORTING static_attributes = ls_sel_bom ).

    IF ls_sel_bom-postp = 'T' or ls_sel_bom-postp = 'D'
      OR ls_sel_bom-postp = 'K'.
      EXIT.
    ENDIF.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input         = ls_sel_bom-idnrk
     IMPORTING
       OUTPUT        = ls_sel_bom-idnrk.

    READ TABLE wd_comp_controller->gt_matnr
    TRANSPORTING NO FIELDS WITH KEY matnr = ls_sel_bom-idnrk.

    IF sy-subrc EQ 4 .

*      IF wd_comp_controller->gv_app EQ 'MLC' OR
*        wd_comp_controller->gv_app EQ 'MLB'.
        wd_this->add_matnr( iv_matnr = ls_sel_bom-idnrk ).
        wd_this->disp_child_nodes( iv_matnr = ls_sel_bom-idnrk ).
        "Added on 29/Oct/15.
        lo_nd_mlb_rm_visi->set_attribute( EXPORTING name = 'VISI' VALUE = abap_true ).
        "End
*    ENDIF.

*    IF sy-subrc EQ 0 .
      ELSE.

*        IF wd_comp_controller->gv_app EQ 'MLD'.
*          wd_this->add_matnr( iv_matnr = ls_sel_bom-idnrk ).
*          wd_this->disp_child_nodes( iv_matnr = ls_sel_bom-idnrk ).
*        ENDIF.

*        IF wd_comp_controller->gv_app EQ 'MLC' OR wd_comp_controller->gv_app EQ 'MLB'.
          wd_this->open_cs03( iv_matnr = ls_sel_bom-idnrk ).
          EXIT.
*        ENDIF.
      ENDIF.
    ENDIF.
  ENDMETHOD.

METHOD onactionopen_mm03 .
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA lv_url            TYPE string.
  DATA lv_werks          TYPE /inowits/mb_mast-werks.
  DATA lv_matnr          TYPE matnr.
  DATA lv_stlan          TYPE stlan.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_transid        TYPE /inowits/transid.

  DATA lv_out_host       TYPE string.
  DATA lv_out_port       TYPE string.
  DATA lv_out_protocol   TYPE string.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_el_stpo = lo_nd_stpo->get_lead_selection( ).

  IF lo_el_stpo IS NOT INITIAL.

    lo_el_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).




    lo_api_component  = wd_comp_controller->wd_get_api( ).
    lo_window_manager = lo_api_component->get_window_manager( ).

    lo_api_controller ?= wd_this->wd_get_api( ).
    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

**** Validation for User ID *****

    IF sy-uname IS NOT INITIAL.

      DATA lv_ustyp TYPE xuustyp.

      SELECT SINGLE ustyp FROM usr02 INTO lv_ustyp WHERE bname EQ sy-uname.

      IF lv_ustyp IS NOT INITIAL AND lv_ustyp NE 'A'.

        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'You are not authorized to perform this action'.


      ELSE.

**** End of Code by Reny ****

        CALL METHOD cl_wd_utilities=>construct_wd_url
          EXPORTING
            application_name = 'XK03'
          IMPORTING
            out_host         = lv_out_host
            out_port         = lv_out_port
            out_protocol     = lv_out_protocol.

        CONCATENATE lv_out_protocol '://' lv_out_host ':' lv_out_port '/sap/bc/gui/sap/its/webgui/?&~transaction=*MM03%20RMMG1-MATNR='
        ls_stpo-idnrk" '.;RC29N-WERKS=' lv_werks ';RC29N-STLAN=' lv_stlan '&~NOHEADEROKCODE=1&~OKCODE=ENT1'
        INTO lv_url.

        IF lv_url IS NOT INITIAL.

          lo_window_manager->create_external_window(
          EXPORTING
            url    = lv_url
            RECEIVING
            window = lo_window ).


          lo_window->open( ).

        ENDIF.
      ENDIF.
    ENDIF.
  ENDIF.

ENDMETHOD.

method ONACTIONREMOVE .

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA lv_string TYPE string.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

   DATA: lo_nd_stpo TYPE REF TO if_wd_context_node,
        le_stpo TYPE REF TO if_wd_context_element,
        ls_stpo TYPE wd_this->element_stpo,
        lt_stpo TYPE wd_this->elements_stpo,
        lo_new_element TYPE REF TO if_wd_context_element.

  DATA lv_count TYPE i.
   DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

 lo_api_controller ?= wd_this->wd_get_api( ).
  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).


  CALL METHOD lo_nd_stpo->get_lead_selection
    RECEIVING
      element = le_stpo.

  if le_stpo IS NOT INITIAL.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  lv_string = 'Do you want to delete the row ?'.
  INSERT lv_string INTO TABLE l_text.

  INSERT `Press Yes to continue, No to cancel ?` INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text = l_text button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_question
  window_title = 'Cancel:  Confirmation'
  window_position = if_wd_window=>co_center ).


  l_api = wd_this->wd_get_api( ).
  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES_DELETE'
  action_view = l_api
  is_default_button = abap_true ).


  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_no
  action_name = 'NO'
  action_view = l_api
  is_default_button = abap_false ).

  l_popup->open( ).
  ELSE.
    CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

      CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = ' Please select a Row '.

  ENDIF.
*  DATA: lo_nd_stpo TYPE REF TO if_wd_context_node,
*        le_stpo TYPE REF TO if_wd_context_element,
*        ls_stpo TYPE wd_this->element_stpo,
*        lt_stpo TYPE wd_this->elements_stpo,
*        lo_new_element TYPE REF TO if_wd_context_element.
*
*  DATA lv_count TYPE i.
*  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
*
*  CALL METHOD lo_nd_stpo->get_lead_selection
*    RECEIVING
*      element = le_stpo.
*
*
*  lo_nd_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
**  le_stpo = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
**
**
*  LOOP AT lt_stpo INTO ls_stpo.
*
*    le_stpo->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_stpo ).
*
*  ENDLOOP.
*  DESCRIBE TABLE lt_stpo LINES lv_count.
*  IF lv_count EQ 0.
*    SKIP.
*  ELSEIF lv_count EQ 1.
*
*    lo_nd_stpo = wd_context->get_child_node( name = 'STPO' ).
*
*    FREE lt_stpo.
*    APPEND INITIAL LINE TO lt_stpo.
*    lo_nd_stpo->bind_table( lt_stpo ).
*
*  ELSE.
*    DELETE FROM /inowits/mb_stpo
*     WHERE posnr = ls_stpo-posnr
*     AND transid = ls_stpo-transid."lv_transid.
*
*
*    lo_nd_stpo->remove_element( le_stpo ).
*
*  ENDIF.
*
*
**
**  lo_nd_stpo = wd_context->get_child_node( name = 'STPO' ).
**
**  FREE lt_stpo.
**  APPEND INITIAL LINE TO lt_stpo.
**  lo_nd_stpo->bind_table( lt_stpo ).
*
*
**  le_stpo = lo_nd_stpo->get_element( ).
**  lo_nd_stpo->set_attribute(
**    EXPORTING
**      name  = 'ITEM'
**      VALUE = ' ' ).
**  lo_nd_stpo->bind_table( lt_stpo ).
*
*
**  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_creation_proc .
**  DATA lv_transid TYPE /inowits/transid.
**  DATA lo_componentinterface TYPE REF TO if_wd_component_usage.
**  lo_componentinterface = wd_this->wd_cpuse_process_ui( ).
**
**  IF lo_componentinterface->has_active_component( ) IS INITIAL.
**    lo_componentinterface->create_component( ).
**  ENDIF.
**
**  lo_interfacecontroller =   wd_this->wd_cpifc_process_ui( ).
*
**  lo_interfacecontroller->get_transaction(
**    IMPORTING
**      transid =   lv_transid
**  ).
**
**  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_creation_proc .
**  lo_interfacecontroller =   wd_this->wd_cpifc_process_ui( ).
**
**  DATA lv_transid TYPE /inowits/transid.
**  lv_transid = lo_interfacecontroller->get_transaction(
**  ).
**
**  DATA lo_componentinterface TYPE REF TO if_wd_component_usage.
**  lo_componentinterface = wd_this->wd_cpuse_process_ui( ).
**
**  IF lo_componentinterface->has_active_component( ) IS INITIAL.
**    lo_componentinterface->create_component( ).
**  ENDIF.
**  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_creation_proc .
**  lo_interfacecontroller =   wd_this->wd_cpifc_process_ui( ).
**
**
**
**  DATA lv_transid TYPE /inowits/transid.
**  lv_transid = lo_interfacecontroller->get_transaction(
**  ).
**
**  DATA ln_transaction TYPE REF TO if_wd_context_node.
**  DATA le_transaction TYPE REF TO if_wd_context_element.
**  DATA ls_transaction TYPE        wd_this->element_transaction.
**
**  ln_transaction = wd_context->get_child_node( name = wd_this->wdctx_transaction ).
**  le_transaction = ln_transaction->get_element( ).
**
**  le_transaction->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_transaction ).
**
**  MOVE ls_transaction-trans_id TO lv_transid.

endmethod.

METHOD onactionroadmap_select .

  DATA lo_nd_road_map TYPE REF TO if_wd_context_node.
  DATA lo_el_road_map TYPE REF TO if_wd_context_element.

  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.
  DATA lv_count   TYPE int4.


  DATA lt_road_map TYPE wd_this->elements_road_map.
  DATA ls_road_map TYPE wd_this->element_road_map.

  DATA: lr_element TYPE REF TO if_wd_context_element.
  DATA lv_matnr TYPE matnr. " For Casting.

  DATA lo_nd_road_map_step TYPE REF TO if_wd_context_node.

  DATA lo_el_road_map_step TYPE REF TO if_wd_context_element.
  DATA ls_road_map_step TYPE wd_this->element_road_map_step.

  DATA lo_nd_rm_visi TYPE REF TO if_wd_context_node.

  lo_nd_rm_visi = wd_context->get_child_node( name = wd_this->wdctx_visi_mlb_rm ).

  IF wd_this->gv_val_err IS INITIAL.

    lo_nd_road_map_step = wd_context->get_child_node(
    name = wd_this->wdctx_road_map_step ).

    lo_el_road_map_step = lo_nd_road_map_step->get_element( ).

    lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

    lr_element->get_static_attributes(
    IMPORTING static_attributes = ls_road_map ).

*  lo_el_road_map_step->set_attribute(
*   name = 'STEP' value = 'MLT_ROAD_MAP_CP' ).

    MOVE ls_road_map-desc TO lv_matnr.


    "Delete Road Map items.

    lo_nd_bom_stack = wd_context->get_child_node(
      name = wd_this->wdctx_bom_stack ).

    lo_nd_bom_stack->get_static_attributes_table(
    IMPORTING table = lt_bom_stack ).

    READ TABLE lt_bom_stack INTO ls_bom_stack
    WITH KEY matnr = lv_matnr.

    IF sy-subrc EQ 0.
      MOVE sy-tabix TO lv_count.
      LOOP AT lt_bom_stack INTO ls_bom_stack.
        IF sy-tabix GT lv_count.
          DELETE lt_bom_stack INDEX sy-tabix.
        ENDIF.
      ENDLOOP.
    ENDIF.

    lo_nd_bom_stack->bind_table(
    new_items = lt_bom_stack
    set_initial_elements = abap_true ).

    "Added by ABhi on 29/Oct/15.

    wd_this->add_matnr( ).

    wd_this->disp_child_nodes( iv_matnr = lv_matnr ).

    IF lv_count eq 1.
      lo_nd_rm_visi->set_attribute( EXPORTING name = 'VISI' VALUE = ABAP_FALSE ).
    ENDIF.
  ENDIF.
ENDMETHOD.

method ONACTIONSAVE_ITEMS .

  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.
  DATA lv_stk_lvl TYPE int4.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.

  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).

  lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).

  DESCRIBE TABLE lt_bom_stack LINES lv_stk_lvl.

  READ TABLE lt_bom_stack INTO ls_bom_stack INDEX lv_stk_lvl.
  IF sy-subrc eq 0.
    " Creating Child Item for Sub Item
    wd_comp_controller->save_new_data_to_gt( iv_matnr = ls_bom_stack-matnr ).
  ENDIF.


endmethod.

method ONACTIONSELECT .

*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*
*  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
*  DATA le_stpo_in TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
*
*  ln_stpo    = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  ln_stpo_in = wd_context->get_child_node( name = wd_this->wdctx_stpo_in ).
*
*  le_stpo = ln_stpo->get_element( ).
*  le_stpo_in = ln_stpo_in->get_element( ).
*
*
*  le_stpo->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_stpo ).
*
*  MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
*
*  ln_stpo_in->bind_structure( ls_stpo_in ).
*
*  DATA: context_node TYPE REF TO if_wd_context_node.
*  DATA: it_scarr TYPE STANDARD TABLE OF wd_this->element_stpo,
*        wa_scarr LIKE LINE OF it_scarr.
*  DATA: ld_index TYPE i.
*
**NEW_LEAD_SELECTION should be an importing parameter of the method which was auto created
**There should also be an OLD_LEAD_SELECTION showing the previous selected row!
*  ld_index = new_lead_selection->get_index( ). "get index of row selected
*
*  context_node = wd_context->get_child_node( name = 'STPO').
*  REFRESH: it_scarr.
*
** Get data contained within ABAP web dynpro table
*  context_node->get_static_attributes_table(
*    IMPORTING
*      table = it_scarr ).
*
** Get data contained in currently selected row of an ABAP web dynpro table
*  context_node->get_static_attributes(
*     EXPORTING index = ld_index
*     IMPORTING static_attributes = wa_scarr ).


*  DATA: context_node TYPE REF TO if_wd_context_node.
*
*  DATA: it_scarr TYPE STANDARD TABLE OF wd_this->element_stpo,
*        wa_scarr LIKE LINE OF it_scarr.
*  DATA: ld_element   TYPE REF TO if_wd_context_element.
*
*
*  context_node = wd_context->get_child_node( name = 'STPO').
*  ld_element   = context_node->get_lead_selection( ).
*
*  IF  NOT ld_element IS INITIAL.
*    ld_element->get_static_attributes( IMPORTING
*                                        static_attributes = wa_scarr ).
*  ENDIF.
*
*  context_node->bind_structure( wa_scarr1 ).

*
*  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
*  DATA le_show_tbl TYPE REF TO if_wd_context_element.
*  DATA ls_show_tbl TYPE        wd_this->element_show_tbl.
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.
  DATA lt_stpo1 TYPE        wd_this->elements_stpo.
*
**  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
**  DATA le_stpo_in TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_in1 TYPE        wd_this->element_stpo_in.
*  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.
*
*  DATA ln_visi TYPE REF TO if_wd_context_node.
*  DATA le_visi TYPE REF TO if_wd_context_element.
*  DATA ls_visi TYPE wd_this->element_visi.
*  DATA lv_bool TYPE wd_this->element_visi-bool.
*
*  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
*  le_visi = ln_visi->get_element( ).
*
*  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
*  le_show_tbl = ln_show_tbl->get_element( ).
*
  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ) .
*  le_mast = ln_mast->get_element( ).
*
*  ln_mast->get_static_attributes( IMPORTING static_attributes = ls_mast ).
*
*  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
*  le_stpo_in = ln_stpo_in->get_element( ).
*
  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA ln_stpu TYPE REF TO if_wd_context_node.
  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE wd_this->element_stpu.
  DATA lt_stpu TYPE wd_this->elements_stpu.
  DATA lt_stpu1 TYPE wd_this->elements_stpu.

  DATA ln_itm_txt TYPE REF TO if_wd_context_node.
  DATA le_itm_txt TYPE REF TO if_wd_context_element.
  DATA ls_itm_txt TYPE wd_this->element_itm_txt.

  DATA ls_st_stpu TYPE /inowits/mb_stpu_st.

  DATA lv_text TYPE string.
*        get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  ln_itm_txt = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
  le_itm_txt = ln_itm_txt->get_element( ).

  le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

*  le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*  ln_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).
*
***  LOOP AT lt_stpo INTO ls_stpo.
***
***    ln_stpo->get_static_attributes(
***    IMPORTING
***      static_attributes = ls_stpo ).
*
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**      EXPORTING
**        input  = ls_stpo-idnrk
**      IMPORTING
**        output = ls_stpo-idnrk.
**
**    CONCATENATE 'The selected item : ' ls_stpo-posnr 'for the component is : '
**     ls_stpo-idnrk '( Item category is' ls_stpo-postp ')' INTO lv_text SEPARATED BY space.
**
**    le_itm_txt->set_attribute( EXPORTING name = 'TEXT' value = lv_text ).
**
**    IF first_time = abap_true.
**
**    ELSE.
**      IF ls_stpo-postp = 'L' ."AND ls_stpo-postp > 1.
**
***        report message
***        CALL METHOD lo_message_manager->report_attribute_error_message
***          EXPORTING
***            message_text   = 'Please fill the recursive allowed check box'
***            element        = le_stpo_in
***            attribute_name = 'REKRS'.
**
***        le_stpo_in->set_attribute(
***              EXPORTING
***                name  = 'REKRS'
***                value = 'X' ).
**
**      ELSEIF ls_stpo-postp = 'C' ."AND ls_stpo-postp > 1.
***        report message
***        CALL METHOD lo_message_manager->report_attribute_error_message
***          EXPORTING
***            message_text   = 'Please fill the recursive allowed check box'
***            element        = le_stpo_in
***            attribute_name = 'REKRS'.
**
***        le_stpo_in->set_attribute(
***              EXPORTING
***                name  = 'REKRS'
***                value = 'X' ).
**      ENDIF.
**
**    ENDIF.
***    IF ls_stpo-postp = 'L' ."AND ls_stpo-postp > 1.
***
***      le_stpo_in->set_attribute(
***            EXPORTING
***              name  = 'REKRS'
***              value = 'X' ).
***
***    ELSEIF ls_stpo-postp = 'C' ."AND ls_stpo-postp > 1.
***
***      le_stpo_in->set_attribute(
***            EXPORTING
***              name  = 'REKRS'
***              value = 'X' ).
***    ENDIF.
*
***  ENDLOOP.
*
*
*  IF ls_stpo_in-idnrk = ls_mast-matnr.
*
**        report message
**    CALL METHOD lo_message_manager->report_attribute_error_message
**      EXPORTING
**        message_text   = 'Please fill the recursive allowed check box'
**        element        = le_stpo_in
**        attribute_name = 'REKRS'.
**
*
*  ENDIF.
**  IF ls_stpo_in-rekrs IS NOT INITIAL.
**
**
**    le_stpo_in->set_attribute(
**      EXPORTING
**        name  = 'REKRS'
**        value = 'X' ).
**
**  ENDIF.
**  MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
**  ln_stpo_in->bind_structure( ls_stpo_in ).
******************************************************************************
*  MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
*
*  APPEND ls_stpo_in TO lt_stpo_in.
*
**  MOVE wd_comp_controller->lt_stpo to lt_stpo_in.
*  MOVE lt_stpo_in TO wd_comp_controller->lt_stpo.
*
**
**  APPEND ls_stpo_in TO lt_stpo1.
**
*  DATA lv_lines1 TYPE i.
*  DATA lv_item2 TYPE numc4.
**MOVE lt_stpo_in TO wd_comp_controller->lt_stpo.
*  MOVE wd_comp_controller->lt_stpo to lt_stpo_in.
*  READ TABLE lt_stpo_in INTO ls_stpo_in1 WITH KEY posnr = ls_stpo_in-posnr.
*  IF sy-subrc = 0.
*
*    MOVE-CORRESPONDING ls_stpo_in1 TO ls_stpo_in.
*    ln_stpo_in->bind_structure( ls_stpo_in ).
*    MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
*
*    IF ls_stpo-menge NE '0.000' OR ls_stpo_in-rekrs IS NOT  INITIAL.
*
*      DESCRIBE TABLE lt_stpo LINES lv_lines1.
*
*      CLEAR ls_stpo.
*
*      DO 17 TIMES.
*
*        lv_item2 = lv_item2 + 1.
*
*        IF lv_lines1 GT sy-index.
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
*    ENDIF.
*
*  ENDIF.
********************************************************************************
  DATA lv_lines TYPE i.
  DATA lv_item1 TYPE numc4.

  DESCRIBE TABLE lt_stpo LINES lv_lines.

  READ TABLE lt_stpo
    INTO ls_stpo
    INDEX lv_lines.

  CLEAR lv_lines.

  FREE lt_stpu1.

  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.

  LOOP AT lt_stpu INTO ls_stpu WHERE upmng NE '0.000'.

    READ TABLE lt_stpu1 TRANSPORTING NO FIELDS
    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.

    IF sy-subrc NE 0.
      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
      APPEND ls_stpu TO wd_comp_controller->lt_stpu1.
    ELSE.

      MOVE-CORRESPONDING ls_stpu TO ls_st_stpu.

      MODIFY wd_comp_controller->lt_stpu FROM ls_st_stpu
      TRANSPORTING uposz upmng ebort uptxt item
      WHERE item = ls_st_stpu-item AND uposz = ls_st_stpu-uposz.

    ENDIF.

  ENDLOOP.

  FREE lt_stpu.

  MOVE wd_comp_controller->lt_stpu TO lt_stpu.

  DELETE lt_stpu WHERE item NE ls_stpo-posnr.

  DESCRIBE TABLE lt_stpu LINES lv_lines.

  CLEAR ls_stpu.

  DO 10 TIMES.

    lv_item1 = lv_item1 + 1.

    IF lv_lines LT sy-index.

      ls_stpu-uposz = lv_item1.
      ls_stpu-item  = ls_stpo-posnr.

      APPEND ls_stpu TO lt_stpu.

      CLEAR ls_stpu.

    ENDIF.

  ENDDO.

  ln_stpu->bind_table( new_items =  lt_stpu
   set_initial_elements = abap_true ).

  CLEAR lt_stpu1.

  IF le_stpo IS NOT INITIAL.


    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.

    lo_api_component  = wd_comp_controller->wd_get_api( ).
    lo_window_manager = lo_api_component->get_window_manager( ).
    lo_window         = lo_window_manager->create_window(
                       window_name            = 'W_ITEM'
*                    title                  =
*                    close_in_any_case      = abap_true
                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                       close_button           = abap_false
                       button_kind            = if_wd_window=>co_buttons_ok
                       message_type           = if_wd_window=>co_msg_type_none
                       default_button         = if_wd_window=>co_button_ok
                       ).

    lo_window->open( ).

  ENDIF.

*  le_show_tbl->get_static_attributes( IMPORTING  static_attributes = ls_show_tbl ).
*
*  IF ls_show_tbl-graph_visible = 'X'.
*    ls_show_tbl-tbl_visible = 'X'.
*    ls_show_tbl-graph_visible = ''.
*    ls_show_tbl-text = 'Show Item'.
*    ls_show_tbl-icon = 'ICON_DETAIL'.
*
*    le_visi->set_attribute(
*       name =  `BOOL`
*       value = abap_true ).
**       value = abap_false ).
*
*  ELSEIF ls_show_tbl-tbl_visible = 'X'.
*
*    le_visi->set_attribute(
*       name =  `BOOL`
*       value = abap_true ).
**       value = abap_true ).
*
*    ls_show_tbl-graph_visible = 'X'.
*    ls_show_tbl-tbl_visible = ''.
*    ls_show_tbl-text = 'Hide Item'.
*    ls_show_tbl-icon = 'ICON_DETAIL'.
*
*  ENDIF.
*
*  le_show_tbl->set_static_attributes( static_attributes = ls_show_tbl ).
**
*
**  wd_comp_controller->item_detail( ).
*
endmethod.

METHOD onactionset_data .
  " Set Modified Flag
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.

  DATA lt_bom_items TYPE wd_this->elements_bom_items.
  DATA ls_bom_items TYPE wd_this->element_bom_items.
  FIELD-SYMBOLS <fs_bom_items> TYPE wd_this->element_bom_items.

  DATA lv_err TYPE boolean.
  DATA lv_matnr TYPE matnr.

  DATA: lr_element TYPE REF TO if_wd_context_element,
        ls_sel_bom TYPE wd_this->element_bom_items.


  lr_element = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  lo_nd_bom_items = wd_context->get_child_node(
  name = wd_this->wdctx_bom_items ).

  lr_element->get_static_attributes(
  IMPORTING static_attributes = ls_sel_bom ).

  IF ls_sel_bom-ktext IS NOT INITIAL.

    lo_nd_bom_items->get_static_attributes_table(
    IMPORTING table = lt_bom_items ).

    "Added on 7/Oct/15.
    LOOP AT lt_bom_items ASSIGNING <fs_bom_items>.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input         = <fs_bom_items>-idnrk
       IMPORTING
         OUTPUT        = <fs_bom_items>-idnrk
                .
    ENDLOOP.

    " Check weather the material data alrdy exist

*    READ TABLE lt_bom_items INTO ls_bom_items
*      WITH KEY old_comp = ls_sel_bom-old_comp.

    READ TABLE lt_bom_items INTO ls_bom_items
    WITH KEY idnrk = ls_sel_bom-old_comp.

    IF sy-subrc EQ 0.
      "User has not modified component Number (Matnr )field
*      IF ls_bom_items-idnrk eq ls_bom_items-old_comp AND
*        ls_bom_items-meins EQ ls_sel_bom-meins
*        AND ls_bom_items-menge EQ ls_sel_bom-menge. 16/jUNE

      "User as not modified any field so no need to save
    ELSE.
*        User as modified some field.
"Commented by Abhi on 16/Nov/15.
*      wd_comp_controller->modify_buffer(
*        EXPORTING io_element =    lr_element
*          iv_old_matnr = ls_sel_bom-old_comp
*          IMPORTING ev_errors = lv_err
*      ).

    ENDIF. " 16/JUNE

  ELSE.
*  wd_comp_controller->comp_modified_flag( EXPORTING ls_sel_bom = ls_sel_bom ).
    wd_comp_controller->set_mat_details( ).
    wd_this->read_top_stack( IMPORTING ev_matnr =  lv_matnr ).
    wd_comp_controller->save_new_data_to_gt( iv_matnr = lv_matnr ).

  ENDIF.

  wd_comp_controller->set_status( ).
ENDMETHOD.

method ONACTIONSTATUS .
  wd_this->onactionon_desc_click( EXPORTING wdevent = wdevent ).
endmethod.

method ONACTIONSUBITEM .

  DATA ln_visi TYPE REF TO if_wd_context_node.
  DATA le_visi TYPE REF TO if_wd_context_element.
  DATA ls_visi TYPE        wd_this->element_visi.

  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
  le_visi = ln_visi->get_element( ).


  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
  DATA le_show_tbl TYPE REF TO if_wd_context_element.
  DATA ls_show_tbl TYPE        wd_this->element_show_item.

  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_ITEM' ) .
  le_show_tbl = ln_show_tbl->get_element( ).

  le_show_tbl->get_static_attributes( IMPORTING  static_attributes = ls_show_tbl ).

  IF ls_show_tbl-graph_visible = 'X'.
    ls_show_tbl-tbl_visible = 'X'.
    ls_show_tbl-graph_visible = ''.
    ls_show_tbl-text = 'Show SubItem'.
    ls_show_tbl-sitem = 'ICON_BOM_SUB_ITEM'.

*    le_visi->set_attribute(
*       name =  `BOOL`
*       value = abap_false ).

    le_visi->set_attribute(
      EXPORTING
        name = 'BOOL'
        value = abap_false ).

  ELSEIF ls_show_tbl-tbl_visible = 'X'.

    le_visi->set_attribute(
       name =  `BOOL`
       value = abap_true ).

*    le_visi->set_attribute(
*      EXPORTING
*        name = 'SUBITEM'
*        value = abap_true ).

    ls_show_tbl-graph_visible = 'X'.
    ls_show_tbl-tbl_visible = ''.
    ls_show_tbl-text = 'Hide SubItem'.
    ls_show_tbl-sitem = 'ICON_BOM_SUB_ITEM'.

  ENDIF.

  le_show_tbl->set_static_attributes( static_attributes = ls_show_tbl ).

*
*  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
*  DATA le_show_tbl TYPE REF TO if_wd_context_element.
*  DATA ls_show_tbl TYPE        wd_this->element_show_tbl.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

*  DATA ln_visi TYPE REF TO if_wd_context_node.
*  DATA le_visi TYPE REF TO if_wd_context_element.
*  DATA ls_visi TYPE wd_this->element_visi.
*  DATA lv_bool TYPE wd_this->element_visi-bool.

  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
  le_visi = ln_visi->get_element( ).

  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
  le_show_tbl = ln_show_tbl->get_element( ).

  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
  le_stpo_in = ln_stpo_in->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA ln_stpu TYPE REF TO if_wd_context_node.
  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE wd_this->element_stpu.
  DATA lt_stpu TYPE wd_this->elements_stpu.
  DATA lt_stpu1 TYPE wd_this->elements_stpu.

  DATA ls_st_stpu TYPE /inowits/mb_stpu_st.

  DATA ln_itm_txt TYPE REF TO if_wd_context_node.
  DATA le_itm_txt TYPE REF TO if_wd_context_element.
  DATA ls_itm_txt TYPE wd_this->element_itm_txt.

  DATA lv_text TYPE string.

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  ln_itm_txt = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
  le_itm_txt = ln_itm_txt->get_element( ).

  le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

  le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  le_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).

  LOOP AT lt_stpo INTO ls_stpo.

    le_stpo->get_static_attributes(
    IMPORTING
      static_attributes = ls_stpo ).
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = ls_stpo-idnrk
      IMPORTING
        output = ls_stpo-idnrk.

    CONCATENATE 'The selected item : ' ls_stpo-posnr 'for the component is : '
     ls_stpo-idnrk '( Item category is' ls_stpo-postp ')' INTO lv_text SEPARATED BY space.

    le_itm_txt->set_attribute( EXPORTING name = 'TEXT' value = lv_text ).

  ENDLOOP.

  ln_stpo_in->bind_structure( ls_stpo_in ).

  DATA lv_lines TYPE i.
  DATA lv_item1 TYPE numc4.

  FREE lt_stpu1.

  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.

  LOOP AT lt_stpu INTO ls_stpu WHERE upmng NE '0.000'.

    READ TABLE lt_stpu1 TRANSPORTING NO FIELDS
    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.

    IF sy-subrc NE 0.
      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
    ELSE.

      MOVE-CORRESPONDING ls_stpu TO ls_st_stpu.

      MODIFY wd_comp_controller->lt_stpu FROM ls_st_stpu
      TRANSPORTING uposz upmng ebort uptxt item
      WHERE item = ls_stpu-item AND uposz = ls_stpu-uposz.

    ENDIF.

  ENDLOOP.

  FREE lt_stpu.

  MOVE wd_comp_controller->lt_stpu TO lt_stpu.

  DELETE lt_stpu WHERE item NE ls_stpo_in-posnr.

  DESCRIBE TABLE lt_stpu LINES lv_lines.

  CLEAR ls_stpu.

  DO 10 TIMES.

    lv_item1 = lv_item1 + 1.

    IF lv_lines LT sy-index.

      ls_stpu-uposz = lv_item1.
      ls_stpu-item  = ls_stpo_in-posnr.

      APPEND ls_stpu TO lt_stpu.

      CLEAR ls_stpu.

    ENDIF.

  ENDDO.

  ln_stpu->bind_table( new_items =  lt_stpu
   set_initial_elements = abap_true ).

  CLEAR lt_stpu1.

*  le_show_tbl->set_attribute( EXPORTING name = 'SITEM' value = ls_show_tbl-sitem ).
*
*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*  DATA lt_stpo TYPE        wd_this->elements_stpo.
*
*  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
*  DATA le_stpo_in TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
*  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.
*
*  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
*  le_stpo = ln_stpo->get_element( ).
*
*  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
*  le_stpo_in = ln_stpo_in->get_element( ).
*
*  ln_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
*
*  LOOP AT lt_stpo INTO ls_stpo.
*
*    le_stpo = ln_stpo->get_element( index = -1 ).
*    le_stpo   = ln_stpo->get_lead_selection( ).
*
*    CALL METHOD le_stpo->get_static_attributes
*      IMPORTING
*        static_attributes = ls_stpo.
*
*    DATA ln_stpu TYPE REF TO if_wd_context_node.
*    DATA le_stpu TYPE REF TO if_wd_context_element.
*    DATA ls_stpu TYPE wd_this->element_stpu.
*    DATA lt_stpu TYPE wd_this->elements_stpu.
*
*    ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*    le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*    le_stpo_in = ln_stpo_in->get_lead_selection( ).
*
*    CALL METHOD ln_stpo_in->get_selected_elements( ).
*
*    le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*    le_stpu = ln_stpu->get_lead_selection( ).
*
*    CALL METHOD ln_stpo_in->get_selected_elements( ).
*
*    IF ls_stpo-idnrk IS NOT INITIAL.
*
*      MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
*
*    ELSE.
**      DO 1 TIMES.
**        DATA lv_item1  TYPE numc4.
**
**        lv_item1 = lv_item1 + 1.
**
**        ls_stpu-uposz = lv_item1.
**        APPEND ls_stpu TO lt_stpu.
***        APPEND INITIAL LINE TO lt_stpu.
**
**      ENDDO.
*
**      ln_stpu->invalidate( ).
*
**      DELETE ADJACENT DUPLICATES FROM lt_stpu COMPARING uposz.
**      ln_stpu->bind_table( new_items =  lt_stpu
**       set_initial_elements = abap_false ).
*
*    ENDIF.
*
*  ENDLOOP.
*
*  ln_stpo_in->bind_structure( ls_stpo_in ).
*
**  ln_stpu->bind_table( lt_stpu ).
*
*
**
**  DATA ln_stpo  TYPE REF TO if_wd_context_node.
**  DATA le_stpo  TYPE REF TO if_wd_context_element.
**  DATA ls_stpo  TYPE        wd_this->element_stpo.
**  DATA lt_stpo  TYPE        wd_this->elements_stpo.
**
**  DATA ln_stpo_in  TYPE REF TO if_wd_context_node.
**  DATA le_stpo_in  TYPE REF TO if_wd_context_element.
**  DATA ls_stpo_in  TYPE        wd_this->element_stpo_in.
**  DATA lt_stpo_in  TYPE        wd_this->elements_stpo_in.
**
**  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
**  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
**
**  le_stpo = ln_stpo->get_element( ).
**  le_stpo_in = ln_stpo->get_element( ).
**
**  ln_stpo->get_static_attributes_table(
**    IMPORTING
**      table = lt_stpo ).
**
**  LOOP AT lt_stpo INTO ls_stpo.
**
**    IF ls_stpo-posnr IS NOT INITIAL.
**
**      MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
**      APPEND ls_stpo_in TO lt_stpo_in.
**
**      ln_stpo_in->bind_structure( ls_stpo_in ).
**    ENDIF.
**
**  ENDLOOP.
**
***  ln_stpo_in->bind_table( lt_stpo_in ).
**
**  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
**  DATA lo_api_component  TYPE REF TO if_wd_component.
**  DATA lo_window         TYPE REF TO if_wd_window.
**
**  lo_api_component  = wd_comp_controller->wd_get_api( ).
**  lo_window_manager = lo_api_component->get_window_manager( ).
**  lo_window         = lo_window_manager->create_window(
**                     window_name            = 'W_SUBITEM'
***                    title                  =
***                    close_in_any_case      = abap_true
**                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
***                    close_button           = abap_true
**                     button_kind            = if_wd_window=>co_buttons_ok
**                     message_type           = if_wd_window=>co_msg_type_none
**                     default_button         = if_wd_window=>co_button_ok
**                     ).
**
**  lo_window->open( ).

endmethod.

METHOD onactionupload_excel .
  DATA: lv_matnr TYPE matnr,
        lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).


  lo_nd_mast->get_attribute( EXPORTING name = 'MATNR' IMPORTING value = lv_matnr ).
  wd_comp_controller->get_upload_data( ).

  APPEND LINES OF wd_comp_controller->gt_stpo_item
TO lt_stpo.

  lo_nd_stpo->bind_table( new_items = lt_stpo ).


  LOOP AT lt_stpo INTO ls_stpo.
    lo_nd_stpo->set_lead_selection_index( index = sy-tabix ).
*    wd_this->description( ).
    lo_el_stpo = lo_nd_stpo->get_element( ).
    wd_comp_controller->validation( EXPORTING ie_le_stpo = lo_el_stpo ).
  ENDLOOP.

  CLEAR lt_stpo.
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

  LOOP AT lt_stpo INTO ls_stpo.
    READ TABLE wd_comp_controller->gt_stpo_item
    TRANSPORTING NO FIELDS WITH KEY idnrk = ls_stpo-idnrk
    postp = ls_stpo-postp posnr = ls_stpo-posnr ktext = ls_stpo-ktext.
    IF sy-subrc EQ 0.
      MODIFY wd_comp_controller->gt_stpo_item  FROM ls_stpo INDEX sy-tabix.
    ENDIF.
  ENDLOOP.

*  wd_comp_controller->copy_disp_to_buffer( EXPORTING iv_matnr = lv_matnr ).

  disp_child_nodes( lv_matnr ).
ENDMETHOD.

method ONACTIONVALIDATE .
  wd_comp_controller->validation( zwdevent = wdevent ).
endmethod.

METHOD onactionyes_delete .
**
**  DATA: lo_nd_stpo TYPE REF TO if_wd_context_node,
**      le_stpo TYPE REF TO if_wd_context_element,
**      ls_stpo TYPE wd_this->element_stpo,
**      ls_stpo_sel TYPE wd_this->element_stpo, "Added on 21/Oct/15.
**      lt_stpo TYPE wd_this->elements_stpo,
**      lo_new_element TYPE REF TO if_wd_context_element.
**
**  DATA lv_count TYPE i.
***   get message manager
**  DATA lo_api_controller     TYPE REF TO if_wd_controller.
**  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
**
**  lo_api_controller ?= wd_this->wd_get_api( ).
**
**  CALL METHOD lo_api_controller->get_message_manager
**    RECEIVING
**      message_manager = lo_message_manager.
**
***   report message
**
**
**  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
**
**
**  CALL METHOD lo_nd_stpo->get_lead_selection
**    RECEIVING
**      element = le_stpo.
**
**  "Added by Abhi on 21/Oct/15.
**  le_stpo->get_static_attributes( IMPORTING static_attributes = ls_stpo_sel ).
**  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**    EXPORTING
**      input         = ls_stpo_sel-idnrk
**   IMPORTING
**     OUTPUT        = ls_stpo_sel-idnrk
**            .
**
**  IF ls_stpo_sel-idnrk IS NOT INITIAL.
**    READ TABLE wd_comp_controller->gt_bom_ztable TRANSPORTING NO FIELDS
**    WITH KEY head_id = ls_stpo_sel-idnrk.
**    IF sy-subrc EQ 0.
**      CALL METHOD lo_message_manager->report_error_message
**        EXPORTING
**          message_text = 'Please Delete child component first'.
**      exit.
**      else.
**        DELETE wd_comp_controller->gt_bom_ztable WHERE idnrk = ls_stpo_sel-idnrk.
**        DELETE wd_comp_controller->gt_stpo_item WHERE idnrk = ls_stpo_sel-idnrk.
**    ENDIF.
**    ELSE.
**       DELETE wd_comp_controller->gt_bom_ztable WHERE potx1 = ls_stpo_sel-ktext
**       AND posnr = ls_stpo_sel-posnr.
**       DELETE wd_comp_controller->gt_stpo_item WHERE ktext = ls_stpo_sel-ktext
**       AND posnr = ls_stpo_sel-posnr.
**  ENDIF.
**  "End
**
**  lo_nd_stpo->get_static_attributes_table(
**    IMPORTING
**      table = lt_stpo ).
***  le_stpo = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
***
***
**  LOOP AT lt_stpo INTO ls_stpo.
**
**    le_stpo->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_stpo ).
**
**  ENDLOOP.
**  DESCRIBE TABLE lt_stpo LINES lv_count.
**  IF lv_count EQ 0.
**    SKIP.
**  ELSEIF lv_count EQ 1.
**
**    lo_nd_stpo = wd_context->get_child_node( name = 'STPO' ).
**
**    FREE lt_stpo.
**    APPEND INITIAL LINE TO lt_stpo.
**    lo_nd_stpo->bind_table( lt_stpo ).
**
**  ELSE.
**    DELETE FROM /inowits/mb_stpo
**     WHERE posnr = ls_stpo-posnr
**     AND transid = ls_stpo-transid."lv_transid.
**
**
**    lo_nd_stpo->remove_element( le_stpo ).
**
**  ENDIF.

  DATA: ln_stpo        TYPE REF TO if_wd_context_node,
        le_stpo        TYPE REF TO if_wd_context_element,
        ls_stpo        TYPE wd_this->element_stpo,
        lt_stpo        TYPE wd_this->elements_stpo,
        lo_new_element TYPE REF TO if_wd_context_element.


  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  le_stpo = ln_stpo->get_element( ).

  IF le_stpo IS NOT INITIAL.
*   get all declared attributes
    le_stpo->get_static_attributes(
       IMPORTING
         static_attributes = ls_stpo ).

  ENDIF.

  DATA lv_count TYPE i.
  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).


  CALL METHOD ln_stpo->get_lead_selection
    RECEIVING
      element = le_stpo.


  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).
*  le_stpo = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*
  LOOP AT lt_stpo INTO ls_stpo.

    IF le_stpo IS NOT INITIAL.
*   get all declared attributes
      le_stpo->get_static_attributes(
         IMPORTING
           static_attributes = ls_stpo ).

    ENDIF.

  ENDLOOP.
  DESCRIBE TABLE lt_stpo LINES lv_count.
  IF lv_count EQ 0.
    SKIP.
  ELSEIF lv_count EQ 1.

    ln_stpo = wd_context->get_child_node( name = 'STPO' ).

    FREE lt_stpo.
    APPEND INITIAL LINE TO lt_stpo.
    ln_stpo->bind_table( lt_stpo ).

  ELSE.
**    DELETE FROM /inowits/mb_stpo
**     WHERE posnr = ls_stpo-posnr
**     AND transid = ls_stpo-transid."lv_transid.


    ln_stpo->remove_element( le_stpo ).

  ENDIF.

  wd_comp_controller->re_arrange_item( ).


ENDMETHOD.

endclass.
 