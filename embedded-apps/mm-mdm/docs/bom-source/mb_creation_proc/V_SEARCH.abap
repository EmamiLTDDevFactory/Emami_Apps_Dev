*=====================================================================*
* Intf.: if_v_search  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <V_SEARCH> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160716
*=====================================================================*
interface if_v_search.
 
* +-------------------------------------------------------------------+
* |  context type definitions                                         |
* +-------------------------------------------------------------------+

  constants:
    wdctx_context type string value `CONTEXT`.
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
    wdctx_bom_browse type string value `BOM_BROWSE`.
  types:
    begin of Element_bom_browse,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      STLAL  type STLAL,
      CAPID  type CAPID,
    end of Element_bom_browse,  "#EC NEEDED
    Elements_bom_browse type 
       standard table of Element_bom_browse
       with default key. "#EC NEEDED
  constants:
    wdctx_filter type string value `FILTER`.
  types:
    begin of Element_filter,
      MATNR  type STRING,
      MAKTX  type STRING,
      WERKS  type STRING,
      WTEXT  type STRING,
      STLAN  type STRING,
      STLNR  type STRING,
      STLAL  type STRING,
      ANDAT  type STRING,
      ANNAM  type STRING,
    end of Element_filter,  "#EC NEEDED
    Elements_filter type 
       standard table of Element_filter
       with default key. "#EC NEEDED
  constants:
    wdctx_mast type string value `MAST`.
  types:
    Element_mast type /INOWITS/MB_MAST,
    Elements_mast type 
       standard table of Element_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_mat type string value `MAT`.
  types:
    begin of Element_mat,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      STLAN  type STLAN,
    end of Element_mat,  "#EC NEEDED
    Elements_mat type 
       standard table of Element_mat
       with default key. "#EC NEEDED
  constants:
    wdctx_plant_view type string value `PLANT_VIEW`.
  types:
    begin of Element_plant_view,
      MATNR  type MATNR,
      MAKTX  type MAKTX,
      WERKS  type WERKS_D,
      STLAL  type STLAL,
    end of Element_plant_view,  "#EC NEEDED
    Elements_plant_view type 
       standard table of Element_plant_view
       with default key. "#EC NEEDED
  constants:
    wdctx_rc29n type string value `RC29N`.
  types:
    Element_rc29n type RC29N,
    Elements_rc29n type 
       standard table of Element_rc29n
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
    wdctx_search_inp type string value `SEARCH_INP`.
  types:
    begin of Element_search_inp,
      MATNR  type /INOWITS/MB_MAST-MATNR,
      WERKS  type /INOWITS/MB_MAST-WERKS,
      STLAN  type /INOWITS/MB_MAST-STLAN,
      STLNR  type /INOWITS/MB_MAST-STLNR,
      STLAL  type /INOWITS/MB_MAST-STLAL,
      ANDAT  type /INOWITS/MB_MAST-ANDAT,
      ANNAM  type /INOWITS/MB_MAST-ANNAM,
      AEDAT  type /INOWITS/MB_MAST-AEDAT,
      AENAM  type /INOWITS/MB_MAST-AENAM,
      SEARCH_TYPE  type STRING,
      COUNT_TEXT  type STRING,
      MAKTX  type MAKTX,
      COMPONENT  type M_MAT1B-MATNR,
      COMP_DESC  type M_MAT1B-MAKTG,
      TODATE  type DATUM,
      EXSTL  type STZU-EXSTL,
      ZTEXT  type STZU-ZTEXT,
    end of Element_search_inp,  "#EC NEEDED
    Elements_search_inp type 
       standard table of Element_search_inp
       with default key. "#EC NEEDED
  constants:
    wdctx_search_out type string value `SEARCH_OUT`.
  types:
    begin of Element_search_out,
      MATNR  type STRING,
      MAKTX  type MAKTX,
      WERKS  type WERKS_D,
      WTEXT  type WTEXT,
      STLAN  type /INOWITS/MB_MAST-STLAN,
      STLNR  type STRING,
      STLAL  type /INOWITS/MB_MAST-STLAL,
      ANDAT  type /INOWITS/MB_MAST-ANDAT,
      ANNAM  type /INOWITS/MB_MAST-ANNAM,
      EXTWG  type EXTWG,
    end of Element_search_out,  "#EC NEEDED
    Elements_search_out type 
       standard table of Element_search_out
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
    wdctx_stko_pre type string value `STKO_PRE`.
  types:
    begin of Element_stko_pre,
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
    end of Element_stko_pre,  "#EC NEEDED
    Elements_stko_pre type 
       standard table of Element_stko_pre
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
    wdctx_sts_flg type string value `STS_FLG`.
  types:
    begin of Element_sts_flg,
      FLAG  type WDY_BOOLEAN,
    end of Element_sts_flg,  "#EC NEEDED
    Elements_sts_flg type 
       standard table of Element_sts_flg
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
  constants:
    wdctx_var_matnr type string value `VAR_MATNR`.
  types:
    begin of Element_var_matnr,
      MATNR  type MATNR,
    end of Element_var_matnr,  "#EC NEEDED
    Elements_var_matnr type 
       standard table of Element_var_matnr
       with default key. "#EC NEEDED
  constants:
    wdctx_var_visi type string value `VAR_VISI`.
  types:
    begin of Element_var_visi,
      VARIENT  type WDY_BOOLEAN,
      VISI_TABLE  type WDY_BOOLEAN,
      VISI_CREATE  type WDY_BOOLEAN,
    end of Element_var_visi,  "#EC NEEDED
    Elements_var_visi type 
       standard table of Element_var_visi
       with default key. "#EC NEEDED
  constants:
    wdctx_visible type string value `VISIBLE`.
  types:
    begin of Element_visible,
      TABLE_TOOL  type WDY_BOOLEAN,
    end of Element_visible,  "#EC NEEDED
    Elements_visible type 
       standard table of Element_visible
       with default key. "#EC NEEDED
  methods GET_ALV  ."#EC NEEDED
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

  methods Get_bom_browser_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_bom_change_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_bom_compare_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_change_doc_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_configure_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_copy_to_new_plant_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_create_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_create_alternative_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_create_alt_new_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_create_new_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_create_ref_to_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_enter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_filter_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_help_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_mass_change_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_mass_create_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_myrequest_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_my_draft_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_no_chg_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_plant_view_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_ref_item_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_search_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_select_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_sort_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_variant_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_where_used_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_change_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_chg_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_copy_plnt_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_create_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_proceed_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_yes_variant_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
  methods Get_mlb_Act
    returning
      value(Result) type ref to If_Wd_Action.    "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  component & controller usages                                    |
* +-------------------------------------------------------------------+

**********
* @Returns:  controller <componentcontroller>
*            of usage   <006o01bcsg8k8gkhv2jw8z8u5>
**********
  methods  get_componentcontroller_ctr
    returning
      value(Result) type ref to ig_componentcontroller. "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <alv_table>
**********
  methods  wd_cpifc_alv_table
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <create_ui>
**********
  methods  wd_cpifc_create_ui
    returning
      value(Result) type ref to /inowits/iwci_mb_create_ui.      "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <alv_table>
**********
  methods  wd_cpuse_alv_table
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

  methods HANDLEFRM_ALT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFRM_PLANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLESEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_BROWSER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_COMPARE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCHANGE_DOC
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCONFIGURE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOPY_TO_NEW_PLANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_ALTERNATIVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_ALT_NEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_NEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_REF_TO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONFILTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMASS_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMASS_CREATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMLB
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMYREQUEST
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMY_DRAFT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_VIEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREF_ITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSEARCH
    importing
      IV_INITIAL  type C optional
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSORT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONVARIANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONWHERE_USED
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_COPY_PLNT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CREATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_PROCEED
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_VARIANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONBUTTTONCLICK
    importing
      R_PARAM  type ref to If_Salv_Wd_Table_Function 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  fire plugs                                                       |
* +-------------------------------------------------------------------+

  methods Fire_alternative_Plg  ."#EC NEEDED
  methods Fire_alt_new_Plg  ."#EC NEEDED
  methods Fire_change_Plg  ."#EC NEEDED
  methods Fire_cpy_initiator_Plg  ."#EC NEEDED
  methods Fire_create_plant_Plg  ."#EC NEEDED
  methods Fire_out_main_Plg  ."#EC NEEDED
  methods Fire_to_browse_main_Plg  ."#EC NEEDED
  methods Fire_to_complete_Plg  ."#EC NEEDED
  methods Fire_to_mass_cng_Plg  ."#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

  data: 
    TABLE_HANDLE  type Ref to if_Wd_Table_Method_Hndl.
endinterface.
*=====================================================================*
* Class: CL_V_SEARCH_Ctr
* Purp.: definitions for application defined methods of controller
*        V_SEARCH (VIEW)
* UDate: 20261208 160716
*=====================================================================*
class CL_V_SEARCH_Ctr definition final.
*****************
  public section.
*****************
  interfaces:
    _IF_WDR_Tag_As_Application.
  methods Constructor
    importing
      Wd_This    type ref to IF_V_SEARCH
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
  methods GET_ALV  ."#EC NEEDED
* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

  methods HANDLEFRM_ALT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFRM_PLANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLEFROM_MASS_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods HANDLESEARCH
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_BROWSER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONBOM_COMPARE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCHANGE_DOC
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCONFIGURE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCOPY_TO_NEW_PLANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_ALTERNATIVE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_ALT_NEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_NEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONCREATE_REF_TO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONENTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONFILTER
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONHELP
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMASS_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMASS_CREATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMLB
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMYREQUEST
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONMY_DRAFT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONNO_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONPLANT_VIEW
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONREF_ITEM
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSEARCH
    importing
      IV_INITIAL  type C optional
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSELECT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONSORT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONVARIANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONWHERE_USED
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CHANGE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CHG
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_COPY_PLNT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_CREATE
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_PROCEED
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONACTIONYES_VARIANT
    importing
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
  methods ONBUTTTONCLICK
    importing
      R_PARAM  type ref to If_Salv_Wd_Table_Function 
      wdevent  type REF TO cl_wd_custom_event   ."#EC NEEDED
******************
  private section.
******************
* +-------------------------------------------------------------------+
* |  framework properties                                             |
* +-------------------------------------------------------------------+

  data:
    wd_This             type ref to IF_V_SEARCH,            "#EC NEEDED
    wd_Context          type ref to If_Wd_Context_Node,     "#EC NEEDED
    wd_Comp_Controller  type ref to Ig_ComponentController. "#EC NEEDED
 
endclass.
*=====================================================================*
* Class: CL_V_SEARCH_Ctr 
* Purp.: explicit definitions derived from application coding
*        <V_SEARCH> (VIEW)
* Notes: NOT intended for use outside of framework driven calls !!
* UDate: 20261208 160716
*=====================================================================*
class CL_V_SEARCH_Ctr implementation.
 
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

METHOD wddoafteraction .

  IF wd_comp_controller->sts_flag = 'X'.

    wd_this->fire_cpy_initiator_plg( ).

  ELSE.

    CLEAR :wd_comp_controller->sts_flag.

  ENDIF.

ENDMETHOD.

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
  DATA lo_nd_roadmap  TYPE REF TO if_wd_context_node.

  DATA lo_el_roadmap  TYPE REF TO if_wd_context_element.
  DATA ls_roadmap     TYPE wd_this->element_roadmap.

  DATA lv_event       TYPE REF TO cl_wd_custom_event.

  DATA lo_nd_search_inp TYPE REF TO if_wd_context_node.
  DATA lo_el_search_inp TYPE REF TO if_wd_context_element.
  DATA ls_search_inp TYPE wd_this->element_search_inp.
  DATA lv_count_text TYPE wd_this->element_search_inp-count_text.


  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  AUTHORITY-CHECK OBJECT 'ZMDM_B2'
           ID 'ACTVT' FIELD '01'.
  IF sy-subrc <> 0.
    wd_this->fire_to_complete_plg( ).
    EXIT.
  ENDIF.

  IF wd_comp_controller->gv_matnr1 IS NOT INITIAL AND
     wd_comp_controller->gv_werks1 IS NOT INITIAL .

    wd_this->fire_out_main_plg( ).

  ENDIF.

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_SEARCH_CP' ).

  lo_nd_search_inp = wd_context->get_child_node( name = wd_this->wdctx_search_inp ).

  lo_el_search_inp = lo_nd_search_inp->get_element( ).

  lo_el_search_inp->set_attribute(
    EXPORTING
      name =  `COUNT_TEXT`
      value = 'BOM Search results' ).

  wd_comp_controller->get_plant( ).
  wd_this->get_alv( ).

*  lo_el_search_inp->set_attribute(
*    EXPORTING
*      name =  `STLAN`
*      value = '1' ).
*
*    wd_this->onactionsearch(
*      wdevent    =  lv_event                         " ref to cl_wd_custom_event
*      iv_initial = 'X'
*    ).



