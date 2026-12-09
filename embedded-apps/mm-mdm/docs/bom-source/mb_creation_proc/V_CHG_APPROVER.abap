*=====================================================================*
* Intf.: if_v_chg_approver  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_CHG_APPROVER> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160755
*=====================================================================*
interface if_v_chg_approver.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
  constants:
    wdctx_bomtext type string value `BOMTEXT`.
  types:
    begin of Element_bomtext,
      BOM_TEXT  type STRING,
      ALTER_TEXT  type STRING,
    end of Element_bomtext,  "#EC NEEDED
    Elements_bomtext type 
       standard table of Element_bomtext
       with default key. "#EC NEEDED
  constants:
    wdctx_btn_visi type string value `BTN_VISI`.
  types:
    begin of Element_btn_visi,
      SHOW  type WDY_BOOLEAN,
      HIDE  type WDY_BOOLEAN,
    end of Element_btn_visi,  "#EC NEEDED
    Elements_btn_visi type 
       standard table of Element_btn_visi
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
    wdctx_roadmap type string value `ROADMAP`.
  types:
    begin of Element_roadmap,
      STEP  type STRING,
    end of Element_roadmap,  "#EC NEEDED
    Elements_roadmap type 
       standard table of Element_roadmap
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
    wdctx_visibility type string value `VISIBILITY`.
  types:
    begin of Element_visibility,
      HEADER  type WDY_BOOLEAN,
    end of Element_visibility,  "#EC NEEDED
    Elements_visibility type 
       standard table of Element_visibility
       with default key. "#EC NEEDED
  constants:
    wdctx_visible type string value `VISIBLE`.
  types:
    begin of Element_visible,
      TIMER  type WDY_BOOLEAN,
      VISI_COM_TC  type WDY_BOOLEAN,
      VISI_COM_UWL  type WDY_BOOLEAN,
    end of Element_visible,  "#EC NEEDED
    Elements_visible type 
       standard table of Element_visible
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

  methods Get_alt_bom_text_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_bom_text_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_collapse_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_detailed_view_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_get_data_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_header_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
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
  methods Get_reject_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_resend_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_save_Act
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
  methods Get_plant_sel_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_plant_selection_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gj60hj3dvzew>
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
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <create_ui>
**********
  methods  wd_cpifc_create_ui
    returning
      value(Result) type ref to /inowits/iwci_mb_create_ui.      "#EC NEEDED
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
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <create_ui>
**********
  methods  wd_cpuse_create_ui
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEMAIN_OUT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONALT_BOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOLLAPSE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDETAILED_VIEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHEADER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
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
  methods ONACTIONPLANT_SEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_SELECTION
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONRESEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE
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

  methods Fire_complete_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    GO_WINDOW  type Ref to if_Wd_Window.
endinterface.
*=====================================================================*
* Class: CL_V_CHG_APPROVER_Ctr
* Purp.: definitions for application defined methods of controller
*        V_CHG_APPROVER (VIEW)
* UDate: 20261208 160755
*=====================================================================*
class CL_V_CHG_APPROVER_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_CHG_APPROVER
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

  methods HANDLEMAIN_OUT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONALT_BOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_TEXT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOLLAPSE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONDETAILED_VIEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONGET_DATA
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHEADER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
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
  methods ONACTIONPLANT_SEL
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_SELECTION
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREJECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONRESEND
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSAVE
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
    wd_This             type ref to IF_V_CHG_APPROVER,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_CHG_APPROVER_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_CHG_APPROVER> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160755
*=====================================================================*
class CL_V_CHG_APPROVER_Ctr implementation.
 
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

  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap TYPE wd_this->element_roadmap.

  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).

  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_APP_CP_CP' ).


  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_btn_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'BTN_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_true ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'HIDE'
    value = abap_false ).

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
      WHERE matnr EQ ls_mast-matnr.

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


**************** Read Coments based on Object ID *********************
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.

  l_comp_usage = wd_this->wd_cpuse_comment_object( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

  wd_comp_controller->gv_m_comm->call_init(  iv_app_name   = 'BOM'
                                  iv_object_id  = ' '
                                  iv_width = '768' ).


*  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
*  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.
*
*  lo_cmp_usage =   wd_this->wd_cpuse_r_comment( ).
*
*  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
*    lo_cmp_usage->create_component( ).
*  ENDIF.
*
*  lo_interfacecontroller =   wd_this->wd_cpifc_r_comment( ).
*
*  lo_interfacecontroller->call_init(
*    iv_app_name = 'MCC'                      " string
**     iv_key =                            " string
*    iv_object_id = ''                     " string
*  ).


  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).


  DATA lv_trans TYPE string.
  DATA lv_obj_id TYPE string.
*  lv_obj_id = lv_trans.
  DATA lv_username    TYPE          string.
*  wd_comp_controller->gv_user = sy-uname.
  lv_username = sy-uname."wd_comp_controller->gv_user.


  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = ''"lv_obj_id
                                    iv_username   = lv_username
                                    iv_width      = '800' ).




ENDMETHOD.

METHOD wddomodifyview .

  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_mast.

  DATA ln_text   TYPE REF TO if_wd_context_node.
  DATA le_text   TYPE REF TO if_wd_context_element.
  DATA ls_text   TYPE        wd_this->element_text.

  DATA lv_maktx  TYPE        maktx.
  DATA lv_plant  TYPE        wtext.
  DATA lv_antxt  TYPE        antxt.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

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
      WHERE matnr EQ ls_mast-matnr.

    IF lv_maktx IS NOT INITIAL.

      le_text->set_attribute(
        EXPORTING
          name = 'MAKTX'
          value = lv_maktx ).

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct Material number'
          element        = le_mast
          attribute_name = 'MATNR'.

      ln_text->invalidate( ).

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

    ELSE.

* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct plant'
          element        = le_mast
          attribute_name = 'WERKS'.

      ln_text->invalidate( ).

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

    ELSE.
* report message
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter the correct BOM usage'
          element        = le_mast
          attribute_name = 'STLAN'.

      ln_text->invalidate( ).

    ENDIF.

  ENDIF.

  DATA lv_stlal TYPE stalt.

*  IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL.
*
*    SELECT MAX( stlal ) FROM mast
*      INTO lv_stlal
*     WHERE matnr EQ ls_mast-matnr
*       AND werks EQ ls_mast-werks.
*
*    lv_stlal = lv_stlal + 1.
*
*    IF lv_stlal IS NOT INITIAL.
*
*      le_mast->set_attribute(
*        EXPORTING
*          name = 'STLAL'
*          value = lv_stlal ).
*
*      IF lv_stlal NE 1.
*
*        le_mast->set_attribute(
*          EXPORTING
*            name = 'TETYP'
*            value = 'M' ).
*
*        le_text->set_attribute(
*          EXPORTING
*            name  = 'TETYP_T'
*            value = 'Multiple BOM' ).
*
*      ENDIF.
*
*    ENDIF.
*
*    EXIT.
*
*  ENDIF.
*
*  IF ls_mast-matnr IS NOT INITIAL.
*
*    SELECT MAX( stlal ) FROM mast
*      INTO lv_stlal
*     WHERE matnr EQ ls_mast-matnr.
*
*    lv_stlal = lv_stlal + 1.
*
*  ENDIF.
*
*  IF lv_stlal IS NOT INITIAL.
*
*    le_mast->set_attribute(
*      EXPORTING
*        name = 'STLAL'
*        value = lv_stlal ).
*
*    IF lv_stlal NE 1.
*
*      le_mast->set_attribute(
*        EXPORTING
*          name = 'TETYP'
*          value = 'M' ).
*
*      le_text->set_attribute(
*        EXPORTING
*          name  = 'TETYP_T'
*          value = 'Multiple BOM' ).
*
*    ENDIF.
*
*  ENDIF.
*

