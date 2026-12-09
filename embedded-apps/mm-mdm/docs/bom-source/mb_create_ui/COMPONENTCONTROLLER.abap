*=====================================================================*
* Intf.: ig_componentcontroller  
* Purp.: programming interface for access of this controller within
*        other controllers of the same component
*        controller:  <COMPONENTCONTROLLER> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161741
*=====================================================================*
interface ig_componentcontroller.
 
  interfaces: /inowits/iwci_mb_create_ui .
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
    wdctx_app_id type string value `APP_ID`.
  types:
    begin of Element_app_id,
      APP_ID  type /INOWITS/MDM_APP_ID,
      TRANSID  type /INOWITS/TRANSID,
    end of Element_app_id,  "#EC NEEDED
    Elements_app_id type 
       standard table of Element_app_id
       with default key. "#EC NEEDED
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
    wdctx_drad type string value `DRAD`.
  types:
    Element_drad type /INOWITS/MB_DRAD,
    Elements_drad type 
       standard table of Element_drad
       with default key. "#EC NEEDED
  constants:
    wdctx_duplicate type string value `DUPLICATE`.
  types:
    begin of Element_duplicate,
      STLAL  type STLAL,
      IDNRK  type IDNRK,
      MENGE  type KMPMG,
      MEINS  type KMPME,
      DATUV  type DATUV,
      DATUB  type DATUB,
      POSTP  type POSTP,
      LGORT  type LGORT,
      TRANSID  type /INOWITS/TRANSID,
    end of Element_duplicate,  "#EC NEEDED
    Elements_duplicate type 
       standard table of Element_duplicate
       with default key. "#EC NEEDED
  constants:
    wdctx_exist_bom_matnr type string value `EXIST_BOM_MATNR`.
  types:
    begin of Element_exist_bom_matnr,
      MATNR  type MATNR,
    end of Element_exist_bom_matnr,  "#EC NEEDED
    Elements_exist_bom_matnr type 
       standard table of Element_exist_bom_matnr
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
    wdctx_fld_visi type string value `FLD_VISI`.
  types:
    begin of Element_fld_visi,
      V_SANKO  type WDY_BOOLEAN,
      V_SANIN  type WDY_BOOLEAN,
      V_RVREL  type WDY_BOOLEAN,
      V_SANFE  type WDY_BOOLEAN,
      V_SANKA  type WDY_BOOLEAN,
    end of Element_fld_visi,  "#EC NEEDED
    Elements_fld_visi type 
       standard table of Element_fld_visi
       with default key. "#EC NEEDED
  constants:
    wdctx_item_text type string value `ITEM_TEXT`.
  types:
    begin of Element_item_text,
      ITEM  type STRING,
    end of Element_item_text,  "#EC NEEDED
    Elements_item_text type 
       standard table of Element_item_text
       with default key. "#EC NEEDED
  constants:
    wdctx_item_visi type string value `ITEM_VISI`.
  types:
    begin of Element_item_visi,
      DISC  type WDY_BOOLEAN,
      ALTER  type WDY_BOOLEAN,
    end of Element_item_visi,  "#EC NEEDED
    Elements_item_visi type 
       standard table of Element_item_visi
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
    wdctx_no_rule type string value `NO_RULE`.
  types:
    begin of Element_no_rule,
      RULE  type BOOLEAN,
    end of Element_no_rule,  "#EC NEEDED
    Elements_no_rule type 
       standard table of Element_no_rule
       with default key. "#EC NEEDED
  constants:
    wdctx_rd_btn type string value `RD_BTN`.
  types:
    begin of Element_rd_btn,
      CURRENT  type STRING,
      ALLVERSION  type STRING,
      KEY_TO_SELECT  type STRING,
      BOOL  type WDY_BOOLEAN,
    end of Element_rd_btn,  "#EC NEEDED
    Elements_rd_btn type 
       standard table of Element_rd_btn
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
  constants:
    wdctx_stpo_hdr type string value `STPO_HDR`.
  types:
    Element_stpo_hdr type /INOWITS/MB_HEAD,
    Elements_stpo_hdr type 
       standard table of Element_stpo_hdr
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
    wdctx_stpo_row_sle type string value `STPO_ROW_SLE`.
  types:
    begin of Element_stpo_row_sle,
      SELMODE  type WDUI_TSMODE,
      VAR_BOM_BTN  type WDY_BOOLEAN,
    end of Element_stpo_row_sle,  "#EC NEEDED
    Elements_stpo_row_sle type 
       standard table of Element_stpo_row_sle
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
    wdctx_transaction type string value `TRANSACTION`.
  types:
    begin of Element_transaction,
      TRANS_ID  type /INOWITS/M_TRANS-TRANSID,
    end of Element_transaction,  "#EC NEEDED
    Elements_transaction type 
       standard table of Element_transaction
       with default key. "#EC NEEDED
  constants:
    wdctx_view_read_only type string value `VIEW_READ_ONLY`.
  class IF_WD_VIEW definition load.
  types:
    begin of Element_view_read_only,
      VIEW  type WDY_VIEW_NAME,
      VIEW_REF  type ref to IF_WD_VIEW,
    end of Element_view_read_only,  "#EC NEEDED
    Elements_view_read_only type 
       standard table of Element_view_read_only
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
    wdctx_visi_item_new type string value `VISI_ITEM_NEW`.
  types:
    begin of Element_visi_item_new,
      ADD_DATA  type WDY_BOOLEAN,
    end of Element_visi_item_new,  "#EC NEEDED
    Elements_visi_item_new type 
       standard table of Element_visi_item_new
       with default key. "#EC NEEDED
  aliases:  copy_disp_to_buffer   for /inowits/iwci_mb_create_ui~copy_disp_to_buffer.
  aliases:  del_created_bom   for /inowits/iwci_mb_create_ui~del_created_bom.
  aliases:  get_mlb_buffer   for /inowits/iwci_mb_create_ui~get_mlb_buffer.
  aliases:  get_mlb_ztable   for /inowits/iwci_mb_create_ui~get_mlb_ztable.
  aliases:  get_readonly_buffer   for /inowits/iwci_mb_create_ui~get_readonly_buffer.
  aliases:  get_stpu   for /inowits/iwci_mb_create_ui~get_stpu.
  aliases:  set_stpo_by_header   for /inowits/iwci_mb_create_ui~set_stpo_by_header.
  aliases:  set_transid   for /inowits/iwci_mb_create_ui~set_transid.
  aliases:  stpu   for /inowits/iwci_mb_create_ui~stpu.
  aliases:  stpu_validation   for /inowits/iwci_mb_create_ui~stpu_validation.
  aliases:  validate_mlb_icat   for /inowits/iwci_mb_create_ui~validate_mlb_icat.
  aliases:  validation   for /inowits/iwci_mb_create_ui~validation.
  aliases:  validation_all   for /inowits/iwci_mb_create_ui~validation_all.
  methods DELETE_BUFFER
    importing
      IV_MATNR  type Matnr 
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods DISPLAY_ITEM
    importing
      FIRST_TIME  type Wdy_Boolean optional  ."#EC NEEDED
  methods DOWNLOAD_EXCEL  ."#EC NEEDED
  methods GET_UPLOAD_DATA  ."#EC NEEDED
  methods ITEM_DETAIL  ."#EC NEEDED
  methods ITEM_VISIBILITY  ."#EC NEEDED
  methods MLB_AFTER_UPLOAD
    importing
      IT_MATNR  type Any table   ."#EC NEEDED
  methods MODIFY_BUFFER
    importing
      IV_NEW_MATNR  type Matnr 
      IV_OLD_MATNR  type Matnr   ."#EC NEEDED
  methods READ_TOP_STACK
    exporting
      EV_MATNR  type Matnr  ."#EC NEEDED
  methods RE_ARRANGE_ITEM  ."#EC NEEDED
  methods SAVE_NEW_DATA_TO_GT
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods SET_MAT_DETAILS  ."#EC NEEDED
  methods SET_RULES
    importing
      LT_CHILD_NODES  type Wdr_Context_Child_Map 
      LV_VIEWNAME  type String 
      LV_WD_VIEW  type ref to If_Wd_View   ."#EC NEEDED
  methods SET_STATUS  ."#EC NEEDED
  methods STEP_VALIDATION  ."#EC NEEDED
  methods VALIDATE_ADDMATNR
    exporting
      LV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_ITEM_BASIC
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_MLB
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_RECURSIVE
    importing
      IV_IDNRK  type Matnr optional
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods VALIDATE_STKO
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATION_ITEM
    exporting
      EV_ERROR  type Char1  ."#EC NEEDED
  methods VISIBLE_ITEM  ."#EC NEEDED
********
* @Returns:  controller runtime interface
********
  methods wd_get_api
    returning
      value(Result) type ref to IF_WD_COMPONENT. "#EC NEEDED
 
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    GS_VIEW_READONLY  type Element_View_Read_Only.
  data: 
    GT_BOM_ZTABLE  type Elements_Stpo_Hdr.
  data: 
    GT_MATNR  type Elements_Exist_Bom_Matnr.
  data: 
    GT_STPO_ITEM  type Elements_Stpo.
  data: 
    GT_VIEW_READONLY  type Elements_View_Read_Only.
  data: 
    GV_APPID  type /inowits/mdm_App_Id.
  data: 
    GV_ERROR_ITEM  type Xfeld.
  data: 
    GV_ERR_ITEM  type Char1.
  data: 
    GV_FLAG  type Wdy_Boolean.
  data: 
    GV_ICAT_NO_DESC  type Boolean.
  data: 
    GV_INITIAL  type Xfeld.
  data: 
    GV_STLAL  type Stlal.
  data: 
    GV_WD_CONTEXT  type Ref to if_Wd_Context_Node.
  data: 
    LT_STPO  type /inowits/mb_Stpo_Tt.
  data: 
    LT_STPU  type /inowits/mb_Stpu_Tt.
  data: 
    LT_STPU1  type /inowits/mb_Stpu_Tt.
  data: 
    LV_TRANSID  type /inowits/transid.
  data: 
    LV_WIN_ITEM  type Ref to if_Wd_Window.
endinterface.
*=====================================================================*
* Intf.: if_componentcontroller  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <COMPONENTCONTROLLER> of
*        component:   </inowits/mb_create_ui>
* UDate: 20261208 161741
*=====================================================================*
interface if_componentcontroller.
 
  interfaces:
     IG_COMPONENTCONTROLLER.
 
  aliases:
    wdctx_context  for   IG_COMPONENTCONTROLLER~wdctx_context.
  aliases:
    wdctx_add_matnr  for   IG_COMPONENTCONTROLLER~wdctx_add_matnr.
  aliases:
    Element_add_matnr   for   IG_COMPONENTCONTROLLER~Element_add_matnr,
    Elements_add_matnr  for   IG_COMPONENTCONTROLLER~Elements_add_matnr.
  aliases:
    wdctx_app_id  for   IG_COMPONENTCONTROLLER~wdctx_app_id.
  aliases:
    Element_app_id   for   IG_COMPONENTCONTROLLER~Element_app_id,
    Elements_app_id  for   IG_COMPONENTCONTROLLER~Elements_app_id.
  aliases:
    wdctx_assigned_plant  for   IG_COMPONENTCONTROLLER~wdctx_assigned_plant.
  aliases:
    Element_assigned_plant   for   IG_COMPONENTCONTROLLER~Element_assigned_plant,
    Elements_assigned_plant  for   IG_COMPONENTCONTROLLER~Elements_assigned_plant.
  aliases:
    wdctx_assi_plant  for   IG_COMPONENTCONTROLLER~wdctx_assi_plant.
  aliases:
    Element_assi_plant   for   IG_COMPONENTCONTROLLER~Element_assi_plant,
    Elements_assi_plant  for   IG_COMPONENTCONTROLLER~Elements_assi_plant.
  aliases:
    wdctx_bom_items  for   IG_COMPONENTCONTROLLER~wdctx_bom_items.
  aliases:
    Element_bom_items   for   IG_COMPONENTCONTROLLER~Element_bom_items,
    Elements_bom_items  for   IG_COMPONENTCONTROLLER~Elements_bom_items.
  aliases:
    wdctx_bom_stack  for   IG_COMPONENTCONTROLLER~wdctx_bom_stack.
  aliases:
    Element_bom_stack   for   IG_COMPONENTCONTROLLER~Element_bom_stack,
    Elements_bom_stack  for   IG_COMPONENTCONTROLLER~Elements_bom_stack.
  aliases:
    wdctx_description  for   IG_COMPONENTCONTROLLER~wdctx_description.
  aliases:
    Element_description   for   IG_COMPONENTCONTROLLER~Element_description,
    Elements_description  for   IG_COMPONENTCONTROLLER~Elements_description.
  aliases:
    wdctx_drad  for   IG_COMPONENTCONTROLLER~wdctx_drad.
  aliases:
    Element_drad   for   IG_COMPONENTCONTROLLER~Element_drad,
    Elements_drad  for   IG_COMPONENTCONTROLLER~Elements_drad.
  aliases:
    wdctx_duplicate  for   IG_COMPONENTCONTROLLER~wdctx_duplicate.
  aliases:
    Element_duplicate   for   IG_COMPONENTCONTROLLER~Element_duplicate,
    Elements_duplicate  for   IG_COMPONENTCONTROLLER~Elements_duplicate.
  aliases:
    wdctx_exist_bom_matnr  for   IG_COMPONENTCONTROLLER~wdctx_exist_bom_matnr.
  aliases:
    Element_exist_bom_matnr   for   IG_COMPONENTCONTROLLER~Element_exist_bom_matnr,
    Elements_exist_bom_matnr  for   IG_COMPONENTCONTROLLER~Elements_exist_bom_matnr.
  aliases:
    wdctx_file  for   IG_COMPONENTCONTROLLER~wdctx_file.
  aliases:
    Element_file   for   IG_COMPONENTCONTROLLER~Element_file,
    Elements_file  for   IG_COMPONENTCONTROLLER~Elements_file.
  aliases:
    wdctx_fld_visi  for   IG_COMPONENTCONTROLLER~wdctx_fld_visi.
  aliases:
    Element_fld_visi   for   IG_COMPONENTCONTROLLER~Element_fld_visi,
    Elements_fld_visi  for   IG_COMPONENTCONTROLLER~Elements_fld_visi.
  aliases:
    wdctx_item_text  for   IG_COMPONENTCONTROLLER~wdctx_item_text.
  aliases:
    Element_item_text   for   IG_COMPONENTCONTROLLER~Element_item_text,
    Elements_item_text  for   IG_COMPONENTCONTROLLER~Elements_item_text.
  aliases:
    wdctx_item_visi  for   IG_COMPONENTCONTROLLER~wdctx_item_visi.
  aliases:
    Element_item_visi   for   IG_COMPONENTCONTROLLER~Element_item_visi,
    Elements_item_visi  for   IG_COMPONENTCONTROLLER~Elements_item_visi.
  aliases:
    wdctx_itm_txt  for   IG_COMPONENTCONTROLLER~wdctx_itm_txt.
  aliases:
    Element_itm_txt   for   IG_COMPONENTCONTROLLER~Element_itm_txt,
    Elements_itm_txt  for   IG_COMPONENTCONTROLLER~Elements_itm_txt.
  aliases:
    wdctx_mast  for   IG_COMPONENTCONTROLLER~wdctx_mast.
  aliases:
    Element_mast   for   IG_COMPONENTCONTROLLER~Element_mast,
    Elements_mast  for   IG_COMPONENTCONTROLLER~Elements_mast.
  aliases:
    wdctx_no_rule  for   IG_COMPONENTCONTROLLER~wdctx_no_rule.
  aliases:
    Element_no_rule   for   IG_COMPONENTCONTROLLER~Element_no_rule,
    Elements_no_rule  for   IG_COMPONENTCONTROLLER~Elements_no_rule.
  aliases:
    wdctx_rd_btn  for   IG_COMPONENTCONTROLLER~wdctx_rd_btn.
  aliases:
    Element_rd_btn   for   IG_COMPONENTCONTROLLER~Element_rd_btn,
    Elements_rd_btn  for   IG_COMPONENTCONTROLLER~Elements_rd_btn.
  aliases:
    wdctx_road_map  for   IG_COMPONENTCONTROLLER~wdctx_road_map.
  aliases:
    Element_road_map   for   IG_COMPONENTCONTROLLER~Element_road_map,
    Elements_road_map  for   IG_COMPONENTCONTROLLER~Elements_road_map.
  aliases:
    wdctx_stko  for   IG_COMPONENTCONTROLLER~wdctx_stko.
  aliases:
    Element_stko   for   IG_COMPONENTCONTROLLER~Element_stko,
    Elements_stko  for   IG_COMPONENTCONTROLLER~Elements_stko.
  aliases:
    wdctx_stpo  for   IG_COMPONENTCONTROLLER~wdctx_stpo.
  aliases:
    Element_stpo   for   IG_COMPONENTCONTROLLER~Element_stpo,
    Elements_stpo  for   IG_COMPONENTCONTROLLER~Elements_stpo.
  aliases:
    wdctx_stpo_cls  for   IG_COMPONENTCONTROLLER~wdctx_stpo_cls.
  aliases:
    Element_stpo_cls   for   IG_COMPONENTCONTROLLER~Element_stpo_cls,
    Elements_stpo_cls  for   IG_COMPONENTCONTROLLER~Elements_stpo_cls.
  aliases:
    wdctx_stpo_hdr  for   IG_COMPONENTCONTROLLER~wdctx_stpo_hdr.
  aliases:
    Element_stpo_hdr   for   IG_COMPONENTCONTROLLER~Element_stpo_hdr,
    Elements_stpo_hdr  for   IG_COMPONENTCONTROLLER~Elements_stpo_hdr.
  aliases:
    wdctx_stpo_in  for   IG_COMPONENTCONTROLLER~wdctx_stpo_in.
  aliases:
    Element_stpo_in   for   IG_COMPONENTCONTROLLER~Element_stpo_in,
    Elements_stpo_in  for   IG_COMPONENTCONTROLLER~Elements_stpo_in.
  aliases:
    wdctx_stpo_row_sle  for   IG_COMPONENTCONTROLLER~wdctx_stpo_row_sle.
  aliases:
    Element_stpo_row_sle   for   IG_COMPONENTCONTROLLER~Element_stpo_row_sle,
    Elements_stpo_row_sle  for   IG_COMPONENTCONTROLLER~Elements_stpo_row_sle.
  aliases:
    wdctx_stpu  for   IG_COMPONENTCONTROLLER~wdctx_stpu.
  aliases:
    Element_stpu   for   IG_COMPONENTCONTROLLER~Element_stpu,
    Elements_stpu  for   IG_COMPONENTCONTROLLER~Elements_stpu.
  aliases:
    wdctx_transaction  for   IG_COMPONENTCONTROLLER~wdctx_transaction.
  aliases:
    Element_transaction   for   IG_COMPONENTCONTROLLER~Element_transaction,
    Elements_transaction  for   IG_COMPONENTCONTROLLER~Elements_transaction.
  aliases:
    wdctx_view_read_only  for   IG_COMPONENTCONTROLLER~wdctx_view_read_only.
  aliases:
    Element_view_read_only   for   IG_COMPONENTCONTROLLER~Element_view_read_only,
    Elements_view_read_only  for   IG_COMPONENTCONTROLLER~Elements_view_read_only.
  aliases:
    wdctx_visibility  for   IG_COMPONENTCONTROLLER~wdctx_visibility.
  aliases:
    Element_visibility   for   IG_COMPONENTCONTROLLER~Element_visibility,
    Elements_visibility  for   IG_COMPONENTCONTROLLER~Elements_visibility.
  aliases:
    wdctx_visible_item  for   IG_COMPONENTCONTROLLER~wdctx_visible_item.
  aliases:
    Element_visible_item   for   IG_COMPONENTCONTROLLER~Element_visible_item,
    Elements_visible_item  for   IG_COMPONENTCONTROLLER~Elements_visible_item.
  aliases:
    wdctx_visible_matnr  for   IG_COMPONENTCONTROLLER~wdctx_visible_matnr.
  aliases:
    Element_visible_matnr   for   IG_COMPONENTCONTROLLER~Element_visible_matnr,
    Elements_visible_matnr  for   IG_COMPONENTCONTROLLER~Elements_visible_matnr.
  aliases:
    wdctx_visi_item_new  for   IG_COMPONENTCONTROLLER~wdctx_visi_item_new.
  aliases:
    Element_visi_item_new   for   IG_COMPONENTCONTROLLER~Element_visi_item_new,
    Elements_visi_item_new  for   IG_COMPONENTCONTROLLER~Elements_visi_item_new.
  aliases:  copy_disp_to_buffer   for /inowits/iwci_mb_create_ui~copy_disp_to_buffer.
  aliases:  del_created_bom   for /inowits/iwci_mb_create_ui~del_created_bom.
  aliases:  get_mlb_buffer   for /inowits/iwci_mb_create_ui~get_mlb_buffer.
  aliases:  get_mlb_ztable   for /inowits/iwci_mb_create_ui~get_mlb_ztable.
  aliases:  get_readonly_buffer   for /inowits/iwci_mb_create_ui~get_readonly_buffer.
  aliases:  get_stpu   for /inowits/iwci_mb_create_ui~get_stpu.
  aliases:  set_stpo_by_header   for /inowits/iwci_mb_create_ui~set_stpo_by_header.
  aliases:  set_transid   for /inowits/iwci_mb_create_ui~set_transid.
  aliases:  stpu   for /inowits/iwci_mb_create_ui~stpu.
  aliases:  stpu_validation   for /inowits/iwci_mb_create_ui~stpu_validation.
  aliases:  validate_mlb_icat   for /inowits/iwci_mb_create_ui~validate_mlb_icat.
  aliases:  validation   for /inowits/iwci_mb_create_ui~validation.
  aliases:  validation_all   for /inowits/iwci_mb_create_ui~validation_all.
  aliases: DELETE_BUFFER for IG_COMPONENTCONTROLLER~DELETE_BUFFER.
  aliases: DISPLAY_ITEM for IG_COMPONENTCONTROLLER~DISPLAY_ITEM.
  aliases: DOWNLOAD_EXCEL for IG_COMPONENTCONTROLLER~DOWNLOAD_EXCEL.
  aliases: GET_UPLOAD_DATA for IG_COMPONENTCONTROLLER~GET_UPLOAD_DATA.
  aliases: ITEM_DETAIL for IG_COMPONENTCONTROLLER~ITEM_DETAIL.
  aliases: ITEM_VISIBILITY for IG_COMPONENTCONTROLLER~ITEM_VISIBILITY.
  aliases: MLB_AFTER_UPLOAD for IG_COMPONENTCONTROLLER~MLB_AFTER_UPLOAD.
  aliases: MODIFY_BUFFER for IG_COMPONENTCONTROLLER~MODIFY_BUFFER.
  aliases: READ_TOP_STACK for IG_COMPONENTCONTROLLER~READ_TOP_STACK.
  aliases: RE_ARRANGE_ITEM for IG_COMPONENTCONTROLLER~RE_ARRANGE_ITEM.
  aliases: SAVE_NEW_DATA_TO_GT for IG_COMPONENTCONTROLLER~SAVE_NEW_DATA_TO_GT.
  aliases: SET_MAT_DETAILS for IG_COMPONENTCONTROLLER~SET_MAT_DETAILS.
  aliases: SET_RULES for IG_COMPONENTCONTROLLER~SET_RULES.
  aliases: SET_STATUS for IG_COMPONENTCONTROLLER~SET_STATUS.
  aliases: STEP_VALIDATION for IG_COMPONENTCONTROLLER~STEP_VALIDATION.
  aliases: VALIDATE_ADDMATNR for IG_COMPONENTCONTROLLER~VALIDATE_ADDMATNR.
  aliases: VALIDATE_ITEM_BASIC for IG_COMPONENTCONTROLLER~VALIDATE_ITEM_BASIC.
  aliases: VALIDATE_MLB for IG_COMPONENTCONTROLLER~VALIDATE_MLB.
  aliases: VALIDATE_RECURSIVE for IG_COMPONENTCONTROLLER~VALIDATE_RECURSIVE.
  aliases: VALIDATE_STKO for IG_COMPONENTCONTROLLER~VALIDATE_STKO.
  aliases: VALIDATION_ITEM for IG_COMPONENTCONTROLLER~VALIDATION_ITEM.
  aliases: VISIBLE_ITEM for IG_COMPONENTCONTROLLER~VISIBLE_ITEM.
    aliases: wd_get_api for IG_COMPONENTCONTROLLER~wd_get_api.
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
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <dashboard>
**********
  methods  wd_cpifc_dashboard
    returning
      value(Result) type ref to /inowits/iwci_mdm_db.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <duplicate_alv>
**********
  methods  wd_cpifc_duplicate_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <process_ui>
**********
  methods  wd_cpifc_process_ui
    returning
      value(Result) type ref to /inowits/iwci_mb_creation_proc.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <rules_engine>
**********
  methods  wd_cpifc_rules_engine
    returning
      value(Result) type ref to /inowits/iwci_mdm_config.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <ovs_itsob>
**********
  methods  wd_cpifc_ovs_itsob
    returning
      value(Result) type ref to iwci_wdr_ovs.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <ovs_stpobas>
**********
  methods  wd_cpifc_ovs_stpobas
    returning
      value(Result) type ref to iwci_wdr_ovs.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <ovs_stpobas1>
**********
  methods  wd_cpifc_ovs_stpobas1
    returning
      value(Result) type ref to iwci_wdr_ovs.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <ovs_matnr>
**********
  methods  wd_cpifc_ovs_matnr
    returning
      value(Result) type ref to iwci_wdr_ovs.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <ovs_drad_item>
**********
  methods  wd_cpifc_ovs_drad_item
    returning
      value(Result) type ref to iwci_wdr_ovs.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <ovs_drad>
**********
  methods  wd_cpifc_ovs_drad
    returning
      value(Result) type ref to iwci_wdr_ovs.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <mb_proc>
**********
  methods  wd_cpifc_mb_proc
    returning
      value(Result) type ref to /inowits/iwci_mb_creation_proc.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <dashboard>
**********
  methods  wd_cpuse_dashboard
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <duplicate_alv>
**********
  methods  wd_cpuse_duplicate_alv
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <process_ui>
**********
  methods  wd_cpuse_process_ui
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <ovs_matnr>
**********
  methods  wd_cpuse_ovs_matnr
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <ovs_stpobas>
**********
  methods  wd_cpuse_ovs_stpobas
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <ovs_stpobas1>
**********
  methods  wd_cpuse_ovs_stpobas1
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <rules_engine>
**********
  methods  wd_cpuse_rules_engine
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <mb_proc>
**********
  methods  wd_cpuse_mb_proc
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <ovs_drad_item>
**********
  methods  wd_cpuse_ovs_drad_item
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <ovs_drad>
**********
  methods  wd_cpuse_ovs_drad
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <ovs_itsob>
**********
  methods  wd_cpuse_ovs_itsob
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods OVS_DOC_ITEM
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_DRAD
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_ITSUB
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_MATNR
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_STPOBAS
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_STPOBAS1
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  global application properties                                    |
* +-------------------------------------------------------------------+

  aliases: 
    GS_VIEW_READONLY  for  IG_COMPONENTCONTROLLER~GS_VIEW_READONLY.
  aliases: 
    GT_BOM_ZTABLE  for  IG_COMPONENTCONTROLLER~GT_BOM_ZTABLE.
  aliases: 
    GT_MATNR  for  IG_COMPONENTCONTROLLER~GT_MATNR.
  aliases: 
    GT_STPO_ITEM  for  IG_COMPONENTCONTROLLER~GT_STPO_ITEM.
  aliases: 
    GT_VIEW_READONLY  for  IG_COMPONENTCONTROLLER~GT_VIEW_READONLY.
  aliases: 
    GV_APPID  for  IG_COMPONENTCONTROLLER~GV_APPID.
  aliases: 
    GV_ERROR_ITEM  for  IG_COMPONENTCONTROLLER~GV_ERROR_ITEM.
  aliases: 
    GV_ERR_ITEM  for  IG_COMPONENTCONTROLLER~GV_ERR_ITEM.
  aliases: 
    GV_FLAG  for  IG_COMPONENTCONTROLLER~GV_FLAG.
  aliases: 
    GV_ICAT_NO_DESC  for  IG_COMPONENTCONTROLLER~GV_ICAT_NO_DESC.
  aliases: 
    GV_INITIAL  for  IG_COMPONENTCONTROLLER~GV_INITIAL.
  aliases: 
    GV_STLAL  for  IG_COMPONENTCONTROLLER~GV_STLAL.
  aliases: 
    GV_WD_CONTEXT  for  IG_COMPONENTCONTROLLER~GV_WD_CONTEXT.
  aliases: 
    LT_STPO  for  IG_COMPONENTCONTROLLER~LT_STPO.
  aliases: 
    LT_STPU  for  IG_COMPONENTCONTROLLER~LT_STPU.
  aliases: 
    LT_STPU1  for  IG_COMPONENTCONTROLLER~LT_STPU1.
  aliases: 
    LV_TRANSID  for  IG_COMPONENTCONTROLLER~LV_TRANSID.
  aliases: 
    LV_WIN_ITEM  for  IG_COMPONENTCONTROLLER~LV_WIN_ITEM.
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

endinterface.
*=====================================================================*
* Class: CL_COMPONENTCONTROLLER_Ctr
* Purp.: definitions for application defined methods of controller
*        COMPONENTCONTROLLER (COMPONENT)
* UDate: 20261208 161741
*=====================================================================*
class CL_COMPONENTCONTROLLER_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_COMPONENTCONTROLLER
      Wd_Context type ref to If_Wd_Context_Node.
* +-------------------------------------------------------------------+
* |  general methods                                                  |
* +-------------------------------------------------------------------+

  methods WDDOAPPLICATIONSTATECHANGE
    importing
      STATE_CHANGE  type ref to If_Wd_Application_State_Change   ."#EC NEEDED
  methods WDDOBEFORENAVIGATION
    importing
      IS_CURRENT_ROOT  type Wdy_Boolean   ."#EC NEEDED
  methods WDDOEXIT
    importing
      REASON  type Wdr_Appl_Exit_Reason   ."#EC NEEDED
  methods WDDOINIT  ."#EC NEEDED
  methods WDDOPOSTPROCESSING
    importing
      IS_CURRENT_ROOT  type Wdy_Boolean   ."#EC NEEDED
  methods COPY_DISP_TO_BUFFER
    importing
      IV_MATNR  type Matnr optional  ."#EC NEEDED
  methods DELETE_BUFFER
    importing
      IV_MATNR  type Matnr 
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods DEL_CREATED_BOM
    importing
      IT_SUCC  type /inowits/mb_Head_Tt   ."#EC NEEDED
  methods DISPLAY_ITEM
    importing
      FIRST_TIME  type Wdy_Boolean optional  ."#EC NEEDED
  methods DOWNLOAD_EXCEL  ."#EC NEEDED
  methods GET_MLB_BUFFER
    exporting
      ET_BUFER  type /inowits/mb_Head_Tt  ."#EC NEEDED
  methods GET_MLB_ZTABLE  ."#EC NEEDED
  methods GET_READONLY_BUFFER  ."#EC NEEDED
  methods GET_STPU
    importing
      IT_STPU  type /inowits/mb_Stpu_Tt   ."#EC NEEDED
  methods GET_UPLOAD_DATA  ."#EC NEEDED
  methods ITEM_DETAIL  ."#EC NEEDED
  methods ITEM_VISIBILITY  ."#EC NEEDED
  methods MLB_AFTER_UPLOAD
    importing
      IT_MATNR  type Any table   ."#EC NEEDED
  methods MODIFY_BUFFER
    importing
      IV_NEW_MATNR  type Matnr 
      IV_OLD_MATNR  type Matnr   ."#EC NEEDED
  methods READ_TOP_STACK
    exporting
      EV_MATNR  type Matnr  ."#EC NEEDED
  methods RE_ARRANGE_ITEM  ."#EC NEEDED
  methods SAVE_NEW_DATA_TO_GT
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods SET_MAT_DETAILS  ."#EC NEEDED
  methods SET_RULES
    importing
      LT_CHILD_NODES  type Wdr_Context_Child_Map 
      LV_VIEWNAME  type String 
      LV_WD_VIEW  type ref to If_Wd_View   ."#EC NEEDED
  methods SET_STATUS  ."#EC NEEDED
  methods SET_STPO_BY_HEADER
    importing
      IV_MATNR  type Matnr   ."#EC NEEDED
  methods SET_TRANSID  ."#EC NEEDED
  methods STEP_VALIDATION  ."#EC NEEDED
  methods STPU
    returning
      value(LT_STPU)  type /inowits/mb_Stpu_Tt  ."#EC NEEDED
  methods STPU_VALIDATION
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_ADDMATNR
    exporting
      LV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_ITEM_BASIC
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_MLB
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_MLB_ICAT
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATE_RECURSIVE
    importing
      IV_IDNRK  type Matnr optional
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods VALIDATE_STKO
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods VALIDATION
    importing
      GV_APP  type /inowits/mdm_App_Id optional
      GV_TRANSID  type /inowits/transid optional
      IE_LE_STPO  type ref to If_Wd_Context_Element optional
      ZWDEVENT  type ref to Cl_Wd_Custom_Event optional
    returning
      value(GV_FLAG1)  type Wdy_Boolean  ."#EC NEEDED
  methods VALIDATION_ALL
    importing
      GV_APP  type /inowits/mdm_App_Id optional
      GV_TRANSID  type /inowits/transid optional
      IV_PLNT  type Boolean optional
    returning
      value(GV_FLAG1)  type Wdy_Boolean  ."#EC NEEDED
  methods VALIDATION_ITEM
    exporting
      EV_ERROR  type Char1  ."#EC NEEDED
  methods VISIBLE_ITEM  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods OVS_DOC_ITEM
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_DRAD
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_ITSUB
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_MATNR
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_STPOBAS
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods OVS_STPOBAS1
    importing
      OVS_CALLBACK_OBJECT  type ref to If_Wd_Ovs 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_COMPONENTCONTROLLER,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node.     "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_COMPONENTCONTROLLER_Ctr 
* Purp.: explicit definitions derived from application coding
*        <COMPONENTCONTROLLER> (COMPONENT)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 161742
*=====================================================================*
class CL_COMPONENTCONTROLLER_Ctr implementation.
 
*=======================
method 
Constructor. "#EC NEEDED
*=======================
" Do NOT modify the Constructor, any changes will not be saved !
 
  Me->Wd_This =    Wd_This.
  Me->Wd_Context = Wd_Context.
endmethod.
 
* +-------------------------------------------------------------------+
* |  general methods                                                  |
* +-------------------------------------------------------------------+

method WDDOAPPLICATIONSTATECHANGE . "#EC NEEDED
endmethod.

method WDDOBEFORENAVIGATION . "#EC NEEDED
endmethod.

method WDDOEXIT . "#EC NEEDED
endmethod.

METHOD wddoinit .

  MOVE wd_context TO wd_this->gv_wd_context.

ENDMETHOD.

method WDDOPOSTPROCESSING . "#EC NEEDED
endmethod.

METHOD copy_disp_to_buffer .
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  DATA ls_bom_ztable TYPE /inowits/mb_head.

  FIELD-SYMBOLS <fs_stpo> TYPE wd_this->element_stpo.

  FIELD-SYMBOLS <fs_buff> TYPE /inowits/mlb_all.
  DATA lv_matnr TYPE matnr.

  "Added by Abhi on 2/Nov/15.
  IF iv_matnr IS INITIAL.
    wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr ).
  ELSE.
    MOVE iv_matnr TO lv_matnr.
  ENDIF.
  "End

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

  "Added on 8/Aug/15.
  DELETE lt_stpo WHERE postp IS INITIAL.

  LOOP AT lt_stpo ASSIGNING <fs_stpo>.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = <fs_stpo>-idnrk
      IMPORTING
        output = <fs_stpo>-idnrk.
  ENDLOOP.


  LOOP AT lt_stpo INTO ls_stpo.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo-posnr
      IMPORTING
        output = ls_stpo-posnr.

    IF ls_stpo-ktext IS NOT INITIAL. "Added on 19/oct.

      READ TABLE wd_this->gt_stpo_item
      TRANSPORTING NO FIELDS
      WITH KEY ktext = ls_stpo-ktext
               posnr = ls_stpo-posnr
               postp = ls_stpo-postp. "Added by on 2/Nov/15.

      IF sy-subrc EQ 0.
        MODIFY wd_this->gt_stpo_item FROM ls_stpo INDEX sy-tabix.
      ELSE.
        APPEND ls_stpo TO wd_this->gt_stpo_item.
      ENDIF.

      READ TABLE wd_this->gt_bom_ztable
           TRANSPORTING NO FIELDS
           WITH KEY head_id = lv_matnr
                      potx1 = ls_stpo-ktext
                      posnr = ls_stpo-posnr
                      postp = ls_stpo-postp. "Added on 2/Nov/15.

      IF sy-subrc EQ 4 .

        ls_bom_ztable-head_id = lv_matnr.
        ls_bom_ztable-idnrk = ls_stpo-idnrk.

        ls_bom_ztable-posnr = ls_stpo-posnr.
        ls_bom_ztable-potx1 = ls_stpo-ktext.

        "Added on 2/Nov/15.
        ls_bom_ztable-postp = ls_stpo-postp.
        "End
        APPEND ls_bom_ztable TO wd_this->gt_bom_ztable.
      ENDIF.

    ENDIF. "Added on 19/Oct/15.

  ENDLOOP.


  DELETE wd_this->gt_bom_ztable WHERE head_id IS INITIAL.

ENDMETHOD.

method DELETE_BUFFER .
   DELETE wd_this->gt_bom_ztable WHERE idnrk = iv_matnr.
  IF sy-subrc ne 0.
    ev_error = 'X'.
  ENDIF.
endmethod.

method DEL_CREATED_BOM .
  data ls_succ type  /inowits/mb_head.
  data lo_nd_bom_stack type ref to if_wd_context_node.

  data lt_bom_stack type wd_this->elements_bom_stack.
  data ls_bom_stack type wd_this->element_bom_stack.

  data lo_nd_stpo type ref to if_wd_context_node.
  data lt_stpo type wd_this->elements_stpo.
  data ls_stpo type wd_this->element_stpo.

  field-symbols <fs_stpo> type wd_this->element_stpo.

  data: lv_item_id type int4.
  data: lv_count   type int4.
  data: lv_posnr   type posnr.
  data lv_maktx type maktx.
  DATA lv_matnr_trun TYPE string.

  data ls_bom_items_temp type /inowits/mb_head.
  data ls_bom_ztable type /inowits/mb_head.

  data lo_nd_road_map type ref to if_wd_context_node.

  data lt_road_map type wd_this->elements_road_map.
  data ls_road_map type wd_this->element_road_map.


  lo_nd_road_map = wd_context->get_child_node( name = wd_this->wdctx_road_map ).



  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).
  lo_nd_bom_stack->get_static_attributes_table( importing table = lt_bom_stack ).


  loop at it_succ into ls_succ where potx1 = 'S'.
    delete lt_bom_stack where matnr = ls_succ-head_id.
    loop at wd_this->gt_bom_ztable into ls_bom_ztable where head_id = ls_succ-head_id.
      delete wd_this->gt_stpo_item where idnrk = ls_bom_ztable-idnrk.
      clear ls_bom_ztable.
    endloop.
    delete wd_this->gt_bom_ztable where head_id = ls_succ-head_id.
  endloop.

  read table it_succ into ls_succ with key potx1 = 'F'.

  move ls_succ-head_id to ls_bom_stack.
  APPEND ls_bom_stack to lt_bom_stack.
  lo_nd_bom_stack->bind_table( EXPORTING new_items = lt_bom_stack ).

  select single maktx
 from makt
 into lv_maktx
 where matnr = ls_succ-head_id.

  move ls_succ-head_id to lv_matnr_trun.
  ls_road_map-desc = lv_matnr_trun.
  ls_road_map-enable = abap_true.
  ls_road_map-name = lv_maktx(15).
  ls_road_map-text_direction = 'inherit'.
  ls_road_map-tooltip = lv_maktx.
  ls_road_map-type = 'STANDARD'.
  ls_road_map-visible = abap_true.

  append ls_road_map to lt_road_map.

  lo_nd_road_map->bind_table( new_items = lt_road_map ).

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).


  loop at wd_this->gt_bom_ztable into ls_bom_items_temp
    where head_id = ls_succ-head_id.
    read table wd_this->gt_stpo_item into ls_stpo
      with key idnrk = ls_bom_items_temp-idnrk
      posnr = ls_bom_items_temp-posnr ktext = ls_bom_items_temp-potx1 "Added on 19/Oct/15.
      postp = ls_bom_items_temp-postp. "Added on 2/Nov/15.
    if sy-subrc eq 0.
      append ls_stpo to lt_stpo.
    endif.
  endloop.
*  ENDLOOP.


  "    CLEAR lt_bom_items.
  describe table lt_stpo lines lv_count.

*    lv_count = lv_count - 1.
  do 10 times.
    clear ls_stpo.
    add 1 to lv_count.
    lv_posnr = lv_count * 10.
    call function 'CONVERSION_EXIT_ALPHA_INPUT'
      exporting
        input  = lv_posnr
      importing
        output = ls_stpo-posnr.
    append ls_stpo to lt_stpo.

  enddo.


  lo_nd_stpo->bind_table(
  exporting new_items = lt_stpo ).



  wd_this->set_status( ).


*  wd_this->displa

endmethod.

METHOD display_item .



  DATA lv_lines TYPE i.
  DATA lv_item1 TYPE numc4.
*  DATA ln_show_tbl TYPE REF TO if_wd_context_node.
*  DATA le_show_tbl TYPE REF TO if_wd_context_element.
*  DATA ls_show_tbl TYPE        wd_this->element_show_tbl.

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA ls_stpo1 TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.
  DATA lt_stpo1 TYPE TABLE OF       wd_this->elements_stpo_in.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA ls_stpo_in1 TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

*  DATA ln_visi TYPE REF TO if_wd_context_node.
*  DATA le_visi TYPE REF TO if_wd_context_element.
*  DATA ls_visi TYPE wd_this->element_visi.
*  DATA lv_bool TYPE wd_this->element_visi-bool.

*  ln_visi = wd_context->get_child_node( name = wd_this->wdctx_visi ).
*  le_visi = ln_visi->get_element( ).

*  ln_show_tbl = wd_context->get_child_node( name = 'SHOW_TBL' ) .
*  le_show_tbl = ln_show_tbl->get_element( ).

  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).

  ln_mast = wd_context->get_child_node( name = 'MAST' ) .
  le_mast = ln_mast->get_element( ).

  ln_mast->get_static_attributes( IMPORTING static_attributes = ls_mast ).

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
  le_stpo_in = ln_stpo_in->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

*  DATA ln_stpu TYPE REF TO if_wd_context_node.
*  DATA le_stpu TYPE REF TO if_wd_context_element.
*  DATA ls_stpu TYPE wd_this->element_stpu.
*  DATA lt_stpu TYPE wd_this->elements_stpu.
*  DATA lt_stpu1 TYPE wd_this->elements_stpu.

*  DATA ln_itm_txt TYPE REF TO if_wd_context_node.
*  DATA le_itm_txt TYPE REF TO if_wd_context_element.
*  DATA ls_itm_txt TYPE wd_this->element_itm_txt.

  DATA lv_text TYPE string.
*        get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*  ln_itm_txt = wd_context->get_child_node( name = wd_this->wdctx_itm_txt ).
*  le_itm_txt = ln_itm_txt->get_element( ).

**  le_stpu = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

*  le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
  le_stpo_in = ln_stpo_in->get_element( ).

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

*    le_itm_txt->set_attribute( EXPORTING name = 'TEXT' value = lv_text ).

    IF first_time = abap_true.

    ELSE.
      IF ls_stpo-postp = 'L' ."AND ls_stpo-postp > 1.

*        report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the recursive allowed check box'
            element        = le_stpo_in
            attribute_name = 'REKRS'.

      ELSEIF ls_stpo-postp = 'C' ."AND ls_stpo-postp > 1.
*        report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the recursive allowed check box'
            element        = le_stpo_in
            attribute_name = 'REKRS'.

      ENDIF.

    ENDIF.

  ENDLOOP.


  IF ls_stpo_in-idnrk = ls_mast-matnr.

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


  MOVE lt_stpo_in TO wd_this->lt_stpo.

*  MOVE wd_this->lt_stpo TO lt_stpo_in.

*
*  APPEND ls_stpo_in TO lt_stpo1.
*
  READ TABLE lt_stpo_in INTO ls_stpo_in1 WITH KEY posnr = ls_stpo_in-posnr.
  IF sy-subrc = 0.

    MOVE-CORRESPONDING ls_stpo_in1 TO ls_stpo_in.
    ln_stpo_in->bind_structure( ls_stpo_in ).
    MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.

    IF ls_stpo-menge NE '0.000' AND ls_stpo-meins = ' ' AND ls_stpo-meins = 'KG' OR ls_stpo_in-rekrs IS NOT  INITIAL.

      DESCRIBE TABLE lt_stpo LINES lv_lines.

      CLEAR ls_stpo.

      DO 17 TIMES.

        lv_item1 = lv_item1 + 1.

        IF lv_lines GT sy-index.

          MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
*          APPEND ls_stpo TO lt_stpo.
*          MODIFY TABLE wd_this->lt_stpo FROM ls_stpo.
          MODIFY  lt_stpo FROM ls_stpo TRANSPORTING posnr WHERE posnr = ls_stpo_in-posnr .


          MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
          APPEND ls_stpo_in TO lt_stpo_in.

          CLEAR ls_stpo.

        ENDIF.

      ENDDO.



      MOVE lt_stpo_in TO wd_this->lt_stpo.
      MOVE wd_this->lt_stpo TO lt_stpo_in.

      READ TABLE lt_stpo_in INTO ls_stpo_in WITH KEY posnr = ls_stpo_in-posnr.
      IF sy-subrc = 0.

        ln_stpo_in->bind_structure( ls_stpo_in ).

      ENDIF.

*      MOVE wd_this->lt_stpo TO lt_stpo.
      ln_stpo->bind_table( new_items =  lt_stpo
       set_initial_elements = abap_true ).

*      CLEAR lt_stp1.

*      ln_stpo->bind_structure( ls_stpo ).

    ENDIF.
*    ln_stpo->bind_structure( ls_stpo ).

  ENDIF.

*
*  FREE lt_stpu1.
*
*  MOVE  wd_comp_controller->lt_stpu TO lt_stpu1.
*
*  LOOP AT lt_stpu INTO ls_stpu WHERE upmng NE '0.000'.
*
*    READ TABLE lt_stpu1 TRANSPORTING NO FIELDS
*    WITH KEY item = ls_stpu-item uposz = ls_stpu-uposz.
*
*    IF sy-subrc NE 0.
*      APPEND ls_stpu TO wd_comp_controller->lt_stpu.
*    ELSE.
*
*      MODIFY wd_comp_controller->lt_stpu FROM ls_stpu
*      TRANSPORTING uposz upmng ebort uptxt item
*      WHERE item = ls_stpu-item AND uposz = ls_stpu-uposz.
*
*    ENDIF.
*
*  ENDLOOP.
*
*  FREE lt_stpu.
*
*  MOVE wd_comp_controller->lt_stpu TO lt_stpu.
*
*  DELETE lt_stpu WHERE item NE ls_stpo_in-posnr.
*
*  DESCRIBE TABLE lt_stpu LINES lv_lines.
*
*  CLEAR ls_stpu.
*
*  DO 10 TIMES.
*
*    lv_item1 = lv_item1 + 1.
*
*    IF lv_lines LT sy-index.
*
*      ls_stpu-uposz = lv_item1.
*      ls_stpu-item  = ls_stpo_in-posnr.
*
*      APPEND ls_stpu TO lt_stpu.
*
*      CLEAR ls_stpu.
*
*    ENDIF.
*
*  ENDDO.
*
*  ln_stpu->bind_table( new_items =  lt_stpu
*   set_initial_elements = abap_true ).
*
*  CLEAR lt_stpu1.
*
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
*


ENDMETHOD.

METHOD download_excel .

  DATA lc_mass      TYPE REF TO   /inowits/cl_mass_mdm.  " Class

  DATA ln_field     TYPE REF TO   if_wd_context_node.

  DATA lt_fields    TYPE TABLE OF /inowits/mass_f.
  DATA ls_fields    TYPE          /inowits/mass_f.

  DATA lt_tline     TYPE TABLE OF tline.
  DATA text         TYPE          string.
  DATA xtext        TYPE          xstring.

  DATA lt_dfis      TYPE TABLE OF dfies.
  DATA ls_dfis      TYPE          dfies.
  DATA lv_text      TYPE          string.
  DATA lv_tablename TYPE          tabname.
  DATA lv_fieldname TYPE          fieldname.
  DATA lv_rows      TYPE          i.
  DATA lv_index     TYPE          i.

  DATA tab_name     TYPE          ddobjname.

  DATA lv_app_typ   TYPE          /inowits/mdm_typ.
  DATA lv_filename  TYPE          string.

  DATA ls_return    TYPE          bapireturn.

  FIELD-SYMBOLS <fs_xml>       TYPE     tline.

  MOVE 'B' TO lv_app_typ.

*"* Create Class
  CREATE OBJECT lc_mass.


  "Code written By Munna
  SELECT f~app_typ f~fld_nam tbl_nam
         dat_ele
    use_rul
    mandatory
    read_only
    priority
      FROM /inowits/mass_f AS f INNER JOIN
    /inowits/mass_in AS i ON f~fld_nam EQ i~fld_nam
        INTO CORRESPONDING FIELDS OF TABLE lt_fields
        WHERE f~app_typ EQ 'B'
            AND use_rul EQ 'U'
    ORDER BY indx.
  "End.

  DESCRIBE TABLE lt_fields LINES lv_rows. " To get no. of rows

***end of editing
*"* Excel Data and Column names
  LOOP AT lt_fields
     INTO ls_fields.

    MOVE sy-tabix TO lv_index.

    MOVE ls_fields-fld_nam TO lv_fieldname. " Field Name
    MOVE ls_fields-tbl_nam TO lv_tablename. " Table Name

    " FM to get the Field Info (Data Element Information)
    CALL FUNCTION 'DDIF_FIELDINFO_GET'
      EXPORTING
        tabname        = lv_tablename
        fieldname      = lv_fieldname
        langu          = sy-langu
      TABLES
        dfies_tab      = lt_dfis
      EXCEPTIONS
        not_found      = 1
        internal_error = 2
        OTHERS         = 3.

    READ TABLE lt_dfis INTO ls_dfis   " To get Field Description
      WITH KEY fieldname = lv_fieldname.

    IF sy-subrc EQ 0.

      MOVE ls_dfis-scrtext_m TO lv_text.  " Field Description

    ELSE.

      MOVE lv_fieldname TO lv_text.

    ENDIF.

    CONCATENATE text lv_text INTO text.
    CONCATENATE text cl_abap_char_utilities=>horizontal_tab INTO text .

    CLEAR: lv_text, lv_fieldname, lv_tablename, lv_index, ls_dfis, lt_dfis.

  ENDLOOP.

***********************************************
*  Func module to dispaly data in EXcel sheet
***********************************************

  CALL FUNCTION 'SCMS_STRING_TO_XSTRING'
    EXPORTING
      text   = text
    IMPORTING
      buffer = xtext.

  " To set Filename
  IF lv_app_typ EQ 'B'.

    MOVE 'Multilevel BOM Creation.xls' TO lv_filename.
***    edited by Ashwini Anil.

  ENDIF.

  wdr_task=>client_window->client->attach_file_to_response(
    i_filename  = lv_filename
    i_content   = xtext
    i_mime_type = 'EXCEL' ).

ENDMETHOD.

METHOD get_mlb_buffer .

  DATA lv_matnr TYPE matnr.
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA ls_stpo_buf TYPE wd_this->element_stpo.
  DATA lt_stpo_new TYPE wd_this->elements_stpo.
  "Added by Abhi on 31/Oct/15.
*  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  "Added by Abhi on 31/Oct/15.
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo_new ).

  DELETE lt_stpo_new WHERE postp IS INITIAL.

  LOOP AT lt_stpo_new INTO ls_stpo.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo-idnrk
      IMPORTING
        output = ls_stpo-idnrk.
  ENDLOOP.
  "End
  APPEND LINES OF wd_this->gt_stpo_item TO lt_stpo.

**  lo_nd_stpo->bind_table( new_items = lt_stpo set_initial_elements = abap_true ).

  APPEND LINES OF wd_this->gt_bom_ztable TO et_bufer.

ENDMETHOD.

METHOD get_mlb_ztable .

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
*  DATA lo_mlb_ztable TYPE REF TO /inowits/cl_mlb_int_all_opp.

  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  DATA: lt_buffer TYPE TABLE OF /inowits/mb_head,
     ls_buffer TYPE /inowits/mb_head,
     ls_buffer_t TYPE /inowits/mb_head,
     lv_head   TYPE matnr.

  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.

  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).


  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).


  lo_nd_stpo = wd_context->get_child_node(
  name = wd_this->wdctx_stpo ).

  SELECT *
    FROM /inowits/mb_head
    INTO CORRESPONDING FIELDS OF TABLE
    lt_buffer WHERE transid = ls_mast-transid.

  IF sy-subrc EQ 0 AND lt_buffer IS NOT INITIAL.

    SELECT matnr
      FROM mast
      INTO TABLE wd_this->gt_matnr
      FOR ALL ENTRIES IN lt_buffer
      WHERE matnr EQ lt_buffer-head_id.

    APPEND LINES OF lt_buffer TO wd_this->gt_bom_ztable.

    SELECT *
      FROM /inowits/mb_stpo
      INTO CORRESPONDING FIELDS OF TABLE lt_stpo
      WHERE transid = ls_mast-transid.

    "Added on 29/Oct/15.
    IF lt_stpo IS NOT INITIAL.
      SELECT matnr
        FROM mast
        INTO TABLE wd_this->gt_matnr
        FOR ALL ENTRIES IN lt_stpo
        WHERE matnr = lt_stpo-idnrk.
    ENDIF.
    "End.

    APPEND LINES OF lt_stpo TO wd_this->gt_stpo_item.

    APPEND ls_mast-matnr TO lt_bom_stack.

    lo_nd_bom_stack->bind_table(
    new_items = lt_bom_stack
    set_initial_elements = abap_true ).

    wd_this->set_status( ).

  ENDIF.

ENDMETHOD.

METHOD get_readonly_buffer .

  DATA lo_nd_view_read_only TYPE REF TO if_wd_context_node.
  DATA lt_view_read_only TYPE wd_this->elements_view_read_only.

  lo_nd_view_read_only = wd_context->get_child_node( name = wd_this->wdctx_view_read_only ).
  lo_nd_view_read_only->bind_table( new_items = wd_this->gt_view_readonly
  set_initial_elements = abap_true ).

ENDMETHOD.

METHOD get_stpu .

  MOVE  it_stpu TO wd_this->lt_stpu.
ENDMETHOD.

method GET_UPLOAD_DATA .
   "* Data Declaration
  " File Upload
  DATA lv_werks         TYPE        werks_d.
  DATA lv_lgort         TYPE        lgort_d.
  DATA lv_whflag        TYPE        char1.

  DATA lv_lgnum        TYPE         lgnum.
  DATA lv_prctr        TYPE         prctr.
  DATA lv_fields       TYPE         count.

  DATA lt_m_view       TYPE TABLE OF   /inowits/m_view.
  DATA ls_m_view       TYPE            /inowits/m_view.


  DATA ln_file        TYPE REF TO   if_wd_context_node.
  DATA le_file        TYPE REF TO   if_wd_context_element.
  DATA ls_file        TYPE          wd_this->element_file.

  DATA conv           TYPE REF TO   cl_abap_conv_in_ce.

  DATA lt_field       TYPE          string_table.
  DATA ls_field       TYPE          string.

  DATA lv_string      TYPE          string.
  DATA ls_string      TYPE          string.
  DATA ls_string_1    TYPE          string.
  DATA lt_string      TYPE          string_table.
  DATA lv_lines       TYPE          i.
  DATA lv_strlen      TYPE          i.

  " Uploading the excel details to table
  DATA lt_dyn_table   TYPE REF TO   data.
  DATA lw_dyn_table   TYPE REF TO   data.
  DATA lt_fieldcat    TYPE          lvc_t_fcat.
  DATA lw_fieldcat    LIKE LINE OF  lt_fieldcat.

  DATA lc_mass        TYPE REF TO   /inowits/cl_mass_mdm.  " Class

  DATA ln_field       TYPE REF TO   if_wd_context_node.

  DATA lt_fields      TYPE TABLE OF /inowits/mass_f.
  DATA lt_fields1     TYPE TABLE OF /inowits/mass_f.
  DATA ls_fields      TYPE          /inowits/mass_f.

  DATA lt_dfis        TYPE TABLE OF dfies.
  DATA ls_dfis        TYPE          dfies.
  DATA lv_fld_len     TYPE          i.
  DATA lv_tabname     TYPE          tabname.
  DATA lv_fieldname   TYPE          fieldname.

  DATA lv_app_typ     TYPE          /inowits/mdm_typ.

  DATA ls_return      TYPE          bapireturn.
  DATA lv_text        TYPE          string.

  DATA lv_col         TYPE          i.
  DATA lv_field_count TYPE          i.
  DATA lv_index       TYPE          i.
  DATA lv_error       TYPE          c.

  DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type
  DATA dataref        TYPE REF TO  data.                 "Dynamic data
  DATA comp_tab       TYPE         cl_abap_structdescr=>component_table.
  DATA comp_wa        LIKE LINE OF comp_tab.

  CONSTANTS c_x       TYPE          c VALUE 'X'.

  FIELD-SYMBOLS : <fs_table>     TYPE STANDARD TABLE.
  FIELD-SYMBOLS : <fs_tables>    TYPE any.
  FIELD-SYMBOLS : <fs_wa>        TYPE any.
  FIELD-SYMBOLS : <fs_variable>  TYPE any.
  FIELD-SYMBOLS : <fs_variable1> TYPE any.
  FIELD-SYMBOLS <fs_matnr> TYPE any.

  ln_file = wd_context->get_child_node( name = wd_this->wdctx_file ).  " Uploaded File
  le_file = ln_file->get_element( ).

  IF le_file IS NOT INITIAL.

    le_file->get_static_attributes(
      IMPORTING static_attributes = ls_file ).


    MOVE 'B' TO lv_app_typ.

*"* Create Class
    CREATE OBJECT lc_mass.


***    SELECT *
***          FROM /inowits/mass_f
***            INTO TABLE lt_fields
***            WHERE app_typ EQ 'B'
***              AND use_rul EQ 'U'.

    SELECT f~app_typ f~fld_nam tbl_nam
           dat_ele
      use_rul
      mandatory
      read_only
      priority
        FROM /inowits/mass_f AS f INNER JOIN
      /inowits/mass_in AS i ON f~fld_nam EQ i~fld_nam
          INTO CORRESPONDING FIELDS OF TABLE lt_fields
          WHERE f~app_typ EQ 'B'
              AND i~app_typ EQ 'B'
              AND use_rul EQ 'U'
      ORDER BY indx.

    DESCRIBE TABLE lt_fields
      LINES lv_fields.

    IF lt_fields[] IS NOT INITIAL.

      DESCRIBE TABLE lt_fields LINES lv_field_count. " Get no. of rows

***      end editing

*"* To create dynamic table
      CLEAR lt_fieldcat.

      LOOP AT lt_fields
         INTO ls_fields.

        comp_wa-name = ls_fields-fld_nam.
        comp_wa-type ?= cl_abap_datadescr=>describe_by_name( ls_fields-dat_ele ).

        APPEND comp_wa TO comp_tab.


      ENDLOOP.


      struct_type = cl_abap_structdescr=>create( comp_tab ).
      table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).


      CREATE DATA lt_dyn_table TYPE HANDLE table_type.
      ASSIGN lt_dyn_table->* TO <fs_table>.                  "Dynamic table

      CREATE DATA lw_dyn_table LIKE LINE OF <fs_table>.
      ASSIGN lw_dyn_table->* TO <fs_wa>.

*"* Getting Excel Data
      "FM to convert XString to String
      CALL FUNCTION 'HR_KR_XSTRING_TO_STRING'
        EXPORTING
          in_xstring = ls_file-file_content
        IMPORTING
          out_string = lv_string.

*"*String to table
      SPLIT  lv_string AT cl_abap_char_utilities=>newline INTO TABLE lt_string.
      DELETE lt_string INDEX 1. " Delete first row (Column Header)

      LOOP AT lt_string
         INTO ls_string .

        lv_strlen = strlen( ls_string ).    " Remove # from Last Field

        IF lv_strlen GT 0.
          SUBTRACT 1 FROM lv_strlen.
        ENDIF.

        MOVE ls_string+0(lv_strlen) TO ls_string_1.


        SPLIT ls_string_1 AT ',' INTO TABLE lt_field. "cl_abap_char_utilities=>horizontal_tab

        LOOP AT lt_field
           INTO ls_field.

          lv_index = sy-tabix.   " Index


          READ TABLE lt_fields INTO ls_fields INDEX lv_index.
          " Move data from string table to Internal Table
          ASSIGN COMPONENT ls_fields-fld_nam OF STRUCTURE <fs_wa> TO <fs_variable1>.
          <fs_variable1> = ls_field.

        ENDLOOP.


        APPEND <fs_wa> TO <fs_table>.  " Move data to internal table


        CLEAR: lv_error, ls_string_1,<fs_wa>.

      ENDLOOP.


    ENDIF.

  ENDIF.
  LOOP AT <fs_table> ASSIGNING <fs_wa>.
    ASSIGN COMPONENT 'HEAD_ID' OF STRUCTURE <fs_wa> TO <fs_matnr>.
    IF <fs_matnr> IS ASSIGNED.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = <fs_matnr>
        IMPORTING
          output = <fs_matnr>.

    ENDIF.
    ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_wa> TO <fs_matnr>.
    IF <fs_matnr> IS ASSIGNED.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = <fs_matnr>
        IMPORTING
          output = <fs_matnr>.

    ENDIF.

  ENDLOOP.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.
  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  UNASSIGN <fs_wa>.

  LOOP AT <fs_table> ASSIGNING <fs_wa>.

    MOVE-CORRESPONDING <fs_wa> TO ls_stpo.
    APPEND ls_stpo TO lt_stpo.
    CLEAR ls_stpo.

  ENDLOOP.
  lo_nd_stpo->bind_table( new_items = lt_stpo set_initial_elements = abap_true ).

**  wd_this->mlb_after_upload( <fs_table> ).
  "********************************************************************************
  "********************************************************************************
  "********************************************************************************
**  "* Data Declaration
**  " File Upload
**  data lv_werks         TYPE        werks_d.
**  data lv_lgort         TYPE        LGORT_d.
**  data lv_WHflag        TYPE        CHAR1.
**
**  data lv_LGNUM        TYPE         LGNUM.
**  data lv_PRCTR        TYPE         PRCTR.
**  DATA LV_FIELDS       TYPE         COUNT.
**
**  DATA LT_M_VIEW       TYPE TABLE OF   /inowits/M_VIEW.
**  DATA LS_M_VIEW       TYPE            /inowits/M_VIEW.
**
**
**  DATA ln_file        TYPE REF TO   if_wd_context_node.
**  DATA le_file        TYPE REF TO   if_wd_context_element.
**  DATA ls_file        TYPE          wd_this->element_file.
**
**  DATA conv           TYPE REF TO   cl_abap_conv_in_ce.
**
**  DATA lt_field       TYPE          string_table.
**  DATA ls_field       TYPE          string.
**
**  DATA lv_string      TYPE          string.
**  DATA ls_string      TYPE          string.
**  DATA ls_string_1    TYPE          string.
**  DATA lt_string      TYPE          string_table.
**  DATA lv_lines       TYPE          i.
**  DATA lv_strlen      TYPE          i.
**
**  " Uploading the excel details to table
**  DATA lt_dyn_table   TYPE REF TO   data.
**  DATA lw_dyn_table   TYPE REF TO   data.
**  DATA lt_fieldcat    TYPE          lvc_t_fcat.
**  DATA lw_fieldcat    LIKE LINE OF  lt_fieldcat.
**
**  DATA lc_mass        TYPE REF TO   /inowits/cl_mass_mdm.  " Class
**
**  DATA ln_field       TYPE REF TO   if_wd_context_node.
**
**  DATA lt_fields      TYPE TABLE OF /inowits/mass_f.
**  DATA lt_fields1     TYPE TABLE OF /inowits/mass_f.
**  DATA ls_fields      TYPE          /inowits/mass_f.
**
**  DATA lt_dfis        TYPE TABLE OF dfies.
**  DATA ls_dfis        TYPE          dfies.
**  DATA lv_fld_len     TYPE          i.
**  DATA lv_tabname     TYPE          tabname.
**  DATA lv_fieldname   TYPE          fieldname.
**
**  DATA lv_app_typ     TYPE          /inowits/mdm_typ.
**
**  DATA ls_return      TYPE          bapireturn.
**  DATA lv_text        TYPE          string.
**
**  DATA lv_col         TYPE          i.
**  DATA lv_field_count TYPE          i.
**  DATA lv_index       TYPE          i.
**  DATA lv_error       TYPE          c.
**
**  DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
**  DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type
**  DATA dataref        TYPE REF TO  data.                 "Dynamic data
**  DATA comp_tab       TYPE         cl_abap_structdescr=>component_table.
**  DATA comp_wa        LIKE LINE OF comp_tab.
**
**  CONSTANTS c_x       TYPE          c VALUE 'X'.
**
**  FIELD-SYMBOLS : <fs_table>     TYPE STANDARD TABLE.
**  FIELD-SYMBOLS : <fs_tables>    TYPE any.
**  FIELD-SYMBOLS : <fs_wa>        TYPE any.
**  FIELD-SYMBOLS : <fs_variable>  TYPE any.
**  FIELD-SYMBOLS : <fs_variable1> TYPE any.
**  FIELD-SYMBOLS <fs_matnr> TYPE ANY.
**
**  ln_file = wd_context->get_child_node( name = wd_this->wdctx_file ).  " Uploaded File
**  le_file = ln_file->get_element( ).
**
**  IF le_file IS NOT INITIAL.
**
**    le_file->get_static_attributes(
**      IMPORTING static_attributes = ls_file ).
**
**
**    MOVE 'B' TO lv_app_typ.
**
***"* Create Class
**    CREATE OBJECT lc_mass.
**
**
**    SELECT *
**          FROM /inowits/mass_f
**            INTO TABLE lt_fields
**            WHERE APP_TYP eq 'B'
**              and USE_RUL eq 'U'.
**
**
**    DESCRIBE TABLE lt_fields
**      LINES LV_FIELDS.
**
**    IF lt_fields[] IS NOT INITIAL.
**
**      DESCRIBE TABLE lt_fields LINES lv_field_count. " Get no. of rows
**
*****      end editing
**
***"* To create dynamic table
**      CLEAR lt_fieldcat.
**
**      LOOP AT lt_fields
**         INTO ls_fields.
**
**        comp_wa-name = ls_fields-fld_nam.
**        comp_wa-type ?= cl_abap_datadescr=>describe_by_name( ls_fields-dat_ele ).
**
**        APPEND comp_wa TO comp_tab.
**
**
**      ENDLOOP.
**
**
**      struct_type = cl_abap_structdescr=>create( comp_tab ).
**      table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).
**
**
**      CREATE DATA lt_dyn_table TYPE HANDLE table_type.
**      ASSIGN lt_dyn_table->* TO <fs_table>.                  "Dynamic table
**
**      CREATE DATA lw_dyn_table LIKE LINE OF <fs_table>.
**      ASSIGN lw_dyn_table->* TO <fs_wa>.
**
***"* Getting Excel Data
**      "FM to convert XString to String
**      CALL FUNCTION 'HR_KR_XSTRING_TO_STRING'
**        EXPORTING
**          in_xstring = ls_file-file_content
**        IMPORTING
**          out_string = lv_string.
**
***"*String to table
**      SPLIT  lv_string AT cl_abap_char_utilities=>newline INTO TABLE lt_string.
**      DELETE lt_string INDEX 1. " Delete first row (Column Header)
**
**      LOOP AT lt_string
**         INTO ls_string .
**
**        lv_strlen = strlen( ls_string ).    " Remove # from Last Field
**
**        IF lv_strlen GT 0.
**          SUBTRACT 1 FROM lv_strlen.
**        ENDIF.
**
**        MOVE ls_string+0(lv_strlen) TO ls_string_1.
**
**        SPLIT ls_string_1 AT cl_abap_char_utilities=>horizontal_tab INTO TABLE lt_field.
**
**        LOOP AT lt_field
**           INTO ls_field.
**
**          lv_index = sy-tabix.   " Index
**
**
**          READ TABLE lt_fields INTO ls_fields INDEX lv_index.
**          " Move data from string table to Internal Table
**          ASSIGN COMPONENT ls_fields-fld_nam OF STRUCTURE <fs_wa> TO <fs_variable1>.
**          <fs_variable1> = ls_field.
**
**        ENDLOOP.
**
**
**        APPEND <fs_wa> TO <fs_table>.  " Move data to internal table
**
**
**        CLEAR: lv_error, ls_string_1,<fs_wa>.
**
**      ENDLOOP.
**
**
**    ENDIF.
**
**  ENDIF.
**  LOOP AT <fs_table> ASSIGNING <fs_wa>.
**    ASSIGN COMPONENT 'HEAD_ID' OF STRUCTURE <fs_wa> TO <fs_matnr>.
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**      EXPORTING
**        input        = <fs_matnr>
**     IMPORTING
**       OUTPUT        = <fs_matnr>
**              .
**     ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_wa> TO <fs_matnr>.
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**      EXPORTING
**        input        = <fs_matnr>
**     IMPORTING
**       OUTPUT        = <fs_matnr>
**              .
**
**  ENDLOOP.
**
**  wd_this->mlb_after_upload( <fs_table> ).

endmethod.

METHOD item_detail .

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA ls_stpo_in1 TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.
  DATA lt_stpo_in1 TYPE        wd_this->elements_stpo_in.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ) .
  le_stpo_in = ln_stpo_in->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA lv_text TYPE string.

*  le_stpo_in = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  le_stpo_in = ln_stpo_in->get_element( ).

  le_stpo_in->get_static_attributes( IMPORTING static_attributes = ls_stpo_in ).

  LOOP AT lt_stpo INTO ls_stpo.

    le_stpo->get_static_attributes(
    IMPORTING
      static_attributes = ls_stpo ).

  ENDLOOP.

*  ln_stpo_in->bind_structure( ls_stpo_in ).

  APPEND ls_stpo_in TO lt_stpo_in1.

  DATA lv_lines TYPE i.
  DATA lv_item1 TYPE numc4.

  FREE lt_stpo_in.

  MOVE  wd_this->lt_stpo TO lt_stpo_in.

  LOOP AT lt_stpo_in1 INTO ls_stpo_in WHERE menge NE '0.000'.

    READ TABLE lt_stpo_in TRANSPORTING NO FIELDS
    WITH KEY posnr = ls_stpo_in-posnr." uposz = ls_stpu-uposz.

    IF sy-subrc NE 0.
      APPEND ls_stpo_in TO wd_this->lt_stpo.

      MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.

      MODIFY lt_stpo FROM ls_stpo
      TRANSPORTING posnr
      WHERE posnr = ls_stpo_in-posnr.

    ELSE.

      MODIFY wd_this->lt_stpo FROM ls_stpo_in
      TRANSPORTING posnr "idnrk menge meins rekrs
      WHERE posnr = ls_stpo_in-posnr." AND uposz = ls_stpu-uposz.

    ENDIF.

  ENDLOOP.

  FREE lt_stpo_in1.

  MOVE wd_this->lt_stpo TO lt_stpo_in1.
  LOOP AT  lt_stpo_in1 INTO ls_stpo_in.

    MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
    APPEND ls_stpo TO lt_stpo.

  ENDLOOP.

  ln_stpo_in->bind_structure( ls_stpo_in ).
*  MOVE wd_this->lt_stpo TO lt_stpo.

  DELETE lt_stpo_in1 WHERE posnr NE ls_stpo_in-posnr.
  DELETE lt_stpo WHERE posnr NE ls_stpo_in-posnr.

  DESCRIBE TABLE lt_stpo LINES lv_lines.

*  CLEAR ls_stpo_in.

  DO 17 TIMES.

    lv_item1 = lv_item1 + 10.

    IF lv_lines LT sy-index.

      MOVE lv_item1 TO ls_stpo-posnr.
*      MOVE-CORRESPONDING ls_stpo_in to ls_stpo_in1.
      MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.

      APPEND ls_stpo TO lt_stpo.
*      APPEND ls_stpo_in1 TO lt_stpo_in1.

      CLEAR: ls_stpo_in,ls_stpo.

    ENDIF.

  ENDDO.

  ln_stpo->bind_table( new_items =  lt_stpo"_in1
   set_initial_elements = abap_true ).

  CLEAR lt_stpo_in.

ENDMETHOD.

METHOD item_visibility .
  DATA ln_item_visi TYPE REF TO if_wd_context_node.
  DATA le_item_visi TYPE REF TO if_wd_context_element.
  DATA ls_item_visi TYPE wd_this->element_item_visi.

  ln_item_visi = wd_context->get_child_node( name = wd_this->wdctx_item_visi ).

  le_item_visi = ln_item_visi->get_element( ).

  DATA ln_stpo TYPE REF TO if_wd_context_node.

  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  le_stpo = ln_stpo->get_element( ).

  IF le_stpo IS NOT INITIAL.

    le_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

    IF ls_stpo-postp = 'L' OR ls_stpo-postp = 'R'.

      le_item_visi->set_attribute(
        EXPORTING
          name  = 'DISC'
          value = abap_true ).

      IF ls_stpo-nfeag IS NOT INITIAL AND ls_stpo-nfgrp IS NOT INITIAL.
* get message manager
        DATA lo_api_controller     TYPE REF TO if_wd_controller.
        DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

        lo_api_controller ?= wd_this->wd_get_api( ).

        CALL METHOD lo_api_controller->get_message_manager
          RECEIVING
            message_manager = lo_message_manager.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter either a discontinuation group or a follow-up group'
            element        = le_stpo
            attribute_name = 'NFEAG'.

        wd_this->gv_error_item = 'X'.

      ENDIF.

    ENDIF.

    IF ls_stpo-postp NE 'D' AND ls_stpo-postp NE 'T' AND ls_stpo-alpgr IS NOT INITIAL.

      le_item_visi->set_attribute(
        EXPORTING
          name  = 'ALTER'
          value = abap_true ).

    ELSEIF ls_stpo-alpgr IS INITIAL.

      le_item_visi->set_attribute(
        EXPORTING
          name  = 'ALTER'
          value = abap_false ).

    ENDIF.

  ENDIF.

ENDMETHOD.

METHOD mlb_after_upload .
  TYPES: BEGIN OF ty_matnr,
    matnr TYPE matnr,
    END OF ty_matnr.

  DATA: lt_matnr TYPE TABLE OF ty_matnr,
        ls_matnr TYPE ty_matnr.

  TYPES: BEGIN OF ty_mara,
    matnr TYPE matnr,
    maktx TYPE maktx,
*    meins TYPE kmpme,
    END OF ty_mara.

  DATA: lt_mara TYPE TABLE OF ty_mara,
        ls_mara TYPE ty_mara.

  DATA: ls_stpo TYPE wd_this->element_stpo,
        ls_buff TYPE /inowits/mb_head.

  DATA: lv_posnr TYPE sposn.

  FIELD-SYMBOLS <fs_any> TYPE any.
  FIELD-SYMBOLS <fs_matnr> TYPE any.
  FIELD-SYMBOLS <fs_buffer> TYPE /inowits/mb_head.
  FIELD-SYMBOLS <fs_stpo> TYPE wd_this->element_stpo.

  LOOP AT it_matnr ASSIGNING <fs_any>.
    ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_any> TO <fs_matnr>.
    MOVE <fs_matnr> TO ls_matnr-matnr.
    APPEND ls_matnr TO lt_matnr.
  ENDLOOP.

  SELECT matnr
        FROM mast
    INTO TABLE wd_this->gt_matnr
    FOR ALL ENTRIES IN lt_matnr
    WHERE matnr = lt_matnr-matnr.

  SELECT mara~matnr maktx "meins
    FROM mara INNER JOIN makt
    ON mara~matnr EQ makt~matnr
    INTO TABLE lt_mara
    FOR ALL ENTRIES IN lt_matnr
    WHERE mara~matnr = lt_matnr-matnr.

  IF sy-subrc EQ 0.
    LOOP AT it_matnr ASSIGNING <fs_any>.
*      ADD 10 TO ls_stpo-posnr.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input  = ls_stpo-posnr
*        IMPORTING
*          output = ls_stpo-posnr.

      ASSIGN COMPONENT 'HEAD_ID' OF STRUCTURE <fs_any> TO <fs_matnr>.
      MOVE-CORRESPONDING <fs_any> TO ls_buff.
      MOVE-CORRESPONDING <fs_any> TO ls_stpo.
      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_any> TO <fs_matnr>.
      READ TABLE lt_mara INTO ls_mara WITH KEY matnr = <fs_matnr>.
      IF sy-subrc EQ 0.
        MOVE ls_mara-maktx TO ls_buff-potx1.
        MOVE ls_mara-maktx TO ls_stpo-ktext.
*        MOVE ls_mara-meins TO ls_stpo-meins.
      ENDIF.
      ASSIGN COMPONENT 'POSTP' OF STRUCTURE <fs_any> TO <fs_matnr>.
      IF <fs_matnr> IS INITIAL.
        MOVE 'L' TO ls_buff-postp.
        MOVE 'L' TO ls_stpo-postp.
        else.
          CASE <fs_matnr>.
            WHEN 'T'.
            move ls_buff-potx1 to ls_stpo-ktext.
          ENDCASE.
      ENDIF.

      APPEND ls_buff TO wd_this->gt_bom_ztable.
      APPEND ls_stpo TO wd_this->gt_stpo_item.
    ENDLOOP.
  ENDIF.
  SORT wd_this->gt_bom_ztable by head_id.
  LOOP AT wd_this->gt_bom_ztable ASSIGNING <fs_buffer>.
    AT NEW head_id.
      CLEAR lv_posnr.
    ENDAT.
    ADD 10 TO lv_posnr.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_posnr
      IMPORTING
        output = lv_posnr.
    READ TABLE wd_this->gt_stpo_item ASSIGNING <fs_stpo> WITH KEY idnrk = <fs_buffer>-idnrk
    ktext = <fs_buffer>-potx1 posnr = <fs_buffer>-posnr postp = <fs_buffer>-postp.
    IF sy-subrc EQ 0.
      MOVE lv_posnr TO <fs_stpo>-posnr.
      MOVE lv_posnr TO <fs_buffer>-posnr.
    ENDIF.
  ENDLOOP.

ENDMETHOD.

METHOD modify_buffer .

  DATA ls_buffer TYPE /inowits/mb_head.
  DATA ls_buffer_modi TYPE /inowits/mb_head.

  DATA ls_stpo_item TYPE wd_this->element_stpo.
  DATA lv_desc TYPE maktx.

  DATA: lv_new_matnr TYPE matnr,
        lv_old_matnr TYPE matnr.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input         = iv_new_matnr
   IMPORTING
     OUTPUT        = lv_new_matnr.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input         = iv_old_matnr
   IMPORTING
     OUTPUT        = lv_old_matnr.


  READ TABLE wd_this->gt_bom_ztable TRANSPORTING NO FIELDS
   WITH KEY head_id = lv_new_matnr.

  if sy-subrc eq 4.

  SELECT SINGLE maktx
    FROM makt
    INTO lv_desc
    WHERE matnr = lv_new_matnr
    AND spras = sy-langu.


  LOOP AT wd_this->gt_bom_ztable INTO ls_buffer
    WHERE idnrk = lv_old_matnr.
    MOVE-CORRESPONDING ls_buffer TO ls_buffer_modi.
    ls_buffer_modi-idnrk = lv_new_matnr.
    ls_buffer_modi-potx1 = lv_desc.
    MODIFY wd_this->gt_bom_ztable FROM ls_buffer_modi INDEX sy-tabix.
    CLEAR: ls_buffer,ls_buffer_modi.
  ENDLOOP.

  SORT wd_this->gt_bom_ztable BY head_id.
  DELETE ADJACENT DUPLICATES FROM wd_this->gt_bom_ztable.

  LOOP AT wd_this->gt_stpo_item INTO ls_stpo_item
    WHERE idnrk = lv_old_matnr.
    ls_stpo_item-idnrk = lv_new_matnr.
    ls_stpo_item-ktext = lv_desc.
    MODIFY wd_this->gt_stpo_item FROM ls_stpo_item INDEX sy-tabix.
  ENDLOOP.

  SORT wd_this->gt_stpo_item BY idnrk.
  DELETE ADJACENT DUPLICATES FROM wd_this->gt_stpo_item.

ELSE.
*     get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*     report message
  CALL METHOD lo_message_manager->report_error_message
    EXPORTING
      message_text = 'Parent Element cannot be modified'.
ENDIF.

ENDMETHOD.

METHOD read_top_stack .
  DATA lo_nd_bom_stack TYPE REF TO if_wd_context_node.
  DATA lt_bom_stack TYPE wd_this->elements_bom_stack.
  DATA ls_bom_stack TYPE wd_this->element_bom_stack.
  DATA ls_top_index TYPE int4.

  lo_nd_bom_stack = wd_context->get_child_node( name = wd_this->wdctx_bom_stack ).

  lo_nd_bom_stack->get_static_attributes_table( IMPORTING table = lt_bom_stack ).

  DESCRIBE TABLE lt_bom_stack LINES ls_top_index.

  READ TABLE lt_bom_stack INTO ls_bom_stack INDEX ls_top_index.

  ev_matnr = ls_bom_stack-matnr.

ENDMETHOD.

METHOD re_arrange_item .

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA lv_item TYPE num4.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

  IF lt_stpo IS NOT INITIAL.
    LOOP AT lt_stpo ASSIGNING FIELD-SYMBOL(<fs_stpo>).
      lv_item = lv_item + 10.
      ASSIGN COMPONENT 'POSNR' OF STRUCTURE <fs_stpo> TO FIELD-SYMBOL(<lv_sno>).
      IF <lv_sno> IS ASSIGNED.
        MOVE lv_item TO <lv_sno>.
      ENDIF.
    ENDLOOP.

    lo_nd_stpo->bind_table( new_items = lt_stpo set_initial_elements = abap_true ).

  ENDIF.

ENDMETHOD.

method SAVE_NEW_DATA_TO_GT . "#EC NEEDED
*  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*  DATA lt_bom_items TYPE wd_this->elements_bom_items.
*  DATA ls_bom_items TYPE wd_this->element_bom_items.
*
*  DATA ls_bom_items_temp TYPE LINE OF /inowits/mlb_all_tt.
*  DATA lv_head_id TYPE int4.
*  DATA lv_count TYPE int4.
*
*  lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).
*
*  lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).
*
*  CLEAR lv_count.
*  DELETE lt_bom_items WHERE idnrk IS INITIAL.
*
*  LOOP AT lt_bom_items INTO ls_bom_items.
*    lv_count = lv_count + 1.
*    READ TABLE wd_this->gt_bom_ztable INTO ls_bom_items_temp
*    WITH KEY idnrk = ls_bom_items-idnrk . " head_id = ls_bom_items-head_id.
*    IF sy-subrc EQ 4.
*      MOVE-CORRESPONDING ls_bom_items TO ls_bom_items_temp.
*      MOVE iv_matnr TO ls_bom_items_temp-head_id.
*      MOVE lv_count TO ls_bom_items_temp-item_id.
*      "Added on 6/Oct/15.
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input         = ls_bom_items_temp-idnrk
*       IMPORTING
*         OUTPUT        = ls_bom_items_temp-idnrk
*                .
*      "End
*
*      APPEND ls_bom_items_temp TO wd_this->gt_bom_ztable.
*    ENDIF.
*  ENDLOOP.
endmethod.

method SET_MAT_DETAILS . "#EC NEEDED
*   TYPES: BEGIN OF ty_bom,
*    matnr TYPE matnr,
*    END OF ty_bom.
*
*  TYPES: BEGIN OF ty_desc,
*    idnrk TYPE idnrk,
*    ktext TYPE ktext,
*    datuv TYPE datuv,
*    meins TYPE meins,
*    END OF ty_desc.
*
*  DATA: lt_bom_exist TYPE TABLE OF ty_bom,
*        ls_bom_exist TYPE ty_bom.
*
*  DATA : lt_desc TYPE TABLE OF ty_desc,
*        ls_desc TYPE ty_desc.
*
*  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
*
*  DATA lt_bom_items     TYPE wd_this->elements_bom_items.
*  DATA lt_bom_items_temp     TYPE wd_this->elements_bom_items.
*  DATA lt_bom_items_desc     TYPE wd_this->elements_bom_items.
*  DATA ls_bom_items     TYPE wd_this->element_bom_items.
*
*  DATA: ls_buffer TYPE /inowits/mlb_all.
*
*  FIELD-SYMBOLS <fs_bom_items> TYPE wd_this->element_bom_items.
*
*  lo_nd_bom_items = wd_context->get_child_node(
*  name = wd_this->wdctx_bom_items ).
*
*  lo_nd_bom_items->get_static_attributes_table(
*  IMPORTING table = lt_bom_items ).
*
*  append LINES OF lt_bom_items to lt_bom_items_desc.
*
*  LOOP AT wd_this->gt_bom_ztable INTO ls_buffer.
*    DELETE lt_bom_items_desc WHERE idnrk = ls_buffer-idnrk.
*  ENDLOOP.
*
*  SELECT
*    mara~matnr AS idnrk
*    maktx AS ktext
*    datab AS datuv
*    meins
*  FROM mara INNER JOIN makt ON mara~matnr = makt~matnr
*  INTO CORRESPONDING FIELDS OF TABLE lt_desc
*  FOR ALL ENTRIES IN lt_bom_items_desc
*  WHERE mara~matnr = lt_bom_items_desc-idnrk.
*
*  IF sy-subrc EQ 0.
*    "Check weather BOM Exists or Not.
*
*
*    LOOP AT lt_bom_items ASSIGNING <fs_bom_items>.
*      READ TABLE lt_desc INTO ls_desc WITH KEY idnrk = <fs_bom_items>-idnrk.
*      IF sy-subrc EQ 0.
*        <fs_bom_items>-ktext = ls_desc-ktext.
*        <fs_bom_items>-meins = ls_desc-meins.
*        <fs_bom_items>-datuv = ls_desc-datuv.
*        MOVE ls_desc-idnrk TO <fs_bom_items>-old_comp.
*      ENDIF.
*      CLEAR ls_desc.
*    ENDLOOP.
*  ENDIF.
*  "USed earlier coz type compatibility
**    wd_assist->get_comp_desc(
**    EXPORTING it_bom = lt_bom_items
**      IMPORTING et_bom = lt_bom_items_new ).
*  APPEND LINES OF lt_bom_items to lt_bom_items_temp.
*  DATA : ls_bom_matnr TYPE wd_this->element_exist_bom_matnr.
*
*  LOOP AT wd_this->gt_matnr INTO ls_bom_matnr.
*    DELETE lt_bom_items_temp WHERE idnrk eq ls_bom_matnr-matnr.
*  ENDLOOP.
*
*  IF lt_bom_items_temp IS NOT INITIAL.
*    SELECT matnr
*      FROM mast
*      APPENDING TABLE wd_this->gt_matnr
*      FOR ALL ENTRIES IN lt_bom_items_temp
*      WHERE matnr EQ lt_bom_items_temp-idnrk.
*
*    IF sy-subrc EQ 0.
*      LOOP AT wd_this->gt_matnr INTO ls_bom_exist.
*        READ TABLE lt_bom_items ASSIGNING <fs_bom_items>
*        WITH KEY idnrk = ls_bom_exist-matnr.
*        IF sy-subrc EQ 0 AND <fs_bom_items> IS ASSIGNED.
*          MOVE 'ICON_VARIANTS' TO <fs_bom_items>-icon.
*        ENDIF.
*      ENDLOOP.
*    ENDIF.
*  ENDIF.
*  "Added on 6/oct/15.
*  LOOP AT lt_bom_items ASSIGNING <fs_bom_items>.
*    SHIFT <fs_bom_items>-idnrk LEFT DELETING LEADING '0'.
*  ENDLOOP.
*  "End
*  lo_nd_bom_items->bind_table( new_items = lt_bom_items ).
endmethod.

METHOD set_rules .

  TYPES : BEGIN OF ty_nodeinfo,
            nodename TYPE string,
            node     TYPE REF TO if_wd_context_node,
            nodeinfo TYPE REF TO if_wd_context_node_info,
          END OF ty_nodeinfo.

*  DATA   lo_nd_gen                  TYPE REF TO if_wd_context_node.
*  DATA   lo_el_gen                  TYPE REF TO if_wd_context_element.
*  DATA   ls_gen                     TYPE wd_this->element_gen.
*  DATA   lv_ktokd                   TYPE wd_this->element_gen-ktokd.
*  DATA   lv_transid                 TYPE wd_this->element_gen-transid.

  DATA   ln_nodeinfo                TYPE REF TO if_wd_context_node_info.
  DATA   ln_node                    TYPE REF TO if_wd_context_node.
  DATA   lt_nodes                   TYPE wdr_context_child_info_map.
  DATA   ls_nodes                   LIKE LINE OF lt_nodes.

  DATA   lo_api_controller          TYPE REF TO if_wd_controller.

  DATA   lo_comp_api                TYPE REF TO if_wd_component.
  DATA   lo_appl_api                TYPE REF TO if_wd_application.
  DATA   lo_appl_info               TYPE REF TO if_wd_rr_application.

  DATA   lo_api_interfacecontroller TYPE REF TO if_wd_controller.
  DATA   lo_context                 TYPE REF TO if_wd_context.
  DATA   lo_root_node               TYPE REF TO if_wd_context_node.
  DATA   lo_nd_data                 TYPE REF TO if_wd_context_node_info.

  DATA   lt_nodeinfo                TYPE TABLE OF ty_nodeinfo.
  DATA   ls_nodeinfo                TYPE ty_nodeinfo.

  DATA   lv_view                    TYPE REF TO if_wd_view.
  DATA   lo_interfaccontroller      TYPE REF TO if_wd_component_usage.
  DATA   lv_app                     TYPE string.
  DATA   l_ref_interfacecontroller  TYPE REF TO /inowits/iwci_mdm_config .
  DATA   lo_interfacecontroller     TYPE REF TO /inowits/iwci_mdm_config .

  DATA   ls_child_node              LIKE LINE OF lt_child_nodes.

*  DATA   lo_nd_mode                 TYPE REF TO if_wd_context_node.
*  DATA   lo_el_mode                 TYPE REF TO if_wd_context_element.
*  DATA   ls_mode                    TYPE wd_this->element_mode.
*  DATA   lv_display                 TYPE wd_this->element_mode-display.

  DATA   lo_cmp_usage               TYPE REF TO if_wd_component_usage.
  DATA   lv_status                  TYPE /inowits/trnas_status.
  DATA   lv_draft                   TYPE boolean.
  DATA   lv_wid                     TYPE /inowits/m_trans-top_wi_id.

*  lo_nd_mode = wd_context->get_child_node( name = wd_this->wdctx_mode ).
*  lo_el_mode = lo_nd_mode->get_element( ).
*  lo_el_mode->get_attribute(
*  EXPORTING
*    name =  `DISPLAY`
*  IMPORTING
*    value = lv_display ).
*
*  lo_nd_gen = wd_context->get_child_node( name = wd_this->wdctx_gen ).
*  lo_el_gen = lo_nd_gen->get_element( ).
*  lo_el_gen->get_attribute(
*  EXPORTING
*    name =  `KTOKD`
*  IMPORTING
*    value = lv_ktokd ).
*
*  lo_el_gen->get_attribute(
*  EXPORTING
*    name =  `TRANSID`
*  IMPORTING
*    value = lv_transid ).
*
*
**  Checking whether it is save as draft from dashboard
*  SELECT SINGLE status top_wi_id
*  FROM /inowits/m_trans
*  INTO (lv_status,lv_wid)
*  WHERE transid = lv_transid.
*
*  IF  sy-subrc  = 0 .
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*      EXPORTING
*        input  = lv_wid
*      IMPORTING
*        output = lv_wid.
*
*
*    IF lv_status IS INITIAL AND lv_wid EQ 0.
*      lv_draft = 'X'.
*    ENDIF.
*
*  ENDIF.



  lo_api_interfacecontroller = wd_this->wd_get_api( ).
  lo_context = lo_api_interfacecontroller->get_context( ).
  lo_root_node = lo_context->root_node.
  lo_nd_data = lo_context->root_node_info.

  CALL METHOD lo_nd_data->get_child_nodes
    RECEIVING
      child_nodes = lt_nodes.

  LOOP AT lt_nodes INTO ls_nodes.
    ln_node = wd_context->get_child_node( ls_nodes-name ).
    ln_nodeinfo = ln_node->get_node_info( ).

    ls_nodeinfo-nodename = ls_nodes-name.
    ls_nodeinfo-node = ln_node.
    ls_nodeinfo-nodeinfo = ln_nodeinfo.
    APPEND ls_nodeinfo TO lt_nodeinfo.
    CLEAR ls_nodeinfo.
  ENDLOOP.

  lv_view = lv_wd_view.
  lo_api_controller ?= wd_this->wd_get_api( ).

  lo_cmp_usage =   wd_this->wd_cpuse_rules_engine( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_rules_engine( ).

*  IF lv_display IS NOT INITIAL.
*    lv_app = 'DB_C'.
*  ELSE.
  lv_app = 'B'.
*  ENDIF.
*
*  IF wd_this->lv_db_ktokd IS NOT INITIAL.
*    wd_this->lv_ktokd = wd_this->lv_db_ktokd.
*  ENDIF.
*
*  IF wd_this->lv_ktokd IS INITIAL.
*    wd_this->lv_ktokd = lv_ktokd.
*  ENDIF.

  DATA lo_nd_no_rule TYPE REF TO if_wd_context_node.
  DATA lo_el_no_rule TYPE REF TO if_wd_context_element.
  DATA ls_no_rule TYPE wd_this->element_no_rule.

  lo_nd_no_rule = wd_context->get_child_node( name = wd_this->wdctx_no_rule ).
  lo_el_no_rule = lo_nd_no_rule->get_element( ).
  lo_el_no_rule->get_static_attributes(
    IMPORTING
      static_attributes = ls_no_rule ).

  IF ls_no_rule-rule NE 'X'.

    lo_interfacecontroller->set_init(
    EXPORTING
      lt_child_nodes    = lt_child_nodes
      lo_api_controller = lo_api_controller " ref to if_wd_controller
      lt_nodeinfo       = lt_nodeinfo            " table
      lv_app            = lv_app                 " c
*    lv_key            = wd_this->lv_ktokd       " string
      lv_view           = lv_wd_view              " ref to if_wd_view
      lv_viewname       = lv_viewname             " string
      lv_draft          = lv_draft                "

      ).

  ENDIF.


ENDMETHOD.

METHOD set_status .

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo TYPE REF TO if_wd_context_element.

  DATA lt_stpo TYPE wd_this->elements_stpo.

  DATA ls_stpo_temp TYPE /inowits/mb_head.

  DATA ls_exist_bom_matnr  TYPE wd_this->element_exist_bom_matnr.

  FIELD-SYMBOLS <fs_stpo> TYPE wd_this->element_stpo.

  DATA lv_index TYPE i.

  lo_nd_stpo = wd_context->get_child_node(
  name = wd_this->wdctx_stpo ).

  lo_nd_stpo->get_static_attributes_table(
  IMPORTING table = lt_stpo ).

  "Added on 7/Sep/15.
  LOOP AT lt_stpo ASSIGNING <fs_stpo>
    WHERE idnrk IS NOT INITIAL.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = <fs_stpo>-idnrk
      IMPORTING
        output = <fs_stpo>-idnrk.

  ENDLOOP.

  LOOP AT lt_stpo ASSIGNING <fs_stpo>
                 WHERE ktext IS NOT INITIAL.

    lv_index = sy-tabix.


    IF <fs_stpo> IS ASSIGNED.

      IF <fs_stpo>-postp = 'T' OR
         <fs_stpo>-postp = 'D' OR
         <fs_stpo>-postp = 'K'.

        MOVE 'ICON_DISPLAY_TEXT' TO <fs_stpo>-icon.

      ELSE.
        "Check for existing BOM
        READ TABLE wd_this->gt_matnr INTO ls_exist_bom_matnr
                                     WITH KEY matnr = <fs_stpo>-idnrk.

        IF sy-subrc EQ 4.
          READ TABLE wd_this->gt_bom_ztable INTO ls_stpo_temp
                                            WITH KEY head_id = <fs_stpo>-idnrk.
          IF sy-subrc EQ 0.

            MOVE 'ICON_YELLOW_LIGHT' TO <fs_stpo>-icon.
            MOVE 'Child Component exists' TO <fs_stpo>-tooltip.

            lo_el_stpo = lo_nd_stpo->get_element( index = lv_index ). " Added by gokul

            lo_el_stpo->set_attribute_property(
                EXPORTING
                  attribute_name = 'IDNRK'
                  property       = '3'
                  value          = abap_true ).

          ELSE.

            MOVE 'ICON_GREEN_LIGHT' TO <fs_stpo>-icon.
            MOVE 'Child Component does not exists' TO <fs_stpo>-tooltip.
          ENDIF.

        ELSE.

          MOVE 'ICON_VARIANTS' TO <fs_stpo>-icon.
          MOVE 'Bom already exists for this component' TO <fs_stpo>-tooltip.
        ENDIF.

      ENDIF. " Item Cat
    ENDIF.
    SHIFT <fs_stpo>-idnrk LEFT DELETING LEADING '0'. "Added on 7/Oct/15.

    CLEAR lv_index.

  ENDLOOP.

  "added for sorting and deleting extra node 21/11/2016

***  DELETE lt_stpo WHERE transid IS INITIAL. " Commented by gokul
  SORT lt_stpo ASCENDING BY posnr.
  "end of changes

  lo_nd_stpo->bind_table( new_items = lt_stpo ).


*  "Added by Abhi on 16/Nov/15.
*
*  LOOP AT lt_stpo TRANSPORTING NO FIELDS
*    WHERE icon = 'ICON_YELLOW_LIGHT'.
*
*    lo_el_stpo = lo_nd_stpo->get_element( index = sy-tabix ).
*    lo_el_stpo->set_attribute_property( EXPORTING attribute_name = 'IDNRK'
*              property = '3' value = abap_true ).
*
*  ENDLOOP.

  "End
ENDMETHOD.

METHOD set_stpo_by_header .

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  DATA ls_bom_items_temp TYPE /inowits/mb_head.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_nd_stpo->bind_table( new_items = lt_stpo set_initial_elements = abap_true ).


  LOOP AT wd_this->gt_bom_ztable INTO ls_bom_items_temp
                                WHERE head_id = iv_matnr.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = ls_bom_items_temp-idnrk
      IMPORTING
        output = ls_bom_items_temp-idnrk.

    READ TABLE wd_this->gt_stpo_item
          INTO ls_stpo
      WITH KEY idnrk = ls_bom_items_temp-idnrk

      posnr = ls_bom_items_temp-posnr ktext = ls_bom_items_temp-potx1 "Added on 19/Oct/15.
      postp = ls_bom_items_temp-postp. "Added on 2/Nov/15.

    IF sy-subrc EQ 0.
      APPEND ls_stpo TO lt_stpo.
    ENDIF.

  ENDLOOP.


  lo_nd_stpo->bind_table( lt_stpo ).

  wd_this->set_status( ).


ENDMETHOD.

method SET_TRANSID . "#EC NEEDED

endmethod.

METHOD step_validation .

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.
  DATA lt_stpo1 TYPE        wd_this->elements_stpo.
  DATA lv_no_of_record TYPE i.
  DATA lv_do_times TYPE i.
  DATA lv_posnr TYPE sposn.
  DATA str1 TYPE string.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DELETE lt_stpo
  WHERE postp IS INITIAL." OR
*  idnrk IS INITIAL OR
*  menge IS INITIAL OR
*  meins IS INITIAL.

  DESCRIBE TABLE lt_stpo LINES lv_no_of_record.

  IF lv_no_of_record NE 17.

    lv_do_times = 17 - lv_no_of_record.

    SORT lt_stpo DESCENDING BY posnr.

    CLEAR ls_stpo.

    READ TABLE lt_stpo
    INTO ls_stpo INDEX 1.

    IF sy-subrc EQ 0.

      DATA: index TYPE i.

*      ln_stpo->get_static_attributes(
*        IMPORTING
*          static_attributes = ls_stpo ).

      lv_posnr = ls_stpo-posnr.
    ELSE.
      lv_posnr = 10.
    ENDIF.

*    ENDIF.
    CLEAR ls_stpo.

    ls_stpo-posnr = lv_posnr.

    SORT lt_stpo ASCENDING BY posnr.

    DO lv_do_times TIMES.

      ADD 10 TO ls_stpo-posnr.

*      CLEAR ls_stpo.

      READ TABLE lt_stpo
      INTO ls_stpo
      WITH KEY posnr = ls_stpo-posnr.

      IF sy-subrc NE 0.

        IF ls_stpo-posnr < 100.
          SPLIT ls_stpo-posnr AT ' ' INTO  str1 ls_stpo-posnr.

        ELSE.

        ENDIF.

        APPEND  ls_stpo TO lt_stpo.

      ENDIF.

    ENDDO.

  ENDIF.
*  SORT lt_stpo ASCENDING BY posnr.
  DELETE ADJACENT DUPLICATES FROM lt_stpo COMPARING posnr.
  lt_stpo1[] = lt_stpo[].
*  SORT lt_stpo1  BY posnr ASCENDING.
***  ln_stpo->bind_table( lt_stpo1 ).
*  ln_stpo->set_lead_selection( element = le_stpo ).


ENDMETHOD.

METHOD stpu .
  MOVE wd_this->lt_stpu TO lt_stpu.
ENDMETHOD.

METHOD stpu_validation .

  DATA ln_stpu          TYPE REF TO if_wd_context_node.
  DATA le_stpu          TYPE REF TO if_wd_context_element.
  DATA ls_stpu          TYPE        wd_this->element_stpu.
  DATA lt_stpu          TYPE        wd_this->elements_stpu.

  DATA lv_item          TYPE        posnr.
  DATA lv_dup           TYPE        i.
  DATA lv_no_of_record  TYPE        i.
  DATA lv_do_times      TYPE        i.
  DATA lv_uposz         TYPE        sposn.
  DATA lv_inter_error   TYPE        c.

  DATA ls_st_stpu       TYPE        /inowits/mb_stpu_st.

  FIELD-SYMBOLS <fs_stpu> LIKE ls_stpu.


*       get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).

  CLEAR ev_error.

  DELETE lt_stpu
  WHERE ebort IS INITIAL
    AND upmng IS INITIAL
    AND uptxt IS INITIAL
    AND read_item EQ abap_false.

  LOOP AT lt_stpu
    ASSIGNING <fs_stpu>.

    CLEAR :lv_inter_error, lv_dup.

    le_stpu = ln_stpu->get_element( sy-tabix ).

    IF <fs_stpu>-uposz IS INITIAL.

      ev_error = 'X'.
      lv_inter_error = 'X'.

*       report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter Sub-item number'
          element        = le_stpu
          attribute_name = 'UPOSZ'.

    ELSE.

      LOOP AT lt_stpu
        TRANSPORTING NO FIELDS
       WHERE uposz EQ <fs_stpu>-uposz.

        ADD 1 TO lv_dup.

      ENDLOOP.

      IF lv_dup GT 1.

        ev_error = 'X'.
        lv_inter_error = 'X'.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Duplicate Sub-item number has exist'
            element        = le_stpu
            attribute_name = 'UPOSZ'.

      ENDIF.

    ENDIF.

    IF <fs_stpu>-upmng LE '0.000'.

      IF <fs_stpu>-read_item EQ abap_true.



        READ TABLE wd_this->lt_stpu
          INTO ls_st_stpu
         WITH KEY uposz = <fs_stpu>-uposz
                  item = <fs_stpu>-item.

        IF sy-subrc EQ 0.
          <fs_stpu>-upmng = ls_st_stpu-upmng.

        ELSE.

          ev_error = 'X'.
          lv_inter_error = 'X'.

*       report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Please enter valid sub-item quantity'
              element        = le_stpu
              attribute_name = 'UPMNG'.

        ENDIF.

      ELSE.

        ev_error = 'X'.
        lv_inter_error = 'X'.

*       report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please enter valid sub-item quantity'
            element        = le_stpu
            attribute_name = 'UPMNG'.

      ENDIF.

    ENDIF.

    IF lv_inter_error NE 'X'.
      <fs_stpu>-read_item = abap_true.
    ENDIF.

  ENDLOOP.

  IF ev_error NE 'X'.

    SORT lt_stpu ASCENDING BY uposz.

    DESCRIBE TABLE lt_stpu LINES lv_no_of_record.

    READ TABLE lt_stpu
      INTO ls_stpu
     INDEX lv_no_of_record.

    lv_uposz = ls_stpu-uposz.
    lv_item  = ls_stpu-item.

    DO 10 TIMES.
      CLEAR ls_stpu.

      ADD 1 TO lv_uposz .

      ls_stpu-uposz     = lv_uposz.
      ls_stpu-item      = lv_item.
      ls_stpu-read_item = abap_false.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpu-uposz
        IMPORTING
          output = ls_stpu-uposz.

      APPEND ls_stpu TO lt_stpu.

    ENDDO.

    ln_stpu->bind_table( lt_stpu ).

  ENDIF.
*
*  DESCRIBE TABLE lt_stpu LINES lv_no_of_record.
*
*  IF lv_no_of_record NE 10.
*
*    lv_do_times = 10 - lv_no_of_record.
*
*    SORT lt_stpu DESCENDING BY uposz.
*
*    CLEAR ls_stpu.
*
*    READ TABLE lt_stpu
*    INTO ls_stpu INDEX 1.
*
*    IF sy-subrc EQ 0.
*
*      DATA: index TYPE i.
*
**      ln_stpu->get_static_attributes(
**        IMPORTING
**          static_attributes = ls_stpu ).
*
*      lv_uposz = ls_stpu-uposz.
*    ELSE.
*      lv_uposz = 0.
*    ENDIF.
*
**    ENDIF.
*    CLEAR ls_stpu.
*
*    ls_stpu-uposz = lv_uposz.
*
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**      EXPORTING
**        input  = ls_stpu-uposz
**      IMPORTING
**        output = ls_stpu-uposz.
*
*    SORT lt_stpu ASCENDING BY uposz.
*
*    DO lv_do_times TIMES.
*
*      ADD 1 TO ls_stpu-uposz.
*
**      CLEAR ls_stpu.
*
*      READ TABLE lt_stpu
*      INTO ls_stpu
*      WITH KEY uposz = ls_stpu-uposz.
*
*      IF sy-subrc NE 0.
*
*        IF ls_stpu-uposz < 100.
*          SPLIT ls_stpu-uposz AT ' ' INTO  str1 ls_stpu-uposz.
*
*        ELSE.
*
*        ENDIF.
*
*
*        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*          EXPORTING
*            input  = ls_stpu-uposz
*          IMPORTING
*            output = ls_stpu-uposz.
*
*        APPEND  ls_stpu TO lt_stpu.
*
*      ENDIF.
*
*    ENDDO.
*
*  ENDIF.
**  SORT lt_stpu ASCENDING BY UPOSZ.
*  DELETE ADJACENT DUPLICATES FROM lt_stpu COMPARING uposz.
*  lt_stpu1[] = lt_stpu[].
**  SORT lt_stpu1  BY UPOSZ ASCENDING.
*  ln_stpu->bind_table( lt_stpu1 ).



ENDMETHOD.                    "step_validation

METHOD validate_addmatnr .

  DATA lo_nd_add_matnr TYPE REF TO if_wd_context_node.
  DATA lo_el_add_matnr TYPE REF TO if_wd_context_element.
  DATA ls_add_matnr TYPE wd_this->element_add_matnr.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  IF lo_el_mast IS NOT INITIAL.
    lo_el_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).
  ENDIF.

  lo_nd_add_matnr = wd_context->get_child_node( name = wd_this->wdctx_add_matnr ).
  lo_el_add_matnr = lo_nd_add_matnr->get_element( ).
  lo_el_add_matnr->get_static_attributes(
    IMPORTING
      static_attributes = ls_add_matnr ).

  IF ls_add_matnr-matnr IS NOT INITIAL.

    SELECT SINGLE mtart FROM mara
                        INTO @DATA(lv_mtart)
                        WHERE matnr EQ @ls_add_matnr-matnr.
    IF sy-subrc EQ 0.
      AUTHORITY-CHECK OBJECT 'ZBOM_ADD'
           ID 'ACTVT' FIELD '01'
           ID 'MTART' FIELD lv_mtart.
      IF sy-subrc NE 0.
        CONCATENATE 'You are not authorized to add selected material from material type - ' lv_mtart
                     INTO DATA(lv_rec_mess)
                     SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_rec_mess
            element        = lo_el_add_matnr
            attribute_name = 'MATNR'.

        lv_error = 'X'.
      ENDIF.
    ELSE.
      CONCATENATE 'The material'
                   ls_add_matnr-matnr
                   'does not exist' INTO lv_rec_mess SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_rec_mess
          element        = lo_el_add_matnr
          attribute_name = 'MATNR'.

      lv_error = 'X'.
    ENDIF.

  ENDIF.

  IF ls_add_matnr-matnr IS NOT INITIAL AND
     ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE matnr
             FROM marc
             INTO @DATA(lv_matnr_del)
            WHERE matnr = @ls_add_matnr-matnr
             AND werks = @ls_mast-werks.
    IF sy-subrc NE 0.

      CONCATENATE 'The material'
                   ls_add_matnr-matnr
                   'does not exist in plant' ls_mast-werks
                   INTO lv_rec_mess
                   SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_rec_mess
          element        = lo_el_add_matnr
          attribute_name = 'MATNR'.

      lv_error = 'X'.
    ENDIF.

    SELECT SINGLE matnr
    FROM mara
    INTO lv_matnr_del
    WHERE matnr = ls_add_matnr-matnr
    AND lvorm = 'X'.

    IF sy-subrc NE 0.

      SELECT SINGLE matnr
        FROM marc
        INTO lv_matnr_del
        WHERE matnr = ls_add_matnr-matnr
        AND werks   = ls_mast-werks
        AND lvorm = 'X'.

    ENDIF.

    IF sy-subrc EQ 0.

      CONCATENATE 'Material'
                  ls_add_matnr-matnr
                  'has been marked for deletion'
                  INTO lv_rec_mess SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_rec_mess
          element        = lo_el_add_matnr
          attribute_name = 'MATNR'.
      lv_error = 'X'.
    ENDIF.

    IF ls_add_matnr-matnr IS NOT INITIAL AND
       ls_add_matnr-meins IS NOT INITIAL.

      DATA: lv_meins_new TYPE t006-msehi,
            lv_meins_out TYPE t006-msehi,
            lv_value_out TYPE i,
            lv_value_in  TYPE i,
            lv_meins_str TYPE string.

      CLEAR lv_meins_new.

      SELECT SINGLE meins
        FROM mara
        INTO lv_meins_new
        WHERE matnr = ls_add_matnr-matnr.

      lv_meins_out = ls_add_matnr-meins.

      IF lv_meins_new IS NOT INITIAL.

        CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'
          EXPORTING
            input                = lv_value_in
            round_sign           = 'X'
            unit_in              = lv_meins_new
            unit_out             = lv_meins_out
          IMPORTING
            output               = lv_value_out
          EXCEPTIONS
            conversion_not_found = 01
            division_by_zero     = 02
            input_invalid        = 03
            overflow             = 04
            output_invalid       = 05
            units_missing        = 06
            unit_in_not_found    = 07
            unit_out_not_found   = 08.

      ENDIF.

      IF sy-subrc IS NOT INITIAL.
        CONCATENATE 'Unit of Measure' lv_meins_out 'not supported for material '
        ls_add_matnr-matnr INTO lv_meins_str SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_meins_str
            element        = lo_el_add_matnr
            attribute_name = 'MEINS'.

        lv_error = 'X'.

      ENDIF.
    ENDIF.

    SELECT SINGLE mmsta FROM marc
                        INTO @DATA(lv_mmsta)
                        WHERE werks = @ls_mast-werks
                        AND   matnr = @ls_add_matnr-matnr
                        AND   mmsta = 'BL'.
    IF sy-subrc EQ 0.
      CONCATENATE 'For Material' ls_add_matnr-matnr
                   'material status BL (Block for All Transations) does not allow BOM maintenance'
                   INTO lv_rec_mess SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_rec_mess
          element        = lo_el_add_matnr
          attribute_name = 'IDNRK'.

      lv_error = 'X'.

    ENDIF.
  ENDIF.

ENDMETHOD.

METHOD validate_item_basic .

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  IF lo_el_mast IS NOT INITIAL.

*   get all declared attributes
    lo_el_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).

  ENDIF.

  TYPES: BEGIN OF ty_drad_temp,
           dokar TYPE dokar,
           doknr TYPE doknr,
           dokvr TYPE dokvr,
           doktl TYPE doktl,
           dokob TYPE dokob,
         END OF ty_drad_temp.

  TYPES: BEGIN OF ty_dokar_ver,
           dokar TYPE dokar,
           doknr TYPE doknr,
         END OF ty_dokar_ver.

  DATA lt_dokar_ver TYPE TABLE OF ty_dokar_ver.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
  DATA lv_werks TYPE werks_d.
  DATA lv_matnr TYPE matnr.

  DATA lt_t460a TYPE TABLE OF t460a.
  DATA ls_t460a TYPE t460a.

  DATA lo_nd_drad TYPE REF TO if_wd_context_node.
  DATA lo_el_drad TYPE REF TO if_wd_context_element.

  DATA lt_drad TYPE wd_this->elements_drad.
  DATA ls_drad TYPE wd_this->element_drad.

  DATA lt_drad_temp TYPE TABLE OF ty_drad_temp.

  DATA lo_nd_stpo_cls TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo_cls TYPE REF TO if_wd_context_element.

  DATA lt_stpo_cls TYPE wd_this->elements_stpo_cls.
  DATA ls_stpo_cls TYPE wd_this->element_stpo_cls.

  lo_nd_stpo_cls = wd_context->get_child_node( name = wd_this->wdctx_stpo_cls ).

  lo_nd_stpo_cls->get_static_attributes_table( IMPORTING table = lt_stpo_cls ).


  lo_nd_drad = wd_context->get_child_node( name = wd_this->wdctx_drad ).

  lo_nd_drad->get_static_attributes_table( IMPORTING table = lt_drad ).


  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_nd_mast->get_attribute( EXPORTING name = 'WERKS'
      IMPORTING value = lv_werks ).
  lo_nd_mast->get_attribute( EXPORTING name = 'MATNR'
      IMPORTING value = lv_matnr ).


  lo_el_stpo = lo_nd_stpo->get_element( ).

  IF lo_el_stpo IS NOT INITIAL.

    lo_el_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

  ENDIF.


  "Ref Point
  IF ls_stpo-rfpnt IS NOT INITIAL.
    DATA lv_rfpnt TYPE wd_this->element_stpo-rfpnt.
    SELECT SINGLE rfpnt
      FROM tcnrfp
      INTO lv_rfpnt
      WHERE rfpnt = ls_stpo-rfpnt.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Reference Point'
          element        = lo_el_stpo
          attribute_name = 'RFPNT'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  "Distribution key
  IF ls_stpo-verti IS NOT INITIAL.
    DATA lv_verti TYPE sa_vertl.
    SELECT SINGLE vertl
      FROM t437v
      INTO lv_verti
      WHERE vertl = ls_stpo-verti.
    IF sy-subrc NE 0.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Distribution Key'
          element        = lo_el_stpo
          attribute_name = 'VERTI'.
      ev_error = abap_true.

*    added by vishali
    ELSE.
      SELECT SINGLE vertl
      FROM t437v
      INTO lv_verti
      WHERE vertl = ls_stpo-verti
        AND werks = ls_mast-werks.

      IF sy-subrc NE 0.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Distribution key not defined in selected plant'
            element        = lo_el_stpo
            attribute_name = 'VERTI'.
        ev_error = abap_true.
      ENDIF.

    ENDIF.

  ENDIF.

  IF ls_stpo-dspst IS NOT INITIAL.
    DATA lv_dspst TYPE cs_dispo.
    SELECT SINGLE dispo
      FROM t414
      INTO lv_dspst
      WHERE dispo = ls_stpo-dspst.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Explosion Type'
          element        = lo_el_stpo
          attribute_name = 'DSPST'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  IF ls_stpo-erskz IS NOT INITIAL.
    DATA lv_erskz TYPE erskz.
    SELECT SINGLE erskz
      FROM t413
      INTO lv_erskz
      WHERE erskz = ls_stpo-erskz.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Spare part indicator Type'
          element        = lo_el_stpo
          attribute_name = 'ERSKZ'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  IF ls_stpo-sanka IS NOT INITIAL.
    DATA lv_sanka TYPE ck_selkz.
    SELECT SINGLE selkz
      FROM tck08
      INTO lv_sanka
      WHERE selkz = ls_stpo-sanka.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Costing relevency'
          element        = lo_el_stpo
          attribute_name = 'SANKA'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

*    IF ls_stpo-lgort IS NOT INITIAL.
*    DATA lv_LGORT TYPE CK_SELKZ.
*    SELECT SINGLE selkz
*      FROM T001L
*      INTO lv_sanka
*      WHERE selkz = ls_stpo-sanka.
*    IF sy-subrc EQ 4.
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Please Enter valid Costing relevency'
*          element        = lo_el_stpo
*          attribute_name = 'SANKA'.
*    ENDIF.
*
*  ENDIF.

  IF ls_stpo-prvbe IS NOT INITIAL.
    DATA lv_prvbe TYPE prvbe.
    SELECT SINGLE prvbe
      FROM pvbe
      INTO lv_prvbe
      WHERE prvbe = ls_stpo-prvbe
      AND werks = lv_werks.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Supply Area'
          element        = lo_el_stpo
          attribute_name = 'PRVBE'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  IF ls_stpo-beikz IS NOT INITIAL.
    DATA lv_beikz TYPE beikz.
    SELECT SINGLE beikz
      FROM t417
      INTO lv_beikz
      WHERE beikz = ls_stpo-beikz.

    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Mat. Provision Ind.'
          element        = lo_el_stpo
          attribute_name = 'BEIKZ'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  IF ls_stpo-nlfmv IS NOT INITIAL.
    DATA lv_nlfmv TYPE cs_nlfmv.

    SELECT SINGLE msehi
      FROM t006
      INTO lv_nlfmv
      WHERE dimid = 'TIME'
      AND msehi = ls_stpo-nlfmv.

    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Oper.LT offset.'
          element        = lo_el_stpo
          attribute_name = 'NLFMV'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  IF ls_stpo-lgort IS NOT INITIAL.
    DATA lv_lgort TYPE lgort_d.

    SELECT SINGLE lgort
      FROM mard
      INTO lv_lgort
      WHERE lgort = ls_stpo-lgort
      AND matnr = ls_stpo-idnrk
      AND werks = lv_werks.

    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Prod. Storage location.'
          element        = lo_el_stpo
          attribute_name = 'LGORT'.
      ev_error = abap_true.
    ENDIF.

  ENDIF.

  "Added on 20/Oct/15.
  IF ls_stpo-itsob IS NOT INITIAL.
    SELECT * FROM t460a
      INTO TABLE lt_t460a
      WHERE werks = lv_werks.
    IF sy-subrc EQ 0.
      DELETE lt_t460a WHERE clcor IS INITIAL AND
      dumps IS INITIAL AND rewfg IS INITIAL AND
      rewrk IS INITIAL.
      DELETE lt_t460a WHERE rewfg IS NOT INITIAL
      AND rewrk IS INITIAL.
      READ TABLE lt_t460a TRANSPORTING NO FIELDS
      WITH KEY sobsl = ls_stpo-itsob.
      IF sy-subrc EQ 4.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Enter valid Special procuremnt.'
            element        = lo_el_stpo
            attribute_name = 'ITSOB'.
        ev_error = abap_true.
      ENDIF.
    ENDIF.
  ENDIF.

  IF lt_drad IS NOT INITIAL.
    DELETE lt_drad WHERE dokar IS INITIAL AND doknr IS INITIAL.
    SELECT DISTINCT tdwo~dokar doknr
      FROM tdwo INNER JOIN drat
      ON tdwo~dokar EQ drat~dokar
      INTO TABLE lt_dokar_ver
      FOR ALL ENTRIES IN lt_drad
      WHERE tdwo~dokar = lt_drad-dokar
      AND dokob = 'STPO_DOC'.
*      IF sy-subrc eq 0.
*        SELECT dokar doknr dokvr
*          doktl dokob
*          FROM dart
*          FOR ALL ENTRIES IN
*      ENDIF.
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

  "Added on Nov/3
  IF ls_stpo-rvrel IS NOT INITIAL.
    IF ls_stpo-rvrel NE 'X' AND ls_stpo-rvrel NE 'x'.
      DATA: lv_rvrel_err TYPE string.
      CONCATENATE 'Relevent to sales ' ls_stpo-rvrel 'not defined'
      INTO lv_rvrel_err SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_rvrel_err
          element        = lo_el_stpo
          attribute_name = 'RVREL'.
      ev_error = abap_true.
    ENDIF.
  ENDIF.
  "eND

  "Added on 6/Nov/15.

  IF  lt_stpo_cls IS NOT INITIAL.
    READ TABLE lt_stpo_cls TRANSPORTING NO FIELDS
    WITH KEY idnrk = lv_matnr rekrs = ''.
    IF sy-subrc EQ 0.
      DATA lv_cls_mess TYPE string.
      lo_el_stpo_cls = lo_nd_stpo_cls->get_element( index = sy-tabix ).
      CONCATENATE 'Component ' lv_matnr 'causes recursiveness' INTO lv_cls_mess
      SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_cls_mess
          element        = lo_el_stpo_cls
          attribute_name = 'IDNRK'.
      ev_error = abap_true.
    ELSE.
      lo_el_stpo->set_attribute( EXPORTING name = 'REKRS' value = 'X' ).
    ENDIF.
  ENDIF.


ENDMETHOD.

METHOD validate_mlb .
  TYPES: BEGIN OF ty_postp,
    postp TYPE postp,
    END OF ty_postp.

  TYPES: BEGIN OF ty_matnr_werks,
    matnr TYPE matnr,
    werks TYPE werks_d,
    END OF ty_matnr_werks.

  TYPES: BEGIN OF ty_matnr_verp,
    matnr TYPE matnr,
    mtart TYPE mtart,
    lvorm TYPE lvoma,
    meins TYPE meins,
    END OF ty_matnr_verp.

  DATA: lo_nd_mast TYPE REF TO if_wd_context_node,
        lv_werks TYPE werks_d.

  DATA: lt_matnr_verp TYPE TABLE OF ty_matnr_verp.

  DATA: lt_matnr_werks TYPE TABLE OF ty_matnr_werks,
        ls_matnr_werks TYPE ty_matnr_werks.

  DATA lt_postp TYPE TABLE OF ty_postp.
  DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
  DATA lo_el_bom_items TYPE REF TO if_wd_context_element.

  DATA lt_bom_items TYPE wd_this->elements_stpo.
  DATA ls_bom_items TYPE wd_this->element_stpo.
  FIELD-SYMBOLS <fs_bom_items> TYPE wd_this->element_stpo.

*     get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_index TYPE sy-tabix.

  DATA lv_top_matnr TYPE matnr.

  wd_this->read_top_stack( IMPORTING ev_matnr = lv_top_matnr ).

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*     report message


  lo_nd_bom_items = wd_context->get_child_node(
  name = wd_this->wdctx_stpo ).

  lo_nd_bom_items->get_static_attributes_table(
  IMPORTING table = lt_bom_items ).

  lo_nd_mast = wd_context->get_child_node(
  name = wd_this->wdctx_mast ).

  lo_nd_mast->get_attribute( EXPORTING name = 'WERKS' IMPORTING value = lv_werks ).


  DELETE lt_bom_items WHERE postp IS INITIAL.
  CLEAR ev_error.

  LOOP AT lt_bom_items ASSIGNING <fs_bom_items>
    WHERE idnrk IS NOT INITIAL.
    IF <fs_bom_items> IS ASSIGNED.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = <fs_bom_items>-idnrk
        IMPORTING
          output = <fs_bom_items>-idnrk.

    ENDIF.
  ENDLOOP.

  "VERP VALIDATION.

  IF lt_bom_items IS NOT INITIAL.
    SELECT matnr mtart lvorm meins
      FROM mara
      INTO CORRESPONDING FIELDS OF TABLE lt_matnr_verp
      FOR ALL ENTRIES IN lt_bom_items
      WHERE matnr = lt_bom_items-idnrk.
*      AND mtart = 'VERP'. "Commented on 17/Nov/15.
  ENDIF.

  "Added on 30/Oct/15.
  IF lt_bom_items IS NOT INITIAL.
    SELECT matnr werks
      FROM marc
      INTO TABLE lt_matnr_werks
      FOR ALL ENTRIES IN lt_bom_items
      WHERE matnr = lt_bom_items-idnrk
      AND werks = lv_werks.
  ENDIF.

  lv_index = lo_nd_bom_items->get_lead_selection_index( ).

  "Added on 8/oct/15.
  SELECT postp
    FROM t418
    INTO TABLE lt_postp.
  "End.

  LOOP AT lt_bom_items INTO ls_bom_items
*    WHERE ktext IS NOT INITIAL.
    WHERE postp IS NOT INITIAL. "Added on 6/Nov/15.

    lo_nd_bom_items->set_lead_selection_index( EXPORTING index = sy-tabix ).
    lo_el_bom_items = lo_nd_bom_items->get_element( ).

    "Added on 16/Nov/15.
    IF ls_bom_items-idnrk IS NOT INITIAL AND ls_bom_items-meins
      IS NOT INITIAL.
    READ TABLE lt_matnr_verp TRANSPORTING NO FIELDS
    WITH KEY matnr = ls_bom_items-idnrk meins = ls_bom_items-meins.
    IF sy-subrc EQ 4.
      DATA lv_meins_str TYPE string.

      CONCATENATE 'Unit of Measure' ls_bom_items-meins 'not supported for material '
      ls_bom_items-idnrk INTO lv_meins_str SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_meins_str
          element        = lo_el_bom_items
          attribute_name = 'MEINS'.
      ev_error = abap_true.
    ENDIF.
    ENDIF.

    "Added on 16/Nov/15.
    READ TABLE lt_matnr_verp TRANSPORTING NO FIELDS
    WITH KEY matnr = ls_bom_items-idnrk lvorm = 'X'.
    IF sy-subrc EQ 0.
      DATA: lv_del_str TYPE string.
      CONCATENATE 'Material' ls_bom_items-idnrk 'is marked for deletion'
       INTO lv_del_str SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_del_str
          element        = lo_el_bom_items
          attribute_name = 'IDNRK'.
      ev_error = abap_true.
      EXIT.
    ENDIF.
    "End

    "Added on 6/Nov/15.
    READ TABLE lt_matnr_verp TRANSPORTING NO FIELDS
    WITH KEY matnr = ls_bom_items-idnrk mtart = 'VERP'.
    IF sy-subrc EQ 0.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Material type VERP cannot be used with item category L'
          element        = lo_el_bom_items
          attribute_name = 'IDNRK'.
      ev_error = abap_true.
      EXIT.
    ENDIF.

    "Added on 8/Oct/15
    READ TABLE lt_postp TRANSPORTING NO FIELDS
    WITH KEY postp = ls_bom_items-postp.
    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter valid Item Category'
          element        = lo_el_bom_items
          attribute_name = 'POSTP'.

      ev_error = abap_true.
    ENDIF.
    "End

    IF ls_bom_items-meins IS INITIAL.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter UOM'
          element        = lo_el_bom_items
          attribute_name = 'MEINS'.

      ev_error = abap_true.
    ENDIF.

    IF ls_bom_items-postp IS INITIAL.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter Item Category'
          element        = lo_el_bom_items
          attribute_name = 'POSTP'.
      ev_error = abap_true.
    ENDIF.

    IF ls_bom_items-menge IS INITIAL.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Enter Quantity'
          element        = lo_el_bom_items
          attribute_name = 'MENGE'.
      ev_error = abap_true.
    ENDIF.
    IF ls_bom_items-idnrk IS NOT INITIAL.
      READ TABLE lt_matnr_werks TRANSPORTING NO FIELDS
      WITH KEY matnr = ls_bom_items-idnrk.
      IF sy-subrc EQ 4.
        DATA: lv_str TYPE string.
        CONCATENATE 'Material' ls_bom_items-idnrk 'does not exist in plant' lv_werks
        INTO lv_str SEPARATED BY space.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_str
            element        = lo_el_bom_items
            attribute_name = 'IDNRK'.
        ev_error = abap_true.
      ENDIF.
    ENDIF.

    "Added on 5/Nov/15.
    IF ls_bom_items-rekrs IS INITIAL.
      CALL FUNCTION 'CS_RC_INIT'
        EXPORTING
          refresh_gt_mat = space.

      CALL FUNCTION 'CS_RC_NFMAT_CHECK'
        EXPORTING
          ematnr             = lv_top_matnr
          enfmat             = ls_bom_items-idnrk
        EXCEPTIONS
          recursivity_found  = 1
          material_not_found = 2
          OTHERS             = 3.
      IF sy-subrc <> 0.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Bom is recursive'
            element        = lo_el_bom_items
            attribute_name = 'IDNRK'.
        ev_error = abap_true.

      ENDIF.
      ROLLBACK WORK.
    ENDIF.

    "End

  ENDLOOP.


  lo_nd_bom_items->set_lead_selection_index( EXPORTING index = lv_index ).

ENDMETHOD.

  METHOD VALIDATE_MLB_ICAT .

*  TYPES : BEGIN OF ty_mat,
*            matnr TYPE matnr,
*            werks TYPE werks_d,
*          END OF ty_mat.

*  DATA ls_mat       TYPE ty_mat.
*  DATA lt_mat       TYPE TABLE OF ty_mat.
*  DATA lt_marc      TYPE TABLE OF ty_mat.

    DATA ln_mast      TYPE REF TO if_wd_context_node.
    DATA le_mast      TYPE REF TO if_wd_context_element.
    DATA ls_mast      TYPE        wd_this->element_mast.
    DATA lt_mast      TYPE        wd_this->elements_mast.

    DATA ln_stpo      TYPE REF TO if_wd_context_node.
    DATA le_stpo      TYPE REF TO if_wd_context_element.
    DATA ls_stpo      TYPE        wd_this->element_stpo.
    DATA lt_stpo      TYPE        wd_this->elements_stpo.

    DATA ln_stpo_in   TYPE REF TO if_wd_context_node.
    DATA le_stpo_in   TYPE REF TO if_wd_context_element.
    DATA ls_stpo_in   TYPE        wd_this->element_stpo_in.
    DATA lt_stpo_in   TYPE        wd_this->elements_stpo_in.

    DATA lv_meins     TYPE meins.
    DATA lv_text      TYPE string.
    DATA lv_text1     TYPE string.
    DATA lv_assembly  TYPE matnr.
    DATA lv_potpr     TYPE potpr_cl.
    DATA lv_clobk     TYPE clobk.
    DATA lv_cluml     TYPE clmult.
    DATA lv_cview     TYPE abteilung.
    DATA datub        TYPE rc29l-datub.
    DATA datuv        TYPE rc29l-datuv.
    DATA lv_mtart     TYPE mtart.
    DATA lv_matnr     TYPE matnr.
    DATA lv_kmpme     TYPE /inowits/mb_stpo-meins.
    DATA lv_exstl     TYPE exstl."BoM Group

    DATA wultb        TYPE TABLE OF stpov.
    DATA equicat      TYPE TABLE OF cscequi.
    DATA kndcat       TYPE TABLE OF cscknd.
    DATA matcat       TYPE TABLE OF cscmat.
    DATA stdcat       TYPE TABLE OF cscstd.
    DATA tplcat       TYPE TABLE OF csctpl.

    DATA gv_flag1 TYPE boolean.

    DATA t_bom_header TYPE TABLE OF bom_header_api01.
    DATA t_bom_header_rev TYPE TABLE OF bom_header_api01.

* get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    DATA lo_nd_bom_items TYPE REF TO if_wd_context_node.
    DATA lo_el_bom_items TYPE REF TO if_wd_context_element.

    DATA lt_bom_items TYPE wd_this->elements_bom_items.
    DATA ls_bom_items TYPE wd_this->element_bom_items.

    lo_nd_bom_items = wd_context->get_child_node( name = wd_this->wdctx_bom_items ).

    lo_nd_bom_items->get_static_attributes_table( IMPORTING table = lt_bom_items ).


    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

    ln_mast     = wd_context->get_child_node( name = 'MAST' ).
    ln_stpo     = wd_context->get_child_node( name = 'STPO' ).
    ln_stpo_in  = wd_context->get_child_node( name = 'STPO_IN' ).

    le_stpo_in  = ln_stpo_in->get_element( ).
    le_mast     = ln_mast->get_element( ).

    le_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).

    CLEAR wd_this->gv_initial.
    DELETE lt_bom_items WHERE idnrk IS INITIAL.

    LOOP AT lt_bom_items INTO ls_bom_items.

      lo_nd_bom_items->set_lead_selection_index( EXPORTING index = sy-tabix ).
      lo_el_bom_items = lo_nd_bom_items->get_element( ).

      IF ls_bom_items-postp EQ 'C'
      OR ls_bom_items-postp EQ 'L'.

        IF   ls_bom_items-postp IS NOT INITIAL
          AND ls_bom_items-idnrk IS INITIAL.
*         AND ls_stpo-idnrk IS INITIAL.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Material is a required entry for item category C and L'
              element        = lo_el_bom_items
              attribute_name = 'IDNRK'.
          EV_ERROR = abap_true.


          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.

          EXIT.

        ELSEIF ls_bom_items-postp IS NOT INITIAL
           AND ls_bom_items-idnrk IS NOT INITIAL
           AND ls_bom_items-menge IS INITIAL.

          IF lo_el_bom_items IS NOT INITIAL.

            SELECT SINGLE matnr
              FROM mast
              INTO lv_assembly
             WHERE matnr = ls_stpo-idnrk.

*            IF ls_stpo-idnrk = lv_assembly.
            IF ls_bom_items-idnrk = lv_assembly.

*              le_stpo->set_attribute(
              lo_el_bom_items->set_attribute(
                EXPORTING
                  name  = 'STLKZ'
                  value = 'X' ).

            ELSE.

*              le_stpo->set_attribute(
              lo_el_bom_items->set_attribute(
                EXPORTING
                  name  = 'STLKZ'
                  value = ' ' ).

            ENDIF.

            IF ls_bom_items-fmeng IS NOT INITIAL AND ls_bom_items-alpgr IS NOT INITIAL.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Fixed quantity not supported for alternative items'
                  element        = lo_el_bom_items
                  attribute_name = 'ALPGR'.

              EV_ERROR = abap_true.

              wd_this->item_visibility( ).
              EXIT.

            ENDIF.

            IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Item can be either co-product or alternative item'
                  element        = le_stpo
                  attribute_name = 'ALPGR'.

              EXIT.

            ENDIF.

*            IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.
*
*              CALL METHOD lo_message_manager->report_attribute_error_message
*                EXPORTING
*                  message_text   = 'Bulk material not allowed for items relevant to costing'
*                  element        = le_stpo
*                  attribute_name = 'SCHGT'.
*
*              EXIT.
*
*            ENDIF.

            IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.

              SELECT SINGLE meins
                FROM mara
                INTO lv_meins
               WHERE matnr EQ ls_stpo-idnrk.

              IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.

                le_stpo->set_attribute(
                  EXPORTING
                    name  = 'MEINS'
                    value = lv_meins ).

                le_stpo->set_attribute(
                  EXPORTING
                    name  = 'DATUV'
                    value = sy-datum ).

                le_stpo->set_attribute(
                  EXPORTING
                    name  = 'DATUB'
                    value = '99991231' ).

              ENDIF.

              IF ls_stpo-idnrk = ls_mast-matnr.

* report message
                CALL METHOD lo_message_manager->report_attribute_error_message
                  EXPORTING
                    message_text   = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'
                    element        = le_stpo
                    attribute_name = 'IDNRK'.

                CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
                  EXPORTING
                    material         = ls_stpo-idnrk
                  TABLES
                    t_bom_header     = t_bom_header
                    t_bom_header_rev = t_bom_header_rev
                  EXCEPTIONS
                    error            = 1
                    OTHERS           = 2.
                IF sy-subrc <> 0.
* Implement suitable error handling here
                ENDIF.

                IF t_bom_header IS INITIAL.

                  MOVE 'X' TO wd_this->gv_flag.
                  MOVE 'X' TO gv_flag1.
                ELSE.

                  IF ls_stpo-rekrs IS NOT INITIAL.

                    MOVE 'X' TO wd_this->gv_flag.
                    MOVE 'X' TO gv_flag1.

                  ELSE.
                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = 'Please click the check box Rec. allowed in the Item Details'
                        element        = le_stpo
                        attribute_name = 'REKRS'.

                    CLEAR :wd_this->gv_flag.
                    CLEAR: gv_flag1.

                    EXIT.
                  ENDIF.

                ENDIF.


              ENDIF.

              EXIT.
            ELSE.
              lo_api_controller ?= wd_this->wd_get_api( ).

              CALL METHOD lo_api_controller->get_message_manager
                RECEIVING
                  message_manager = lo_message_manager.

* report message
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = 'Please fill the Quantity'.

              IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

                lo_api_controller ?= wd_this->wd_get_api( ).

                CALL METHOD lo_api_controller->get_message_manager
                  RECEIVING
                    message_manager = lo_message_manager.

* report message
                CALL METHOD lo_message_manager->report_error_message
                  EXPORTING
                    message_text = 'Fixed quantity not supported for alternative items'.

                wd_this->item_visibility( ).
                EXIT.

              ENDIF.

              IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.


                lo_api_controller ?= wd_this->wd_get_api( ).

                CALL METHOD lo_api_controller->get_message_manager
                  RECEIVING
                    message_manager = lo_message_manager.

* report message
                CALL METHOD lo_message_manager->report_error_message
                  EXPORTING
                    message_text = 'Item can be either co-product or alternative item'.

                EXIT.

              ENDIF.

              IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.

                lo_api_controller ?= wd_this->wd_get_api( ).

                CALL METHOD lo_api_controller->get_message_manager
                  RECEIVING
                    message_manager = lo_message_manager.

* report message
                CALL METHOD lo_message_manager->report_error_message
                  EXPORTING
                    message_text = 'Bulk material not allowed for items relevant to costing'.
                EXIT.

              ENDIF.

              IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.


                SELECT SINGLE meins
                  FROM mara
                  INTO lv_meins
                 WHERE matnr EQ ls_stpo-idnrk.

                IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.

                  le_stpo->set_attribute(
                    EXPORTING
                      name  = 'MEINS'
                      value = lv_meins ).

                  le_stpo->set_attribute(
                    EXPORTING
                      name  = 'DATUV'
                      value = sy-datum ).

                  le_stpo->set_attribute(
                    EXPORTING
                      name  = 'DATUB'
                      value = '99991231' ).

                ENDIF.

                IF ls_stpo-idnrk = ls_mast-matnr.

                  lo_api_controller ?= wd_this->wd_get_api( ).

                  CALL METHOD lo_api_controller->get_message_manager
                    RECEIVING
                      message_manager = lo_message_manager.

* report message
                  CALL METHOD lo_message_manager->report_error_message
                    EXPORTING
                      message_text = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'.

                  CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
                    EXPORTING
                      material         = ls_stpo-idnrk
                    TABLES
                      t_bom_header     = t_bom_header
                      t_bom_header_rev = t_bom_header_rev
                    EXCEPTIONS
                      error            = 1
                      OTHERS           = 2.
                  IF sy-subrc <> 0.
* Implement suitable error handling here
                  ENDIF.

                  IF t_bom_header IS INITIAL.

                    MOVE 'X' TO wd_this->gv_flag.
                    MOVE 'X' TO gv_flag1.
                  ELSE.

                    IF ls_stpo-rekrs IS NOT INITIAL.

                      MOVE 'X' TO wd_this->gv_flag.
                      MOVE 'X' TO gv_flag1.

                    ELSE.

                      CLEAR :wd_this->gv_flag.
                      CLEAR: gv_flag1.

                      EXIT.
                    ENDIF.

                  ENDIF.

                ENDIF.

                EXIT.

              ENDIF.
            ENDIF.
          ENDIF.
*
        ELSEIF ls_bom_items-postp IS NOT INITIAL
         AND ls_stpo-idnrk IS NOT INITIAL
         AND ls_stpo-menge IS NOT INITIAL.

*      wd_this->step_validation(  ).

          le_stpo_in->get_static_attributes(
             IMPORTING
               static_attributes = ls_stpo_in ).

          wd_this->item_visibility( ).

          SELECT SINGLE matnr
            FROM mast
            INTO lv_assembly
           WHERE matnr = ls_stpo-idnrk.

          IF ls_stpo-idnrk = lv_assembly.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'STLKZ'
                value = 'X' ).

          ELSE.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'STLKZ'
                value = ' ' ).

          ENDIF.

          IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.

            SELECT SINGLE meins
                FROM mara
                INTO lv_meins
               WHERE matnr EQ ls_stpo-idnrk.

            IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'MEINS'
                  value = lv_meins ).

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'DATUV'
                  value = sy-datum ).

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'DATUB'
                  value = '99991231' ).

            ENDIF.
          ENDIF.

          IF ls_stpo-rekrs IS INITIAL AND ls_stpo-idnrk = ls_mast-matnr.

            lo_api_controller ?= wd_this->wd_get_api( ).

            CALL METHOD lo_api_controller->get_message_manager
              RECEIVING
                message_manager = lo_message_manager.

            IF le_stpo IS NOT INITIAL.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
                  element        = le_stpo
                  attribute_name = 'REKRS'.
            ENDIF.
            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ELSE.
            MOVE 'X' TO wd_this->gv_flag.
            MOVE 'X' TO gv_flag1.

          ENDIF.
          IF ls_stpo-kzkup IS NOT INITIAL.

            CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
              INTO lv_text SEPARATED BY space.

            IF le_stpo IS INITIAL.
*          report message
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = lv_text.

            ELSE.
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_text
                  element        = le_stpo
                  attribute_name = 'KZKUP'.

            ENDIF.

            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ELSE.

            MOVE 'X' TO wd_this->gv_flag.
            MOVE 'X' TO gv_flag1.

          ENDIF.

          IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

            IF le_stpo IS INITIAL.

*           report message
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = 'Fixed quantity not supported for alternative items'.

            ELSE.
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Fixed quantity not supported for alternative items'
*                  element        = le_stpo
                  element        = lo_el_bom_items
                  attribute_name = 'ALPGR'.
              EV_ERROR = abap_true.
            ENDIF.

            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ENDIF.

          IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

            IF le_stpo IS INITIAL.

*           report message
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = 'Item can be either co-product or alternative item'.
            ELSE.
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Item can be either co-product or alternative item'
*                  element        = le_stpo
                  element        = lo_el_bom_items
                  attribute_name = 'ALPGR'.
              EV_ERROR = abap_true.
            ENDIF.

            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ENDIF.

          IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.

            IF le_stpo IS INITIAL.

*           report message
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = 'Bulk material not allowed for items relevant to costing'.
            ELSE.
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Bulk material not allowed for items relevant to costing'
                  element        = le_stpo
                  attribute_name = 'SCHGT'.
            ENDIF.

            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ENDIF.


          wd_this->step_validation(  ).
        ENDIF.

      ELSEIF ls_bom_items-postp EQ 'D'.

        IF ls_bom_items-postp IS NOT INITIAL
       AND ls_stpo-doknr IS INITIAL.

          IF ls_stpo-idnrk IS NOT INITIAL.

* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Do not enter material for item category D'
                element        = lo_el_bom_items
                attribute_name = 'IDNRK'.
            EV_ERROR = abap_true.

          ENDIF.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Please Fill the Document'
              element        = lo_el_bom_items
              attribute_name = 'DOKNR'.
          EV_ERROR = abap_true.


* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Please Fill the Document type'
              element        = lo_el_bom_items
              attribute_name = 'DOKAR'.
          EV_ERROR = abap_true.


          SELECT SINGLE dokar dokvr doktl FROM drad
            INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
              WHERE doknr EQ ls_stpo-doknr.

          lo_el_bom_items->set_attribute(
            EXPORTING
              name  = 'DOKAR'
              value =  ls_stpo-dokar ).

          lo_el_bom_items->set_attribute(
            EXPORTING
              name  = 'DOKVR'
              value =  ls_stpo-dokvr ).

          lo_el_bom_items->set_attribute(
            EXPORTING
              name  = 'DOKTL'
              value =  ls_stpo-doktl ).

          lo_el_bom_items->set_attribute(
            EXPORTING
              name  = 'DATUV'
              value = sy-datum ).

          lo_el_bom_items->set_attribute(
            EXPORTING
              name  = 'DATUB'
              value = '99991231' ).

          le_stpo_in->get_static_attributes(
            IMPORTING
              static_attributes = ls_stpo_in ).

          EXIT.
          IF ls_stpo-kzkup IS NOT INITIAL.

            CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
              INTO lv_text SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_text
                element        = le_stpo
                attribute_name = 'KZKUP'.


            CLEAR :wd_this->gv_flag.
            CLEAR: gv_flag1.

            EXIT.

          ENDIF.

        ELSEIF ls_bom_items-postp IS NOT INITIAL
           AND ls_stpo-doknr IS NOT INITIAL
           AND ls_stpo-dokar IS  INITIAL.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Please Fill the Document type'
              element        = lo_el_bom_items
              attribute_name = 'DOKAR'.
          EV_ERROR = abap_true.


          SELECT SINGLE dokar dokvr doktl FROM drad
            INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
              WHERE doknr EQ ls_stpo-doknr.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DOKAR'
              value =  ls_stpo-dokar ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DOKVR'
              value =  ls_stpo-dokvr ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DOKTL'
              value =  ls_stpo-doktl ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MENGE'
              value =  '1.000' ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MEINS'
              value =  'ST' ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUV'
              value = sy-datum ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUB'
              value = '99991231' ).


          le_stpo_in->get_static_attributes(
            IMPORTING
              static_attributes = ls_stpo_in ).

          IF ls_stpo-kzkup IS NOT INITIAL.

            CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
              INTO lv_text SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_text
                element        = le_stpo
                attribute_name = 'KZKUP'.

            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ENDIF.

          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.

          EXIT.

        ELSEIF ls_bom_items-postp IS NOT INITIAL
           AND ls_stpo-doknr IS NOT INITIAL
           AND ls_stpo-dokar IS NOT INITIAL.

*      wd_this->step_validation( ).

          SELECT SINGLE dokar dokvr doktl FROM drad
            INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
              WHERE doknr EQ ls_stpo-doknr.

          IF le_stpo IS INITIAL.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DOKAR'
                value =  ls_stpo-dokar ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DOKVR'
                value =  ls_stpo-dokvr ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DOKTL'
                value =  ls_stpo-doktl ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'MENGE'
                value =  '1.000' ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'MEINS'
                value =  'ST' ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DATUV'
                value = sy-datum ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DATUB'
                value = '99991231' ).

            MOVE 'X' TO wd_this->gv_flag.
            MOVE 'X' TO gv_flag1.

            le_stpo_in->get_static_attributes(
              IMPORTING
                static_attributes = ls_stpo_in ).

            IF ls_stpo-kzkup IS NOT INITIAL.

              CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
                INTO lv_text SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_text
                  element        = le_stpo
                  attribute_name = 'KZKUP'.


              CLEAR : wd_this->gv_flag.
              CLEAR : gv_flag1.

              EXIT.

            ENDIF.
          ENDIF.

          wd_this->step_validation(  ).
        ENDIF.

      ELSEIF ls_bom_items-postp EQ 'K'.

        wd_this->visible_item( ).

        SELECT SINGLE matnr mtart
          FROM mara
          INTO (lv_matnr,lv_mtart)
         WHERE matnr = ls_mast-matnr.

        IF lv_mtart = 'KMAT'.

          IF ls_bom_items-postp IS NOT INITIAL AND ls_stpo-klart IS INITIAL.

            IF ls_stpo-idnrk IS NOT INITIAL.

* report message
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Do not enter material for item category K'
                  element        = lo_el_bom_items
                  attribute_name = 'IDNRK'.
              EV_ERROR = abap_true.

            ENDIF.

* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please fill the Class type'
                element        = le_stpo
                attribute_name = 'KLART'.

* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please fill the class'
                element        = le_stpo
                attribute_name = 'CLASS'.

* report message


          ELSEIF ls_bom_items-postp IS NOT INITIAL
             AND ls_stpo-klart IS NOT INITIAL
             AND ls_stpo-class IS INITIAL.

* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please fill the class'
                element        = le_stpo
                attribute_name = 'CLASS'.

* report message


          ELSEIF ls_bom_items-postp IS NOT INITIAL
             AND ls_stpo-klart IS NOT INITIAL
             AND ls_stpo-class IS NOT INITIAL
             AND ls_stpo-menge IS INITIAL.

* report message

          ELSEIF ls_bom_items-postp IS NOT INITIAL
             AND ls_stpo-klart IS NOT INITIAL
             AND ls_stpo-class IS NOT INITIAL
             AND ls_stpo-menge IS NOT INITIAL.

*        wd_this->step_validation( ).

            SELECT SINGLE matnr
              FROM mast
              INTO lv_assembly
             WHERE matnr = ls_stpo-idnrk.

            IF ls_stpo-idnrk = lv_assembly.

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'STLKZ'
                  value = 'X' ).

            ELSE.

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'STLKZ'
                  value = ' ' ).

            ENDIF.

            SELECT SINGLE potpr clobk clmul cview meins
              INTO (lv_potpr , lv_clobk , lv_cluml, lv_cview, lv_meins)
              FROM klah
             WHERE klart = ls_stpo-klart
               AND class = ls_stpo-class.

            MOVE lv_potpr TO ls_stpo-potpr.
            MOVE lv_clobk TO ls_stpo-clobk.
            MOVE lv_cluml TO ls_stpo-clmul.
            MOVE lv_cview TO ls_stpo-cview.
            MOVE lv_meins TO ls_stpo-meins.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'POTPR'
                value = ls_stpo-potpr ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'CLOBK'
                value = ls_stpo-clobk ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'CLMUL'
                value = ls_stpo-clmul ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'CVIEW'
                value = ls_stpo-cview ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'MEINS'
                value = ls_stpo-meins ).

            MOVE 'X' TO wd_this->gv_flag.
            MOVE 'X' TO gv_flag1.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DATUV'
                value = sy-datum ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DATUB'
                value = '99991231' ).


            wd_this->step_validation(  ).
          ENDIF.

        ELSE.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Item category K only supported in configurable BOMs'
              element        = lo_el_bom_items
              attribute_name = 'POSTP'.
          EV_ERROR = abap_true.

        ENDIF.

      ELSEIF ls_bom_items-postp EQ 'R'.

        wd_this->visible_item( ).

        IF ls_bom_items-postp IS NOT INITIAL
       AND ls_stpo-idnrk IS INITIAL.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Material is a required entry for item category R'
              element        = lo_el_bom_items
              attribute_name = 'IDNRK'.
          EV_ERROR = abap_true.


          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.

          EXIT.

        ELSEIF ls_bom_items-postp IS NOT INITIAL AND ls_bom_items-idnrk IS NOT INITIAL
           AND ls_stpo-roms1 IS INITIAL.

* report message
          IF le_stpo IS NOT INITIAL.


            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please fill the size 1 in item details'
                element        = le_stpo
                attribute_name = 'ROMS1'.

          ELSE.

            lo_api_controller ?= wd_this->wd_get_api( ).

            CALL METHOD lo_api_controller->get_message_manager
              RECEIVING
                message_manager = lo_message_manager.

* report message
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = 'Please fill the size 1 in item details'.

          ENDIF.
          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.
          EXIT.

        ELSEIF ls_bom_items-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
           AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS INITIAL.


          IF le_stpo IS NOT INITIAL.


* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please fill the size 1 unit of Measurement in item details'
                element        = le_stpo
                attribute_name = 'ROMEI'.



          ELSE.
            lo_api_controller ?= wd_this->wd_get_api( ).

            CALL METHOD lo_api_controller->get_message_manager
              RECEIVING
                message_manager = lo_message_manager.

* report message
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = 'Please fill the size 1 unit of Measurement in item details'.

          ENDIF.
          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.
          EXIT.

        ELSEIF ls_bom_items-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
           AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS NOT INITIAL
           AND ls_stpo-roanz IS INITIAL.

          SELECT SINGLE matnr
            FROM mast
            INTO lv_assembly
           WHERE matnr = ls_stpo-idnrk.

          IF ls_stpo-idnrk = lv_assembly.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'STLKZ'
                value = 'X' ).

          ELSE.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'STLKZ'
                value = ' ' ).

          ENDIF.


          IF le_stpo IS NOT INITIAL.


* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please fill the Number in item details'
                element        = le_stpo"_in
                attribute_name = 'ROANZ'.

          ELSE.
            lo_api_controller ?= wd_this->wd_get_api( ).

            CALL METHOD lo_api_controller->get_message_manager
              RECEIVING
                message_manager = lo_message_manager.

* report message
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = 'Please fill the Number in item details'.

          ENDIF.

          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.

          EXIT.

        ELSEIF ls_bom_items-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
           AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS NOT INITIAL
           AND ls_stpo-roanz IS NOT INITIAL.

          wd_this->item_visibility( ).

          MOVE 'X' TO wd_this->gv_flag.
          MOVE 'X' TO gv_flag1.


          SELECT SINGLE matnr
            FROM mast
            INTO lv_assembly
           WHERE matnr = ls_stpo-idnrk.

          IF ls_stpo-idnrk = lv_assembly.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'STLKZ'
                value = 'X' ).

          ELSE.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'STLKZ'
                value = ' ' ).

          ENDIF.


          le_stpo->set_attribute(
            EXPORTING
              name  = 'ROAME'
              value = 'ST' ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'ROMEN'
              value = ls_stpo-roanz ).

          MOVE ls_stpo-roanz TO ls_stpo-roanz.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'ROKME'
              value = ls_stpo-romei ).

          MOVE ls_stpo-romei TO ls_stpo-romei.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MENGE'
              value =  ls_stpo-roanz ).

          MOVE ls_stpo-roanz TO ls_stpo-menge.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MEINS'
              value =  ls_stpo-roame ).

          MOVE ls_stpo-roame TO ls_stpo-roame.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUV'
              value = sy-datum ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUB'
              value = '99991231' ).

          wd_this->step_validation(  ).

        ENDIF.

      ELSEIF ls_bom_items-postp EQ 'T'.


*    IF ls_bom_items-postp IS NOT INITIAL
*   AND ls_stpo-potx1 IS INITIAL.

        IF ls_stpo-potx1 IS INITIAL.

          IF ls_stpo-idnrk IS NOT INITIAL.

* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Do not enter material for item category T'
                element        = lo_el_bom_items
                attribute_name = 'IDNRK'.
            EV_ERROR = abap_true.
          ENDIF.
* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Please Fill the Item text1'
              element        = le_stpo
              attribute_name = 'POTX1'.


          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.
          EXIT.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'KTEXT'
              value = ls_stpo_in-potx1 ).


*    ELSEIF ls_bom_items-postp IS NOT INITIAL
*   AND ls_stpo-potx1 IS NOT INITIAL.

        ELSE.

*      wd_this->step_validation(  ).

          MOVE 'X' TO wd_this->gv_flag.
          MOVE 'X' TO gv_flag1.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'KTEXT'
              value = ls_stpo-potx1 ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MENGE'
              value =  '1.000' ).

          lv_kmpme = 'KG'.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MEINS'
              value =  'ST' ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUV'
              value = sy-datum ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUB'
              value = '99991231' ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'FMENG'
              value = 'X' ).


          IF ls_stpo-kzkup IS NOT INITIAL.


            CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
              INTO lv_text SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_text
                element        = le_stpo
                attribute_name = 'KZKUP'.


            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.

            EXIT.

          ENDIF.

          wd_this->step_validation(  ).

        ENDIF.

        IF ls_stpo-kzkup EQ 'X'.
*   AND ls_bom_items-postp NE 'K'.

          CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
            INTO lv_text SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_text
              element        = le_stpo
              attribute_name = 'KZKUP'.


          CLEAR : wd_this->gv_flag.
          CLEAR : gv_flag1.

          EXIT.

        ENDIF.

      ELSEIF ls_bom_items-postp = ' '.

        MOVE 'X' TO wd_this->gv_flag.
        MOVE 'X' TO wd_this->gv_initial.
        MOVE 'X' TO gv_flag1.

      ENDIF.

    ENDLOOP.

  ENDMETHOD.

METHOD validate_recursive .
  DATA: lv_matnr_head TYPE  matnr.
  DATA: lt_bom_header     TYPE TABLE OF bom_header_api01,
        lt_bom_header_rev TYPE TABLE OF bom_header_api01.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA: lv_nfmat TYPE marc-nfmat.

  wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr_head ).

  IF lv_matnr_head IS INITIAL.

    lv_matnr_head = ls_mast-matnr.

  ENDIF.

  MOVE iv_idnrk TO lv_nfmat.

  CALL FUNCTION 'CS_RC_INIT'
    EXPORTING
      refresh_gt_mat = space.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = lv_matnr_head
    IMPORTING
      output = lv_matnr_head.

**  CALL FUNCTION 'CS_RC_NFMAT_CHECK'
**    EXPORTING
**      ematnr             = lv_matnr_head
**      enfmat             = lv_nfmat
**    EXCEPTIONS
**      recursivity_found  = 1
**      material_not_found = 2
**      OTHERS             = 3.

  IF sy-subrc <> 0.
* Implement suitable error handling here
    ev_err = abap_true.
  ENDIF.

  IF iv_idnrk EQ lv_matnr_head.
    ev_err = abap_true.
  ENDIF.


*  CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
*    EXPORTING
*      material               = iv_idnrk
*    tables
*      t_bom_header           = lt_bom_header
*      t_bom_header_rev       = lt_bom_header_rev
*   EXCEPTIONS
*     ERROR                  = 1
*     OTHERS                 = 2
*            .
*  IF sy-subrc <> 0.
** Implement suitable error handling here
*  ENDIF.
*
*  READ TABLE lt_bom_header TRANSPORTING NO FIELDS
*  WITH KEY material = lv_matnr_head.
*  IF sy-subrc eq 0.
*    ev_err = abap_true.
*  ENDIF.
  "***********************************************************************************
  "************************************************************************************
  "************************************************************************************
**  DATA: lv_matnr_head TYPE  matnr.
**  DATA: lt_bom_header     TYPE TABLE OF bom_header_api01,
**        lt_bom_header_rev TYPE TABLE OF bom_header_api01.
**
**  DATA: lv_nfmat TYPE marc-nfmat.
**
**  wd_this->read_top_stack( IMPORTING ev_matnr = lv_matnr_head ).
**
**  MOVE iv_idnrk TO lv_nfmat.
**
**  CALL FUNCTION 'CS_RC_INIT'
**    EXPORTING
**      refresh_gt_mat = space.
**
**  CALL FUNCTION 'CS_RC_NFMAT_CHECK'
**    EXPORTING
**      ematnr             = lv_matnr_head
**      enfmat             = lv_nfmat
**    EXCEPTIONS
**      recursivity_found  = 1
**      material_not_found = 2
**      OTHERS             = 3.
**
**  IF sy-subrc <> 0.
*** Implement suitable error handling here
**    ev_err = abap_true.
**  ENDIF.
**
**  IF iv_idnrk EQ lv_matnr_head.
**    ev_err = abap_true.
**  ENDIF.
**
**
***  CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
***    EXPORTING
***      material               = iv_idnrk
***    tables
***      t_bom_header           = lt_bom_header
***      t_bom_header_rev       = lt_bom_header_rev
***   EXCEPTIONS
***     ERROR                  = 1
***     OTHERS                 = 2
***            .
***  IF sy-subrc <> 0.
**** Implement suitable error handling here
***  ENDIF.
***
***  READ TABLE lt_bom_header TRANSPORTING NO FIELDS
***  WITH KEY material = lv_matnr_head.
***  IF sy-subrc eq 0.
***    ev_err = abap_true.
***  ENDIF.


ENDMETHOD.

METHOD validate_stko .
  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_el_stko TYPE REF TO if_wd_context_element.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE wd_this->element_stko.
  DATA lv_exstl TYPE exstl.
  "Added on 20/Oct/15.
  DATA lt_t46a TYPE TABLE OF t460a.
  DATA ls_t46a TYPE t460a.


*     get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*     report message

  lo_nd_stko =  wd_context->get_child_node( name = wd_this->wdctx_stko ).
  lo_nd_mast =  wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_nd_mast->get_attribute( EXPORTING name = 'EXSTL' IMPORTING value = lv_exstl ).

  lo_el_stko = lo_nd_stko->get_element( ).
  lo_el_mast = lo_nd_mast->get_element( ).
*   @TODO handle not set lead selection
  IF lo_el_stko IS INITIAL.
  ENDIF.



  lo_el_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  IF ls_stko-stlst IS NOT INITIAL.
    DATA lv_stlst TYPE stlst.
    SELECT SINGLE stlst
      FROM t415s
      INTO lv_stlst
      WHERE stlst = ls_stko-stlst.
    IF sy-subrc EQ 4.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid BOM Status'
          element        = lo_el_stko
          attribute_name = 'STLST'.
      ev_error = abap_true.

    ENDIF.
  ELSE.
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please Fill BOM Status'
        element        = lo_el_stko
        attribute_name = 'STLST'.
    ev_error = abap_true.
  ENDIF.

  IF ls_stko-labor IS NOT INITIAL.
    DATA lv_labor TYPE labor.
    SELECT SINGLE labor
      FROM t024l
      INTO lv_labor
      WHERE labor = ls_stko-labor.
    IF sy-subrc EQ 4.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid Lab/Office'
          element        = lo_el_stko
          attribute_name = 'LABOR'.
      ev_error = abap_true.

    ENDIF.
  ENDIF.

  IF ls_stko-bmeng IS INITIAL.
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter base quantity'
        element        = lo_el_stko
        attribute_name = 'BMENG'.
    ev_error = abap_true.
  ENDIF.
"STARTED BY ABINASH(22.01.2026)
    IF ls_stko-stktx IS INITIAL.
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter Alt text field'
        element        = lo_el_stko
        attribute_name = 'STKTX'.
    ev_error = abap_true.
  ENDIF.
"ENDED BY ABINASH(22.01.2026)

  "Added on 15/Oct/15.
  IF lv_exstl IS NOT INITIAL.
    IF lv_exstl CA '~!@#$%^&*()_+{}|:"<>?,/\;|'.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please do not enter special charactars for BOM Group'
          element        = lo_el_mast
          attribute_name = 'EXSTL'.
      ev_error = abap_true.

    ENDIF.
  ENDIF.




ENDMETHOD.

METHOD validation .
****
******  ****************************************************************************
******  ****************************************************************************
******  ****************************************************************************
****
****  TYPES : BEGIN OF ty_mat,
****            matnr TYPE matnr,
****            werks TYPE werks_d,
****          END OF ty_mat.
****
****  DATA ls_mat       TYPE ty_mat.
****  DATA lt_mat       TYPE TABLE OF ty_mat.
****  DATA lt_marc      TYPE TABLE OF ty_mat.
****
****  DATA ln_mast      TYPE REF TO if_wd_context_node.
****  DATA le_mast      TYPE REF TO if_wd_context_element.
****  DATA ls_mast      TYPE        wd_this->element_mast.
****  DATA lt_mast      TYPE        wd_this->elements_mast.
****
****  DATA ln_stpo      TYPE REF TO if_wd_context_node.
****  DATA le_stpo      TYPE REF TO if_wd_context_element.
****  DATA ls_stpo      TYPE        wd_this->element_stpo.
****  DATA lt_stpo      TYPE        wd_this->elements_stpo.
****
****  DATA ln_stpo_in   TYPE REF TO if_wd_context_node.
****  DATA le_stpo_in   TYPE REF TO if_wd_context_element.
****  DATA ls_stpo_in   TYPE        wd_this->element_stpo_in.
****  DATA lt_stpo_in   TYPE        wd_this->elements_stpo_in.
****
****  DATA lv_meins     TYPE meins.
****  DATA lv_text      TYPE string.
****  DATA lv_text1     TYPE string.
****  DATA lv_assembly  TYPE matnr.
****  DATA lv_potpr     TYPE potpr_cl.
****  DATA lv_clobk     TYPE clobk.
****  DATA lv_cluml     TYPE clmult.
****  DATA lv_cview     TYPE abteilung.
****  DATA datub        TYPE rc29l-datub.
****  DATA datuv        TYPE rc29l-datuv.
****  DATA lv_mtart     TYPE mtart.
****  DATA lv_matnr     TYPE matnr.
****  DATA lv_kmpme     TYPE /inowits/mb_stpo-meins.
****  DATA lv_exstl     TYPE exstl."BoM Group
****
****  DATA wultb        TYPE TABLE OF stpov.
****  DATA equicat      TYPE TABLE OF cscequi.
****  DATA kndcat       TYPE TABLE OF cscknd.
****  DATA matcat       TYPE TABLE OF cscmat.
****  DATA stdcat       TYPE TABLE OF cscstd.
****  DATA tplcat       TYPE TABLE OF csctpl.
****
****  DATA t_bom_header TYPE TABLE OF bom_header_api01.
****  DATA t_bom_header_rev TYPE TABLE OF bom_header_api01.
****
***** get message manager
****  DATA lo_api_controller     TYPE REF TO if_wd_controller.
****  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
****
****  DATA lv_rec_err TYPE boolean.
****
****  DATA lv_rec_mess TYPE text255.
****
****  lo_api_controller ?= wd_this->wd_get_api( ).
****
****  CALL METHOD lo_api_controller->get_message_manager
****    RECEIVING
****      message_manager = lo_message_manager.
****
****  ln_mast     = wd_context->get_child_node( name = 'MAST' ).
****  ln_stpo     = wd_context->get_child_node( name = 'STPO' ).
****  ln_stpo_in  = wd_context->get_child_node( name = 'STPO_IN' ).
****
****  le_stpo_in  = ln_stpo_in->get_element( ).
****  le_mast     = ln_mast->get_element( ).
****
****  le_mast->get_static_attributes(
****    IMPORTING
****      static_attributes = ls_mast ).
****
****  CLEAR wd_this->gv_initial.
****
****  IF zwdevent IS NOT INITIAL.
****
****    le_stpo = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).
****
****  ELSEIF ie_le_stpo IS NOT INITIAL.
****
****    le_stpo = ie_le_stpo.
****
****  ELSE.
****
****    le_stpo = ln_stpo->get_element( ).
****
****  ENDIF.
****
*****  ln_stpo->set_lead_selection( element = le_stpo ).
****
****  datub = '19900101'.
****  datuv = '99991231'.
****
****  IF le_stpo IS INITIAL.
****
****    ln_stpo->get_static_attributes(
****      IMPORTING
****        static_attributes = ls_stpo ).
****  ELSE.
****
****    le_stpo->get_static_attributes(
****      IMPORTING
****        static_attributes = ls_stpo ).
****  ENDIF.
****
****  "Added by Abhi on 6/Nov/15.
****  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
****    EXPORTING
****      input  = ls_stpo-idnrk
****    IMPORTING
****      output = ls_stpo-idnrk.
****
****  "Added by Abhi on 16/Nov/15.
****  IF ls_stpo-idnrk IS NOT INITIAL.
****    DATA: lv_matnr_del TYPE matnr,
****          lv_del_str   TYPE string.
****
****
****    SELECT SINGLE matnr  " added by gokul
****      FROM mara
****      INTO lv_matnr_del
****      WHERE matnr = ls_stpo-idnrk.
****
****
****    IF sy-subrc NE 0.
****
****      CONCATENATE 'The material'
****                   ls_stpo-idnrk
****                   'does not exist or is not activated'
****                   INTO lv_rec_mess
****                   SEPARATED BY space.
****
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_rec_mess
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****
****    ENDIF.
****
****    wd_this->validate_recursive(    " added by gokul - test 19.may.2016
****      EXPORTING
****        iv_idnrk = ls_stpo-idnrk
****      IMPORTING
****        ev_err = lv_rec_err ).
****
****    IF lv_rec_err IS NOT INITIAL.
****      CLEAR lv_rec_mess.
****
****      CONCATENATE 'BOM is Recursive for component'
****                  ls_stpo-idnrk INTO lv_rec_mess
****                  SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_rec_mess
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****      wd_this->gv_error_item = 'X'.
****
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ENDIF.
****
****    CLEAR lv_matnr_del.
****
****    SELECT SINGLE mtart
****      FROM mara
****      INTO lv_matnr_del
****      WHERE matnr = ls_stpo-idnrk
****      AND lvorm = 'X'.
****
****    IF sy-subrc EQ 0.
****      CONCATENATE 'Material'
****                  ls_stpo-idnrk
****                  'has been marked for deletion'
****                  INTO lv_del_str SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_del_str "'This Material is marked for deletion'"lv_text1'"'Material selected not maintained for the plant'
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ENDIF.
****
****  ENDIF.
****  "ENd.
****
***************Added by veera for Conversion
****
****  IF ls_stpo-idnrk IS NOT INITIAL AND ls_stpo-meins IS NOT INITIAL.
****
****    DATA: lv_meins_new TYPE t006-msehi,
****          lv_meins_out TYPE t006-msehi,
****          lv_value_out TYPE i,
****          lv_value_in  TYPE i,
****          lv_meins_str TYPE string.
****
****    CLEAR lv_meins_new.
****
****    SELECT SINGLE meins
****      FROM mara
****      INTO lv_meins_new
****      WHERE matnr = ls_stpo-idnrk.
****
****    lv_meins_out = ls_stpo-meins.
****
****    IF lv_meins_new IS NOT INITIAL.
****
****      CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'
****        EXPORTING
****          input                = lv_value_in
****          round_sign           = 'X'
****          unit_in              = lv_meins_new
****          unit_out             = lv_meins_out
****        IMPORTING
****          output               = lv_value_out
****        EXCEPTIONS
****          conversion_not_found = 01
****          division_by_zero     = 02
****          input_invalid        = 03
****          overflow             = 04
****          output_invalid       = 05
****          units_missing        = 06
****          unit_in_not_found    = 07
****          unit_out_not_found   = 08.
****
****    ENDIF.
****
****    IF sy-subrc IS NOT INITIAL.
****      CONCATENATE 'Unit of Measure' lv_meins_new 'not supported for material '
****      ls_stpo-idnrk INTO lv_meins_str SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_meins_str
****          element        = le_stpo
****          attribute_name = 'MEINS'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ENDIF.
****  ENDIF.
****  "ENd.
****
****  IF ls_stpo-idnrk IS NOT INITIAL AND
****     ls_mast-werks IS NOT INITIAL.
****
****    SELECT SINGLE schgt FROM marc
****                        INTO @DATA(lv_schgt)
****                        WHERE werks = @ls_mast-werks
****                        AND   matnr = @ls_stpo-idnrk
****                        AND   schgt EQ 'X'.
****    IF sy-subrc EQ 0.
****
****      CONCATENATE 'Material' ls_stpo-idnrk
****                  'is marked as bulk material'
****                  INTO DATA(lv_message) SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_message
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****    ENDIF.
****
****  ENDIF.
****
****  IF ls_stpo-idnrk IS NOT INITIAL AND
****     ls_mast-werks IS NOT INITIAL.
****
****    SELECT SINGLE mmsta FROM marc
****                        INTO @DATA(lv_mmsta)
****                        WHERE werks = @ls_mast-werks
****                        AND   matnr = @ls_stpo-idnrk
****                        AND   mmsta = 'BL'.
****    IF sy-subrc EQ 0.
****      CONCATENATE 'For Material' ls_stpo-idnrk
****                   'material status BL (Block for All Transations) does not allow BOM maintenance'
****                   INTO lv_message SEPARATED BY space.
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_message
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****    ENDIF.
****
****
****  ENDIF.
****
****
****  IF ls_stpo-postp = 'C' OR ls_stpo-postp = 'L'.
****    DATA: lv_mtart_verp TYPE mtart.
****    "Commented on 7/Jan/15.
*****    SELECT SINGLE mtart
*****      FROM mara
*****      INTO lv_mtart_verp
*****      WHERE matnr = ls_stpo-idnrk.
*****    IF lv_mtart_verp = 'VERP'.
*****      CALL METHOD lo_message_manager->report_attribute_error_message
*****        EXPORTING
*****          message_text   = 'Material type VERP cannot be used with item category L'"lv_text1'"'Material selected not maintained for the plant'
*****          element        = le_stpo
*****          attribute_name = 'IDNRK'.
*****
*****      wd_this->gv_error_item = 'X'.
*****      CLEAR :wd_this->gv_flag.
*****      CLEAR: gv_flag1.
*****
*****
*****    ENDIF.
****    "ENd.
****  ENDIF.
****  "End
****  "Added by Abhi on 20/Oct/15.
****  IF ls_stpo-postp IS NOT INITIAL.
****    DATA lv_postp_t TYPE postp.
****    SELECT SINGLE postp
****     FROM t418
****      INTO lv_postp_t
****      WHERE postp = ls_stpo-postp.
****
****    IF sy-subrc EQ 4.
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Please provide the correct item category' "lv_text1'"'Material selected not maintained for the plant'
****          element        = le_stpo
****          attribute_name = 'POSTP'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ENDIF.
****  ENDIF.
****
*******************************************************************
****
****  IF  ls_mast-werks IS  NOT INITIAL.
****
****    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
****      EXPORTING
****        input  = ls_stpo-idnrk
****      IMPORTING
****        output = ls_stpo-idnrk.
****
****    "Added by Abhi on 2/Nov/15 for recursive validation.
*****    IF ls_stpo-postp ne 'T' AND ls_stpo-postp ne 'D'
*****      AND ls_stpo-rekrs IS INITIAL.
*****      DATA lv_rec_err TYPE boolean.
*****      wd_this->validate_recursive( EXPORTING iv_idnrk = ls_stpo-idnrk
*****        IMPORTING ev_err = lv_rec_err ).
*****      if lv_rec_err IS NOT INITIAL.
*****            CALL METHOD lo_message_manager->report_attribute_error_message
*****              EXPORTING
*****                message_text   = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'
*****                element        = le_stpo
*****                attribute_name = 'IDNRK'.
*****
*****    ENDIF.
*****    endif.
****    "End
****
****    "Added by Abhi on 15/Oct/15.
****    IF ls_stpo-postp NE 'T' AND ls_stpo-idnrk IS NOT INITIAL.
****      DATA: lv_matnr_t  TYPE matnr,
****            lv_mstae    TYPE mstae, "Added on 15/Mar/16 to check Material Status
****            lv_del_str1 TYPE string.
****      SELECT SINGLE matnr mstae
****        FROM mara
****        INTO (lv_matnr_t,lv_mstae)
****        WHERE matnr = ls_stpo-idnrk.
****
****      IF sy-subrc EQ 4.
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please Enter Valid Component' "lv_text1'"'Material selected not maintained for the plant'
****            element        = le_stpo
****            attribute_name = 'IDNRK'.
****
****        wd_this->gv_error_item = 'X'.
****        CLEAR :wd_this->gv_flag.
****        CLEAR: gv_flag1.
****
****
****      ENDIF.
****
****      "Added on 15/Mar/16 for Block Validation.
****      CASE lv_mstae.
****        WHEN '02'.
****          CONCATENATE 'For Material' ls_stpo-idnrk ',material status 02 Blocked for task list/BOM does not allow BOM maintenance'
****          INTO lv_del_str1 SEPARATED BY space.
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = lv_del_str1 "'This Material is marked for deletion'"lv_text1'"'Material selected not maintained for the plant'
****              element        = le_stpo
****              attribute_name = 'IDNRK'.
****
****          wd_this->gv_error_item = 'X'.
****          CLEAR :wd_this->gv_flag.
****          CLEAR: gv_flag1.
****
****        WHEN 'Z1'.
****          CONCATENATE 'For Material' ls_stpo-idnrk ',material status Z1 Blocked for All does not allow BOM maintenance'
****          INTO lv_del_str1 SEPARATED BY space.
****
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = lv_del_str1 "'This Material is marked for deletion'"lv_text1'"'Material selected not maintained for the plant'
****              element        = le_stpo
****              attribute_name = 'IDNRK'.
****
****          wd_this->gv_error_item = 'X'.
****          CLEAR :wd_this->gv_flag.
****          CLEAR: gv_flag1.
****
****      ENDCASE.
****      "End
****
****    ENDIF.
****    "End
****
****
****    SELECT matnr werks"mast_werks
****      FROM mard                                             "m_mat1b
****      INTO TABLE lt_mat
****     WHERE matnr EQ ls_stpo-idnrk.
****
****    IF ls_stpo-idnrk IS NOT INITIAL.
****      SELECT matnr werks
****        FROM marc
****      INTO TABLE lt_marc
****     WHERE matnr EQ ls_stpo-idnrk
****       AND werks EQ ls_mast-werks.
****
****      "Added by Abhi on 6/Oct/15.
****      IF sy-subrc EQ 4 AND lt_marc IS INITIAL.
****        CONCATENATE 'Material : '
****                      ls_stpo-idnrk
****                      ' not maintained in plant : '
****                      ls_mast-werks
****            INTO lv_text1
****            SEPARATED BY space.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = lv_text1 "'Material selected not maintained for the plant'
****            element        = le_stpo
****            attribute_name = 'IDNRK'.
****
****        wd_this->gv_error_item = 'X'.
****        CLEAR :wd_this->gv_flag.
****        CLEAR: gv_flag1.
****
****
****
****      ENDIF.
****    ENDIF.
****
****    "End of changes by Abhi
****
****    SELECT SINGLE exstl
****      FROM stzu
****      INTO lv_exstl
****    WHERE exstl = ls_mast-exstl.
****
****    IF lv_exstl IS NOT INITIAL AND ls_mast-exstl IS NOT INITIAL.
****
****      CONCATENATE 'BoM Group' ls_mast-exstl 'already exists.' INTO lv_text SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_text
****          element        = le_mast
****          attribute_name = 'EXSTL'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ENDIF.
****
****    IF lt_marc IS INITIAL
****    OR lt_mat IS INITIAL.
****
****      IF sy-subrc NE 0.
****
****        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
****          EXPORTING
****            input  = ls_stpo-idnrk
****          IMPORTING
****            output = ls_stpo-idnrk.
****
****        CLEAR : lv_text1.
****
****        IF ls_stpo-idnrk IS NOT INITIAL.
****
****          MOVE ls_mast-werks TO ls_stpo-pswrk.
****
****          CONCATENATE 'Material : '
****                      ls_stpo-idnrk
****                      ' not maintained in plant : '
****                      ls_mast-werks
****            INTO lv_text1
****            SEPARATED BY space.
****
***** report message
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = lv_text1 "'Material selected not maintained for the plant'
****              element        = le_stpo
****              attribute_name = 'IDNRK'.
****
****          wd_this->gv_error_item = 'X'.
****          CLEAR :wd_this->gv_flag.
****          CLEAR: gv_flag1.
****
****
****
****        ENDIF.
****
****      ENDIF.
****
****    ENDIF.
****
****  ENDIF.
****
****  IF  ls_stpo-idnrk IS NOT INITIAL
****  AND ls_stpo-postp IS INITIAL.
****
***** report message
****    CALL METHOD lo_message_manager->report_attribute_error_message
****      EXPORTING
****        message_text   = 'Please fill the Item category'
****        element        = le_stpo
****        attribute_name = 'POSTP'.
****
****
****    CLEAR :wd_this->gv_flag.
****    CLEAR: gv_flag1.
****
****
****
****  ENDIF.
****
****  IF ls_stpo-postp EQ 'C'
****  OR ls_stpo-postp EQ 'L'.
****
****    IF   ls_stpo-postp IS NOT INITIAL
****     AND ls_stpo-idnrk IS INITIAL.
****
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Material is a required entry for item category C and L'
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL
****       AND ls_stpo-idnrk IS NOT INITIAL
****       AND ls_stpo-menge IS INITIAL.
****
****      IF le_stpo IS NOT INITIAL.
****
****        SELECT SINGLE matnr
****          FROM mast
****          INTO lv_assembly
****         WHERE matnr = ls_stpo-idnrk.
****
****        IF ls_stpo-idnrk = lv_assembly.
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'STLKZ'
****              value = 'X' ).
****
****        ELSE.
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'STLKZ'
****              value = ' ' ).
****
****        ENDIF.
*****        * report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please Fill the Quantity'
****            element        = le_stpo
****            attribute_name = 'MENGE'.
****
****        IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.
****
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Fixed quantity not supported for alternative items'
****              element        = le_stpo
****              attribute_name = 'ALPGR'.
****
****          wd_this->item_visibility( ).
****
****
****        ENDIF.
****
****        IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.
****
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Item can be either co-product or alternative item'
****              element        = le_stpo
****              attribute_name = 'ALPGR'.
****
****
****
****        ENDIF.
****
****        IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.
****
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Bulk material not allowed for items relevant to costing'
****              element        = le_stpo
****              attribute_name = 'SCHGT'.
****
****
****
****        ENDIF.
****
****        IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.
****
****          SELECT SINGLE meins
****            FROM mara
****            INTO lv_meins
****           WHERE matnr EQ ls_stpo-idnrk.
****
****          IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.
****
****            le_stpo->set_attribute(
****              EXPORTING
****                name  = 'MEINS'
****                value = lv_meins ).
****
****            le_stpo->set_attribute(
****              EXPORTING
****                name  = 'DATUV'
****                value = sy-datum ).
****
****            le_stpo->set_attribute(
****              EXPORTING
****                name  = 'DATUB'
****                value = '99991231' ).
****
****          ENDIF.
****          "Added by Abhi on 2/Nov/15 for rec validation on enter.
****          IF ls_stpo-postp NE 'T' AND ls_stpo-postp NE 'D'
****            AND ls_stpo-rekrs IS INITIAL.
****
****            wd_this->validate_recursive( EXPORTING iv_idnrk = ls_stpo-idnrk
****              IMPORTING ev_err = lv_rec_err ).
****            IF lv_rec_err IS NOT INITIAL.
****              CONCATENATE 'BOM is Recursive for component' ls_stpo-idnrk INTO lv_rec_mess
****              SEPARATED BY space.
****              CALL METHOD lo_message_manager->report_attribute_error_message
****                EXPORTING
****                  message_text   = lv_rec_mess
****                  element        = le_stpo
****                  attribute_name = 'IDNRK'.
****              "End
****
****              CALL METHOD lo_message_manager->report_attribute_error_message
****                EXPORTING
****                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
****                  element        = le_stpo
****                  attribute_name = 'REKRS'.
****
****              CLEAR :wd_this->gv_flag.
****              CLEAR: gv_flag1.
****
****
****            ENDIF.
****          ENDIF.
****          "End
****
****          IF ls_stpo-idnrk = ls_mast-matnr.
****
***** report message
****            CALL METHOD lo_message_manager->report_attribute_error_message
****              EXPORTING
****                message_text   = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'
****                element        = le_stpo
****                attribute_name = 'IDNRK'.
****
****            CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
****              EXPORTING
****                material         = ls_stpo-idnrk
****              TABLES
****                t_bom_header     = t_bom_header
****                t_bom_header_rev = t_bom_header_rev
****              EXCEPTIONS
****                error            = 1
****                OTHERS           = 2.
****            IF sy-subrc <> 0.
***** Implement suitable error handling here
****            ENDIF.
****
****            IF t_bom_header IS INITIAL.
****
****              MOVE 'X' TO wd_this->gv_flag.
****              MOVE 'X' TO gv_flag1.
****            ELSE.
****
****              IF ls_stpo-rekrs IS NOT INITIAL.
****
****                MOVE 'X' TO wd_this->gv_flag.
****                MOVE 'X' TO gv_flag1.
****
****              ELSE.
****                "Added by Abhi on 20/Oct/15.
****                CALL METHOD lo_message_manager->report_attribute_error_message
****                  EXPORTING
****                    message_text   = 'BOM is Recursive'
****                    element        = le_stpo
****                    attribute_name = 'IDNRK'.
****                "End
****
****                CALL METHOD lo_message_manager->report_attribute_error_message
****                  EXPORTING
****                    message_text   = 'Please click the check box Rec. allowed in the Item Details'
****                    element        = le_stpo
****                    attribute_name = 'REKRS'.
****
****                CLEAR :wd_this->gv_flag.
****                CLEAR: gv_flag1.
****
****
****              ENDIF.
****
****            ENDIF.
****
****
****          ENDIF.
****
****
****        ELSE.
****          lo_api_controller ?= wd_this->wd_get_api( ).
****
****          CALL METHOD lo_api_controller->get_message_manager
****            RECEIVING
****              message_manager = lo_message_manager.
****
***** report message
****          CALL METHOD lo_message_manager->report_error_message
****            EXPORTING
****              message_text = 'Please fill the Quantity'.
****
****          IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.
****
****            lo_api_controller ?= wd_this->wd_get_api( ).
****
****            CALL METHOD lo_api_controller->get_message_manager
****              RECEIVING
****                message_manager = lo_message_manager.
****
***** report message
****            CALL METHOD lo_message_manager->report_error_message
****              EXPORTING
****                message_text = 'Fixed quantity not supported for alternative items'.
****
****            wd_this->item_visibility( ).
****
****
****          ENDIF.
****
****          IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.
****
****
****            lo_api_controller ?= wd_this->wd_get_api( ).
****
****            CALL METHOD lo_api_controller->get_message_manager
****              RECEIVING
****                message_manager = lo_message_manager.
****
***** report message
****            CALL METHOD lo_message_manager->report_error_message
****              EXPORTING
****                message_text = 'Item can be either co-product or alternative item'.
****
****
****
****          ENDIF.
****
****          IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.
****
****            lo_api_controller ?= wd_this->wd_get_api( ).
****
****            CALL METHOD lo_api_controller->get_message_manager
****              RECEIVING
****                message_manager = lo_message_manager.
****
***** report message
****            CALL METHOD lo_message_manager->report_error_message
****              EXPORTING
****                message_text = 'Bulk material not allowed for items relevant to costing'.
****
****
****          ENDIF.
****
****          IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.
****
****
****            SELECT SINGLE meins
****              FROM mara
****              INTO lv_meins
****             WHERE matnr EQ ls_stpo-idnrk.
****
****            IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.
****
****              le_stpo->set_attribute(
****                EXPORTING
****                  name  = 'MEINS'
****                  value = lv_meins ).
****
****              le_stpo->set_attribute(
****                EXPORTING
****                  name  = 'DATUV'
****                  value = sy-datum ).
****
****              le_stpo->set_attribute(
****                EXPORTING
****                  name  = 'DATUB'
****                  value = '99991231' ).
****
****            ENDIF.
****
****            IF ls_stpo-idnrk = ls_mast-matnr.
****
****              lo_api_controller ?= wd_this->wd_get_api( ).
****
****              CALL METHOD lo_api_controller->get_message_manager
****                RECEIVING
****                  message_manager = lo_message_manager.
****
***** report message
****              CALL METHOD lo_message_manager->report_error_message
****                EXPORTING
****                  message_text = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'.
****
****              CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
****                EXPORTING
****                  material         = ls_stpo-idnrk
****                TABLES
****                  t_bom_header     = t_bom_header
****                  t_bom_header_rev = t_bom_header_rev
****                EXCEPTIONS
****                  error            = 1
****                  OTHERS           = 2.
****              IF sy-subrc <> 0.
***** Implement suitable error handling here
****              ENDIF.
****
****              IF t_bom_header IS INITIAL.
****
****                MOVE 'X' TO wd_this->gv_flag.
****                MOVE 'X' TO gv_flag1.
****              ELSE.
****
****                IF ls_stpo-rekrs IS NOT INITIAL.
****
****                  MOVE 'X' TO wd_this->gv_flag.
****                  MOVE 'X' TO gv_flag1.
****
****                ELSE.
****
****                  CLEAR :wd_this->gv_flag.
****                  CLEAR: gv_flag1.
****
****
****                ENDIF.
****
****              ENDIF.
****
****            ENDIF.
****
****
****
****          ENDIF.
****        ENDIF.
****      ENDIF.
*****
****    ELSEIF ls_stpo-postp IS NOT INITIAL
****     AND ls_stpo-idnrk IS NOT INITIAL
****     AND ls_stpo-menge IS NOT INITIAL.
****
*****      wd_this->step_validation(  ).
****
****      le_stpo_in->get_static_attributes(
****         IMPORTING
****           static_attributes = ls_stpo_in ).
****
****      wd_this->item_visibility( ).
****
****      SELECT SINGLE matnr
****        FROM mast
****        INTO lv_assembly
****       WHERE matnr = ls_stpo-idnrk.
****
****      IF ls_stpo-idnrk = lv_assembly.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'STLKZ'
****            value = 'X' ).
****
****      ELSE.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'STLKZ'
****            value = ' ' ).
****
****      ENDIF.
****
****      IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.
****
****        SELECT SINGLE meins
****            FROM mara
****            INTO lv_meins
****           WHERE matnr EQ ls_stpo-idnrk.
****
****        IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'MEINS'
****              value = lv_meins ).
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'DATUV'
****              value = sy-datum ).
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'DATUB'
****              value = '99991231' ).
****
****        ENDIF.
****      ENDIF.
****
*****      IF ls_stpo-rekrs IS INITIAL AND ls_stpo-idnrk = ls_mast-matnr. "Abhi 2/Nov/15.
****      IF ls_stpo-rekrs IS INITIAL. "AND ls_stpo-idnrk = ls_mast-matnr.
****        IF ls_stpo-postp NE 'D' AND ls_stpo-postp NE 'T'.
****
****
****          wd_this->validate_recursive( EXPORTING iv_idnrk = ls_stpo-idnrk
****            IMPORTING ev_err = lv_rec_err ).
****
****          IF lv_rec_err IS NOT INITIAL OR ( ls_stpo-idnrk = ls_mast-matnr ).
****
****            lo_api_controller ?= wd_this->wd_get_api( ).
****
****            CALL METHOD lo_api_controller->get_message_manager
****              RECEIVING
****                message_manager = lo_message_manager.
****
****            IF le_stpo IS NOT INITIAL.
****              "Added by Abhi on 20/Oct/15.
****
****              CONCATENATE 'BOM is Recursive for component' ls_stpo-idnrk INTO lv_rec_mess
****              SEPARATED BY space.
****
****              CALL METHOD lo_message_manager->report_attribute_error_message
****                EXPORTING
****                  message_text   = lv_rec_mess
****                  element        = le_stpo
****                  attribute_name = 'IDNRK'.
****              "ENd.
****
****              CALL METHOD lo_message_manager->report_attribute_error_message
****                EXPORTING
****                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
****                  element        = le_stpo
****                  attribute_name = 'REKRS'.
****
****            ENDIF.
****            CLEAR : wd_this->gv_flag.
****            CLEAR : gv_flag1.
****
****
****          ENDIF. "Added on 11/Nov/15
****        ENDIF. "Added on 11/Nov/15
****
*****      ELSEIF ls_stpo-idnrk NE ls_mast-matnr AND ls_stpo-postp = 'L' OR ls_stpo-postp = 'C'.
*****
*****        CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
*****          EXPORTING
*****            material         = ls_stpo-idnrk
*****          TABLES
*****            t_bom_header     = t_bom_header
*****            t_bom_header_rev = t_bom_header_rev
*****          EXCEPTIONS
*****            error            = 1
*****            OTHERS           = 2.
*****        IF sy-subrc <> 0.
****** Implement suitable error handling here
*****        ENDIF.
*****
*****        IF t_bom_header IS INITIAL.
*****
*****          MOVE 'X' TO wd_this->gv_flag.
*****          MOVE 'X' TO gv_flag1.
*****
*****        ELSE.
*****          IF ls_stpo-rekrs IS NOT INITIAL.
*****
*****            MOVE 'X' TO wd_this->gv_flag.
*****            MOVE 'X' TO gv_flag1.
*****
*****          ELSE.
*****
*****            IF le_stpo IS INITIAL.
****** report message
*****              CALL METHOD lo_message_manager->report_error_message
*****                EXPORTING
*****                  message_text = 'Please click the check box Rec. allowed in the Item Details'.
*****
*****            ELSE.
*****              CALL METHOD lo_message_manager->report_attribute_error_message
*****                EXPORTING
*****                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
*****                  element        = le_stpo
*****                  attribute_name = 'REKRS'.
*****
*****            ENDIF.
*****
*****            CLEAR : wd_this->gv_flag.
*****            CLEAR : gv_flag1.
*****
*****
*****
*****          ENDIF.
*****
*****        ENDIF.
****
****      ELSE.
****        MOVE 'X' TO wd_this->gv_flag.
****        MOVE 'X' TO gv_flag1.
****
****      ENDIF.
****      IF ls_stpo-kzkup IS NOT INITIAL.
****
****        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
****          INTO lv_text SEPARATED BY space.
****
****        IF le_stpo IS INITIAL.
*****          report message
****          CALL METHOD lo_message_manager->report_error_message
****            EXPORTING
****              message_text = lv_text.
****
****        ELSE.
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = lv_text
****              element        = le_stpo
****              attribute_name = 'KZKUP'.
****
****        ENDIF.
****
****        CLEAR : wd_this->gv_flag.
****        CLEAR : gv_flag1.
****
****
****
****      ELSE.
****
****        MOVE 'X' TO wd_this->gv_flag.
****        MOVE 'X' TO gv_flag1.
****
****      ENDIF.
****
****      IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.
****
****        IF le_stpo IS INITIAL.
****
*****           report message
****          CALL METHOD lo_message_manager->report_error_message
****            EXPORTING
****              message_text = 'Fixed quantity not supported for alternative items'.
****
****        ELSE.
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Fixed quantity not supported for alternative items'
****              element        = le_stpo
****              attribute_name = 'ALPGR'.
****        ENDIF.
****
****        CLEAR : wd_this->gv_flag.
****        CLEAR : gv_flag1.
****
****
****
****      ENDIF.
****
****      IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.
****
****        IF le_stpo IS INITIAL.
****
*****           report message
****          CALL METHOD lo_message_manager->report_error_message
****            EXPORTING
****              message_text = 'Item can be either co-product or alternative item'.
****        ELSE.
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Item can be either co-product or alternative item'
****              element        = le_stpo
****              attribute_name = 'ALPGR'.
****        ENDIF.
****
****        CLEAR : wd_this->gv_flag.
****        CLEAR : gv_flag1.
****
****
****
****      ENDIF.
****
****      IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.
****
****        IF le_stpo IS INITIAL.
****
*****           report message
****          CALL METHOD lo_message_manager->report_error_message
****            EXPORTING
****              message_text = 'Bulk material not allowed for items relevant to costing'.
****        ELSE.
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Bulk material not allowed for items relevant to costing'
****              element        = le_stpo
****              attribute_name = 'SCHGT'.
****        ENDIF.
****
****        CLEAR : wd_this->gv_flag.
****        CLEAR : gv_flag1.
****
****
****
****      ENDIF.
****
****
****      wd_this->step_validation(  ).
****    ENDIF.
****
****  ELSEIF ls_stpo-postp EQ 'D'.
****
****    IF ls_stpo-postp IS NOT INITIAL
****   AND ls_stpo-doknr IS INITIAL.
****
****      IF ls_stpo-idnrk IS NOT INITIAL.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Do not enter material for item category D'
****            element        = le_stpo
****            attribute_name = 'IDNRK'.
****
****      ENDIF.
****
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Please Fill the Document'
****          element        = le_stpo
****          attribute_name = 'DOKNR'.
****
****
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Please Fill the Document type'
****          element        = le_stpo
****          attribute_name = 'DOKAR'.
****
****      IF ls_stpo-doknr IS NOT INITIAL.
****        SELECT SINGLE dokar dokvr doktl FROM drad
****          INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
****            WHERE doknr EQ ls_stpo-doknr.
****      ENDIF.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DOKAR'
****          value =  ls_stpo-dokar ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DOKVR'
****          value =  ls_stpo-dokvr ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DOKTL'
****          value =  ls_stpo-doktl ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUV'
****          value = sy-datum ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUB'
****          value = '99991231' ).
****
****      le_stpo_in->get_static_attributes(
****        IMPORTING
****          static_attributes = ls_stpo_in ).
****
****
****      IF ls_stpo-kzkup IS NOT INITIAL.
****
****        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
****          INTO lv_text SEPARATED BY space.
****
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = lv_text
****            element        = le_stpo
****            attribute_name = 'KZKUP'.
****
****
****        CLEAR :wd_this->gv_flag.
****        CLEAR: gv_flag1.
****
****
****
****      ENDIF.
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL
****       AND ls_stpo-doknr IS NOT INITIAL
****       AND ls_stpo-dokar IS  INITIAL.
****
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Please Fill the Document type'
****          element        = le_stpo
****          attribute_name = 'DOKAR'.
****
****      SELECT SINGLE dokar dokvr doktl FROM drad
****        INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
****          WHERE doknr EQ ls_stpo-doknr.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DOKAR'
****          value =  ls_stpo-dokar ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DOKVR'
****          value =  ls_stpo-dokvr ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DOKTL'
****          value =  ls_stpo-doktl ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'MENGE'
****          value =  '1.000' ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'MEINS'
****          value =  'ST' ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUV'
****          value = sy-datum ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUB'
****          value = '99991231' ).
****
****
****      le_stpo_in->get_static_attributes(
****        IMPORTING
****          static_attributes = ls_stpo_in ).
****
****      IF ls_stpo-kzkup IS NOT INITIAL.
****
****        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
****          INTO lv_text SEPARATED BY space.
****
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = lv_text
****            element        = le_stpo
****            attribute_name = 'KZKUP'.
****
****        CLEAR : wd_this->gv_flag.
****        CLEAR : gv_flag1.
****
****
****
****      ENDIF.
****
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL
****       AND ls_stpo-doknr IS NOT INITIAL
****       AND ls_stpo-dokar IS NOT INITIAL.
****
*****      wd_this->step_validation( ).
****
****      SELECT SINGLE dokar dokvr doktl FROM drad
****        INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
****          WHERE doknr EQ ls_stpo-doknr.
****
*****      IF le_stpo IS INITIAL.
****      IF le_stpo IS NOT INITIAL. "Added by Abhi on 3/Nov/15.
****        "Commented by Abhi on 3/Nov/15.
*****        le_stpo->set_attribute(
*****          EXPORTING
*****            name  = 'DOKAR'
*****            value =  ls_stpo-dokar ).
*****
*****        le_stpo->set_attribute(
*****          EXPORTING
*****            name  = 'DOKVR'
*****            value =  ls_stpo-dokvr ).
*****
*****        le_stpo->set_attribute(
*****          EXPORTING
*****            name  = 'DOKTL'
*****            value =  ls_stpo-doktl ).
****        "End.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'MENGE'
****            value =  '1.000' ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'MEINS'
****            value =  'ST' ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'DATUV'
****            value = sy-datum ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'DATUB'
****            value = '99991231' ).
****
****        MOVE 'X' TO wd_this->gv_flag.
****        MOVE 'X' TO gv_flag1.
****
****        le_stpo_in->get_static_attributes(
****          IMPORTING
****            static_attributes = ls_stpo_in ).
****
****        IF ls_stpo-kzkup IS NOT INITIAL.
****
****          CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
****            INTO lv_text SEPARATED BY space.
****
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = lv_text
****              element        = le_stpo
****              attribute_name = 'KZKUP'.
****
****
****          CLEAR : wd_this->gv_flag.
****          CLEAR : gv_flag1.
****
****
****
****        ENDIF.
****      ENDIF.
****
****      wd_this->step_validation(  ).
****    ENDIF.
****
****  ELSEIF ls_stpo-postp EQ 'K'.
****    DATA: lv_kzkfg TYPE kzkfg.
****
****    wd_this->visible_item( ).
****
****    "Commented by Abhi on
*****    SELECT SINGLE matnr mtart
*****      FROM mara
*****      INTO (lv_matnr,lv_mtart)
*****     WHERE matnr = ls_mast-matnr.
****
****    SELECT SINGLE matnr kzkfg
****      FROM mara
****      INTO (lv_matnr,lv_kzkfg)
****      WHERE matnr = ls_mast-matnr.
****
*****    IF lv_mtart = 'KMAT'.
****    IF lv_kzkfg IS NOT INITIAL.
****
****      IF ls_stpo-postp IS NOT INITIAL AND ls_stpo-klart IS INITIAL.
****
****        IF ls_stpo-idnrk IS NOT INITIAL.
****
***** report message
****          CALL METHOD lo_message_manager->report_attribute_error_message
****            EXPORTING
****              message_text   = 'Do not enter material for item category K'
****              element        = le_stpo
****              attribute_name = 'IDNRK'.
****
****        ENDIF.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the Class type'
****            element        = le_stpo
****            attribute_name = 'KLART'.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the class'
****            element        = le_stpo
****            attribute_name = 'CLASS'.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the Quantity'
****            element        = le_stpo
****            attribute_name = 'MENGE'.
****
****
****
****      ELSEIF ls_stpo-postp IS NOT INITIAL
****         AND ls_stpo-klart IS NOT INITIAL
****         AND ls_stpo-class IS INITIAL.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the class'
****            element        = le_stpo
****            attribute_name = 'CLASS'.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the Quantity'
****            element        = le_stpo
****            attribute_name = 'MENGE'.
****
****
****
****      ELSEIF ls_stpo-postp IS NOT INITIAL
****         AND ls_stpo-klart IS NOT INITIAL
****         AND ls_stpo-class IS NOT INITIAL
****         AND ls_stpo-menge IS INITIAL.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the Quantity'
****            element        = le_stpo
****            attribute_name = 'MENGE'.
****
****
****
****      ELSEIF ls_stpo-postp IS NOT INITIAL
****         AND ls_stpo-klart IS NOT INITIAL
****         AND ls_stpo-class IS NOT INITIAL
****         AND ls_stpo-menge IS NOT INITIAL.
****
*****        wd_this->step_validation( ).
****
****        SELECT SINGLE matnr
****          FROM mast
****          INTO lv_assembly
****         WHERE matnr = ls_stpo-idnrk.
****
****        IF ls_stpo-idnrk = lv_assembly.
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'STLKZ'
****              value = 'X' ).
****
****        ELSE.
****
****          le_stpo->set_attribute(
****            EXPORTING
****              name  = 'STLKZ'
****              value = ' ' ).
****
****        ENDIF.
****
****        SELECT SINGLE potpr clobk clmul cview meins
****          INTO (lv_potpr , lv_clobk , lv_cluml, lv_cview, lv_meins)
****          FROM klah
****         WHERE klart = ls_stpo-klart
****           AND class = ls_stpo-class.
****
****        MOVE lv_potpr TO ls_stpo-potpr.
****        MOVE lv_clobk TO ls_stpo-clobk.
****        MOVE lv_cluml TO ls_stpo-clmul.
****        MOVE lv_cview TO ls_stpo-cview.
****        MOVE lv_meins TO ls_stpo-meins.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'POTPR'
****            value = ls_stpo-potpr ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'CLOBK'
****            value = ls_stpo-clobk ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'CLMUL'
****            value = ls_stpo-clmul ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'CVIEW'
****            value = ls_stpo-cview ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'MEINS'
****            value = ls_stpo-meins ).
****
****        MOVE 'X' TO wd_this->gv_flag.
****        MOVE 'X' TO gv_flag1.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'DATUV'
****            value = sy-datum ).
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'DATUB'
****            value = '99991231' ).
****
****
****        wd_this->step_validation(  ).
****      ENDIF.
****
****    ELSE.
****
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Item category K only supported in configurable BOMs'
****          element        = le_stpo
****          attribute_name = 'POSTP'.
****
****    ENDIF.
****
****  ELSEIF ls_stpo-postp EQ 'R'.
****
****    wd_this->visible_item( ).
****
****    IF ls_stpo-postp IS NOT INITIAL
****   AND ls_stpo-idnrk IS INITIAL.
****
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Material is a required entry for item category R'
****          element        = le_stpo
****          attribute_name = 'IDNRK'.
****
****
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
****       AND ls_stpo-roms1 IS INITIAL.
****
***** report message
****      IF le_stpo IS NOT INITIAL.
****
****
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the size 1 in item details'
****            element        = le_stpo
****            attribute_name = 'ROMS1'.
****
****      ELSE.
****
****        lo_api_controller ?= wd_this->wd_get_api( ).
****
****        CALL METHOD lo_api_controller->get_message_manager
****          RECEIVING
****            message_manager = lo_message_manager.
****
***** report message
****        CALL METHOD lo_message_manager->report_error_message
****          EXPORTING
****            message_text = 'Please fill the size 1 in item details'.
****
****      ENDIF.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
****       AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS INITIAL.
****
****
****      IF le_stpo IS NOT INITIAL.
****
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the size 1 unit of Measurement in item details'
****            element        = le_stpo
****            attribute_name = 'ROMEI'.
****
****
****
****      ELSE.
****        lo_api_controller ?= wd_this->wd_get_api( ).
****
****        CALL METHOD lo_api_controller->get_message_manager
****          RECEIVING
****            message_manager = lo_message_manager.
****
***** report message
****        CALL METHOD lo_message_manager->report_error_message
****          EXPORTING
****            message_text = 'Please fill the size 1 unit of Measurement in item details'.
****
****      ENDIF.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
****       AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS NOT INITIAL
****       AND ls_stpo-roanz IS INITIAL.
****
****      SELECT SINGLE matnr
****        FROM mast
****        INTO lv_assembly
****       WHERE matnr = ls_stpo-idnrk.
****
****      IF ls_stpo-idnrk = lv_assembly.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'STLKZ'
****            value = 'X' ).
****
****      ELSE.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'STLKZ'
****            value = ' ' ).
****
****      ENDIF.
****
****
****      IF le_stpo IS NOT INITIAL.
****
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Please fill the Number in item details'
****            element        = le_stpo "_in
****            attribute_name = 'ROANZ'.
****
****      ELSE.
****        lo_api_controller ?= wd_this->wd_get_api( ).
****
****        CALL METHOD lo_api_controller->get_message_manager
****          RECEIVING
****            message_manager = lo_message_manager.
****
***** report message
****        CALL METHOD lo_message_manager->report_error_message
****          EXPORTING
****            message_text = 'Please fill the Number in item details'.
****
****      ENDIF.
****
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****
****    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
****       AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS NOT INITIAL
****       AND ls_stpo-roanz IS NOT INITIAL.
****
****      wd_this->item_visibility( ).
****
****      MOVE 'X' TO wd_this->gv_flag.
****      MOVE 'X' TO gv_flag1.
****
****
****      SELECT SINGLE matnr
****        FROM mast
****        INTO lv_assembly
****       WHERE matnr = ls_stpo-idnrk.
****
****      IF ls_stpo-idnrk = lv_assembly.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'STLKZ'
****            value = 'X' ).
****
****      ELSE.
****
****        le_stpo->set_attribute(
****          EXPORTING
****            name  = 'STLKZ'
****            value = ' ' ).
****
****      ENDIF.
****
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'ROAME'
****          value = 'ST' ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'ROMEN'
****          value = ls_stpo-roanz ).
****
****      MOVE ls_stpo-roanz TO ls_stpo-roanz.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'ROKME'
****          value = ls_stpo-romei ).
****
****      MOVE ls_stpo-romei TO ls_stpo-romei.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'MENGE'
****          value =  ls_stpo-roanz ).
****
****      MOVE ls_stpo-roanz TO ls_stpo-menge.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'MEINS'
****          value =  ls_stpo-roame ).
****
****      MOVE ls_stpo-roame TO ls_stpo-roame.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUV'
****          value = sy-datum ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUB'
****          value = '99991231' ).
****
****      wd_this->step_validation(  ).
****
****    ENDIF.
****
****  ELSEIF ls_stpo-postp EQ 'T'.
****
****
*****    IF ls_stpo-postp IS NOT INITIAL
*****   AND ls_stpo-potx1 IS INITIAL.
****
****    IF ls_stpo-potx1 IS INITIAL.
****
****      IF ls_stpo-idnrk IS NOT INITIAL.
****
***** report message
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = 'Do not enter material for item category T'
****            element        = le_stpo
****            attribute_name = 'IDNRK'.
****      ENDIF.
***** report message
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = 'Please Fill the Item text1'
****          element        = le_stpo
****          attribute_name = 'POTX1'.
****
****
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'KTEXT'
****          value = ls_stpo_in-potx1 ).
****
****
*****    ELSEIF ls_stpo-postp IS NOT INITIAL
*****   AND ls_stpo-potx1 IS NOT INITIAL.
****
****    ELSE.
****
*****      wd_this->step_validation(  ).
****
****      MOVE 'X' TO wd_this->gv_flag.
****      MOVE 'X' TO gv_flag1.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'KTEXT'
****          value = ls_stpo-potx1 ).
****
****      "Commented by Abhi on 28/Oct/15.
*****      le_stpo->set_attribute(
*****        EXPORTING
*****          name  = 'MENGE'
*****          value =  '1.000' ).
****      "End.
****
****      lv_kmpme = 'KG'.
****      "Commented by Abhi on 23/Nov/15.
*****      le_stpo->set_attribute(
*****        EXPORTING
*****          name  = 'MEINS'
*****          value =  'ST' ).
****      "End.
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUV'
****          value = sy-datum ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'DATUB'
****          value = '99991231' ).
****
****      le_stpo->set_attribute(
****        EXPORTING
****          name  = 'FMENG'
****          value = 'X' ).
****
****
****      IF ls_stpo-kzkup IS NOT INITIAL.
****
****
****        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
****          INTO lv_text SEPARATED BY space.
****
****        CALL METHOD lo_message_manager->report_attribute_error_message
****          EXPORTING
****            message_text   = lv_text
****            element        = le_stpo
****            attribute_name = 'KZKUP'.
****
****
****        CLEAR : wd_this->gv_flag.
****        CLEAR : gv_flag1.
****
****
****
****      ENDIF.
****
****      wd_this->step_validation(  ).
****
****    ENDIF.
****
****    IF ls_stpo-kzkup EQ 'X'.
*****   AND ls_stpo-postp NE 'K'.
****
****      CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
****        INTO lv_text SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_text
****          element        = le_stpo
****          attribute_name = 'KZKUP'.
****
****
****      CLEAR : wd_this->gv_flag.
****      CLEAR : gv_flag1.
****
****
****
****    ENDIF.
****
****  ELSEIF ls_stpo-postp = ' '.
****
****    MOVE 'X' TO wd_this->gv_flag.
****    MOVE 'X' TO wd_this->gv_initial.
****    MOVE 'X' TO gv_flag1.
****
****  ENDIF.

  DATA lo_nd_app_id TYPE REF TO if_wd_context_node.
  DATA lo_el_app_id TYPE REF TO if_wd_context_element.
  DATA ls_app_id TYPE wd_this->element_app_id.
  DATA lv_app    TYPE /inowits/mdm_app_id.

  DATA lo_nd_assi_plant TYPE REF TO if_wd_context_node.
  DATA lo_el_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE wd_this->element_assi_plant.

  DATA lo_nd_assigned_plant TYPE REF TO if_wd_context_node.
  DATA lo_el_assigned_plant TYPE REF TO if_wd_context_element.
  DATA ls_assigned_plant TYPE wd_this->element_assigned_plant.

  lo_nd_assigned_plant = wd_context->get_child_node( name = wd_this->wdctx_assigned_plant ).
  lo_el_assigned_plant = lo_nd_assigned_plant->get_element( ).
  lo_el_assigned_plant->get_static_attributes(
    IMPORTING
      static_attributes = ls_assigned_plant ).

  lo_nd_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  lo_el_assi_plant = lo_nd_assi_plant->get_element( ).
  lo_el_assi_plant->get_static_attributes(
    IMPORTING
      static_attributes = ls_assi_plant ).

  IF ls_assi_plant-werks IS INITIAL.
    MOVE ls_assigned_plant-werks TO ls_assi_plant-werks.
  ENDIF.

  DATA: lv_beikz_f TYPE beikz,
        lv_subrc   TYPE sysubrc.

  lo_nd_app_id = wd_context->get_child_node( name = wd_this->wdctx_app_id ).

  lo_el_app_id = lo_nd_app_id->get_element( ).

  lo_el_app_id->get_static_attributes(
    IMPORTING
      static_attributes = ls_app_id ).

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  l_cmp_api = wd_this->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA lo_interfacecont TYPE REF TO /inowits/iwci_mb_creation_proc .
  lo_interfacecont =   wd_this->wd_cpifc_process_ui( ).

  IF gv_app IS INITIAL.
**    lo_interfacecont->get_appid( IMPORTING lv_app = DATA(lv_app) ).
    lv_app = ls_app_id-app_id.

  ELSE.
    lv_app = gv_app.
  ENDIF.

  DATA lv_gv_flag1 TYPE wdy_boolean.
  DATA lv_error TYPE boolean. " SONAL

  TYPES : BEGIN OF ty_mat,
            matnr TYPE matnr,
            werks TYPE werks_d,
          END OF ty_mat.

  DATA ls_mat       TYPE ty_mat.
  DATA lt_mat       TYPE TABLE OF ty_mat.
  DATA lt_marc      TYPE TABLE OF ty_mat.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  DATA ln_stpo      TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
*  DATA ls_stpo1      TYPE        wd_this->element_stpo.
  DATA ls_stpo2      TYPE        wd_this->element_stpo.
  DATA ls_stpo_1    TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.
  DATA lt_stpo_t    TYPE        wd_this->elements_stpo.
  DATA lt_stpo_1    TYPE        wd_this->elements_stpo.
  DATA lt_stpo_2    TYPE        wd_this->elements_stpo.

  DATA ln_stpo_in   TYPE REF TO if_wd_context_node.
  DATA le_stpo_in   TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in   TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in   TYPE        wd_this->elements_stpo_in.

  DATA lv_meins     TYPE meins.
  DATA lv_menge1    TYPE char10.
  DATA lv_text      TYPE string.
  DATA lv_text1     TYPE string.
  DATA lv_assembly  TYPE matnr.
  DATA lv_potpr     TYPE potpr_cl.
  DATA lv_clobk     TYPE clobk.
  DATA lv_cluml     TYPE clmult.
  DATA lv_cview     TYPE abteilung.
  DATA datub        TYPE rc29l-datub.
  DATA datuv        TYPE rc29l-datuv.
  DATA lv_mtart     TYPE mtart.
  DATA lv_matnr     TYPE matnr.
  DATA lv_kmpme     TYPE /inowits/mb_stpo-meins.
  DATA lv_exstl TYPE exstl. "BoM Group

  DATA wultb        TYPE TABLE OF stpov.
  DATA equicat      TYPE TABLE OF cscequi.
  DATA kndcat       TYPE TABLE OF cscknd.
  DATA matcat       TYPE TABLE OF cscmat.
  DATA stdcat       TYPE TABLE OF cscstd.
  DATA tplcat       TYPE TABLE OF csctpl.

  DATA lv_matnr1 TYPE csap_mbom-matnr.
  DATA lv_werks1 TYPE csap_mbom-werks.
  DATA lv_stlan1 TYPE csap_mbom-stlan.
  DATA lv_stlal1 TYPE csap_mbom-stlal.
  DATA lv_from  TYPE csap_mbom-datuv.
  DATA lv_to    TYPE csap_mbom-datub.

  DATA lt_stpo_fm TYPE TABLE OF stpo_api02.
  DATA ls_stpo_fm   TYPE          stpo_api02.

  DATA t_bom_header TYPE TABLE OF bom_header_api01.
  DATA t_bom_header_rev TYPE TABLE OF bom_header_api01.


  DATA lo_nd_duplicate TYPE REF TO if_wd_context_node.
  DATA lt_duplicate TYPE wd_this->elements_duplicate.
  DATA ls_duplicate TYPE wd_this->element_duplicate.

  lo_nd_duplicate = wd_context->get_child_node( name = wd_this->wdctx_duplicate ).

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_rec_err TYPE boolean.

  DATA lv_rec_mess TYPE text255.
  DATA lv_tabix  TYPE sy-tabix.


  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_mast     = wd_context->get_child_node( name = 'MAST' ).
  ln_stpo     = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo_in  = wd_context->get_child_node( name = 'STPO_IN' ).

  le_stpo_in  = ln_stpo_in->get_element( ).
  le_mast     = ln_mast->get_element( ).

  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

**  CLEAR wd_this->gv_err_item .

  LOOP AT lt_stpo INTO ls_stpo.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo-idnrk
      IMPORTING
        output = ls_stpo-idnrk.

    MODIFY lt_stpo FROM ls_stpo TRANSPORTING idnrk.
    CLEAR ls_stpo.

  ENDLOOP.

  APPEND LINES OF lt_stpo TO lt_stpo_t.

  DELETE lt_stpo_t WHERE idnrk IS INITIAL.

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  CLEAR wd_this->gv_initial.

  IF zwdevent IS NOT INITIAL.

    le_stpo = zwdevent->get_context_element( 'CONTEXT_ELEMENT' ).
    IF le_stpo IS INITIAL.
      le_stpo = ln_stpo->get_element( ).
    ENDIF.

  ELSEIF ie_le_stpo IS NOT INITIAL.

    le_stpo = ie_le_stpo.

  ELSE.

    le_stpo = ln_stpo->get_element( ).

  ENDIF.

*  ln_stpo->set_lead_selection( element = le_stpo ).

  datub = '19900101'.
  datuv = '99991231'.

  IF le_stpo IS INITIAL.

    ln_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

  ELSE.

    le_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

    le_stpo->get_index( RECEIVING my_index = lv_tabix ).

  ENDIF.

  IF ls_assi_plant-werks IS NOT INITIAL.
    MOVE ls_assi_plant-werks TO ls_mast-werks.
  ENDIF.

  "Added by Abhi on 6/Nov/15.
  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = ls_stpo-idnrk
    IMPORTING
      output = ls_stpo-idnrk.

  "Added by Abhi on 16/Nov/15.
  IF ls_stpo-idnrk IS NOT INITIAL.
    DATA: lv_matnr_del TYPE matnr,
          lv_del_str   TYPE string.


    SELECT SINGLE matnr  " added by gokul
      FROM marc
      INTO lv_matnr_del
      WHERE matnr = ls_stpo-idnrk
        AND werks = ls_mast-werks.


    IF sy-subrc NE 0.

      CONCATENATE 'The material'
                   ls_stpo-idnrk
                   'does not exist in plant' ls_mast-werks
                   INTO lv_rec_mess
                   SEPARATED BY space.


      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = lv_rec_mess.
**          element        = le_stpo
**          attribute_name = 'IDNRK'.

      wd_this->gv_error_item = 'X'.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.



    ENDIF.

    wd_this->validate_recursive(    " added by gokul - test 19.may.2016
      EXPORTING
        iv_idnrk = ls_stpo-idnrk
      IMPORTING
        ev_err = lv_rec_err ).

    IF lv_rec_err IS NOT INITIAL.
      CLEAR lv_rec_mess.

      CONCATENATE 'BOM is Recursive for component'
                  ls_stpo-idnrk INTO lv_rec_mess
                  SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_rec_mess
          element        = le_stpo
          attribute_name = 'IDNRK'.

      wd_this->gv_error_item = 'X'.

      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ENDIF.
    LOOP AT lt_stpo INTO DATA(ls_stpo3) WHERE postp IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpo3-idnrk
        IMPORTING
          output = ls_stpo3-idnrk.

      MODIFY lt_stpo FROM ls_stpo3 TRANSPORTING idnrk.

    ENDLOOP.

    IF lv_tabix GE 1.
      DELETE lt_stpo INDEX lv_tabix.
    ENDIF.

    READ TABLE lt_stpo INTO DATA(ls_stpo1) WITH KEY idnrk = ls_stpo-idnrk.
    IF sy-subrc EQ 0 AND ls_stpo1-idnrk IS NOT INITIAL.

**      CONCATENATE 'Component' ls_stpo-idnrk 'already exist'
**            INTO DATA(lv_msg) SEPARATED BY space.
**
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = lv_msg
**          element        = le_stpo
**          attribute_name = 'IDNRK'.
**
**      wd_this->gv_error_item = 'X'.
**      CLEAR :wd_this->gv_flag.
**      CLEAR: gv_flag1.

**
    ENDIF.

    CLEAR lv_matnr_del.

    SELECT SINGLE matnr
      FROM mara
      INTO lv_matnr_del
      WHERE matnr = ls_stpo-idnrk
      AND lvorm = 'X'.

    IF sy-subrc NE 0.

      SELECT SINGLE matnr
        FROM marc
        INTO lv_matnr_del
        WHERE matnr = ls_stpo-idnrk
        AND werks   = ls_mast-werks
        AND lvorm = 'X'.

    ENDIF.

    IF sy-subrc EQ 0.

      CONCATENATE 'Material'
                  ls_stpo-idnrk
                  'has been marked for deletion'
                  INTO lv_del_str SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_del_str "'This Material is marked for deletion'"lv_text1'"'Material selected not maintained for the plant'
          element        = le_stpo
          attribute_name = 'IDNRK'.

      wd_this->gv_error_item = 'X'.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ENDIF.
  ELSE.

    le_stpo->set_attribute(
      name =  `KTEXT`
      value = ''  ).

  ENDIF.
  "ENd.
***
***  IF ls_stpo-idnrk IS NOT  INITIAL.
***
***    SELECT SINGLE beskz ,
***           sobsl FROM marc
***                 INTO ( @DATA(lv_beskz) , @DATA(lv_sobsl) )
***                 WHERE werks = @ls_mast-werks
***                 AND   matnr = @ls_stpo-idnrk.
***
***    IF lv_beskz EQ 'F' AND lv_sobsl IS INITIAL.
***
***      CLEAR lv_msg.
***
***      CONCATENATE 'Material' ls_stpo-idnrk
***                   'Procurement type `F` But Special Procurement is empty'
***                   INTO lv_msg SEPARATED BY space.
***                   INTO lv_msg SEPARATED BY space.
***
***      CALL METHOD lo_message_manager->report_attribute_error_message
***        EXPORTING
***          message_text   = lv_msg
***          element        = le_stpo
***          attribute_name = 'IDNRK'.
***
***      wd_this->gv_error_item = 'X'.
***      CLEAR :wd_this->gv_flag.
***      CLEAR: gv_flag1.
***
***
***
***    ENDIF.
***  ENDIF.
***********Added by veera for Conversion

  IF ls_stpo-idnrk IS NOT INITIAL AND ls_stpo-meins IS NOT INITIAL.

    DATA : lv_erfmg  TYPE f,
           lv_matnr3 TYPE mara-matnr,
           lv_yx     TYPE xfeld  VALUE 'X',
           lv_erfme  TYPE mara-meins,
           lv_meins3 TYPE mara-meins,
           lv_menge3 TYPE ekpo-menge.


    SELECT SINGLE meins
      FROM mara
      INTO lv_meins3
      WHERE matnr = ls_stpo-idnrk.

    IF sy-subrc EQ 0.

      lv_matnr3 = ls_stpo-idnrk.
      lv_erfme = ls_stpo-meins.

      CALL FUNCTION 'CONVERSION_EXIT_CUNIT_INPUT'
        EXPORTING
          input          = lv_erfme
        IMPORTING
          output         = lv_erfme
        EXCEPTIONS
          unit_not_found = 1
          OTHERS         = 2.

      CALL FUNCTION 'MD_CONVERT_MATERIAL_UNIT'
        EXPORTING
          i_matnr              = lv_matnr3
          i_in_me              = lv_meins3
          i_out_me             = lv_erfme
          i_menge              = '1.000'
        IMPORTING
          e_menge              = lv_menge3
        EXCEPTIONS
          error_in_application = 1
          error                = 2
          OTHERS               = 3.
      IF sy-subrc NE 0.
        CONCATENATE 'Unit of Measure' lv_erfme 'not supported for material '
        ls_stpo-idnrk INTO DATA(lv_meins_str) SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_meins_str
            element        = le_stpo
            attribute_name = 'MEINS'.

        wd_this->gv_error_item = 'X'.
        CLEAR :wd_this->gv_flag.
        CLEAR: gv_flag1.
      ENDIF.
    ENDIF.

  ENDIF.
  "ENd.

  IF ls_stpo-idnrk IS NOT INITIAL AND
     ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE schgt FROM marc
                        INTO @DATA(lv_schgt)
                        WHERE werks = @ls_mast-werks
                        AND   matnr = @ls_stpo-idnrk
                        AND   schgt EQ 'X'.
    IF sy-subrc EQ 0.

      CONCATENATE 'Material' ls_stpo-idnrk
                  'is marked as bulk material'
                  INTO DATA(lv_message) SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_message
          element        = le_stpo
          attribute_name = 'IDNRK'.

      wd_this->gv_error_item = 'X'.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ENDIF.

  ENDIF.

  IF ls_stpo-idnrk IS NOT INITIAL AND
     ls_stpo-meins IS NOT INITIAL AND
     ls_stpo-menge IS NOT INITIAL AND
     lv_app NE 'BX'.

****    SELECT SINGLE stlnr,
****        stlal
****         FROM mast
****         INTO ( @DATA(lv_stlnr) ,@DATA(lv_stlal) )
****        WHERE matnr = @ls_mast-matnr
****          AND werks = @ls_mast-werks
****          AND stlan = @ls_mast-stlan.
****
****    IF lv_stlnr IS NOT INITIAL AND
****       lv_stlal IS NOT INITIAL.
****
****      SELECT * FROM stpo
****               INTO TABLE @DATA(lt_stpo1)
****               WHERE stlnr = @lv_stlnr
****               AND   idnrk = @ls_stpo-idnrk
****               AND   meins = @ls_stpo-meins
****               AND   menge = @ls_stpo-menge
****               AND   lgort = @ls_stpo-lgort.
****
****      SELECT * FROM /inowits/mb_stpo
****               INTO TABLE @DATA(lt_stpo2)
****               WHERE idnrk = @ls_stpo-idnrk
****               AND   meins = @ls_stpo-meins
****               AND   menge = @ls_stpo-menge
****               AND   lgort = @ls_stpo-lgort.
****
****      IF lt_stpo2 IS NOT INITIAL.
****        SELECT * FROM /inowits/m_trans
****                 INTO TABLE @DATA(lt_trans)
****                 FOR ALL ENTRIES IN @lt_stpo2
****                 WHERE ( status NE '05' AND status NE '03')
****                 AND transid EQ @lt_stpo2-transid.
****      ENDIF.
****      DELETE lt_trans WHERE transid = gv_transid.
****
****      IF lt_stpo1 IS NOT INITIAL OR lt_trans   IS NOT INITIAL.
****
****        LOOP AT lt_stpo1 INTO DATA(ls_stpo2).
****
****          MOVE-CORRESPONDING ls_stpo2 TO ls_duplicate.
****          IF ls_duplicate-datub IS INITIAL.
****            ls_duplicate-datub = '99991231'.
****          ENDIF.
****          APPEND ls_duplicate TO lt_duplicate.
****          CLEAR ls_duplicate.
****
****        ENDLOOP.
****        LOOP AT lt_trans INTO DATA(ls_trans).
****          READ TABLE lt_stpo2 INTO DATA(ls_stpo4) WITH KEY transid = ls_trans-transid.
****          IF sy-subrc EQ 0.
****            MOVE-CORRESPONDING ls_stpo4 TO ls_duplicate.
****            IF ls_duplicate-datub IS INITIAL.
****              ls_duplicate-datub = '99991231'.
****            ENDIF.
****            APPEND ls_duplicate TO lt_duplicate.
****            CLEAR ls_duplicate.
****          ENDIF.
****        ENDLOOP.

*****    SELECT SINGLE stlnr,
*****                  stlal
*****             FROM mast
*****             INTO ( @DATA(lv_stlnr) ,@DATA(lv_stlal) )
*****              WHERE matnr = @ls_mast-matnr
*****              AND werks = @ls_mast-werks
*****              AND stlan = @ls_mast-stlan.
    SELECT * FROM mast
             INTO TABLE @DATA(lt_mast1)
             WHERE matnr = @ls_mast-matnr
             AND werks = @ls_mast-werks
             AND stlan = @ls_mast-stlan.


    CALL FUNCTION 'CONVERT_DATE_TO_EXTERNAL'
      EXPORTING
        date_internal            = sy-datum
      IMPORTING
        date_external            = lv_from
      EXCEPTIONS
        date_internal_is_invalid = 1
        OTHERS                   = 2.
    MOVE lv_from TO lv_to.

    IF sy-subrc EQ 0.

      LOOP AT lt_mast1 INTO DATA(ls_mast1).

        lv_matnr1 = ls_mast1-matnr.
        lv_werks1 = ls_mast1-werks.
        lv_stlan1 = ls_mast1-stlan.
        lv_stlal1 = ls_mast1-stlal.

        CALL FUNCTION 'CSAP_MAT_BOM_ITEM_SELECT'
          EXPORTING
            material    = lv_matnr1
            plant       = lv_werks1
            bom_usage   = lv_stlan1
            alternative = lv_stlal1
            valid_from  = lv_from
            valid_to    = lv_to
          TABLES
            t_stpo      = lt_stpo_fm
          EXCEPTIONS
            error       = 1
            OTHERS      = 2.
        IF sy-subrc <> 0.
* Implement suitable error handling here
        ENDIF.

        LOOP AT lt_stpo_fm INTO ls_stpo_fm.

          CALL FUNCTION 'CONVERT_DATE_TO_INTERNAL'
            EXPORTING
              date_external            = ls_stpo_fm-valid_from
            IMPORTING
              date_internal            = ls_stpo_1-datuv
            EXCEPTIONS
              date_external_is_invalid = 1
              OTHERS                   = 2.

          CALL FUNCTION 'CONVERT_DATE_TO_INTERNAL'
            EXPORTING
              date_external            = ls_stpo_fm-valid_to
            IMPORTING
              date_internal            = ls_stpo_1-datub
            EXCEPTIONS
              date_external_is_invalid = 1
              OTHERS                   = 2.

          MOVE ls_stpo_fm-component   TO ls_stpo_1-idnrk.
*          MOVE ls_stpo_fm-comp_qty    TO ls_stpo_1-menge.          "Commented by Mahendra on 17.07.2017
          MOVE ls_stpo_fm-comp_unit   TO ls_stpo_1-meins.
          MOVE ls_stpo_fm-issue_loc   TO ls_stpo_1-lgort.

          APPEND ls_stpo_1 TO lt_stpo_1.
          CLEAR ls_stpo_1.

        ENDLOOP.

        APPEND LINES OF lt_stpo_t   TO lt_stpo_2.
        APPEND LINES OF lt_stpo_1 TO lt_stpo_2.

        LOOP AT lt_stpo_2 INTO ls_stpo2.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = ls_stpo1-idnrk
            IMPORTING
              output = ls_stpo1-idnrk.

          MODIFY lt_stpo_2 FROM ls_stpo2 TRANSPORTING idnrk.
          CLEAR ls_stpo2.
        ENDLOOP.

        SORT lt_stpo_2 ASCENDING BY idnrk menge meins lgort.
        DELETE ADJACENT DUPLICATES FROM lt_stpo_2 COMPARING idnrk menge meins lgort.

        DESCRIBE TABLE lt_stpo_2 LINES DATA(lv_count).
        DESCRIBE TABLE lt_stpo_t   LINES DATA(lv_count1).

        CLEAR ls_stpo2.
        IF lv_count EQ lv_count1.

          LOOP AT lt_stpo_1 INTO ls_stpo_1.

            MOVE-CORRESPONDING ls_stpo_1 TO ls_duplicate.
            MOVE ls_mast1-stlal TO ls_duplicate-stlal.

            IF ls_duplicate-datub IS INITIAL.
              ls_duplicate-datub = '99991231'.
            ENDIF.
            APPEND ls_duplicate TO lt_duplicate.
            CLEAR ls_duplicate.

          ENDLOOP.

        ENDIF.

        CLEAR lv_matnr1.
        CLEAR lv_werks1.
        CLEAR lv_stlal1.
        CLEAR lv_stlan1.

        CLEAR lt_stpo_1.
        CLEAR lt_stpo_fm.
        CLEAR lt_stpo_2.

      ENDLOOP.
***
***      SELECT * FROM stpo
***               INTO TABLE @DATA(lt_stpo1)
***               WHERE stlnr = @lv_stlnr
***               AND   idnrk = @ls_stpo-idnrk
***               AND   meins = @ls_stpo-meins
***               AND   menge = @ls_stpo-menge
***               AND   lgort = @ls_stpo-lgort.
***
***      SELECT * FROM /inowits/mb_stpo
***               INTO TABLE @DATA(lt_stpo2)
***               WHERE idnrk = @ls_stpo-idnrk
***               AND   meins = @ls_stpo-meins
***               AND   menge = @ls_stpo-menge
***               AND   lgort = @ls_stpo-lgort.
***
***      IF lt_stpo2 IS NOT INITIAL.
***        SELECT * FROM /inowits/m_trans
***                 INTO TABLE @DATA(lt_trans)
***                 FOR ALL ENTRIES IN @lt_stpo2
***                 WHERE ( status NE '05' AND status NE '03')
***                 AND app_id = 'BC'
***                 AND transid EQ @lt_stpo2-transid.
***      ENDIF.
***      DELETE lt_trans WHERE transid = gv_transid.
***
***      IF lt_stpo1 IS NOT INITIAL OR lt_trans   IS NOT INITIAL.
***
***        LOOP AT lt_stpo1 INTO DATA(ls_stpo2).
***
***          MOVE-CORRESPONDING ls_stpo2 TO ls_duplicate.
***          IF ls_duplicate-datub IS INITIAL.
***            ls_duplicate-datub = '99991231'.
***          ENDIF.
***          APPEND ls_duplicate TO lt_duplicate.
***          CLEAR ls_duplicate.
***
***        ENDLOOP.
***        LOOP AT lt_trans INTO DATA(ls_trans).
***          READ TABLE lt_stpo2 INTO DATA(ls_stpo4) WITH KEY transid = ls_trans-transid.
***          IF sy-subrc EQ 0.
***            MOVE-CORRESPONDING ls_stpo4 TO ls_duplicate.
***            IF ls_duplicate-datub IS INITIAL.
***              ls_duplicate-datub = '99991231'.
***            ENDIF.
***            APPEND ls_duplicate TO lt_duplicate.
***            CLEAR ls_duplicate.
***          ENDIF.
***        ENDLOOP.
      IF lt_duplicate IS NOT INITIAL.

        lo_nd_duplicate->bind_table( new_items = lt_duplicate set_initial_elements = abap_true ).

        DATA lo_window_manager    TYPE REF TO if_wd_window_manager.
        DATA lo_api_component     TYPE REF TO if_wd_component.
        DATA lo_window            TYPE REF TO if_wd_window.
        DATA l_api                TYPE REF TO if_wd_view_controller.

        DATA lv_cnt       TYPE string.
        DATA lo_value     TYPE REF TO cl_salv_wd_config_table.
        DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
        DATA lr_table_setting       TYPE REF TO if_salv_wd_table_settings.

        DATA lo_cmp_usage           TYPE REF TO if_wd_component_usage.

        lo_cmp_usage =   wd_this->wd_cpuse_duplicate_alv( ).
        IF lo_cmp_usage->has_active_component( ) IS INITIAL.
          lo_cmp_usage->create_component( ).
        ENDIF.

        lo_interfacecontroller =   wd_this->wd_cpifc_duplicate_alv( ).

        lo_value = lo_interfacecontroller->get_model(
        ).

        lr_table_setting ?= lo_value.
        lo_value->if_salv_wd_table_settings~r_header->set_text( lv_text ).

        lo_api_component       = wd_this->wd_get_api( ).
        lo_window_manager      = lo_api_component->get_window_manager( ).

        lo_window              = lo_window_manager->create_window(
        window_name            = 'W_DUPLICATE'
        title                  = 'Duplicate Check'
        close_in_any_case      = abap_false           "vikram
        message_display_mode   = if_wd_window=>co_msg_display_mode_selected
        button_kind            = if_wd_window=>co_buttons_ok
        message_type           = if_wd_window=>co_msg_type_none
        default_button         = if_wd_window=>co_button_ok
              ).
        "End.
        IF lo_window IS NOT INITIAL.
          lo_window->close( ).
        ENDIF.
        lo_window->open( ).
        wd_this->gv_error_item = 'X'.
        CLEAR :wd_this->gv_flag.
        CLEAR: gv_flag1.


      ENDIF.
    ENDIF.

  ENDIF.

  IF ls_stpo-idnrk IS NOT INITIAL AND
     ls_mast-werks IS NOT INITIAL.

    SELECT SINGLE mmsta FROM marc
                        INTO @DATA(lv_mmsta)
                        WHERE werks = @ls_mast-werks
                        AND   matnr = @ls_stpo-idnrk
                        AND   mmsta = 'BL'.
    IF sy-subrc EQ 0.
      CONCATENATE 'For Material' ls_stpo-idnrk
                   'material status BL (Block for All Transations) does not allow BOM maintenance'
                   INTO lv_message SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_message
          element        = le_stpo
          attribute_name = 'IDNRK'.

      wd_this->gv_error_item = 'X'.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ENDIF.
  ENDIF.

  IF ls_stpo-idnrk IS NOT INITIAL.

    IF ls_stpo-lgort IS INITIAL.

***      CALL METHOD lo_message_manager->report_attribute_error_message
***        EXPORTING
***          message_text   = 'Please enter production storage location'
***          element        = le_stpo
***          attribute_name = 'LGORT'.
***
***      wd_this->gv_error_item = 'X'.
***      CLEAR :wd_this->gv_flag.
***      CLEAR: gv_flag1.
***

    ELSE.
      "---------------------Commented by Mahendra on 14.07.2017
*      SELECT SINGLE beskz ,
*                    sobsl FROM marc
*                          INTO ( @DATA(lv_beskz) , @DATA(lv_sobsl) )
*                          WHERE matnr = @ls_mast-matnr
*                          AND   werks = @ls_mast-werks.
*
*      SELECT SINGLE lgort FROM /inowits/plnt_sl
*                     INTO @DATA(lv_lgort)
*                     WHERE werks = @ls_mast-werks
*                     AND   beskz = @lv_beskz
*                     AND   sobsl = @lv_sobsl
*                     AND   lgort = @ls_stpo-lgort.
      "---------------------Ends Mahendra
**      SELECT SINGLE a~lgort FROM t001l AS a
**                    INNER JOIN mard AS b ON a~lgort EQ b~lgort
**                    INTO ls_stpo-lgort
**                    WHERE b~matnr = ls_stpo-idnrk
**                    AND b~werks = ls_mast-werks
**                    AND a~lgort = ls_stpo-lgort
**                    AND a~werks = ls_mast-werks.

***      SELECT SINGLE lgort FROM t001l
***                          INTO @DATA(lv_lgort)
***                          WHERE werks = @ls_mast-werks
***                          AND   lgort = @ls_stpo-lgort.


      "---------------------Commented by Mahendra on 14.07.2017
*      IF sy-subrc NE 0.
      "---------------------Ends Mahendra
***
***        SELECT SINGLE matnr
***          FROM /inowits/pnt_mat
***          INTO @DATA(lv_matnr1)
***           WHERE werks = @ls_mast-werks
***             AND matnr = @ls_stpo-idnrk
***             AND   lgort = @ls_stpo-lgort.
***        IF sy-subrc IS NOT INITIAL.

**        CONCATENATE 'Header material' ls_mast-matnr 'is raw material '
**                    'BOM can`t be created' INTO lv_msg SEPARATED BY space.


      "---------------------Commented by Mahendra on 14.07.2017
*        CONCATENATE 'This production storage location'  ls_stpo-lgort
*                    ' is not mapped for this material'
*                    ls_mast-matnr
*         ' in table /INOWITS/PLNT_SL'  INTO lv_msg SEPARATED BY space.
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = lv_msg "'Please enter valid production storage location.'
*            element        = le_stpo
*            attribute_name = 'LGORT'.
*
*        wd_this->gv_error_item = 'X'.
*        CLEAR :wd_this->gv_flag.
*        CLEAR: gv_flag1.
*
*      ENDIF.
      "---------------------Ends Mahendra
    ENDIF.

  ENDIF.

***  IF ls_stpo-idnrk IS NOT INITIAL AND
***     ls_stpo-lgort IS NOT INITIAL.
***
***    SELECT SINGLE lgort FROM /inowits/plnt_sl
***                   INTO @DATA(lv_lgort)
***                   WHERE werks = ls_mast-werks
***                   AND   lgort = ls_stpo-lgort.
***
***    SELECT SINGLE beskz ,
***                  sobsl FROM marc
***                        INTO ( @DATA(lv_beskz) , @DATA(lv_sobsl) )
***                        WHERE werks = @ls_mast-werks
***                        AND   matnr  = @ls_stpo-idnrk.
***
***    IF lv_beskz EQ 'E' OR lv_beskz EQ 'X' .
***
***      IF ls_stpo-lgort+0(2) NE 'PR'.
***
***        CONCATENATE 'Material Procurement type is' lv_beskz
***                    'it will allow only which are start with PR*'
***                    INTO lv_msg SEPARATED BY space.
***
***        CALL METHOD lo_message_manager->report_attribute_error_message
***          EXPORTING
***            message_text   = lv_msg
***            element        = le_stpo
***            attribute_name = 'LGORT'.
***
***        wd_this->gv_error_item = 'X'.
***        CLEAR :wd_this->gv_flag.
***        CLEAR: gv_flag1.
***
***
***
***      ENDIF.
***    ELSEIF lv_beskz EQ 'F' AND lv_sobsl EQ '30'.
***      IF ls_stpo-lgort+0(2) NE 'PR' OR  ls_stpo-lgort+0(2) NE 'RM' .
***
***        CONCATENATE 'Material Procurement type is F and special procurement 30'
***                    'it will allow only which are start with PR* and RM*'
***                    INTO lv_msg SEPARATED BY space.
***
***        CALL METHOD lo_message_manager->report_attribute_error_message
***          EXPORTING
***            message_text   = lv_msg
***            element        = le_stpo
***            attribute_name = 'LGORT'.
***
***        wd_this->gv_error_item = 'X'.
***        CLEAR :wd_this->gv_flag.
***        CLEAR: gv_flag1.
***
***
***      ENDIF.
***    ENDIF.
***  ENDIF.

  IF ls_stpo-menge IS NOT INITIAL AND
     ls_stpo-meins IS NOT INITIAL.

    SELECT SINGLE menge FROM /inowits/uom_qty
                        INTO @DATA(lv_menge)
                        WHERE meins = @ls_stpo-meins.
    IF sy-subrc EQ 0.

      lv_menge1 = lv_menge.

      IF ls_stpo-menge GT lv_menge.

        CONCATENATE 'Maximum quantity for UOM' ls_stpo-meins
                    'is' lv_menge1
                    INTO DATA(lv_msg) SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_msg
            element        = le_stpo
            attribute_name = 'MENGE'.

        wd_this->gv_error_item = 'X'.
        CLEAR :wd_this->gv_flag.
        CLEAR: gv_flag1.


      ENDIF.

    ENDIF.

  ENDIF.

*  IF ls_stpo-menge IS NOT INITIAL AND
*     ls_stpo-menge LT 0.
*
*    SELECT SINGLE matnr FROM /inowits/pnt_mat
*                        INTO lv_matnr
*                        WHERE matnr = ls_stpo-idnrk
*                        AND   werks = ls_mast-werks
*                        AND   lgort = ls_stpo-lgort.
*    IF sy-subrc NE 0.
*
*      CONCATENATE 'Negative quantity is not allowed'
*                  'for this component' ls_stpo-idnrk
*                  ',plant' ls_mast-werks 'and Production Storage Location' ls_stpo-lgort
*                   INTO lv_msg SEPARATED BY space.
*
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = lv_msg
*          element        = le_stpo
*          attribute_name = 'MENGE'.
*
*    ENDIF.
*  ENDIF.
*

****  IF ls_stpo-idnrk IS NOT INITIAL AND ls_stpo-meins IS NOT INITIAL.
****    DATA: lv_meins_new TYPE meins,
****          lv_meins_str TYPE string.
****
****    SELECT SINGLE meins
****      FROM mara
****      INTO lv_meins_new
****      WHERE matnr = ls_stpo-idnrk
****      AND meins = ls_stpo-meins.
****
****    IF sy-subrc EQ 4.
****      CONCATENATE 'Unit of Measure' lv_meins_new 'not supported for material '
****      ls_stpo-idnrk INTO lv_meins_str SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_meins_str
****          element        = le_stpo
****          attribute_name = 'MEINS'.
****
****      wd_this->gv_error_item = 'X'.
****      CLEAR :wd_this->gv_flag.
****      CLEAR: gv_flag1.
****
****
****    ENDIF.
****  ENDIF.
****  "ENd.

  IF ls_stpo-postp = 'C' OR ls_stpo-postp = 'L'.
    DATA: lv_mtart_verp TYPE mtart.
    "Commented on 7/Jan/15.
*    SELECT SINGLE mtart
*      FROM mara
*      INTO lv_mtart_verp
*      WHERE matnr = ls_stpo-idnrk.
*    IF lv_mtart_verp = 'VERP'.
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = 'Material type VERP cannot be used with item category L'"lv_text1'"'Material selected not maintained for the plant'
*          element        = le_stpo
*          attribute_name = 'IDNRK'.
*
*      wd_this->gv_error_item = 'X'.
*      CLEAR :wd_this->gv_flag.
*      CLEAR: gv_flag1.
*
*
*    ENDIF.
    "ENd.
  ENDIF.
  "End
  "Added by Abhi on 20/Oct/15.
  IF ls_stpo-postp IS NOT INITIAL.
    DATA lv_postp_t TYPE postp.
    SELECT SINGLE postp
     FROM t418
      INTO lv_postp_t
      WHERE postp = ls_stpo-postp.

    IF sy-subrc EQ 4.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please provide the correct item category' "lv_text1'"'Material selected not maintained for the plant'
          element        = le_stpo
          attribute_name = 'POSTP'.

      wd_this->gv_error_item = 'X'.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ENDIF.
  ENDIF.

***  IF ls_stpo-idnrk IS NOT INITIAL.
***
***    IF ls_stpo-lgort IS INITIAL.
***
***      CALL METHOD lo_message_manager->report_attribute_error_message
***        EXPORTING
***          message_text   = 'Please enter production storage location'
***          element        = le_stpo
***          attribute_name = 'LGORT'.
***
***      wd_this->gv_error_item = 'X'.
***      CLEAR :wd_this->gv_flag.
***      CLEAR: gv_flag1.
***
***
***    ELSE.
***
***      SELECT SINGLE lgort FROM t001l
***                          INTO @DATA(lv_lgort)
***                          WHERE werks = @ls_mast-werks
***                          AND   lgort = @ls_stpo-lgort.
***      IF sy-subrc NE 0.
***
***        CALL METHOD lo_message_manager->report_attribute_error_message
***          EXPORTING
***            message_text   = 'Please enter valid production storage location'
***            element        = le_stpo
***            attribute_name = 'LGORT'.
***
***        wd_this->gv_error_item = 'X'.
***        CLEAR :wd_this->gv_flag.
***        CLEAR: gv_flag1.
***
***
***      ENDIF.
***
***    ENDIF.
***  ENDIF.

***************************************************************

  IF  ls_mast-werks IS  NOT INITIAL.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_stpo-idnrk
      IMPORTING
        output = ls_stpo-idnrk.

    "Added by Abhi on 2/Nov/15 for recursive validation.
*    IF ls_stpo-postp ne 'T' AND ls_stpo-postp ne 'D'
*      AND ls_stpo-rekrs IS INITIAL.
*      DATA lv_rec_err TYPE boolean.
*      wd_this->validate_recursive( EXPORTING iv_idnrk = ls_stpo-idnrk
*        IMPORTING ev_err = lv_rec_err ).
*      if lv_rec_err IS NOT INITIAL.
*            CALL METHOD lo_message_manager->report_attribute_error_message
*              EXPORTING
*                message_text   = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'
*                element        = le_stpo
*                attribute_name = 'IDNRK'.
*
*    ENDIF.
*    endif.
    "End

    "Added by Abhi on 15/Oct/15.
    IF ls_stpo-postp NE 'T' AND ls_stpo-idnrk IS NOT INITIAL.
      DATA: lv_matnr_t  TYPE matnr,
            lv_mstae    TYPE mstae, "Added on 15/Mar/16 to check Material Status
            lv_del_str1 TYPE string.
      SELECT SINGLE matnr mstae
        FROM mara
        INTO (lv_matnr_t,lv_mstae)
        WHERE matnr = ls_stpo-idnrk.

      IF sy-subrc EQ 4.
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Enter Valid Component' "lv_text1'"'Material selected not maintained for the plant'
            element        = le_stpo
            attribute_name = 'IDNRK'.

        wd_this->gv_error_item = 'X'.
        CLEAR :wd_this->gv_flag.
        CLEAR: gv_flag1.


      ENDIF.

      "Added on 15/Mar/16 for Block Validation.
      CASE lv_mstae.
        WHEN '02'.
          CONCATENATE 'For Material' ls_stpo-idnrk ',material status 02 Blocked for task list/BOM does not allow BOM maintenance'
          INTO lv_del_str1 SEPARATED BY space.
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_del_str1 "'This Material is marked for deletion'"lv_text1'"'Material selected not maintained for the plant'
              element        = le_stpo
              attribute_name = 'IDNRK'.

          wd_this->gv_error_item = 'X'.
          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.

        WHEN 'Z1'.
          CONCATENATE 'For Material' ls_stpo-idnrk ',material status Z1 Blocked for All does not allow BOM maintenance'
          INTO lv_del_str1 SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_del_str1 "'This Material is marked for deletion'"lv_text1'"'Material selected not maintained for the plant'
              element        = le_stpo
              attribute_name = 'IDNRK'.

          wd_this->gv_error_item = 'X'.
          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.
      ENDCASE.
      "End
    ENDIF.
    "End

    SELECT matnr werks"mast_werks
      FROM marc                                             "m_mat1b
      INTO TABLE lt_mat
     WHERE matnr EQ ls_stpo-idnrk.

    IF ls_stpo-idnrk IS NOT INITIAL.
      SELECT matnr werks
        FROM marc
      INTO TABLE lt_marc
     WHERE matnr EQ ls_stpo-idnrk
       AND werks EQ ls_mast-werks.

      "Added by Abhi on 6/Oct/15.
      IF sy-subrc EQ 4 AND lt_marc IS INITIAL.
        CONCATENATE 'Material : '
                      ls_stpo-idnrk
                      ' not maintained in plant : '
                      ls_mast-werks
            INTO lv_text1
            SEPARATED BY space.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text1 "'Material selected not maintained for the plant'
            element        = le_stpo
            attribute_name = 'IDNRK'.

        wd_this->gv_error_item = 'X'.
        CLEAR :wd_this->gv_flag.
        CLEAR: gv_flag1.



      ENDIF.
    ENDIF.

    "End of changes by Abhi

***    SELECT SINGLE exstl
***      FROM stzu
***      INTO lv_exstl
***    WHERE exstl = ls_mast-exstl. "Commented By Vishali

*    Added by Vishali on 26/12/2017.

    DATA lv_stlal TYPE stko-stlal.
    DATA ls_stzub TYPE stzub.
    DATA flg_multi_alt TYPE csdata-xfeld.
    DATA l_stzu_lock_user TYPE csdata-xfeld.
    DATA l_stzu_lock_syst TYPE csdata-xfeld.
    DATA l_uname TYPE sy-uname.

    CALL FUNCTION 'CS_BT_MASTB_READ'
      EXPORTING
        etrtyp          = 'A'
        ematnr          = ls_mast-matnr
*       estlal          = ls_mast-stlal
        estlan          = ls_mast-stlan
        ewerks          = ls_mast-werks
*       no_buffer       = kreuz
      IMPORTING
        astlal          = lv_stlal
        astzub          = ls_stzub
        flg_multi_alt   = flg_multi_alt
        stzu_lock_user  = l_stzu_lock_user      "note 638388
        stzu_lock_syst  = l_stzu_lock_syst      "note 638388
        stzu_lock_uname = l_uname               "note 638388
      EXCEPTIONS
        mast_nrfd       = 1
        stzu_nrfd       = 2
        stlal_found     = 3
        stlal_not_found = 4.

    IF ls_stzub-exstl NE ls_mast-exstl.

*    IF lv_exstl IS NOT INITIAL AND ls_mast-exstl IS NOT INITIAL.  "Commented By Vishali

      CONCATENATE 'BoM Group' ls_mast-exstl 'already exists.' INTO lv_text SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_text
          element        = le_mast
          attribute_name = 'EXSTL'.

      wd_this->gv_error_item = 'X'.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ENDIF.

*      ends


    IF lt_marc IS INITIAL
    OR lt_mat IS INITIAL.

      IF sy-subrc NE 0.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = ls_stpo-idnrk
          IMPORTING
            output = ls_stpo-idnrk.

        CLEAR : lv_text1.

        IF ls_stpo-idnrk IS NOT INITIAL.

          MOVE ls_mast-werks TO ls_stpo-pswrk.

          CONCATENATE 'Material : '
                      ls_stpo-idnrk
                      ' not maintained in plant : '
                      ls_mast-werks
            INTO lv_text1
            SEPARATED BY space.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_text1 "'Material selected not maintained for the plant'
              element        = le_stpo
              attribute_name = 'IDNRK'.

          wd_this->gv_error_item = 'X'.
          CLEAR :wd_this->gv_flag.
          CLEAR: gv_flag1.



        ENDIF.

      ENDIF.

    ENDIF.

  ENDIF.

  IF  ls_stpo-idnrk IS NOT INITIAL
  AND ls_stpo-postp IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the Item category'
        element        = le_stpo
        attribute_name = 'POSTP'.


    CLEAR :wd_this->gv_flag.
    CLEAR: gv_flag1.



  ENDIF.

***  IF ls_stpo-postp EQ 'C'
***  OR ls_stpo-postp EQ 'L'.
  IF ls_stpo-idnrk IS NOT INITIAL.

***    IF   ls_stpo-postp IS NOT INITIAL
***     AND ls_stpo-idnrk IS INITIAL.

****************************Commented by veera
* report message
***      CALL METHOD lo_message_manager->report_attribute_error_message
***        EXPORTING
***          message_text   = 'Material is a required entry for item category C and L'
***          element        = le_stpo
***          attribute_name = 'IDNRK'.
***
***
***      CLEAR :wd_this->gv_flag.
***      CLEAR: gv_flag1.
***
***

    IF ls_stpo-postp IS NOT INITIAL
       AND ls_stpo-idnrk IS NOT INITIAL
       AND ls_stpo-menge IS INITIAL.

      IF le_stpo IS NOT INITIAL.

        SELECT SINGLE matnr
          FROM mast
          INTO lv_assembly
         WHERE matnr = ls_stpo-idnrk.

        IF ls_stpo-idnrk = lv_assembly.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'STLKZ'
              value = 'X' ).

        ELSE.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'STLKZ'
              value = ' ' ).

        ENDIF.
*        * report message
**        CALL METHOD lo_message_manager->report_attribute_error_message
**          EXPORTING
**            message_text   = 'Please Fill the Quantity'
**            element        = le_stpo
**            attribute_name = 'MENGE'.
**
        IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Fixed quantity not supported for alternative items'
              element        = le_stpo
              attribute_name = 'ALPGR'.
          wd_this->gv_err_item = 'X'.  "added by vishali

          wd_this->item_visibility( ).


        ENDIF.

        IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Item can be either co-product or alternative item'
              element        = le_stpo
              attribute_name = 'ALPGR'.
          wd_this->gv_err_item = 'X'.  "added by vishali



        ENDIF.

        IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Bulk material not allowed for items relevant to costing'
              element        = le_stpo
              attribute_name = 'SCHGT'.
          wd_this->gv_err_item = 'X'.  "added by vishali



        ENDIF.

*     Added by vishali on 27/12/2017
        IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-lgort IS NOT INITIAL. "added by vishali

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Storage location not supported for bulk material'
              element        = le_stpo
              attribute_name = 'LGORT'.
          wd_this->gv_err_item = 'X'.



        ENDIF.

        IF ls_stpo-netau IS INITIAL AND ls_stpo-avoau IS NOT INITIAL.  "added by vishali

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Operation scrap can only be maintained in connection with net indicator'
              element        = le_stpo
              attribute_name = 'AVOAU'.
          wd_this->gv_err_item = 'X'.



        ENDIF.

***     Added by vishali on 27/12/2017
**
**        CALL FUNCTION 'ADSUB_EVALUATE_T417'
**          IMPORTING
**            ev_beikz_f        = lv_beikz_f
**          EXCEPTIONS
**            beikz_f_not_found = 3.
**
**        lv_subrc = sy-subrc.
**
**        IF ls_stpo-beikz IS NOT INITIAL.
**          IF ls_stpo-sanin IS INITIAL.
**            IF lv_subrc = 0 AND
**               ls_stpo-beikz = lv_beikz_f.
**              CALL METHOD lo_message_manager->report_attribute_error_message
**                EXPORTING
**                  message_text   = 'Material provision indicator cannot be used'
**                  element        = le_stpo
**                  attribute_name = 'BEIKZ'.
**              wd_this->gv_err_item = 'X'.
**
**            ENDIF.
**          ENDIF.
**        ENDIF.

        IF ls_stpo-netau IS INITIAL AND ls_stpo-avoau IS NOT INITIAL.  "added by vishali

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Operation scrap can only be maintained in connection with net indicator'
              element        = le_stpo
              attribute_name = 'AVOAU'.
          wd_this->gv_err_item = 'X'.



        ENDIF.

*        ends

        IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.

          SELECT SINGLE meins
            FROM mara
            INTO lv_meins
           WHERE matnr EQ ls_stpo-idnrk.

          IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.

            le_stpo->set_attribute(
              EXPORTING
                name  = 'MEINS'
                value = lv_meins ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DATUV'
                value = sy-datum ).

            le_stpo->set_attribute(
              EXPORTING
                name  = 'DATUB'
                value = '99991231' ).

          ENDIF.
          "Added by Abhi on 2/Nov/15 for rec validation on enter.
          IF ls_stpo-postp NE 'T' AND ls_stpo-postp NE 'D'
            AND ls_stpo-rekrs IS INITIAL.

            wd_this->validate_recursive( EXPORTING iv_idnrk = ls_stpo-idnrk
              IMPORTING ev_err = lv_rec_err ).
            IF lv_rec_err IS NOT INITIAL.
              CONCATENATE 'BOM is Recursive for component' ls_stpo-idnrk INTO lv_rec_mess
              SEPARATED BY space.
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_rec_mess
                  element        = le_stpo
                  attribute_name = 'IDNRK'.
              "End

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
                  element        = le_stpo
                  attribute_name = 'REKRS'.

              CLEAR :wd_this->gv_flag.
              CLEAR: gv_flag1.


            ENDIF.
          ENDIF.
          "End

          IF ls_stpo-idnrk = ls_mast-matnr.

* report message
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'
                element        = le_stpo
                attribute_name = 'IDNRK'.

            CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
              EXPORTING
                material         = ls_stpo-idnrk
              TABLES
                t_bom_header     = t_bom_header
                t_bom_header_rev = t_bom_header_rev
              EXCEPTIONS
                error            = 1
                OTHERS           = 2.
            IF sy-subrc <> 0.
* Implement suitable error handling here
            ENDIF.

            IF t_bom_header IS INITIAL.

              MOVE 'X' TO wd_this->gv_flag.
*              MOVE 'X' TO gv_flag1.
            ELSE.

              IF ls_stpo-rekrs IS NOT INITIAL.

                MOVE 'X' TO wd_this->gv_flag.
**                MOVE 'X' TO gv_flag1.

              ELSE.
                "Added by Abhi on 20/Oct/15.
                CALL METHOD lo_message_manager->report_attribute_error_message
                  EXPORTING
                    message_text   = 'BOM is Recursive'
                    element        = le_stpo
                    attribute_name = 'IDNRK'.
                "End

                CALL METHOD lo_message_manager->report_attribute_error_message
                  EXPORTING
                    message_text   = 'Please click the check box Rec. allowed in the Item Details'
                    element        = le_stpo
                    attribute_name = 'REKRS'.

                CLEAR :wd_this->gv_flag.
                CLEAR: gv_flag1.


              ENDIF.

            ENDIF.


          ENDIF.


        ELSE.
          lo_api_controller ?= wd_this->wd_get_api( ).

          CALL METHOD lo_api_controller->get_message_manager
            RECEIVING
              message_manager = lo_message_manager.

* report message
          CALL METHOD lo_message_manager->report_error_message
            EXPORTING
              message_text = 'Please fill the Quantity'.

          IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Fixed quantity not supported for alternative items'
                element        = le_stpo
                attribute_name = 'ALPGR'.
            wd_this->gv_err_item = 'X'.  "added by vishali

            wd_this->item_visibility( ).


          ENDIF.

          IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Item can be either co-product or alternative item'
                element        = le_stpo
                attribute_name = 'ALPGR'.
            wd_this->gv_err_item = 'X'.  "added by vishali



          ENDIF.

          IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Bulk material not allowed for items relevant to costing'
                element        = le_stpo
                attribute_name = 'SCHGT'.
            wd_this->gv_err_item = 'X'.  "added by vishali



          ENDIF.

*     Added by vishali on 27/12/2017
          IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-lgort IS NOT INITIAL. "added by vishali

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Storage location not supported for bulk material'
                element        = le_stpo
                attribute_name = 'LGORT'.
            wd_this->gv_err_item = 'X'.



          ENDIF.

          IF ls_stpo-netau IS INITIAL AND ls_stpo-avoau IS NOT INITIAL.  "added by vishali

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Operation scrap can only be maintained in connection with net indicator'
                element        = le_stpo
                attribute_name = 'AVOAU'.
            wd_this->gv_err_item = 'X'.



          ENDIF.

*     Added by vishali on 27/12/2017


**          CALL FUNCTION 'ADSUB_EVALUATE_T417'
**            IMPORTING
**              ev_beikz_f        = lv_beikz_f
**            EXCEPTIONS
**              beikz_f_not_found = 3.
**
          lv_subrc = sy-subrc.

**          IF ls_stpo-beikz IS NOT INITIAL.
**            IF ls_stpo-sanin IS INITIAL.
**              IF lv_subrc = 0 AND
**                 ls_stpo-beikz = lv_beikz_f.
**                CALL METHOD lo_message_manager->report_attribute_error_message
**                  EXPORTING
**                    message_text   = 'Material provision indicator cannot be used'
**                    element        = le_stpo
**                    attribute_name = 'BEIKZ'.
**                wd_this->gv_err_item = 'X'.
**
**              ENDIF.
**            ENDIF.
**          ENDIF.
**
**          IF ls_stpo-netau IS INITIAL AND ls_stpo-avoau IS NOT INITIAL.  "added by vishali
**
**            CALL METHOD lo_message_manager->report_attribute_error_message
**              EXPORTING
**                message_text   = 'Operation scrap can only be maintained in connection with net indicator'
**                element        = le_stpo
**                attribute_name = 'AVOAU'.
**            wd_this->gv_err_item = 'X'.
**
**
**
**          ENDIF.
**
***        ends
**

          IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.


            SELECT SINGLE meins
              FROM mara
              INTO lv_meins
             WHERE matnr EQ ls_stpo-idnrk.

            IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'MEINS'
                  value = lv_meins ).

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'DATUV'
                  value = sy-datum ).

              le_stpo->set_attribute(
                EXPORTING
                  name  = 'DATUB'
                  value = '99991231' ).

            ENDIF.

            IF ls_stpo-idnrk = ls_mast-matnr.

              lo_api_controller ?= wd_this->wd_get_api( ).

              CALL METHOD lo_api_controller->get_message_manager
                RECEIVING
                  message_manager = lo_message_manager.

* report message
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'.

              CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
                EXPORTING
                  material         = ls_stpo-idnrk
                TABLES
                  t_bom_header     = t_bom_header
                  t_bom_header_rev = t_bom_header_rev
                EXCEPTIONS
                  error            = 1
                  OTHERS           = 2.
              IF sy-subrc <> 0.
* Implement suitable error handling here
              ENDIF.

              IF t_bom_header IS INITIAL.

                MOVE 'X' TO wd_this->gv_flag.
*                MOVE 'X' TO gv_flag1.
              ELSE.

                IF ls_stpo-rekrs IS NOT INITIAL.

                  MOVE 'X' TO wd_this->gv_flag.
*                  MOVE 'X' TO gv_flag1.

                ELSE.

                  CLEAR :wd_this->gv_flag.
                  CLEAR: gv_flag1.


                ENDIF.

              ENDIF.

            ENDIF.



          ENDIF.
        ENDIF.
      ENDIF.
*
    ELSEIF ls_stpo-postp IS NOT INITIAL
     AND ls_stpo-idnrk IS NOT INITIAL
     AND ls_stpo-menge IS NOT INITIAL.

*      wd_this->step_validation(  ).

      le_stpo_in->get_static_attributes(
         IMPORTING
           static_attributes = ls_stpo_in ).

      wd_this->item_visibility( ).

      SELECT SINGLE matnr
        FROM mast
        INTO lv_assembly
       WHERE matnr = ls_stpo-idnrk.

      IF ls_stpo-idnrk = lv_assembly.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKZ'
            value = 'X' ).

      ELSE.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKZ'
            value = ' ' ).

      ENDIF.

      IF lv_meins IS INITIAL AND ls_stpo-meins IS INITIAL.

        SELECT SINGLE meins
            FROM mara
            INTO lv_meins
           WHERE matnr EQ ls_stpo-idnrk.

        IF lv_meins IS NOT INITIAL OR ls_stpo_in-rekrs IS INITIAL.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MEINS'
              value = lv_meins ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUV'
              value = sy-datum ).

          le_stpo->set_attribute(
            EXPORTING
              name  = 'DATUB'
              value = '99991231' ).

        ENDIF.
      ENDIF.

*      IF ls_stpo-rekrs IS INITIAL AND ls_stpo-idnrk = ls_mast-matnr. "Abhi 2/Nov/15.
      IF ls_stpo-rekrs IS INITIAL. "AND ls_stpo-idnrk = ls_mast-matnr.
        IF ls_stpo-postp NE 'D' AND ls_stpo-postp NE 'T'.


          wd_this->validate_recursive( EXPORTING iv_idnrk = ls_stpo-idnrk
            IMPORTING ev_err = lv_rec_err ).

          IF lv_rec_err IS NOT INITIAL OR ( ls_stpo-idnrk = ls_mast-matnr ).

            lo_api_controller ?= wd_this->wd_get_api( ).

            CALL METHOD lo_api_controller->get_message_manager
              RECEIVING
                message_manager = lo_message_manager.

            IF le_stpo IS NOT INITIAL.
              "Added by Abhi on 20/Oct/15.
              CONCATENATE 'BOM is Recursive for component' ls_stpo-idnrk INTO lv_rec_mess
              SEPARATED BY space.
              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_rec_mess
                  element        = le_stpo
                  attribute_name = 'IDNRK'.
              "ENd.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
                  element        = le_stpo
                  attribute_name = 'REKRS'.

            ENDIF.
            CLEAR : wd_this->gv_flag.
            CLEAR : gv_flag1.


          ENDIF. "Added on 11/Nov/15
        ENDIF. "Added on 11/Nov/15

*      ELSEIF ls_stpo-idnrk NE ls_mast-matnr AND ls_stpo-postp = 'L' OR ls_stpo-postp = 'C'.
*
*        CALL FUNCTION 'CSEP_MAT_BOM_SELECT_WHERE_USED'
*          EXPORTING
*            material         = ls_stpo-idnrk
*          TABLES
*            t_bom_header     = t_bom_header
*            t_bom_header_rev = t_bom_header_rev
*          EXCEPTIONS
*            error            = 1
*            OTHERS           = 2.
*        IF sy-subrc <> 0.
** Implement suitable error handling here
*        ENDIF.
*
*        IF t_bom_header IS INITIAL.
*
*          MOVE 'X' TO wd_this->gv_flag.
*          MOVE 'X' TO gv_flag1.
*
*        ELSE.
*          IF ls_stpo-rekrs IS NOT INITIAL.
*
*            MOVE 'X' TO wd_this->gv_flag.
*            MOVE 'X' TO gv_flag1.
*
*          ELSE.
*
*            IF le_stpo IS INITIAL.
** report message
*              CALL METHOD lo_message_manager->report_error_message
*                EXPORTING
*                  message_text = 'Please click the check box Rec. allowed in the Item Details'.
*
*            ELSE.
*              CALL METHOD lo_message_manager->report_attribute_error_message
*                EXPORTING
*                  message_text   = 'Please click the check box Rec. allowed in the Item Details'
*                  element        = le_stpo
*                  attribute_name = 'REKRS'.
*
*            ENDIF.
*
*            CLEAR : wd_this->gv_flag.
*            CLEAR : gv_flag1.
*
*
*
*          ENDIF.
*
*        ENDIF.

      ELSE.
        MOVE 'X' TO wd_this->gv_flag.
**        MOVE 'X' TO gv_flag1.

      ENDIF.
      IF ls_stpo-kzkup IS NOT INITIAL.

        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
          INTO lv_text SEPARATED BY space.

        IF le_stpo IS INITIAL.
*          report message
          CALL METHOD lo_message_manager->report_error_message
            EXPORTING
              message_text = lv_text.

        ELSE.
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_text
              element        = le_stpo
              attribute_name = 'KZKUP'.

        ENDIF.

        wd_this->gv_err_item = 'X'.  "added by vishali

        CLEAR : wd_this->gv_flag.
        CLEAR : gv_flag1.



      ELSE.

        MOVE 'X' TO wd_this->gv_flag.
**        MOVE 'X' TO gv_flag1.

      ENDIF.

      IF ls_stpo-fmeng IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Fixed quantity not supported for alternative items'
            element        = le_stpo
            attribute_name = 'ALPGR'.
        wd_this->gv_err_item = 'X'.  "added by vishali

        wd_this->item_visibility( ).


      ENDIF.

      IF ls_stpo-kzkup IS NOT INITIAL AND ls_stpo-alpgr IS NOT INITIAL.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Item can be either co-product or alternative item'
            element        = le_stpo
            attribute_name = 'ALPGR'.
        wd_this->gv_err_item = 'X'.  "added by vishali



      ENDIF.

      IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-sanka IS NOT INITIAL.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Bulk material not allowed for items relevant to costing'
            element        = le_stpo
            attribute_name = 'SCHGT'.
        wd_this->gv_err_item = 'X'.  "added by vishali



      ENDIF.

*     Added by vishali on 27/12/2017
      IF ls_stpo-schgt IS NOT INITIAL AND ls_stpo-lgort IS NOT INITIAL. "added by vishali

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Storage location not supported for bulk material'
            element        = le_stpo
            attribute_name = 'LGORT'.
        wd_this->gv_err_item = 'X'.



      ENDIF.

      IF ls_stpo-netau IS INITIAL AND ls_stpo-avoau IS NOT INITIAL.  "added by vishali

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Operation scrap can only be maintained in connection with net indicator'
            element        = le_stpo
            attribute_name = 'AVOAU'.
        wd_this->gv_err_item = 'X'.



      ENDIF.

*     Added by vishali on 27/12/2017


*      CALL FUNCTION 'ADSUB_EVALUATE_T417'
*        IMPORTING
*          ev_beikz_f        = lv_beikz_f
*        EXCEPTIONS
*          beikz_f_not_found = 3.
*
*      lv_subrc = sy-subrc.
*
*      IF ls_stpo-beikz IS NOT INITIAL.
*        IF ls_stpo-sanin IS INITIAL.
*          IF lv_subrc = 0 AND
*             ls_stpo-beikz = lv_beikz_f.
*            CALL METHOD lo_message_manager->report_attribute_error_message
*              EXPORTING
*                message_text   = 'Material provision indicator cannot be used'
*                element        = le_stpo
*                attribute_name = 'BEIKZ'.
*            wd_this->gv_err_item = 'X'.
*
*          ENDIF.
*        ENDIF.
*      ENDIF.
*
*      IF ls_stpo-netau IS INITIAL AND ls_stpo-avoau IS NOT INITIAL.  "added by vishali
*
*        CALL METHOD lo_message_manager->report_attribute_error_message
*          EXPORTING
*            message_text   = 'Operation scrap can only be maintained in connection with net indicator'
*            element        = le_stpo
*            attribute_name = 'AVOAU'.
*        wd_this->gv_err_item = 'X'.
*
*
*
*      ENDIF.

*        ends


      wd_this->step_validation(  ).
    ENDIF.

  ELSEIF ls_stpo-postp EQ 'D'.

    IF ls_stpo-postp IS NOT INITIAL
   AND ls_stpo-doknr IS INITIAL.

      IF ls_stpo-idnrk IS NOT INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Do not enter material for item category D'
            element        = le_stpo
            attribute_name = 'IDNRK'.

      ENDIF.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Fill the Document'
          element        = le_stpo
          attribute_name = 'DOKNR'.


* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Fill the Document type'
          element        = le_stpo
          attribute_name = 'DOKAR'.

      IF ls_stpo-doknr IS NOT INITIAL.
        SELECT SINGLE dokar dokvr doktl FROM drad
          INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
            WHERE doknr EQ ls_stpo-doknr.
      ENDIF.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DOKAR'
          value =  ls_stpo-dokar ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DOKVR'
          value =  ls_stpo-dokvr ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DOKTL'
          value =  ls_stpo-doktl ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUV'
          value = sy-datum ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUB'
          value = '99991231' ).

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).


      IF ls_stpo-kzkup IS NOT INITIAL.

        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
          INTO lv_text SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text
            element        = le_stpo
            attribute_name = 'KZKUP'.


        CLEAR :wd_this->gv_flag.
        CLEAR: gv_flag1.



      ENDIF.

    ELSEIF ls_stpo-postp IS NOT INITIAL
       AND ls_stpo-doknr IS NOT INITIAL
       AND ls_stpo-dokar IS  INITIAL.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Fill the Document type'
          element        = le_stpo
          attribute_name = 'DOKAR'.

      SELECT SINGLE dokar dokvr doktl FROM drad
        INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
          WHERE doknr EQ ls_stpo-doknr.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DOKAR'
          value =  ls_stpo-dokar ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DOKVR'
          value =  ls_stpo-dokvr ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DOKTL'
          value =  ls_stpo-doktl ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'MENGE'
          value =  '1.000' ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'MEINS'
          value =  'ST' ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUV'
          value = sy-datum ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUB'
          value = '99991231' ).


      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).

      IF ls_stpo-kzkup IS NOT INITIAL.

        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
          INTO lv_text SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text
            element        = le_stpo
            attribute_name = 'KZKUP'.

        CLEAR : wd_this->gv_flag.
        CLEAR : gv_flag1.



      ENDIF.

      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.



    ELSEIF ls_stpo-postp IS NOT INITIAL
       AND ls_stpo-doknr IS NOT INITIAL
       AND ls_stpo-dokar IS NOT INITIAL.

*      wd_this->step_validation( ).

      SELECT SINGLE dokar dokvr doktl FROM drad
        INTO (ls_stpo-dokar,ls_stpo-dokvr,ls_stpo-doktl)
          WHERE doknr EQ ls_stpo-doknr.

*      IF le_stpo IS INITIAL.
      IF le_stpo IS NOT INITIAL. "Added by Abhi on 3/Nov/15.
        "Commented by Abhi on 3/Nov/15.
*        le_stpo->set_attribute(
*          EXPORTING
*            name  = 'DOKAR'
*            value =  ls_stpo-dokar ).
*
*        le_stpo->set_attribute(
*          EXPORTING
*            name  = 'DOKVR'
*            value =  ls_stpo-dokvr ).
*
*        le_stpo->set_attribute(
*          EXPORTING
*            name  = 'DOKTL'
*            value =  ls_stpo-doktl ).
        "End.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'MENGE'
            value =  '1.000' ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'MEINS'
            value =  'ST' ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'DATUV'
            value = sy-datum ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'DATUB'
            value = '99991231' ).

        MOVE 'X' TO wd_this->gv_flag.
**        MOVE 'X' TO gv_flag1.

        le_stpo_in->get_static_attributes(
          IMPORTING
            static_attributes = ls_stpo_in ).

        IF ls_stpo-kzkup IS NOT INITIAL.

          CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
            INTO lv_text SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_text
              element        = le_stpo
              attribute_name = 'KZKUP'.


          CLEAR : wd_this->gv_flag.
          CLEAR : gv_flag1.



        ENDIF.
      ENDIF.

      wd_this->step_validation(  ).
    ENDIF.

  ELSEIF ls_stpo-postp EQ 'K'.
    DATA: lv_kzkfg TYPE kzkfg.

    wd_this->visible_item( ).

    "Commented by Abhi on
*    SELECT SINGLE matnr mtart
*      FROM mara
*      INTO (lv_matnr,lv_mtart)
*     WHERE matnr = ls_mast-matnr.

    SELECT SINGLE matnr kzkfg
      FROM mara
      INTO (lv_matnr,lv_kzkfg)
      WHERE matnr = ls_mast-matnr.

*    IF lv_mtart = 'KMAT'.
    IF lv_kzkfg IS NOT INITIAL.

      IF ls_stpo-postp IS NOT INITIAL AND ls_stpo-klart IS INITIAL.

        IF ls_stpo-idnrk IS NOT INITIAL.

* report message
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = 'Do not enter material for item category K'
              element        = le_stpo
              attribute_name = 'IDNRK'.

        ENDIF.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the Class type'
            element        = le_stpo
            attribute_name = 'KLART'.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the class'
            element        = le_stpo
            attribute_name = 'CLASS'.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the Quantity'
            element        = le_stpo
            attribute_name = 'MENGE'.



      ELSEIF ls_stpo-postp IS NOT INITIAL
         AND ls_stpo-klart IS NOT INITIAL
         AND ls_stpo-class IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the class'
            element        = le_stpo
            attribute_name = 'CLASS'.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the Quantity'
            element        = le_stpo
            attribute_name = 'MENGE'.



      ELSEIF ls_stpo-postp IS NOT INITIAL
         AND ls_stpo-klart IS NOT INITIAL
         AND ls_stpo-class IS NOT INITIAL
         AND ls_stpo-menge IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the Quantity'
            element        = le_stpo
            attribute_name = 'MENGE'.



      ELSEIF ls_stpo-postp IS NOT INITIAL
         AND ls_stpo-klart IS NOT INITIAL
         AND ls_stpo-class IS NOT INITIAL
         AND ls_stpo-menge IS NOT INITIAL.

*        wd_this->step_validation( ).

        SELECT SINGLE matnr
          FROM mast
          INTO lv_assembly
         WHERE matnr = ls_stpo-idnrk.

        IF ls_stpo-idnrk = lv_assembly.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'STLKZ'
              value = 'X' ).

        ELSE.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'STLKZ'
              value = ' ' ).

        ENDIF.

        SELECT SINGLE potpr clobk clmul cview meins
          INTO (lv_potpr , lv_clobk , lv_cluml, lv_cview, lv_meins)
          FROM klah
         WHERE klart = ls_stpo-klart
           AND class = ls_stpo-class.

        MOVE lv_potpr TO ls_stpo-potpr.
        MOVE lv_clobk TO ls_stpo-clobk.
        MOVE lv_cluml TO ls_stpo-clmul.
        MOVE lv_cview TO ls_stpo-cview.
        MOVE lv_meins TO ls_stpo-meins.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'POTPR'
            value = ls_stpo-potpr ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'CLOBK'
            value = ls_stpo-clobk ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'CLMUL'
            value = ls_stpo-clmul ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'CVIEW'
            value = ls_stpo-cview ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'MEINS'
            value = ls_stpo-meins ).

        MOVE 'X' TO wd_this->gv_flag.
**        MOVE 'X' TO gv_flag1.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'DATUV'
            value = sy-datum ).

        le_stpo->set_attribute(
          EXPORTING
            name  = 'DATUB'
            value = '99991231' ).


        wd_this->step_validation(  ).
      ENDIF.

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Item category K only supported in configurable BOMs'
          element        = le_stpo
          attribute_name = 'POSTP'.

    ENDIF.

  ELSEIF ls_stpo-postp EQ 'R'.

    wd_this->visible_item( ).

    IF ls_stpo-postp IS NOT INITIAL
   AND ls_stpo-idnrk IS INITIAL.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Material is a required entry for item category R'
          element        = le_stpo
          attribute_name = 'IDNRK'.


      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.



    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
       AND ls_stpo-roms1 IS INITIAL.

* report message
      IF le_stpo IS NOT INITIAL.


        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the size 1 in item details'
            element        = le_stpo
            attribute_name = 'ROMS1'.

      ELSE.

        lo_api_controller ?= wd_this->wd_get_api( ).

        CALL METHOD lo_api_controller->get_message_manager
          RECEIVING
            message_manager = lo_message_manager.

* report message
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'Please fill the size 1 in item details'.

      ENDIF.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
       AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS INITIAL.


      IF le_stpo IS NOT INITIAL.


* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the size 1 unit of Measurement in item details'
            element        = le_stpo
            attribute_name = 'ROMEI'.



      ELSE.
        lo_api_controller ?= wd_this->wd_get_api( ).

        CALL METHOD lo_api_controller->get_message_manager
          RECEIVING
            message_manager = lo_message_manager.

* report message
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'Please fill the size 1 unit of Measurement in item details'.

      ENDIF.
      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
       AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS NOT INITIAL
       AND ls_stpo-roanz IS INITIAL.

      SELECT SINGLE matnr
        FROM mast
        INTO lv_assembly
       WHERE matnr = ls_stpo-idnrk.

      IF ls_stpo-idnrk = lv_assembly.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKZ'
            value = 'X' ).

      ELSE.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKZ'
            value = ' ' ).

      ENDIF.


      IF le_stpo IS NOT INITIAL.


* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please fill the Number in item details'
            element        = le_stpo "_in
            attribute_name = 'ROANZ'.

      ELSE.
        lo_api_controller ?= wd_this->wd_get_api( ).

        CALL METHOD lo_api_controller->get_message_manager
          RECEIVING
            message_manager = lo_message_manager.

* report message
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'Please fill the Number in item details'.

      ENDIF.

      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.



    ELSEIF ls_stpo-postp IS NOT INITIAL AND ls_stpo-idnrk IS NOT INITIAL
       AND ls_stpo-roms1 IS NOT INITIAL AND ls_stpo-romei IS NOT INITIAL
       AND ls_stpo-roanz IS NOT INITIAL.

      wd_this->item_visibility( ).

      MOVE 'X' TO wd_this->gv_flag.
**      MOVE 'X' TO gv_flag1.


      SELECT SINGLE matnr
        FROM mast
        INTO lv_assembly
       WHERE matnr = ls_stpo-idnrk.

      IF ls_stpo-idnrk = lv_assembly.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKZ'
            value = 'X' ).

      ELSE.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKZ'
            value = ' ' ).

      ENDIF.


      le_stpo->set_attribute(
        EXPORTING
          name  = 'ROAME'
          value = 'ST' ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'ROMEN'
          value = ls_stpo-roanz ).

      MOVE ls_stpo-roanz TO ls_stpo-roanz.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'ROKME'
          value = ls_stpo-romei ).

      MOVE ls_stpo-romei TO ls_stpo-romei.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'MENGE'
          value =  ls_stpo-roanz ).

      MOVE ls_stpo-roanz TO ls_stpo-menge.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'MEINS'
          value =  ls_stpo-roame ).

      MOVE ls_stpo-roame TO ls_stpo-roame.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUV'
          value = sy-datum ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUB'
          value = '99991231' ).

      wd_this->step_validation(  ).

    ENDIF.

  ELSEIF ls_stpo-postp EQ 'T'.


*    IF ls_stpo-postp IS NOT INITIAL
*   AND ls_stpo-potx1 IS INITIAL.

    IF ls_stpo-potx1 IS INITIAL.

      IF ls_stpo-idnrk IS NOT INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Do not enter material for item category T'
            element        = le_stpo
            attribute_name = 'IDNRK'.
      ENDIF.
* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please Fill the Item text1'
          element        = le_stpo
          attribute_name = 'POTX1'.


      CLEAR :wd_this->gv_flag.
      CLEAR: gv_flag1.


      le_stpo->set_attribute(
        EXPORTING
          name  = 'KTEXT'
          value = ls_stpo_in-potx1 ).


*    ELSEIF ls_stpo-postp IS NOT INITIAL
*   AND ls_stpo-potx1 IS NOT INITIAL.

    ELSE.

*      wd_this->step_validation(  ).

      MOVE 'X' TO wd_this->gv_flag.
**      MOVE 'X' TO gv_flag1.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'KTEXT'
          value = ls_stpo-potx1 ).

      "Commented by Abhi on 28/Oct/15.
*      le_stpo->set_attribute(
*        EXPORTING
*          name  = 'MENGE'
*          value =  '1.000' ).
      "End.

      lv_kmpme = 'KG'.
      "Commented by Abhi on 23/Nov/15.
*      le_stpo->set_attribute(
*        EXPORTING
*          name  = 'MEINS'
*          value =  'ST' ).
      "End.

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUV'
          value = sy-datum ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'DATUB'
          value = '99991231' ).

      le_stpo->set_attribute(
        EXPORTING
          name  = 'FMENG'
          value = 'X' ).


      IF ls_stpo-kzkup IS NOT INITIAL.


        CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
          INTO lv_text SEPARATED BY space.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text
            element        = le_stpo
            attribute_name = 'KZKUP'.


        CLEAR : wd_this->gv_flag.
        CLEAR : gv_flag1.



      ENDIF.

      wd_this->step_validation(  ).

    ENDIF.

    IF ls_stpo-kzkup EQ 'X'.
*   AND ls_stpo-postp NE 'K'.

      CONCATENATE 'Co-products not supported for material' ls_stpo-idnrk ls_mast-werks
        INTO lv_text SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_text
          element        = le_stpo
          attribute_name = 'KZKUP'.


      CLEAR : wd_this->gv_flag.
      CLEAR : gv_flag1.



    ENDIF.

***  ELSEIF ls_stpo-postp = ' '.
  ELSEIF ls_stpo-idnrk IS INITIAL.

    MOVE 'X' TO wd_this->gv_flag.
    MOVE 'X' TO wd_this->gv_initial.
    MOVE 'X' TO gv_flag1.

  ENDIF.

  IF  wd_this->gv_error_item IS NOT INITIAL.
    MOVE 'X' TO wd_this->gv_err_item.
  ENDIF.

  IF  wd_this->gv_err_item IS NOT INITIAL.
    CLEAR gv_flag1.
  ELSE.
    MOVE 'X' TO gv_flag1.
  ENDIF.

ENDMETHOD.                    "validation

METHOD validation_all .


  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.
  DATA lv_stkol_err TYPE boolean. "Added by Abhi on 12/Oct/15.
  DATA lv_count TYPE i.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  le_stpo = ln_stpo->get_element( ).

  "Added by Abhi on 6/Nov/15.
  "Commented by Abhi on 6/Nov/15.
  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

*  LOOP AT lt_sypo
*    TRANSPORTING NO FIELDS
*   WHERE postp IS NOT INITIAL.
*
*    EXIT.
*
*  ENDLOOP.
*
*  IF sy-subrc EQ 0.
  "Added on 15/Feb/16.
  IF iv_plnt IS INITIAL.
    wd_this->validate_stko( IMPORTING ev_error = lv_stkol_err ).  "Added by Abhi on 12/oct/15.
  ENDIF.

*  Added by vishali on27/12/2017

  IF lv_stkol_err IS INITIAL.

    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
    DATA lt_stpo_tt TYPE wd_this->elements_stpo.
    DATA ls_stpo_s TYPE wd_this->element_stpo.
    DATA lo_el_stpo TYPE REF TO if_wd_context_element.

    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
    lo_el_stpo = lo_nd_stpo->get_element( ).

    lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo_tt ).

    LOOP AT lt_stpo_tt INTO ls_stpo_s WHERE postp EQ 'L'
                                        AND idnrk IS INITIAL.

      lo_el_stpo = lo_nd_stpo->get_element( index = sy-tabix ).

      IF lo_el_stpo IS NOT INITIAL.

        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Material is a required entry for item category L'
            element        = lo_el_stpo
            attribute_name = 'IDNRK'.
        EXIT.

      ENDIF.

    ENDLOOP.
  ENDIF.


  IF lv_stkol_err IS INITIAL.  "Added by Abhi on 12/oct/15.

    gv_flag1 = 'X'.

    CLEAR lv_count .


    LOOP AT lt_stpo INTO ls_stpo WHERE idnrk NE ' '.

      lv_count = lv_count + 1.
*    IF ls_stpo-postp = ' '.

*    ELSE.
      le_stpo = ln_stpo->get_element( index = sy-tabix ).
*    DATA gv_flag1 TYPE wdy_boolean.
      gv_flag1 = wd_this->validation( ie_le_stpo = le_stpo
                                      gv_app = gv_app
                                      gv_transid  = gv_transid ).

      IF gv_flag1 = 'X'.

      ELSE.
**        EXIT.
      ENDIF.

*    ENDIF.

    ENDLOOP.
    IF lv_count EQ 0.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'Please maintian atleast one item'.
      gv_flag1 = ''.

    ENDIF.

  ENDIF. "Added by Abhi on 12/oct/15.


*added by vishlai*

  DATA lv_error TYPE char1.

  IF wd_this->gv_err_item IS NOT INITIAL.

    EXIT.

  ENDIF.

  IF lv_error IS NOT INITIAL.

    EXIT.

  ELSE.

    wd_this->validate_item_basic(
    IMPORTING
      ev_error = lv_error ).

    wd_this->re_arrange_item( ).

  ENDIF.
  "******************************************************************************
  "******************************************************************************
  "******************************************************************************
*  DATA ln_stpo TYPE REF TO if_wd_context_node.
*  DATA le_stpo TYPE REF TO if_wd_context_element.
*  DATA ls_stpo TYPE        wd_this->element_stpo.
*  DATA lt_stpo TYPE        wd_this->elements_stpo.
*  DATA lv_stkol_err TYPE boolean. "Added by Abhi on 12/Oct/15.
*
*  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  le_stpo = ln_stpo->get_element( ).
*
*  "Added by Abhi on 6/Nov/15.
*  "Commented by Abhi on 6/Nov/15.
*  ln_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
*
**  LOOP AT lt_sypo
**    TRANSPORTING NO FIELDS
**   WHERE postp IS NOT INITIAL.
**
**    EXIT.
**
**  ENDLOOP.
**
**  IF sy-subrc EQ 0.
*"Added on 15/Feb/16.
*if iv_plnt IS INITIAL.
*  wd_this->validate_stko( IMPORTING ev_error = lv_stkol_err ).  "Added by Abhi on 12/oct/15.
*  ENDIF.
*
*  IF lv_stkol_err IS INITIAL.  "Added by Abhi on 12/oct/15.
*
*    gv_flag1 = 'X'.
*
*    LOOP AT lt_stpo INTO ls_stpo." WHERE postp NE ' '.
*
**    IF ls_stpo-postp = ' '.
*
**    ELSE.
*      le_stpo = ln_stpo->get_element( index = sy-tabix ).
**    DATA gv_flag1 TYPE wdy_boolean.
*      gv_flag1 = wd_this->validation( ie_le_stpo = le_stpo ).
*
*      IF gv_flag1 = 'X'.
*
*      ELSE.
*        EXIT.
*      ENDIF.
*
**    ENDIF.
*    ENDLOOP.
*  ENDIF. "Added by Abhi on 12/oct/15.

*  ELSE.
*
**     get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager
*        .
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text              = ''
**        params                    =
**        msg_user_data             =
**        is_permanent              = ABAP_FALSE
**        scope_permanent_msg       = CO_MSG_SCOPE_CONTROLLER
**        view                      =
**        show_as_popup             =
**        controller_permanent_msg  =
**        msg_index                 =
**        cancel_navigation         =
**        enable_message_navigation =
**        component                 =
*      receiving
*        message_id                =
*        .
*
*
*  ENDIF.

*  IF gv_flag1 = 'X'.
*
*  ELSE.
*    EXIT.
*  ENDIF.

  CLEAR wd_this->gv_err_item.
  CLEAR wd_this->gv_error_item.

ENDMETHOD.

METHOD validation_item .

*  Created by vishali on 27/12/2017

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_el_stpo = lo_nd_stpo->get_element( ).
  IF lo_el_stpo IS NOT INITIAL.

    lo_el_stpo->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo ).

  ENDIF.

*   get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  CALL METHOD lo_message_manager->report_attribute_error_message
    EXPORTING
      message_text   = ' '
      element        = lo_el_stpo
      attribute_name = ''.
  ev_error = 'X'.

  IF ls_stpo-kzclb IS NOT INITIAL AND ls_stpo-klart IS INITIAL.

    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Selection condition only supported if you enter a class type'
        element        = lo_el_stpo
        attribute_name = 'KLART'.
    ev_error = 'X'.

  ENDIF.

  IF ls_stpo-klart IS NOT INITIAL.

    SELECT SINGLE klart FROM tcla
                        INTO ls_stpo-klart
                        WHERE klart EQ ls_stpo-klart.
    IF sy-subrc NE 0.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Class type not defined - please check your entry'
          element        = lo_el_stpo
          attribute_name = 'KLART'.
      ev_error = 'X'.

    ENDIF.

  ENDIF.





ENDMETHOD.

METHOD visible_item .

*  wd_this->display( ).

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  ln_stpo = wd_context->get_child_node( name = 'STPO' ) .
  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  READ TABLE lt_stpo INTO ls_stpo WITH KEY postp = 'R'.

  IF sy-subrc EQ 0.

    le_visibility->set_attribute(
      EXPORTING
        name  = 'ITEM'
        value = abap_true ).

  ELSE.

    le_visibility->set_attribute(
      EXPORTING
        name  = 'ITEM'
        value = abap_false ).

  ENDIF.

  READ TABLE lt_stpo INTO ls_stpo WITH KEY postp = 'K'.

  IF sy-subrc EQ 0.

    le_visibility->set_attribute(
      EXPORTING
        name  = 'CLASS'
        value = abap_true ).

  ELSE.

    le_visibility->set_attribute(
      EXPORTING
        name  = 'CLASS'
        value = abap_false ).

  ENDIF.

ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method OVS_DOC_ITEM .
* declare data structures for the fields to be displayed and
* for the table columns of the selection list, if necessary
  types:
    begin of lty_stru_input,
*   add fields for the display of your search input here
      dokar TYPE dokar,
    end of lty_stru_input.
  types:
    begin of lty_stru_list,
      dokar TYPE dokar,
      DARTXT TYPE dartxt,
    end of lty_stru_list.

  data: ls_search_input  type lty_stru_input,
        lt_select_list   type standard table of lty_stru_list,
        ls_text          type wdr_name_value,
        lt_label_texts   type wdr_name_value_list,
        lt_column_texts  type wdr_name_value_list,
        lv_window_title  type string,
        lv_table_header  type string.

  field-symbols: <ls_query_params> type lty_stru_input,
                 <ls_selection>    type lty_stru_list.

  case ovs_callback_object->phase_indicator.

    when if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted
*   in this phase you have the possibility to define the texts,
*   if you do not want to use the defaults (DDIC-texts)

      ls_text-name = `FIELD1`.  "must match a field name of search
      ls_text-value = `MYTEXT`. "wd_assist->get_text( `001` ).
      insert ls_text into table lt_label_texts.

      ls_text-name = `COLUMN1`.  "must match a field in list structure
      ls_text-value = `MYTEXT2`. "wd_assist->get_text( `002` ).
      insert ls_text into table lt_column_texts.

*      lv_window_title = wd_assist->get_text( `003` ).
*      lv_table_header = wd_assist->get_text( `004` ).

      ovs_callback_object->set_configuration(
                label_texts  = lt_label_texts
                column_texts = lt_column_texts
                window_title = lv_window_title
                table_header = lv_table_header ).


    when if_wd_ovs=>co_phase_1.  "set search structure and defaults
*   In this phase you can set the structure and default values
*   of the search structure. If this phase is omitted, the search
*   fields will not be displayed, but the selection table is
*   displayed directly.
*   Read values of the original context (not necessary, but you
*   may set these as the defaults). A reference to the context
*   element is available in the callback object.

      ovs_callback_object->context_element->get_static_attributes(
          importing static_attributes = ls_search_input ).
*     pass the values to the OVS component
      ovs_callback_object->set_input_structure(
          input = ls_search_input ).


    when if_wd_ovs=>co_phase_2.
*   If phase 1 is implemented, use the field input for the
*   selection of the table.
*   If phase 1 is omitted, use values from your own context.

      if ovs_callback_object->query_parameters is not bound.
******** TODO exception handling
      endif.
      assign ovs_callback_object->query_parameters->*
                              to <ls_query_params>.
      if not <ls_query_params> is assigned.
******** TODO exception handling
      endif.

*     call business logic for a table of possible values
*     lt_select_list = ???
 SELECT  DISTINCT tdwo~dokar DARTXT
        FROM tdwo INNER JOIN tdwat
        on tdwo~dokar eq tdwat~dokar
        into CORRESPONDING FIELDS OF TABLE
        lt_select_list
        WHERE dokob = 'STPO_DOC' AND cvlang = sy-langu.

      ovs_callback_object->set_output_table( output = lt_select_list ).


    when if_wd_ovs=>co_phase_3.
*   apply result

      if ovs_callback_object->selection is not bound.
******** TODO exception handling
      endif.

      assign ovs_callback_object->selection->* to <ls_selection>.
      if <ls_selection> is assigned.
        ovs_callback_object->context_element->set_attribute(
                               name  = `DOKAR`
                               value = <ls_selection>-dokar ).
*      or
*        ovs_callback_object->context_element->set_static_attributes(
*                               static_attributes = <ls_selection> ).

      endif.
  endcase.

endmethod.

METHOD ovs_drad .
* declare data structures for the fields to be displayed and
* for the table columns of the selection list, if necessary
  TYPES:
    BEGIN OF lty_stru_input,
*   add fields for the display of your search input here
      dokar TYPE  dokar,
      doknr TYPE  doknr,
      dokvr TYPE  dokvr,
      doktl	TYPE doktl_d,
      dktxt TYPE  dktxt,
    END OF lty_stru_input.
  TYPES:
    BEGIN OF lty_stru_list,

*   add fields for the selection list here
       dokar TYPE  dokar,
      doknr TYPE  doknr,
      dokvr TYPE  dokvr,
      doktl	TYPE doktl_d,
      dktxt TYPE  dktxt,
    END OF lty_stru_list.

  DATA: ls_search_input  TYPE lty_stru_input,
        lt_select_list   TYPE STANDARD TABLE OF lty_stru_list,
        ls_text          TYPE wdr_name_value,
        lt_label_texts   TYPE wdr_name_value_list,
        lt_column_texts  TYPE wdr_name_value_list,
        lv_window_title  TYPE string,
        lv_table_header  TYPE string.

  FIELD-SYMBOLS: <ls_query_params> TYPE lty_stru_input,
                 <ls_selection>    TYPE lty_stru_list.

  DATA: lv_where TYPE string.
  DATA le_stpo TYPE REF TO if_wd_context_element.

  le_stpo = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  CASE ovs_callback_object->phase_indicator.

    WHEN if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted
*   in this phase you have the possibility to define the texts,
*   if you do not want to use the defaults (DDIC-texts)

*      ls_text-name = `FIELD1`.  "must match a field name of search
*      ls_text-value = `MYTEXT`. "wd_assist->get_text( `001` ).
*      INSERT ls_text INTO TABLE lt_label_texts.
*
*      ls_text-name = `COLUMN1`.  "must match a field in list structure
*      ls_text-value = `MYTEXT2`. "wd_assist->get_text( `002` ).
*      INSERT ls_text INTO TABLE lt_column_texts.

*      lv_window_title = wd_assist->get_text( `003` ).
*      lv_table_header = wd_assist->get_text( `004` ).

      ovs_callback_object->set_configuration(
                label_texts  = lt_label_texts
                column_texts = lt_column_texts
                window_title = lv_window_title
                table_header = lv_table_header ).


    WHEN if_wd_ovs=>co_phase_1.  "set search structure and defaults
*   In this phase you can set the structure and default values
*   of the search structure. If this phase is omitted, the search
*   fields will not be displayed, but the selection table is
*   displayed directly.
*   Read values of the original context (not necessary, but you
*   may set these as the defaults). A reference to the context
*   element is available in the callback object.

      ovs_callback_object->context_element->get_static_attributes(
          IMPORTING static_attributes = ls_search_input ).
*     pass the values to the OVS component
      ovs_callback_object->set_input_structure(
          input = ls_search_input ).


    WHEN if_wd_ovs=>co_phase_2.
*   If phase 1 is implemented, use the field input for the
*   selection of the table.
*   If phase 1 is omitted, use values from your own context.

      IF ovs_callback_object->query_parameters IS NOT BOUND.
******** TODO exception handling
      ENDIF.
      ASSIGN ovs_callback_object->query_parameters->*
                              TO <ls_query_params>.
      IF NOT <ls_query_params> IS ASSIGNED.
******** TODO exception handling
      ENDIF.
      "Build select qry.
      IF <ls_query_params>-dktxt IS NOT INITIAL.
        REPLACE ALL OCCURRENCES OF '*' IN <ls_query_params>-dktxt WITH '%'.
        CONCATENATE lv_where ' AND DKTXT LIKE ' '''' <ls_query_params>-dktxt '''' INTO lv_where.
      ENDIF.

       IF <ls_query_params>-doknr IS NOT INITIAL.
        REPLACE ALL OCCURRENCES OF '*' IN <ls_query_params>-doknr WITH '%'.
        CONCATENATE lv_where ' AND DOKNR LIKE ' '''' <ls_query_params>-doknr '''' INTO lv_where.
      ENDIF.

       IF <ls_query_params>-dokar IS NOT INITIAL.
        REPLACE ALL OCCURRENCES OF '*' IN <ls_query_params>-dokar WITH '%'.
        CONCATENATE lv_where ' AND DOKAR LIKE ' '''' <ls_query_params>-dokar '''' INTO lv_where.
      ENDIF.

       IF <ls_query_params>-doktl IS NOT INITIAL.
        REPLACE ALL OCCURRENCES OF '*' IN <ls_query_params>-doktl WITH '%'.
        CONCATENATE lv_where ' AND DOKTL LIKE ' '''' <ls_query_params>-doktl '''' INTO lv_where.
      ENDIF.

      IF <ls_query_params>-dokvr IS NOT INITIAL.
        REPLACE ALL OCCURRENCES OF '*' IN <ls_query_params>-dokvr WITH '%'.
        CONCATENATE lv_where ' AND DOKVR LIKE ' '''' <ls_query_params>-dokvr '''' INTO lv_where.
      ENDIF.

      REPLACE FIRST OCCURRENCE OF 'AND' IN lv_where WITH ''.

      SELECT DOKAR DOKNR DOKVR DOKTL DKTXT
        FROM DRAT
        INTO CORRESPONDING FIELDS OF TABLE lt_select_list
        WHERE (lv_where).

*     call business logic for a table of possible values
*     lt_select_list = ???

      ovs_callback_object->set_output_table( output = lt_select_list ).


    WHEN if_wd_ovs=>co_phase_3.
*   apply result

      IF ovs_callback_object->selection IS NOT BOUND.
******** TODO exception handling
      ENDIF.

      ASSIGN ovs_callback_object->selection->* TO <ls_selection>.
      IF <ls_selection> IS ASSIGNED.
        ovs_callback_object->context_element->set_attribute(
                               name  = `DOKAR`
                               value = <ls_selection>-dokar ).

        ovs_callback_object->context_element->set_attribute(
                               name  = `DOKNR`
                               value = <ls_selection>-doknr ).

        ovs_callback_object->context_element->set_attribute(
                               name  = `DOKVR`
                               value = <ls_selection>-dokvr ).

        ovs_callback_object->context_element->set_attribute(
                               name  = `DOKTL`
                               value = <ls_selection>-doktl ).

*        le_stpo->set_attribute( EXPORTING NAME = 'KTEXT' VALUE = <ls_selection>-dktxt ).
*      or
*        ovs_callback_object->context_element->set_static_attributes(
*                               static_attributes = <ls_selection> ).

      ENDIF.
  ENDCASE.

ENDMETHOD.

METHOD ovs_itsub .
* declare data structures for the fields to be displayed and
* for the table columns of the selection list, if necessary
*  TYPES:
*    BEGIN OF lty_stru_input,
*
*    END OF lty_stru_input.
  TYPES: BEGIN OF ty_t460t,
    werks TYPE werks_d,
    sobsl TYPE sobsl,
     clcor TYPE clcor,
    dumps TYPE dumps,
    rewfg	TYPE rewfg,
    rewrk	TYPE rewrk,
    ltext TYPE ltext,
    END OF ty_t460t.

  TYPES:
    BEGIN OF lty_stru_list,
      werks TYPE werks_d,
      sobsl TYPE sobsl,
      ltext TYPE ltext,
    END OF lty_stru_list.

  DATA: "ls_search_input  TYPE lty_stru_input,
        lt_select_list   TYPE STANDARD TABLE OF lty_stru_list,
        ls_select_list   TYPE lty_stru_list,
        ls_text          TYPE wdr_name_value,
        lt_label_texts   TYPE wdr_name_value_list,
        lt_column_texts  TYPE wdr_name_value_list,
        lv_window_title  TYPE string,
        lv_table_header  TYPE string.

  DATA: lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lv_werks TYPE werks_d.

  DATA: lt_t460t TYPE TABLE OF ty_t460t,
        ls_t460t TYPE ty_t460t.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_nd_mast->get_attribute( EXPORTING name = 'WERKS' IMPORTING value = lv_werks ).

*  FIELD-SYMBOLS: <ls_query_params> TYPE lty_stru_input,
  FIELD-SYMBOLS  <ls_selection>    TYPE lty_stru_list.

  CASE ovs_callback_object->phase_indicator.

    WHEN if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted
*   in this phase you have the possibility to define the texts,
*   if you do not want to use the defaults (DDIC-texts)

*      ls_text-name = `FIELD1`.  "must match a field name of search
*      ls_text-value = `MYTEXT`. "wd_assist->get_text( `001` ).
*      INSERT ls_text INTO TABLE lt_label_texts.
*
*      ls_text-name = `COLUMN1`.  "must match a field in list structure
*      ls_text-value = `MYTEXT2`. "wd_assist->get_text( `002` ).
*      INSERT ls_text INTO TABLE lt_column_texts.

*      lv_window_title = wd_assist->get_text( `003` ).
*      lv_table_header = wd_assist->get_text( `004` ).

      ovs_callback_object->set_configuration(
                label_texts  = lt_label_texts
                column_texts = lt_column_texts
                window_title = lv_window_title
                table_header = lv_table_header ).


    WHEN if_wd_ovs=>co_phase_1.  "set search structure and defaults
*   In this phase you can set the structure and default values
*   of the search structure. If this phase is omitted, the search
*   fields will not be displayed, but the selection table is
*   displayed directly.
*   Read values of the original context (not necessary, but you
*   may set these as the defaults). A reference to the context
*   element is available in the callback object.

*      ovs_callback_object->context_element->get_static_attributes(
*          IMPORTING static_attributes = ls_search_input ).
**     pass the values to the OVS component
*      ovs_callback_object->set_input_structure(
*          input = ls_search_input ).


    WHEN if_wd_ovs=>co_phase_2.
*   If phase 1 is implemented, use the field input for the
*   selection of the table.
*   If phase 1 is omitted, use values from your own context.

      IF ovs_callback_object->query_parameters IS NOT BOUND.
******** TODO exception handling
      ENDIF.
*      ASSIGN ovs_callback_object->query_parameters->*
*                              TO <ls_query_params>.
*      IF NOT <ls_query_params> IS ASSIGNED.
********* TODO exception handling
*      ENDIF.

*     call business logic for a table of possible values
*     lt_select_list = ???
      SELECT DISTINCT t460a~werks t460a~sobsl ltext
        CLCOR dumps REWFG REWRK
        FROM t460a
        INNER JOIN t460t
        ON t460a~sobsl = t460t~sobsl
           INTO CORRESPONDING FIELDS OF TABLE lt_t460t
           WHERE t460a~werks = lv_werks
        AND spras = sy-langu.
      IF sy-subrc EQ 0.
        DELETE lt_t460t WHERE clcor IS INITIAL AND
        dumps IS INITIAL AND rewfg IS INITIAL AND
        rewrk IS INITIAL.
        DELETE lt_t460t WHERE rewfg IS NOT INITIAL
        AND rewrk IS INITIAL.

        LOOP AT LT_T460T INTO ls_t460t.
          MOVE-CORRESPONDING LS_T460T TO ls_select_list.
          APPEND ls_select_list TO lt_select_list.
        ENDLOOP.
      ENDIF.

     SORT lt_select_list by sobsl.
     DELETE ADJACENT DUPLICATES FROM lt_select_list.

      ovs_callback_object->set_output_table( output = lt_select_list ).


    WHEN if_wd_ovs=>co_phase_3.
*   apply result

      IF ovs_callback_object->selection IS NOT BOUND.
******** TODO exception handling
      ENDIF.

      ASSIGN ovs_callback_object->selection->* TO <ls_selection>.
      IF <ls_selection> IS ASSIGNED.
        ovs_callback_object->context_element->set_attribute(
                               name  = `ITSOB`
                               value = <ls_selection>-sobsl ).
*      or
*        ovs_callback_object->context_element->set_static_attributes(
*                               static_attributes = <ls_selection> ).

      ENDIF.
  ENDCASE.

ENDMETHOD.

METHOD OVS_MATNR .

  TYPES:
    BEGIN OF lty_stru_input,
      matnr TYPE matnr,
      maktx TYPE maktx,
      werks TYPE werks_d,
    END OF lty_stru_input.

  TYPES:
    BEGIN OF lty_stru_list,
      matnr TYPE text40,
      maktx TYPE text200,
      werks TYPE text30,
    END OF lty_stru_list.

  DATA: ls_search_input TYPE lty_stru_input,
        lt_select_list  TYPE STANDARD TABLE OF lty_stru_list,
        ls_text         TYPE wdr_name_value,
        lt_label_texts  TYPE wdr_name_value_list,
        lt_column_texts TYPE wdr_name_value_list,
        lv_window_title TYPE string,
        lv_table_header TYPE string.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).


  FIELD-SYMBOLS: <ls_query_params> TYPE lty_stru_input,
                 <ls_selection>    TYPE lty_stru_list.

  CASE ovs_callback_object->phase_indicator.

    WHEN if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted

      ls_text-name = `MATNR`.
      ls_text-value = `Material Number`.
      INSERT ls_text INTO TABLE lt_label_texts.

      ls_text-name = `MAKTX`.
      ls_text-value = `Material Description`.
      INSERT ls_text INTO TABLE lt_label_texts.

      ls_text-name = `WERKS`.
      ls_text-value = `Plant`.
      INSERT ls_text INTO TABLE lt_label_texts.

      ls_text-name = `MATNR`.
      ls_text-value = `Material Number`.
      INSERT ls_text INTO TABLE lt_column_texts.

      ls_text-name = `MAKTX`.
      ls_text-value = `Material Description`.
      INSERT ls_text INTO TABLE lt_column_texts.

      ls_text-name = `WERKS`.
      ls_text-value = `Plant`.
      INSERT ls_text INTO TABLE lt_column_texts.

      lv_window_title = 'Material Details'.

      ovs_callback_object->set_configuration(
                label_texts  = lt_label_texts
                column_texts = lt_column_texts
                window_title = lv_window_title
                table_header = lv_table_header ).


    WHEN if_wd_ovs=>co_phase_1.  "set search structure and defaults

      ovs_callback_object->context_element->get_static_attributes(
          IMPORTING
            static_attributes = ls_search_input ).

      CLEAR ls_search_input.
      IF ls_mast-werks IS NOT INITIAL.
        MOVE ls_mast-werks TO ls_search_input-werks.
      ENDIF.

      ovs_callback_object->set_input_structure(
          input = ls_search_input ).

    WHEN if_wd_ovs=>co_phase_2.


      IF ovs_callback_object->query_parameters IS BOUND.

        ASSIGN ovs_callback_object->query_parameters->*
                                TO <ls_query_params>.

      ENDIF.

      IF <ls_query_params> IS ASSIGNED.

        ls_search_input-matnr = <ls_query_params>-matnr.
        ls_search_input-maktx = <ls_query_params>-maktx.
        ls_search_input-werks = <ls_query_params>-werks.

        TRANSLATE ls_search_input-matnr TO UPPER CASE.
        TRANSLATE ls_search_input-maktx TO UPPER CASE.

        REPLACE ALL OCCURRENCES OF '*' IN ls_search_input-matnr WITH '%'.
        REPLACE ALL OCCURRENCES OF '*' IN ls_search_input-maktx WITH '%'.

      ENDIF.


      IF ls_search_input-matnr IS INITIAL .
        ls_search_input-matnr = '%'.
      ENDIF.

      IF ls_search_input-maktx IS INITIAL .
        ls_search_input-maktx = '%'.
      ENDIF.

      DATA lv_query TYPE string.

      CONCATENATE
                  'b~maktg LIKE' 'ls_search_input-maktx'
                  INTO lv_query
                  SEPARATED BY space.


      IF ls_search_input-werks IS NOT INITIAL.

        CONCATENATE lv_query
                    'AND' 'a~werks EQ' 'ls_search_input-werks'
                    INTO lv_query
                    SEPARATED BY space.
      ENDIF.


      IF lv_query IS NOT INITIAL.

        CONCATENATE lv_query
                    'AND' 'b~spras EQ' 'sy-langu'
                    INTO lv_query
                    SEPARATED BY space.


        CONCATENATE lv_query
                    'AND' 'c~matnr LIKE' 'ls_search_input-matnr'
                    INTO lv_query
                    SEPARATED BY space.

        SELECT c~matnr
               b~maktx
               a~werks INTO TABLE lt_select_list
                       FROM mara AS c
                       JOIN makt AS b ON c~matnr EQ b~matnr
                       JOIN marc AS a ON b~matnr EQ a~matnr
                       WHERE (lv_query).
      ENDIF.

      ovs_callback_object->set_output_table( output = lt_select_list ).

    WHEN if_wd_ovs=>co_phase_3.

      ASSIGN ovs_callback_object->selection->* TO <ls_selection>.
      IF <ls_selection> IS ASSIGNED.

        ovs_callback_object->context_element->set_attribute(
                               name  = `MATNR`
                               value = <ls_selection>-matnr ).

        ovs_callback_object->context_element->set_attribute(
                              name  = `WERKS`
                              value = <ls_selection>-werks ).
      ENDIF.
  ENDCASE.

ENDMETHOD.

method OVS_STPOBAS .
* declare data structures for the fields to be displayed and
* for the table columns of the selection list, if necessary
  DATA lv_nlfmv TYPE cs_nlfmv.
*  types:
*    begin of lty_stru_input,
**   add fields for the display of your search input here
*      nlfmv type cs_nlfmv,
*    end of lty_stru_input.
  types:
    begin of lty_stru_list,
*   add fields for the selection list here
      nlfmv type cs_nlfmv,
    end of lty_stru_list.

  data:
*        ls_search_input  type lty_stru_input,
        lt_select_list   type standard table of lty_stru_list,
        ls_text          type wdr_name_value,
        lt_label_texts   type wdr_name_value_list,
        lt_column_texts  type wdr_name_value_list,
        lv_window_title  type string,
        lv_table_header  type string.

  field-symbols:
*                 <ls_query_params> type lty_stru_input,
                 <ls_selection>    type lty_stru_list.

  case ovs_callback_object->phase_indicator.

    when if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted
*   in this phase you have the possibility to define the texts,
*   if you do not want to use the defaults (DDIC-texts)

      ls_text-name = `FIELD1`.  "must match a field name of search
      ls_text-value = `MYTEXT`. "wd_assist->get_text( `001` ).
      insert ls_text into table lt_label_texts.

      ls_text-name = `COLUMN1`.  "must match a field in list structure
      ls_text-value = `MYTEXT2`. "wd_assist->get_text( `002` ).
      insert ls_text into table lt_column_texts.

*      lv_window_title = wd_assist->get_text( `003` ).
*      lv_table_header = wd_assist->get_text( `004` ).

      ovs_callback_object->set_configuration(
                label_texts  = lt_label_texts
                column_texts = lt_column_texts
                window_title = lv_window_title
                table_header = lv_table_header ).


    when if_wd_ovs=>co_phase_1.  "set search structure and defaults
*   In this phase you can set the structure and default values
*   of the search structure. If this phase is omitted, the search
*   fields will not be displayed, but the selection table is
*   displayed directly.
*   Read values of the original context (not necessary, but you
*   may set these as the defaults). A reference to the context
*   element is available in the callback object.

*      ovs_callback_object->context_element->get_static_attributes(
*          importing static_attributes = ls_search_input ).
*     pass the values to the OVS component
*      ovs_callback_object->set_input_structure(
*          input = ls_search_input ).


    when if_wd_ovs=>co_phase_2.
*   If phase 1 is implemented, use the field input for the
*   selection of the table.
*   If phase 1 is omitted, use values from your own context.

      if ovs_callback_object->query_parameters is not bound.
******** TODO exception handling
      endif.
*      assign ovs_callback_object->query_parameters->*
*                              to <ls_query_params>.
*      if not <ls_query_params> is assigned.
******** TODO exception handling
*      endif.


SELECT msehi
      FROM t006
      INTO TABLE lt_select_list
      WHERE dimid = 'TIME'.
*     call business logic for a table of possible values
*     lt_select_list = ???

      ovs_callback_object->set_output_table( output = lt_select_list ).


    when if_wd_ovs=>co_phase_3.
*   apply result

      if ovs_callback_object->selection is not bound.
******** TODO exception handling
      endif.

      assign ovs_callback_object->selection->* to <ls_selection>.
      if <ls_selection> is assigned.
        ovs_callback_object->context_element->set_attribute(
                               name  = `NLFMV`
                               value = <ls_selection>-nlfmv ).
*      or
*        ovs_callback_object->context_element->set_static_attributes(
*                               static_attributes = <ls_selection> ).

      endif.
  endcase.

endmethod.

method OVS_STPOBAS1 .
  "declare data structures for the fields to be displayed and
* for the table columns of the selection list, if necessary
*  types:
*    begin of lty_stru_input,
**   add fields for the display of your search input here
*      field1 type string,
*    end of lty_stru_input.
  TYPES:
    BEGIN OF lty_stru_list,
*   add fields for the selection list here
      lgort TYPE string,
      lgobe TYPE lgobe,
    END OF lty_stru_list.

  DATA:
**        ls_search_input  type lty_stru_input,
    lt_select_list  TYPE STANDARD TABLE OF lty_stru_list,
    ls_text         TYPE wdr_name_value,
    lt_label_texts  TYPE wdr_name_value_list,
    lt_column_texts TYPE wdr_name_value_list,
    lv_window_title TYPE string,
    lv_table_header TYPE string.

  FIELD-SYMBOLS:
*                 <ls_query_params> type lty_stru_input,
                 <ls_selection>    TYPE lty_stru_list.

  DATA lv_matnr TYPE matnr.
  DATA lv_werks TYPE werks_d.
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo    TYPE wd_this->element_stpo.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_el_stpo = lo_nd_stpo->get_element( ).

  lo_nd_mast->get_attribute( EXPORTING name = 'WERKS' IMPORTING value = lv_werks ).
  lo_nd_mast->get_attribute( EXPORTING name = 'MATNR' IMPORTING value = lv_matnr ).
**  lo_el_stpo->get_attribute( EXPORTING name = 'IDNRK' IMPORTING VALUE = lv_matnr ).
  CASE ovs_callback_object->phase_indicator.

    WHEN if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted
*   in this phase you have the possibility to define the texts,
*   if you do not want to use the defaults (DDIC-texts)

      ls_text-name = `LGORT`.  "must match a field name of search
      ls_text-value = `Production Storage Location`. "wd_assist->get_text( `001` ).
**      INSERT ls_text INTO TABLE lt_label_texts.
      INSERT ls_text INTO TABLE lt_column_texts.

      ls_text-name = `LGOBE`.  "must match a field name of search
      ls_text-value = `Description`. "wd_assist->get_text( `001` ).
*      INSERT ls_text INTO TABLE lt_label_texts.
      INSERT ls_text INTO TABLE lt_column_texts.

*
*      ls_text-name = `COLUMN1`.  "must match a field in list structure
*      ls_text-value = `MYTEXT2`. "wd_assist->get_text( `002` ).
*      insert ls_text into table lt_column_texts.

*      lv_window_title = wd_assist->get_text( `003` ).
*      lv_table_header = wd_assist->get_text( `004` ).

      ovs_callback_object->set_configuration(
                label_texts  = lt_label_texts
                column_texts = lt_column_texts
                window_title = lv_window_title
                table_header = lv_table_header ).


    WHEN if_wd_ovs=>co_phase_1.  "set search structure and defaults
*   In this phase you can set the structure and default values
*   of the search structure. If this phase is omitted, the search
*   fields will not be displayed, but the selection table is
*   displayed directly.
*   Read values of the original context (not necessary, but you
*   may set these as the defaults). A reference to the context
*   element is available in the callback object.

**      ovs_callback_object->context_element->get_static_attributes(
**          IMPORTING static_attributes = ls_stpo ).
**      lv_matnr = ls_stpo-idnrk.
**     pass the values to the OVS component
*      ovs_callback_object->set_input_structure(
*          input = ls_search_input ).


    WHEN if_wd_ovs=>co_phase_2.
*   If phase 1 is implemented, use the field input for the
*   selection of the table.
*   If phase 1 is omitted, use values from your own context.

      IF ovs_callback_object->query_parameters IS NOT BOUND.
******** TODO exception handling
      ENDIF.
*      assign ovs_callback_object->query_parameters->*
*                              to <ls_query_params>.
*      if not <ls_query_params> is assigned.
********* TODO exception handling
*      endif.

*     call business logic for a table of possible values
*     lt_select_list = ???

      ovs_callback_object->context_element->get_static_attributes(
          IMPORTING static_attributes = ls_stpo ).
*      lv_matnr = ls_mast-matnr."ls_stpo-idnrk.
      lo_nd_mast->get_attribute( EXPORTING name = 'WERKS' IMPORTING value = lv_werks ).
      lo_nd_mast->get_attribute( EXPORTING name = 'MATNR' IMPORTING value = lv_matnr ).

      SELECT SINGLE beskz ,
                    sobsl FROM marc
                          INTO ( @DATA(lv_beskz) , @DATA(lv_sobsl) )
                          WHERE matnr = @lv_matnr
                          AND   werks = @lv_werks.

      SELECT a~lgort
             b~lgobe FROM /inowits/plnt_sl AS a
                     INNER JOIN t001l AS b ON b~lgort = a~lgort
                     INTO TABLE lt_select_list
                     WHERE a~werks = lv_werks
                     AND   a~beskz = lv_beskz
                     AND   a~sobsl = lv_sobsl
                     AND   b~werks = lv_werks.


**      SELECT DISTINCT a~lgort
**                      a~lgobe FROM t001l AS a
**                              INNER JOIN mard AS b ON a~lgort = b~lgort
**                              INTO TABLE lt_select_list
**                              WHERE b~matnr = lv_matnr
**                              AND b~werks = lv_werks
**                              AND a~werks = lv_werks.

      ovs_callback_object->set_output_table( output = lt_select_list ).


    WHEN if_wd_ovs=>co_phase_3.
*   apply result

      IF ovs_callback_object->selection IS NOT BOUND.
******** TODO exception handling
      ENDIF.

      ASSIGN ovs_callback_object->selection->* TO <ls_selection>.
      IF <ls_selection> IS ASSIGNED.
        ovs_callback_object->context_element->set_attribute(
                               name  = `LGORT`
                               value = <ls_selection>-lgort ).
*      or
*        ovs_callback_object->context_element->set_static_attributes(
*                               static_attributes = <ls_selection> ).

      ENDIF.
  ENDCASE.
  "**********************************************************************************
  "**********************************************************************************
  "**********************************************************************************
* declare data structures for the fields to be displayed and
* for the table columns of the selection list, if necessary
*  types:
*    begin of lty_stru_input,
**   add fields for the display of your search input here
*      field1 type string,
*    end of lty_stru_input.
**  types:
**    begin of lty_stru_list,
**   add fields for the selection list here
**      lgort type string,
**      lgobe TYPE lgobe,
**    end of lty_stru_list.
**
**  data:
**        ls_search_input  type lty_stru_input,
**        lt_select_list   type standard table of lty_stru_list,
**        ls_text          type wdr_name_value,
**        lt_label_texts   type wdr_name_value_list,
**        lt_column_texts  type wdr_name_value_list,
**        lv_window_title  type string,
**        lv_table_header  type string.
**
**  field-symbols:
**                 <ls_query_params> type lty_stru_input,
**                 <ls_selection>    type lty_stru_list.
**
**  DATA lv_matnr TYPE matnr.
**  DATA lv_werks TYPE werks_d.
**  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
**  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
**  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
**
**  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
**  lo_el_stpo = lo_nd_stpo->get_element( ).
**
**  lo_nd_mast->get_attribute( EXPORTING name = 'WERKS' IMPORTING VALUE = lv_werks ).
**  lo_el_stpo->get_attribute( EXPORTING name = 'IDNRK' IMPORTING VALUE = lv_matnr ).
**  case ovs_callback_object->phase_indicator.
**
**    when if_wd_ovs=>co_phase_0.  "configuration phase, may be omitted
**   in this phase you have the possibility to define the texts,
**   if you do not want to use the defaults (DDIC-texts)
**
**      ls_text-name = `FIELD1`.  "must match a field name of search
**      ls_text-value = `MYTEXT`. "wd_assist->get_text( `001` ).
**      insert ls_text into table lt_label_texts.
**
**      ls_text-name = `COLUMN1`.  "must match a field in list structure
**      ls_text-value = `MYTEXT2`. "wd_assist->get_text( `002` ).
**      insert ls_text into table lt_column_texts.
**
**      lv_window_title = wd_assist->get_text( `003` ).
**      lv_table_header = wd_assist->get_text( `004` ).
**
**      ovs_callback_object->set_configuration(
**                label_texts  = lt_label_texts
**                column_texts = lt_column_texts
**                window_title = lv_window_title
**                table_header = lv_table_header ).
**
**
**    when if_wd_ovs=>co_phase_1.  "set search structure and defaults
**   In this phase you can set the structure and default values
**   of the search structure. If this phase is omitted, the search
**   fields will not be displayed, but the selection table is
**   displayed directly.
**   Read values of the original context (not necessary, but you
**   may set these as the defaults). A reference to the context
**   element is available in the callback object.
**
**      ovs_callback_object->context_element->get_static_attributes(
**          importing static_attributes = ls_search_input ).
***     pass the values to the OVS component
**      ovs_callback_object->set_input_structure(
**          input = ls_search_input ).
**
**
**    when if_wd_ovs=>co_phase_2.
**   If phase 1 is implemented, use the field input for the
**   selection of the table.
**   If phase 1 is omitted, use values from your own context.
**
**      if ovs_callback_object->query_parameters is not bound.
********* TODO exception handling
**      endif.
**      assign ovs_callback_object->query_parameters->*
**                              to <ls_query_params>.
**      if not <ls_query_params> is assigned.
********** TODO exception handling
**      endif.
**
**     call business logic for a table of possible values
**     lt_select_list = ???
**
**
**SELECT DISTINCT mard~lgort lgobe
**  FROM mard INNER JOIN t001l
**  on mard~lgort eq t001l~lgort
**      INTO TABLE lt_select_list
**  WHERE matnr = lv_matnr
**  AND mard~werks = lv_werks.
**      WHERE werks EQ lv_werks.
**
**      ovs_callback_object->set_output_table( output = lt_select_list ).
**
**
**    when if_wd_ovs=>co_phase_3.
**   apply result
**
**      if ovs_callback_object->selection is not bound.
********* TODO exception handling
**      endif.
**
**      assign ovs_callback_object->selection->* to <ls_selection>.
**      if <ls_selection> is assigned.
**        ovs_callback_object->context_element->set_attribute(
**                               name  = `LGORT`
**                               value = <ls_selection>-lgort ).
**      or
**        ovs_callback_object->context_element->set_static_attributes(
**                               static_attributes = <ls_selection> ).
**
**      endif.
**  endcase.

endmethod.

endclass.
 