*  lo_nd_search_inp->invalidate( ).
*
*  lo_nd_search_inp->set_attribute(
*    EXPORTING
*      name =  `COUNT_TEXT`
*      value = 'BOM Search results' ).
*
*  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
*  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*
*  lo_nd_search_out->invalidate( ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_roadmap  TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_roadmap  TYPE REF TO if_wd_context_element.
*  DATA ls_roadmap     TYPE wd_this->element_roadmap.
*
*  DATA lv_event       TYPE REF TO cl_wd_custom_event.
*
*  DATA lo_nd_search_inp TYPE REF TO if_wd_context_node.
*  DATA lo_el_search_inp TYPE REF TO if_wd_context_element.
*  DATA ls_search_inp TYPE wd_this->element_search_inp.
*  DATA lv_count_text TYPE wd_this->element_search_inp-count_text.
*
*
*  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
*  lo_el_roadmap = lo_nd_roadmap->get_element( ).
*
*  AUTHORITY-CHECK OBJECT 'ZMDM_B1'
*           ID 'ACTVT' FIELD '01'.
*  IF sy-subrc <> 0.
*    wd_this->fire_to_complete_plg( ).
*    exit.
*  ENDIF.
*
*  IF wd_comp_controller->gv_matnr1 IS NOT INITIAL AND
*     wd_comp_controller->gv_werks1 IS NOT INITIAL .
*
*    wd_this->fire_out_main_plg( ).
*
*  ENDIF.
*
*  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_SEARCH_CP' ).
*
*  lo_nd_search_inp = wd_context->get_child_node( name = wd_this->wdctx_search_inp ).
*
*  lo_el_search_inp = lo_nd_search_inp->get_element( ).
*
*  lo_el_search_inp->set_attribute(
*    EXPORTING
*      name =  `COUNT_TEXT`
*      value = 'BOM Search results' ).
*
*  wd_comp_controller->get_plant( ).
*  wd_this->get_alv( ).
*
**  lo_el_search_inp->set_attribute(
**    EXPORTING
**      name =  `STLAN`
**      value = '1' ).
**
**    wd_this->onactionsearch(
**      wdevent    =  lv_event                         " ref to cl_wd_custom_event
**      iv_initial = 'X'
**    ).
*
*
*
**  lo_nd_search_inp->invalidate( ).
**
**  lo_nd_search_inp->set_attribute(
**    EXPORTING
**      name =  `COUNT_TEXT`
**      value = 'BOM Search results' ).
**
**  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
**  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
**
**  lo_nd_search_out->invalidate( ).
ENDMETHOD.

METHOD wddomodifyview .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA : wd_table TYPE REF TO cl_wd_table.
  CHECK first_time = abap_true.
  wd_table ?= view->get_element( 'TBL_SEARCH' ).
  wd_this->table_handle ?= wd_table->_method_handler.
  wd_this->table_handle->set_key_attribute_name( 'STLNR' ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA : wd_table TYPE REF TO cl_wd_table.
*  CHECK first_time = abap_true.
*  wd_table ?= view->get_element( 'TBL_SEARCH' ).
*  wd_this->table_handle ?= wd_table->_method_handler.
*  wd_this->table_handle->set_key_attribute_name( 'STLNR' ).



ENDMETHOD.

method WDDOONCONTEXTMENU . "#EC NEEDED
endmethod.

METHOD get_alv .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lv_cnt                 TYPE        string.
  DATA lo_cmp_usage           TYPE REF TO if_wd_component_usage.
  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
  DATA lo_value               TYPE REF TO cl_salv_wd_config_table.
  DATA lo_col                 TYPE REF TO if_salv_wd_column_hierarchy.
  DATA lr_table_setting       TYPE REF TO if_salv_wd_table_settings.

  DATA lr_col                 TYPE REF TO cl_salv_wd_column.
*  DATA ls_table_visi          TYPE        wd_this->element_table_visi.
*  DATA lv_tab_count           TYPE        wd_this->element_table_visi-tab_count.
  DATA lr_btn_crt             TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_btn_cpy             TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_btn_chg             TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_mass_cre            TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_mlb_cre            TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_btn_var             TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_btn_usd             TYPE REF TO cl_salv_wd_fe_button.
  DATA button1                TYPE REF TO cl_salv_wd_function.
  DATA button2                TYPE REF TO cl_salv_wd_function.
  DATA button3                TYPE REF TO cl_salv_wd_function.
  DATA button4                TYPE REF TO cl_salv_wd_function.
  DATA button5                TYPE REF TO cl_salv_wd_function.
  DATA button7                TYPE REF TO cl_salv_wd_function.
  DATA button8                TYPE REF TO cl_salv_wd_function.
  DATA lr_setting              TYPE REF TO cl_salv_wd_function_std.
  DATA lo_col_header           TYPE REF TO cl_salv_wd_column_header.

  "activate component
  lo_cmp_usage =   wd_this->wd_cpuse_alv_table( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_alv_table( ).

  lo_value = lo_interfacecontroller->get_model(
  ).

  lr_table_setting ?= lo_value.

  CREATE OBJECT lr_btn_crt.
  CREATE OBJECT lr_btn_cpy.
  CREATE OBJECT lr_btn_chg.
  CREATE OBJECT lr_btn_usd.
  CREATE OBJECT lr_mass_cre.
  CREATE OBJECT lr_mlb_cre.
*  CREATE OBJECT lr_btn_var. "comented by Austin

  lr_btn_crt->set_text( 'Create Alternate BOM' ).
  lr_btn_crt->set_image_source( 'ICON_INCOMING_TASK' ).
  lr_btn_crt->set_tooltip( 'Create Alternate BOM' ).

  lr_btn_cpy->set_text( 'Extend/Copy to new Plant' ).
  lr_btn_cpy->set_image_source( 'ICON_NEW_TASK' ).
  lr_btn_cpy->set_tooltip( 'Extend/Copy to new Plant' ).

  lr_btn_chg->set_text( 'Change BOM Data' ).
  lr_btn_chg->set_image_source( '~Icon/Edit' ).
  lr_btn_chg->set_tooltip( 'Change BOM Data' ).

  lr_mass_cre->set_text( 'BOM Mass Creation' ).
  lr_mass_cre->set_image_source( '~Icon/ObjectVariant' ).
  lr_mass_cre->set_tooltip( 'BOM Mass Creation' ).

  lr_mlb_cre->set_text( 'Multi-Level BOM' ).
  lr_mlb_cre->set_image_source( 'ICON_NEW_TASK' ).
  lr_mlb_cre->set_tooltip( 'Multi-Level BOM' ).

  "Commented By Austin

*  lr_btn_var->set_text( 'Create Variant' ).
*  lr_btn_var->set_image_source( 'ICON_VARIANTS' ).
*  lr_btn_var->set_tooltip( 'Create Variant' ).

  "Comment ends

  lr_btn_usd->set_text( '' ).
  lr_btn_usd->set_image_source( 'ICON_REFERENCE_LIST' ).
  lr_btn_usd->set_tooltip( 'Where Used' ).

*   * add alv buttons in alv toolbar

  button1 = lo_value->if_salv_wd_function_settings~create_function_right( id =
  'LBTN1' ).
  button1->set_editor( lr_btn_chg ).

*  button2 = lo_value->if_salv_wd_function_settings~create_function_right( id =
*   'LBTN2' ).
*  button2->set_editor( lr_btn_crt ).

  button3 = lo_value->if_salv_wd_function_settings~create_function_right( id =
  'LBTN3' ).
  button3->set_editor( lr_btn_cpy ).

  button7 = lo_value->if_salv_wd_function_settings~create_function_right( id =
  'LBTN7' ).
  button7->set_editor( lr_mass_cre ).

  button8 = lo_value->if_salv_wd_function_settings~create_function_right( id =
  'LBTN8' ).
  button8->set_editor( lr_mlb_cre ).

*  button5 = lo_value->if_salv_wd_function_settings~create_function_right( id =
*'LBTN5' ).
*  button5->set_editor( lr_btn_var ).   "Commented by Austin

  lo_value->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).

* default filter option in alv display and filter btn hidden
* and enable/disable some standard functions
  lr_setting = lo_value->if_salv_wd_function_settings~get_function_std(
  if_salv_wd_c_std_functions=>filter ).
  lr_setting->set_visible( cl_wd_uielement=>e_visible-none ).
  lo_value->if_salv_wd_std_functions~set_pdf_allowed( abap_false ).
  lo_value->if_salv_wd_std_functions~set_view_list_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_count_records_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_dialog_settings_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_view_quick_save_allowed( abap_true ).
  lo_value->if_salv_wd_std_functions~set_export_allowed( abap_true ).

** to set the length of the column in alv display
  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MATNR' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'Material Num.' ).
  lo_col_header->set_tooltip( 'Material Number' ).
  lr_col->set_width( '120' ).

  "" Code Edited By Austin on 31/3/2016

** to set the length of the column in alv display
  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'STLNR' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'BOM Number' ).
  lo_col_header->set_tooltip( 'BOM Number' ).
  lr_col->set_width( '100' ).

** to set the length of the column in alv display
  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'WERKS' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'Plant' ).
  lo_col_header->set_tooltip( 'Plant' ).
  lr_col->set_width( '80' ).

  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'STLAN' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'BOM Usage' ).
  lo_col_header->set_tooltip( 'BOM Usage' ).
  lr_col->set_width( '80' ).

  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'STLAL' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'Alter. BOM' ).
  lo_col_header->set_tooltip( 'Alternative BOM' ).
  lr_col->set_width( '100' ).

  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MAKTX' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'Material Desc.' ).
  lo_col_header->set_tooltip( 'Material Description' ).
  lr_col->set_width( '140' ).

  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'WTEXT' ).
  lo_col_header = lr_col->get_header( ).
  lo_col_header->set_prop_ddic_binding_field(
  property = if_salv_wd_c_ddic_binding=>bind_prop_text
  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
  lo_col_header->set_text( 'Plant Desc.' ).
  lo_col_header->set_tooltip( 'Plant Description' ).
  lr_col->set_width( '120' ).


  "Code Ends

*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'ASTYP_TXT' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Service Category' ).
*  lr_col->set_width( '40' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MEINS' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'UOM' ).
*  lr_col->set_width( '40' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MATKL' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Mat.Grp' ).
*  lr_col->set_width( '40' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'SPART' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Division' ).
*  lr_col->set_width( '40' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'BKLAS' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Valuation Class' ).
*  lr_col->set_width( '60' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'EAN11' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'EAN' ).
*  lr_col->set_width( '60' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'BEGRU' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Auth.Grp' ).
*  lr_col->set_width( '40' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'ASKTX' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Service Short Text' ).
*  lr_col->set_width( '100' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MSTDE' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Val. Date' ).
*  lr_col->set_width( '70' ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MSTAE' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Status for Service' ).
*  lr_col->set_width( '50' ).
*
** to hide the fields in alv for non-display
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'CNT_REC' ).
*  lr_col->set_visible( if_wdl_core=>visibility_none ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'LBNUM' ).
*  lr_col->set_visible( if_wdl_core=>visibility_none ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MLANG' ).
*  lr_col->set_visible( if_wdl_core=>visibility_none ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'LSTHI' ).
*  lr_col->set_visible( if_wdl_core=>visibility_none ).
*
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'ASTYP' ).
*  lr_col->set_visible( if_wdl_core=>visibility_none ).

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_cnt                 TYPE        string.
*  DATA lo_cmp_usage           TYPE REF TO if_wd_component_usage.
*  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
*  DATA lo_value               TYPE REF TO cl_salv_wd_config_table.
*  DATA lo_col                 TYPE REF TO if_salv_wd_column_hierarchy.
*  DATA lr_table_setting       TYPE REF TO if_salv_wd_table_settings.
*
*  DATA lr_col                 TYPE REF TO cl_salv_wd_column.
**  DATA ls_table_visi          TYPE        wd_this->element_table_visi.
**  DATA lv_tab_count           TYPE        wd_this->element_table_visi-tab_count.
*  DATA lr_btn_crt             TYPE REF TO cl_salv_wd_fe_button.
*  DATA lr_btn_cpy             TYPE REF TO cl_salv_wd_fe_button.
*  DATA lr_btn_chg             TYPE REF TO cl_salv_wd_fe_button.
*  DATA lr_btn_var             TYPE REF TO cl_salv_wd_fe_button.
*  DATA lr_btn_usd             TYPE REF TO cl_salv_wd_fe_button.
*  DATA button1                TYPE REF TO cl_salv_wd_function.
*  DATA button2                TYPE REF TO cl_salv_wd_function.
*  DATA button3                TYPE REF TO cl_salv_wd_function.
*  DATA button4                TYPE REF TO cl_salv_wd_function.
*  DATA button5                TYPE REF TO cl_salv_wd_function.
*  DATA lr_setting              TYPE REF TO cl_salv_wd_function_std.
*  DATA lo_col_header           TYPE REF TO cl_salv_wd_column_header.
*
*  "activate component
*  lo_cmp_usage =   wd_this->wd_cpuse_alv_table( ).
*  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
*    lo_cmp_usage->create_component( ).
*  ENDIF.
*
*  lo_interfacecontroller =   wd_this->wd_cpifc_alv_table( ).
*
*  lo_value = lo_interfacecontroller->get_model(
*  ).
*
*  lr_table_setting ?= lo_value.
*
*  CREATE OBJECT lr_btn_crt.
*  CREATE OBJECT lr_btn_cpy.
*  CREATE OBJECT lr_btn_chg.
*  CREATE OBJECT lr_btn_usd.
**  CREATE OBJECT lr_btn_var. "comented by Austin
*
*  lr_btn_crt->set_text( 'Create Alternate BOM' ).
*  lr_btn_crt->set_image_source( 'ICON_INCOMING_TASK' ).
*  lr_btn_crt->set_tooltip( 'Create Alternate BOM' ).
*
*  lr_btn_cpy->set_text( 'Copy to new Plant' ).
*  lr_btn_cpy->set_image_source( 'ICON_NEW_TASK' ).
*  lr_btn_cpy->set_tooltip( 'Copy' ).
*
*  lr_btn_chg->set_text( 'Change BOM Data' ).
*  lr_btn_chg->set_image_source( '~Icon/Edit' ).
*  lr_btn_chg->set_tooltip( 'Change BOM Data' ).
*
*"Commented By Austin
*
**  lr_btn_var->set_text( 'Create Variant' ).
**  lr_btn_var->set_image_source( 'ICON_VARIANTS' ).
**  lr_btn_var->set_tooltip( 'Create Variant' ).
*
*"Comment ends
*
*  lr_btn_usd->set_text( '' ).
*  lr_btn_usd->set_image_source( 'ICON_REFERENCE_LIST' ).
*  lr_btn_usd->set_tooltip( 'Where Used' ).
*
**   * add alv buttons in alv toolbar
*
*  button1 = lo_value->if_salv_wd_function_settings~create_function_right( id =
*  'LBTN1' ).
*  button1->set_editor( lr_btn_chg ).
*
*  button2 = lo_value->if_salv_wd_function_settings~create_function_right( id =
*   'LBTN2' ).
*  button2->set_editor( lr_btn_crt ).
*
*  button3 = lo_value->if_salv_wd_function_settings~create_function_right( id =
*  'LBTN3' ).
*  button3->set_editor( lr_btn_cpy ).
*
*  button4 = lo_value->if_salv_wd_function_settings~create_function_right( id =
*  'LBTN4' ).
*  button4->set_editor( lr_btn_usd ).
*
**  button5 = lo_value->if_salv_wd_function_settings~create_function_right( id =
**'LBTN5' ).
**  button5->set_editor( lr_btn_var ).   "Commented by Austin
*
*  lo_value->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).
*
** default filter option in alv display and filter btn hidden
** and enable/disable some standard functions
*  lr_setting = lo_value->if_salv_wd_function_settings~get_function_std(
*  if_salv_wd_c_std_functions=>filter ).
*  lr_setting->set_visible( cl_wd_uielement=>e_visible-none ).
*  lo_value->if_salv_wd_std_functions~set_pdf_allowed( abap_false ).
*  lo_value->if_salv_wd_std_functions~set_view_list_allowed( abap_true ).
*  lo_value->if_salv_wd_std_functions~set_count_records_allowed( abap_true ).
*  lo_value->if_salv_wd_std_functions~set_dialog_settings_allowed( abap_true ).
*  lo_value->if_salv_wd_std_functions~set_view_quick_save_allowed( abap_true ).
*  lo_value->if_salv_wd_std_functions~set_export_allowed( abap_false ).
*
*** to set the length of the column in alv display
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MATNR' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'Material Number' ).
*  lr_col->set_width( '80' ).
*
*"" Code Edited By Austin on 31/3/2016
*
*** to set the length of the column in alv display
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'STLNR' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'BOM Number' ).
*  lr_col->set_width( '100' ).
*
*** to set the length of the column in alv display
*  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'WERKS' ).
*  lo_col_header = lr_col->get_header( ).
*  lo_col_header->set_prop_ddic_binding_field(
*  property = if_salv_wd_c_ddic_binding=>bind_prop_text
*  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
*  lo_col_header->set_text( 'PLANT' ).
*  lr_col->set_width( '80' ).
*
*  "Code Ends
*
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'ASTYP_TXT' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Service Category' ).
**  lr_col->set_width( '40' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MEINS' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'UOM' ).
**  lr_col->set_width( '40' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MATKL' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Mat.Grp' ).
**  lr_col->set_width( '40' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'SPART' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Division' ).
**  lr_col->set_width( '40' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'BKLAS' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Valuation Class' ).
**  lr_col->set_width( '60' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'EAN11' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'EAN' ).
**  lr_col->set_width( '60' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'BEGRU' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Auth.Grp' ).
**  lr_col->set_width( '40' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'ASKTX' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Service Short Text' ).
**  lr_col->set_width( '100' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MSTDE' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Val. Date' ).
**  lr_col->set_width( '70' ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MSTAE' ).
**  lo_col_header = lr_col->get_header( ).
**  lo_col_header->set_prop_ddic_binding_field(
**  property = if_salv_wd_c_ddic_binding=>bind_prop_text
**  value = if_salv_wd_c_ddic_binding=>ddic_bind_none ).
**  lo_col_header->set_text( 'Status for Service' ).
**  lr_col->set_width( '50' ).
**
*** to hide the fields in alv for non-display
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'CNT_REC' ).
**  lr_col->set_visible( if_wdl_core=>visibility_none ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'LBNUM' ).
**  lr_col->set_visible( if_wdl_core=>visibility_none ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'MLANG' ).
**  lr_col->set_visible( if_wdl_core=>visibility_none ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'LSTHI' ).
**  lr_col->set_visible( if_wdl_core=>visibility_none ).
**
**  lr_col = lo_value->if_salv_wd_column_settings~get_column( 'ASTYP' ).
**  lr_col->set_visible( if_wdl_core=>visibility_none ).

ENDMETHOD.

* +-------------------------------------------------------------------+
* |  event handlers                                                   |
* +-------------------------------------------------------------------+

method HANDLEFRM_ALT .
  "Added by Abhi on 29/Sep/15.
   DATA lo_nd_roadmap  TYPE REF TO if_wd_context_node.

  DATA lo_el_roadmap  TYPE REF TO if_wd_context_element.

lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).


  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_SEARCH_CP' ).
  "End
endmethod.

method HANDLEFRM_PLANT .
  "Added by Abhi on 29/Sep/15.
   DATA lo_nd_roadmap  TYPE REF TO if_wd_context_node.

  DATA lo_el_roadmap  TYPE REF TO if_wd_context_element.

lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).


  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_SEARCH_CP' ).
  "End
endmethod.

method HANDLEFROM_CHANGE .
  "Added by Abhi on 29/Sep/15.
   DATA lo_nd_roadmap  TYPE REF TO if_wd_context_node.

  DATA lo_el_roadmap  TYPE REF TO if_wd_context_element.

lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).


  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_SEARCH_CP' ).
  "End
endmethod.

method HANDLEFROM_MASS_CHG . "#EC NEEDED
endmethod.

method HANDLESEARCH .
  "Added by Abhi on 29/Sep/15.
   DATA lo_nd_roadmap  TYPE REF TO if_wd_context_node.

  DATA lo_el_roadmap  TYPE REF TO if_wd_context_element.

lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).


  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_SEARCH_CP' ).
  "End
endmethod.

METHOD onactionbom_browser .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lv_url TYPE string.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA matnr1            TYPE matnr.
  DATA lv_stlal1         TYPE stlal.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  DATA ln_bom_browse TYPE REF TO if_wd_context_node.
  DATA le_bom_browse TYPE REF TO if_wd_context_element.
  DATA ls_bom_browse TYPE        wd_this->element_bom_browse.

  ln_bom_browse = wd_context->get_child_node( name = wd_this->wdctx_bom_browse ).
  le_bom_browse = ln_bom_browse->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    IF ls_search_out IS NOT INITIAL.

      MOVE ls_search_out-matnr TO ls_bom_browse-matnr.
      MOVE ls_search_out-werks TO ls_bom_browse-werks.
      MOVE ls_search_out-stlal TO ls_bom_browse-stlal.

      ln_bom_browse->bind_structure( ls_bom_browse ).

      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CSMB%20RC29L-MATNR='
        ls_bom_browse-matnr  ';RC29L-WERKS=' ls_bom_browse-werks ';RC29L-STLAL=' ls_bom_browse-stlal ';DYNP_OKCODE=/00'
         INTO lv_url.

      lo_window_manager->create_external_window(
         EXPORTING
           url    = lv_url
         RECEIVING
           window = lo_window ).
      lo_window->open( ).

*      wd_this->fire_to_browse_main_plg( ).

    ENDIF.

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
        message_text = 'No Records Selected'.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_url TYPE string.
*
*  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*  DATA lo_api_component  TYPE REF TO if_wd_component.
*  DATA lo_window         TYPE REF TO if_wd_window.
*  DATA matnr1            TYPE matnr.
*  DATA lv_stlal1         TYPE stlal.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  DATA ln_bom_browse TYPE REF TO if_wd_context_node.
*  DATA le_bom_browse TYPE REF TO if_wd_context_element.
*  DATA ls_bom_browse TYPE        wd_this->element_bom_browse.
*
*  ln_bom_browse = wd_context->get_child_node( name = wd_this->wdctx_bom_browse ).
*  le_bom_browse = ln_bom_browse->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    IF ls_search_out IS NOT INITIAL.
*
*      MOVE ls_search_out-matnr TO ls_bom_browse-matnr.
*      MOVE ls_search_out-werks TO ls_bom_browse-werks.
*      MOVE ls_search_out-stlal TO ls_bom_browse-stlal.
*
*      ln_bom_browse->bind_structure( ls_bom_browse ).
*
*      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CSMB%20RC29L-MATNR='
*        ls_bom_browse-matnr  ';RC29L-WERKS=' ls_bom_browse-werks ';RC29L-STLAL=' ls_bom_browse-stlal ';DYNP_OKCODE=/00'
*         INTO lv_url.
*
*      lo_window_manager->create_external_window(
*         EXPORTING
*           url    = lv_url
*         RECEIVING
*           window = lo_window ).
*      lo_window->open( ).
*
**      wd_this->fire_to_browse_main_plg( ).
*
*    ENDIF.
*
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
*        message_manager = lo_message_manager.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionbom_change .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA lv_string TYPE string.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.
  "Added by Abhi on 31/Oct/15.
  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.

  DATA lo_el_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE wd_this->element_search_out.
  DATA lv_transid TYPE /inowits/transid.
*   get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).


  lo_el_search_out = lo_nd_search_out->get_lead_selection( ).

*   get all declared attributes
  IF lo_el_search_out IS NOT INITIAL.
    lo_el_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    wd_comp_controller->header_validation( IMPORTING ev_err = DATA(lv_error) ).
    IF lv_error IS INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_search_out-matnr
        IMPORTING
          output = ls_search_out-matnr.

      DATA: lv_stlnr TYPE stnum.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_search_out-stlnr
        IMPORTING
          output = lv_stlnr.


      SELECT MAX( transid )
        FROM /inowits/mb_mast
        INTO lv_transid
        WHERE matnr = ls_search_out-matnr
        AND werks = ls_search_out-werks
        AND stlan = ls_search_out-stlan
        AND stlnr = lv_stlnr
        AND stlal = ls_search_out-stlal .

      SELECT SINGLE transid
        FROM /inowits/m_trans
        INTO lv_transid
        WHERE ( status = '02' OR status = '04' OR status = '01' )
        AND app_id = 'BX' AND transid = lv_transid.


      IF sy-subrc EQ 4.
        "End


        l_cmp_api = wd_comp_controller->wd_get_api( ).
        l_window_manager = l_cmp_api->get_window_manager( ).

        lv_string = 'This will change the selected BOM Details'.
        INSERT lv_string INTO TABLE l_text.

        INSERT `Do you want to continue ?` INTO TABLE l_text.

        l_popup = l_window_manager->create_popup_to_confirm(
        text = l_text button_kind = if_wd_window=>co_buttons_yesno
        message_type = if_wd_window=>co_msg_type_question
        window_title = 'BOM Change:Confirmation'
        window_position = if_wd_window=>co_center ).


        l_api = wd_this->wd_get_api( ).
        l_popup->subscribe_to_button_event(
        button = if_wd_window=>co_button_yes
        action_name = 'YES_CHANGE'
        action_view = l_api
        is_default_button = abap_true ).


        l_popup->subscribe_to_button_event(
        button = if_wd_window=>co_button_no
        action_name = 'NO'
        action_view = l_api
        is_default_button = abap_false ).

        l_popup->open( ).
      ELSE.
        "Already in change process
        DATA lv_err TYPE string.
        CONCATENATE 'BOM No ' ls_search_out-stlnr 'is already in process to change '
         INTO lv_err SEPARATED BY space.
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = lv_err.
      ENDIF.
    ENDIF.

  ELSE.
    "Not selected any material.
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please select a record'.

  ENDIF.
*  DATA ln_stpo        TYPE REF TO   if_wd_context_node.
*  DATA le_stpo        TYPE REF TO   if_wd_context_element.
*  DATA ls_stpo        TYPE          wd_this->element_stpo.
*  DATA lt_stpo        TYPE          wd_this->elements_stpo.
*
*  DATA ln_stko        TYPE REF TO   if_wd_context_node.
*  DATA le_stko        TYPE REF TO   if_wd_context_element.
*  DATA ls_stko        TYPE          wd_this->element_stko.
*  DATA lt_stko        TYPE          wd_this->elements_stko.
*
*  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
*  DATA le_stpu        TYPE REF TO   if_wd_context_element.
*  DATA ls_stpu        TYPE          wd_this->element_stpu.
*  DATA lt_stpu        TYPE          wd_this->elements_stpu.
*
*  DATA ln_search_out  TYPE REF TO   if_wd_context_node.
*  DATA le_search_out  TYPE REF TO   if_wd_context_element.
*  DATA ls_search_out  TYPE          wd_this->element_search_out.
*
*  DATA ln_mast        TYPE REF TO   if_wd_context_node.
*  DATA le_mast        TYPE REF TO   if_wd_context_element.
*  DATA ls_mast        TYPE          mast.
*  DATA ls_mast1       TYPE          wd_this->element_mast.
*
*  DATA lt_stpo2       TYPE TABLE OF stpo.
*  DATA ls_stpo2       TYPE          stpo.
*
*  DATA lt_stpo1       TYPE TABLE OF stpo_api02." bom_item_api01.
*  DATA ls_stpo1       TYPE          stpo_api02."bom_item_api01.
*
*  DATA lt_stko1       TYPE TABLE OF stko_api02.
*  DATA ls_stko1       TYPE          stko_api02.
*
*  DATA ls_stpu1       TYPE          stpu_api01.
*  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
*
*  DATA thead          TYPE          thead.
*  DATA lt_lines       TYPE TABLE OF tline.
*
*  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
*  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.
*
*  DATA lv_stlkn       TYPE          stlkn.
*
*  DATA lv_tabix       TYPE sy-tabix.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*
*  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
*  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*
*  le_search_out = ln_search_out->get_element( ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_search_out->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_search_out ).
*
* "Added by Abhi on 12/oct/15.
*  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*    EXPORTING
*      input         = ls_search_out-matnr
*   IMPORTING
*     OUTPUT        = ls_search_out-matnr.
* "End.
*
*  IF le_search_out IS INITIAL.
*
** report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No records has been selected'.
*
*  ELSE.
*
*
*    MOVE-CORRESPONDING ls_search_out TO ls_mast1.
*
**    IF ls_mast1-werks IS NOT INITIAL.
*
*    SELECT SINGLE *
*      FROM mast
*      INTO ls_mast
*     WHERE matnr = ls_mast1-matnr
*       AND stlan = ls_mast1-stlan
*       AND stlnr = ls_mast1-stlnr
*       AND stlal = ls_mast1-stlal
*       AND werks = ls_mast1-werks.
*
**    ELSE.
**
**      SELECT SINGLE *
**        FROM mast
**        INTO ls_mast
**       WHERE matnr = ls_mast1-matnr
**         AND stlan = ls_mast1-stlan
**         AND stlnr = ls_mast1-stlnr
**         AND stlal = ls_mast1-stlal.
**
**    ENDIF.
*
*
*
*    CALL FUNCTION 'CSAP_MAT_BOM_READ'
*      EXPORTING
*        material    = ls_mast1-matnr
*        plant       = ls_mast1-werks
*        bom_usage   = ls_mast1-stlan
*        alternative = ls_mast1-stlal
*      TABLES
*        t_stpo      = lt_stpo1
*        t_stko      = lt_stko1
*        t_stpu      = lt_stpu1
*      EXCEPTIONS
*        error       = 1
*        OTHERS      = 2.
*    IF sy-subrc <> 0.
** Implement suitable error handling here
*    ENDIF.
*
*    thead-tdobject  = 'BOM'.
*    thead-tdid      = 'MZU'.
*    thead-tdspras   = 'E'.
*
*    CONCATENATE sy-mandt
*                'M'
*                ls_mast1-stlnr
*      INTO thead-tdname.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_mast1-stlnr
*      IMPORTING
*        output = ls_mast1-stlnr.
*
*
*    SELECT * FROM stpo APPENDING CORRESPONDING FIELDS OF TABLE lt_stpo2
*      FOR ALL ENTRIES IN lt_stpo1
*    WHERE stlty = 'M' AND stlnr = ls_mast1-stlnr AND
*          stlkn = lt_stpo1-item_node.
*
*
*
*    LOOP AT lt_stpo1
*      INTO ls_stpo1.
*
*      MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
*      MOVE ls_stpo1-item_categ  TO ls_stpo-postp.
*      MOVE ls_stpo1-item_no     TO ls_stpo-posnr.
*      MOVE ls_stpo1-component   TO ls_stpo-idnrk.
*      MOVE ls_stpo1-comp_qty    TO ls_stpo-menge.
*      MOVE ls_stpo1-comp_unit   TO ls_stpo-meins.
*      MOVE ls_stpo1-fixed_qty   TO ls_stpo-fmeng.
*      MOVE ls_stpo1-item_text1  TO ls_stpo-potx1.
*      MOVE ls_stpo1-item_text2  TO ls_stpo-potx2.
*      MOVE ls_stpo1-sortstring  TO ls_stpo-sortf.
*      MOVE ls_stpo1-rel_cost    TO ls_stpo-sanka.
*      MOVE ls_stpo1-rel_engin   TO ls_stpo-sanko.
*      MOVE ls_stpo1-rel_pmaint  TO ls_stpo-sanin.
*      MOVE ls_stpo1-rel_prod    TO ls_stpo-sanfe.
*      MOVE ls_stpo1-rel_sales   TO ls_stpo-rvrel.
*      MOVE ls_stpo1-spare_part  TO ls_stpo-erskz.
*      MOVE ls_stpo1-mat_provis  TO ls_stpo-beikz.
*      MOVE ls_stpo1-bulk_mat    TO ls_stpo-schgt.
*      MOVE ls_stpo1-rec_allowd  TO ls_stpo-rekrs.
*      MOVE ls_stpo1-comp_scrap  TO ls_stpo-ausch.
*      MOVE ls_stpo1-op_scrap    TO ls_stpo-avoau.
*      MOVE ls_stpo1-op_net_ind  TO ls_stpo-netau.
*      MOVE ls_stpo1-distr_key   TO ls_stpo-verti.
*      MOVE ls_stpo1-expl_type   TO ls_stpo-dspst.
*      MOVE ls_stpo1-spproctype  TO ls_stpo-itsob.
*      MOVE ls_stpo1-supplyarea  TO ls_stpo-prvbe.
*      MOVE ls_stpo1-issue_loc   TO ls_stpo-lgort.
*      MOVE ls_stpo1-lead_time   TO ls_stpo-nlfzt.
*      MOVE ls_stpo1-op_lead_tm  TO ls_stpo-nlfzv.
*      MOVE ls_stpo1-op_lt_unit  TO ls_stpo-nlfmv.
*      MOVE ls_stpo1-co_product  TO ls_stpo-kzkup.
*      MOVE ls_stpo1-discon_grp  TO ls_stpo-nfeag.
*      MOVE ls_stpo1-follow_grp  TO ls_stpo-nfgrp.
*      MOVE ls_stpo1-ai_group    TO ls_stpo-alpgr.
*      MOVE ls_stpo1-ai_strateg  TO ls_stpo-alpst.
*      MOVE ls_stpo1-ai_prio     TO ls_stpo-alprf.
*      MOVE ls_stpo1-usage_prob  TO ls_stpo-ewahr.
*      MOVE ls_stpo1-refpoint    TO ls_stpo-rfpnt.
*      MOVE ls_stpo1-pm_assmbly  TO ls_stpo-stkkz.
*      MOVE ls_stpo1-cost_elem   TO ls_stpo-sakto.
*      MOVE ls_stpo1-deliv_time  TO ls_stpo-lifzt.
*      MOVE ls_stpo1-grp_time    TO ls_stpo-webaz.
*      MOVE ls_stpo1-mat_group   TO ls_stpo-matkl.
*      MOVE ls_stpo1-price       TO ls_stpo-preis.
*      MOVE ls_stpo1-price_unit  TO ls_stpo-peinh.
*      MOVE ls_stpo1-currency    TO ls_stpo-waers.
*      MOVE ls_stpo1-purch_grp   TO ls_stpo-ekgrp.
*      MOVE ls_stpo1-purch_org   TO ls_stpo-ekorg.
*      MOVE ls_stpo1-vendor      TO ls_stpo-lifnr.
*      MOVE ls_stpo1-vsi_no      TO ls_stpo-roanz.
*      MOVE ls_stpo1-vsi_qty     TO ls_stpo-romen.
*      MOVE ls_stpo1-vsi_size1   TO ls_stpo-roms1.
*      MOVE ls_stpo1-vsi_size2   TO ls_stpo-roms2.
*      MOVE ls_stpo1-vsi_size3   TO ls_stpo-roms3.
*      MOVE ls_stpo1-vsi_szunit  TO ls_stpo-romei.
*      MOVE ls_stpo1-vsi_formul  TO ls_stpo-rform.
*      MOVE ls_stpo1-document    TO ls_stpo-doknr.
*      MOVE ls_stpo1-doc_type    TO ls_stpo-dokar.
*      MOVE ls_stpo1-doc_part    TO ls_stpo-doktl.
*      MOVE ls_stpo1-doc_vers    TO ls_stpo-dokvr.
*      MOVE ls_stpo1-class       TO ls_stpo-class.
*      MOVE ls_stpo1-class_type  TO ls_stpo-klart.
*      MOVE ls_stpo1-res_itm_ct  TO ls_stpo-potpr.
*      MOVE ls_stpo1-sel_cond    TO ls_stpo-kzclb.
*      MOVE ls_stpo1-reqd_comp   TO ls_stpo-clobk.
*      MOVE ls_stpo1-mult_selec  TO ls_stpo-clmul.
*      MOVE ls_stpo1-rel_hlconf  TO ls_stpo-sanvs.
*      MOVE ls_stpo1-cad_ind     TO ls_stpo-cadpo.
*      MOVE ls_stpo1-itm_ident   TO ls_stpo-itmid.
*      MOVE ls_stpo1-item_guid   TO ls_stpo-guid.
*      MOVE ls_stpo1-valid_from  TO ls_stpo-datuv.
*      MOVE ls_stpo1-change_no   TO ls_stpo-aennr.
*      MOVE ls_stpo1-identifier  TO ls_stpo-ident.
*      MOVE ls_stpo1-bom_no      TO ls_stpo-stlnr.
*      MOVE ls_stpo1-item_node   TO ls_stpo-stlkn.
*      MOVE ls_stpo1-item_count  TO ls_stpo-stpoz.
*      MOVE ls_stpo1-recursive   TO ls_stpo-rekri.
*      MOVE ls_stpo1-dep_link    TO ls_stpo-knobj.
*      MOVE ls_stpo1-ale_ind     TO ls_stpo-alekz.
*      MOVE ls_stpo1-valid_to    TO ls_stpo-datub.
*      MOVE ls_stpo1-chg_no_to   TO ls_stpo-aenra.
*      MOVE ls_stpo1-created_on  TO ls_stpo-andat.
*      MOVE ls_stpo1-created_by  TO ls_stpo-annam.
*      MOVE ls_stpo1-changed_on  TO ls_stpo-aedat.
*      MOVE ls_stpo1-changed_by  TO ls_stpo-aenam.
*      MOVE ls_stpo1-fldelete    TO ls_stpo-lkenz.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input  = ls_stpo1-component
*        IMPORTING
*          output = ls_stpo1-component.
*
*
*      SELECT SINGLE maktx
*        FROM makt
*        INTO ls_stpo-ktext
*      WHERE matnr EQ ls_stpo1-component
*        AND spras EQ sy-langu.
*
*      APPEND ls_stpo TO lt_stpo.
*
**      lv_stlkn = ls_stpo-itmid.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input  = lv_stlkn
**        IMPORTING
**          output = lv_stlkn.
*
*
*      LOOP AT lt_stpu1
*        INTO ls_stpu1
*       WHERE stlkn EQ ls_stpo-itmid."lv_stlkn.
*
*        CLEAR ls_st_stpu.
*
*        MOVE-CORRESPONDING ls_stpu1 TO ls_st_stpu.
*
**        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**          EXPORTING
**            input  = ls_st_stpu-stlkn
**          IMPORTING
**            output = ls_st_stpu-stlkn.
*
*        APPEND ls_st_stpu TO lt_st_stpu.
*
*      ENDLOOP.
*
*    ENDLOOP.
*
*
*    LOOP AT lt_stpo2 INTO ls_stpo2.
*      lv_tabix = sy-tabix.
*      MOVE-CORRESPONDING ls_stpo2 TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX lv_tabix TRANSPORTING upskz.
*      CLEAR : ls_stpo2.
*    ENDLOOP.
*
*
*    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
*
*
*    lo_interfacecontroller->get_stpu( lt_st_stpu ).
*
*    LOOP AT lt_stko1
*      INTO ls_stko1.
*
*      REPLACE ALL OCCURRENCES OF ',' IN ls_stko1-base_quan WITH ' '.
*
*      CONDENSE ls_stko1-base_quan NO-GAPS.
*
*      MOVE ls_stko1-base_quan   TO ls_stko-bmeng.
*      MOVE ls_stko1-base_unit   TO ls_stko-bmein.
*      MOVE ls_stko1-bom_status  TO ls_stko-stlst.
*      MOVE ls_stko1-alt_text    TO ls_stko-stktx.
*      MOVE ls_stko1-laboratory  TO ls_stko-labor.
*      MOVE ls_stko1-delete_ind  TO ls_stko-lkenz.
*      MOVE ls_stko1-bom_text    TO ls_stko-ztext.
*      MOVE ls_stko1-auth_group  TO ls_stko-stlbe.
*      MOVE ls_stko1-cad_ind     TO ls_stko-cadkz.
*      MOVE ls_stko1-id_guid     TO ls_stko-guidx.
*      MOVE ls_stko1-bom_no      TO ls_stko-stlnr.
*      MOVE ls_stko1-ale_ind     TO ls_stko-alekz.
*      MOVE ls_stko1-created_on  TO ls_stko-andat.
*      MOVE ls_stko1-created_by  TO ls_stko-annam.
*      MOVE ls_stko1-changed_on  TO ls_stko-aedat.
*      MOVE ls_stko1-changed_by  TO ls_stko-aenam.
*      MOVE ls_stko1-valid_from  TO ls_stko-datuv.
*
*      APPEND ls_stko TO lt_stko.
*
*    ENDLOOP.
*
**    LOOP AT lt_stpu1
**      INTO ls_stpu1.
**
**      ls_stpu-item = sy-tabix.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**        EXPORTING
**          input  = ls_stpu-item
**        IMPORTING
**          output = ls_stpu-item.
**
***      IF ls_stpu1-pointer = '1'.
***        MOVE '0010' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '2'.
***        MOVE '0020' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '3'.
***        MOVE '0030' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '4'.
***        MOVE '0040' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '5'.
***        MOVE '0050' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '6'.
***        MOVE '0060' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '7'.
***        MOVE '0070' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '8'.
***        MOVE '0080' TO ls_stpu-item.
***      ENDIF.
**
**      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
**      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
**      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
**      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
**      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
**      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
**      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
**      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
**
**      APPEND ls_stpu TO lt_stpu.
**
**    ENDLOOP.
*
*    ln_mast->bind_structure( ls_mast1 ).
*
*    IF lt_stpo IS NOT INITIAL.
*
*      ln_stpo->bind_table( lt_stpo ).
*
*    ENDIF.
*
*    IF ls_stko IS NOT INITIAL.
*
*      ln_stko->bind_structure( ls_stko ).
*
*    ENDIF.
*
**    IF lt_stpu IS NOT INITIAL.
**
**      ln_stpu->bind_table( lt_stpu ).
**
**    ENDIF.
*
*    wd_this->fire_change_plg( ).
*
*  ENDIF.

    "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA lv_string TYPE string.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*  "Added by Abhi on 31/Oct/15.
*  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE wd_this->element_search_out.
*  DATA lv_transid TYPE /inowits/transid.
**   get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*
*
*  lo_el_search_out = lo_nd_search_out->get_lead_selection( ).
*
**   get all declared attributes
*  IF lo_el_search_out IS NOT INITIAL.
*    lo_el_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_search_out-matnr
*      IMPORTING
*        output = ls_search_out-matnr.
*
*    DATA: lv_stlnr TYPE stnum.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_search_out-stlnr
*      IMPORTING
*        output = lv_stlnr.
*
*
*    SELECT SINGLE transid
*      FROM /inowits/mb_mast
*      INTO lv_transid
*      WHERE matnr = ls_search_out-matnr
*      AND werks = ls_search_out-werks
*      AND stlan = ls_search_out-stlan
*      AND stlnr = lv_stlnr
*      AND stlal = ls_search_out-stlal .
*
*    SELECT SINGLE transid
*      FROM /inowits/m_trans
*      INTO lv_transid
*      WHERE ( status = '02' OR status = '04' OR status = '01' )
*      AND app_id = 'BX' AND transid = lv_transid.
*
*
*    IF sy-subrc EQ 4.
*      "End
*
*
*      l_cmp_api = wd_comp_controller->wd_get_api( ).
*      l_window_manager = l_cmp_api->get_window_manager( ).
*
*      lv_string = 'This will change the selected BOM Details'.
*      INSERT lv_string INTO TABLE l_text.
*
*      INSERT `Do you want to continue ?` INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*      text = l_text button_kind = if_wd_window=>co_buttons_yesno
*      message_type = if_wd_window=>co_msg_type_question
*      window_title = 'Cancel:  Confirmation'
*      window_position = if_wd_window=>co_center ).
*
*
*      l_api = wd_this->wd_get_api( ).
*      l_popup->subscribe_to_button_event(
*      button = if_wd_window=>co_button_yes
*      action_name = 'YES_CHANGE'
*      action_view = l_api
*      is_default_button = abap_true ).
*
*
*      l_popup->subscribe_to_button_event(
*      button = if_wd_window=>co_button_no
*      action_name = 'NO'
*      action_view = l_api
*      is_default_button = abap_false ).
*
*      l_popup->open( ).
*    ELSE.
*      "Already in change process
*      DATA lv_err TYPE string.
*      CONCATENATE 'BOM No ' ls_search_out-stlnr 'is already in process to change '
*       INTO lv_err SEPARATED BY space.
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = lv_err.
*    ENDIF.
*  ELSE.
*    "Not selected any material.
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'Please Select a Record'.
*  ENDIF.
*
**  DATA ln_stpo        TYPE REF TO   if_wd_context_node.
**  DATA le_stpo        TYPE REF TO   if_wd_context_element.
**  DATA ls_stpo        TYPE          wd_this->element_stpo.
**  DATA lt_stpo        TYPE          wd_this->elements_stpo.
**
**  DATA ln_stko        TYPE REF TO   if_wd_context_node.
**  DATA le_stko        TYPE REF TO   if_wd_context_element.
**  DATA ls_stko        TYPE          wd_this->element_stko.
**  DATA lt_stko        TYPE          wd_this->elements_stko.
**
**  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
**  DATA le_stpu        TYPE REF TO   if_wd_context_element.
**  DATA ls_stpu        TYPE          wd_this->element_stpu.
**  DATA lt_stpu        TYPE          wd_this->elements_stpu.
**
**  DATA ln_search_out  TYPE REF TO   if_wd_context_node.
**  DATA le_search_out  TYPE REF TO   if_wd_context_element.
**  DATA ls_search_out  TYPE          wd_this->element_search_out.
**
**  DATA ln_mast        TYPE REF TO   if_wd_context_node.
**  DATA le_mast        TYPE REF TO   if_wd_context_element.
**  DATA ls_mast        TYPE          mast.
**  DATA ls_mast1       TYPE          wd_this->element_mast.
**
**  DATA lt_stpo2       TYPE TABLE OF stpo.
**  DATA ls_stpo2       TYPE          stpo.
**
**  DATA lt_stpo1       TYPE TABLE OF stpo_api02." bom_item_api01.
**  DATA ls_stpo1       TYPE          stpo_api02."bom_item_api01.
**
**  DATA lt_stko1       TYPE TABLE OF stko_api02.
**  DATA ls_stko1       TYPE          stko_api02.
**
**  DATA ls_stpu1       TYPE          stpu_api01.
**  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
**
**  DATA thead          TYPE          thead.
**  DATA lt_lines       TYPE TABLE OF tline.
**
**  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
**  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.
**
**  DATA lv_stlkn       TYPE          stlkn.
**
**  DATA lv_tabix       TYPE sy-tabix.
**
*** get message manager
**  DATA lo_api_controller     TYPE REF TO if_wd_controller.
**  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
**
**  lo_api_controller ?= wd_this->wd_get_api( ).
**
**  CALL METHOD lo_api_controller->get_message_manager
**    RECEIVING
**      message_manager = lo_message_manager.
**
**
**  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
**  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
**  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
**  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
**
**  le_search_out = ln_search_out->get_element( ).
**  le_mast = ln_mast->get_element( ).
**
**  ln_search_out->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_search_out ).
**
** "Added by Abhi on 12/oct/15.
**  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**    EXPORTING
**      input         = ls_search_out-matnr
**   IMPORTING
**     OUTPUT        = ls_search_out-matnr.
** "End.
**
**  IF le_search_out IS INITIAL.
**
*** report message
**    CALL METHOD lo_message_manager->report_error_message
**      EXPORTING
**        message_text = 'No records has been selected'.
**
**  ELSE.
**
**
**    MOVE-CORRESPONDING ls_search_out TO ls_mast1.
**
***    IF ls_mast1-werks IS NOT INITIAL.
**
**    SELECT SINGLE *
**      FROM mast
**      INTO ls_mast
**     WHERE matnr = ls_mast1-matnr
**       AND stlan = ls_mast1-stlan
**       AND stlnr = ls_mast1-stlnr
**       AND stlal = ls_mast1-stlal
**       AND werks = ls_mast1-werks.
**
***    ELSE.
***
***      SELECT SINGLE *
***        FROM mast
***        INTO ls_mast
***       WHERE matnr = ls_mast1-matnr
***         AND stlan = ls_mast1-stlan
***         AND stlnr = ls_mast1-stlnr
***         AND stlal = ls_mast1-stlal.
***
***    ENDIF.
**
**
**
**    CALL FUNCTION 'CSAP_MAT_BOM_READ'
**      EXPORTING
**        material    = ls_mast1-matnr
**        plant       = ls_mast1-werks
**        bom_usage   = ls_mast1-stlan
**        alternative = ls_mast1-stlal
**      TABLES
**        t_stpo      = lt_stpo1
**        t_stko      = lt_stko1
**        t_stpu      = lt_stpu1
**      EXCEPTIONS
**        error       = 1
**        OTHERS      = 2.
**    IF sy-subrc <> 0.
*** Implement suitable error handling here
**    ENDIF.
**
**    thead-tdobject  = 'BOM'.
**    thead-tdid      = 'MZU'.
**    thead-tdspras   = 'E'.
**
**    CONCATENATE sy-mandt
**                'M'
**                ls_mast1-stlnr
**      INTO thead-tdname.
**
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**      EXPORTING
**        input  = ls_mast1-stlnr
**      IMPORTING
**        output = ls_mast1-stlnr.
**
**
**    SELECT * FROM stpo APPENDING CORRESPONDING FIELDS OF TABLE lt_stpo2
**      FOR ALL ENTRIES IN lt_stpo1
**    WHERE stlty = 'M' AND stlnr = ls_mast1-stlnr AND
**          stlkn = lt_stpo1-item_node.
**
**
**
**    LOOP AT lt_stpo1
**      INTO ls_stpo1.
**
**      MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
**      MOVE ls_stpo1-item_categ  TO ls_stpo-postp.
**      MOVE ls_stpo1-item_no     TO ls_stpo-posnr.
**      MOVE ls_stpo1-component   TO ls_stpo-idnrk.
**      MOVE ls_stpo1-comp_qty    TO ls_stpo-menge.
**      MOVE ls_stpo1-comp_unit   TO ls_stpo-meins.
**      MOVE ls_stpo1-fixed_qty   TO ls_stpo-fmeng.
**      MOVE ls_stpo1-item_text1  TO ls_stpo-potx1.
**      MOVE ls_stpo1-item_text2  TO ls_stpo-potx2.
**      MOVE ls_stpo1-sortstring  TO ls_stpo-sortf.
**      MOVE ls_stpo1-rel_cost    TO ls_stpo-sanka.
**      MOVE ls_stpo1-rel_engin   TO ls_stpo-sanko.
**      MOVE ls_stpo1-rel_pmaint  TO ls_stpo-sanin.
**      MOVE ls_stpo1-rel_prod    TO ls_stpo-sanfe.
**      MOVE ls_stpo1-rel_sales   TO ls_stpo-rvrel.
**      MOVE ls_stpo1-spare_part  TO ls_stpo-erskz.
**      MOVE ls_stpo1-mat_provis  TO ls_stpo-beikz.
**      MOVE ls_stpo1-bulk_mat    TO ls_stpo-schgt.
**      MOVE ls_stpo1-rec_allowd  TO ls_stpo-rekrs.
**      MOVE ls_stpo1-comp_scrap  TO ls_stpo-ausch.
**      MOVE ls_stpo1-op_scrap    TO ls_stpo-avoau.
**      MOVE ls_stpo1-op_net_ind  TO ls_stpo-netau.
**      MOVE ls_stpo1-distr_key   TO ls_stpo-verti.
**      MOVE ls_stpo1-expl_type   TO ls_stpo-dspst.
**      MOVE ls_stpo1-spproctype  TO ls_stpo-itsob.
**      MOVE ls_stpo1-supplyarea  TO ls_stpo-prvbe.
**      MOVE ls_stpo1-issue_loc   TO ls_stpo-lgort.
**      MOVE ls_stpo1-lead_time   TO ls_stpo-nlfzt.
**      MOVE ls_stpo1-op_lead_tm  TO ls_stpo-nlfzv.
**      MOVE ls_stpo1-op_lt_unit  TO ls_stpo-nlfmv.
**      MOVE ls_stpo1-co_product  TO ls_stpo-kzkup.
**      MOVE ls_stpo1-discon_grp  TO ls_stpo-nfeag.
**      MOVE ls_stpo1-follow_grp  TO ls_stpo-nfgrp.
**      MOVE ls_stpo1-ai_group    TO ls_stpo-alpgr.
**      MOVE ls_stpo1-ai_strateg  TO ls_stpo-alpst.
**      MOVE ls_stpo1-ai_prio     TO ls_stpo-alprf.
**      MOVE ls_stpo1-usage_prob  TO ls_stpo-ewahr.
**      MOVE ls_stpo1-refpoint    TO ls_stpo-rfpnt.
**      MOVE ls_stpo1-pm_assmbly  TO ls_stpo-stkkz.
**      MOVE ls_stpo1-cost_elem   TO ls_stpo-sakto.
**      MOVE ls_stpo1-deliv_time  TO ls_stpo-lifzt.
**      MOVE ls_stpo1-grp_time    TO ls_stpo-webaz.
**      MOVE ls_stpo1-mat_group   TO ls_stpo-matkl.
**      MOVE ls_stpo1-price       TO ls_stpo-preis.
**      MOVE ls_stpo1-price_unit  TO ls_stpo-peinh.
**      MOVE ls_stpo1-currency    TO ls_stpo-waers.
**      MOVE ls_stpo1-purch_grp   TO ls_stpo-ekgrp.
**      MOVE ls_stpo1-purch_org   TO ls_stpo-ekorg.
**      MOVE ls_stpo1-vendor      TO ls_stpo-lifnr.
**      MOVE ls_stpo1-vsi_no      TO ls_stpo-roanz.
**      MOVE ls_stpo1-vsi_qty     TO ls_stpo-romen.
**      MOVE ls_stpo1-vsi_size1   TO ls_stpo-roms1.
**      MOVE ls_stpo1-vsi_size2   TO ls_stpo-roms2.
**      MOVE ls_stpo1-vsi_size3   TO ls_stpo-roms3.
**      MOVE ls_stpo1-vsi_szunit  TO ls_stpo-romei.
**      MOVE ls_stpo1-vsi_formul  TO ls_stpo-rform.
**      MOVE ls_stpo1-document    TO ls_stpo-doknr.
**      MOVE ls_stpo1-doc_type    TO ls_stpo-dokar.
**      MOVE ls_stpo1-doc_part    TO ls_stpo-doktl.
**      MOVE ls_stpo1-doc_vers    TO ls_stpo-dokvr.
**      MOVE ls_stpo1-class       TO ls_stpo-class.
**      MOVE ls_stpo1-class_type  TO ls_stpo-klart.
**      MOVE ls_stpo1-res_itm_ct  TO ls_stpo-potpr.
**      MOVE ls_stpo1-sel_cond    TO ls_stpo-kzclb.
**      MOVE ls_stpo1-reqd_comp   TO ls_stpo-clobk.
**      MOVE ls_stpo1-mult_selec  TO ls_stpo-clmul.
**      MOVE ls_stpo1-rel_hlconf  TO ls_stpo-sanvs.
**      MOVE ls_stpo1-cad_ind     TO ls_stpo-cadpo.
**      MOVE ls_stpo1-itm_ident   TO ls_stpo-itmid.
**      MOVE ls_stpo1-item_guid   TO ls_stpo-guid.
**      MOVE ls_stpo1-valid_from  TO ls_stpo-datuv.
**      MOVE ls_stpo1-change_no   TO ls_stpo-aennr.
**      MOVE ls_stpo1-identifier  TO ls_stpo-ident.
**      MOVE ls_stpo1-bom_no      TO ls_stpo-stlnr.
**      MOVE ls_stpo1-item_node   TO ls_stpo-stlkn.
**      MOVE ls_stpo1-item_count  TO ls_stpo-stpoz.
**      MOVE ls_stpo1-recursive   TO ls_stpo-rekri.
**      MOVE ls_stpo1-dep_link    TO ls_stpo-knobj.
**      MOVE ls_stpo1-ale_ind     TO ls_stpo-alekz.
**      MOVE ls_stpo1-valid_to    TO ls_stpo-datub.
**      MOVE ls_stpo1-chg_no_to   TO ls_stpo-aenra.
**      MOVE ls_stpo1-created_on  TO ls_stpo-andat.
**      MOVE ls_stpo1-created_by  TO ls_stpo-annam.
**      MOVE ls_stpo1-changed_on  TO ls_stpo-aedat.
**      MOVE ls_stpo1-changed_by  TO ls_stpo-aenam.
**      MOVE ls_stpo1-fldelete    TO ls_stpo-lkenz.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input  = ls_stpo1-component
**        IMPORTING
**          output = ls_stpo1-component.
**
**
**      SELECT SINGLE maktx
**        FROM makt
**        INTO ls_stpo-ktext
**      WHERE matnr EQ ls_stpo1-component
**        AND spras EQ sy-langu.
**
**      APPEND ls_stpo TO lt_stpo.
**
***      lv_stlkn = ls_stpo-itmid.
***
***      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
***        EXPORTING
***          input  = lv_stlkn
***        IMPORTING
***          output = lv_stlkn.
**
**
**      LOOP AT lt_stpu1
**        INTO ls_stpu1
**       WHERE stlkn EQ ls_stpo-itmid."lv_stlkn.
**
**        CLEAR ls_st_stpu.
**
**        MOVE-CORRESPONDING ls_stpu1 TO ls_st_stpu.
**
***        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
***          EXPORTING
***            input  = ls_st_stpu-stlkn
***          IMPORTING
***            output = ls_st_stpu-stlkn.
**
**        APPEND ls_st_stpu TO lt_st_stpu.
**
**      ENDLOOP.
**
**    ENDLOOP.
**
**
**    LOOP AT lt_stpo2 INTO ls_stpo2.
**      lv_tabix = sy-tabix.
**      MOVE-CORRESPONDING ls_stpo2 TO ls_stpo.
**      MODIFY lt_stpo FROM ls_stpo INDEX lv_tabix TRANSPORTING upskz.
**      CLEAR : ls_stpo2.
**    ENDLOOP.
**
**
**    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
**    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
**
**
**    lo_interfacecontroller->get_stpu( lt_st_stpu ).
**
**    LOOP AT lt_stko1
**      INTO ls_stko1.
**
**      REPLACE ALL OCCURRENCES OF ',' IN ls_stko1-base_quan WITH ' '.
**
**      CONDENSE ls_stko1-base_quan NO-GAPS.
**
**      MOVE ls_stko1-base_quan   TO ls_stko-bmeng.
**      MOVE ls_stko1-base_unit   TO ls_stko-bmein.
**      MOVE ls_stko1-bom_status  TO ls_stko-stlst.
**      MOVE ls_stko1-alt_text    TO ls_stko-stktx.
**      MOVE ls_stko1-laboratory  TO ls_stko-labor.
**      MOVE ls_stko1-delete_ind  TO ls_stko-lkenz.
**      MOVE ls_stko1-bom_text    TO ls_stko-ztext.
**      MOVE ls_stko1-auth_group  TO ls_stko-stlbe.
**      MOVE ls_stko1-cad_ind     TO ls_stko-cadkz.
**      MOVE ls_stko1-id_guid     TO ls_stko-guidx.
**      MOVE ls_stko1-bom_no      TO ls_stko-stlnr.
**      MOVE ls_stko1-ale_ind     TO ls_stko-alekz.
**      MOVE ls_stko1-created_on  TO ls_stko-andat.
**      MOVE ls_stko1-created_by  TO ls_stko-annam.
**      MOVE ls_stko1-changed_on  TO ls_stko-aedat.
**      MOVE ls_stko1-changed_by  TO ls_stko-aenam.
**      MOVE ls_stko1-valid_from  TO ls_stko-datuv.
**
**      APPEND ls_stko TO lt_stko.
**
**    ENDLOOP.
**
***    LOOP AT lt_stpu1
***      INTO ls_stpu1.
***
***      ls_stpu-item = sy-tabix.
***
***      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
***        EXPORTING
***          input  = ls_stpu-item
***        IMPORTING
***          output = ls_stpu-item.
***
****      IF ls_stpu1-pointer = '1'.
****        MOVE '0010' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '2'.
****        MOVE '0020' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '3'.
****        MOVE '0030' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '4'.
****        MOVE '0040' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '5'.
****        MOVE '0050' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '6'.
****        MOVE '0060' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '7'.
****        MOVE '0070' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '8'.
****        MOVE '0080' TO ls_stpu-item.
****      ENDIF.
***
***      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
***      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
***      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
***      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
***      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
***      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
***      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
***      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
***
***      APPEND ls_stpu TO lt_stpu.
***
***    ENDLOOP.
**
**    ln_mast->bind_structure( ls_mast1 ).
**
**    IF lt_stpo IS NOT INITIAL.
**
**      ln_stpo->bind_table( lt_stpo ).
**
**    ENDIF.
**
**    IF ls_stko IS NOT INITIAL.
**
**      ln_stko->bind_structure( ls_stko ).
**
**    ENDIF.
**
***    IF lt_stpu IS NOT INITIAL.
***
***      ln_stpu->bind_table( lt_stpu ).
***
***    ENDIF.
**
**    wd_this->fire_change_plg( ).
**
**  ENDIF.

ENDMETHOD.

METHOD onactionbom_compare .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lv_url TYPE string.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA matnr1            TYPE matnr.
  DATA lv_stlal1         TYPE stlal.

  DATA ln_rc29n      TYPE REF TO if_wd_context_node.
  DATA le_rc29n      TYPE REF TO if_wd_context_element.
  DATA ls_rc29n      TYPE        wd_this->element_rc29n.

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.
  DATA lt_search_out TYPE        wd_this->elements_search_out.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  ln_rc29n = wd_context->get_child_node( name = wd_this->wdctx_rc29n ).
  le_rc29n = ln_rc29n->get_element( ).

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    IF ls_search_out IS NOT INITIAL.

      MOVE ls_search_out-matnr TO matnr1."ls_rc29n-matnr.
      MOVE ls_search_out-werks TO ls_rc29n-werks.
      MOVE ls_search_out-stlan TO ls_rc29n-stlan.
      MOVE ls_search_out-stlal TO lv_stlal1.

      ln_rc29n->bind_structure( ls_rc29n ).

      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CS14%20MATNR1='
        matnr1  ';WERKS1=' ls_rc29n-werks ';STLAL1=' lv_stlal1 ';STLAN1=' ls_rc29n-stlan ';DYNP_OKCODE=/00'
         INTO lv_url.

      lo_window_manager->create_external_window(
         EXPORTING
           url    = lv_url
         RECEIVING
           window = lo_window ).
      lo_window->open( ).


    ENDIF.

  ELSE.
*    get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

*    report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No Records Selected'.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_url TYPE string.
*
*  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*  DATA lo_api_component  TYPE REF TO if_wd_component.
*  DATA lo_window         TYPE REF TO if_wd_window.
*  DATA matnr1            TYPE matnr.
*  DATA lv_stlal1         TYPE stlal.
*
*  DATA ln_rc29n      TYPE REF TO if_wd_context_node.
*  DATA le_rc29n      TYPE REF TO if_wd_context_element.
*  DATA ls_rc29n      TYPE        wd_this->element_rc29n.
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*  DATA lt_search_out TYPE        wd_this->elements_search_out.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*
*  ln_rc29n = wd_context->get_child_node( name = wd_this->wdctx_rc29n ).
*  le_rc29n = ln_rc29n->get_element( ).
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    IF ls_search_out IS NOT INITIAL.
*
*      MOVE ls_search_out-matnr TO matnr1."ls_rc29n-matnr.
*      MOVE ls_search_out-werks TO ls_rc29n-werks.
*      MOVE ls_search_out-stlan TO ls_rc29n-stlan.
*      MOVE ls_search_out-stlal TO lv_stlal1.
*
*      ln_rc29n->bind_structure( ls_rc29n ).
*
*      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CS14%20MATNR1='
*        matnr1  ';WERKS1=' ls_rc29n-werks ';STLAL1=' lv_stlal1 ';STLAN1=' ls_rc29n-stlan ';DYNP_OKCODE=/00'
*         INTO lv_url.
*
*      lo_window_manager->create_external_window(
*         EXPORTING
*           url    = lv_url
*         RECEIVING
*           window = lo_window ).
*      lo_window->open( ).
*
*
*    ENDIF.
*
*  ELSE.
**    get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
**    report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionchange_doc .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lv_url TYPE string.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  DATA ln_rc29n      TYPE REF TO if_wd_context_node.
  DATA le_rc29n      TYPE REF TO if_wd_context_element.
  DATA ls_rc29n      TYPE        wd_this->element_rc29n.

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.
  DATA lt_search_out TYPE        wd_this->elements_search_out.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  ln_rc29n = wd_context->get_child_node( name = wd_this->wdctx_rc29n ).
  le_rc29n = ln_rc29n->get_element( ).

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    IF ls_search_out IS NOT INITIAL.

      MOVE ls_search_out-matnr TO ls_rc29n-matnr.
      MOVE ls_search_out-werks TO ls_rc29n-werks.
      MOVE ls_search_out-stlan TO ls_rc29n-stlan.

      ln_rc29n->bind_structure( ls_rc29n ).

      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CS80%20RC29N-MATNR='
        ls_rc29n-matnr  ';RC29N-WERKS=' ls_rc29n-werks ';RC29N-STLAN=' ls_rc29n-stlan '&~NOHEADEROKCODE=1' '&~OKCODE=ENT1'"';DYNP_OKCODE=/00'
         INTO lv_url.

      lo_window_manager->create_external_window(
         EXPORTING
           url    = lv_url
         RECEIVING
           window = lo_window ).
      lo_window->open( ).


    ENDIF.

  ELSE.
*    get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

*    report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No Records Selected'.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_url TYPE string.
*
*  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*  DATA lo_api_component  TYPE REF TO if_wd_component.
*  DATA lo_window         TYPE REF TO if_wd_window.
*
*  DATA ln_rc29n      TYPE REF TO if_wd_context_node.
*  DATA le_rc29n      TYPE REF TO if_wd_context_element.
*  DATA ls_rc29n      TYPE        wd_this->element_rc29n.
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*  DATA lt_search_out TYPE        wd_this->elements_search_out.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*
*  ln_rc29n = wd_context->get_child_node( name = wd_this->wdctx_rc29n ).
*  le_rc29n = ln_rc29n->get_element( ).
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    IF ls_search_out IS NOT INITIAL.
*
*      MOVE ls_search_out-matnr TO ls_rc29n-matnr.
*      MOVE ls_search_out-werks TO ls_rc29n-werks.
*      MOVE ls_search_out-stlan TO ls_rc29n-stlan.
*
*      ln_rc29n->bind_structure( ls_rc29n ).
*
*      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CS80%20RC29N-MATNR='
*        ls_rc29n-matnr  ';RC29N-WERKS=' ls_rc29n-werks ';RC29N-STLAN=' ls_rc29n-stlan '&~NOHEADEROKCODE=1' '&~OKCODE=ENT1'"';DYNP_OKCODE=/00'
*         INTO lv_url.
*
*      lo_window_manager->create_external_window(
*         EXPORTING
*           url    = lv_url
*         RECEIVING
*           window = lo_window ).
*      lo_window->open( ).
*
*
*    ENDIF.
*
*  ELSE.
**    get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
**    report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionconfigure .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lv_url TYPE string.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA matnr1            TYPE matnr.
  DATA lv_stlal1         TYPE stlal.

  DATA ln_rc29n      TYPE REF TO if_wd_context_node.
  DATA le_rc29n      TYPE REF TO if_wd_context_element.
  DATA ls_rc29n      TYPE        wd_this->element_rc29n.

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.
  DATA lt_search_out TYPE        wd_this->elements_search_out.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  ln_rc29n = wd_context->get_child_node( name = wd_this->wdctx_rc29n ).
  le_rc29n = ln_rc29n->get_element( ).

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    IF ls_search_out IS NOT INITIAL.

      MOVE ls_search_out-matnr TO matnr1."ls_rc29n-matnr.
      MOVE ls_search_out-werks TO ls_rc29n-werks.
      MOVE ls_search_out-stlan TO ls_rc29n-stlan.
      MOVE ls_search_out-stlal TO lv_stlal1.

      ln_rc29n->bind_structure( ls_rc29n ).

      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CS40%20RC29N-MATNR='
        matnr1  ';RC29N-WERKS=' ls_rc29n-werks ';RC29N-STLAL=' lv_stlal1 ';RC29N-STLAN=' ls_rc29n-stlan ';DYNP_OKCODE=/00'
         INTO lv_url.

      lo_window_manager->create_external_window(
         EXPORTING
           url    = lv_url
         RECEIVING
           window = lo_window ).
      lo_window->open( ).


    ENDIF.

  ELSE.
*    get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

*    report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No Records Selected'.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_url TYPE string.
*
*  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*  DATA lo_api_component  TYPE REF TO if_wd_component.
*  DATA lo_window         TYPE REF TO if_wd_window.
*  DATA matnr1            TYPE matnr.
*  DATA lv_stlal1         TYPE stlal.
*
*  DATA ln_rc29n      TYPE REF TO if_wd_context_node.
*  DATA le_rc29n      TYPE REF TO if_wd_context_element.
*  DATA ls_rc29n      TYPE        wd_this->element_rc29n.
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*  DATA lt_search_out TYPE        wd_this->elements_search_out.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*
*  ln_rc29n = wd_context->get_child_node( name = wd_this->wdctx_rc29n ).
*  le_rc29n = ln_rc29n->get_element( ).
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    IF ls_search_out IS NOT INITIAL.
*
*      MOVE ls_search_out-matnr TO matnr1."ls_rc29n-matnr.
*      MOVE ls_search_out-werks TO ls_rc29n-werks.
*      MOVE ls_search_out-stlan TO ls_rc29n-stlan.
*      MOVE ls_search_out-stlal TO lv_stlal1.
*
*      ln_rc29n->bind_structure( ls_rc29n ).
*
*      CONCATENATE 'http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/?&~transaction=*CS40%20RC29N-MATNR='
*        matnr1  ';RC29N-WERKS=' ls_rc29n-werks ';RC29N-STLAL=' lv_stlal1 ';RC29N-STLAN=' ls_rc29n-stlan ';DYNP_OKCODE=/00'
*         INTO lv_url.
*
*      lo_window_manager->create_external_window(
*         EXPORTING
*           url    = lv_url
*         RECEIVING
*           window = lo_window ).
*      lo_window->open( ).
*
*
*    ENDIF.
*
*  ELSE.
**    get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
**    report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactioncopy_to_new_plant .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA lv_string TYPE string.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
  DATA lo_el_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out    TYPE wd_this->element_search_out.

  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  lo_el_search_out = lo_nd_search_out->get_element( ).

  IF lo_el_search_out IS NOT INITIAL.
    lo_el_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).
  ENDIF.

  IF ls_search_out IS NOT INITIAL.

    lv_string = 'This will copy the BOM to selected Plant'.
    INSERT lv_string INTO TABLE l_text.

    INSERT `Do you want to continue ?` INTO TABLE l_text.

    l_popup = l_window_manager->create_popup_to_confirm(
    text = l_text button_kind = if_wd_window=>co_buttons_yesno
    message_type = if_wd_window=>co_msg_type_question
    window_title = 'BOM Copy: Confirmation'
    window_position = if_wd_window=>co_center ).


    l_api = wd_this->wd_get_api( ).
    l_popup->subscribe_to_button_event(
    button = if_wd_window=>co_button_yes
    action_name = 'YES_COPY_PLNT'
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
        message_text = 'Please select a record'.

  ENDIF.

  "Commented on 19/oct
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    "Added by Abhi on 12/oct/15.
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input         = ls_search_out-matnr
*     IMPORTING
*       OUTPUT        = ls_search_out-matnr.
*    "End.
*
*    IF ls_search_out IS NOT INITIAL.
*
*      MOVE ls_search_out-matnr TO ls_mast-matnr.
*      MOVE ls_search_out-werks TO ls_mast-werks.
*      MOVE ls_search_out-stlan TO ls_mast-stlan.
*      MOVE ls_search_out-stlnr TO ls_mast-stlnr.
*      MOVE ls_search_out-stlal TO ls_mast-stlal.
*
*      ln_mast->bind_structure( ls_mast ).
*
*      wd_this->fire_create_plant_plg( ).
*
*    ENDIF.
*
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
*        message_manager = lo_message_manager.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA lv_string TYPE string.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  lv_string = 'This will copy the BOM to selected Plant'.
*  INSERT lv_string INTO TABLE l_text.
*
*  INSERT `Do you want to continue ?` INTO TABLE l_text.
*
*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text button_kind = if_wd_window=>co_buttons_yesno
*  message_type = if_wd_window=>co_msg_type_question
*  window_title = 'Cancel:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*
*  l_api = wd_this->wd_get_api( ).
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_yes
*  action_name = 'YES_COPY_PLNT'
*  action_view = l_api
*  is_default_button = abap_true ).
*
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_no
*  action_name = 'NO'
*  action_view = l_api
*  is_default_button = abap_false ).
*
*  l_popup->open( ).
*
*
*"Commented on 19/oct
**  DATA ln_search_out TYPE REF TO if_wd_context_node.
**  DATA le_search_out TYPE REF TO if_wd_context_element.
**  DATA ls_search_out TYPE        wd_this->element_search_out.
**
**  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
**  le_search_out = ln_search_out->get_element( ).
**
**  DATA ln_mast TYPE REF TO if_wd_context_node.
**  DATA le_mast TYPE REF TO if_wd_context_element.
**  DATA ls_mast TYPE        wd_this->element_mast.
**
**  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**  le_mast = ln_mast->get_element( ).
**
**  IF le_search_out IS NOT INITIAL.
**
**    le_search_out->get_static_attributes(
**      IMPORTING
**        static_attributes = ls_search_out ).
**
**    "Added by Abhi on 12/oct/15.
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**      EXPORTING
**        input         = ls_search_out-matnr
**     IMPORTING
**       OUTPUT        = ls_search_out-matnr.
**    "End.
**
**    IF ls_search_out IS NOT INITIAL.
**
**      MOVE ls_search_out-matnr TO ls_mast-matnr.
**      MOVE ls_search_out-werks TO ls_mast-werks.
**      MOVE ls_search_out-stlan TO ls_mast-stlan.
**      MOVE ls_search_out-stlnr TO ls_mast-stlnr.
**      MOVE ls_search_out-stlal TO ls_mast-stlal.
**
**      ln_mast->bind_structure( ls_mast ).
**
**      wd_this->fire_create_plant_plg( ).
**
**    ENDIF.
**
**  ELSE.
**
***     get message manager
**    DATA lo_api_controller     TYPE REF TO if_wd_controller.
**    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
**
**    lo_api_controller ?= wd_this->wd_get_api( ).
**
**    CALL METHOD lo_api_controller->get_message_manager
**      RECEIVING
**        message_manager = lo_message_manager.
**
***     report message
**    CALL METHOD lo_message_manager->report_error_message
**      EXPORTING
**        message_text = 'No Records Selected'.
**
**  ENDIF.