MOVE 'A' TO wd_comp_controller->gv_level.

wd_comp_controller->make_views_read_only( ).

ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEMAIN_OUT . "#EC NEEDED
endmethod.

method ONACTIONALT_BOM_TEXT .
DATA lo_window_manager TYPE REF TO if_wd_window_manager.
DATA lo_api_component  TYPE REF TO if_wd_component.
DATA lo_window         TYPE REF TO if_wd_window.

lo_api_component  = wd_comp_controller->wd_get_api( ).
lo_window_manager = lo_api_component->get_window_manager( ).
lo_window         = lo_window_manager->create_window(
                   window_name            = 'W_ALTTEXT'
*                  title                  =
*                  close_in_any_case      = abap_true
                   message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                  close_button           = abap_true
                   button_kind            = if_wd_window=>co_buttons_ok
                   message_type           = if_wd_window=>co_msg_type_none
                   default_button         = if_wd_window=>co_button_ok
                   ).

lo_window->open( ).

endmethod.

method ONACTIONBOM_TEXT .
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                     window_name            = 'W_BOMTEXT'
*                    title                  =
*                    close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                    close_button           = abap_true
                     button_kind            = if_wd_window=>co_buttons_ok
                     message_type           = if_wd_window=>co_msg_type_none
                     default_button         = if_wd_window=>co_button_ok
                     ).

  lo_window->open( ).

endmethod.

METHOD onactioncollapse .

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name  = 'HEADER'
      value = abap_false ).

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_btn_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'BTN_VISI' ).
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

METHOD onactiondetailed_view .

  DATA ln_visibility TYPE REF TO if_wd_context_node.
  DATA le_visibility TYPE REF TO if_wd_context_element.
  DATA ls_visibility TYPE        wd_this->element_visibility.

  ln_visibility = wd_context->get_child_node( name = 'VISIBILITY' ).
  le_visibility = ln_visibility->get_element( ).

  le_visibility->set_attribute(
    EXPORTING
      name  = 'HEADER'
      value = abap_true ).

  DATA ln_btn_visi TYPE REF TO if_wd_context_node.
  DATA le_btn_visi TYPE REF TO if_wd_context_element.
  DATA ls_btn_visi TYPE        wd_this->element_btn_visi.

  ln_btn_visi = wd_context->get_child_node( name = 'BTN_VISI' ).
  le_btn_visi = ln_btn_visi->get_element( ).

  le_btn_visi->set_attribute(
  EXPORTING
    name = 'SHOW'
    value = abap_true ).

*  le_btn_visi->set_attribute(
*  EXPORTING
*    name = 'HIDE'
*    value = abap_true ).


  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window_for_cmp_usage(
                     interface_view_name    = 'W_HEADER'
                     component_usage_name   = 'CREATE_UI'
*                    title                  =
*                    close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                     button_kind            = if_wd_window=>co_buttons_ok
*                     message_type           = if_wd_window=>co_msg_type_none
*                     default_button         = if_wd_window=>co_button_ok
                     ).

  lo_window->open( ).


ENDMETHOD.

METHOD onactionget_data .

  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA lv_trans_c     TYPE string.
  DATA lv_trans       TYPE        /inowits/transid.

  ln_transaction = wd_context->get_child_node( name = 'TRANSACTION' ).
  le_transaction = ln_transaction->get_element( ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  lv_trans = ls_transaction-trans_id.

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA ls_mast_ret TYPE bapiret2.

  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.

  DATA lt_stko_t   TYPE TABLE OF /inowits/mb_stko_st.
  DATA lt_stpo_t   TYPE TABLE OF /inowits/mb_stpo_st.
  DATA lt_stpu_t   TYPE TABLE OF /inowits/mb_stpu_st.
  DATA lt_mast_t   TYPE TABLE OF /inowits/mb_mast_st.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  DATA ln_stpo      TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
  le_stpo = ln_stpo->get_element( ).

  DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
  DATA le_stpo_in    TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
  le_stpo_in = ln_stpo_in->get_element( ).

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
  le_stpu = ln_stpu->get_element( ).

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  DATA lv_draft     TYPE        i.
  DATA lv_obj_id    TYPE        string.

  MOVE lv_trans TO wd_comp_controller->gv_trans.

  CREATE OBJECT lo_stpo.

  ls_stpo_st-transid = lv_trans.

  CALL METHOD lo_stpo->read
    EXPORTING
      i_stpo   = ls_stpo_st
    IMPORTING
      e_return = ls_stpo_ret
      et_stpo  = lt_stpo_t.

  IF ls_stpo_ret-type = 'E'.

  ELSE.


    READ TABLE lt_stpo_t INTO ls_stpo_st WITH KEY transid = lv_trans.
    IF sy-subrc = 0.

      DATA ln_item_text  TYPE REF TO if_wd_context_node.
      DATA le_item_text  TYPE REF TO if_wd_context_element.
      DATA ls_item_text  TYPE        wd_this->element_item_text.

      ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
      le_item_text = ln_item_text->get_element( ).

      IF ls_stpo_st-item_text IS NOT INITIAL.

        le_item_text->set_attribute(
          EXPORTING
            name  = 'ITEM'
            value = ls_stpo_st-item_text ).

      ENDIF.

    ENDIF.

    ln_stpo->bind_table( lt_stpo_t ).

    LOOP AT lt_stpo_t INTO ls_stpo_st.

      MOVE-CORRESPONDING ls_stpo_st TO ls_stpo_in.
      APPEND ls_stpo_in TO lt_stpo_in.

    ENDLOOP.

    ln_stpo_in->bind_table( lt_stpo_in ).

  ENDIF.

  CREATE OBJECT lo_stpu.

  ls_stpu_st-transid = lv_trans.

  CALL METHOD lo_stpu->read
    EXPORTING
      i_stpu   = ls_stpu_st
    IMPORTING
      e_return = ls_stpu_ret
      et_stpu  = lt_stpu_t.

  IF ls_stpu_ret-type = 'E'.

  ELSE.
    DELETE ADJACENT DUPLICATES FROM lt_stpu_t COMPARING uposz.
    ln_stpu->bind_table( lt_stpu_t ).

  ENDIF.

  CREATE OBJECT lo_stko.

  ls_stko_st-transid = lv_trans.

  CALL METHOD lo_stko->read
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret
      et_stko  = lt_stko_t.

  IF ls_stko_ret-type = 'E'.

  ELSE.

    READ TABLE lt_stko_t INTO ls_stko WITH KEY transid = lv_trans.
    IF sy-subrc = 0.

      DATA ln_bom_text  TYPE REF TO if_wd_context_node.
      DATA le_bom_text  TYPE REF TO if_wd_context_element.
      DATA ls_bom_text  TYPE        wd_this->element_bomtext.

      ln_bom_text = wd_context->get_child_node( name = wd_this->wdctx_bomtext ).
      le_bom_text = ln_bom_text->get_element( ).

      IF ls_stko-bom_ltext IS NOT INITIAL.

        le_bom_text->set_attribute(
          EXPORTING
            name  = 'BOM_TEXT'
            value = ls_stko-bom_ltext ).

      ENDIF.

      IF ls_stko-bom_altext IS NOT INITIAL.

        le_bom_text->set_attribute(
          EXPORTING
            name  = 'ALTER_TEXT'
            value = ls_stko-bom_altext ).

      ENDIF.

    ENDIF.
    ln_stko->bind_table( lt_stko_t ).

  ENDIF.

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

    DATA ln_text TYPE REF TO if_wd_context_node.
    DATA le_text TYPE REF TO if_wd_context_element.
    DATA ls_text TYPE        wd_this->element_text.

    ln_text = wd_context->get_child_node( name = wd_this->wdctx_text ).
    le_text = ln_text->get_element( ).

    READ TABLE lt_mast_t INTO ls_mast WITH KEY tetyp = 'M'.
    IF sy-subrc = 0.

      le_text->set_attribute(
        EXPORTING
          name = 'TETYP_T'
          value = 'Multiple BOM' ).

    ENDIF.

    ln_mast->bind_table( lt_mast_t ).

  ENDIF.


*  DATA lv_trans_c TYPE string.

  lv_trans_c = ls_transaction-trans_id.
  wd_comp_controller->init_obj( lv_trans_c ).


  DATA lv_username    TYPE          string.
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.
*  DATA lv_obj_id TYPE string.

*  lv_username = wd_comp_controller->gv_user.
  lv_username = sy-uname."wd_comp_controller->gv_user.

  lv_obj_id = lv_trans_c.
  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

*

  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
                                        iv_object_id  = lv_obj_id
                                        iv_username   = lv_username ).