ENDMETHOD.

METHOD onactioncreate .

  DATA lo_nd_search_inp TYPE REF TO if_wd_context_node.
  DATA lo_el_search_inp TYPE REF TO if_wd_context_element.
  DATA ls_search_inp TYPE wd_this->element_search_inp.

  lo_nd_search_inp = wd_context->get_child_node( name = wd_this->wdctx_search_inp ).
  lo_el_search_inp = lo_nd_search_inp->get_element( ).
  lo_el_search_inp->get_static_attributes(
    IMPORTING
      static_attributes = ls_search_inp ).

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).

  MOVE-CORRESPONDING ls_search_inp TO ls_mast.

  lo_el_mast->set_static_attributes(
     static_attributes = ls_mast ).

*  added by vishali on 26/12/2017
  DATA lt_text TYPE string_table.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.
  DATA lt_buttons        TYPE        wdr_popup_button_list.
  DATA ls_canc_action    TYPE        wdr_popup_button_action.
  DATA l_api             TYPE REF TO if_wd_view_controller.


  lo_api_component           = wd_comp_controller->wd_get_api( ).
  lo_window_manager          = lo_api_component->get_window_manager( ).
* create the cancel icon, but without any action handler
  ls_canc_action-action_name = '*'.
* Simple example, see docu of method create_and_open_popup for details
  lt_buttons                 = lo_window_manager->get_buttons_ok(
*    default_button       = if_wd_window=>co_button_ok
   ).
  INSERT ` `  INTO TABLE lt_text.
  INSERT `Do you want to create new Bill Of Material ?` INTO TABLE lt_text.
  INSERT `Please click Yes to Continue No to Cancel` INTO TABLE lt_text.

  CALL METHOD lo_window_manager->create_popup_to_confirm
    EXPORTING
      text           = lt_text
      button_kind    = 4
      message_type   = 1
*     close_button   = ABAP_TRUE
      window_title   = 'Create:  Confirmation'
      default_button = 7
    RECEIVING
      result         = lo_window.
  l_api = wd_this->wd_get_api( ).

  lo_window->subscribe_to_button_event(
      EXPORTING action_name = 'YES_CREATE'
                 button_text = 'Yes'
                action_view = l_api
                button      = if_wd_window=>co_button_yes ).

  lo_window->open( ).

  "ends..

****  wd_this->fire_out_main_plg( ).  "commented by vishali on 26/12/2017

*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*
*  INSERT `Are you sure you want to create a new BOM ?` INTO TABLE l_text.
*
*
*  l_popup = l_window_manager->create_popup_to_confirm(
*  text = l_text
*  button_kind = if_wd_window=>co_buttons_yesno
*  message_type = if_wd_window=>co_msg_type_question
*  window_title = 'Create New Bill of Material:  Confirmation'
*  window_position = if_wd_window=>co_center ).
*
*
*  l_api = wd_this->wd_get_api( ).
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_yes
*  action_name = 'CREATE_NEW'
*  action_view = l_api
*  is_default_button = abap_true ).
*
*
**  l_popup->subscribe_to_button_event(
**  button = if_wd_window=>co_button_no
**  action_name = 'NO_SAVE'
**  action_view = l_api
**  is_default_button = abap_false ).
*
*  l_popup->open( ).
*

ENDMETHOD.

METHOD onactioncreate_alternative .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_search_out    TYPE REF TO if_wd_context_node.
  DATA le_search_out    TYPE REF TO if_wd_context_element.
  DATA ls_search_out    TYPE        wd_this->element_search_out.

  DATA lv_stlal         TYPE        stlal.
  DATA lv_varst         TYPE        varst.
  DATA lv_stlnr         TYPE        stnum.

  DATA ln_mast          TYPE REF TO if_wd_context_node.
  DATA le_mast          TYPE REF TO if_wd_context_element.
  DATA ls_mast          TYPE        wd_this->element_mast.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.
  DATA l_api            TYPE REF TO if_wd_view_controller.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  ln_mast       = wd_context->get_child_node( name = 'MAST' ).
  ln_search_out = wd_context->get_child_node( name = 'SEARCH_OUT' ).

  le_mast = ln_mast->get_element( ).
  le_search_out = ln_search_out->get_element( ).

  IF le_search_out IS NOT INITIAL.

    ln_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    "Added by Abhi on 12/oct/15.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_search_out-matnr
      IMPORTING
        output = ls_search_out-matnr.

    "End.

    lv_stlnr = ls_search_out-stlnr.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_stlnr
      IMPORTING
        output = lv_stlnr.

    SELECT SINGLE varst
      FROM stzu
      INTO lv_varst
    WHERE stlnr EQ lv_stlnr.

    IF lv_varst NE 'X'.

*      IF ls_search_out-werks IS NOT INITIAL.
      SELECT SINGLE MAX( stlal )
          FROM mast
          INTO lv_stlal
         WHERE matnr = ls_search_out-matnr
           AND werks = ls_search_out-werks
           AND stlan = ls_search_out-stlan.
*      ELSE.
*        SELECT SINGLE MAX( stlal )
*          FROM mast
*          INTO lv_stlal
*         WHERE matnr  = ls_search_out-matnr
*          AND werks   = ' '
*           AND stlan  = ls_search_out-stlan.
*
*      ENDIF.


      ADD 1 TO lv_stlal .

      CONCATENATE `Are you sure you want to create an alternative BOM :` lv_stlal `?`
        INTO l_text1
        SEPARATED BY space.

      INSERT l_text1 INTO TABLE l_text.

      l_popup = l_window_manager->create_popup_to_confirm(
                text            = l_text
                button_kind     = if_wd_window=>co_buttons_yesno
                message_type    = if_wd_window=>co_msg_type_information
                window_title    = 'Confirmation'
                window_position = if_wd_window=>co_center ).

      l_api = wd_this->wd_get_api( ).

      l_popup->subscribe_to_button_event(
                button            = if_wd_window=>co_button_yes
*                action_name       = 'CREATE_NEW'
                action_name       = 'CREATE_ALT_NEW'
                action_view       = l_api
                is_default_button = abap_true ).

      l_popup->open( ).

    ELSE.

      l_text1 = `Variant BOM already exists for this material/plant/usage`.

      INSERT l_text1
        INTO TABLE l_text.

      l_popup = l_window_manager->create_popup_to_confirm(
                text            = l_text
                button_kind     = if_wd_window=>co_buttons_ok
                message_type    = if_wd_window=>co_msg_type_error
                window_title    = 'Error'
                window_position = if_wd_window=>co_center ).

      l_popup->open( ).

    ENDIF.

  ELSE.

* report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No records has been selected'.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************

*  DATA ln_search_out    TYPE REF TO if_wd_context_node.
*  DATA le_search_out    TYPE REF TO if_wd_context_element.
*  DATA ls_search_out    TYPE        wd_this->element_search_out.
*
*  DATA lv_stlal         TYPE        stlal.
*  DATA lv_varst         TYPE        varst.
*  DATA lv_stlnr         TYPE        stnum.
*
*  DATA ln_mast          TYPE REF TO if_wd_context_node.
*  DATA le_mast          TYPE REF TO if_wd_context_element.
*  DATA ls_mast          TYPE        wd_this->element_mast.
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA l_text           TYPE        string_table.
*  DATA l_text1          TYPE        string.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  l_cmp_api = wd_comp_controller->wd_get_api( ).
*  l_window_manager = l_cmp_api->get_window_manager( ).
*
*  ln_mast       = wd_context->get_child_node( name = 'MAST' ).
*  ln_search_out = wd_context->get_child_node( name = 'SEARCH_OUT' ).
*
*  le_mast = ln_mast->get_element( ).
*  le_search_out = ln_search_out->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    ln_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    "Added by Abhi on 12/oct/15.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input         = ls_search_out-matnr
*     IMPORTING
*       OUTPUT        = ls_search_out-matnr.
*
*    "End.
*
*    lv_stlnr = ls_search_out-stlnr.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = lv_stlnr
*      IMPORTING
*        output = lv_stlnr.
*
*    SELECT SINGLE varst
*      FROM stzu
*      INTO lv_varst
*    WHERE stlnr EQ lv_stlnr.
*
*    IF lv_varst NE 'X'.
*
**      IF ls_search_out-werks IS NOT INITIAL.
*      SELECT SINGLE MAX( stlal )
*          FROM mast
*          INTO lv_stlal
*         WHERE matnr = ls_search_out-matnr
*           AND werks = ls_search_out-werks
*           AND stlan = ls_search_out-stlan.
**      ELSE.
**        SELECT SINGLE MAX( stlal )
**          FROM mast
**          INTO lv_stlal
**         WHERE matnr  = ls_search_out-matnr
**          AND werks   = ' '
**           AND stlan  = ls_search_out-stlan.
**
**      ENDIF.
*
*
*      ADD 1 TO lv_stlal .
*
*      CONCATENATE `Are you sure you want to create an alternative BOM :` lv_stlal `?`
*        INTO l_text1
*        SEPARATED BY space.
*
*      INSERT l_text1 INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*                text            = l_text
*                button_kind     = if_wd_window=>co_buttons_yesno
*                message_type    = if_wd_window=>co_msg_type_information
*                window_title    = 'Confirmation'
*                window_position = if_wd_window=>co_center ).
*
*      l_api = wd_this->wd_get_api( ).
*
*      l_popup->subscribe_to_button_event(
*                button            = if_wd_window=>co_button_yes
**                action_name       = 'CREATE_NEW'
*                action_name       = 'CREATE_ALT_NEW'
*                action_view       = l_api
*                is_default_button = abap_true ).
*
*      l_popup->open( ).
*
*    ELSE.
*
*      l_text1 = `Variant BOM already exists for this material/plant/usage`.
*
*      INSERT l_text1
*        INTO TABLE l_text.
*
*      l_popup = l_window_manager->create_popup_to_confirm(
*                text            = l_text
*                button_kind     = if_wd_window=>co_buttons_ok
*                message_type    = if_wd_window=>co_msg_type_error
*                window_title    = 'Error'
*                window_position = if_wd_window=>co_center ).
*
*      l_popup->open( ).
*
*    ENDIF.
*
*  ELSE.
*
** report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No records has been selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactioncreate_alt_new .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.

  DATA lo_el_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE wd_this->element_search_out.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_el_mast = lo_nd_mast->get_element( ).

  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).

  lo_el_search_out = lo_nd_search_out->get_element( ).

  lo_el_search_out->get_static_attributes(
    IMPORTING
      static_attributes = ls_search_out ).

  "Added by Abhi on 12/oct/15.
  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = ls_search_out-matnr
    IMPORTING
      output = ls_search_out-matnr.
  "End.

  MOVE-CORRESPONDING ls_search_out TO ls_mast.

  lo_el_mast->set_static_attributes(
     static_attributes = ls_mast ).


*    DATA ln_stpo        TYPE REF TO   if_wd_context_node.
*  DATA le_stpo        TYPE REF TO   if_wd_context_element.
*  DATA ls_stpo        TYPE          wd_this->element_stpo.
*  DATA lt_stpo        TYPE          wd_this->elements_stpo.
*
*  DATA ln_stko        TYPE REF TO   if_wd_context_node.
*  DATA le_stko        TYPE REF TO   if_wd_context_element.
*  DATA ls_stko        TYPE          wd_this->element_stko.
*  DATA lt_stko        TYPE          wd_this->elements_stko.
*
*  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
*  DATA le_stpu        TYPE REF TO   if_wd_context_element.
*  DATA ls_stpu        TYPE          wd_this->element_stpu.
*  DATA lt_stpu        TYPE          wd_this->elements_stpu.
*
*  DATA ln_search_out  TYPE REF TO   if_wd_context_node.
*  DATA le_search_out  TYPE REF TO   if_wd_context_element.
*  DATA ls_search_out  TYPE          wd_this->element_search_out.
*
*  DATA ln_mast        TYPE REF TO   if_wd_context_node.
*  DATA le_mast        TYPE REF TO   if_wd_context_element.
*  DATA ls_mast        TYPE          mast.
*  DATA ls_mast1       TYPE          wd_this->element_mast.
*
*  DATA lt_stpo2       TYPE TABLE OF stpo.
*  DATA ls_stpo2       TYPE          stpo.
*
*  DATA lt_stpo1       TYPE TABLE OF stpo_api02." bom_item_api01.
*  DATA ls_stpo1       TYPE          stpo_api02."bom_item_api01.
*
*  DATA lt_stko1       TYPE TABLE OF stko_api02.
*  DATA ls_stko1       TYPE          stko_api02.
*
*  DATA ls_stpu1       TYPE          stpu_api01.
*  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
*
*  DATA thead          TYPE          thead.
*  DATA lt_lines       TYPE TABLE OF tline.
*
*  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
*  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.
*
*  DATA lv_stlkn       TYPE          stlkn.
*
*  DATA lv_tabix       TYPE sy-tabix.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*
*  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
*  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*
*  le_search_out = ln_search_out->get_element( ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_search_out->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_search_out ).
*
*
*  IF le_search_out IS INITIAL.
*
** report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No records has been selected'.
*
*  ELSE.
*
*
*    MOVE-CORRESPONDING ls_search_out TO ls_mast1.
*
**    IF ls_mast1-werks IS NOT INITIAL.
*
*    SELECT SINGLE *
*      FROM mast
*      INTO ls_mast
*     WHERE matnr = ls_mast1-matnr
*       AND stlan = ls_mast1-stlan
*       AND stlnr = ls_mast1-stlnr
*       AND stlal = ls_mast1-stlal
*       AND werks = ls_mast1-werks.
*
**    ELSE.
**
**      SELECT SINGLE *
**        FROM mast
**        INTO ls_mast
**       WHERE matnr = ls_mast1-matnr
**         AND stlan = ls_mast1-stlan
**         AND stlnr = ls_mast1-stlnr
**         AND stlal = ls_mast1-stlal.
**
**    ENDIF.
*
*
*
*    CALL FUNCTION 'CSAP_MAT_BOM_READ'
*      EXPORTING
*        material    = ls_mast1-matnr
*        plant       = ls_mast1-werks
*        bom_usage   = ls_mast1-stlan
*        alternative = ls_mast1-stlal
*      TABLES
*        t_stpo      = lt_stpo1
*        t_stko      = lt_stko1
*        t_stpu      = lt_stpu1
*      EXCEPTIONS
*        error       = 1
*        OTHERS      = 2.
*    IF sy-subrc <> 0.
** Implement suitable error handling here
*    ENDIF.
*
*    thead-tdobject  = 'BOM'.
*    thead-tdid      = 'MZU'.
*    thead-tdspras   = 'E'.
*
*    CONCATENATE sy-mandt
*                'M'
*                ls_mast1-stlnr
*      INTO thead-tdname.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_mast1-stlnr
*      IMPORTING
*        output = ls_mast1-stlnr.
*
*
*    SELECT * FROM stpo APPENDING CORRESPONDING FIELDS OF TABLE lt_stpo2
*      FOR ALL ENTRIES IN lt_stpo1
*    WHERE stlty = 'M' AND stlnr = ls_mast1-stlnr AND
*          stlkn = lt_stpo1-item_node.
*
*
*
*    LOOP AT lt_stpo1
*      INTO ls_stpo1.
*
*      MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
*      MOVE ls_stpo1-item_categ  TO ls_stpo-postp.
*      MOVE ls_stpo1-item_no     TO ls_stpo-posnr.
*      MOVE ls_stpo1-component   TO ls_stpo-idnrk.
*      MOVE ls_stpo1-comp_qty    TO ls_stpo-menge.
*      MOVE ls_stpo1-comp_unit   TO ls_stpo-meins.
*      MOVE ls_stpo1-fixed_qty   TO ls_stpo-fmeng.
*      MOVE ls_stpo1-item_text1  TO ls_stpo-potx1.
*      MOVE ls_stpo1-item_text2  TO ls_stpo-potx2.
*      MOVE ls_stpo1-sortstring  TO ls_stpo-sortf.
*      MOVE ls_stpo1-rel_cost    TO ls_stpo-sanka.
*      MOVE ls_stpo1-rel_engin   TO ls_stpo-sanko.
*      MOVE ls_stpo1-rel_pmaint  TO ls_stpo-sanin.
*      MOVE ls_stpo1-rel_prod    TO ls_stpo-sanfe.
*      MOVE ls_stpo1-rel_sales   TO ls_stpo-rvrel.
*      MOVE ls_stpo1-spare_part  TO ls_stpo-erskz.
*      MOVE ls_stpo1-mat_provis  TO ls_stpo-beikz.
*      MOVE ls_stpo1-bulk_mat    TO ls_stpo-schgt.
*      MOVE ls_stpo1-rec_allowd  TO ls_stpo-rekrs.
*      MOVE ls_stpo1-comp_scrap  TO ls_stpo-ausch.
*      MOVE ls_stpo1-op_scrap    TO ls_stpo-avoau.
*      MOVE ls_stpo1-op_net_ind  TO ls_stpo-netau.
*      MOVE ls_stpo1-distr_key   TO ls_stpo-verti.
*      MOVE ls_stpo1-expl_type   TO ls_stpo-dspst.
*      MOVE ls_stpo1-spproctype  TO ls_stpo-itsob.
*      MOVE ls_stpo1-supplyarea  TO ls_stpo-prvbe.
*      MOVE ls_stpo1-issue_loc   TO ls_stpo-lgort.
*      MOVE ls_stpo1-lead_time   TO ls_stpo-nlfzt.
*      MOVE ls_stpo1-op_lead_tm  TO ls_stpo-nlfzv.
*      MOVE ls_stpo1-op_lt_unit  TO ls_stpo-nlfmv.
*      MOVE ls_stpo1-co_product  TO ls_stpo-kzkup.
*      MOVE ls_stpo1-discon_grp  TO ls_stpo-nfeag.
*      MOVE ls_stpo1-follow_grp  TO ls_stpo-nfgrp.
*      MOVE ls_stpo1-ai_group    TO ls_stpo-alpgr.
*      MOVE ls_stpo1-ai_strateg  TO ls_stpo-alpst.
*      MOVE ls_stpo1-ai_prio     TO ls_stpo-alprf.
*      MOVE ls_stpo1-usage_prob  TO ls_stpo-ewahr.
*      MOVE ls_stpo1-refpoint    TO ls_stpo-rfpnt.
*      MOVE ls_stpo1-pm_assmbly  TO ls_stpo-stkkz.
*      MOVE ls_stpo1-cost_elem   TO ls_stpo-sakto.
*      MOVE ls_stpo1-deliv_time  TO ls_stpo-lifzt.
*      MOVE ls_stpo1-grp_time    TO ls_stpo-webaz.
*      MOVE ls_stpo1-mat_group   TO ls_stpo-matkl.
*      MOVE ls_stpo1-price       TO ls_stpo-preis.
*      MOVE ls_stpo1-price_unit  TO ls_stpo-peinh.
*      MOVE ls_stpo1-currency    TO ls_stpo-waers.
*      MOVE ls_stpo1-purch_grp   TO ls_stpo-ekgrp.
*      MOVE ls_stpo1-purch_org   TO ls_stpo-ekorg.
*      MOVE ls_stpo1-vendor      TO ls_stpo-lifnr.
*      MOVE ls_stpo1-vsi_no      TO ls_stpo-roanz.
*      MOVE ls_stpo1-vsi_qty     TO ls_stpo-romen.
*      MOVE ls_stpo1-vsi_size1   TO ls_stpo-roms1.
*      MOVE ls_stpo1-vsi_size2   TO ls_stpo-roms2.
*      MOVE ls_stpo1-vsi_size3   TO ls_stpo-roms3.
*      MOVE ls_stpo1-vsi_szunit  TO ls_stpo-romei.
*      MOVE ls_stpo1-vsi_formul  TO ls_stpo-rform.
*      MOVE ls_stpo1-document    TO ls_stpo-doknr.
*      MOVE ls_stpo1-doc_type    TO ls_stpo-dokar.
*      MOVE ls_stpo1-doc_part    TO ls_stpo-doktl.
*      MOVE ls_stpo1-doc_vers    TO ls_stpo-dokvr.
*      MOVE ls_stpo1-class       TO ls_stpo-class.
*      MOVE ls_stpo1-class_type  TO ls_stpo-klart.
*      MOVE ls_stpo1-res_itm_ct  TO ls_stpo-potpr.
*      MOVE ls_stpo1-sel_cond    TO ls_stpo-kzclb.
*      MOVE ls_stpo1-reqd_comp   TO ls_stpo-clobk.
*      MOVE ls_stpo1-mult_selec  TO ls_stpo-clmul.
*      MOVE ls_stpo1-rel_hlconf  TO ls_stpo-sanvs.
*      MOVE ls_stpo1-cad_ind     TO ls_stpo-cadpo.
*      MOVE ls_stpo1-itm_ident   TO ls_stpo-itmid.
*      MOVE ls_stpo1-item_guid   TO ls_stpo-guid.
*      MOVE ls_stpo1-valid_from  TO ls_stpo-datuv.
*      MOVE ls_stpo1-change_no   TO ls_stpo-aennr.
*      MOVE ls_stpo1-identifier  TO ls_stpo-ident.
*      MOVE ls_stpo1-bom_no      TO ls_stpo-stlnr.
*      MOVE ls_stpo1-item_node   TO ls_stpo-stlkn.
*      MOVE ls_stpo1-item_count  TO ls_stpo-stpoz.
*      MOVE ls_stpo1-recursive   TO ls_stpo-rekri.
*      MOVE ls_stpo1-dep_link    TO ls_stpo-knobj.
*      MOVE ls_stpo1-ale_ind     TO ls_stpo-alekz.
*      MOVE ls_stpo1-valid_to    TO ls_stpo-datub.
*      MOVE ls_stpo1-chg_no_to   TO ls_stpo-aenra.
*      MOVE ls_stpo1-created_on  TO ls_stpo-andat.
*      MOVE ls_stpo1-created_by  TO ls_stpo-annam.
*      MOVE ls_stpo1-changed_on  TO ls_stpo-aedat.
*      MOVE ls_stpo1-changed_by  TO ls_stpo-aenam.
*      MOVE ls_stpo1-fldelete    TO ls_stpo-lkenz.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input  = ls_stpo1-component
*        IMPORTING
*          output = ls_stpo1-component.
*
*
*      SELECT SINGLE maktx
*        FROM makt
*        INTO ls_stpo-ktext
*      WHERE matnr EQ ls_stpo1-component
*        AND spras EQ sy-langu.
*
*      APPEND ls_stpo TO lt_stpo.
*
**      lv_stlkn = ls_stpo-itmid.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input  = lv_stlkn
**        IMPORTING
**          output = lv_stlkn.
*
*
*      LOOP AT lt_stpu1
*        INTO ls_stpu1
*       WHERE stlkn EQ ls_stpo-itmid."lv_stlkn.
*
*        CLEAR ls_st_stpu.
*
*        MOVE-CORRESPONDING ls_stpu1 TO ls_st_stpu.
*
**        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**          EXPORTING
**            input  = ls_st_stpu-stlkn
**          IMPORTING
**            output = ls_st_stpu-stlkn.
*
*        APPEND ls_st_stpu TO lt_st_stpu.
*
*      ENDLOOP.
*
*    ENDLOOP.
*
*
*    LOOP AT lt_stpo2 INTO ls_stpo2.
*      lv_tabix = sy-tabix.
*      MOVE-CORRESPONDING ls_stpo2 TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX lv_tabix TRANSPORTING upskz.
*      CLEAR : ls_stpo2.
*    ENDLOOP.
*
*
*    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
*
*
*    lo_interfacecontroller->get_stpu( lt_st_stpu ).
*
*    LOOP AT lt_stko1
*      INTO ls_stko1.
*
*      REPLACE ALL OCCURRENCES OF ',' IN ls_stko1-base_quan WITH ' '.
*
*      CONDENSE ls_stko1-base_quan NO-GAPS.
*
*      MOVE ls_stko1-base_quan   TO ls_stko-bmeng.
*      MOVE ls_stko1-base_unit   TO ls_stko-bmein.
*      MOVE ls_stko1-bom_status  TO ls_stko-stlst.
*      MOVE ls_stko1-alt_text    TO ls_stko-stktx.
*      MOVE ls_stko1-laboratory  TO ls_stko-labor.
*      MOVE ls_stko1-delete_ind  TO ls_stko-lkenz.
*      MOVE ls_stko1-bom_text    TO ls_stko-ztext.
*      MOVE ls_stko1-auth_group  TO ls_stko-stlbe.
*      MOVE ls_stko1-cad_ind     TO ls_stko-cadkz.
*      MOVE ls_stko1-id_guid     TO ls_stko-guidx.
*      MOVE ls_stko1-bom_no      TO ls_stko-stlnr.
*      MOVE ls_stko1-ale_ind     TO ls_stko-alekz.
*      MOVE ls_stko1-created_on  TO ls_stko-andat.
*      MOVE ls_stko1-created_by  TO ls_stko-annam.
*      MOVE ls_stko1-changed_on  TO ls_stko-aedat.
*      MOVE ls_stko1-changed_by  TO ls_stko-aenam.
*      MOVE ls_stko1-valid_from  TO ls_stko-datuv.
*
*      APPEND ls_stko TO lt_stko.
*
*    ENDLOOP.
*
**    LOOP AT lt_stpu1
**      INTO ls_stpu1.
**
**      ls_stpu-item = sy-tabix.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**        EXPORTING
**          input  = ls_stpu-item
**        IMPORTING
**          output = ls_stpu-item.
**
***      IF ls_stpu1-pointer = '1'.
***        MOVE '0010' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '2'.
***        MOVE '0020' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '3'.
***        MOVE '0030' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '4'.
***        MOVE '0040' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '5'.
***        MOVE '0050' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '6'.
***        MOVE '0060' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '7'.
***        MOVE '0070' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '8'.
***        MOVE '0080' TO ls_stpu-item.
***      ENDIF.
**
**      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
**      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
**      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
**      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
**      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
**      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
**      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
**      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
**
**      APPEND ls_stpu TO lt_stpu.
**
**    ENDLOOP.
*
*    ln_mast->bind_structure( ls_mast1 ).
*
*    IF lt_stpo IS NOT INITIAL.
*
*      ln_stpo->bind_table( lt_stpo ).
*
*    ENDIF.
*
*    IF ls_stko IS NOT INITIAL.
*
*      ln_stko->bind_structure( ls_stko ).
*
*    ENDIF.

*    IF lt_stpu IS NOT INITIAL.
*
*      ln_stpu->bind_table( lt_stpu ).
*
*    ENDIF.

  wd_this->fire_alt_new_plg( ).


*  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*    DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
*
*    DATA lo_el_search_out TYPE REF TO if_wd_context_element.
*    DATA ls_search_out TYPE wd_this->element_search_out.
*
*      DATA lo_nd_mast TYPE REF TO if_wd_context_node.
*
*      DATA lo_el_mast TYPE REF TO if_wd_context_element.
*      DATA ls_mast TYPE wd_this->element_mast.
*
*      lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*
*      lo_el_mast = lo_nd_mast->get_element( ).
*
*    lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*
*    lo_el_search_out = lo_nd_search_out->get_element( ).
*
*    lo_el_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    "Added by Abhi on 12/oct/15.
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input         = ls_search_out-matnr
*     IMPORTING
*       OUTPUT        = ls_search_out-matnr.
*    "End.
*
*    MOVE-CORRESPONDING ls_search_out to ls_mast.
*
*      lo_el_mast->set_static_attributes(
*         static_attributes = ls_mast ).
*
*
**    DATA ln_stpo        TYPE REF TO   if_wd_context_node.
**  DATA le_stpo        TYPE REF TO   if_wd_context_element.
**  DATA ls_stpo        TYPE          wd_this->element_stpo.
**  DATA lt_stpo        TYPE          wd_this->elements_stpo.
**
**  DATA ln_stko        TYPE REF TO   if_wd_context_node.
**  DATA le_stko        TYPE REF TO   if_wd_context_element.
**  DATA ls_stko        TYPE          wd_this->element_stko.
**  DATA lt_stko        TYPE          wd_this->elements_stko.
**
**  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
**  DATA le_stpu        TYPE REF TO   if_wd_context_element.
**  DATA ls_stpu        TYPE          wd_this->element_stpu.
**  DATA lt_stpu        TYPE          wd_this->elements_stpu.
**
**  DATA ln_search_out  TYPE REF TO   if_wd_context_node.
**  DATA le_search_out  TYPE REF TO   if_wd_context_element.
**  DATA ls_search_out  TYPE          wd_this->element_search_out.
**
**  DATA ln_mast        TYPE REF TO   if_wd_context_node.
**  DATA le_mast        TYPE REF TO   if_wd_context_element.
**  DATA ls_mast        TYPE          mast.
**  DATA ls_mast1       TYPE          wd_this->element_mast.
**
**  DATA lt_stpo2       TYPE TABLE OF stpo.
**  DATA ls_stpo2       TYPE          stpo.
**
**  DATA lt_stpo1       TYPE TABLE OF stpo_api02." bom_item_api01.
**  DATA ls_stpo1       TYPE          stpo_api02."bom_item_api01.
**
**  DATA lt_stko1       TYPE TABLE OF stko_api02.
**  DATA ls_stko1       TYPE          stko_api02.
**
**  DATA ls_stpu1       TYPE          stpu_api01.
**  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
**
**  DATA thead          TYPE          thead.
**  DATA lt_lines       TYPE TABLE OF tline.
**
**  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
**  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.
**
**  DATA lv_stlkn       TYPE          stlkn.
**
**  DATA lv_tabix       TYPE sy-tabix.
**
*** get message manager
**  DATA lo_api_controller     TYPE REF TO if_wd_controller.
**  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
**
**  lo_api_controller ?= wd_this->wd_get_api( ).
**
**  CALL METHOD lo_api_controller->get_message_manager
**    RECEIVING
**      message_manager = lo_message_manager.
**
**
**  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
**  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
**  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
**  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
**  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
**
**  le_search_out = ln_search_out->get_element( ).
**  le_mast = ln_mast->get_element( ).
**
**  ln_search_out->get_static_attributes(
**    IMPORTING
**      static_attributes = ls_search_out ).
**
**
**  IF le_search_out IS INITIAL.
**
*** report message
**    CALL METHOD lo_message_manager->report_error_message
**      EXPORTING
**        message_text = 'No records has been selected'.
**
**  ELSE.
**
**
**    MOVE-CORRESPONDING ls_search_out TO ls_mast1.
**
***    IF ls_mast1-werks IS NOT INITIAL.
**
**    SELECT SINGLE *
**      FROM mast
**      INTO ls_mast
**     WHERE matnr = ls_mast1-matnr
**       AND stlan = ls_mast1-stlan
**       AND stlnr = ls_mast1-stlnr
**       AND stlal = ls_mast1-stlal
**       AND werks = ls_mast1-werks.
**
***    ELSE.
***
***      SELECT SINGLE *
***        FROM mast
***        INTO ls_mast
***       WHERE matnr = ls_mast1-matnr
***         AND stlan = ls_mast1-stlan
***         AND stlnr = ls_mast1-stlnr
***         AND stlal = ls_mast1-stlal.
***
***    ENDIF.
**
**
**
**    CALL FUNCTION 'CSAP_MAT_BOM_READ'
**      EXPORTING
**        material    = ls_mast1-matnr
**        plant       = ls_mast1-werks
**        bom_usage   = ls_mast1-stlan
**        alternative = ls_mast1-stlal
**      TABLES
**        t_stpo      = lt_stpo1
**        t_stko      = lt_stko1
**        t_stpu      = lt_stpu1
**      EXCEPTIONS
**        error       = 1
**        OTHERS      = 2.
**    IF sy-subrc <> 0.
*** Implement suitable error handling here
**    ENDIF.
**
**    thead-tdobject  = 'BOM'.
**    thead-tdid      = 'MZU'.
**    thead-tdspras   = 'E'.
**
**    CONCATENATE sy-mandt
**                'M'
**                ls_mast1-stlnr
**      INTO thead-tdname.
**
**    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**      EXPORTING
**        input  = ls_mast1-stlnr
**      IMPORTING
**        output = ls_mast1-stlnr.
**
**
**    SELECT * FROM stpo APPENDING CORRESPONDING FIELDS OF TABLE lt_stpo2
**      FOR ALL ENTRIES IN lt_stpo1
**    WHERE stlty = 'M' AND stlnr = ls_mast1-stlnr AND
**          stlkn = lt_stpo1-item_node.
**
**
**
**    LOOP AT lt_stpo1
**      INTO ls_stpo1.
**
**      MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
**      MOVE ls_stpo1-item_categ  TO ls_stpo-postp.
**      MOVE ls_stpo1-item_no     TO ls_stpo-posnr.
**      MOVE ls_stpo1-component   TO ls_stpo-idnrk.
**      MOVE ls_stpo1-comp_qty    TO ls_stpo-menge.
**      MOVE ls_stpo1-comp_unit   TO ls_stpo-meins.
**      MOVE ls_stpo1-fixed_qty   TO ls_stpo-fmeng.
**      MOVE ls_stpo1-item_text1  TO ls_stpo-potx1.
**      MOVE ls_stpo1-item_text2  TO ls_stpo-potx2.
**      MOVE ls_stpo1-sortstring  TO ls_stpo-sortf.
**      MOVE ls_stpo1-rel_cost    TO ls_stpo-sanka.
**      MOVE ls_stpo1-rel_engin   TO ls_stpo-sanko.
**      MOVE ls_stpo1-rel_pmaint  TO ls_stpo-sanin.
**      MOVE ls_stpo1-rel_prod    TO ls_stpo-sanfe.
**      MOVE ls_stpo1-rel_sales   TO ls_stpo-rvrel.
**      MOVE ls_stpo1-spare_part  TO ls_stpo-erskz.
**      MOVE ls_stpo1-mat_provis  TO ls_stpo-beikz.
**      MOVE ls_stpo1-bulk_mat    TO ls_stpo-schgt.
**      MOVE ls_stpo1-rec_allowd  TO ls_stpo-rekrs.
**      MOVE ls_stpo1-comp_scrap  TO ls_stpo-ausch.
**      MOVE ls_stpo1-op_scrap    TO ls_stpo-avoau.
**      MOVE ls_stpo1-op_net_ind  TO ls_stpo-netau.
**      MOVE ls_stpo1-distr_key   TO ls_stpo-verti.
**      MOVE ls_stpo1-expl_type   TO ls_stpo-dspst.
**      MOVE ls_stpo1-spproctype  TO ls_stpo-itsob.
**      MOVE ls_stpo1-supplyarea  TO ls_stpo-prvbe.
**      MOVE ls_stpo1-issue_loc   TO ls_stpo-lgort.
**      MOVE ls_stpo1-lead_time   TO ls_stpo-nlfzt.
**      MOVE ls_stpo1-op_lead_tm  TO ls_stpo-nlfzv.
**      MOVE ls_stpo1-op_lt_unit  TO ls_stpo-nlfmv.
**      MOVE ls_stpo1-co_product  TO ls_stpo-kzkup.
**      MOVE ls_stpo1-discon_grp  TO ls_stpo-nfeag.
**      MOVE ls_stpo1-follow_grp  TO ls_stpo-nfgrp.
**      MOVE ls_stpo1-ai_group    TO ls_stpo-alpgr.
**      MOVE ls_stpo1-ai_strateg  TO ls_stpo-alpst.
**      MOVE ls_stpo1-ai_prio     TO ls_stpo-alprf.
**      MOVE ls_stpo1-usage_prob  TO ls_stpo-ewahr.
**      MOVE ls_stpo1-refpoint    TO ls_stpo-rfpnt.
**      MOVE ls_stpo1-pm_assmbly  TO ls_stpo-stkkz.
**      MOVE ls_stpo1-cost_elem   TO ls_stpo-sakto.
**      MOVE ls_stpo1-deliv_time  TO ls_stpo-lifzt.
**      MOVE ls_stpo1-grp_time    TO ls_stpo-webaz.
**      MOVE ls_stpo1-mat_group   TO ls_stpo-matkl.
**      MOVE ls_stpo1-price       TO ls_stpo-preis.
**      MOVE ls_stpo1-price_unit  TO ls_stpo-peinh.
**      MOVE ls_stpo1-currency    TO ls_stpo-waers.
**      MOVE ls_stpo1-purch_grp   TO ls_stpo-ekgrp.
**      MOVE ls_stpo1-purch_org   TO ls_stpo-ekorg.
**      MOVE ls_stpo1-vendor      TO ls_stpo-lifnr.
**      MOVE ls_stpo1-vsi_no      TO ls_stpo-roanz.
**      MOVE ls_stpo1-vsi_qty     TO ls_stpo-romen.
**      MOVE ls_stpo1-vsi_size1   TO ls_stpo-roms1.
**      MOVE ls_stpo1-vsi_size2   TO ls_stpo-roms2.
**      MOVE ls_stpo1-vsi_size3   TO ls_stpo-roms3.
**      MOVE ls_stpo1-vsi_szunit  TO ls_stpo-romei.
**      MOVE ls_stpo1-vsi_formul  TO ls_stpo-rform.
**      MOVE ls_stpo1-document    TO ls_stpo-doknr.
**      MOVE ls_stpo1-doc_type    TO ls_stpo-dokar.
**      MOVE ls_stpo1-doc_part    TO ls_stpo-doktl.
**      MOVE ls_stpo1-doc_vers    TO ls_stpo-dokvr.
**      MOVE ls_stpo1-class       TO ls_stpo-class.
**      MOVE ls_stpo1-class_type  TO ls_stpo-klart.
**      MOVE ls_stpo1-res_itm_ct  TO ls_stpo-potpr.
**      MOVE ls_stpo1-sel_cond    TO ls_stpo-kzclb.
**      MOVE ls_stpo1-reqd_comp   TO ls_stpo-clobk.
**      MOVE ls_stpo1-mult_selec  TO ls_stpo-clmul.
**      MOVE ls_stpo1-rel_hlconf  TO ls_stpo-sanvs.
**      MOVE ls_stpo1-cad_ind     TO ls_stpo-cadpo.
**      MOVE ls_stpo1-itm_ident   TO ls_stpo-itmid.
**      MOVE ls_stpo1-item_guid   TO ls_stpo-guid.
**      MOVE ls_stpo1-valid_from  TO ls_stpo-datuv.
**      MOVE ls_stpo1-change_no   TO ls_stpo-aennr.
**      MOVE ls_stpo1-identifier  TO ls_stpo-ident.
**      MOVE ls_stpo1-bom_no      TO ls_stpo-stlnr.
**      MOVE ls_stpo1-item_node   TO ls_stpo-stlkn.
**      MOVE ls_stpo1-item_count  TO ls_stpo-stpoz.
**      MOVE ls_stpo1-recursive   TO ls_stpo-rekri.
**      MOVE ls_stpo1-dep_link    TO ls_stpo-knobj.
**      MOVE ls_stpo1-ale_ind     TO ls_stpo-alekz.
**      MOVE ls_stpo1-valid_to    TO ls_stpo-datub.
**      MOVE ls_stpo1-chg_no_to   TO ls_stpo-aenra.
**      MOVE ls_stpo1-created_on  TO ls_stpo-andat.
**      MOVE ls_stpo1-created_by  TO ls_stpo-annam.
**      MOVE ls_stpo1-changed_on  TO ls_stpo-aedat.
**      MOVE ls_stpo1-changed_by  TO ls_stpo-aenam.
**      MOVE ls_stpo1-fldelete    TO ls_stpo-lkenz.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input  = ls_stpo1-component
**        IMPORTING
**          output = ls_stpo1-component.
**
**
**      SELECT SINGLE maktx
**        FROM makt
**        INTO ls_stpo-ktext
**      WHERE matnr EQ ls_stpo1-component
**        AND spras EQ sy-langu.
**
**      APPEND ls_stpo TO lt_stpo.
**
***      lv_stlkn = ls_stpo-itmid.
***
***      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
***        EXPORTING
***          input  = lv_stlkn
***        IMPORTING
***          output = lv_stlkn.
**
**
**      LOOP AT lt_stpu1
**        INTO ls_stpu1
**       WHERE stlkn EQ ls_stpo-itmid."lv_stlkn.
**
**        CLEAR ls_st_stpu.
**
**        MOVE-CORRESPONDING ls_stpu1 TO ls_st_stpu.
**
***        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
***          EXPORTING
***            input  = ls_st_stpu-stlkn
***          IMPORTING
***            output = ls_st_stpu-stlkn.
**
**        APPEND ls_st_stpu TO lt_st_stpu.
**
**      ENDLOOP.
**
**    ENDLOOP.
**
**
**    LOOP AT lt_stpo2 INTO ls_stpo2.
**      lv_tabix = sy-tabix.
**      MOVE-CORRESPONDING ls_stpo2 TO ls_stpo.
**      MODIFY lt_stpo FROM ls_stpo INDEX lv_tabix TRANSPORTING upskz.
**      CLEAR : ls_stpo2.
**    ENDLOOP.
**
**
**    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
**    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
**
**
**    lo_interfacecontroller->get_stpu( lt_st_stpu ).
**
**    LOOP AT lt_stko1
**      INTO ls_stko1.
**
**      REPLACE ALL OCCURRENCES OF ',' IN ls_stko1-base_quan WITH ' '.
**
**      CONDENSE ls_stko1-base_quan NO-GAPS.
**
**      MOVE ls_stko1-base_quan   TO ls_stko-bmeng.
**      MOVE ls_stko1-base_unit   TO ls_stko-bmein.
**      MOVE ls_stko1-bom_status  TO ls_stko-stlst.
**      MOVE ls_stko1-alt_text    TO ls_stko-stktx.
**      MOVE ls_stko1-laboratory  TO ls_stko-labor.
**      MOVE ls_stko1-delete_ind  TO ls_stko-lkenz.
**      MOVE ls_stko1-bom_text    TO ls_stko-ztext.
**      MOVE ls_stko1-auth_group  TO ls_stko-stlbe.
**      MOVE ls_stko1-cad_ind     TO ls_stko-cadkz.
**      MOVE ls_stko1-id_guid     TO ls_stko-guidx.
**      MOVE ls_stko1-bom_no      TO ls_stko-stlnr.
**      MOVE ls_stko1-ale_ind     TO ls_stko-alekz.
**      MOVE ls_stko1-created_on  TO ls_stko-andat.
**      MOVE ls_stko1-created_by  TO ls_stko-annam.
**      MOVE ls_stko1-changed_on  TO ls_stko-aedat.
**      MOVE ls_stko1-changed_by  TO ls_stko-aenam.
**      MOVE ls_stko1-valid_from  TO ls_stko-datuv.
**
**      APPEND ls_stko TO lt_stko.
**
**    ENDLOOP.
**
***    LOOP AT lt_stpu1
***      INTO ls_stpu1.
***
***      ls_stpu-item = sy-tabix.
***
***      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
***        EXPORTING
***          input  = ls_stpu-item
***        IMPORTING
***          output = ls_stpu-item.
***
****      IF ls_stpu1-pointer = '1'.
****        MOVE '0010' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '2'.
****        MOVE '0020' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '3'.
****        MOVE '0030' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '4'.
****        MOVE '0040' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '5'.
****        MOVE '0050' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '6'.
****        MOVE '0060' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '7'.
****        MOVE '0070' TO ls_stpu-item.
****      ELSEIF ls_stpu1-pointer = '8'.
****        MOVE '0080' TO ls_stpu-item.
****      ENDIF.
***
***      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
***      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
***      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
***      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
***      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
***      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
***      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
***      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
***
***      APPEND ls_stpu TO lt_stpu.
***
***    ENDLOOP.
**
**    ln_mast->bind_structure( ls_mast1 ).
**
**    IF lt_stpo IS NOT INITIAL.
**
**      ln_stpo->bind_table( lt_stpo ).
**
**    ENDIF.
**
**    IF ls_stko IS NOT INITIAL.
**
**      ln_stko->bind_structure( ls_stko ).
**
**    ENDIF.
*
**    IF lt_stpu IS NOT INITIAL.
**
**      ln_stpu->bind_table( lt_stpu ).
**
**    ENDIF.
*
*    wd_this->fire_alt_new_plg( ).
*
*
**  ENDIF.

ENDMETHOD.

METHOD onactioncreate_new .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.

  DATA ln_mast   TYPE REF TO if_wd_context_node.
  DATA le_mast   TYPE REF TO if_wd_context_element.
  DATA ls_mast   TYPE        wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  le_search_out = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

  ln_search_out->get_static_attributes(
    IMPORTING
      static_attributes = ls_search_out ).

  MOVE-CORRESPONDING ls_search_out TO ls_mast.

  ln_mast->bind_structure( ls_mast ).

  wd_this->fire_out_main_plg( ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*
*  DATA ln_mast   TYPE REF TO if_wd_context_node.
*  DATA le_mast   TYPE REF TO if_wd_context_element.
*  DATA ls_mast   TYPE        wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = 'MAST' ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  le_search_out = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*  ln_search_out->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_search_out ).
*
*  MOVE-CORRESPONDING ls_search_out TO ls_mast.
*
*  ln_mast->bind_structure( ls_mast ).
*
*  wd_this->fire_out_main_plg( ).

ENDMETHOD.

METHOD onactioncreate_ref_to .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_mat        TYPE REF TO if_wd_context_node.
  DATA le_mat        TYPE REF TO if_wd_context_element.
  DATA ls_mat        TYPE        wd_this->element_mat.

  DATA ln_stko       TYPE REF TO if_wd_context_node.
  DATA le_stko       TYPE REF TO if_wd_context_element.
  DATA ls_stko       TYPE        wd_this->element_stko_pre.
  DATA lt_stko       TYPE        wd_this->elements_stko_pre.
  DATA lt_stko1      TYPE TABLE OF  stko.
  DATA ls_stko1      TYPE           stko.

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko_pre ).
  le_stko = ln_stko->get_element( ).

  ln_mat = wd_context->get_child_node( name = wd_this->wdctx_mat ).
  le_mat = ln_mat->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).

    ln_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    MOVE ls_search_out-matnr TO ls_mat-matnr.
    MOVE ls_search_out-werks TO ls_mat-werks.
    MOVE ls_search_out-stlan TO ls_mat-stlan.

    IF ls_mat IS NOT INITIAL.

      ln_mat->bind_structure( ls_mat ).

    ENDIF.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_search_out-stlnr
      IMPORTING
        output = ls_search_out-stlnr.

    SELECT * FROM stko
      INTO TABLE lt_stko1
     WHERE stlnr  = ls_search_out-stlnr.

    LOOP AT lt_stko1 INTO ls_stko1.

      MOVE-CORRESPONDING ls_stko1 TO ls_stko.

      APPEND ls_stko TO lt_stko.

    ENDLOOP.

    IF lt_stko IS NOT INITIAL.

      ln_stko->bind_table( lt_stko ).

    ENDIF.

*    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*    DATA lo_api_component  TYPE REF TO if_wd_component.
*    DATA lo_window         TYPE REF TO if_wd_window.
*
*    DATA l_api            TYPE REF TO if_wd_view_controller.
*
*    lo_api_component  = wd_comp_controller->wd_get_api( ).
*    lo_window_manager = lo_api_component->get_window_manager( ).
*    lo_window         = lo_window_manager->create_window(
*                       window_name            = 'W_STKO_ALT'
**                      title                  =
**                      close_in_any_case      = abap_true
*                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                       close_button           = abap_false
*                       button_kind            = if_wd_window=>co_buttons_none
*                       message_type           = if_wd_window=>co_msg_type_none
*                       default_button         = if_wd_window=>co_button_yes
*                       ).

*    l_api = wd_this->wd_get_api( ).
*
*    lo_window->subscribe_to_button_event(
*              button            = if_wd_window=>co_button_yes
*              button_text       = 'Create'
*              tooltip           = 'Select the Item and Proceed to create new alternative BOM'
*              action_name       = 'REF_ITEM'
*              action_view       = l_api
*              is_default_button = abap_true ).
*
*    lo_window->subscribe_to_button_event(
*              button            = if_wd_window=>co_button_no
*              button_text       = 'Back'
*              tooltip           = 'Back to Main screen'
*              action_name       = 'NO'
*              action_view       = l_api
*              is_default_button = abap_false ).

*    lo_window->open( ).
*
*    wd_comp_controller->gv_window = lo_window.

    wd_this->fire_alternative_plg( ).

  ELSE.

* report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No records has been selected'.

  ENDIF.


*  wd_this->fire_alternative_plg(
*  ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_mat        TYPE REF TO if_wd_context_node.
*  DATA le_mat        TYPE REF TO if_wd_context_element.
*  DATA ls_mat        TYPE        wd_this->element_mat.
*
*  DATA ln_stko       TYPE REF TO if_wd_context_node.
*  DATA le_stko       TYPE REF TO if_wd_context_element.
*  DATA ls_stko       TYPE        wd_this->element_stko_pre.
*  DATA lt_stko       TYPE        wd_this->elements_stko_pre.
*  DATA lt_stko1      TYPE TABLE OF  stko.
*  DATA ls_stko1      TYPE           stko.
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko_pre ).
*  le_stko = ln_stko->get_element( ).
*
*  ln_mat = wd_context->get_child_node( name = wd_this->wdctx_mat ).
*  le_mat = ln_mat->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out = wdevent->get_context_element( 'CONTEXT_ELEMENT' ).
*
*    ln_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    MOVE ls_search_out-matnr TO ls_mat-matnr.
*    MOVE ls_search_out-werks TO ls_mat-werks.
*    MOVE ls_search_out-stlan TO ls_mat-stlan.
*
*    IF ls_mat IS NOT INITIAL.
*
*      ln_mat->bind_structure( ls_mat ).
*
*    ENDIF.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_search_out-stlnr
*      IMPORTING
*        output = ls_search_out-stlnr.
*
*    SELECT * FROM stko
*      INTO TABLE lt_stko1
*     WHERE stlnr  = ls_search_out-stlnr.
*
*    LOOP AT lt_stko1 INTO ls_stko1.
*
*      MOVE-CORRESPONDING ls_stko1 TO ls_stko.
*
*      APPEND ls_stko TO lt_stko.
*
*    ENDLOOP.
*
*    IF lt_stko IS NOT INITIAL.
*
*      ln_stko->bind_table( lt_stko ).
*
*    ENDIF.
*
**    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
**    DATA lo_api_component  TYPE REF TO if_wd_component.
**    DATA lo_window         TYPE REF TO if_wd_window.
**
**    DATA l_api            TYPE REF TO if_wd_view_controller.
**
**    lo_api_component  = wd_comp_controller->wd_get_api( ).
**    lo_window_manager = lo_api_component->get_window_manager( ).
**    lo_window         = lo_window_manager->create_window(
**                       window_name            = 'W_STKO_ALT'
***                      title                  =
***                      close_in_any_case      = abap_true
**                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
**                       close_button           = abap_false
**                       button_kind            = if_wd_window=>co_buttons_none
**                       message_type           = if_wd_window=>co_msg_type_none
**                       default_button         = if_wd_window=>co_button_yes
**                       ).
*
**    l_api = wd_this->wd_get_api( ).
**
**    lo_window->subscribe_to_button_event(
**              button            = if_wd_window=>co_button_yes
**              button_text       = 'Create'
**              tooltip           = 'Select the Item and Proceed to create new alternative BOM'
**              action_name       = 'REF_ITEM'
**              action_view       = l_api
**              is_default_button = abap_true ).
**
**    lo_window->subscribe_to_button_event(
**              button            = if_wd_window=>co_button_no
**              button_text       = 'Back'
**              tooltip           = 'Back to Main screen'
**              action_name       = 'NO'
**              action_view       = l_api
**              is_default_button = abap_false ).
*
**    lo_window->open( ).
**
**    wd_comp_controller->gv_window = lo_window.
*
*    wd_this->fire_alternative_plg( ).
*
*  ELSE.
*
** report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No records has been selected'.
*
*  ENDIF.
*
*
**  wd_this->fire_alternative_plg(
**  ).

ENDMETHOD.

method ONACTIONENTER . "#EC NEEDED
endmethod.

METHOD onactionfilter .
  wd_this->table_handle->apply_filter( ).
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

METHOD onactionmass_change .

  DATA lo_api_controller   TYPE REF TO if_wd_controller.
  DATA lo_message_manager  TYPE REF TO if_wd_message_manager.
  DATA l_cmp_api           TYPE REF TO if_wd_component.

  DATA l_window_manager    TYPE REF TO if_wd_window_manager.
  DATA l_popup             TYPE REF TO if_wd_window.
  DATA l_text              TYPE        string_table.
  DATA l_api               TYPE REF TO if_wd_view_controller.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  l_cmp_api = wd_comp_controller->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  INSERT `Do you want to go for Mass Change of BOM's, Please Click 'YES' to Continue or 'No' to Cancel?`
  INTO TABLE l_text.

  l_popup = l_window_manager->create_popup_to_confirm(
  text = l_text
  button_kind = if_wd_window=>co_buttons_yesno
  message_type = if_wd_window=>co_msg_type_information
  window_title = 'BOM Mass Change'
  window_position = if_wd_window=>co_center ).

  l_api = wd_this->wd_get_api( ).

  l_popup->subscribe_to_button_event(
  button = if_wd_window=>co_button_yes
  action_name = 'YES_PROCEED'
  action_view = l_api
  is_default_button = abap_true ).
*
*  l_popup->subscribe_to_button_event(
*  button = if_wd_window=>co_button_no
*  action_name = 'NO_CANCEL'
*  action_view = l_api
*  is_default_button = abap_false ).

  l_popup->open( ).

ENDMETHOD.

METHOD onactionmass_create .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
**************Added by veera for Vendor Mass Creation****************

  DATA w_url             TYPE        string.
  DATA w_value           TYPE        string.
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  CALL METHOD cl_wd_utilities=>construct_wd_url
    EXPORTING
      application_name = '/INOWITS/MDM_BOM_CREATE'
    IMPORTING
      out_absolute_url = w_url.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_external_window(
                   url = w_url ).
  lo_window->open( ).
ENDMETHOD.

METHOD onactionmlb .


  DATA w_url             TYPE        string.
  DATA w_value           TYPE        string.
  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  CALL METHOD cl_wd_utilities=>construct_wd_url
    EXPORTING
      application_name = '/INOWITS/MLB_INITIAL'
    IMPORTING
      out_absolute_url = w_url.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_external_window(
                   url = w_url ).
  lo_window->open( ).

ENDMETHOD.

METHOD onactionmyrequest .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  "Added by Koushik 16/07/2015
  DATA lv_target_comp     TYPE string.
  DATA lv_url             TYPE string.
  DATA lo_window_manager  TYPE REF TO if_wd_window_manager.
  DATA lo_window          TYPE REF TO if_wd_window.
  DATA lo_api_component   TYPE REF TO if_wd_component.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  lv_target_comp = '/INOWITS/MDM_DB'.

  CALL METHOD cl_wd_utilities=>construct_wd_url
    EXPORTING
      application_name = lv_target_comp
    IMPORTING
      out_absolute_url = lv_url.

  DATA wa_value TYPE char1.

  wa_value = 'X'.

  CALL METHOD cl_http_server=>append_field_url
    EXPORTING
      name  = 'my_req'
      value = 'BC'
    CHANGING
      url   = lv_url.

  CALL METHOD lo_window_manager->create_external_window
    EXPORTING
      url            = lv_url
      title          = 'DashBoard'
      modal          = abap_false
      has_menubar    = abap_true
      is_resizable   = abap_true
      has_scrollbars = abap_true
      has_statusbar  = abap_true
      has_toolbar    = abap_true
      has_location   = abap_true
    RECEIVING
      window         = lo_window.

  lo_window->open( ).
  "ends here koushik
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*   "Added by Koushik 16/07/2015
*  DATA lv_target_comp     TYPE string.
*  DATA lv_url             TYPE string.
*  DATA lo_window_manager  TYPE REF TO if_wd_window_manager.
*  DATA lo_window          TYPE REF TO if_wd_window.
*  DATA lo_api_component   TYPE REF TO if_wd_component.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*
*  lv_target_comp = '/INOWITS/MDM_DB'.
*
*  CALL METHOD cl_wd_utilities=>construct_wd_url
*    EXPORTING
*      application_name = lv_target_comp
*    IMPORTING
*      out_absolute_url = lv_url.
*
*  DATA wa_value TYPE char1.
*
*  wa_value = 'X'.
*
*  CALL METHOD cl_http_server=>append_field_url
*    EXPORTING
*      name  = 'my_req'
*      value = 'BC'
*    CHANGING
*      url   = lv_url.
*
*  CALL METHOD lo_window_manager->create_external_window
*    EXPORTING
*      url            = lv_url
*      title          = 'DashBoard'
*      modal          = abap_false
*      has_menubar    = abap_true
*      is_resizable   = abap_true
*      has_scrollbars = abap_true
*      has_statusbar  = abap_true
*      has_toolbar    = abap_true
*      has_location   = abap_true
*    RECEIVING
*      window         = lo_window.
*
*  lo_window->open( ).
*  "ends here koushik
ENDMETHOD.

METHOD onactionmy_draft .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lv_target_comp     TYPE string.
  DATA lv_url             TYPE string.
  DATA lo_window_manager  TYPE REF TO if_wd_window_manager.
  DATA lo_window          TYPE REF TO if_wd_window.
  DATA lo_api_component   TYPE REF TO if_wd_component.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).

  lv_target_comp = '/INOWITS/MDM_DB'.

  CALL METHOD cl_wd_utilities=>construct_wd_url
    EXPORTING
      application_name = lv_target_comp
    IMPORTING
      out_absolute_url = lv_url.

  DATA wa_value TYPE char1.

  wa_value = 'X'.

  CALL METHOD cl_http_server=>append_field_url
    EXPORTING
      name  = 'IV_APPID'
      value = 'BC'
    CHANGING
      url   = lv_url.

  CALL METHOD lo_window_manager->create_external_window
    EXPORTING
      url            = lv_url
      title          = 'My Drafts'
      modal          = abap_false
      has_menubar    = abap_true
      is_resizable   = abap_true
      has_scrollbars = abap_true
      has_statusbar  = abap_true
      has_toolbar    = abap_true
      has_location   = abap_true
    RECEIVING
      window         = lo_window.

  lo_window->open( ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lv_target_comp     TYPE string.
*  DATA lv_url             TYPE string.
*  DATA lo_window_manager  TYPE REF TO if_wd_window_manager.
*  DATA lo_window          TYPE REF TO if_wd_window.
*  DATA lo_api_component   TYPE REF TO if_wd_component.
*
*  lo_api_component  = wd_comp_controller->wd_get_api( ).
*  lo_window_manager = lo_api_component->get_window_manager( ).
*
*  lv_target_comp = '/INOWITS/MDM_DB'.
*
*  CALL METHOD cl_wd_utilities=>construct_wd_url
*    EXPORTING
*      application_name = lv_target_comp
*    IMPORTING
*      out_absolute_url = lv_url.
*
*  DATA wa_value TYPE char1.
*
*  wa_value = 'X'.
*
*  CALL METHOD cl_http_server=>append_field_url
*    EXPORTING
*      name  = 'IV_APPID'
*      value = 'BC'
*    CHANGING
*      url   = lv_url.
*
*  CALL METHOD lo_window_manager->create_external_window
*    EXPORTING
*      url            = lv_url
*      title          = 'My Drafts'
*      modal          = abap_false
*      has_menubar    = abap_true
*      is_resizable   = abap_true
*      has_scrollbars = abap_true
*      has_statusbar  = abap_true
*      has_toolbar    = abap_true
*      has_location   = abap_true
*    RECEIVING
*      window         = lo_window.
*
*  lo_window->open( ).
ENDMETHOD.

method ONACTIONNO . "#EC NEEDED
endmethod.

method ONACTIONNO_CHG .

    wd_comp_controller->close_window->close( ).

endmethod.

METHOD onactionplant_view .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_plant TYPE REF TO if_wd_context_node.
  DATA le_plant TYPE REF TO if_wd_context_element.
  DATA ls_plant TYPE        wd_this->element_plant_view.
  DATA lt_plant TYPE        wd_this->elements_plant_view.

  DATA lt_usr   TYPE TABLE OF usrobjects.
  DATA ls_usr   TYPE usrobjects.

  ln_plant = wd_context->get_child_node( name = wd_this->wdctx_plant_view ).
  le_plant = ln_plant->get_element( ).

  SELECT *
    FROM usrobjects
    INTO TABLE lt_usr
   WHERE object_type EQ 'EXPLMAT'.

  IF lt_usr IS NOT INITIAL.

    LOOP AT lt_usr INTO ls_usr.

      MOVE ls_usr-matnr TO ls_plant-matnr.

      SELECT SINGLE maktx
        FROM makt
        INTO ls_plant-maktx
       WHERE matnr = ls_plant-matnr.

      MOVE ls_usr-werks TO ls_plant-werks.
      MOVE ls_usr-stlal TO ls_plant-stlal.

      APPEND ls_plant TO lt_plant.
      CLEAR : ls_plant.

    ENDLOOP.

    IF lt_plant IS NOT INITIAL.

      ln_plant->bind_table( lt_plant ).

    ENDIF.

  ENDIF.

  DATA lo_window_manager TYPE REF TO if_wd_window_manager.
  DATA lo_api_component  TYPE REF TO if_wd_component.
  DATA lo_window         TYPE REF TO if_wd_window.

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                     window_name            = 'W_PLANT_VIEW'
*                       title                  = 'Previous Materials'
*                      close_in_any_case      = abap_true
                     message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                      close_button           = abap_true
                     button_kind            = if_wd_window=>co_buttons_ok
                     message_type           = if_wd_window=>co_msg_type_none
                     default_button         = if_wd_window=>co_button_ok
                     ).

  lo_window->open( ).
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_plant TYPE REF TO if_wd_context_node.
*  DATA le_plant TYPE REF TO if_wd_context_element.
*  DATA ls_plant TYPE        wd_this->element_plant_view.
*  DATA lt_plant TYPE        wd_this->elements_plant_view.
*
*  DATA lt_usr   TYPE TABLE OF usrobjects.
*  DATA ls_usr   TYPE usrobjects.
*
*  ln_plant = wd_context->get_child_node( name = wd_this->wdctx_plant_view ).
*  le_plant = ln_plant->get_element( ).
*
*  SELECT *
*    FROM usrobjects
*    INTO TABLE lt_usr
*   WHERE object_type EQ 'EXPLMAT'.
*
*  IF lt_usr IS NOT INITIAL.
*
*    LOOP AT lt_usr INTO ls_usr.
*
*      MOVE ls_usr-matnr TO ls_plant-matnr.
*
*      SELECT SINGLE maktx
*        FROM makt
*        INTO ls_plant-maktx
*       WHERE matnr = ls_plant-matnr.
*
*      MOVE ls_usr-werks TO ls_plant-werks.
*      MOVE ls_usr-stlal TO ls_plant-stlal.
*
*      APPEND ls_plant TO lt_plant.
*      CLEAR : ls_plant.
*
*    ENDLOOP.
*
*    IF lt_plant IS NOT INITIAL.
*
*      ln_plant->bind_table( lt_plant ).
*
*    ENDIF.
*
*  ENDIF.
*
*    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*    DATA lo_api_component  TYPE REF TO if_wd_component.
*    DATA lo_window         TYPE REF TO if_wd_window.
*
*    lo_api_component  = wd_comp_controller->wd_get_api( ).
*    lo_window_manager = lo_api_component->get_window_manager( ).
*    lo_window         = lo_window_manager->create_window(
*                       window_name            = 'W_PLANT_VIEW'
**                       title                  = 'Previous Materials'
**                      close_in_any_case      = abap_true
*                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
**                      close_button           = abap_true
*                       button_kind            = if_wd_window=>co_buttons_ok
*                       message_type           = if_wd_window=>co_msg_type_none
*                       default_button         = if_wd_window=>co_button_ok
*                       ).
*
*    lo_window->open( ).

ENDMETHOD.

METHOD onactionref_item .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_mat        TYPE REF TO if_wd_context_node.
  DATA le_mat        TYPE REF TO if_wd_context_element.
  DATA ls_mat        TYPE        wd_this->element_mat.

  DATA ln_stko       TYPE REF TO if_wd_context_node.
  DATA le_stko       TYPE REF TO if_wd_context_element.
  DATA ls_stko       TYPE        wd_this->element_stko_pre.
  DATA lt_stko       TYPE        wd_this->elements_stko_pre.
  DATA lt_stko1      TYPE TABLE OF  stko_api02.
  DATA ls_stko1      TYPE           stko_api02.

  DATA lt_stpo1       TYPE TABLE OF stpo_api02.
  DATA ls_stpo1       TYPE          stpo_api02.

  DATA ls_stpu1       TYPE          stpu_api01.
  DATA lt_stpu1       TYPE TABLE OF stpu_api01.

  DATA ln_stpo       TYPE REF TO if_wd_context_node.
  DATA le_stpo       TYPE REF TO if_wd_context_element.
  DATA ls_stpo       TYPE        wd_this->element_stpo.
  DATA lt_stpo       TYPE        wd_this->elements_stpo.

  DATA ln_stpu       TYPE REF TO if_wd_context_node.
  DATA le_stpu       TYPE REF TO if_wd_context_element.
  DATA ls_stpu       TYPE        wd_this->element_stpu.
  DATA lt_stpu       TYPE        wd_this->elements_stpu.

  DATA ln_mast       TYPE REF TO if_wd_context_node.
  DATA le_mast       TYPE REF TO if_wd_context_element.
  DATA ls_mast       TYPE        wd_this->element_mast.
  DATA lt_mast       TYPE        wd_this->elements_mast.

  DATA lv_stlal      TYPE        stlal.
* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko_pre ).
  le_stko = ln_stko->get_element( ).

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  le_stpu = ln_stpu->get_element( ).

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  ln_mat = wd_context->get_child_node( name = wd_this->wdctx_mat ).
  le_mat = ln_mat->get_element( ).

  IF le_stko IS NOT INITIAL.

    ln_stko->get_static_attributes_table(
      IMPORTING
        table = lt_stko ).

    ln_mat->get_static_attributes(
      IMPORTING
        static_attributes = ls_mat ).

    ln_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_stko ).

    CALL FUNCTION 'CSAP_MAT_BOM_READ'
      EXPORTING
        material    = ls_mat-matnr
        plant       = ls_mat-werks
        bom_usage   = ls_mat-stlan
        alternative = ls_stko-stlal
*       VALID_FROM  =
*       VALID_TO    =
*       CHANGE_NO   =
*       REVISION_LEVEL       =
*       FL_DOC_LINKS         =
*       FL_DMU_TMX  =
* IMPORTING
*       FL_WARNING  =
      TABLES
        t_stpo      = lt_stpo1
        t_stko      = lt_stko1