*
  wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                        iv_object_id  = lv_obj_id
                                        iv_username   = lv_username
                                        iv_width   = '800' ).



*    wd_this->gv_m_pre_attach->invalidate( ).
*    wd_this->gv_m_pre_attach->set_read( iv_read = '-' ).

ENDMETHOD.

method ONACTIONHEADER . "#EC NEEDED
endmethod.

method ONACTIONHELP .

  DATA: l_api_componentcontroller TYPE REF TO if_wd_component.
  DATA l_appl TYPE REF TO if_wd_application.

  l_api_componentcontroller = wd_comp_controller->wd_get_api( ).
  l_appl = l_api_componentcontroller->get_application( ).

  l_appl->open_help_center( ).

endmethod.

method ONACTIONITEM . "#EC NEEDED
endmethod.

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONOK . "#EC NEEDED
endmethod.

method ONACTIONPLANT_SEL .

  wd_this->go_window->close( ).

endmethod.

method ONACTIONPLANT_SELECTION .

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA lt_buttons        TYPE wdr_popup_button_list.
  DATA ls_canc_action    TYPE wdr_popup_button_action.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  lo_api_component           = wd_comp_controller->wd_get_api( ).
  lo_window_manager          = lo_api_component->get_window_manager( ).
  ls_canc_action-action_name = '*'.
  lt_buttons                 = lo_window_manager->get_buttons_ok(
   ).

  lo_window                  = lo_window_manager->create_and_open_popup(
      window_name          = 'W_PLANT_SEL'
      title                = ''
      message_type         = if_wd_window=>co_msg_type_none
      message_display_mode = if_wd_window=>co_msg_display_mode_selected
      buttons              = lt_buttons
      cancel_action        = ls_canc_action

  ).

  l_api = wd_this->wd_get_api( ).

  lo_window->subscribe_to_button_event( EXPORTING action_name = 'PLANT_SEL'
                                                  action_view = l_api
                                                  button = if_wd_window=>co_button_ok ).

  lo_window->open( ).

  MOVE lo_window TO wd_this->go_window.


endmethod.

METHOD onactionreject .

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


  "added by vishali

  wd_comp_controller->read_comment(
   IMPORTING
     ev_comment = DATA(lv_comment) ).

  IF lv_comment IS INITIAL.

    CALL METHOD l_msg_manage->report_error_message
      EXPORTING
        message_text = 'Please enter comments'.
    EXIT.
  ENDIF.

  "ends

  wd_comp_controller->gv_m_comm->is_filled(
  IMPORTING
    ex_is_empty = lv_com_status ).


*  IF lv_com_status EQ 'X'. " Check for comment status
*
**     Display report message
*    CALL METHOD l_msg_manage->report_error_message
*      EXPORTING
*        message_text = 'Please enter comments'.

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

  l_popup->open( ).

*  ENDIF.


ENDMETHOD.

METHOD onactionresend .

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

*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_no
*    action_name = 'NO'
*    action_view = l_api
*    is_default_button = abap_false ).

  l_popup->open( ).

*  ENDIF.


ENDMETHOD.

method ONACTIONSAVE . "#EC NEEDED
endmethod.

METHOD onactionsubmit .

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

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lv_gv_flag1 TYPE wdy_boolean.
  lv_gv_flag1 = lo_interfacecontroller->validation_all(
  ).

  IF lv_gv_flag1 = 'X'.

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

    INSERT `Do you want to Approve the Request,Please click YES to Continue No to Cancel?` INTO TABLE l_text.

    l_popup = l_window_manager->create_popup_to_confirm(
    text = l_text
    button_kind = if_wd_window=>co_buttons_yesno
    message_type = if_wd_window=>co_msg_type_question
    window_title = 'Submit:  Confirmation'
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

  ENDIF.
ENDMETHOD.

METHOD onactionyes .

  wd_comp_controller->bapi_chg_update( iv_status = 'SUBMIT' ).

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lv_trans         TYPE        /inowits/transid.

  DATA lv_gl            TYPE string.

  DATA lv_return        TYPE string.

  MOVE wd_comp_controller->gv_bom TO lv_gl.
  MOVE wd_comp_controller->gv_trans TO lv_trans.

  MOVE wd_comp_controller->gv_return TO lv_return.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.
  DATA lv_comm TYPE string.
  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

  lo_cmp_usage =   wd_this->wd_cpuse_comment_object( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_comment_object( ).

  lo_interfacecontroller->read(
     IMPORTING
       comments =  lv_comm  ).


  IF lv_gl IS NOT INITIAL. "lv_gl IS INITIAL

    l_comp_usage = wd_this->wd_cpuse_attachment( ).
    IF l_comp_usage->has_active_component( ) IS INITIAL.
      l_comp_usage->create_component( ).
    ENDIF.

    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).

    lv_obj_id = lv_trans.

    DATA lv_username TYPE string.

    lv_username = sy-uname.

***    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
***    iv_key = 'TEST'
***    iv_object_id  = 'test'"lv_obj_id
***    iv_username   = lv_username )."'WITS' ).
***
    DATA lv_trans_com TYPE string.
***
***    wd_comp_controller->create_comm( lv_trans_com ).

*******************************************************************************************
    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
    obj_id    = lv_obj_id ).

    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
    iv_key        = ' '
    iv_object_id  = lv_obj_id
    iv_username   = lv_username ).

    wd_comp_controller->gv_m_attach->invalidate( ).
    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).

*    wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
*                                                 iv_object_id  = lv_obj_id
*                                                 iv_username   = lv_username
*                                                 iv_width       = '800' ).


    lv_trans_com = lv_trans.
    wd_comp_controller->create_comm( lv_trans_com ).