*       T_DEP_DATA  =
*       T_DEP_DESCR =
*       T_DEP_ORDER =
*       T_DEP_SOURCE         =
*       T_DEP_DOC   =
*       T_DOC_LINK  =
*       T_DMU_TMX   =
*       T_LTX_LINE  =
        t_stpu      = lt_stpu1
      EXCEPTIONS
        error       = 1
        OTHERS      = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.

    MOVE ls_mat-matnr TO ls_mast-matnr.
    MOVE ls_mat-werks TO ls_mast-werks.
    MOVE ls_mat-stlan TO ls_mast-stlan.

    IF ls_mat-matnr IS NOT INITIAL AND ls_mat-werks IS NOT INITIAL.

      SELECT SINGLE MAX( stlal )
          FROM mast
          INTO lv_stlal
         WHERE matnr = ls_mat-matnr
           AND werks = ls_mat-werks.

    ELSE.

      SELECT SINGLE MAX( stlal )
        FROM mast
        INTO lv_stlal
       WHERE matnr = ls_mat-matnr.

    ENDIF.

    IF lv_stlal IS NOT INITIAL.

      ADD 1 TO lv_stlal.
      MOVE lv_stlal TO ls_mast-stlal.

    ENDIF.


    LOOP AT lt_stpo1 INTO ls_stpo1.

      MOVE ls_stpo1-item_categ TO ls_stpo-postp.
      MOVE ls_stpo1-item_no TO ls_stpo-posnr.
      MOVE ls_stpo1-component TO ls_stpo-idnrk.
      MOVE ls_stpo1-comp_qty TO ls_stpo-menge.
      MOVE ls_stpo1-comp_unit TO ls_stpo-meins.
      MOVE ls_stpo1-fixed_qty TO ls_stpo-fmeng.
      MOVE ls_stpo1-item_text1 TO ls_stpo-potx1.
      MOVE ls_stpo1-item_text2 TO ls_stpo-potx2.
      MOVE ls_stpo1-sortstring TO ls_stpo-sortf.
      MOVE ls_stpo1-rel_cost TO ls_stpo-sanka.
      MOVE ls_stpo1-rel_engin TO ls_stpo-sanko.
      MOVE ls_stpo1-rel_pmaint TO ls_stpo-sanin.
      MOVE ls_stpo1-rel_prod TO ls_stpo-sanfe.
      MOVE ls_stpo1-rel_sales TO ls_stpo-rvrel.
      MOVE ls_stpo1-spare_part TO ls_stpo-erskz.
      MOVE ls_stpo1-mat_provis TO ls_stpo-beikz.
      MOVE ls_stpo1-bulk_mat TO ls_stpo-schgt.
      MOVE ls_stpo1-rec_allowd TO ls_stpo-rekrs.
      MOVE ls_stpo1-comp_scrap TO ls_stpo-ausch.
      MOVE ls_stpo1-op_scrap TO ls_stpo-avoau.
      MOVE ls_stpo1-op_net_ind TO ls_stpo-netau.
      MOVE ls_stpo1-distr_key TO ls_stpo-verti.
      MOVE ls_stpo1-expl_type TO ls_stpo-dspst.
      MOVE ls_stpo1-spproctype TO ls_stpo-itsob.
      MOVE ls_stpo1-supplyarea TO ls_stpo-prvbe.
      MOVE ls_stpo1-issue_loc TO ls_stpo-lgort.
      MOVE ls_stpo1-lead_time TO ls_stpo-nlfzt.
      MOVE ls_stpo1-op_lead_tm TO ls_stpo-nlfzv.
      MOVE ls_stpo1-op_lt_unit TO ls_stpo-nlfmv.
      MOVE ls_stpo1-co_product TO ls_stpo-kzkup.
      MOVE ls_stpo1-discon_grp TO ls_stpo-nfeag.
      MOVE ls_stpo1-follow_grp TO ls_stpo-nfgrp.
      MOVE ls_stpo1-ai_group TO ls_stpo-alpgr.
      MOVE ls_stpo1-ai_strateg TO ls_stpo-alpst.
      MOVE ls_stpo1-ai_prio TO ls_stpo-alprf.
      MOVE ls_stpo1-usage_prob TO ls_stpo-ewahr.
      MOVE ls_stpo1-refpoint TO ls_stpo-rfpnt.
      MOVE ls_stpo1-pm_assmbly TO ls_stpo-stkkz.
      MOVE ls_stpo1-cost_elem TO ls_stpo-sakto.
      MOVE ls_stpo1-deliv_time TO ls_stpo-lifzt.
      MOVE ls_stpo1-grp_time TO ls_stpo-webaz.
      MOVE ls_stpo1-mat_group TO ls_stpo-matkl.
      MOVE ls_stpo1-price TO ls_stpo-preis.
      MOVE ls_stpo1-price_unit TO ls_stpo-peinh.
      MOVE ls_stpo1-currency TO ls_stpo-waers.
      MOVE ls_stpo1-purch_grp TO ls_stpo-ekgrp.
      MOVE ls_stpo1-purch_org TO ls_stpo-ekorg.
      MOVE ls_stpo1-vendor TO ls_stpo-lifnr.
      MOVE ls_stpo1-vsi_no TO ls_stpo-roanz.
      MOVE ls_stpo1-vsi_qty TO ls_stpo-romen.
      MOVE ls_stpo1-vsi_size1 TO ls_stpo-roms1.
      MOVE ls_stpo1-vsi_size2 TO ls_stpo-roms2.
      MOVE ls_stpo1-vsi_size3 TO ls_stpo-roms3.
      MOVE ls_stpo1-vsi_szunit TO ls_stpo-romei.
      MOVE ls_stpo1-vsi_formul TO ls_stpo-rform.
      MOVE ls_stpo1-document TO ls_stpo-doknr.
      MOVE ls_stpo1-doc_type TO ls_stpo-dokar.
      MOVE ls_stpo1-doc_part TO ls_stpo-doktl.
      MOVE ls_stpo1-doc_vers TO ls_stpo-dokvr.
      MOVE ls_stpo1-class TO ls_stpo-class.
      MOVE ls_stpo1-class_type TO ls_stpo-klart.
      MOVE ls_stpo1-res_itm_ct TO ls_stpo-potpr.
      MOVE ls_stpo1-sel_cond TO ls_stpo-kzclb.
      MOVE ls_stpo1-reqd_comp TO ls_stpo-clobk.
      MOVE ls_stpo1-mult_selec TO ls_stpo-clmul.
      MOVE ls_stpo1-rel_hlconf TO ls_stpo-sanvs.
      MOVE ls_stpo1-cad_ind TO ls_stpo-cadpo.
      MOVE ls_stpo1-itm_ident TO ls_stpo-itmid.
      MOVE ls_stpo1-item_guid TO ls_stpo-guid.
      MOVE ls_stpo1-valid_from TO ls_stpo-datuv.
      MOVE ls_stpo1-change_no TO ls_stpo-aennr.
      MOVE ls_stpo1-identifier TO ls_stpo-ident.
*      MOVE ls_stpo1-cufactor TO ls_stpo-
      MOVE ls_stpo1-bom_no TO ls_stpo-stlnr.
      MOVE ls_stpo1-item_node TO ls_stpo-stlkn.
      MOVE ls_stpo1-item_count TO ls_stpo-stpoz.
      MOVE ls_stpo1-recursive TO ls_stpo-rekri.
      MOVE ls_stpo1-dep_link TO ls_stpo-knobj.
      MOVE ls_stpo1-ale_ind TO ls_stpo-alekz.
      MOVE ls_stpo1-valid_to TO ls_stpo-datub.
      MOVE ls_stpo1-chg_no_to TO ls_stpo-aenra.
      MOVE ls_stpo1-created_on TO ls_stpo-andat.
      MOVE ls_stpo1-created_by TO ls_stpo-annam.
      MOVE ls_stpo1-changed_on TO ls_stpo-aedat.
      MOVE ls_stpo1-changed_by TO ls_stpo-aenam.
*      MOVE ls_stpo1-bom_alt TO ls_stpo-stalt.
      MOVE ls_stpo1-fldelete TO ls_stpo-lkenz.
*      MOVE ls_stpo1-ktext TO ls_stpo-
*      MOVE ls_stpo1-mstae TO ls_stpo-mstae.
*      MOVE ls_stpo1-revision_level TO ls_stpo-revlv.

      APPEND ls_stpo TO lt_stpo.

    ENDLOOP.

    LOOP AT lt_stko1 INTO ls_stko1.

      MOVE ls_stko1-base_quan TO ls_stko-bmeng.
      MOVE ls_stko1-base_unit TO ls_stko-bmein.
      MOVE ls_stko1-bom_status TO ls_stko-stlst.
      MOVE ls_stko1-alt_text TO ls_stko-stktx.
      MOVE ls_stko1-laboratory TO ls_stko-labor.
      MOVE ls_stko1-delete_ind TO ls_stko-lkenz.
      MOVE ls_stko1-bom_text TO ls_stko-ztext.
*      MOVE ls_stko1-bom_group to ls_stko-
      MOVE ls_stko1-auth_group TO ls_stko-stlbe.
      MOVE ls_stko1-cad_ind TO ls_stko-cadkz.
      MOVE ls_stko1-id_guid TO ls_stko-guidx.
      MOVE ls_stko1-bom_no TO ls_stko-stlnr.
      MOVE ls_stko1-ale_ind TO ls_stko-alekz.
*     MOVE ls_stko1-valid_to to ls_stko-
*     MOVE ls_stko1-chg_no_to to ls_stko-
      MOVE ls_stko1-created_on TO ls_stko-andat.
      MOVE ls_stko1-created_by TO ls_stko-annam.
      MOVE ls_stko1-changed_on TO ls_stko-aedat.
      MOVE ls_stko1-changed_by TO ls_stko-aenam.
      MOVE ls_stko1-valid_from TO ls_stko-datuv.
*MOVE ls_stko1-chg_no to ls_stko-

    ENDLOOP.

    LOOP AT lt_stpu1 INTO ls_stpu1.

      IF ls_stpu1-pointer = '1'.
        MOVE '0010' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '2'.
        MOVE '0020' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '3'.
        MOVE '0030' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '4'.
        MOVE '0040' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '5'.
        MOVE '0050' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '6'.
        MOVE '0060' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '7'.
        MOVE '0070' TO ls_stpu-item.
      ELSEIF ls_stpu1-pointer = '8'.
        MOVE '0080' TO ls_stpu-item.

      ENDIF.
      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.

      APPEND ls_stpu TO lt_stpu.

    ENDLOOP.

    ln_mast->bind_structure( ls_mast ).

    IF lt_stpo IS NOT INITIAL.

      ln_stpo->bind_table( lt_stpo ).

    ENDIF.

    IF ls_stko IS NOT INITIAL.

      ln_stko->bind_structure( ls_stko ).

    ENDIF.

    IF lt_stpu IS NOT INITIAL.

      ln_stpu->bind_table( lt_stpu ).

    ENDIF.

    wd_this->fire_cpy_initiator_plg( ).

  ELSE.

*     report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please select an item to proceed'.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_mat        TYPE REF TO if_wd_context_node.
*  DATA le_mat        TYPE REF TO if_wd_context_element.
*  DATA ls_mat        TYPE        wd_this->element_mat.
*
*  DATA ln_stko       TYPE REF TO if_wd_context_node.
*  DATA le_stko       TYPE REF TO if_wd_context_element.
*  DATA ls_stko       TYPE        wd_this->element_stko_pre.
*  DATA lt_stko       TYPE        wd_this->elements_stko_pre.
*  DATA lt_stko1      TYPE TABLE OF  stko_api02.
*  DATA ls_stko1      TYPE           stko_api02.
*
*  DATA lt_stpo1       TYPE TABLE OF stpo_api02.
*  DATA ls_stpo1       TYPE          stpo_api02.
*
*  DATA ls_stpu1       TYPE          stpu_api01.
*  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
*
*  DATA ln_stpo       TYPE REF TO if_wd_context_node.
*  DATA le_stpo       TYPE REF TO if_wd_context_element.
*  DATA ls_stpo       TYPE        wd_this->element_stpo.
*  DATA lt_stpo       TYPE        wd_this->elements_stpo.
*
*  DATA ln_stpu       TYPE REF TO if_wd_context_node.
*  DATA le_stpu       TYPE REF TO if_wd_context_element.
*  DATA ls_stpu       TYPE        wd_this->element_stpu.
*  DATA lt_stpu       TYPE        wd_this->elements_stpu.
*
*  DATA ln_mast       TYPE REF TO if_wd_context_node.
*  DATA le_mast       TYPE REF TO if_wd_context_element.
*  DATA ls_mast       TYPE        wd_this->element_mast.
*  DATA lt_mast       TYPE        wd_this->elements_mast.
*
*  DATA lv_stlal      TYPE        stlal.
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko_pre ).
*  le_stko = ln_stko->get_element( ).
*
*  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  le_stpo = ln_stpo->get_element( ).
*
*  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*  le_stpu = ln_stpu->get_element( ).
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_mat = wd_context->get_child_node( name = wd_this->wdctx_mat ).
*  le_mat = ln_mat->get_element( ).
*
*  IF le_stko IS NOT INITIAL.
*
*    ln_stko->get_static_attributes_table(
*      IMPORTING
*        table = lt_stko ).
*
*    ln_mat->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_mat ).
*
*    ln_stko->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_stko ).
*
*    CALL FUNCTION 'CSAP_MAT_BOM_READ'
*      EXPORTING
*        material             = ls_mat-matnr
*        plant                = ls_mat-werks
*        bom_usage            = ls_mat-stlan
*        alternative          = ls_stko-stlal
**   VALID_FROM           =
**   VALID_TO             =
**   CHANGE_NO            =
**   REVISION_LEVEL       =
**   FL_DOC_LINKS         =
**   FL_DMU_TMX           =
** IMPORTING
**   FL_WARNING           =
*   TABLES
*     t_stpo               = lt_stpo1
*     t_stko               = lt_stko1
**   T_DEP_DATA           =
**   T_DEP_DESCR          =
**   T_DEP_ORDER          =
**   T_DEP_SOURCE         =
**   T_DEP_DOC            =
**   T_DOC_LINK           =
**   T_DMU_TMX            =
**   T_LTX_LINE           =
*     t_stpu               = lt_stpu1
*   EXCEPTIONS
*     error                = 1
*     OTHERS               = 2
*              .
*    IF sy-subrc <> 0.
** Implement suitable error handling here
*    ENDIF.
*
*    MOVE ls_mat-matnr TO ls_mast-matnr.
*    MOVE ls_mat-werks TO ls_mast-werks.
*    MOVE ls_mat-stlan TO ls_mast-stlan.
*
*    IF ls_mat-matnr IS NOT INITIAL AND ls_mat-werks IS NOT INITIAL.
*
*      SELECT SINGLE MAX( stlal )
*          FROM mast
*          INTO lv_stlal
*         WHERE matnr = ls_mat-matnr
*           AND werks = ls_mat-werks.
*
*    ELSE.
*
*      SELECT SINGLE MAX( stlal )
*        FROM mast
*        INTO lv_stlal
*       WHERE matnr = ls_mat-matnr.
*
*    ENDIF.
*
*    IF lv_stlal IS NOT INITIAL.
*
*      ADD 1 TO lv_stlal.
*      MOVE lv_stlal TO ls_mast-stlal.
*
*    ENDIF.
*
*
*    LOOP AT lt_stpo1 INTO ls_stpo1.
*
*      MOVE ls_stpo1-item_categ TO ls_stpo-postp.
*      MOVE ls_stpo1-item_no TO ls_stpo-posnr.
*      MOVE ls_stpo1-component TO ls_stpo-idnrk.
*      MOVE ls_stpo1-comp_qty TO ls_stpo-menge.
*      MOVE ls_stpo1-comp_unit TO ls_stpo-meins.
*      MOVE ls_stpo1-fixed_qty TO ls_stpo-fmeng.
*      MOVE ls_stpo1-item_text1 TO ls_stpo-potx1.
*      MOVE ls_stpo1-item_text2 TO ls_stpo-potx2.
*      MOVE ls_stpo1-sortstring TO ls_stpo-sortf.
*      MOVE ls_stpo1-rel_cost TO ls_stpo-sanka.
*      MOVE ls_stpo1-rel_engin TO ls_stpo-sanko.
*      MOVE ls_stpo1-rel_pmaint TO ls_stpo-sanin.
*      MOVE ls_stpo1-rel_prod TO ls_stpo-sanfe.
*      MOVE ls_stpo1-rel_sales TO ls_stpo-rvrel.
*      MOVE ls_stpo1-spare_part TO ls_stpo-erskz.
*      MOVE ls_stpo1-mat_provis TO ls_stpo-beikz.
*      MOVE ls_stpo1-bulk_mat TO ls_stpo-schgt.
*      MOVE ls_stpo1-rec_allowd TO ls_stpo-rekrs.
*      MOVE ls_stpo1-comp_scrap TO ls_stpo-ausch.
*      MOVE ls_stpo1-op_scrap TO ls_stpo-avoau.
*      MOVE ls_stpo1-op_net_ind TO ls_stpo-netau.
*      MOVE ls_stpo1-distr_key TO ls_stpo-verti.
*      MOVE ls_stpo1-expl_type TO ls_stpo-dspst.
*      MOVE ls_stpo1-spproctype TO ls_stpo-itsob.
*      MOVE ls_stpo1-supplyarea TO ls_stpo-prvbe.
*      MOVE ls_stpo1-issue_loc TO ls_stpo-lgort.
*      MOVE ls_stpo1-lead_time TO ls_stpo-nlfzt.
*      MOVE ls_stpo1-op_lead_tm TO ls_stpo-nlfzv.
*      MOVE ls_stpo1-op_lt_unit TO ls_stpo-nlfmv.
*      MOVE ls_stpo1-co_product TO ls_stpo-kzkup.
*      MOVE ls_stpo1-discon_grp TO ls_stpo-nfeag.
*      MOVE ls_stpo1-follow_grp TO ls_stpo-nfgrp.
*      MOVE ls_stpo1-ai_group TO ls_stpo-alpgr.
*      MOVE ls_stpo1-ai_strateg TO ls_stpo-alpst.
*      MOVE ls_stpo1-ai_prio TO ls_stpo-alprf.
*      MOVE ls_stpo1-usage_prob TO ls_stpo-ewahr.
*      MOVE ls_stpo1-refpoint TO ls_stpo-rfpnt.
*      MOVE ls_stpo1-pm_assmbly TO ls_stpo-stkkz.
*      MOVE ls_stpo1-cost_elem TO ls_stpo-sakto.
*      MOVE ls_stpo1-deliv_time TO ls_stpo-lifzt.
*      MOVE ls_stpo1-grp_time TO ls_stpo-webaz.
*      MOVE ls_stpo1-mat_group TO ls_stpo-matkl.
*      MOVE ls_stpo1-price TO ls_stpo-preis.
*      MOVE ls_stpo1-price_unit TO ls_stpo-peinh.
*      MOVE ls_stpo1-currency TO ls_stpo-waers.
*      MOVE ls_stpo1-purch_grp TO ls_stpo-ekgrp.
*      MOVE ls_stpo1-purch_org TO ls_stpo-ekorg.
*      MOVE ls_stpo1-vendor TO ls_stpo-lifnr.
*      MOVE ls_stpo1-vsi_no TO ls_stpo-roanz.
*      MOVE ls_stpo1-vsi_qty TO ls_stpo-romen.
*      MOVE ls_stpo1-vsi_size1 TO ls_stpo-roms1.
*      MOVE ls_stpo1-vsi_size2 TO ls_stpo-roms2.
*      MOVE ls_stpo1-vsi_size3 TO ls_stpo-roms3.
*      MOVE ls_stpo1-vsi_szunit TO ls_stpo-romei.
*      MOVE ls_stpo1-vsi_formul TO ls_stpo-rform.
*      MOVE ls_stpo1-document TO ls_stpo-doknr.
*      MOVE ls_stpo1-doc_type TO ls_stpo-dokar.
*      MOVE ls_stpo1-doc_part TO ls_stpo-doktl.
*      MOVE ls_stpo1-doc_vers TO ls_stpo-dokvr.
*      MOVE ls_stpo1-class TO ls_stpo-class.
*      MOVE ls_stpo1-class_type TO ls_stpo-klart.
*      MOVE ls_stpo1-res_itm_ct TO ls_stpo-potpr.
*      MOVE ls_stpo1-sel_cond TO ls_stpo-kzclb.
*      MOVE ls_stpo1-reqd_comp TO ls_stpo-clobk.
*      MOVE ls_stpo1-mult_selec TO ls_stpo-clmul.
*      MOVE ls_stpo1-rel_hlconf TO ls_stpo-sanvs.
*      MOVE ls_stpo1-cad_ind TO ls_stpo-cadpo.
*      MOVE ls_stpo1-itm_ident TO ls_stpo-itmid.
*      MOVE ls_stpo1-item_guid TO ls_stpo-guid.
*      MOVE ls_stpo1-valid_from TO ls_stpo-datuv.
*      MOVE ls_stpo1-change_no TO ls_stpo-aennr.
*      MOVE ls_stpo1-identifier TO ls_stpo-ident.
**      MOVE ls_stpo1-cufactor TO ls_stpo-
*      MOVE ls_stpo1-bom_no TO ls_stpo-stlnr.
*      MOVE ls_stpo1-item_node TO ls_stpo-stlkn.
*      MOVE ls_stpo1-item_count TO ls_stpo-stpoz.
*      MOVE ls_stpo1-recursive TO ls_stpo-rekri.
*      MOVE ls_stpo1-dep_link TO ls_stpo-knobj.
*      MOVE ls_stpo1-ale_ind TO ls_stpo-alekz.
*      MOVE ls_stpo1-valid_to TO ls_stpo-datub.
*      MOVE ls_stpo1-chg_no_to TO ls_stpo-aenra.
*      MOVE ls_stpo1-created_on TO ls_stpo-andat.
*      MOVE ls_stpo1-created_by TO ls_stpo-annam.
*      MOVE ls_stpo1-changed_on TO ls_stpo-aedat.
*      MOVE ls_stpo1-changed_by TO ls_stpo-aenam.
**      MOVE ls_stpo1-bom_alt TO ls_stpo-stalt.
*      MOVE ls_stpo1-fldelete TO ls_stpo-lkenz.
**      MOVE ls_stpo1-ktext TO ls_stpo-
**      MOVE ls_stpo1-mstae TO ls_stpo-mstae.
**      MOVE ls_stpo1-revision_level TO ls_stpo-revlv.
*
*      APPEND ls_stpo TO lt_stpo.
*
*    ENDLOOP.
*
*    LOOP AT lt_stko1 INTO ls_stko1.
*
*      MOVE ls_stko1-base_quan TO ls_stko-bmeng.
*      MOVE ls_stko1-base_unit TO ls_stko-bmein.
*      MOVE ls_stko1-bom_status TO ls_stko-stlst.
*      MOVE ls_stko1-alt_text TO ls_stko-stktx.
*      MOVE ls_stko1-laboratory TO ls_stko-labor.
*      MOVE ls_stko1-delete_ind TO ls_stko-lkenz.
*      MOVE ls_stko1-bom_text TO ls_stko-ztext.
**      MOVE ls_stko1-bom_group to ls_stko-
*      MOVE ls_stko1-auth_group TO ls_stko-stlbe.
*      MOVE ls_stko1-cad_ind TO ls_stko-cadkz.
*      MOVE ls_stko1-id_guid TO ls_stko-guidx.
*      MOVE ls_stko1-bom_no TO ls_stko-stlnr.
*      MOVE ls_stko1-ale_ind TO ls_stko-alekz.
**     MOVE ls_stko1-valid_to to ls_stko-
**     MOVE ls_stko1-chg_no_to to ls_stko-
*      MOVE ls_stko1-created_on TO ls_stko-andat.
*      MOVE ls_stko1-created_by TO ls_stko-annam.
*      MOVE ls_stko1-changed_on TO ls_stko-aedat.
*      MOVE ls_stko1-changed_by TO ls_stko-aenam.
*      MOVE ls_stko1-valid_from TO ls_stko-datuv.
**MOVE ls_stko1-chg_no to ls_stko-
*
*    ENDLOOP.
*
*    LOOP AT lt_stpu1 INTO ls_stpu1.
*
*      IF ls_stpu1-pointer = '1'.
*        MOVE '0010' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '2'.
*        MOVE '0020' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '3'.
*        MOVE '0030' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '4'.
*        MOVE '0040' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '5'.
*        MOVE '0050' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '6'.
*        MOVE '0060' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '7'.
*        MOVE '0070' TO ls_stpu-item.
*      ELSEIF ls_stpu1-pointer = '8'.
*        MOVE '0080' TO ls_stpu-item.
*
*      ENDIF.
*      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
*      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
*      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
*      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
*      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
*      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
*      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
*      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
*
*      APPEND ls_stpu TO lt_stpu.
*
*    ENDLOOP.
*
*    ln_mast->bind_structure( ls_mast ).
*
*    IF lt_stpo IS NOT INITIAL.
*
*      ln_stpo->bind_table( lt_stpo ).
*
*    ENDIF.
*
*    IF ls_stko IS NOT INITIAL.
*
*      ln_stko->bind_structure( ls_stko ).
*
*    ENDIF.
*
*    IF lt_stpu IS NOT INITIAL.
*
*      ln_stpu->bind_table( lt_stpu ).
*
*    ENDIF.
*
*    wd_this->fire_cpy_initiator_plg( ).
*
*  ELSE.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'Please select an item to proceed'.
*
*  ENDIF.


ENDMETHOD.

METHOD onactionsearch .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_search_inp TYPE REF TO if_wd_context_node.
  DATA le_search_inp TYPE REF TO if_wd_context_element.
  DATA ls_search_inp TYPE        wd_this->element_search_inp.

  DATA ln_filter     TYPE REF TO if_wd_context_node.

  DATA ln_visible    TYPE REF TO if_wd_context_node.

  DATA str1          TYPE string.
  DATA str3          TYPE string.
  DATA str4          TYPE string.
  DATA str5          TYPE string.
  DATA str2          TYPE string.

  DATA lv_query      TYPE string.
  DATA lv_query1     TYPE string.
  DATA lv_query2     TYPE string.
  DATA lv_query3     TYPE string.
  DATA lv_query4     TYPE string.
  DATA lv_flag       TYPE c.
  DATA lv_variable   TYPE string.
  DATA lv_count      TYPE string.
  DATA lv_text       TYPE string.

  DATA lv_matnr_str TYPE string.

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.
  DATA ls_search_out2 TYPE        wd_this->elements_search_out.

  "Added by Abhi on 12/oct/15.
  FIELD-SYMBOLS <fs_search_out2> TYPE        wd_this->element_search_out.
  "End.

  TYPES: BEGIN OF ty_bom,
           stlty TYPE stko-stlty,
           stlnr TYPE stko-stlnr,
           stlal TYPE stko-stlal,
         END OF ty_bom.

  DATA lt_bom TYPE TABLE OF ty_bom.
  DATA ls_bom TYPE ty_bom.

  TYPES :BEGIN OF ty_mat1b,
           stlnr TYPE stnum,
           matnr TYPE matnr,
           maktg TYPE maktg,
         END OF ty_mat1b.

  DATA lt_mat1b TYPE TABLE OF stpo."ty_mat1b.
  DATA ls_mat1b TYPE          ty_mat1b.

  TYPES :BEGIN OF ty_mat1b1,
           matnr TYPE matnr,
           maktg TYPE maktg,
         END OF ty_mat1b1.

  DATA lt_mat1b1 TYPE TABLE OF ty_mat1b1.
  DATA ls_mat1b1 TYPE          ty_mat1b1.

  TYPES :BEGIN OF ty_makt,
           stlnr TYPE stnum,
           exstl TYPE exstl,
           ztext TYPE cstext,
         END OF ty_makt.

  DATA lt_makt TYPE TABLE OF ty_makt.
  DATA ls_makt TYPE          ty_makt.

  TYPES :BEGIN OF ty_makt2,
           matnr TYPE makt-matnr,
           maktx TYPE makt-maktx,
         END OF ty_makt2.

  DATA lt_makt2 TYPE TABLE OF ty_makt2.
  DATA ls_makt2 TYPE          ty_makt2.

  TYPES : BEGIN OF ty_t001w,
            werks TYPE werks,
            name1 TYPE name1,
          END OF ty_t001w.

  DATA lt_t001w TYPE TABLE OF ty_t001w.
  DATA ls_t001w TYPE          ty_t001w.

  TYPES :BEGIN OF ty_mast,
           matnr TYPE matnr,
           werks TYPE werks_d,
           stlan TYPE stlan,
           stlal TYPE stlal,
           andat TYPE andat,
           annam TYPE annam,
           stlnr TYPE stnum,
         END OF ty_mast.

  DATA lt_search_out1 TYPE TABLE OF ty_mast.

  DATA ls_search TYPE ty_mast.

*     get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  "Added by Abhi on 3/Nov/15.
  DATA lv_cnt TYPE string.
  DATA lo_value TYPE REF TO cl_salv_wd_config_table.
  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
  DATA lr_table_setting TYPE REF TO if_salv_wd_table_settings.

  DATA lv_total TYPE string.
  DATA lv_count_alv TYPE int4.
  DATA lv_count_alv_str TYPE string.

  DATA lv_matnr TYPE csap_mbom-matnr.
  DATA lv_werks TYPE csap_mbom-werks.
  DATA lv_stlan TYPE csap_mbom-stlan.
  DATA lv_stlal TYPE csap_mbom-stlal.
  DATA lv_from  TYPE csap_mbom-datuv.
  DATA lv_to    TYPE csap_mbom-datub.

  lo_interfacecontroller =   wd_this->wd_cpifc_alv_table( ).
  lo_value = lo_interfacecontroller->get_model( ).
  lr_table_setting ?= lo_value.
  "End.
  DATA lt_stpo TYPE TABLE OF stpo_api02.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  ln_search_inp = wd_context->get_child_node( name = 'SEARCH_INP' ).
  ln_filter     = wd_context->get_child_node( name = 'FILTER' ).
  ln_search_out = wd_context->get_child_node( name = 'SEARCH_OUT' ).
  ln_visible    = wd_context->get_child_node( name = 'VISIBLE' ).

  le_search_inp = ln_search_inp->get_element( ).
  le_search_out = ln_search_out->get_element( ).

  le_search_inp->get_static_attributes(
    IMPORTING
      static_attributes = ls_search_inp ).

  ln_filter->invalidate( ).
  IF iv_initial EQ ' '.
    wd_this->table_handle->apply_filter( ).
  ENDIF.


  ln_visible->set_attribute(
    EXPORTING
      name  = 'TABLE_TOOL'
      value = abap_false ).

  "Added by Abhi on 28/Sep/15.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = ls_search_inp-matnr
    IMPORTING
      output = lv_matnr_str.

  MOVE lv_matnr_str TO ls_search_inp-matnr.
  "End

  IF ls_search_inp-matnr IS INITIAL
 AND ls_search_inp-werks IS INITIAL
 AND ls_search_inp-stlal IS INITIAL
 AND ls_search_inp-stlan IS INITIAL
 AND ls_search_inp-andat IS INITIAL
 AND ls_search_inp-todate IS INITIAL "Changed from ANDAT on 29/Sep/15.
 AND ls_search_inp-annam IS INITIAL
 AND ls_search_inp-maktx IS INITIAL
 AND ls_search_inp-exstl IS INITIAL
 AND ls_search_inp-ztext IS INITIAL
 AND ls_search_inp-comp_desc IS INITIAL
 AND ls_search_inp-component IS INITIAL.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please enter atleast one search criteria'.

    ln_search_out->invalidate( ).

    le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = 'BOM Search Results' ).

    "Added by Abhi on 3/Nov/15.
    lo_value->if_salv_wd_table_settings~r_header->set_text( '0 : Results found' ).
    "End

    EXIT.

  ENDIF.

  IF ls_search_inp IS NOT INITIAL.

    "Added by Abhi on 6/Oct/15.
    IF ls_search_inp-andat IS NOT INITIAL
      AND ls_search_inp-todate IS NOT INITIAL.

      IF ls_search_inp-andat GT ls_search_inp-todate.
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'Invalid date range'.

        ln_search_out->invalidate( ).
        EXIT.
      ENDIF.

    ENDIF.
    "End

    IF ls_search_inp-matnr IS NOT INITIAL.

      CONCATENATE ''''  ls_search_inp-matnr  '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_query IS NOT INITIAL.

        CONCATENATE lv_query  'A~MATNR LIKE ' lv_variable INTO lv_query SEPARATED BY space.

      ELSE.

        CONCATENATE 'A~MATNR LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*        MOVE lv_query TO lv_query3.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-exstl IS NOT INITIAL.

      CONCATENATE '''' '*' ls_search_inp-exstl '*' '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_query1 IS NOT INITIAL.

        CONCATENATE lv_query1  'B~EXSTL LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.

      ELSE.

        CONCATENATE 'B~EXSTL LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-ztext IS NOT INITIAL.

      CONCATENATE '''' '*' ls_search_inp-ztext '*' '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_query1 IS NOT INITIAL.

        CONCATENATE lv_query1 ls_search_inp-search_type 'B~ZTEXT LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.

      ELSE.

        CONCATENATE 'B~ZTEXT LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-component IS NOT INITIAL.

      CONCATENATE ''''  ls_search_inp-component '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_query2 IS NOT INITIAL.

        CONCATENATE lv_query2 ls_search_inp-search_type 'C~MATNR LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.

      ELSE.

        CONCATENATE 'C~MATNR LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-werks IS NOT INITIAL.

      CONCATENATE ''''  ls_search_inp-werks  '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_query IS NOT INITIAL.

        CONCATENATE lv_query ls_search_inp-search_type 'A~WERKS LIKE' lv_variable INTO lv_query SEPARATED BY space.

      ELSE.

        CONCATENATE  'A~WERKS LIKE ' lv_variable INTO lv_query SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-stlan IS NOT INITIAL.

      CONCATENATE '''' ls_search_inp-stlan '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_flag IS NOT INITIAL.

        IF lv_query IS NOT INITIAL.

          CONCATENATE lv_query ls_search_inp-search_type 'A~STLAN LIKE' lv_variable INTO lv_query SEPARATED BY space.

        ELSE.

          CONCATENATE  'A~STLAN LIKE ' lv_variable INTO lv_query SEPARATED BY space.

        ENDIF.


      ELSE.

        CONCATENATE  'A~STLAN LIKE ' lv_variable INTO lv_query SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-stlal IS NOT INITIAL.

      CONCATENATE '''' ls_search_inp-stlal '''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_flag IS NOT INITIAL.

        IF lv_query IS NOT INITIAL.
          CONCATENATE lv_query ls_search_inp-search_type 'A~STLAL LIKE' lv_variable INTO lv_query SEPARATED BY space.

        ELSE.
          CONCATENATE  'A~STLAL LIKE ' lv_variable INTO lv_query SEPARATED BY space.
        ENDIF.


      ELSE.

        CONCATENATE  'A~STLAL LIKE ' lv_variable INTO lv_query SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    "Added by Abhi on 29/Sep/15.

    IF ls_search_inp-andat IS NOT INITIAL.
      CONCATENATE '''' ls_search_inp-andat '''' INTO lv_variable.

      IF lv_flag IS NOT INITIAL.

        IF lv_query IS NOT INITIAL.
          CONCATENATE lv_query ls_search_inp-search_type 'A~ANDAT GE' lv_variable INTO lv_query SEPARATED BY space.

        ELSE.
          CONCATENATE  'A~ANDAT GE ' lv_variable INTO lv_query SEPARATED BY space.
        ENDIF.


      ELSE.

        CONCATENATE  'A~ANDAT GE ' lv_variable INTO lv_query SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    "End

    "Added by Abhi on 29/Sep/15.

    IF ls_search_inp-todate IS NOT INITIAL.
      CONCATENATE '''' ls_search_inp-todate '''' INTO lv_variable.

      IF lv_flag IS NOT INITIAL.

        IF lv_query IS NOT INITIAL.
          CONCATENATE lv_query ls_search_inp-search_type 'A~ANDAT LE' lv_variable INTO lv_query SEPARATED BY space.

        ELSE.
          CONCATENATE  'A~ANDAT LE ' lv_variable INTO lv_query SEPARATED BY space.
        ENDIF.


      ELSE.

        CONCATENATE  'A~ANDAT LE ' lv_variable INTO lv_query SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    "End

    IF ls_search_inp-andat IS NOT INITIAL AND ls_search_inp-todate IS NOT INITIAL.

*      CONCATENATE '''' ls_search_inp-andat '''' ls_search_inp-todate '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
      "Commented by Abhi on 29/Sep/15
*      IF lv_query IS NOT INITIAL.
*
*        CONCATENATE lv_query ls_search_inp-search_type 'A~ANDAT BETWEEN ls_search_inp-andat'
*          'AND ls_search_inp-todate'  INTO lv_query SEPARATED BY space.
*
*      ELSE.
*        CONCATENATE  'A~ANDAT BETWEEN ls_search_inp-andat'
*          'AND ls_search_inp-todate' INTO lv_query SEPARATED BY space.
*      ENDIF.

*      TRANSLATE lv_query TO UPPER CASE.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
      "End

    ENDIF.

    IF ls_search_inp-maktx IS NOT INITIAL.

      CONCATENATE '''' ls_search_inp-maktx '%''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_flag IS NOT INITIAL.

        IF lv_query3 IS NOT INITIAL.
          CONCATENATE lv_query3 ls_search_inp-search_type 'D~MAKTG LIKE ' lv_variable INTO lv_query3 SEPARATED BY space.
        ELSE.
          CONCATENATE  'D~MAKTG LIKE ' lv_variable INTO lv_query3 SEPARATED BY space.
        ENDIF.


      ELSE.

        CONCATENATE  'D~MAKTG LIKE ' lv_variable INTO lv_query3 SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.

    IF ls_search_inp-comp_desc IS NOT INITIAL.

      CONCATENATE '''' ls_search_inp-comp_desc '%''' INTO lv_variable.

      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.

      IF lv_flag IS NOT INITIAL.

        IF lv_query2 IS NOT INITIAL.
          CONCATENATE lv_query2 ls_search_inp-search_type 'C~MAKTG LIKE' lv_variable INTO lv_query2 SEPARATED BY space.
        ELSE.
          CONCATENATE  'C~MAKTG LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.
        ENDIF.


      ELSE.

        CONCATENATE  'C~MAKTG LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.

      ENDIF.

      lv_flag = 'X'.

      CLEAR lv_variable.

    ENDIF.


    "Commnented by Austin 6/4/2016
    "In search criteria to avoid no result

*    REPLACE ALL OCCURENCES OF '&' IN lv_query WITH '0'.
*    REPLACE ALL OCCURENCES OF '!' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '`' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '@' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '#' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '$' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '^' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '(' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF ')' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '}' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '{' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF ';' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF ':' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '"' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '>' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '<' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF ',' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '.' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '\' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '|' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '?' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query WITH ''.
*
*    REPLACE ALL OCCURENCES OF '&' IN lv_query1 WITH '0'.
*    REPLACE ALL OCCURENCES OF '!' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '`' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '@' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '#' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '$' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '^' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '(' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF ')' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '}' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '{' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF ';' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF ':' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '"' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '>' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '<' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF ',' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '.' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '\' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '|' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '?' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query1 WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query1 WITH ''.
*
*    REPLACE ALL OCCURENCES OF '&' IN lv_query2 WITH '0'.
*    REPLACE ALL OCCURENCES OF '!' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '`' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '@' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '#' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '$' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '^' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '(' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF ')' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '}' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '{' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF ';' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF ':' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '"' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '>' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '<' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF ',' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '.' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '\' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '|' IN lv_query2 WITH ''.
*    REPLACE ALL OCCURENCES OF '?' IN lv_query2 WITH ''.
*
*    REPLACE ALL OCCURENCES OF '&' IN lv_query3 WITH '0'.
*    REPLACE ALL OCCURENCES OF '!' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '`' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '@' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '#' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '$' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '^' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '(' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF ')' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '}' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '{' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF ';' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF ':' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '"' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '>' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '<' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF ',' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '.' IN lv_query3 WITH ' '.
*    REPLACE ALL OCCURENCES OF '\' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '|' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '?' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query3 WITH ''.
*    REPLACE ALL OCCURENCES OF '/' IN lv_query3 WITH ''.

    " End of comment by Austin.

    TRANSLATE lv_query TO UPPER CASE.
    TRANSLATE lv_query1 TO UPPER CASE.
    TRANSLATE lv_query2 TO UPPER CASE.
    TRANSLATE lv_query3 TO UPPER CASE.
    TRANSLATE lv_query4 TO UPPER CASE.

    "Removed _- from the below criteria by Austin.
    "As serach criteria is not working fine

    IF ls_search_inp-matnr  CA '!@#$%^&()+=' OR
    ls_search_inp-maktx  CA '!@#$%^&()+=' OR
*    ls_search_inp-stlal  CA '!@#$%^&()_-+=' OR
    ls_search_inp-stlan  CA '!@#$%^&()+=' OR
    ls_search_inp-werks  CA '!@#$%^&()+=' OR
    ls_search_inp-component  CA '!@#$%^&()+=' OR
    ls_search_inp-exstl  CA '!@#$%^&()+=' OR
    ls_search_inp-ztext CA '!@#$%^&()+=' OR
    ls_search_inp-andat  CA '!@#$%^&()+='." OR
*    ls_search_inp-stcd2  CA '!@#$%^&()_-+=' OR
*    ls_search_inp-stcd3  CA '!@#$%^&()_-+=' OR
*    ls_search_inp-stcd4  CA '!@#$%^&()_-+=' OR
*    ls_search_inp-stceg  CA '!@#$%^&()_-+=' .
*
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'Please enter a valid search criteria'.
      EXIT.
    ENDIF.


*    IF lv_query1 CA '!@#$%^&''=+-_/~`{<>}\|'''.
*
**     report message
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = 'Please enter a valid value'.
*
*      EXIT.
*
*    ENDIF.

    IF lv_query IS NOT INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS INITIAL AND lv_query3 IS INITIAL.

      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
        FROM mast AS a
        INTO TABLE lt_search_out1
      WHERE (lv_query).

    ENDIF.

    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL AND lv_query2 IS  INITIAL AND lv_query3 IS NOT INITIAL.

      CONCATENATE lv_query ls_search_inp-search_type lv_query1
        INTO lv_query4 SEPARATED BY space.

      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
        b~stlnr b~exstl b~ztext
        FROM mast AS a
        JOIN stzu AS b ON b~stlnr = a~stlnr
        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
        WHERE (lv_query4) .

    ENDIF.

    IF lv_query IS INITIAL AND lv_query1 IS NOT INITIAL AND lv_query2 IS  INITIAL .

      CONCATENATE '' lv_query1 INTO lv_query4.
      TRANSLATE lv_query4  TO UPPER CASE.

      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
        b~stlnr b~exstl b~ztext
        FROM stzu AS b
        LEFT JOIN mast AS a ON a~stlnr = b~stlnr
        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
        WHERE (lv_query4) .

    ENDIF.
    IF lv_query IS INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS  INITIAL
   AND lv_query3 IS NOT INITIAL.

      CONCATENATE '' lv_query3 INTO lv_query4.

      TRANSLATE lv_query4  TO UPPER CASE.

      SELECT d~matnr d~maktx   "Added by Austin for optimzed search result on 5/5/2016
        FROM makt AS d
        INTO  TABLE lt_makt2
       WHERE (lv_query4) AND spras EQ 'E'.

      IF lt_makt2 IS NOT INITIAL. "Abhi on 12/Oct/15.
        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
          FROM mast AS a
          INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
           FOR ALL ENTRIES IN lt_makt2
          WHERE matnr EQ lt_makt2-matnr .
      ENDIF. "Abhi on 12/Oct/15.

    ENDIF.

    IF lv_query IS NOT INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS NOT INITIAL .

      IF lv_query2 IS NOT INITIAL.

        SPLIT lv_query2 AT ' ' INTO str1 str2.
        str1 = 'IDNRK'.
        SPLIT lv_query AT 'LIKE' INTO str3 str4.

        REPLACE ALL OCCURRENCES OF  '''' IN str4 WITH ''.
        CONDENSE str4.

        SPLIT str4 AT ' OR' INTO str4 str5.
        CONDENSE str4.

        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.

        CONCATENATE lv_query ls_search_inp-search_type lv_query2 INTO lv_query4 SEPARATED BY space.

        SELECT *
          FROM stpo
          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
         WHERE (lv_query2).

******************************************************

        DELETE lt_mat1b
          WHERE stlty NE 'M'.

        IF NOT lt_mat1b[] IS INITIAL.

          SELECT * FROM stas
             INTO CORRESPONDING FIELDS OF TABLE lt_bom
             FOR ALL ENTRIES IN lt_mat1b
             WHERE stlty EQ lt_mat1b-stlty
             AND   stlnr EQ lt_mat1b-stlnr
             AND   stlkn EQ lt_mat1b-stlkn.

        ENDIF.
        SORT lt_bom.

        DELETE ADJACENT DUPLICATES FROM lt_bom.

        IF NOT lt_bom[] IS INITIAL.

******************************************************
          SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
            c~stlnr
            FROM mast AS a
            JOIN stas AS c ON c~stlnr = a~stlnr
            INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
            FOR ALL ENTRIES IN lt_bom
            WHERE a~stlnr EQ lt_bom-stlnr
              AND a~stlal EQ lt_bom-stlal
               OR a~matnr EQ str4." OR (lv_query4).

        ENDIF.

      ENDIF.

    ENDIF.

    IF lv_query IS INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS NOT INITIAL .

      IF lv_query2 IS NOT INITIAL.

        SPLIT lv_query2 AT ' ' INTO str1 str2.
        str1 = 'IDNRK'.

        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.

        CONCATENATE '' lv_query2 INTO lv_query4.

        SELECT *
          FROM stpo
          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
         WHERE (lv_query2).


        DELETE lt_mat1b
          WHERE stlty NE 'M'.

        CHECK NOT lt_mat1b[] IS INITIAL.

        SELECT * FROM stas
           INTO CORRESPONDING FIELDS OF TABLE lt_bom
           FOR ALL ENTRIES IN lt_mat1b
           WHERE stlty EQ lt_mat1b-stlty
           AND   stlnr EQ lt_mat1b-stlnr
           AND   stlkn EQ lt_mat1b-stlkn.

        SORT lt_bom.

        DELETE ADJACENT DUPLICATES FROM lt_bom.

        DATA lt_mast TYPE TABLE OF mast.
        DATA ls_mast TYPE mast.

        CHECK NOT lt_bom[] IS INITIAL.
        SELECT * FROM mast
           INTO TABLE lt_mast
           FOR ALL ENTRIES IN lt_bom
            WHERE stlnr EQ lt_bom-stlnr
            AND   stlal EQ lt_bom-stlal.

        LOOP AT  lt_mast INTO ls_mast.

          MOVE ls_mast-matnr TO ls_search-matnr.
          MOVE ls_mast-werks TO ls_search-werks.
          MOVE ls_mast-stlnr TO ls_search-stlnr.
          MOVE ls_mast-stlan TO ls_search-stlan.
          MOVE ls_mast-stlal TO ls_search-stlal.
          MOVE ls_mast-andat TO ls_search-andat.

          APPEND ls_search TO lt_search_out1.

        ENDLOOP.

      ENDIF.

    ENDIF.


    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL AND lv_query2 IS INITIAL
   AND lv_query3 IS NOT INITIAL.

      IF lv_query2 IS NOT INITIAL.

        SPLIT lv_query2 AT ' ' INTO str1 str2.
        str1 = 'IDNRK'.

        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.

        CONCATENATE lv_query ls_search_inp-search_type lv_query2
        ls_search_inp-search_type lv_query3 INTO lv_query4 SEPARATED BY space.

        SELECT *
          FROM stpo
          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
         WHERE (lv_query2).

*************************************************************

        DELETE lt_mat1b
          WHERE stlty NE 'M'.

        CHECK NOT lt_mat1b[] IS INITIAL.

        SELECT * FROM stas
           INTO CORRESPONDING FIELDS OF TABLE lt_bom
           FOR ALL ENTRIES IN lt_mat1b
           WHERE stlty EQ lt_mat1b-stlty
           AND   stlnr EQ lt_mat1b-stlnr
           AND   stlkn EQ lt_mat1b-stlkn.

        SORT lt_bom.

        DELETE ADJACENT DUPLICATES FROM lt_bom.

        CHECK NOT lt_bom[] IS INITIAL.

*************************************************************
        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
          c~stlnr
          FROM mast AS a
          JOIN stas AS c ON c~stlnr = a~stlnr
          INNER JOIN makt AS d ON d~matnr = a~matnr
          INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
          FOR ALL ENTRIES IN lt_bom
          WHERE a~stlnr EQ lt_bom-stlnr
            AND a~stlal EQ lt_bom-stlal.

      ENDIF.
    ENDIF.

    IF lv_query IS NOT INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS INITIAL
   AND lv_query3 IS NOT INITIAL.

      CONCATENATE lv_query ls_search_inp-search_type lv_query3
      INTO lv_query4 SEPARATED BY space.

      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
        a~matnr d~maktg
        FROM mast AS a
        JOIN makt AS d ON d~matnr = a~matnr
        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
        WHERE (lv_query4).

    ENDIF.

    "Added by Abhi on 29/Sep/15.
    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL.

      DATA: lv_qry_temp TYPE string.

      CONCATENATE lv_query ls_search_inp-search_type lv_query1 INTO lv_qry_temp
      SEPARATED BY space.

      SELECT  a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
              b~stlnr b~exstl b~ztext
              FROM mast AS a
              JOIN stzu AS b ON b~stlnr = a~stlnr
              APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
      WHERE (lv_qry_temp).
    ENDIF.
    "End

    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL
   AND lv_query2 IS NOT INITIAL AND lv_query3 IS INITIAL.

      SPLIT lv_query2 AT ' ' INTO str1 str2.
      str1 = 'IDNRK'.

      CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.

      CONCATENATE lv_query ls_search_inp-search_type lv_query1 ls_search_inp-search_type lv_query2
       INTO lv_query4 SEPARATED BY space.

      SELECT  a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
              b~stlnr b~exstl b~ztext
              c~stlnr a~matnr
              FROM mast AS a
              JOIN stzu AS b ON b~stlnr = a~stlnr
              INNER JOIN stpo AS c ON c~stlnr = a~stlnr
              APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
      WHERE (lv_query) AND (lv_query1) AND
            (lv_query2)." AND (lv_query3).

    ENDIF.

    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL
    AND lv_query2 IS NOT INITIAL AND lv_query3 IS NOT INITIAL.

      IF ls_search_inp-search_type = 'OR'.
        CONCATENATE lv_query ls_search_inp-search_type lv_query1
        INTO lv_query4 SEPARATED BY space.

        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
        b~stlnr b~exstl b~ztext
        FROM mast AS a
         JOIN stzu AS b ON b~stlnr = a~stlnr
        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
        WHERE (lv_query4) .

        CLEAR lv_query4.
        SPLIT lv_query2 AT ' ' INTO str1 str2.
        str1 = 'IDNRK'.

        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
****************************************
        SPLIT lv_query AT 'OR' INTO str3 str4.

        REPLACE ALL OCCURRENCES OF  '''' IN str4 WITH ''.
        CONDENSE str3.

        SELECT *
          FROM stpo
          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
         WHERE (lv_query2).

*************************************************************

        DELETE lt_mat1b
          WHERE stlty NE 'M'.

        CHECK NOT lt_mat1b[] IS INITIAL.

        SELECT * FROM stas
           INTO CORRESPONDING FIELDS OF TABLE lt_bom
           FOR ALL ENTRIES IN lt_mat1b
           WHERE stlty EQ lt_mat1b-stlty
           AND   stlnr EQ lt_mat1b-stlnr
           AND   stlkn EQ lt_mat1b-stlkn.

        SORT lt_bom.

        DELETE ADJACENT DUPLICATES FROM lt_bom.

        CHECK NOT lt_bom[] IS INITIAL.

*****************************************
        CONCATENATE str3 ls_search_inp-search_type lv_query2
        INTO lv_query4 SEPARATED BY space.
********************************************************
*        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*               c~stlnr a~matnr
*        FROM mast AS a
*        JOIN stpo AS c ON c~stlnr = a~stlnr
*        APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query4).

        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
        c~stlnr
        FROM mast AS a
        JOIN stas AS c ON c~stlnr = a~stlnr
        APPENDING CORRESPONDING FIELDS OF TABLE lt_search_out1
        FOR ALL ENTRIES IN lt_bom
        WHERE a~stlnr EQ lt_bom-stlnr
          AND a~stlal EQ lt_bom-stlal.
**************************************************************

        CLEAR lv_query4.
        CONCATENATE lv_query ls_search_inp-search_type lv_query3
        INTO lv_query4 SEPARATED BY space.

        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
               d~maktg
        FROM mast AS a
        JOIN makt AS d ON d~matnr = a~matnr
        APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
        WHERE (lv_query4) .

      ELSE.
        SPLIT lv_query2 AT ' ' INTO str1 str2.
        str1 = 'IDNRK'.

        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.

        SELECT  a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
                b~stlnr b~exstl b~ztext
                c~stlnr a~matnr
                d~maktg
            FROM mast AS a
            INNER JOIN stzu AS b ON b~stlnr = a~stlnr
            JOIN stpo AS c ON c~stlnr = a~stlnr
            JOIN makt AS d ON d~matnr = a~matnr
            APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
        WHERE (lv_query) AND (lv_query1)
          AND (lv_query2) AND (lv_query3).

      ENDIF.
    ENDIF.

    DELETE ADJACENT DUPLICATES FROM lt_search_out1 COMPARING ALL FIELDS.
    IF lt_search_out1 IS NOT INITIAL.

      SELECT werks name1
        FROM t001w
        INTO TABLE lt_t001w
        FOR ALL ENTRIES IN lt_search_out1
       WHERE werks EQ lt_search_out1-werks.

      SELECT matnr maktx     "Added by Austin for optimzed search result on 5/5/2016
        FROM makt
        INTO TABLE lt_makt2
        FOR ALL ENTRIES IN lt_search_out1
       WHERE matnr EQ lt_search_out1-matnr AND spras EQ 'E'.

      SELECT matnr, "Added By Abinash (19.07.2025)
             extwg
         FROM mara
         INTO TABLE @DATA(it_extwg)
         FOR ALL ENTRIES IN @lt_search_out1
         WHERE matnr EQ @lt_search_out1-matnr .

      LOOP AT lt_search_out1 INTO ls_search.

        READ TABLE lt_makt2 INTO ls_makt2 WITH KEY matnr = ls_search-matnr.

        IF sy-subrc = 0.

          MOVE ls_makt2-maktx TO ls_search_out-maktx.

        ENDIF.

        READ TABLE lt_t001w INTO ls_t001w WITH KEY werks = ls_search-werks.

        IF sy-subrc = 0.

          MOVE ls_t001w-name1 TO ls_search_out-wtext.

        ENDIF.
        READ TABLE it_extwg INTO DATA(wa_extwg) WITH KEY matnr = ls_search-matnr. "Added By Abinash (19.07.2025)
        IF sy-subrc = 0.
          MOVE wa_extwg-extwg TO ls_search_out-extwg.
        ENDIF.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = ls_search-stlnr
          IMPORTING
            output = ls_search-stlnr.

        MOVE-CORRESPONDING ls_search TO ls_search_out.
        MOVE ls_search-stlnr TO ls_search_out-stlnr.

        APPEND ls_search_out TO ls_search_out2.

      ENDLOOP.

      IF ls_search_out2 IS NOT INITIAL.

        SORT ls_search_out2 .

        DELETE ADJACENT DUPLICATES FROM ls_search_out2 COMPARING ALL FIELDS.

        "Commented by Abhi on 29/Sep/15.
*        DELETE ls_search_out2 WHERE werks NE wd_comp_controller->gv_werks.
        "End

        "Added by Abhi on 12/Oct/15.
        LOOP AT ls_search_out2 ASSIGNING <fs_search_out2>.
          IF <fs_search_out2> IS ASSIGNED.
            CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
              EXPORTING
                input  = <fs_search_out2>-matnr
              IMPORTING
                output = <fs_search_out2>-matnr.

          ENDIF.
        ENDLOOP.
        "End.
        CLEAR ls_search_out.
        CALL FUNCTION 'CONVERT_DATE_TO_EXTERNAL'
          EXPORTING
            date_internal            = sy-datum
          IMPORTING
            date_external            = lv_from
          EXCEPTIONS
            date_internal_is_invalid = 1
            OTHERS                   = 2.
        IF sy-subrc = 0.
          lv_to = lv_from.
        ENDIF.

        LOOP AT ls_search_out2 INTO ls_search_out.
          CLEAR lt_stpo.
          CLEAR : lv_matnr , lv_werks , lv_stlan , lv_stlal.

          lv_matnr = ls_search_out-matnr.
          lv_werks = ls_search_out-werks.
          lv_stlan = ls_search_out-stlan.
          lv_stlal = ls_search_out-stlal.

          CALL FUNCTION 'CSAP_MAT_BOM_ITEM_SELECT'
            EXPORTING
              material    = lv_matnr
              plant       = lv_werks
              bom_usage   = lv_stlan
              alternative = lv_stlal
              valid_from  = lv_from
              valid_to    = lv_to
            TABLES
              t_stpo      = lt_stpo
            EXCEPTIONS
              error       = 1
              OTHERS      = 2.
          IF lt_stpo IS INITIAL.
            DELETE ls_search_out2 WHERE matnr = ls_search_out-matnr
                                  AND   werks  = ls_search_out-werks
                                  AND   stlan  = ls_search_out-stlan
                                  AND   stlal  = ls_search_out-stlal.
          ENDIF.
        ENDLOOP.

        ln_search_out->bind_table( ls_search_out2 ).

        "Added by Abhi on 3/Nov/15.
        DESCRIBE TABLE ls_search_out2 LINES lv_count_alv.
        MOVE lv_count_alv TO lv_count_alv_str.
        CONCATENATE lv_count_alv_str ': Results found'  INTO lv_total SEPARATED BY space.
        lo_value->if_salv_wd_table_settings~r_header->set_text( lv_total ).

        DESCRIBE TABLE ls_search_out2 LINES lv_count.

        CONCATENATE 'No. of hits found : ' lv_count INTO lv_text SEPARATED BY space.

        le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = lv_text ).

      ELSE.

*     report message
        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = 'No Records Found'.

        ln_search_out->invalidate( ).

        DESCRIBE TABLE ls_search_out2 LINES lv_count.

        CONCATENATE 'No. of hits found : ' lv_count INTO lv_text SEPARATED BY space.

        le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = lv_text ).

      ENDIF.


    ELSEIF lt_search_out1 IS INITIAL.

*     report message
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'No Records Found'.

      ln_search_out->invalidate( ).

      "Added by Austin on 1/4/2016
      "to reset the values when Records are not found
      lo_value->if_salv_wd_table_settings~r_header->set_text( '0 : Results found' ).
      "End

      DESCRIBE TABLE ls_search_out2 LINES lv_count.

      CONCATENATE 'No. of hits found : ' lv_count INTO lv_text SEPARATED BY space.

      le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = lv_text ).

    ENDIF.

  ELSE.

*     report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please fill atleast one entry for search'.

    ln_search_inp->invalidate( ).

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_search_inp TYPE REF TO if_wd_context_node.
*  DATA le_search_inp TYPE REF TO if_wd_context_element.
*  DATA ls_search_inp TYPE        wd_this->element_search_inp.
*
*  DATA ln_filter     TYPE REF TO if_wd_context_node.
*
*  DATA ln_visible    TYPE REF TO if_wd_context_node.
*
*  DATA str1          TYPE string.
*  DATA str3          TYPE string.
*  DATA str4          TYPE string.
*  DATA str5          TYPE string.
*  DATA str2          TYPE string.
*
*  DATA lv_query      TYPE string.
*  DATA lv_query1     TYPE string.
*  DATA lv_query2     TYPE string.
*  DATA lv_query3     TYPE string.
*  DATA lv_query4     TYPE string.
*  DATA lv_flag       TYPE c.
*  DATA lv_variable   TYPE string.
*  DATA lv_count      TYPE string.
*  DATA lv_text       TYPE string.
*
*  DATA lv_matnr_str TYPE string.
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*  DATA ls_search_out2 TYPE        wd_this->elements_search_out.
*
*  "Added by Abhi on 12/oct/15.
*  FIELD-SYMBOLS <fs_search_out2> TYPE        wd_this->element_search_out.
*  "End.
*
*  TYPES: BEGIN OF ty_bom,
*           stlty TYPE stko-stlty,
*           stlnr TYPE stko-stlnr,
*           stlal TYPE stko-stlal,
*        END OF ty_bom.
*
*  DATA lt_bom TYPE TABLE OF ty_bom.
*  DATA ls_bom TYPE ty_bom.
*
*  TYPES :BEGIN OF ty_mat1b,
*           stlnr TYPE stnum,
*           matnr TYPE matnr,
*           maktg TYPE maktg,
*         END OF ty_mat1b.
*
*  DATA lt_mat1b TYPE TABLE OF stpo."ty_mat1b.
*  DATA ls_mat1b TYPE          ty_mat1b.
*
*  TYPES :BEGIN OF ty_mat1b1,
*            matnr TYPE matnr,
*            maktg TYPE maktg,
*          END OF ty_mat1b1.
*
*  DATA lt_mat1b1 TYPE TABLE OF ty_mat1b1.
*  DATA ls_mat1b1 TYPE          ty_mat1b1.
*
*  TYPES :BEGIN OF ty_makt,
*           stlnr TYPE stnum,
*           exstl TYPE exstl,
*           ztext TYPE cstext,
*         END OF ty_makt.
*
*  DATA lt_makt TYPE TABLE OF ty_makt.
*  DATA ls_makt TYPE          ty_makt.
*
*  TYPES :BEGIN OF ty_makt2,
*           matnr TYPE makt-matnr,
*           maktx TYPE makt-maktx,
*         END OF ty_makt2.
*
*  DATA lt_makt2 TYPE TABLE OF ty_makt2.
*  DATA ls_makt2 TYPE          ty_makt2.
*
*  TYPES : BEGIN OF ty_t001w,
*            werks TYPE werks,
*            name1 TYPE name1,
*          END OF ty_t001w.
*
*  DATA lt_t001w TYPE TABLE OF ty_t001w.
*  DATA ls_t001w TYPE          ty_t001w.
*
*  TYPES :BEGIN OF ty_mast,
*           matnr TYPE matnr,
*           werks TYPE werks_d,
*           stlan TYPE stlan,
*           stlal TYPE stlal,
*           andat TYPE andat,
*           annam TYPE annam,
*           stlnr TYPE stnum,
*         END OF ty_mast.
*
*  DATA lt_search_out1 TYPE TABLE OF ty_mast.
*
*  DATA ls_search TYPE ty_mast.
*
**     get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  "Added by Abhi on 3/Nov/15.
*  DATA lv_cnt TYPE string.
*  DATA lo_value TYPE REF TO cl_salv_wd_config_table.
*  DATA lo_interfacecontroller TYPE REF TO iwci_salv_wd_table .
*  DATA lr_table_setting TYPE REF TO if_salv_wd_table_settings.
*
*  DATA lv_total TYPE string.
*  DATA lv_count_alv TYPE int4.
*  DATA lv_count_alv_str TYPE string.
*
*  lo_interfacecontroller =   wd_this->wd_cpifc_alv_table( ).
*  lo_value = lo_interfacecontroller->get_model( ).
*  lr_table_setting ?= lo_value.
*  "End.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  ln_search_inp = wd_context->get_child_node( name = 'SEARCH_INP' ).
*  ln_filter     = wd_context->get_child_node( name = 'FILTER' ).
*  ln_search_out = wd_context->get_child_node( name = 'SEARCH_OUT' ).
*  ln_visible    = wd_context->get_child_node( name = 'VISIBLE' ).
*
*  le_search_inp = ln_search_inp->get_element( ).
*  le_search_out = ln_search_out->get_element( ).
*
*  le_search_inp->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_search_inp ).
*
*  ln_filter->invalidate( ).
*  IF iv_initial EQ ' '.
*    wd_this->table_handle->apply_filter( ).
*  ENDIF.
*
*
*  ln_visible->set_attribute(
*    EXPORTING
*      name  = 'TABLE_TOOL'
*      value = abap_false ).
*
*  "Added by Abhi on 28/Sep/15.
*
*  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*    EXPORTING
*      input  = ls_search_inp-matnr
*    IMPORTING
*      output = lv_matnr_str.
*
*  MOVE lv_matnr_str TO ls_search_inp-matnr.
*  "End
*
*  IF ls_search_inp-matnr IS INITIAL
* AND ls_search_inp-werks IS INITIAL
* AND ls_search_inp-stlal IS INITIAL
* AND ls_search_inp-stlan IS INITIAL
* AND ls_search_inp-andat IS INITIAL
* AND ls_search_inp-todate IS INITIAL "Changed from ANDAT on 29/Sep/15.
* AND ls_search_inp-annam IS INITIAL
* AND ls_search_inp-maktx IS INITIAL
* AND ls_search_inp-exstl IS INITIAL
* AND ls_search_inp-ztext IS INITIAL
* AND ls_search_inp-comp_desc IS INITIAL
* AND ls_search_inp-component IS INITIAL.
*
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'Please enter atleast one search criteria'.
*
*    ln_search_out->invalidate( ).
*
*    le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = 'BOM Search Results' ).
*
*    "Added by Abhi on 3/Nov/15.
*    lo_value->if_salv_wd_table_settings~r_header->set_text( '0 : Results found' ).
*    "End
*
*    EXIT.
*
*  ENDIF.
*
*  IF ls_search_inp IS NOT INITIAL.
*
*    "Added by Abhi on 6/Oct/15.
*    IF ls_search_inp-andat IS NOT INITIAL
*      AND ls_search_inp-todate IS NOT INITIAL.
*
*      IF ls_search_inp-andat GT ls_search_inp-todate.
*        CALL METHOD lo_message_manager->report_error_message
*          EXPORTING
*            message_text = 'Invalid date range'.
*
*        ln_search_out->invalidate( ).
*        EXIT.
*      ENDIF.
*
*    ENDIF.
*    "End
*
*    IF ls_search_inp-matnr IS NOT INITIAL.
*
*      CONCATENATE ''''  ls_search_inp-matnr  '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_query IS NOT INITIAL.
*
*        CONCATENATE lv_query  'A~MATNR LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE 'A~MATNR LIKE ' lv_variable INTO lv_query SEPARATED BY space.
**        MOVE lv_query TO lv_query3.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-exstl IS NOT INITIAL.
*
*      CONCATENATE '''' '*' ls_search_inp-exstl '*' '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_query1 IS NOT INITIAL.
*
*        CONCATENATE lv_query1  'B~EXSTL LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE 'B~EXSTL LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-ztext IS NOT INITIAL.
*
*      CONCATENATE '''' '*' ls_search_inp-ztext '*' '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_query1 IS NOT INITIAL.
*
*        CONCATENATE lv_query1 ls_search_inp-search_type 'B~ZTEXT LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE 'B~ZTEXT LIKE ' lv_variable INTO lv_query1 SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-component IS NOT INITIAL.
*
*      CONCATENATE ''''  ls_search_inp-component '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_query2 IS NOT INITIAL.
*
*        CONCATENATE lv_query2 ls_search_inp-search_type 'C~MATNR LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE 'C~MATNR LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-werks IS NOT INITIAL.
*
*      CONCATENATE ''''  ls_search_inp-werks  '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_query IS NOT INITIAL.
*
*        CONCATENATE lv_query ls_search_inp-search_type 'A~WERKS LIKE' lv_variable INTO lv_query SEPARATED BY space.
*
*      ELSE.
*
*        CONCATENATE  'A~WERKS LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-stlan IS NOT INITIAL.
*
*      CONCATENATE '''' ls_search_inp-stlan '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_flag IS NOT INITIAL.
*
*        IF lv_query IS NOT INITIAL.
*
*          CONCATENATE lv_query ls_search_inp-search_type 'A~STLAN LIKE' lv_variable INTO lv_query SEPARATED BY space.
*
*        ELSE.
*
*          CONCATENATE  'A~STLAN LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*
*        ENDIF.
*
*
*      ELSE.
*
*        CONCATENATE  'A~STLAN LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-stlal IS NOT INITIAL.
*
*      CONCATENATE '''' ls_search_inp-stlal '''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_flag IS NOT INITIAL.
*
*        IF lv_query IS NOT INITIAL.
*          CONCATENATE lv_query ls_search_inp-search_type 'A~STLAL LIKE' lv_variable INTO lv_query SEPARATED BY space.
*
*        ELSE.
*          CONCATENATE  'A~STLAL LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*        ENDIF.
*
*
*      ELSE.
*
*        CONCATENATE  'A~STLAL LIKE ' lv_variable INTO lv_query SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    "Added by Abhi on 29/Sep/15.
*
*    IF ls_search_inp-andat IS NOT INITIAL.
*      CONCATENATE '''' ls_search_inp-andat '''' INTO lv_variable.
*
*      IF lv_flag IS NOT INITIAL.
*
*        IF lv_query IS NOT INITIAL.
*          CONCATENATE lv_query ls_search_inp-search_type 'A~ANDAT GE' lv_variable INTO lv_query SEPARATED BY space.
*
*        ELSE.
*          CONCATENATE  'A~ANDAT GE ' lv_variable INTO lv_query SEPARATED BY space.
*        ENDIF.
*
*
*      ELSE.
*
*        CONCATENATE  'A~ANDAT GE ' lv_variable INTO lv_query SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    "End
*
*    "Added by Abhi on 29/Sep/15.
*
*    IF ls_search_inp-todate IS NOT INITIAL.
*      CONCATENATE '''' ls_search_inp-todate '''' INTO lv_variable.
*
*      IF lv_flag IS NOT INITIAL.
*
*        IF lv_query IS NOT INITIAL.
*          CONCATENATE lv_query ls_search_inp-search_type 'A~ANDAT LE' lv_variable INTO lv_query SEPARATED BY space.
*
*        ELSE.
*          CONCATENATE  'A~ANDAT LE ' lv_variable INTO lv_query SEPARATED BY space.
*        ENDIF.
*
*
*      ELSE.
*
*        CONCATENATE  'A~ANDAT LE ' lv_variable INTO lv_query SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    "End
*
*    IF ls_search_inp-andat IS NOT INITIAL AND ls_search_inp-todate IS NOT INITIAL.
*
**      CONCATENATE '''' ls_search_inp-andat '''' ls_search_inp-todate '''' INTO lv_variable.
**
**      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*      "Commented by Abhi on 29/Sep/15
**      IF lv_query IS NOT INITIAL.
**
**        CONCATENATE lv_query ls_search_inp-search_type 'A~ANDAT BETWEEN ls_search_inp-andat'
**          'AND ls_search_inp-todate'  INTO lv_query SEPARATED BY space.
**
**      ELSE.
**        CONCATENATE  'A~ANDAT BETWEEN ls_search_inp-andat'
**          'AND ls_search_inp-todate' INTO lv_query SEPARATED BY space.
**      ENDIF.
*
**      TRANSLATE lv_query TO UPPER CASE.
**
**      lv_flag = 'X'.
**
**      CLEAR lv_variable.
*      "End
*
*    ENDIF.
*
*    IF ls_search_inp-maktx IS NOT INITIAL.
*
*      CONCATENATE '''' ls_search_inp-maktx '%''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_flag IS NOT INITIAL.
*
*        IF lv_query3 IS NOT INITIAL.
*          CONCATENATE lv_query3 ls_search_inp-search_type 'D~MAKTG LIKE ' lv_variable INTO lv_query3 SEPARATED BY space.
*        ELSE.
*          CONCATENATE  'D~MAKTG LIKE ' lv_variable INTO lv_query3 SEPARATED BY space.
*        ENDIF.
*
*
*      ELSE.
*
*        CONCATENATE  'D~MAKTG LIKE ' lv_variable INTO lv_query3 SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*    IF ls_search_inp-comp_desc IS NOT INITIAL.
*
*      CONCATENATE '''' ls_search_inp-comp_desc '%''' INTO lv_variable.
*
*      REPLACE ALL OCCURRENCES OF '*' IN lv_variable WITH '%'.
*
*      IF lv_flag IS NOT INITIAL.
*
*        IF lv_query2 IS NOT INITIAL.
*          CONCATENATE lv_query2 ls_search_inp-search_type 'C~MAKTG LIKE' lv_variable INTO lv_query2 SEPARATED BY space.
*        ELSE.
*          CONCATENATE  'C~MAKTG LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.
*        ENDIF.
*
*
*      ELSE.
*
*        CONCATENATE  'C~MAKTG LIKE ' lv_variable INTO lv_query2 SEPARATED BY space.
*
*      ENDIF.
*
*      lv_flag = 'X'.
*
*      CLEAR lv_variable.
*
*    ENDIF.
*
*
*"Commnented by Austin 6/4/2016
*"In search criteria to avoid no result
*
**    REPLACE ALL OCCURENCES OF '&' IN lv_query WITH '0'.
**    REPLACE ALL OCCURENCES OF '!' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '`' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '@' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '#' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '$' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '^' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '(' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF ')' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '}' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '{' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF ';' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF ':' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '"' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '>' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '<' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF ',' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '.' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '\' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '|' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '?' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query WITH ''.
**
**    REPLACE ALL OCCURENCES OF '&' IN lv_query1 WITH '0'.
**    REPLACE ALL OCCURENCES OF '!' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '`' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '@' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '#' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '$' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '^' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '(' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF ')' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '}' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '{' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF ';' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF ':' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '"' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '>' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '<' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF ',' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '.' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '\' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '|' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '?' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query1 WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query1 WITH ''.
**
**    REPLACE ALL OCCURENCES OF '&' IN lv_query2 WITH '0'.
**    REPLACE ALL OCCURENCES OF '!' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '`' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '@' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '#' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '$' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '^' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '(' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF ')' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '}' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '{' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF ';' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF ':' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '"' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '>' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '<' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF ',' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '.' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '\' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '|' IN lv_query2 WITH ''.
**    REPLACE ALL OCCURENCES OF '?' IN lv_query2 WITH ''.
**
**    REPLACE ALL OCCURENCES OF '&' IN lv_query3 WITH '0'.
**    REPLACE ALL OCCURENCES OF '!' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '`' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '@' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '#' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '$' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '^' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '(' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF ')' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '}' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '{' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF ';' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF ':' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '"' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '>' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '<' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF ',' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '.' IN lv_query3 WITH ' '.
**    REPLACE ALL OCCURENCES OF '\' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '|' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '?' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query3 WITH ''.
**    REPLACE ALL OCCURENCES OF '/' IN lv_query3 WITH ''.
*
*" End of comment by Austin.
*
*    TRANSLATE lv_query TO UPPER CASE.
*    TRANSLATE lv_query1 TO UPPER CASE.
*    TRANSLATE lv_query2 TO UPPER CASE.
*    TRANSLATE lv_query3 TO UPPER CASE.
*    TRANSLATE lv_query4 TO UPPER CASE.
*
*"Removed _- from the below criteria by Austin.
*"As serach criteria is not working fine
*
*    IF ls_search_inp-matnr  CA '!@#$%^&()+=' OR
*    ls_search_inp-maktx  CA '!@#$%^&()+=' OR
**    ls_search_inp-stlal  CA '!@#$%^&()_-+=' OR
*    ls_search_inp-stlan  CA '!@#$%^&()+=' OR
*    ls_search_inp-werks  CA '!@#$%^&()+=' OR
*    ls_search_inp-component  CA '!@#$%^&()+=' OR
*    ls_search_inp-exstl  CA '!@#$%^&()+=' OR
*    ls_search_inp-ztext CA '!@#$%^&()+=' OR
*    ls_search_inp-andat  CA '!@#$%^&()+='." OR
**    ls_search_inp-stcd2  CA '!@#$%^&()_-+=' OR
**    ls_search_inp-stcd3  CA '!@#$%^&()_-+=' OR
**    ls_search_inp-stcd4  CA '!@#$%^&()_-+=' OR
**    ls_search_inp-stceg  CA '!@#$%^&()_-+=' .
**
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = 'Please enter a valid search criteria'.
*      EXIT.
*    ENDIF.
*
*
**    IF lv_query1 CA '!@#$%^&''=+-_/~`{<>}\|'''.
**
***     report message
**      CALL METHOD lo_message_manager->report_error_message
**        EXPORTING
**          message_text = 'Please enter a valid value'.
**
**      EXIT.
**
**    ENDIF.
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS INITIAL AND lv_query3 IS INITIAL.
*
*      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*        FROM mast AS a
*        INTO TABLE lt_search_out1
*      WHERE (lv_query).
*
*    ENDIF.
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL AND lv_query2 IS  INITIAL AND lv_query3 IS NOT INITIAL.
*
*      CONCATENATE lv_query ls_search_inp-search_type lv_query1
*        INTO lv_query4 SEPARATED BY space.
*
*      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*        b~stlnr b~exstl b~ztext
*        FROM mast AS a
*        JOIN stzu AS b ON b~stlnr = a~stlnr
*        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query4) .
*
*    ENDIF.
*
*    IF lv_query IS INITIAL AND lv_query1 IS NOT INITIAL AND lv_query2 IS  INITIAL .
*
*      CONCATENATE '' lv_query1 INTO lv_query4.
*      TRANSLATE lv_query4  TO UPPER CASE.
*
*      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*        b~stlnr b~exstl b~ztext
*        FROM stzu AS b
*        LEFT JOIN mast AS a ON a~stlnr = b~stlnr
*        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query4) .
*
*    ENDIF.
*    IF lv_query IS INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS  INITIAL
*   AND lv_query3 IS NOT INITIAL.
*
*      CONCATENATE '' lv_query3 INTO lv_query4.
*
*      TRANSLATE lv_query4  TO UPPER CASE.
*
*      SELECT d~matnr d~maktx   "Added by Austin for optimzed search result on 5/5/2016
*        FROM makt AS d
*        INTO  TABLE lt_makt2
*       WHERE (lv_query4) and spras eq 'E'.
*
*      IF lt_makt2 IS NOT INITIAL. "Abhi on 12/Oct/15.
*        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*          FROM mast AS a
*          INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*           FOR ALL ENTRIES IN lt_makt2
*          WHERE matnr EQ lt_makt2-matnr .
*      ENDIF. "Abhi on 12/Oct/15.
*
*    ENDIF.
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS NOT INITIAL .
*
*      IF lv_query2 IS NOT INITIAL.
*
*        SPLIT lv_query2 AT ' ' INTO str1 str2.
*        str1 = 'IDNRK'.
*        SPLIT lv_query AT 'LIKE' INTO str3 str4.
*
*        REPLACE ALL OCCURRENCES OF  '''' IN str4 WITH ''.
*        CONDENSE str4.
*
*        SPLIT str4 AT ' OR' INTO str4 str5.
*        CONDENSE str4.
*
*        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
*
*        CONCATENATE lv_query ls_search_inp-search_type lv_query2 INTO lv_query4 SEPARATED BY space.
*
*        SELECT *
*          FROM stpo
*          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
*         WHERE (lv_query2).
*
*******************************************************
*
*        DELETE lt_mat1b
*          WHERE stlty NE 'M'.
*
*        IF NOT lt_mat1b[] IS INITIAL.
*
*          SELECT * FROM stas
*             INTO CORRESPONDING FIELDS OF TABLE lt_bom
*             FOR ALL ENTRIES IN lt_mat1b
*             WHERE stlty EQ lt_mat1b-stlty
*             AND   stlnr EQ lt_mat1b-stlnr
*             AND   stlkn EQ lt_mat1b-stlkn.
*
*        ENDIF.
*        SORT lt_bom.
*
*        DELETE ADJACENT DUPLICATES FROM lt_bom.
*
*        IF NOT lt_bom[] IS INITIAL.
*
*******************************************************
*          SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*            c~stlnr
*            FROM mast AS a
*            JOIN stas AS c ON c~stlnr = a~stlnr
*            INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*            FOR ALL ENTRIES IN lt_bom
*            WHERE a~stlnr EQ lt_bom-stlnr
*              AND a~stlal EQ lt_bom-stlal
*               OR a~matnr EQ str4." OR (lv_query4).
*
*        ENDIF.
*
*      ENDIF.
*
*    ENDIF.
*
*    IF lv_query IS INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS NOT INITIAL .
*
*      IF lv_query2 IS NOT INITIAL.
*
*        SPLIT lv_query2 AT ' ' INTO str1 str2.
*        str1 = 'IDNRK'.
*
*        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
*
*        CONCATENATE '' lv_query2 INTO lv_query4.
*
*        SELECT *
*          FROM stpo
*          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
*         WHERE (lv_query2).
*
*
*        DELETE lt_mat1b
*          WHERE stlty NE 'M'.
*
*        CHECK NOT lt_mat1b[] IS INITIAL.
*
*        SELECT * FROM stas
*           INTO CORRESPONDING FIELDS OF TABLE lt_bom
*           FOR ALL ENTRIES IN lt_mat1b
*           WHERE stlty EQ lt_mat1b-stlty
*           AND   stlnr EQ lt_mat1b-stlnr
*           AND   stlkn EQ lt_mat1b-stlkn.
*
*        SORT lt_bom.
*
*        DELETE ADJACENT DUPLICATES FROM lt_bom.
*
*        DATA lt_mast TYPE TABLE OF mast.
*        DATA ls_mast TYPE mast.
*
*        CHECK NOT lt_bom[] IS INITIAL.
*        SELECT * FROM mast
*           INTO TABLE lt_mast
*           FOR ALL ENTRIES IN lt_bom
*            WHERE stlnr EQ lt_bom-stlnr
*            AND   stlal EQ lt_bom-stlal.
*
*        LOOP AT  lt_mast INTO ls_mast.
*
*          MOVE ls_mast-matnr TO ls_search-matnr.
*          MOVE ls_mast-werks TO ls_search-werks.
*          MOVE ls_mast-stlnr TO ls_search-stlnr.
*          MOVE ls_mast-stlan TO ls_search-stlan.
*          MOVE ls_mast-stlal TO ls_search-stlal.
*          MOVE ls_mast-andat TO ls_search-andat.
*
*          APPEND ls_search TO lt_search_out1.
*
*        ENDLOOP.
*
*      ENDIF.
*
*    ENDIF.
*
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL AND lv_query2 IS INITIAL
*   AND lv_query3 IS NOT INITIAL.
*
*      IF lv_query2 IS NOT INITIAL.
*
*        SPLIT lv_query2 AT ' ' INTO str1 str2.
*        str1 = 'IDNRK'.
*
*        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
*
*        CONCATENATE lv_query ls_search_inp-search_type lv_query2
*        ls_search_inp-search_type lv_query3 INTO lv_query4 SEPARATED BY space.
*
*        SELECT *
*          FROM stpo
*          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
*         WHERE (lv_query2).
*
**************************************************************
*
*        DELETE lt_mat1b
*          WHERE stlty NE 'M'.
*
*        CHECK NOT lt_mat1b[] IS INITIAL.
*
*        SELECT * FROM stas
*           INTO CORRESPONDING FIELDS OF TABLE lt_bom
*           FOR ALL ENTRIES IN lt_mat1b
*           WHERE stlty EQ lt_mat1b-stlty
*           AND   stlnr EQ lt_mat1b-stlnr
*           AND   stlkn EQ lt_mat1b-stlkn.
*
*        SORT lt_bom.
*
*        DELETE ADJACENT DUPLICATES FROM lt_bom.
*
*        CHECK NOT lt_bom[] IS INITIAL.
*
**************************************************************
*        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*          c~stlnr
*          FROM mast AS a
*          JOIN stas AS c ON c~stlnr = a~stlnr
*          INNER JOIN makt AS d ON d~matnr = a~matnr
*          INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*          FOR ALL ENTRIES IN lt_bom
*          WHERE a~stlnr EQ lt_bom-stlnr
*            AND a~stlal EQ lt_bom-stlal.
*
*      ENDIF.
*    ENDIF.
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS INITIAL AND lv_query2 IS INITIAL
*   AND lv_query3 IS NOT INITIAL.
*
*      CONCATENATE lv_query ls_search_inp-search_type lv_query3
*      INTO lv_query4 SEPARATED BY space.
*
*      SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*        a~matnr d~maktg
*        FROM mast AS a
*        JOIN makt AS d ON d~matnr = a~matnr
*        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query4).
*
*    ENDIF.
*
*    "Added by Abhi on 29/Sep/15.
*    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL.
*
*      DATA: lv_qry_temp TYPE string.
*
*      CONCATENATE lv_query ls_search_inp-search_type lv_query1 INTO lv_qry_temp
*      SEPARATED BY space.
*
*      SELECT  a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*              b~stlnr b~exstl b~ztext
*              FROM mast AS a
*              JOIN stzu AS b ON b~stlnr = a~stlnr
*              APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
*      WHERE (lv_qry_temp).
*    ENDIF.
*    "End
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL
*   AND lv_query2 IS NOT INITIAL AND lv_query3 IS INITIAL.
*
*      SPLIT lv_query2 AT ' ' INTO str1 str2.
*      str1 = 'IDNRK'.
*
*      CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
*
*      CONCATENATE lv_query ls_search_inp-search_type lv_query1 ls_search_inp-search_type lv_query2
*       INTO lv_query4 SEPARATED BY space.
*
*      SELECT  a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*              b~stlnr b~exstl b~ztext
*              c~stlnr a~matnr
*              FROM mast AS a
*              JOIN stzu AS b ON b~stlnr = a~stlnr
*              INNER JOIN stpo AS c ON c~stlnr = a~stlnr
*              APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
*      WHERE (lv_query) AND (lv_query1) AND
*            (lv_query2)." AND (lv_query3).
*
*    ENDIF.
*
*    IF lv_query IS NOT INITIAL AND lv_query1 IS NOT INITIAL
*   AND lv_query2 IS NOT INITIAL AND lv_query3 IS NOT INITIAL.
*
*      IF ls_search_inp-search_type = 'OR'.
*        CONCATENATE lv_query ls_search_inp-search_type lv_query1
*        INTO lv_query4 SEPARATED BY space.
*
*        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*        b~stlnr b~exstl b~ztext
*        FROM mast AS a
*         JOIN stzu AS b ON b~stlnr = a~stlnr
*        INTO CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query4) .
*
*        CLEAR lv_query4.
*        SPLIT lv_query2 AT ' ' INTO str1 str2.
*        str1 = 'IDNRK'.
*
*        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
*****************************************
*        SPLIT lv_query AT 'OR' INTO str3 str4.
*
*        REPLACE ALL OCCURRENCES OF  '''' IN str4 WITH ''.
*        CONDENSE str3.
*
*        SELECT *
*          FROM stpo
*          INTO CORRESPONDING FIELDS OF TABLE lt_mat1b
*         WHERE (lv_query2).
*
**************************************************************
*
*        DELETE lt_mat1b
*          WHERE stlty NE 'M'.
*
*        CHECK NOT lt_mat1b[] IS INITIAL.
*
*        SELECT * FROM stas
*           INTO CORRESPONDING FIELDS OF TABLE lt_bom
*           FOR ALL ENTRIES IN lt_mat1b
*           WHERE stlty EQ lt_mat1b-stlty
*           AND   stlnr EQ lt_mat1b-stlnr
*           AND   stlkn EQ lt_mat1b-stlkn.
*
*        SORT lt_bom.
*
*        DELETE ADJACENT DUPLICATES FROM lt_bom.
*
*        CHECK NOT lt_bom[] IS INITIAL.
*
******************************************
*        CONCATENATE str3 ls_search_inp-search_type lv_query2
*        INTO lv_query4 SEPARATED BY space.
*********************************************************
**        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
**               c~stlnr a~matnr
**        FROM mast AS a
**        JOIN stpo AS c ON c~stlnr = a~stlnr
**        APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
**        WHERE (lv_query4).
*
*        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*        c~stlnr
*        FROM mast AS a
*        JOIN stas AS c ON c~stlnr = a~stlnr
*        APPENDING CORRESPONDING FIELDS OF TABLE lt_search_out1
*        FOR ALL ENTRIES IN lt_bom
*        WHERE a~stlnr EQ lt_bom-stlnr
*          AND a~stlal EQ lt_bom-stlal.
***************************************************************
*
*        CLEAR lv_query4.
*        CONCATENATE lv_query ls_search_inp-search_type lv_query3
*        INTO lv_query4 SEPARATED BY space.
*
*        SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*               d~maktg
*        FROM mast AS a
*        JOIN makt AS d ON d~matnr = a~matnr
*        APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query4) .
*
*      ELSE.
*        SPLIT lv_query2 AT ' ' INTO str1 str2.
*        str1 = 'IDNRK'.
*
*        CONCATENATE str1 str2 INTO lv_query2 SEPARATED BY space.
*
*        SELECT  a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr
*                b~stlnr b~exstl b~ztext
*                c~stlnr a~matnr
*                d~maktg
*            FROM mast AS a
*            INNER JOIN stzu AS b ON b~stlnr = a~stlnr
*            JOIN stpo AS c ON c~stlnr = a~stlnr
*            JOIN makt AS d ON d~matnr = a~matnr
*            APPENDING  CORRESPONDING FIELDS OF TABLE lt_search_out1
*        WHERE (lv_query) AND (lv_query1)
*          AND (lv_query2) AND (lv_query3).
*
*      ENDIF.
*    ENDIF.
*
*    DELETE ADJACENT DUPLICATES FROM lt_search_out1 COMPARING ALL FIELDS.
*    IF lt_search_out1 IS NOT INITIAL.
*
*      SELECT werks name1
*        FROM t001w
*        INTO TABLE lt_t001w
*        FOR ALL ENTRIES IN lt_search_out1
*       WHERE werks EQ lt_search_out1-werks.
*
*      SELECT matnr maktx     "Added by Austin for optimzed search result on 5/5/2016
*        FROM makt
*        INTO TABLE lt_makt2
*        FOR ALL ENTRIES IN lt_search_out1
*       WHERE matnr EQ lt_search_out1-matnr and spras eq 'E'.
*
*
*      LOOP AT lt_search_out1 INTO ls_search.
*
*        READ TABLE lt_makt2 INTO ls_makt2 WITH KEY matnr = ls_search-matnr.
*
*        IF sy-subrc = 0.
*
*          MOVE ls_makt2-maktx TO ls_search_out-maktx.
*
*        ENDIF.
*
*        READ TABLE lt_t001w INTO ls_t001w WITH KEY werks = ls_search-werks.
*
*        IF sy-subrc = 0.
*
*          MOVE ls_t001w-name1 TO ls_search_out-wtext.
*
*        ENDIF.
*
*        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*          EXPORTING
*            input  = ls_search-stlnr
*          IMPORTING
*            output = ls_search-stlnr.
*
*        MOVE-CORRESPONDING ls_search TO ls_search_out.
*        MOVE ls_search-stlnr TO ls_search_out-stlnr.
*
*        APPEND ls_search_out TO ls_search_out2.
*
*      ENDLOOP.
*
*      IF ls_search_out2 IS NOT INITIAL.
*
*        SORT ls_search_out2 .
*
*        DELETE ADJACENT DUPLICATES FROM ls_search_out2 COMPARING ALL FIELDS.
*
*        "Commented by Abhi on 29/Sep/15.
**        DELETE ls_search_out2 WHERE werks NE wd_comp_controller->gv_werks.
*        "End
*
*        "Added by Abhi on 12/Oct/15.
*        LOOP AT ls_search_out2 ASSIGNING <fs_search_out2>.
*          IF <fs_search_out2> IS ASSIGNED.
*            CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*              EXPORTING
*                input  = <fs_search_out2>-matnr
*              IMPORTING
*                output = <fs_search_out2>-matnr.
*
*          ENDIF.
*        ENDLOOP.
*        "End.
*
*        ln_search_out->bind_table( ls_search_out2 ).
*
*        "Added by Abhi on 3/Nov/15.
*        DESCRIBE TABLE ls_search_out2 LINES lv_count_alv.
*        MOVE lv_count_alv TO lv_count_alv_str.
*        CONCATENATE lv_count_alv_str ': Results found'  INTO lv_total SEPARATED BY space.
*        lo_value->if_salv_wd_table_settings~r_header->set_text( lv_total ).
*
*        DESCRIBE TABLE ls_search_out2 LINES lv_count.
*
*        CONCATENATE 'No. of hits found : ' lv_count INTO lv_text SEPARATED BY space.
*
*        le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = lv_text ).
*
*      ELSE.
*
**     report message
*        CALL METHOD lo_message_manager->report_error_message
*          EXPORTING
*            message_text = 'No Records Found'.
*
*        ln_search_out->invalidate( ).
*
*        DESCRIBE TABLE ls_search_out2 LINES lv_count.
*
*        CONCATENATE 'No. of hits found : ' lv_count INTO lv_text SEPARATED BY space.
*
*        le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = lv_text ).
*
*      ENDIF.
*
*
*    ELSEIF lt_search_out1 IS INITIAL.
*
**     report message
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = 'No Records Found'.
*
*      ln_search_out->invalidate( ).
*
*   "Added by Austin on 1/4/2016
*    "to reset the values when Records are not found
*    lo_value->if_salv_wd_table_settings~r_header->set_text( '0 : Results found' ).
*    "End
*
*      DESCRIBE TABLE ls_search_out2 LINES lv_count.
*
*      CONCATENATE 'No. of hits found : ' lv_count INTO lv_text SEPARATED BY space.
*
*      le_search_inp->set_attribute( EXPORTING name = 'COUNT_TEXT' value = lv_text ).
*
*    ENDIF.
*
*  ELSE.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'Please fill atleast one entry for search'.
*
*    ln_search_inp->invalidate( ).
*
*  ENDIF.