*******************************************************************************************
**************Started By Abinash(23.02.2025)**************
  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  DATA lo_el_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE wd_this->element_stko.
  DATA lv_stktx TYPE wd_this->element_stko-stktx.
  lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  lo_el_stko = lo_nd_stko->get_element( ).
  lo_el_stko->get_attribute(
    EXPORTING
      name =  `STKTX`
    IMPORTING
      value = lv_stktx ).
**************Ended By Abinash(23.02.2025)**************

    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

    DATA ls_receivers TYPE /inowits/p_alert_agent.
    DATA ls_keyvalues TYPE /inowits/p_key_values.
    DATA lv_subject   TYPE string.
    DATA lv_msg   TYPE string.

    APPEND LINES OF wd_comp_controller->gt_receivers TO lt_receivers.
    IF lt_receivers IS INITIAL.

      MOVE wd_comp_controller->gv_init_mail TO ls_receivers-reciever.
      APPEND ls_receivers TO lt_receivers.
      CLEAR ls_receivers.

    ENDIF.

    SHIFT ls_mast-matnr LEFT DELETING LEADING '0'.
    SHIFT lv_trans LEFT DELETING LEADING '0'.

    ls_keyvalues-object_key = 'LV_SUBJECT'.
*    CONCATENATE 'BOM Change - Material' ls_mast-matnr
*         ',Plant' ls_mast-werks ', Usage' ls_mast-stlan
*    INTO lv_subject  SEPARATED BY space.
    CONCATENATE 'BOM Change req with ref Trans ID: ' lv_trans
        INTO lv_subject  SEPARATED BY space.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    "added by vishali
    CONCATENATE 'BOM change request with trans ID'  lv_trans
    'has been Approved Successfully.' INTO lv_msg  SEPARATED BY space.
    ls_keyvalues-object_key = 'LV_MSG'.
    ls_keyvalues-object_value = lv_msg.
    APPEND ls_keyvalues TO lt_keyvalues.

*    ls_keyvalues-object_key = 'LV_SUBJECT1'.
*    CONCATENATE ', alternate' ls_mast-stlal ': Trans ID' lv_trans
*    'is approved'
*    INTO lv_subject  SEPARATED BY space.
*    ls_keyvalues-object_value = lv_subject.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
*    ls_keyvalues-object_key = 'LV_BODY1'.
*    ls_keyvalues-object_value = lv_subject.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
    "ends
*******************Started By Abinash(23.02.2026)*********************
  ls_keyvalues-object_key = 'STKTX'.
  ls_keyvalues-object_value = lv_stktx.
  APPEND ls_keyvalues TO lt_keyvalues.
*******************Ended By Abinash(23.02.2026)************************
    ls_keyvalues-object_key = 'MATNR'.
    ls_keyvalues-object_value = ls_mast-matnr.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'WERKS'.
    ls_keyvalues-object_value = ls_mast-werks.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'STLAN'.
    ls_keyvalues-object_value = ls_mast-stlan.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'STLAL'.
    ls_keyvalues-object_value = ls_mast-stlal.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key = 'COMMENTS'.
    ls_keyvalues-object_value = lv_comm.
    APPEND ls_keyvalues TO lt_keyvalues.

    CALL FUNCTION '/INOWITS/P_ALERT'
      EXPORTING
        iv_alert_template  = '/INOWITS/P_MDM_B'
*       IV_APP_NAME        =
        iv_subject         = 'Bill of Material Change'
*   IMPORTING
*       ES_RETURN          =
      TABLES
        it_reciever_detail = lt_receivers
        it_key_value       = lt_keyvalues.

    wd_this->fire_complete_plg( ).

*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).

*    CONCATENATE 'Bill of Material created successfully : ' lv_gl 'and Transaction ID is' lv_trans
*      INTO l_text1.

*    INSERT l_text1 INTO TABLE l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text = l_text
*    button_kind = if_wd_window=>co_buttons_ok
*    message_type = if_wd_window=>co_msg_type_question
*    window_title = 'Submit:  Confirmation'
*    window_position = if_wd_window=>co_center ).
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*    l_popup->open( ).

  ELSE.

    l_cmp_api = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

    CONCATENATE 'Error In BOM: ' lv_return ' ' " 'and Transaction ID is' lv_trans
      INTO l_text1.

    INSERT l_text1 INTO TABLE l_text.

    l_popup = l_window_manager->create_popup_to_confirm(
    text = l_text
    button_kind = if_wd_window=>co_buttons_ok
    message_type = if_wd_window=>co_msg_type_question
    window_title = 'Submit:  Error'
    window_position = if_wd_window=>co_center ).

    l_api = wd_this->wd_get_api( ).

    l_popup->subscribe_to_button_event(
    button = if_wd_window=>co_button_ok
    action_name = 'OK'
    action_view = l_api
    is_default_button = abap_true ).

    l_popup->open( ).

  ENDIF.
  "************************************************************************
  "************************************************************************
  "************************************************************************
*  wd_comp_controller->bapi_chg_update( iv_status = 'SUBMIT' ).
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
*  DATA lv_gl            TYPE string.
*
*  DATA lv_return        TYPE string.
*
*  MOVE wd_comp_controller->gv_bom TO lv_gl.
*  MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*  MOVE wd_comp_controller->gv_return TO lv_return.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_obj_id          TYPE string.
*
*
*  IF lv_gl IS NOT INITIAL. "lv_gl IS INITIAL
*
*    l_comp_usage = wd_this->wd_cpuse_attachment( ).
*    IF l_comp_usage->has_active_component( ) IS INITIAL.
*      l_comp_usage->create_component( ).
*    ENDIF.
*
*    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
*
*    lv_obj_id = lv_trans.
*
*    DATA lv_username TYPE string.
*
*    lv_username = sy-uname.
*
****    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
****    iv_key = 'TEST'
****    iv_object_id  = 'test'"lv_obj_id
****    iv_username   = lv_username )."'WITS' ).
****
*    DATA lv_trans_com TYPE string.
****
****    wd_comp_controller->create_comm( lv_trans_com ).
*
********************************************************************************************
*    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*    obj_id    = lv_obj_id ).
*
*    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*    iv_key        = ' '
*    iv_object_id  = lv_obj_id
*    iv_username   = lv_username ).
*
*    wd_comp_controller->gv_m_attach->invalidate( ).
*    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
**    wd_comp_controller->gv_m_attach->call_init(  iv_app_name   = 'BOM'
**                                                 iv_object_id  = lv_obj_id
**                                                 iv_username   = lv_username
**                                                 iv_width       = '800' ).
*
*
*    lv_trans_com = lv_trans.
*    wd_comp_controller->create_comm( lv_trans_com ).
********************************************************************************************
*
*
*    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*    DATA ls_receivers TYPE /inowits/p_alert_agent.
*    DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
**    ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
**    APPEND ls_receivers TO lt_receivers.
*
*
*    ls_keyvalues-object_key = 'TRANS_ID'.
*    ls_keyvalues-object_value = lv_trans.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
*
*    CALL FUNCTION '/INOWITS/P_ALERT'
*     EXPORTING
*       iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*       iv_subject               = 'Bill of Material Change'
**   IMPORTING
**     ES_RETURN                =
*     TABLES
*       it_reciever_detail       = lt_receivers
*       it_key_value             = lt_keyvalues.
*
*    wd_this->fire_complete_plg( ).
*
**    l_cmp_api = wd_comp_controller->wd_get_api( ).
**    l_window_manager = l_cmp_api->get_window_manager( ).
*
**    CONCATENATE 'Bill of Material created successfully : ' lv_gl 'and Transaction ID is' lv_trans
**      INTO l_text1.
*
**    INSERT l_text1 INTO TABLE l_text.
**
**    l_popup = l_window_manager->create_popup_to_confirm(
**    text = l_text
**    button_kind = if_wd_window=>co_buttons_ok
**    message_type = if_wd_window=>co_msg_type_question
**    window_title = 'Submit:  Confirmation'
**    window_position = if_wd_window=>co_center ).
**
**    l_api = wd_this->wd_get_api( ).
**
**    l_popup->subscribe_to_button_event(
**    button = if_wd_window=>co_button_ok
**    action_name = 'OK'
**    action_view = l_api
**    is_default_button = abap_true ).
**
**    l_popup->open( ).
*
*  ELSE.
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
*    CONCATENATE 'Error In BOM: ' lv_return ' ' " 'and Transaction ID is' lv_trans
*      INTO l_text1.
*
*    INSERT l_text1 INTO TABLE l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text = l_text
*    button_kind = if_wd_window=>co_buttons_ok
*    message_type = if_wd_window=>co_msg_type_question
*    window_title = 'Submit:  Error'
*    window_position = if_wd_window=>co_center ).
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*    l_popup->open( ).
*
*  ENDIF.

ENDMETHOD.

METHOD onactionyes_reject .
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA lv_trans         TYPE        /inowits/transid.

  DATA lv_gl            TYPE string.

  DATA lv_return        TYPE string.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.
  DATA ln_visible  TYPE REF TO if_wd_context_node.

  DATA lv_final .

  DATA lv_username TYPE string.

  CLEAR wd_comp_controller->gv_return.

  wd_comp_controller->bapi_update(
  EXPORTING
    iv_status = 'REJECT'
  IMPORTING
    ev_final = lv_final ).

  MOVE wd_comp_controller->gv_bom TO lv_gl.
  MOVE wd_comp_controller->gv_trans TO lv_trans.

  MOVE wd_comp_controller->gv_return TO lv_return.


  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).


  IF lv_return IS INITIAL.

    lv_obj_id = lv_trans.
    lv_username = sy-uname.

    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
    obj_id    = lv_obj_id ).

    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
    iv_key        = ' '
    iv_object_id  = lv_obj_id
    iv_username   = lv_username ).

    wd_comp_controller->gv_m_attach->invalidate( ).
    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).


    DATA lv_trans_com TYPE string.

    wd_comp_controller->create_comm( lv_trans_com ).
**************Started By Abinash(23.02.2025)**************
  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  DATA lo_el_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE wd_this->element_stko.
  DATA lv_stktx TYPE wd_this->element_stko-stktx.
  lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  lo_el_stko = lo_nd_stko->get_element( ).
  lo_el_stko->get_attribute(
    EXPORTING
      name =  `STKTX`
    IMPORTING
      value = lv_stktx ).
**************Ended By Abinash(23.02.2025)**************

    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

    DATA ls_receivers TYPE /inowits/p_alert_agent.
    DATA ls_keyvalues TYPE /inowits/p_key_values.
    DATA lv_subject   TYPE string.
    DATA lv_msg   TYPE string.

    SHIFT ls_mast-matnr LEFT DELETING LEADING '0'.
    SHIFT lv_trans LEFT DELETING LEADING '0'.

    APPEND LINES OF wd_comp_controller->gt_receivers TO lt_receivers.

    ls_keyvalues-object_key = 'LV_SUBJECT'.
    CONCATENATE 'BOM Change - Material' ls_mast-matnr
         ',Plant' ls_mast-werks ', Usage' ls_mast-stlan
    INTO lv_subject  SEPARATED BY space.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    "added by vishali
    CONCATENATE 'BOM change request with trans ID'  lv_trans
      'has been Rejected by' sy-uname INTO lv_msg  SEPARATED BY space.
    ls_keyvalues-object_key = 'LV_MSG'.
    ls_keyvalues-object_value = lv_msg.
    APPEND ls_keyvalues TO lt_keyvalues.

*    ls_keyvalues-object_key = 'LV_SUBJECT1'.
*    CONCATENATE ', alternate' ls_mast-stlal ': Trans ID' lv_trans
*    'is Rejected'
*    INTO lv_subject  SEPARATED BY space.
*    ls_keyvalues-object_value = lv_subject.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
*    ls_keyvalues-object_key = 'LV_BODY1'.
*    ls_keyvalues-object_value = lv_subject.
*    APPEND ls_keyvalues TO lt_keyvalues.
*******************Started By Abinash(23.02.2026)*********************
  ls_keyvalues-object_key = 'STKTX'.
  ls_keyvalues-object_value = lv_stktx.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'MATNR'.
  ls_keyvalues-object_value = ls_mast-matnr.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'WERKS'.
  ls_keyvalues-object_value = ls_mast-werks.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'STLAN'.
  ls_keyvalues-object_value = ls_mast-stlan.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'STLAL'.
  ls_keyvalues-object_value = ls_mast-stlal.
  APPEND ls_keyvalues TO lt_keyvalues.

*  ls_keyvalues-object_key = 'COMMENTS'.
*  ls_keyvalues-object_value = lv_comm.
*  APPEND ls_keyvalues TO lt_keyvalues.
*******************Ended By Abinash(23.02.2026)************************

    CALL FUNCTION '/INOWITS/P_ALERT'
      EXPORTING
        iv_alert_template  = '/INOWITS/P_MDM_B'
*       IV_APP_NAME        =
        iv_subject         = 'Bill of Material Change'
*   IMPORTING
*       ES_RETURN          =
      TABLES
        it_reciever_detail = lt_receivers
        it_key_value       = lt_keyvalues.

    l_cmp_api = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

*    IF lv_final EQ 'X'.

    CONCATENATE 'The Request has been Rejected Successfully and Transaction ID is' lv_trans
    INTO l_text1.

    INSERT l_text1 INTO TABLE l_text.

    ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_false ).

    ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_true ).

    wd_this->fire_complete_plg(
    ).

  ELSE.

    ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_false ).

    ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_false ).

    l_cmp_api = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

    CONCATENATE 'Error In BOM: ' lv_return ' ' " 'and Transaction ID is' lv_trans
    INTO l_text1.

    INSERT l_text1 INTO TABLE l_text.

    l_popup = l_window_manager->create_popup_to_confirm(
    text = l_text
    button_kind = if_wd_window=>co_buttons_ok
    message_type = if_wd_window=>co_msg_type_error
    window_title = 'Submit:  Error'
    window_position = if_wd_window=>co_center ).

    l_api = wd_this->wd_get_api( ).

    l_popup->subscribe_to_button_event(
    button = if_wd_window=>co_button_ok
    action_name = 'OK'
    action_view = l_api
    is_default_button = abap_true ).

    l_popup->open( ).

  ENDIF.
  "********************************************************************************
  "********************************************************************************
  "********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  DATA lv_trans         TYPE        /inowits/transid.