ENDMETHOD.

METHOD onactionselect .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_visible     TYPE REF TO if_wd_context_node.

  DATA ln_search_out  TYPE REF TO if_wd_context_node.
  DATA le_search_out  TYPE REF TO if_wd_context_element.

  ln_visible     = wd_context->get_child_node( name = 'VISIBLE' ).
  ln_search_out  = wd_context->get_child_node( name = 'SEARCH_OUT' ).

  le_search_out = ln_search_out->get_element( ).

  IF le_search_out IS NOT INITIAL.
    ln_visible->set_attribute(
      EXPORTING
        name = 'TABLE_TOOL'
        value = abap_true ).
  ELSE.
    ln_visible->set_attribute(
      EXPORTING
        name = 'TABLE_TOOL'
        value = abap_false ).
  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_visible     TYPE REF TO if_wd_context_node.
*
*  DATA ln_search_out  TYPE REF TO if_wd_context_node.
*  DATA le_search_out  TYPE REF TO if_wd_context_element.
*
*  ln_visible     = wd_context->get_child_node( name = 'VISIBLE' ).
*  ln_search_out  = wd_context->get_child_node( name = 'SEARCH_OUT' ).
*
*  le_search_out = ln_search_out->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*    ln_visible->set_attribute(
*      EXPORTING
*        name = 'TABLE_TOOL'
*        value = abap_true ).
*  ELSE.
*    ln_visible->set_attribute(
*      EXPORTING
*        name = 'TABLE_TOOL'
*        value = abap_false ).
*  ENDIF.

ENDMETHOD.

METHOD onactionsort .

  wd_this->table_handle->apply_sorting( ).

ENDMETHOD.

METHOD onactionvariant .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.

  DATA lo_el_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE wd_this->element_search_out.
  DATA lv_count TYPE int4.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_plnt_err TYPE string.

  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.

  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
  DATA ls_var_visi TYPE wd_this->element_var_visi.

  DATA lo_nd_var_matnr TYPE REF TO if_wd_context_node.
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA lv_string TYPE string.
  DATA l_text           TYPE        string_table.
  DATA l_api            TYPE REF TO if_wd_view_controller.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).

  lo_nd_var_matnr = wd_context->get_child_node( name = wd_this->wdctx_var_matnr ).
  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).

  lo_el_var_visi = lo_nd_var_visi->get_element( ).

  lo_el_search_out = lo_nd_search_out->get_lead_selection( ).

  IF lo_el_search_out IS NOT INITIAL.

    lo_el_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_search_out-matnr
      IMPORTING
        output = ls_search_out-matnr.


    "Check weather Multiple BOM exists in source material.
    CLEAR: lv_plnt_err,lv_count.
    SELECT COUNT(*)
      FROM mast
      INTO lv_count
      WHERE matnr = ls_search_out-matnr
      AND werks = ls_search_out-werks.

    IF lv_count GT 1.

      CONCATENATE 'Multi-level BOM already exists for material' ls_search_out-matnr
      INTO lv_plnt_err SEPARATED BY space.
      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = lv_plnt_err.
      EXIT.
    ENDIF.

    ls_var_visi-varient = abap_true.
    ls_var_visi-visi_create = abap_false.

    lo_el_var_visi->set_static_attributes(
       static_attributes = ls_var_visi ).

    lo_nd_var_matnr->set_attribute( EXPORTING name = 'MATNR' value = ls_search_out-matnr ).

    lo_el_mast = lo_nd_mast->get_element( ).
    lo_el_mast->set_attribute( EXPORTING name = 'WERKS' value = ls_search_out-werks ).

    l_cmp_api = wd_comp_controller->wd_get_api( ).
    l_window_manager = l_cmp_api->get_window_manager( ).

    lv_string = 'This will create a variant BOM'.
    INSERT lv_string INTO TABLE l_text.

    INSERT `Do you want to continue ?` INTO TABLE l_text.

    l_popup = l_window_manager->create_popup_to_confirm(
    text = l_text button_kind = if_wd_window=>co_buttons_yesno
    message_type = if_wd_window=>co_msg_type_question
    window_title = 'Variant BOM:  Confirmation'
    window_position = if_wd_window=>co_center ).


    l_api = wd_this->wd_get_api( ).
    l_popup->subscribe_to_button_event(
    button = if_wd_window=>co_button_yes
    action_name = 'YES_VARIANT'
    action_view = l_api
    is_default_button = abap_true ).


    l_popup->subscribe_to_button_event(
    button = if_wd_window=>co_button_no
    action_name = 'NO'
    action_view = l_api
    is_default_button = abap_false ).

    l_popup->open( ).
  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA lo_nd_search_out TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE wd_this->element_search_out.
*  DATA lv_count TYPE int4.
*
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  DATA lv_plnt_err TYPE string.
*
*  DATA lo_nd_var_visi TYPE REF TO if_wd_context_node.
*
*  DATA lo_el_var_visi TYPE REF TO if_wd_context_element.
*  DATA ls_var_visi TYPE wd_this->element_var_visi.
*
*  DATA lo_nd_var_matnr TYPE REF TO if_wd_context_node.
*  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
*  DATA lo_el_mast TYPE REF TO if_wd_context_element.
*
*  DATA l_cmp_api        TYPE REF TO if_wd_component.
*  DATA l_window_manager TYPE REF TO if_wd_window_manager.
*  DATA l_popup          TYPE REF TO if_wd_window.
*  DATA lv_string TYPE string.
*  DATA l_text           TYPE        string_table.
*  DATA l_api            TYPE REF TO if_wd_view_controller.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*  lo_nd_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*
*  lo_nd_var_matnr = wd_context->get_child_node( name = wd_this->wdctx_var_matnr ).
*  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*
*  lo_nd_var_visi = wd_context->get_child_node( name = wd_this->wdctx_var_visi ).
*
*  lo_el_var_visi = lo_nd_var_visi->get_element( ).
*
*  lo_el_search_out = lo_nd_search_out->get_lead_selection( ).
*
*  IF lo_el_search_out IS NOT INITIAL.
*
*    lo_el_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input         = ls_search_out-matnr
*     IMPORTING
*       OUTPUT        = ls_search_out-matnr.
*
*
*    "Check weather Multiple BOM exists in source material.
*    CLEAR: lv_plnt_err,lv_count.
*    SELECT COUNT(*)
*      FROM mast
*      INTO lv_count
*      WHERE matnr = ls_search_out-matnr
*      AND werks = ls_search_out-werks.
*
*    IF lv_count GT 1.
*
*      CONCATENATE 'Multi-level BOM already exists for material' ls_search_out-matnr
*      INTO lv_plnt_err SEPARATED BY space.
*      CALL METHOD lo_message_manager->report_error_message
*        EXPORTING
*          message_text = lv_plnt_err.
*      EXIT.
*    ENDIF.
*
*    ls_var_visi-varient = abap_true.
*    ls_var_visi-visi_create = abap_false.
*
*    lo_el_var_visi->set_static_attributes(
*       static_attributes = ls_var_visi ).
*
*    lo_nd_var_matnr->set_attribute( EXPORTING name = 'MATNR' value = ls_search_out-matnr ).
*
*    lo_el_mast = lo_nd_mast->get_element( ).
*    lo_el_mast->set_attribute( EXPORTING name = 'WERKS' value = ls_search_out-werks ).
*
*    l_cmp_api = wd_comp_controller->wd_get_api( ).
*    l_window_manager = l_cmp_api->get_window_manager( ).
*
*    lv_string = 'This will create a variant BOM'.
*    INSERT lv_string INTO TABLE l_text.
*
*    INSERT `Do you want to continue ?` INTO TABLE l_text.
*
*    l_popup = l_window_manager->create_popup_to_confirm(
*    text = l_text button_kind = if_wd_window=>co_buttons_yesno
*    message_type = if_wd_window=>co_msg_type_question
*    window_title = 'Variant BOM:  Confirmation'
*    window_position = if_wd_window=>co_center ).
*
*
*    l_api = wd_this->wd_get_api( ).
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_yes
*    action_name = 'YES_VARIANT'
*    action_view = l_api
*    is_default_button = abap_true ).
*
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_no
*    action_name = 'NO'
*    action_view = l_api
*    is_default_button = abap_false ).
*
*    l_popup->open( ).
*  ENDIF.


ENDMETHOD.

METHOD onactionwhere_used .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_stpo_alv TYPE REF TO if_wd_context_node.
  DATA le_stpo_alv TYPE REF TO if_wd_context_element.
  DATA ls_stpo_alv TYPE        wd_this->element_stpov_alv.
  DATA lt_stpo_alv TYPE        wd_this->elements_stpov_alv.

  ln_stpo_alv = wd_context->get_child_node( name = wd_this->wdctx_stpov_alv ).
  le_stpo_alv = ln_stpo_alv->get_element( ).

  DATA ln_mast  TYPE REF TO if_wd_context_node.
  DATA le_mast  TYPE REF TO if_wd_context_element.
  DATA ls_mast1 TYPE        mast.
  DATA ls_mast  TYPE        wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.
  DATA lt_search_out TYPE        wd_this->elements_search_out.

  ln_search_out = wd_context->get_child_node( name = 'SEARCH_OUT' ).
  le_search_out = ln_search_out->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    IF ls_search_out IS NOT INITIAL.

      DATA lv_datub TYPE datub.
      DATA lv_datuv TYPE datuv.

      DATA lt_wultb TYPE TABLE OF stpov.
      DATA ls_wultb TYPE stpov.
      DATA lt_equicat TYPE TABLE OF cscequi.
      DATA lt_kndcat TYPE TABLE OF cscknd.
      DATA lt_matcat TYPE TABLE OF cscmat.
      DATA lt_stdcat TYPE TABLE OF cscstd.
      DATA lt_tplcat TYPE TABLE OF csctpl.

      lv_datub = sy-datum.
      lv_datuv = sy-datum.
      DATA lv_matnr TYPE matnr.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_search_out-matnr
        IMPORTING
          output = lv_matnr.

      CALL FUNCTION 'CS_WHERE_USED_MAT'
        EXPORTING
          datub                      = lv_datub
          datuv                      = lv_datuv
*         matnr                      = ls_search_out-matnr
          matnr                      = lv_matnr
*         POSTP                      = ' '
*         RETCODE_ONLY               = ' '
*         STLAN                      = ' '
          werks                      = ls_search_out-werks
*         MCLMT                      = ' '
*         MNSTL                      = ' '
*         MXSTL                      = ' '
*         STLTP                      = ' '
*         NEWSI                      = ' '
*     IMPORTING
*         TOPMAT                     =
        TABLES
          wultb                      = lt_wultb
          equicat                    = lt_equicat
          kndcat                     = lt_kndcat
          matcat                     = lt_matcat
          stdcat                     = lt_stdcat
          tplcat                     = lt_tplcat
*         PRJCAT                     =
        EXCEPTIONS
          call_invalid               = 1
          material_not_found         = 2
          no_where_used_rec_found    = 3
          no_where_used_rec_selected = 4
          no_where_used_rec_valid    = 5
          OTHERS                     = 6.

      IF sy-subrc <> 0.
* Implement suitable error handling here
      ENDIF.

      IF lt_wultb IS NOT INITIAL.

        LOOP AT  lt_wultb INTO ls_wultb.

          MOVE ls_wultb-level TO ls_stpo_alv-level.
          MOVE ls_wultb-stlan TO ls_stpo_alv-stlan.
          MOVE ls_wultb-werks TO ls_stpo_alv-werks.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
            EXPORTING
              input  = ls_wultb-matnr
            IMPORTING
              output = ls_wultb-matnr.

          MOVE ls_wultb-matnr TO ls_stpo_alv-dobjt.
          MOVE ls_wultb-vwalt TO ls_stpo_alv-dstal.
          MOVE ls_wultb-posnr TO ls_stpo_alv-dposn.
          MOVE ls_wultb-menge TO ls_stpo_alv-dimng.
          MOVE ls_wultb-meins TO ls_stpo_alv-meopo.
          MOVE ls_wultb-bmeng TO ls_stpo_alv-drmng.
          MOVE ls_wultb-bmein TO ls_stpo_alv-bmein.

          APPEND ls_stpo_alv TO lt_stpo_alv.

        ENDLOOP.
      ENDIF.
    ENDIF.

    IF lt_stpo_alv IS NOT INITIAL.

*    SORT lt_stpo_alv ASCENDING BY matnr vwalt.
*    DELETE ADJACENT DUPLICATES FROM lt_stpo_alv COMPARING matnr vwalt.

      ln_stpo_alv->bind_table( lt_stpo_alv ).

    ENDIF.

    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
    DATA lo_api_component  TYPE REF TO if_wd_component.
    DATA lo_window         TYPE REF TO if_wd_window.

    lo_api_component  = wd_comp_controller->wd_get_api( ).
    lo_window_manager = lo_api_component->get_window_manager( ).
    lo_window         = lo_window_manager->create_window(
                       window_name            = 'W_WHERE_USED'
*                    title                  =
*                    close_in_any_case      = abap_true
                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
*                       close_button           = abap_false
                       close_button           = abap_true
                       button_kind            = if_wd_window=>co_buttons_ok
                       message_type           = if_wd_window=>co_msg_type_none
                       default_button         = if_wd_window=>co_button_ok
                       ).

    lo_window->open( ).
  ELSE.

*   get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

*   report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No Record Selected'.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA ln_stpo_alv TYPE REF TO if_wd_context_node.
*  DATA le_stpo_alv TYPE REF TO if_wd_context_element.
*  DATA ls_stpo_alv TYPE        wd_this->element_stpov_alv.
*  DATA lt_stpo_alv TYPE        wd_this->elements_stpov_alv.
*
*  ln_stpo_alv = wd_context->get_child_node( name = wd_this->wdctx_stpov_alv ).
*  le_stpo_alv = ln_stpo_alv->get_element( ).
*
*  DATA ln_mast  TYPE REF TO if_wd_context_node.
*  DATA le_mast  TYPE REF TO if_wd_context_element.
*  DATA ls_mast1 TYPE        mast.
*  DATA ls_mast  TYPE        wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*  DATA lt_search_out TYPE        wd_this->elements_search_out.
*
*  ln_search_out = wd_context->get_child_node( name = 'SEARCH_OUT' ).
*  le_search_out = ln_search_out->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    IF ls_search_out IS NOT INITIAL.
*
*      DATA lv_datub TYPE datub.
*      DATA lv_datuv TYPE datuv.
*
*      DATA lt_wultb TYPE TABLE OF stpov.
*      DATA ls_wultb TYPE stpov.
*      DATA lt_equicat TYPE TABLE OF cscequi.
*      DATA lt_kndcat TYPE TABLE OF cscknd.
*      DATA lt_matcat TYPE TABLE OF cscmat.
*      DATA lt_stdcat TYPE TABLE OF cscstd.
*      DATA lt_tplcat TYPE TABLE OF csctpl.
*
*      lv_datub = sy-datum.
*      lv_datuv = sy-datum.
*      DATA lv_matnr TYPE matnr.
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*        EXPORTING
*          input         = ls_search_out-matnr
*       IMPORTING
*         OUTPUT        = lv_matnr
*                .
*
*      CALL FUNCTION 'CS_WHERE_USED_MAT'
*        EXPORTING
*          datub                            = lv_datub
*          datuv                            = lv_datuv
**          matnr                            = ls_search_out-matnr
*          matnr                            = lv_matnr
**       POSTP                            = ' '
**       RETCODE_ONLY                     = ' '
**       STLAN                            = ' '
*          werks                            = ls_search_out-werks
**       MCLMT                            = ' '
**       MNSTL                            = ' '
**       MXSTL                            = ' '
**       STLTP                            = ' '
**       NEWSI                            = ' '
**     IMPORTING
**       TOPMAT                           =
*        TABLES
*          wultb                            = lt_wultb
*          equicat                          = lt_equicat
*          kndcat                           = lt_kndcat
*          matcat                           = lt_matcat
*          stdcat                           = lt_stdcat
*          tplcat                           = lt_tplcat
**       PRJCAT                           =
*       EXCEPTIONS
*         call_invalid                     = 1
*         material_not_found               = 2
*         no_where_used_rec_found          = 3
*         no_where_used_rec_selected       = 4
*         no_where_used_rec_valid          = 5
*         OTHERS                           = 6.
*
*      IF sy-subrc <> 0.
** Implement suitable error handling here
*      ENDIF.
*
*      IF lt_wultb IS NOT INITIAL.
*
*        LOOP AT  lt_wultb INTO ls_wultb.
*
*          MOVE ls_wultb-level TO ls_stpo_alv-level.
*          MOVE ls_wultb-stlan TO ls_stpo_alv-stlan.
*          MOVE ls_wultb-werks TO ls_stpo_alv-werks.
*
*          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*            EXPORTING
*              input  = ls_wultb-matnr
*            IMPORTING
*              output = ls_wultb-matnr.
*
*          MOVE ls_wultb-matnr TO ls_stpo_alv-dobjt.
*          MOVE ls_wultb-vwalt TO ls_stpo_alv-dstal.
*          MOVE ls_wultb-posnr TO ls_stpo_alv-dposn.
*          MOVE ls_wultb-menge TO ls_stpo_alv-dimng.
*          MOVE ls_wultb-meins TO ls_stpo_alv-meopo.
*          MOVE ls_wultb-bmeng TO ls_stpo_alv-drmng.
*          MOVE ls_wultb-bmein TO ls_stpo_alv-bmein.
*
*          APPEND ls_stpo_alv TO lt_stpo_alv.
*
*        ENDLOOP.
*      ENDIF.
*    ENDIF.
*
*    IF lt_stpo_alv IS NOT INITIAL.
*
**    SORT lt_stpo_alv ASCENDING BY matnr vwalt.
**    DELETE ADJACENT DUPLICATES FROM lt_stpo_alv COMPARING matnr vwalt.
*
*      ln_stpo_alv->bind_table( lt_stpo_alv ).
*
*    ENDIF.
*
*    DATA lo_window_manager TYPE REF TO if_wd_window_manager.
*    DATA lo_api_component  TYPE REF TO if_wd_component.
*    DATA lo_window         TYPE REF TO if_wd_window.
*
*    lo_api_component  = wd_comp_controller->wd_get_api( ).
*    lo_window_manager = lo_api_component->get_window_manager( ).
*    lo_window         = lo_window_manager->create_window(
*                       window_name            = 'W_WHERE_USED'
**                    title                  =
**                    close_in_any_case      = abap_true
*                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
**                       close_button           = abap_false
*                       close_button           = abap_true
*                       button_kind            = if_wd_window=>co_buttons_ok
*                       message_type           = if_wd_window=>co_msg_type_none
*                       default_button         = if_wd_window=>co_button_ok
*                       ).
*
*    lo_window->open( ).
*  ELSE.
*
**   get message manager
*    DATA lo_api_controller     TYPE REF TO if_wd_controller.
*    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*    lo_api_controller ?= wd_this->wd_get_api( ).
*
*    CALL METHOD lo_api_controller->get_message_manager
*      RECEIVING
*        message_manager = lo_message_manager.
*
**   report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Record Selected'.
*
*  ENDIF.
ENDMETHOD.

method ONACTIONYES .
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.


  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).
wd_comp_controller->gv_copy_b = 'X'.
CLEAR : wd_comp_controller->gv_copy_mat,
        wd_comp_controller->gv_copy_werks,
        wd_comp_controller->gv_copy_stlan.

MOVE ls_mast-matnr TO wd_comp_controller->gv_copy_mat.
MOVE ls_mast-werks TO wd_comp_controller->gv_copy_werks.
MOVE ls_mast-stlan TO wd_comp_controller->gv_copy_stlan.
wd_this->fire_out_main_plg( ).
endmethod.

METHOD onactionyes_change .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  TYPES: BEGIN OF ty_makt,
           matnr TYPE matnr,
           maktx TYPE maktx,
         END OF ty_makt.

  DATA: lt_makt TYPE TABLE OF ty_makt,
        ls_makt TYPE ty_makt.

  DATA lo_nd_app_id TYPE REF TO if_wd_context_node.
  DATA lo_el_app_id TYPE REF TO if_wd_context_element.
  DATA ls_app_id TYPE wd_this->element_app_id.

  lo_nd_app_id = wd_context->get_child_node( name = wd_this->wdctx_app_id ).

  lo_el_app_id = lo_nd_app_id->get_element( ).

  DATA ln_stpo        TYPE REF TO   if_wd_context_node.
  DATA le_stpo        TYPE REF TO   if_wd_context_element.
  DATA ls_stpo        TYPE          wd_this->element_stpo.

  "Added by Abhi on 20/Oct/15
  FIELD-SYMBOLS  <fs_stpo>  TYPE  wd_this->element_stpo.
  "End

  DATA lt_stpo        TYPE          wd_this->elements_stpo.

  DATA ln_stko        TYPE REF TO   if_wd_context_node.
  DATA le_stko        TYPE REF TO   if_wd_context_element.
  DATA ls_stko        TYPE          wd_this->element_stko.
  DATA lt_stko        TYPE          wd_this->elements_stko.

  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
  DATA le_stpu        TYPE REF TO   if_wd_context_element.
  DATA ls_stpu        TYPE          wd_this->element_stpu.
  DATA lt_stpu        TYPE          wd_this->elements_stpu.

  DATA ln_search_out  TYPE REF TO   if_wd_context_node.
  DATA le_search_out  TYPE REF TO   if_wd_context_element.
  DATA ls_search_out  TYPE          wd_this->element_search_out.

  DATA ln_mast        TYPE REF TO   if_wd_context_node.
  DATA le_mast        TYPE REF TO   if_wd_context_element.
  DATA ls_mast        TYPE          mast.
  DATA ls_mast1       TYPE          wd_this->element_mast.

  DATA lt_stpo2       TYPE TABLE OF stpo.
  DATA ls_stpo2       TYPE          stpo.

  DATA lt_stpo1 TYPE TABLE OF stpo_api02. " bom_item_api01.
  DATA ls_stpo1 TYPE          stpo_api02. "bom_item_api01.

  DATA lt_stko1       TYPE TABLE OF stko_api02.
  DATA ls_stko1       TYPE          stko_api02.

  DATA ls_stpu1       TYPE          stpu_api01.
  DATA lt_stpu1       TYPE TABLE OF stpu_api01.

  DATA thead          TYPE          thead.
  DATA lt_lines       TYPE TABLE OF tline.

  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.

  DATA lv_stlkn       TYPE          stlkn.

  DATA lv_tabix       TYPE sy-tabix.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.


  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).

  le_search_out = ln_search_out->get_element( ).
  le_mast = ln_mast->get_element( ).

  ln_search_out->get_static_attributes(
    IMPORTING
      static_attributes = ls_search_out ).

  "Added by Abhi on 12/oct/15.
  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = ls_search_out-matnr
    IMPORTING
      output = ls_search_out-matnr.
  "End.

  IF le_search_out IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No records has been selected'.

  ELSE.





    MOVE-CORRESPONDING ls_search_out TO ls_mast1.

    AUTHORITY-CHECK OBJECT 'ZMDM_B1'
        ID 'ACTVT' FIELD '01'
        ID 'WERKS' FIELD ls_mast1-werks.
    IF sy-subrc IS INITIAL.
* Implement a suitable exception handling here

*    IF ls_mast1-werks IS NOT INITIAL.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_mast1-stlnr
        IMPORTING
          output = ls_mast1-stlnr.

      SELECT SINGLE *
        FROM mast
        INTO ls_mast
       WHERE matnr = ls_mast1-matnr
         AND stlan = ls_mast1-stlan
         AND stlnr = ls_mast1-stlnr
         AND stlal = ls_mast1-stlal
         AND werks = ls_mast1-werks.

      CALL FUNCTION 'CSAP_MAT_BOM_READ'
        EXPORTING
          material    = ls_mast1-matnr
          plant       = ls_mast1-werks
          bom_usage   = ls_mast1-stlan
          alternative = ls_mast1-stlal
        TABLES
          t_stpo      = lt_stpo1
          t_stko      = lt_stko1
          t_stpu      = lt_stpu1
        EXCEPTIONS
          error       = 1
          OTHERS      = 2.
      IF sy-subrc <> 0.

      ENDIF.
      "End.

      thead-tdobject  = 'BOM'.
      thead-tdid      = 'MZU'.
      thead-tdspras   = 'E'.

      CONCATENATE sy-mandt
                  'M'
                  ls_mast1-stlnr
        INTO thead-tdname.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_mast1-stlnr
        IMPORTING
          output = ls_mast1-stlnr.

      CLEAR ls_stko.
      CLEAR ls_stko1.

      LOOP AT lt_stko1 INTO ls_stko1.

        MOVE-CORRESPONDING ls_stko1 TO ls_stko.
        REPLACE ALL OCCURRENCES OF ',' IN ls_stko1-base_quan WITH space.
        CONDENSE ls_stko1-base_quan.
        MOVE ls_stko1-base_quan   TO ls_stko-bmeng.
        MOVE ls_stko1-base_unit   TO ls_stko-bmein.
        MOVE ls_stko1-bom_status  TO ls_stko-stlst.
        MOVE ls_stko1-alt_text    TO ls_stko-stktx.
        MOVE ls_stko1-laboratory  TO ls_stko-labor.
        MOVE ls_stko1-delete_ind  TO ls_stko-lkenz.
        MOVE ls_stko1-bom_text    TO ls_stko-ztext.
        MOVE ls_stko1-auth_group  TO ls_stko-stlbe.
        MOVE ls_stko1-cad_ind     TO ls_stko-cadkz.
        MOVE ls_stko1-id_guid     TO ls_stko-guidx.
        MOVE ls_stko1-bom_no      TO ls_stko-stlnr.
        MOVE ls_stko1-ale_ind     TO ls_stko-alekz.
        MOVE ls_stko1-created_on  TO ls_stko-andat.
        MOVE ls_stko1-created_by  TO ls_stko-annam.
        MOVE ls_stko1-changed_on  TO ls_stko-aedat.
        MOVE ls_stko1-changed_by  TO ls_stko-aenam.
        MOVE ls_stko1-valid_from  TO ls_stko-datuv.
        MOVE ls_stko1-bom_group   TO ls_mast1-exstl. "added by vishali

        APPEND ls_stko TO lt_stko.
        CLEAR ls_stko.
        CLEAR ls_stko1.
      ENDLOOP.

      APPEND LINES OF lt_stko TO wd_comp_controller->gt_stko.