*
*  DATA lv_gl            TYPE string.
*
*  DATA lv_return        TYPE string.
*
*  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*
*  DATA lv_obj_id          TYPE string.
*  DATA ln_visible  TYPE REF TO if_wd_context_node.
*
*  DATA lv_final .
*
*  DATA lv_username TYPE string.
*
*  CLEAR wd_comp_controller->gv_return.
*
*  wd_comp_controller->bapi_update(
*  EXPORTING
*    iv_status = 'REJECT'
*  IMPORTING
*    ev_final = lv_final ).
*
*  MOVE wd_comp_controller->gv_bom TO lv_gl.
*  MOVE wd_comp_controller->gv_trans TO lv_trans.
*
*  MOVE wd_comp_controller->gv_return TO lv_return.
*
*
*  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).
*
*
*  IF lv_return IS INITIAL.
*
*    lv_obj_id = lv_trans.
*    lv_username = sy-uname.
*
*    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*    obj_id    = lv_obj_id ).
*
*    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*    iv_key        = ' '
*    iv_object_id  = lv_obj_id
*    iv_username   = lv_username ).
*
*    wd_comp_controller->gv_m_attach->invalidate( ).
*    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
*
*    DATA lv_trans_com TYPE string.
*
*    wd_comp_controller->create_comm( lv_trans_com ).
*
*
*    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*
*    DATA ls_receivers TYPE /inowits/p_alert_agent.
*    DATA ls_keyvalues TYPE /inowits/p_key_values.
*
*
*    ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
*    APPEND ls_receivers TO lt_receivers.
*
*
*    ls_keyvalues-object_key = 'TRANS_ID'.
*    ls_keyvalues-object_value = lv_trans.
*    APPEND ls_keyvalues TO lt_keyvalues.
*
*
*    CALL FUNCTION '/INOWITS/P_ALERT'
*    EXPORTING
*      iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*      iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*    TABLES
*      it_reciever_detail       = lt_receivers
*      it_key_value             = lt_keyvalues.
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
**    IF lv_final EQ 'X'.
*
*    CONCATENATE 'The Request has been Rejected Successfully and Transaction ID is' lv_trans
*    INTO l_text1.
*
*    INSERT l_text1 INTO TABLE l_text.
*
*    ln_visible->set_attribute(
*    EXPORTING
*      name = 'VISI_COM_TC'
*      value = abap_false ).
*
*    ln_visible->set_attribute(
*    EXPORTING
*      name = 'VISI_COM_UWL'
*      value = abap_true ).
*
*    wd_this->fire_complete_plg(
*    ).
*
*  ELSE.
*
*    ln_visible->set_attribute(
*    EXPORTING
*      name = 'VISI_COM_TC'
*      value = abap_false ).
*
*    ln_visible->set_attribute(
*    EXPORTING
*      name = 'VISI_COM_UWL'
*      value = abap_false ).
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
*    CONCATENATE 'Error In BOM: ' lv_return ' ' " 'and Transaction ID is' lv_trans
*    INTO l_text1.
*
*    INSERT l_text1 INTO TABLE l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text = l_text
*    button_kind = if_wd_window=>co_buttons_ok
*    message_type = if_wd_window=>co_msg_type_error
*    window_title = 'Submit:  Error'
*    window_position = if_wd_window=>co_center ).
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*    l_popup->open( ).
*
*  ENDIF.

ENDMETHOD.

METHOD onactionyes_send .

  "Added by vishali on 4/11/2018

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.
  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  DATA lv_trans         TYPE        /inowits/transid.

  DATA lv_gl            TYPE string.

  DATA lv_return        TYPE string.
  DATA lv_text          TYPE string.

  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.

  DATA lv_obj_id          TYPE string.
  DATA ln_visible  TYPE REF TO if_wd_context_node.

  DATA lv_final .

  DATA lv_username TYPE string.
  DATA lv_init_mail TYPE string.
  DATA lv_subject TYPE string.
  DATA lv_msg TYPE string.
  DATA lt_mail_id TYPE /inowits/m_mail_id_tt.
  DATA ls_mail_id LIKE LINE OF lt_mail_id.

  CLEAR wd_comp_controller->gv_return.

  wd_comp_controller->update( iv_status = 'SENDBACK'
                              iv_process = 'CHANGE' ).

  MOVE wd_comp_controller->gv_bom TO lv_gl.
  MOVE wd_comp_controller->gv_trans TO lv_trans.

  MOVE wd_comp_controller->gv_return TO lv_return.


  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).


  lv_obj_id = lv_trans.
  lv_username = sy-uname.

  wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
  obj_id    = lv_obj_id ).

  wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
  iv_key        = ' '
  iv_is_final   = ' '
  iv_object_id  = lv_obj_id
  iv_username   = lv_username ).

  wd_comp_controller->gv_m_attach->invalidate( ).
  wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).

  DATA lv_trans_com TYPE string.

  wd_comp_controller->create_comm( lv_trans_com ).
**************Started By Abinash(23.02.2025)**************
  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  DATA lo_el_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE wd_this->element_stko.
  DATA lv_stktx TYPE wd_this->element_stko-stktx.
  lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  lo_el_stko = lo_nd_stko->get_element( ).
  lo_el_stko->get_attribute(
    EXPORTING
      name =  `STKTX`
    IMPORTING
      value = lv_stktx ).
**************Ended By Abinash(23.02.2025)**************

  DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.

  DATA ls_receivers TYPE /inowits/p_alert_agent.
  DATA ls_keyvalues TYPE /inowits/p_key_values.

  APPEND LINES OF wd_comp_controller->gt_receivers TO lt_receivers.

  SHIFT ls_mast-matnr LEFT DELETING LEADING '0'.
  SHIFT lv_trans LEFT DELETING LEADING '0'.

  ls_keyvalues-object_key = 'LV_SUBJECT'.
  CONCATENATE 'BOM Change - Material' ls_mast-matnr
       ',Plant' ls_mast-werks ', Usage' ls_mast-stlan
  INTO lv_subject  SEPARATED BY space.
  ls_keyvalues-object_value = lv_subject.
  APPEND ls_keyvalues TO lt_keyvalues.

  "added by vishali
  CONCATENATE 'BOM change request with trans ID'  lv_trans
  'has been sendback to reviewer' INTO lv_msg  SEPARATED BY space.
  ls_keyvalues-object_key = 'LV_MSG'.
  ls_keyvalues-object_value = lv_msg.
  APPEND ls_keyvalues TO lt_keyvalues.


*  ls_keyvalues-object_key = 'LV_SUBJECT1'.
*  CONCATENATE ', alternate' ls_mast-stlal ': Trans ID' lv_trans
*  'is sent back'
*  INTO lv_subject  SEPARATED BY space.
*  ls_keyvalues-object_value = lv_subject.
*  APPEND ls_keyvalues TO lt_keyvalues.
*
*  ls_keyvalues-object_key = 'LV_BODY1'.
*  ls_keyvalues-object_value = lv_subject.
*  APPEND ls_keyvalues TO lt_keyvalues.

"ends
*******************Started By Abinash(23.02.2026)*********************
  ls_keyvalues-object_key = 'STKTX'.
  ls_keyvalues-object_value = lv_stktx.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'MATNR'.
  ls_keyvalues-object_value = ls_mast-matnr.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'WERKS'.
  ls_keyvalues-object_value = ls_mast-werks.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'STLAN'.
  ls_keyvalues-object_value = ls_mast-stlan.
  APPEND ls_keyvalues TO lt_keyvalues.

  ls_keyvalues-object_key = 'STLAL'.
  ls_keyvalues-object_value = ls_mast-stlal.
  APPEND ls_keyvalues TO lt_keyvalues.

*  ls_keyvalues-object_key = 'COMMENTS'.
*  ls_keyvalues-object_value = lv_comm.
*  APPEND ls_keyvalues TO lt_keyvalues.
*******************Ended By Abinash(23.02.2026)************************
  CALL FUNCTION '/INOWITS/P_ALERT'
    EXPORTING
      iv_alert_template  = '/INOWITS/P_MDM_B'
*     IV_APP_NAME        =
      iv_subject         = 'Bill of Material Change'
*   IMPORTING
*     ES_RETURN          =
    TABLES
      it_reciever_detail = lt_receivers
      it_key_value       = lt_keyvalues.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).


  CONCATENATE 'The Request has been Sentback Successfully and Transaction ID is' lv_trans
  INTO l_text1.

  INSERT l_text1 INTO TABLE l_text.

  ln_visible->set_attribute(
  EXPORTING
    name = 'VISI_COM_TC'
    value = abap_false ).

  ln_visible->set_attribute(
  EXPORTING
    name = 'VISI_COM_UWL'
    value = abap_true ).

  CONCATENATE 'Bill of Material Change Request has been SentBack successfully.Reference Transcation ID is'
    lv_trans INTO lv_text SEPARATED BY space.

  lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_text ).

  wd_this->fire_complete_plg(
  ).

  "Ends


*******  DATA l_cmp_api        TYPE REF TO if_wd_component.   "commented by vishali
*******  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*******  DATA l_popup          TYPE REF TO if_wd_window.
*******  DATA l_text           TYPE        string_table.
*******  DATA l_text1          TYPE        string.
*******  DATA l_api            TYPE REF TO if_wd_view_controller.
*******
*******  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
*******  DATA lo_el_mast TYPE REF TO if_wd_context_element.
*******  DATA ls_mast TYPE wd_this->element_mast.
*******
*******  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*******  lo_el_mast = lo_nd_mast->get_element( ).
*******  lo_el_mast->get_static_attributes(
*******    IMPORTING
*******      static_attributes = ls_mast ).
*******
*******  DATA lv_trans         TYPE        /inowits/transid.
*******
*******  DATA lv_gl            TYPE string.
*******
*******  DATA lv_return        TYPE string.
*******
*******  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
*******
*******  DATA lv_obj_id          TYPE string.
*******  DATA ln_visible  TYPE REF TO if_wd_context_node.
*******
*******  DATA lv_final .
*******
*******  DATA lv_username TYPE string.
*******
*******  CLEAR wd_comp_controller->gv_return.
*******
*******  wd_comp_controller->bapi_update(
*******  EXPORTING
*******    iv_status = 'REJECT'
*******  IMPORTING
*******    ev_final = lv_final ).
*******
*******  MOVE wd_comp_controller->gv_bom TO lv_gl.
*******  MOVE wd_comp_controller->gv_trans TO lv_trans.
*******
*******  MOVE wd_comp_controller->gv_return TO lv_return.
*******
*******
*******  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).
*******
*******
*******  IF lv_return IS INITIAL.
*******
*******    lv_obj_id = lv_trans.
*******    lv_username = sy-uname.
*******
*******    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*******    obj_id    = lv_obj_id ).
*******
*******    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*******    iv_key        = ' '
*******    iv_object_id  = lv_obj_id
*******    iv_username   = lv_username ).
*******
*******    wd_comp_controller->gv_m_attach->invalidate( ).
*******    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*******
*******
*******    DATA lv_trans_com TYPE string.
*******
*******    wd_comp_controller->create_comm( lv_trans_com ).
*******
*******
*******    DATA lt_receivers TYPE TABLE OF /inowits/p_alert_agent.
*******    DATA lt_keyvalues TYPE TABLE OF /inowits/p_key_values.
*******
*******    DATA ls_receivers TYPE /inowits/p_alert_agent.
*******    DATA ls_keyvalues TYPE /inowits/p_key_values.
*******    DATA lv_subject   TYPE string.
*******
*******    SHIFT ls_mast-matnr LEFT DELETING LEADING '0'.
*******    SHIFT lv_trans LEFT DELETING LEADING '0'.
*******
*******    APPEND LINES OF wd_comp_controller->gt_receivers TO lt_receivers.
*******
*******    ls_keyvalues-object_key = 'LV_SUBJECT'.
*******    CONCATENATE 'BOM Change - Material' ls_mast-matnr
*******         ',Plant' ls_mast-werks ', Usage' ls_mast-stlan
*******    INTO lv_subject  SEPARATED BY space.
*******    ls_keyvalues-object_value = lv_subject.
*******    APPEND ls_keyvalues TO lt_keyvalues.
*******
*******    ls_keyvalues-object_key = 'LV_MSG'.
*******    ls_keyvalues-object_value = lv_subject.
*******    APPEND ls_keyvalues TO lt_keyvalues.
*******
*******
*******    ls_keyvalues-object_key = 'LV_SUBJECT1'.
*******    CONCATENATE ', alternate' ls_mast-stlal ': Trans ID' lv_trans
*******    'is Rejected'
*******    INTO lv_subject  SEPARATED BY space.
*******    ls_keyvalues-object_value = lv_subject.
*******    APPEND ls_keyvalues TO lt_keyvalues.
*******
*******    ls_keyvalues-object_key = 'LV_BODY1'.
*******    ls_keyvalues-object_value = lv_subject.
*******    APPEND ls_keyvalues TO lt_keyvalues.
*******
*******    CALL FUNCTION '/INOWITS/P_ALERT'
*******      EXPORTING
*******        iv_alert_template  = '/INOWITS/P_MDM_B'
********       IV_APP_NAME        =
*******        iv_subject         = 'Bill of Material Creation'
********   IMPORTING
********       ES_RETURN          =
*******      TABLES
*******        it_reciever_detail = lt_receivers
*******        it_key_value       = lt_keyvalues.
*******
*******    l_cmp_api = wd_comp_controller->wd_get_api( ).
*******    l_window_manager = l_cmp_api->get_window_manager( ).
*******
********    IF lv_final EQ 'X'.
*******
*******    CONCATENATE 'The Request has been Rejected Successfully and Transaction ID is' lv_trans
*******    INTO l_text1.
*******
*******    INSERT l_text1 INTO TABLE l_text.
*******
*******    ln_visible->set_attribute(
*******    EXPORTING
*******      name = 'VISI_COM_TC'
*******      value = abap_false ).
*******
*******    ln_visible->set_attribute(
*******    EXPORTING
*******      name = 'VISI_COM_UWL'
*******      value = abap_true ).
*******
*******    wd_this->fire_complete_plg(
*******    ).
*******
*******  ELSE.
*******
*******    ln_visible->set_attribute(
*******    EXPORTING
*******      name = 'VISI_COM_TC'
*******      value = abap_false ).
*******
*******    ln_visible->set_attribute(
*******    EXPORTING
*******      name = 'VISI_COM_UWL'
*******      value = abap_false ).
*******
*******    l_cmp_api = wd_comp_controller->wd_get_api( ).
*******    l_window_manager = l_cmp_api->get_window_manager( ).
*******
*******    CONCATENATE 'Error In BOM: ' lv_return ' ' " 'and Transaction ID is' lv_trans
*******    INTO l_text1.
*******
*******    INSERT l_text1 INTO TABLE l_text.
*******
*******    l_popup = l_window_manager->create_popup_to_confirm(
*******    text = l_text
*******    button_kind = if_wd_window=>co_buttons_ok
*******    message_type = if_wd_window=>co_msg_type_error
*******    window_title = 'Submit:  Error'
*******    window_position = if_wd_window=>co_center ).
*******
*******    l_api = wd_this->wd_get_api( ).
*******
*******    l_popup->subscribe_to_button_event(
*******    button = if_wd_window=>co_button_ok
*******    action_name = 'OK'
*******    action_view = l_api
*******    is_default_button = abap_true ).
*******
*******    l_popup->open( ).
*******
*******  ENDIF.  "Ends .


  "**************************************************************************
  "**************************************************************************
  "**************************************************************************