***      SELECT *
***        FROM stko
***        INTO CORRESPONDING FIELDS OF TABLE lt_stko
***        WHERE stlnr = ls_mast1-stlnr
***        AND stlal = ls_mast1-stlal
***        AND stlty = 'M'
***        AND lkenz NE 'X'.

***      SELECT *
***        FROM stpo
***        INTO CORRESPONDING FIELDS OF TABLE lt_stpo
***        WHERE stlnr = ls_mast1-stlnr
***        AND stlty = 'M'
***        AND lkenz NE 'X'
***        AND stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = ls_mast1-stlnr
***                        AND stlal = ls_mast1-stlal
***                        AND lkenz NE 'X' ).

      CLEAR ls_stpo.
      CLEAR ls_stpo1.

      LOOP AT lt_stpo1 INTO ls_stpo1.

        MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
        MOVE ls_stpo1-item_categ  TO ls_stpo-postp.
        MOVE ls_stpo1-item_no     TO ls_stpo-posnr.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = ls_stpo1-component
          IMPORTING
            output = ls_stpo1-component.

        MOVE ls_stpo1-component   TO ls_stpo-idnrk.
*        changed by vishali on 29/12/2017

        CALL FUNCTION 'MOVE_CHAR_TO_NUM'
          EXPORTING
            chr             = ls_stpo1-comp_qty
          IMPORTING
            num             = ls_stpo-menge
          EXCEPTIONS
            convt_no_number = 1
            convt_overflow  = 2
            OTHERS          = 3.
*        MOVE ls_stpo1-comp_qty    TO ls_stpo-menge.          "Commented by Mahendra on 17.07.2017
        MOVE ls_stpo1-comp_unit   TO ls_stpo-meins.
        MOVE ls_stpo1-fixed_qty   TO ls_stpo-fmeng.
        MOVE ls_stpo1-item_text1  TO ls_stpo-potx1.
        MOVE ls_stpo1-item_text2  TO ls_stpo-potx2.
        MOVE ls_stpo1-sortstring  TO ls_stpo-sortf.
        MOVE ls_stpo1-rel_cost    TO ls_stpo-sanka.
        MOVE ls_stpo1-rel_engin   TO ls_stpo-sanko.
        MOVE ls_stpo1-rel_pmaint  TO ls_stpo-sanin.
        MOVE ls_stpo1-rel_prod    TO ls_stpo-sanfe.
        MOVE ls_stpo1-rel_sales   TO ls_stpo-rvrel.
        MOVE ls_stpo1-spare_part  TO ls_stpo-erskz.
        MOVE ls_stpo1-mat_provis  TO ls_stpo-beikz.
        MOVE ls_stpo1-bulk_mat    TO ls_stpo-schgt.
        MOVE ls_stpo1-rec_allowd  TO ls_stpo-rekrs.
        MOVE ls_stpo1-comp_scrap  TO ls_stpo-ausch.
*        MOVE ls_stpo1-op_scrap    TO ls_stpo-avoau.
        MOVE ls_stpo1-op_net_ind  TO ls_stpo-netau.
        MOVE ls_stpo1-distr_key   TO ls_stpo-verti.
        MOVE ls_stpo1-expl_type   TO ls_stpo-dspst.
        MOVE ls_stpo1-spproctype  TO ls_stpo-itsob.
        MOVE ls_stpo1-supplyarea  TO ls_stpo-prvbe.
        MOVE ls_stpo1-issue_loc   TO ls_stpo-lgort.
        MOVE ls_stpo1-lead_time   TO ls_stpo-nlfzt.
        MOVE ls_stpo1-op_lead_tm  TO ls_stpo-nlfzv.
        MOVE ls_stpo1-op_lt_unit  TO ls_stpo-nlfmv.
        MOVE ls_stpo1-co_product  TO ls_stpo-kzkup.
        MOVE ls_stpo1-discon_grp  TO ls_stpo-nfeag.
        MOVE ls_stpo1-follow_grp  TO ls_stpo-nfgrp.
        MOVE ls_stpo1-ai_group    TO ls_stpo-alpgr.
        MOVE ls_stpo1-ai_strateg  TO ls_stpo-alpst.
        MOVE ls_stpo1-ai_prio     TO ls_stpo-alprf.
        MOVE ls_stpo1-usage_prob  TO ls_stpo-ewahr.
        MOVE ls_stpo1-refpoint    TO ls_stpo-rfpnt.
        MOVE ls_stpo1-pm_assmbly  TO ls_stpo-stkkz.
        MOVE ls_stpo1-cost_elem   TO ls_stpo-sakto.
        MOVE ls_stpo1-deliv_time  TO ls_stpo-lifzt.
        MOVE ls_stpo1-grp_time    TO ls_stpo-webaz.
        MOVE ls_stpo1-mat_group   TO ls_stpo-matkl.
*        MOVE ls_stpo1-price       TO ls_stpo-preis.      "Commented by Mahendra on 14.07.2017
        MOVE ls_stpo1-price_unit  TO ls_stpo-peinh.
        MOVE ls_stpo1-currency    TO ls_stpo-waers.
        MOVE ls_stpo1-purch_grp   TO ls_stpo-ekgrp.
        MOVE ls_stpo1-purch_org   TO ls_stpo-ekorg.
        MOVE ls_stpo1-vendor      TO ls_stpo-lifnr.
        MOVE ls_stpo1-vsi_no      TO ls_stpo-roanz.
        MOVE ls_stpo1-vsi_qty     TO ls_stpo-romen.
*        MOVE ls_stpo1-vsi_size1   TO ls_stpo-roms1.     "Commented by Mahendra on 14.07.2017
*        MOVE ls_stpo1-vsi_size2   TO ls_stpo-roms2.
*        MOVE ls_stpo1-vsi_size3   TO ls_stpo-roms3.
        MOVE ls_stpo1-vsi_szunit  TO ls_stpo-romei.
        MOVE ls_stpo1-vsi_formul  TO ls_stpo-rform.
        MOVE ls_stpo1-document    TO ls_stpo-doknr.
        MOVE ls_stpo1-doc_type    TO ls_stpo-dokar.
        MOVE ls_stpo1-doc_part    TO ls_stpo-doktl.
        MOVE ls_stpo1-doc_vers    TO ls_stpo-dokvr.
        MOVE ls_stpo1-class       TO ls_stpo-class.
        MOVE ls_stpo1-class_type  TO ls_stpo-klart.
        MOVE ls_stpo1-res_itm_ct  TO ls_stpo-potpr.
        MOVE ls_stpo1-sel_cond    TO ls_stpo-kzclb.
        MOVE ls_stpo1-reqd_comp   TO ls_stpo-clobk.
        MOVE ls_stpo1-mult_selec  TO ls_stpo-clmul.
        MOVE ls_stpo1-rel_hlconf  TO ls_stpo-sanvs.
        MOVE ls_stpo1-cad_ind     TO ls_stpo-cadpo.
        MOVE ls_stpo1-itm_ident   TO ls_stpo-itmid.
        MOVE ls_stpo1-item_guid   TO ls_stpo-guid.

        CALL FUNCTION 'CONVERT_DATE_TO_INTERNAL'
          EXPORTING
            date_external            = ls_stpo1-valid_from
          IMPORTING
            date_internal            = ls_stpo1-valid_from
          EXCEPTIONS
            date_external_is_invalid = 1
            OTHERS                   = 2.

        MOVE ls_stpo1-valid_from  TO ls_stpo-datuv.
        MOVE ls_stpo1-change_no   TO ls_stpo-aennr.
        MOVE ls_stpo1-identifier  TO ls_stpo-ident.
        MOVE ls_stpo1-bom_no      TO ls_stpo-stlnr.
        MOVE ls_stpo1-item_node   TO ls_stpo-stlkn.
        MOVE ls_stpo1-item_count  TO ls_stpo-stpoz.
        MOVE ls_stpo1-recursive   TO ls_stpo-rekri.
        MOVE ls_stpo1-dep_link    TO ls_stpo-knobj.
        MOVE ls_stpo1-ale_ind     TO ls_stpo-alekz.

        CALL FUNCTION 'CONVERT_DATE_TO_INTERNAL'
          EXPORTING
            date_external            = ls_stpo1-valid_to
          IMPORTING
            date_internal            = ls_stpo1-valid_to
          EXCEPTIONS
            date_external_is_invalid = 1
            OTHERS                   = 2.

        CALL FUNCTION 'CONVERT_DATE_TO_INTERNAL'
          EXPORTING
            date_external            = ls_stpo1-created_on
          IMPORTING
            date_internal            = ls_stpo1-created_on
          EXCEPTIONS
            date_external_is_invalid = 1
            OTHERS                   = 2.
        CALL FUNCTION 'CONVERT_DATE_TO_INTERNAL'
          EXPORTING
            date_external            = ls_stpo1-changed_on
          IMPORTING
            date_internal            = ls_stpo1-changed_on
          EXCEPTIONS
            date_external_is_invalid = 1
            OTHERS                   = 2.

        MOVE ls_stpo1-valid_to    TO ls_stpo-datub.
        MOVE ls_stpo1-chg_no_to   TO ls_stpo-aenra.
        MOVE ls_stpo1-created_on  TO ls_stpo-andat.
        MOVE ls_stpo1-created_by  TO ls_stpo-annam.
        MOVE ls_stpo1-changed_on  TO ls_stpo-aedat.
        MOVE ls_stpo1-changed_by  TO ls_stpo-aenam.
        MOVE ls_stpo1-fldelete    TO ls_stpo-lkenz.

        APPEND ls_stpo TO lt_stpo.
        CLEAR ls_stpo.
        CLEAR ls_stpo1.
      ENDLOOP.

      IF  lt_stpo IS NOT INITIAL.  "IF sy-subrc EQ 0 AND
        SELECT matnr maktx
          FROM makt
          INTO TABLE lt_makt
          FOR ALL ENTRIES IN lt_stpo
          WHERE matnr = lt_stpo-idnrk
          AND spras = sy-langu.
        IF sy-subrc EQ 0.
          LOOP AT lt_stpo ASSIGNING <fs_stpo>.
            READ TABLE lt_makt INTO ls_makt
            WITH KEY matnr = <fs_stpo>-idnrk.
            IF sy-subrc EQ 0.
              <fs_stpo>-ktext = ls_makt-maktx.
            ENDIF.
            <fs_stpo>-datub = '99991231'.

          ENDLOOP.
        ENDIF.

        CLEAR ls_stpu.
        CLEAR ls_stpu1.

        LOOP AT lt_stpu1 INTO ls_stpu1.

          MOVE-CORRESPONDING ls_stpu1 TO ls_stpu.

          APPEND ls_stpu TO lt_stpu.
          CLEAR ls_stpu.
          CLEAR ls_stpu1.
        ENDLOOP.

***        SELECT * FROM
***          stpu
***          INTO CORRESPONDING FIELDS OF TABLE
***          lt_st_stpu WHERE stlnr = ls_mast1-stlnr
***          AND stlty = 'M'
***          AND stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = ls_mast1-stlnr
***                        AND stlal = ls_mast1-stlal
***                        AND lkenz NE 'X' ).

      ENDIF.

      DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
      lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).


      lo_interfacecontroller->get_stpu( lt_st_stpu ).

      ln_mast->bind_structure( ls_mast1 ).
      MOVE-CORRESPONDING ls_mast1 TO wd_comp_controller->gs_mast.


      IF lt_stpo IS NOT INITIAL.
        "Added on 23/Nov/15
        LOOP AT lt_stpo ASSIGNING <fs_stpo>.
          CASE <fs_stpo>-postp.
            WHEN 'T'.
              MOVE <fs_stpo>-potx1 TO <fs_stpo>-ktext.
          ENDCASE.
        ENDLOOP.
        "End
        SORT lt_stpo BY posnr.
        ln_stpo->bind_table( lt_stpo ).

        APPEND LINES OF lt_stpo TO wd_comp_controller->gt_stpo.

      ENDIF.

*      IF ls_stko IS NOT INITIAL.
*
*        ln_stko->bind_structure( ls_stko ).
*
*      ENDIF.

      IF lt_stko IS NOT INITIAL.  "added by vishali
        ln_stko->bind_table( lt_stko ).
      ENDIF.


      wd_comp_controller->gv_appid = 'BX'.
      ls_app_id-app_id = 'BX'.

      lo_el_app_id->set_static_attributes(
         static_attributes = ls_app_id ).

      wd_this->fire_change_plg( ).
    ELSE.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = 'You are not authorized.'.

    ENDIF.

  ENDIF.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  "Added by Abhi on 20/Oct/15
*  TYPES: BEGIN OF ty_makt,
*    matnr TYPE matnr,
*    maktx TYPE maktx,
*    END OF ty_makt.
*
*  DATA: lt_makt TYPE TABLE OF ty_makt,
*        ls_makt TYPE ty_makt.
*  "End.
*
*  DATA ln_stpo        TYPE REF TO   if_wd_context_node.
*  DATA le_stpo        TYPE REF TO   if_wd_context_element.
*  DATA ls_stpo        TYPE          wd_this->element_stpo.
*
*  "Added by Abhi on 20/Oct/15
*  FIELD-SYMBOLS  <fs_stpo>  TYPE  wd_this->element_stpo.
*  "End
*
*  DATA lt_stpo        TYPE          wd_this->elements_stpo.
*
*  DATA ln_stko        TYPE REF TO   if_wd_context_node.
*  DATA le_stko        TYPE REF TO   if_wd_context_element.
*  DATA ls_stko        TYPE          wd_this->element_stko.
*  DATA lt_stko        TYPE          wd_this->elements_stko.
*
*  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
*  DATA le_stpu        TYPE REF TO   if_wd_context_element.
*  DATA ls_stpu        TYPE          wd_this->element_stpu.
*  DATA lt_stpu        TYPE          wd_this->elements_stpu.
*
*  DATA ln_search_out  TYPE REF TO   if_wd_context_node.
*  DATA le_search_out  TYPE REF TO   if_wd_context_element.
*  DATA ls_search_out  TYPE          wd_this->element_search_out.
*
*  DATA ln_mast        TYPE REF TO   if_wd_context_node.
*  DATA le_mast        TYPE REF TO   if_wd_context_element.
*  DATA ls_mast        TYPE          mast.
*  DATA ls_mast1       TYPE          wd_this->element_mast.
*
*  DATA lt_stpo2       TYPE TABLE OF stpo.
*  DATA ls_stpo2       TYPE          stpo.
*
*  DATA lt_stpo1       TYPE TABLE OF stpo_api02." bom_item_api01.
*  DATA ls_stpo1       TYPE          stpo_api02."bom_item_api01.
*
*  DATA lt_stko1       TYPE TABLE OF stko_api02.
*  DATA ls_stko1       TYPE          stko_api02.
*
*  DATA ls_stpu1       TYPE          stpu_api01.
*  DATA lt_stpu1       TYPE TABLE OF stpu_api01.
*
*  DATA thead          TYPE          thead.
*  DATA lt_lines       TYPE TABLE OF tline.
*
*  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
*  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.
*
*  DATA lv_stlkn       TYPE          stlkn.
*
*  DATA lv_tabix       TYPE sy-tabix.
*
** get message manager
*  DATA lo_api_controller     TYPE REF TO if_wd_controller.
*  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.
*
*  lo_api_controller ?= wd_this->wd_get_api( ).
*
*  CALL METHOD lo_api_controller->get_message_manager
*    RECEIVING
*      message_manager = lo_message_manager.
*
*
*  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
*  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*
*  le_search_out = ln_search_out->get_element( ).
*  le_mast = ln_mast->get_element( ).
*
*  ln_search_out->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_search_out ).
*
*  "Added by Abhi on 12/oct/15.
*  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*    EXPORTING
*      input  = ls_search_out-matnr
*    IMPORTING
*      output = ls_search_out-matnr.
*  "End.
*
*  IF le_search_out IS INITIAL.
*
** report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No records has been selected'.
*
*  ELSE.
*
*
*    MOVE-CORRESPONDING ls_search_out TO ls_mast1.
*
**    IF ls_mast1-werks IS NOT INITIAL.
*
*    SELECT SINGLE *
*      FROM mast
*      INTO ls_mast
*     WHERE matnr = ls_mast1-matnr
*       AND stlan = ls_mast1-stlan
*       AND stlnr = ls_mast1-stlnr
*       AND stlal = ls_mast1-stlal
*       AND werks = ls_mast1-werks.
*
**    ELSE.
**
**      SELECT SINGLE *
**        FROM mast
**        INTO ls_mast
**       WHERE matnr = ls_mast1-matnr
**         AND stlan = ls_mast1-stlan
**         AND stlnr = ls_mast1-stlnr
**         AND stlal = ls_mast1-stlal.
**
**    ENDIF.
*
*    "Commented by Abhi on 20/Oct/15.
**    CALL FUNCTION 'CSAP_MAT_BOM_READ'
**      EXPORTING
**        material    = ls_mast1-matnr
**        plant       = ls_mast1-werks
**        bom_usage   = ls_mast1-stlan
**        alternative = ls_mast1-stlal
**      TABLES
**        t_stpo      = lt_stpo1
**        t_stko      = lt_stko1
**        t_stpu      = lt_stpu1
**      EXCEPTIONS
**        error       = 1
**        OTHERS      = 2.
**    IF sy-subrc <> 0.
*** Implement suitable error handling here
**    ENDIF.
*    "End.
*
*    thead-tdobject  = 'BOM'.
*    thead-tdid      = 'MZU'.
*    thead-tdspras   = 'E'.
*
*    CONCATENATE sy-mandt
*                'M'
*                ls_mast1-stlnr
*      INTO thead-tdname.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_mast1-stlnr
*      IMPORTING
*        output = ls_mast1-stlnr.
*
*    "Commented by Abhi on 20/Oct/15.
**    SELECT * FROM stpo APPENDING CORRESPONDING FIELDS OF TABLE lt_stpo2
**      FOR ALL ENTRIES IN lt_stpo1
**    WHERE stlty = 'M' AND stlnr = ls_mast1-stlnr AND
**          stlkn = lt_stpo1-item_node.
*    "End of commentes on 20/oct/15.
*
*    "Added by Abhi on 20/Oct/15.
*
*    SELECT *
*      FROM stko
*      INTO CORRESPONDING FIELDS OF TABLE lt_stko
*      WHERE stlnr = ls_mast1-stlnr
*      AND stlal = ls_mast1-stlal.
*
*    SELECT *
*      FROM stpo
*      INTO CORRESPONDING FIELDS OF TABLE lt_stpo
*      WHERE stlnr = ls_mast1-stlnr
*      AND stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = ls_mast1-stlnr
*                      AND stlal = ls_mast1-stlal ).
*
*    IF sy-subrc EQ 0 AND lt_stpo IS NOT INITIAL.
*      SELECT matnr maktx
*        FROM makt
*        INTO TABLE lt_makt
*        FOR ALL ENTRIES IN lt_stpo
*        WHERE matnr = lt_stpo-idnrk
*        AND spras = sy-langu.
*      IF sy-subrc EQ 0.
*        LOOP AT lt_stpo ASSIGNING <fs_stpo>.
*          READ TABLE lt_makt INTO ls_makt
*          WITH KEY matnr = <fs_stpo>-idnrk.
*          IF sy-subrc EQ 0.
*            <fs_stpo>-ktext = ls_makt-maktx.
*          ENDIF.
*        ENDLOOP.
*      ENDIF.
*
*      SELECT * FROM
*        stpu
*        INTO CORRESPONDING FIELDS OF TABLE
*        lt_st_stpu WHERE stlnr = ls_mast1-stlnr
*        AND stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = ls_mast1-stlnr
*                      AND stlal = ls_mast1-stlal ).
*
*    ENDIF.
*
*    "End.
*
*
*
*
*    "Commented by Abhi on 20/Oct/15.
**    LOOP AT lt_stpo1
**      INTO ls_stpo1.
**
**      MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
**      MOVE ls_stpo1-item_categ  TO ls_stpo-postp.
**      MOVE ls_stpo1-item_no     TO ls_stpo-posnr.
**      MOVE ls_stpo1-component   TO ls_stpo-idnrk.
**      MOVE ls_stpo1-comp_qty    TO ls_stpo-menge.
**      MOVE ls_stpo1-comp_unit   TO ls_stpo-meins.
**      MOVE ls_stpo1-fixed_qty   TO ls_stpo-fmeng.
**      MOVE ls_stpo1-item_text1  TO ls_stpo-potx1.
**      MOVE ls_stpo1-item_text2  TO ls_stpo-potx2.
**      MOVE ls_stpo1-sortstring  TO ls_stpo-sortf.
**      MOVE ls_stpo1-rel_cost    TO ls_stpo-sanka.
**      MOVE ls_stpo1-rel_engin   TO ls_stpo-sanko.
**      MOVE ls_stpo1-rel_pmaint  TO ls_stpo-sanin.
**      MOVE ls_stpo1-rel_prod    TO ls_stpo-sanfe.
**      MOVE ls_stpo1-rel_sales   TO ls_stpo-rvrel.
**      MOVE ls_stpo1-spare_part  TO ls_stpo-erskz.
**      MOVE ls_stpo1-mat_provis  TO ls_stpo-beikz.
**      MOVE ls_stpo1-bulk_mat    TO ls_stpo-schgt.
**      MOVE ls_stpo1-rec_allowd  TO ls_stpo-rekrs.
**      MOVE ls_stpo1-comp_scrap  TO ls_stpo-ausch.
**      MOVE ls_stpo1-op_scrap    TO ls_stpo-avoau.
**      MOVE ls_stpo1-op_net_ind  TO ls_stpo-netau.
**      MOVE ls_stpo1-distr_key   TO ls_stpo-verti.
**      MOVE ls_stpo1-expl_type   TO ls_stpo-dspst.
**      MOVE ls_stpo1-spproctype  TO ls_stpo-itsob.
**      MOVE ls_stpo1-supplyarea  TO ls_stpo-prvbe.
**      MOVE ls_stpo1-issue_loc   TO ls_stpo-lgort.
**      MOVE ls_stpo1-lead_time   TO ls_stpo-nlfzt.
**      MOVE ls_stpo1-op_lead_tm  TO ls_stpo-nlfzv.
**      MOVE ls_stpo1-op_lt_unit  TO ls_stpo-nlfmv.
**      MOVE ls_stpo1-co_product  TO ls_stpo-kzkup.
**      MOVE ls_stpo1-discon_grp  TO ls_stpo-nfeag.
**      MOVE ls_stpo1-follow_grp  TO ls_stpo-nfgrp.
**      MOVE ls_stpo1-ai_group    TO ls_stpo-alpgr.
**      MOVE ls_stpo1-ai_strateg  TO ls_stpo-alpst.
**      MOVE ls_stpo1-ai_prio     TO ls_stpo-alprf.
**      MOVE ls_stpo1-usage_prob  TO ls_stpo-ewahr.
**      MOVE ls_stpo1-refpoint    TO ls_stpo-rfpnt.
**      MOVE ls_stpo1-pm_assmbly  TO ls_stpo-stkkz.
**      MOVE ls_stpo1-cost_elem   TO ls_stpo-sakto.
**      MOVE ls_stpo1-deliv_time  TO ls_stpo-lifzt.
**      MOVE ls_stpo1-grp_time    TO ls_stpo-webaz.
**      MOVE ls_stpo1-mat_group   TO ls_stpo-matkl.
**      MOVE ls_stpo1-price       TO ls_stpo-preis.
**      MOVE ls_stpo1-price_unit  TO ls_stpo-peinh.
**      MOVE ls_stpo1-currency    TO ls_stpo-waers.
**      MOVE ls_stpo1-purch_grp   TO ls_stpo-ekgrp.
**      MOVE ls_stpo1-purch_org   TO ls_stpo-ekorg.
**      MOVE ls_stpo1-vendor      TO ls_stpo-lifnr.
**      MOVE ls_stpo1-vsi_no      TO ls_stpo-roanz.
**      MOVE ls_stpo1-vsi_qty     TO ls_stpo-romen.
**      MOVE ls_stpo1-vsi_size1   TO ls_stpo-roms1.
**      MOVE ls_stpo1-vsi_size2   TO ls_stpo-roms2.
**      MOVE ls_stpo1-vsi_size3   TO ls_stpo-roms3.
**      MOVE ls_stpo1-vsi_szunit  TO ls_stpo-romei.
**      MOVE ls_stpo1-vsi_formul  TO ls_stpo-rform.
**      MOVE ls_stpo1-document    TO ls_stpo-doknr.
**      MOVE ls_stpo1-doc_type    TO ls_stpo-dokar.
**      MOVE ls_stpo1-doc_part    TO ls_stpo-doktl.
**      MOVE ls_stpo1-doc_vers    TO ls_stpo-dokvr.
**      MOVE ls_stpo1-class       TO ls_stpo-class.
**      MOVE ls_stpo1-class_type  TO ls_stpo-klart.
**      MOVE ls_stpo1-res_itm_ct  TO ls_stpo-potpr.
**      MOVE ls_stpo1-sel_cond    TO ls_stpo-kzclb.
**      MOVE ls_stpo1-reqd_comp   TO ls_stpo-clobk.
**      MOVE ls_stpo1-mult_selec  TO ls_stpo-clmul.
**      MOVE ls_stpo1-rel_hlconf  TO ls_stpo-sanvs.
**      MOVE ls_stpo1-cad_ind     TO ls_stpo-cadpo.
**      MOVE ls_stpo1-itm_ident   TO ls_stpo-itmid.
**      MOVE ls_stpo1-item_guid   TO ls_stpo-guid.
**      MOVE ls_stpo1-valid_from  TO ls_stpo-datuv.
**      MOVE ls_stpo1-change_no   TO ls_stpo-aennr.
**      MOVE ls_stpo1-identifier  TO ls_stpo-ident.
**      MOVE ls_stpo1-bom_no      TO ls_stpo-stlnr.
**      MOVE ls_stpo1-item_node   TO ls_stpo-stlkn.
**      MOVE ls_stpo1-item_count  TO ls_stpo-stpoz.
**      MOVE ls_stpo1-recursive   TO ls_stpo-rekri.
**      MOVE ls_stpo1-dep_link    TO ls_stpo-knobj.
**      MOVE ls_stpo1-ale_ind     TO ls_stpo-alekz.
**      MOVE ls_stpo1-valid_to    TO ls_stpo-datub.
**      MOVE ls_stpo1-chg_no_to   TO ls_stpo-aenra.
**      MOVE ls_stpo1-created_on  TO ls_stpo-andat.
**      MOVE ls_stpo1-created_by  TO ls_stpo-annam.
**      MOVE ls_stpo1-changed_on  TO ls_stpo-aedat.
**      MOVE ls_stpo1-changed_by  TO ls_stpo-aenam.
**      MOVE ls_stpo1-fldelete    TO ls_stpo-lkenz.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input  = ls_stpo1-component
**        IMPORTING
**          output = ls_stpo1-component.
**
**
**      SELECT SINGLE maktx
**        FROM makt
**        INTO ls_stpo-ktext
**      WHERE matnr EQ ls_stpo1-component
**        AND spras EQ sy-langu.
**
**      APPEND ls_stpo TO lt_stpo.
*    "End 20/Oct/15.
*
**      lv_stlkn = ls_stpo-itmid.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
**        EXPORTING
**          input  = lv_stlkn
**        IMPORTING
**          output = lv_stlkn.
*    "Commented by Abhi on 20/Oct/15.
**    LOOP AT lt_stpo INTO ls_stpo. "Added by Abhi on 20/Oct/15.
**
**      LOOP AT lt_stpu1
**        INTO ls_stpu1
**       WHERE stlkn EQ ls_stpo-itmid."lv_stlkn.
**
**        CLEAR ls_st_stpu.
**
**        MOVE-CORRESPONDING ls_stpu1 TO ls_st_stpu.
**
***        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
***          EXPORTING
***            input  = ls_st_stpu-stlkn
***          IMPORTING
***            output = ls_st_stpu-stlkn.
**
**        APPEND ls_st_stpu TO lt_st_stpu.
**
**      ENDLOOP.
**
**    ENDLOOP.
*    "End of Commentes on 20/Oct/15
*
*    "Commented by Abhi on 20/Oct/15
**    LOOP AT lt_stpo2 INTO ls_stpo2.
**      lv_tabix = sy-tabix.
**      MOVE-CORRESPONDING ls_stpo2 TO ls_stpo.
**      MODIFY lt_stpo FROM ls_stpo INDEX lv_tabix TRANSPORTING upskz.
**      CLEAR : ls_stpo2.
**    ENDLOOP.
*    "End.
*
*
*    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
*
*
*    lo_interfacecontroller->get_stpu( lt_st_stpu ).
*
**    LOOP AT lt_stko1
**      INTO ls_stko1.
**
**      REPLACE ALL OCCURRENCES OF ',' IN ls_stko1-base_quan WITH ' '.
**
**      CONDENSE ls_stko1-base_quan NO-GAPS.
**
**      MOVE ls_stko1-base_quan   TO ls_stko-bmeng.
**      MOVE ls_stko1-base_unit   TO ls_stko-bmein.
**      MOVE ls_stko1-bom_status  TO ls_stko-stlst.
**      MOVE ls_stko1-alt_text    TO ls_stko-stktx.
**      MOVE ls_stko1-laboratory  TO ls_stko-labor.
**      MOVE ls_stko1-delete_ind  TO ls_stko-lkenz.
**      MOVE ls_stko1-bom_text    TO ls_stko-ztext.
**      MOVE ls_stko1-auth_group  TO ls_stko-stlbe.
**      MOVE ls_stko1-cad_ind     TO ls_stko-cadkz.
**      MOVE ls_stko1-id_guid     TO ls_stko-guidx.
**      MOVE ls_stko1-bom_no      TO ls_stko-stlnr.
**      MOVE ls_stko1-ale_ind     TO ls_stko-alekz.
**      MOVE ls_stko1-created_on  TO ls_stko-andat.
**      MOVE ls_stko1-created_by  TO ls_stko-annam.
**      MOVE ls_stko1-changed_on  TO ls_stko-aedat.
**      MOVE ls_stko1-changed_by  TO ls_stko-aenam.
**      MOVE ls_stko1-valid_from  TO ls_stko-datuv.
**
**      APPEND ls_stko TO lt_stko.
**
**    ENDLOOP.
*
**    LOOP AT lt_stpu1
**      INTO ls_stpu1.
**
**      ls_stpu-item = sy-tabix.
**
**      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
**        EXPORTING
**          input  = ls_stpu-item
**        IMPORTING
**          output = ls_stpu-item.
**
***      IF ls_stpu1-pointer = '1'.
***        MOVE '0010' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '2'.
***        MOVE '0020' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '3'.
***        MOVE '0030' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '4'.
***        MOVE '0040' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '5'.
***        MOVE '0050' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '6'.
***        MOVE '0060' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '7'.
***        MOVE '0070' TO ls_stpu-item.
***      ELSEIF ls_stpu1-pointer = '8'.
***        MOVE '0080' TO ls_stpu-item.
***      ENDIF.
**
**      MOVE ls_stpu1-stlty TO ls_stpu-stlty.
**      MOVE ls_stpu1-stlnr TO ls_stpu-stlnr.
**      MOVE ls_stpu1-stlkn TO ls_stpu-stlkn.
**      MOVE ls_stpu1-stpoz TO ls_stpu-stpoz.
**      MOVE ls_stpu1-uposz TO ls_stpu-uposz.
**      MOVE ls_stpu1-upmng TO ls_stpu-upmng.
**      MOVE ls_stpu1-ebort TO ls_stpu-ebort.
**      MOVE ls_stpu1-uptxt TO ls_stpu-uptxt.
**
**      APPEND ls_stpu TO lt_stpu.
**
**    ENDLOOP.
*
*    ln_mast->bind_structure( ls_mast1 ).
*
*    IF lt_stpo IS NOT INITIAL.
*      "Added on 23/Nov/15
*      LOOP AT lt_stpo ASSIGNING <fs_stpo>.
*        CASE <fs_stpo>-postp.
*          WHEN 'T'.
*            MOVE <fs_stpo>-potx1 TO <fs_stpo>-ktext.
*        ENDCASE.
*      ENDLOOP.
*      "End
*      SORT lt_stpo BY posnr.
*      ln_stpo->bind_table( lt_stpo ).
*
*    ENDIF.
*
*    IF ls_stko IS NOT INITIAL.
*
*      ln_stko->bind_structure( ls_stko ).
*
*    ENDIF.
*
**    IF lt_stpu IS NOT INITIAL.
**
**      ln_stpu->bind_table( lt_stpu ).
**
**    ENDIF.
*
*    wd_this->fire_change_plg( ).
*
*  ENDIF.
ENDMETHOD.

METHOD onactionyes_chg .

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2 TYPE wd_this->elements_tabstrip2.
  DATA ls_tabstrip2 TYPE wd_this->element_tabstrip2.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).
  lo_nd_tabstrip2->get_static_attributes_table( IMPORTING table = lt_tabstrip2 ).

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  IF lo_el_tabstrip1 IS NOT INITIAL.

    lo_el_tabstrip1->get_static_attributes(
      IMPORTING
        static_attributes = ls_tabstrip1 ).

  ENDIF.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.



  READ TABLE lt_tabstrip2 INTO ls_tabstrip2 WITH KEY select = 'X'.
  IF sy-subrc EQ 0.

    wd_comp_controller->tabname = ls_tabstrip1-tables.

    wd_comp_controller->close_window->close( ).

    wd_comp_controller->create_dyn_node_alv( ).
    wd_comp_controller->create_dyn_node_haeder( ).

    wd_this->fire_to_mass_cng_plg(
    ).


  ELSE.
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'Please select atleast one field '.
  ENDIF.



ENDMETHOD.

METHOD onactionyes_copy_plnt .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE        wd_this->element_search_out.

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  IF le_search_out IS NOT INITIAL.

    le_search_out->get_static_attributes(
      IMPORTING
        static_attributes = ls_search_out ).

    "Added by Abhi on 12/oct/15.
    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_search_out-matnr
      IMPORTING
        output = ls_search_out-matnr.
    "End.

    IF ls_search_out IS NOT INITIAL.

      MOVE ls_search_out-matnr TO ls_mast-matnr.
      MOVE ls_search_out-werks TO ls_mast-werks.
      MOVE ls_search_out-stlan TO ls_mast-stlan.
      MOVE ls_search_out-stlnr TO ls_mast-stlnr.
      MOVE ls_search_out-stlal TO ls_mast-stlal.

      ln_mast->bind_structure( ls_mast ).

      wd_this->fire_create_plant_plg( ).

    ENDIF.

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
        message_text = 'No Records Selected'.

  ENDIF.

  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*    DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  IF le_search_out IS NOT INITIAL.
*
*    le_search_out->get_static_attributes(
*      IMPORTING
*        static_attributes = ls_search_out ).
*
*    "Added by Abhi on 12/oct/15.
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input         = ls_search_out-matnr
*     IMPORTING
*       OUTPUT        = ls_search_out-matnr.
*    "End.
*
*    IF ls_search_out IS NOT INITIAL.
*
*      MOVE ls_search_out-matnr TO ls_mast-matnr.
*      MOVE ls_search_out-werks TO ls_mast-werks.
*      MOVE ls_search_out-stlan TO ls_mast-stlan.
*      MOVE ls_search_out-stlnr TO ls_mast-stlnr.
*      MOVE ls_search_out-stlal TO ls_mast-stlal.
*
*      ln_mast->bind_structure( ls_mast ).
*
*      wd_this->fire_create_plant_plg( ).
*
*    ENDIF.
*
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
*        message_manager = lo_message_manager.
*
**     report message
*    CALL METHOD lo_message_manager->report_error_message
*      EXPORTING
*        message_text = 'No Records Selected'.
*
*  ENDIF.

ENDMETHOD.

METHOD onactionyes_create .

  wd_this->fire_out_main_plg( ).

ENDMETHOD.

method ONACTIONYES_PROCEED .

  DATA lo_window_manager  TYPE REF TO if_wd_window_manager.
  DATA lo_api_component   TYPE REF TO if_wd_component.
  DATA lo_window          TYPE REF TO if_wd_window.
  DATA l_text             TYPE        string_table.
  DATA lo_api_v_initiator TYPE REF TO if_wd_view_controller.
  DATA lo_api_v_search    TYPE REF TO if_wd_view_controller.

  wd_comp_controller->gv_c_level = 'I'. "added by vishali

  lo_api_component  = wd_comp_controller->wd_get_api( ).
  lo_window_manager = lo_api_component->get_window_manager( ).
  lo_window         = lo_window_manager->create_window(
                       window_name            = 'W_MASS_CHG_POPUP'
                       title                  = 'Mass Maintainance: BOM'
                       message_display_mode   = if_wd_window=>co_msg_display_mode_selected
                       button_kind            = 4
                       message_type           = if_wd_window=>co_msg_type_none
                       default_button         = if_wd_window=>co_button_ok
                       close_in_any_case      = abap_false
                       ).

  lo_api_v_search = wd_this->wd_get_api( ).

  CALL METHOD lo_window->subscribe_to_button_event
    EXPORTING
      button      = if_wd_window=>co_button_no
      action_name = 'NO_CHG'
      action_view = lo_api_v_search.

  CALL METHOD lo_window->subscribe_to_button_event
    EXPORTING
      button      = if_wd_window=>co_button_yes
      action_name = 'YES_CHG'
      action_view = lo_api_v_search
      is_default_button = abap_true.

  wd_comp_controller->close_window = lo_window.
  lo_window->open( ).

endmethod.

METHOD onactionyes_variant .
  wd_comp_controller->gv_varient_flag = abap_true.
  wd_this->fire_out_main_plg( ).
ENDMETHOD.

METHOD onbutttonclick .
  "********************************************************************************
  "---------------------------Copied from Gabriel by Mahendra----------------------
  "********************************************************************************
  DATA temp TYPE string.
  temp = r_param->id.

  CASE temp.
    WHEN 'LBTN1'.
      wd_this->onactionbom_change( wdevent ).
    WHEN 'LBTN2'.
      wd_this->onactioncreate_alternative( wdevent ).
    WHEN 'LBTN3'.
      wd_this->onactioncopy_to_new_plant( wdevent ).
    WHEN 'LBTN4'.
      wd_this->onactionwhere_used( wdevent ).
    WHEN 'LBTN5'.
      wd_this->onactionvariant( wdevent ).
    WHEN 'LBTN7'.
      wd_this->onactionmass_create( wdevent ).
    WHEN 'LBTN8'.
      wd_this->onactionmlb( wdevent ).

  ENDCASE.
  "*********************************************************************************
  "*********************************************************************************
  "*********************************************************************************
*  DATA temp TYPE string.
*  temp = r_param->id.
*
*  CASE temp.
*    WHEN 'LBTN1'.
*      wd_this->onactionbom_change( wdevent ).
*    WHEN 'LBTN2'.
*      wd_this->onactioncreate_alternative( wdevent ).
*    WHEN 'LBTN3'.
*      wd_this->onactioncopy_to_new_plant( wdevent ).
*    WHEN 'LBTN4'.
*      wd_this->onactionwhere_used( wdevent ).
*    WHEN 'LBTN5'.
*      wd_this->onactionvariant( wdevent ).
*  ENDCASE.
ENDMETHOD.

endclass.
 