* data l_cmp_api        type ref to if_wd_component.
*  data l_window_manager type ref to if_wd_window_manager.
*  data l_popup          type ref to if_wd_window.
*  data l_text           type        string_table.
*  data l_text1          type        string.
*  data l_api            type ref to if_wd_view_controller.
*
*  data lv_trans         type        /inowits/transid.
*
*  data lv_gl            type string.
*
*  data lv_return        type string.
*
*  data l_comp_usage       type ref to   if_wd_component_usage.
*
*  data lv_obj_id          type string.
*  data ln_visible  type ref to if_wd_context_node.
*
*  data lv_final .
*
*  data lv_username type string.
*  data lv_init_mail type string.
*  data lv_subject type string.
*  data lv_msg type string.
*  data lt_mail_id type /inowits/m_mail_id_tt.
*  data ls_mail_id like line of lt_mail_id.
*
*  clear wd_comp_controller->gv_return.
*
*  wd_comp_controller->bapi_update(
*  exporting
*    iv_status = 'SENDBACK'
*  importing
*    ev_final     = lv_final
*    ev_init_mail = lv_init_mail
*    et_mail_id   = lt_mail_id
*    ev_msg       = lv_msg
*    ev_subject   = lv_subject ).
*
*  move wd_comp_controller->gv_bom to lv_gl.
*  move wd_comp_controller->gv_trans to lv_trans.
*
*  move wd_comp_controller->gv_return to lv_return.
*
*
*  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).
*
*
*  if lv_return is initial.
*
*    lv_obj_id = lv_trans.
*    lv_username = sy-uname.
*
*    wd_comp_controller->gv_m_comm->update( iv_app_name = 'BOM'
*    obj_id    = lv_obj_id ).
*
*    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
*    iv_key        = ' '
*    iv_is_final   = ' '
*    iv_object_id  = lv_obj_id
*    iv_username   = lv_username ).
*
*    wd_comp_controller->gv_m_attach->invalidate( ).
*    wd_comp_controller->gv_m_attach->set_read( iv_read = '-' ).
*
*
*
**    l_comp_usage = wd_this->wd_cpuse_attachment( ).
**    IF l_comp_usage->has_active_component( ) IS INITIAL.
**      l_comp_usage->create_component( ).
**    ENDIF.
**
**    wd_comp_controller->gv_m_attach = wd_this->wd_cpifc_attachment( ).
**
**
**
**    wd_comp_controller->gv_m_attach->attach_dms( iv_app_name   = 'BOM'
**    iv_key = 'TEST'
**    iv_object_id  = 'test'"lv_obj_id
**    iv_username   = lv_username )."'WITS' ).
*
*    data lv_trans_com type string.
*
*    wd_comp_controller->create_comm( lv_trans_com ).
*
*
*    data lt_receivers type table of /inowits/p_alert_agent.
*    data lt_keyvalues type table of /inowits/p_key_values.
*
*    data ls_receivers type /inowits/p_alert_agent.
*    data ls_keyvalues type /inowits/p_key_values.
*
*
**    ls_receivers-reciever = 'basuvaraj.p@inowits.com'.
**    APPEND ls_receivers TO lt_receivers.
*
*
*    ls_keyvalues-object_key = 'TRANS_ID'.
*    ls_keyvalues-object_value = lv_trans.
*    append ls_keyvalues to lt_keyvalues.
*
*    "Added on 24.11.2016
*    loop at  lt_mail_id into ls_mail_id.
*      ls_receivers-reciever = ls_mail_id.
*      append ls_receivers to lt_receivers.
*    endloop.
*
*    ls_receivers-reciever = lv_init_mail.
*    append ls_receivers  to lt_mail_id.
*
*    ls_keyvalues-object_key = 'LV_SUBJECT'.
*    ls_keyvalues-object_value = lv_subject.
*    append ls_keyvalues to lt_keyvalues.
*
*    ls_keyvalues-object_key = 'LV_MSG'.
*    ls_keyvalues-object_value = lv_msg.
*    append ls_keyvalues to lt_keyvalues.
*
*    "Ends
*
*    call function '/INOWITS/P_ALERT'
*    exporting
*      iv_alert_template        = '/INOWITS/P_MDM_B'
**     IV_APP_NAME              =
*      iv_subject               = 'Bill of Material Creation'
**   IMPORTING
**     ES_RETURN                =
*    tables
*      it_reciever_detail       = lt_receivers
*      it_key_value             = lt_keyvalues.
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
**    IF lv_final EQ 'X'.
*
*    concatenate 'The Request has been Sentback Successfully and Transaction ID is' lv_trans
*    into l_text1.
*
**    ELSE.
**
**      l_text1 = 'Bill of Material Approved successfully '.
**
**    ENDIF.
*
*
*
*    insert l_text1 into table l_text.
*
*    ln_visible->set_attribute(
*    exporting
*      name = 'VISI_COM_TC'
*      value = abap_false ).
*
*    ln_visible->set_attribute(
*    exporting
*      name = 'VISI_COM_UWL'
*      value = abap_true ).
*
*    wd_this->fire_complete_plg(
*    ).
*
**
**    l_popup = l_window_manager->create_popup_to_confirm(
**    text = l_text
**    button_kind = if_wd_window=>co_buttons_ok
**    message_type = if_wd_window=>co_msg_type_question
**    window_title = 'Submit:  Confirmation'
**    window_position = if_wd_window=>co_center ).
**
**    l_api = wd_this->wd_get_api( ).
**
**    l_popup->subscribe_to_button_event(
**    button = if_wd_window=>co_button_ok
**    action_name = 'OK'
**    action_view = l_api
**    is_default_button = abap_true ).
**
**    l_popup->open( ).
*
*  else.
*
*    ln_visible->set_attribute(
*    exporting
*      name = 'VISI_COM_TC'
*      value = abap_false ).
*
*    ln_visible->set_attribute(
*    exporting
*      name = 'VISI_COM_UWL'
*      value = abap_false ).
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
*    concatenate 'Error In BOM: ' lv_return ' ' " 'and Transaction ID is' lv_trans
*    into l_text1.
*
*    insert l_text1 into table l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text = l_text
*    button_kind = if_wd_window=>co_buttons_ok
*    message_type = if_wd_window=>co_msg_type_error
*    window_title = 'Submit:  Error'
*    window_position = if_wd_window=>co_center ).
*
*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*    l_popup->open( ).
*
*  endif.


ENDMETHOD.

endclass.
 