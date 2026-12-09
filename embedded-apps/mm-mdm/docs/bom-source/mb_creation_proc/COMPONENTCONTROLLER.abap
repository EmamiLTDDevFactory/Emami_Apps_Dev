*=====================================================================*
* Intf.: ig_componentcontroller  
* Purp.: programming interface for access of this controller within
*        other controllers of the same component
*        controller:  <COMPONENTCONTROLLER> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160516
*=====================================================================*
interface ig_componentcontroller.
 
  interfaces: /inowits/iwci_mb_creation_proc .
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
    wdctx_bind_strip type string value `BIND_STRIP`.
  types:
    begin of Element_bind_strip,
      BIND_STRIP  type CHAR10,
    end of Element_bind_strip,  "#EC NEEDED
    Elements_bind_strip type 
       standard table of Element_bind_strip
       with default key. "#EC NEEDED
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
    wdctx_bom_gp_mast type string value `BOM_GP_MAST`.
  types:
    begin of Element_bom_gp_mast,
      MATNR  type MATNR,
      WERKS  type WERKS_D,
      STLAN  type STLAN,
      EXSTL  type EXSTL,
      ZTEXT  type CSTEXT,
      WTEXT  type WTEXT,
      MAKTX  type MAKTX,
      ANTXT  type ANTXT,
    end of Element_bom_gp_mast,  "#EC NEEDED
    Elements_bom_gp_mast type 
       standard table of Element_bom_gp_mast
       with default key. "#EC NEEDED
  constants:
    wdctx_bom_gp_stko type string value `BOM_GP_STKO`.
  types:
    begin of Element_bom_gp_stko,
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
      DATUB  type DATUM,
    end of Element_bom_gp_stko,  "#EC NEEDED
    Elements_bom_gp_stko type 
       standard table of Element_bom_gp_stko
       with default key. "#EC NEEDED
  constants:
    wdctx_bom_gp_stpo type string value `BOM_GP_STPO`.
  types:
    Element_bom_gp_stpo type /INOWITS/MB_STPO,
    Elements_bom_gp_stpo type 
       standard table of Element_bom_gp_stpo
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
    wdctx_browse_str type string value `BROWSE_STR`.
  types:
    begin of Element_browse_str,
      MATST  type STRING,
      TEXT  type OBJECT_TEXT1,
      WORKBENCH  type WORKBENCH,
    end of Element_browse_str,  "#EC NEEDED
    Elements_browse_str type 
       standard table of Element_browse_str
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
    wdctx_drad type string value `DRAD`.
  types:
    Element_drad type /INOWITS/MB_DRAD,
    Elements_drad type 
       standard table of Element_drad
       with default key. "#EC NEEDED
  constants:
    wdctx_draft type string value `DRAFT`.
  types:
    begin of Element_draft,
      LV_DRAFT  type BOOLEAN,
    end of Element_draft,  "#EC NEEDED
    Elements_draft type 
       standard table of Element_draft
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
    wdctx_hdr type string value `HDR`.
  types:
    begin of Element_hdr,
      HEADER  type STRING,
    end of Element_hdr,  "#EC NEEDED
    Elements_hdr type 
       standard table of Element_hdr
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
    wdctx_key_data type string value `KEY_DATA`.
  types:
    begin of Element_key_data,
      MTART  type MARA-MTART,
      WERKS  type WERKS_D,
      STLAN  type MAST-STLAN,
    end of Element_key_data,  "#EC NEEDED
    Elements_key_data type 
       standard table of Element_key_data
       with default key. "#EC NEEDED
  constants:
    wdctx_mass_chg_desc type string value `MASS_CHG_DESC`.
  types:
    begin of Element_mass_chg_desc,
      NAME1  type NAME1,
      ANTXT  type ANTXT,
      MTBEZ  type MTBEZ,
    end of Element_mass_chg_desc,  "#EC NEEDED
    Elements_mass_chg_desc type 
       standard table of Element_mass_chg_desc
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
    wdctx_mb_transid type string value `MB_TRANSID`.
  types:
    begin of Element_mb_transid,
      TRANSID  type /INOWITS/TRANSID,
    end of Element_mb_transid,  "#EC NEEDED
    Elements_mb_transid type 
       standard table of Element_mb_transid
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
    wdctx_mode type string value `MODE`.
  types:
    begin of Element_mode,
      CHANGE  type BOOLEAN,
      DISPLAY  type BOOLEAN,
    end of Element_mode,  "#EC NEEDED
    Elements_mode type 
       standard table of Element_mode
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
  constants:
    wdctx_plant_item_visible type string value `PLANT_ITEM_VISIBLE`.
  types:
    begin of Element_plant_item_visible,
      ALTERNATIVE  type BOOLEAN,
    end of Element_plant_item_visible,  "#EC NEEDED
    Elements_plant_item_visible type 
       standard table of Element_plant_item_visible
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
    wdctx_search_db type string value `SEARCH_DB`.
  types:
    begin of Element_search_db,
      TRANSID  type /INOWITS/TRANSID,
      APPID  type /INOWITS/MDM_APP_ID,
      USRID  type USER_ID,
      STATUS  type /INOWITS/TRANSID_STATUS,
      OBJVAL  type /INOWITS/OBJ_VALUE,
      ENNDA  type DATS,
      SEARCH_TYPE  type STRING,
      RESULT_MESSAGE  type STRING,
      WERKS  type WERKS_D,
      GEN_TYPE  type /INOWITS/WF_GEN_TYPE,
      GEN_FIELD1  type /INOWITS/WF_GEN_FIELD,
      GEN_FIELD2  type /INOWITS/WF_GEN_FIELD,
      OVRL_TIME  type /INOWITS/OVRL_TIME,
      DUPLICATE  type /INOWITS/M_DUPLICATE,
      ROLE  type STRING,
      EXPAND  type WDY_BOOLEAN,
      COLLAPSE  type WDY_BOOLEAN,
      LEVEL  type /INOWITS/WF_TYPE_LVL,
    end of Element_search_db,  "#EC NEEDED
    Elements_search_db type 
       standard table of Element_search_db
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
    wdctx_text_mass type string value `TEXT_MASS`.
  types:
    begin of Element_text_mass,
      TEXT  type STRING,
    end of Element_text_mass,  "#EC NEEDED
    Elements_text_mass type 
       standard table of Element_text_mass
       with default key. "#EC NEEDED
  constants:
    wdctx_text_mass_chg type string value `TEXT_MASS_CHG`.
  types:
    begin of Element_text_mass_chg,
      HEADER  type CHAR255,
      ROADMAP  type TEXT50,
    end of Element_text_mass_chg,  "#EC NEEDED
    Elements_text_mass_chg type 
       standard table of Element_text_mass_chg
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
    wdctx_vis_mass_chg type string value `VIS_MASS_CHG`.
  types:
    begin of Element_vis_mass_chg,
      VIS_SEBDBACK  type WDUI_VISIBILITY,
      VIS_SUBMIT  type WDUI_VISIBILITY,
      VIS_REJECT  type WDUI_VISIBILITY,
      VIS_APPROVE  type WDUI_VISIBILITY,
      VIS_BACK  type WDUI_VISIBILITY,
      SPACE  type CHAR3,
      VIS_STPO  type WDUI_VISIBILITY,
    end of Element_vis_mass_chg,  "#EC NEEDED
    Elements_vis_mass_chg type 
       standard table of Element_vis_mass_chg
       with default key. "#EC NEEDED
  aliases:  bom_gp_init   for /inowits/iwci_mb_creation_proc~bom_gp_init.
  aliases:  change_bom   for /inowits/iwci_mb_creation_proc~change_bom.
  aliases:  get_appid   for /inowits/iwci_mb_creation_proc~get_appid.
  aliases:  get_data_db   for /inowits/iwci_mb_creation_proc~get_data_db.
  aliases:  get_data_mbx   for /inowits/iwci_mb_creation_proc~get_data_mbx.
  aliases:  get_review_data   for /inowits/iwci_mb_creation_proc~get_review_data.
  aliases:  get_transaction   for /inowits/iwci_mb_creation_proc~get_transaction.
  methods APPROVE_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods APPR_MAIL
    importing
      LT_RETU  type Bapiret2_T optional
      LT_TABLE  type Table optional
      LV_CREATOR  type Sww_Objid optional  ."#EC NEEDED
  methods ATTACH
    importing
      IV_FINAL  type Boolean optional
      LV_TRANSID  type String   ."#EC NEEDED
  methods BAPI_CHG_UPDATE
    importing
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_SUBJECT  type String
      EV_FINAL  type Char1
      EV_MSG  type String
      EV_INIT_MAIL  type String  ."#EC NEEDED
  methods BAPI_OLD
    importing
      IV_STATUS  type String 
    exporting
      EV_FINAL  type Char1  ."#EC NEEDED
  methods BAPI_UPDATE
    importing
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_SUBJECT  type String
      EV_FINAL  type Char1
      EV_MSG  type String
      EV_INIT_MAIL  type String  ."#EC NEEDED
  methods BAPI_UPDATE_MLB
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_MSG  type String
      EV_SUBJECT  type String
      EV_MAIL_INIT  type String
      EV_FINAL  type Char1  ."#EC NEEDED
  methods BAPI_UPDATE_TEMP
    importing
      IV_STATUS  type String 
    exporting
      EV_FINAL  type Char1  ."#EC NEEDED
  methods CARRY_MASS_CNG  ."#EC NEEDED
  methods CHANGE_GET_DATA  ."#EC NEEDED
  methods CHANGE_UPDATE
    importing
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_MSG  type String
      EV_INIT_MAIL  type String
      EV_SUBJECT  type String  ."#EC NEEDED
  methods COPY_SEL_VARIENT  ."#EC NEEDED
  methods CREATE_ALERT
    importing
      LT_KEY_VALUES  type Table 
      LT_RECEIVERS  type Table 
      LV_TEMPLATE  type /inowits/template optional  ."#EC NEEDED
  methods CREATE_COMM
    importing
      LV_TRANSID  type String   ."#EC NEEDED
  methods CREATE_DYN_NODE_ALV
    importing
      LV_TAB_DEF  type Char1 optional
    exporting
      ET_COMP_TAB  type Cl_Abap_Structdescr=>Component_Table  ."#EC NEEDED
  methods CREATE_DYN_NODE_HAEDER  ."#EC NEEDED
  methods EMAMI_VALIDATION
    exporting
      LV_ERROR  type Boolean  ."#EC NEEDED
  methods GET_DATA
    importing
      IO_NODE  type ref to If_Wd_Context_Node 
      LV_FLAG1  type Boolean optional
      LV_LEAD  type Char1 optional
    exporting
      ED_ERROR_MESSAGE  type String
      ET_FCAT  type Lvc_T_Fcat
      EO_DATA  type ref to Data  ."#EC NEEDED
  methods GET_MLB_BUFFER  ."#EC NEEDED
  methods GET_MLB_ZTABLE  ."#EC NEEDED
  methods GET_NODE_ATTRIBUTE  ."#EC NEEDED
  methods GET_NODE_DATA_TYPE
    importing
      IO_NODE_INFO  type ref to If_Wd_Context_Node_Info 
      LV_FLAG1  type Boolean optional
    exporting
      ED_ERROR_MESSAGE  type String
      ET_FCAT  type Lvc_T_Fcat
      LV_FLAG  type Boolean
      EO_DATA  type ref to Data  ."#EC NEEDED
  methods GET_NODE_INFO
    importing
      IO_NODE_NAME  type String 
      IO_PARENT_NODE  type ref to If_Wd_Context_Node optional
    exporting
      ED_ERROR_MESSAGE  type String
      EO_NODE  type ref to If_Wd_Context_Node
      EO_NODE_INFO  type ref to If_Wd_Context_Node_Info  ."#EC NEEDED
  methods GET_PLANT  ."#EC NEEDED
  methods GET_VAR_BOM_DETAILS  ."#EC NEEDED
  methods HEADER_VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods INACTIVE_PLANTS  ."#EC NEEDED
  methods INIT_ATTACH
    importing
      LV_TRANSID  type String   ."#EC NEEDED
  methods INIT_OBJ
    importing
      LV_TRANSID  type String   ."#EC NEEDED
  methods MAKE_VIEWS_READ_ONLY  ."#EC NEEDED
  methods MASS_CHG_READ  ."#EC NEEDED
  methods MBX_DELETE  ."#EC NEEDED
  methods MBX_INSERT  ."#EC NEEDED
  methods PLANT_GET_DATA  ."#EC NEEDED
  methods PLNT_BAPI_UPDATE  ."#EC NEEDED
  methods PLNT_SUBMIT  ."#EC NEEDED
  methods PLNT_UPDATE
    importing
      IV_STATUS  type String   ."#EC NEEDED
  methods PLNT_VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods READ_COMMENT
    exporting
      EV_COMMENT  type String  ."#EC NEEDED
  methods REJECT_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods RESUBMIT  ."#EC NEEDED
  methods RESUBMIT_CHG  ."#EC NEEDED
  methods RE_ARRANGE_ITEM  ."#EC NEEDED
  methods SAVE_MLB_ZTABLE
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods SELECT_DESELECT
    importing
      LV_SELECT  type Boolean   ."#EC NEEDED
  methods SENDBACK_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods SEND_APPR_MAIL
    importing
      IT_CONTENT  type Soli_Tab optional
      IV_RECEIVER  type Adr6-smtp_Addr optional
      IV_SENDER  type Adr6-smtp_Addr optional
      IV_SUBJECT  type So_Obj_Des optional
      LT_RETU  type Bapiret2_T optional
      LT_TABLE  type Table optional
    exporting
      ES_RETURN  type Bapiret2  ."#EC NEEDED
  methods SEND_MAIL  ."#EC NEEDED
  methods SET_INDICATOR
    importing
      IT_CHILD_NODES  type Wdr_Context_Child_Map 
      IT_NODE  type /inowits/mdm_Rule_Node_Tt optional
      IV_APPID  type /inowits/wf_App_Id optional
      IV_VIEWNAME  type String 
      IV_WD_VIEW  type ref to If_Wd_View 
      IV_FIRST_TIME  type Wdy_Boolean optional  ."#EC NEEDED
  methods SET_MASS_TABLE  ."#EC NEEDED
  methods SET_STPO_FROM_MLB  ."#EC NEEDED
  methods SIMULATE
    exporting
      EV_SUBJECTA  type String
      LV_ERROR  type Boolean  ."#EC NEEDED
  methods SORT_ITEM  ."#EC NEEDED
  methods SUBMIT  ."#EC NEEDED
  methods SUBMIT_CHG  ."#EC NEEDED
  methods SUBMIT_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods UPDATE
    importing
      IV_PROCESS  type String 
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_MSG  type String
      EV_INIT_MAIL  type String
      EV_SUBJECT  type String  ."#EC NEEDED
  methods VALIDATE_RECURSIVE
    importing
      LV_MATNR_HEAD  type Matnr 
      IV_IDNRK  type Matnr optional
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods VALIDATION  ."#EC NEEDED
  methods VALIDATION_MBX
    exporting
      EV_ERR  type Char1  ."#EC NEEDED
  methods VAL_CHANGE_BAPI
    exporting
      LV_ERR  type Boolean  ."#EC NEEDED
  methods VARIENT_BOM_VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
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
    CLOSE_WINDOW  type Ref to if_Wd_Window.
  data: 
    C_WINDOW  type Ref to if_Wd_Window.
  data: 
    GS_MAST  type Element_Mast.
  data: 
    GT_MBX_DEL  type /inowits/mbx_Del_Tt.
  data: 
    GT_MMX  type /inowits/mdm_Mmx_Tt.
  data: 
    GT_RECEIVERS  type /inowits/p_Alert_Agent_Tt.
  data: 
    GT_STKO  type Elements_Stko.
  data: 
    GT_STPO  type Elements_Stpo.
  data: 
    GT_STPO_VAR  type /inowits/mb_Stpo_Tt.
  data: 
    GT_SUCC  type /inowits/mb_Head_Tt.
  data: 
    GV_APPID  type /inowits/wf_App_Id.
  data: 
    GV_BOM  type String.
  data: 
    GV_COPY_B  type Char1.
  data: 
    GV_COPY_MAT  type Matnr.
  data: 
    GV_COPY_STLAN  type Stlan.
  data: 
    GV_COPY_WERKS  type Werks_D.
  data: 
    GV_C_LEVEL  type Char1.
  data: 
    GV_FLAG  type Wdy_Boolean.
  data: 
    GV_INIT_MAIL  type String.
  data: 
    GV_LEVEL  type Char3.
  data: 
    GV_LEVEL_NEW  type Char2.
  data: 
    GV_MAST  type /inowits/mb_Mast.
  data: 
    GV_MATNR1  type Matnr.
  data: 
    GV_M_ATTACH  type Ref to /inowits/iwci_P_Upload_Attach.
  data: 
    GV_M_COMM  type Ref to /inowits/iwci_P_Comments_Obj.
  data: 
    GV_RETURN  type String.
  data: 
    GV_STLAL  type Stlal.
  data: 
    GV_TRANS  type /inowits/transid.
  data: 
    GV_VARIENT_FLAG  type Boolean.
  data: 
    GV_WD_CONTEXT  type Ref to if_Wd_Context_Node.
  data: 
    GV_WERKS  type String.
  data: 
    GV_WERKS1  type Werks_D.
  data: 
    GV_WID  type Sww_Wiid.
  data: 
    GV_WINDOW  type Ref to if_Wd_Window.
  data: 
    GV_WORKITEM_ID  type Sww_Wiid.
  data: 
    LS_MAST  type /inowits/mb_Mast.
  data: 
    LT_NODE  type /inowits/mdm_Rule_Node_Tt.
  data: 
    LV_TRANSID  type /inowits/transid.
  data: 
    M_HANDLER  type Ref to if_Wd_Select_Options.
  data: 
    STS_FLAG  type Xfeld.
  data: 
    TABNAME  type Tabname.
  data: 
    TABSTRIP  type Elements_Tabstrip2.
  data: 
    TAB_DES  type String.
  data: 
    W_SELECT_OPTIONS  type Ref to iwci_Wdr_Select_Options.
endinterface.
*=====================================================================*
* Intf.: if_componentcontroller  
* Purp.: programming interface for the application class of this
*        controller only
*        controller:  <COMPONENTCONTROLLER> of
*        component:   </inowits/mb_creation_proc>
* UDate: 20261208 160516
*=====================================================================*
interface if_componentcontroller.
 
  interfaces:
     IG_COMPONENTCONTROLLER.
 
  aliases:
    wdctx_context  for   IG_COMPONENTCONTROLLER~wdctx_context.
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
    wdctx_bind_strip  for   IG_COMPONENTCONTROLLER~wdctx_bind_strip.
  aliases:
    Element_bind_strip   for   IG_COMPONENTCONTROLLER~Element_bind_strip,
    Elements_bind_strip  for   IG_COMPONENTCONTROLLER~Elements_bind_strip.
  aliases:
    wdctx_bomtext  for   IG_COMPONENTCONTROLLER~wdctx_bomtext.
  aliases:
    Element_bomtext   for   IG_COMPONENTCONTROLLER~Element_bomtext,
    Elements_bomtext  for   IG_COMPONENTCONTROLLER~Elements_bomtext.
  aliases:
    wdctx_bom_browse  for   IG_COMPONENTCONTROLLER~wdctx_bom_browse.
  aliases:
    Element_bom_browse   for   IG_COMPONENTCONTROLLER~Element_bom_browse,
    Elements_bom_browse  for   IG_COMPONENTCONTROLLER~Elements_bom_browse.
  aliases:
    wdctx_bom_gp_mast  for   IG_COMPONENTCONTROLLER~wdctx_bom_gp_mast.
  aliases:
    Element_bom_gp_mast   for   IG_COMPONENTCONTROLLER~Element_bom_gp_mast,
    Elements_bom_gp_mast  for   IG_COMPONENTCONTROLLER~Elements_bom_gp_mast.
  aliases:
    wdctx_bom_gp_stko  for   IG_COMPONENTCONTROLLER~wdctx_bom_gp_stko.
  aliases:
    Element_bom_gp_stko   for   IG_COMPONENTCONTROLLER~Element_bom_gp_stko,
    Elements_bom_gp_stko  for   IG_COMPONENTCONTROLLER~Elements_bom_gp_stko.
  aliases:
    wdctx_bom_gp_stpo  for   IG_COMPONENTCONTROLLER~wdctx_bom_gp_stpo.
  aliases:
    Element_bom_gp_stpo   for   IG_COMPONENTCONTROLLER~Element_bom_gp_stpo,
    Elements_bom_gp_stpo  for   IG_COMPONENTCONTROLLER~Elements_bom_gp_stpo.
  aliases:
    wdctx_bom_items  for   IG_COMPONENTCONTROLLER~wdctx_bom_items.
  aliases:
    Element_bom_items   for   IG_COMPONENTCONTROLLER~Element_bom_items,
    Elements_bom_items  for   IG_COMPONENTCONTROLLER~Elements_bom_items.
  aliases:
    wdctx_browse_str  for   IG_COMPONENTCONTROLLER~wdctx_browse_str.
  aliases:
    Element_browse_str   for   IG_COMPONENTCONTROLLER~Element_browse_str,
    Elements_browse_str  for   IG_COMPONENTCONTROLLER~Elements_browse_str.
  aliases:
    wdctx_curr_assi  for   IG_COMPONENTCONTROLLER~wdctx_curr_assi.
  aliases:
    Element_curr_assi   for   IG_COMPONENTCONTROLLER~Element_curr_assi,
    Elements_curr_assi  for   IG_COMPONENTCONTROLLER~Elements_curr_assi.
  aliases:
    wdctx_curr_bom  for   IG_COMPONENTCONTROLLER~wdctx_curr_bom.
  aliases:
    Element_curr_bom   for   IG_COMPONENTCONTROLLER~Element_curr_bom,
    Elements_curr_bom  for   IG_COMPONENTCONTROLLER~Elements_curr_bom.
  aliases:
    wdctx_drad  for   IG_COMPONENTCONTROLLER~wdctx_drad.
  aliases:
    Element_drad   for   IG_COMPONENTCONTROLLER~Element_drad,
    Elements_drad  for   IG_COMPONENTCONTROLLER~Elements_drad.
  aliases:
    wdctx_draft  for   IG_COMPONENTCONTROLLER~wdctx_draft.
  aliases:
    Element_draft   for   IG_COMPONENTCONTROLLER~Element_draft,
    Elements_draft  for   IG_COMPONENTCONTROLLER~Elements_draft.
  aliases:
    wdctx_duplicate  for   IG_COMPONENTCONTROLLER~wdctx_duplicate.
  aliases:
    Element_duplicate   for   IG_COMPONENTCONTROLLER~Element_duplicate,
    Elements_duplicate  for   IG_COMPONENTCONTROLLER~Elements_duplicate.
  aliases:
    wdctx_filter  for   IG_COMPONENTCONTROLLER~wdctx_filter.
  aliases:
    Element_filter   for   IG_COMPONENTCONTROLLER~Element_filter,
    Elements_filter  for   IG_COMPONENTCONTROLLER~Elements_filter.
  aliases:
    wdctx_hdr  for   IG_COMPONENTCONTROLLER~wdctx_hdr.
  aliases:
    Element_hdr   for   IG_COMPONENTCONTROLLER~Element_hdr,
    Elements_hdr  for   IG_COMPONENTCONTROLLER~Elements_hdr.
  aliases:
    wdctx_item_text  for   IG_COMPONENTCONTROLLER~wdctx_item_text.
  aliases:
    Element_item_text   for   IG_COMPONENTCONTROLLER~Element_item_text,
    Elements_item_text  for   IG_COMPONENTCONTROLLER~Elements_item_text.
  aliases:
    wdctx_key_data  for   IG_COMPONENTCONTROLLER~wdctx_key_data.
  aliases:
    Element_key_data   for   IG_COMPONENTCONTROLLER~Element_key_data,
    Elements_key_data  for   IG_COMPONENTCONTROLLER~Elements_key_data.
  aliases:
    wdctx_mass_chg_desc  for   IG_COMPONENTCONTROLLER~wdctx_mass_chg_desc.
  aliases:
    Element_mass_chg_desc   for   IG_COMPONENTCONTROLLER~Element_mass_chg_desc,
    Elements_mass_chg_desc  for   IG_COMPONENTCONTROLLER~Elements_mass_chg_desc.
  aliases:
    wdctx_mast  for   IG_COMPONENTCONTROLLER~wdctx_mast.
  aliases:
    Element_mast   for   IG_COMPONENTCONTROLLER~Element_mast,
    Elements_mast  for   IG_COMPONENTCONTROLLER~Elements_mast.
  aliases:
    wdctx_mat  for   IG_COMPONENTCONTROLLER~wdctx_mat.
  aliases:
    Element_mat   for   IG_COMPONENTCONTROLLER~Element_mat,
    Elements_mat  for   IG_COMPONENTCONTROLLER~Elements_mat.
  aliases:
    wdctx_mb_transid  for   IG_COMPONENTCONTROLLER~wdctx_mb_transid.
  aliases:
    Element_mb_transid   for   IG_COMPONENTCONTROLLER~Element_mb_transid,
    Elements_mb_transid  for   IG_COMPONENTCONTROLLER~Elements_mb_transid.
  aliases:
    wdctx_message  for   IG_COMPONENTCONTROLLER~wdctx_message.
  aliases:
    Element_message   for   IG_COMPONENTCONTROLLER~Element_message,
    Elements_message  for   IG_COMPONENTCONTROLLER~Elements_message.
  aliases:
    wdctx_mode  for   IG_COMPONENTCONTROLLER~wdctx_mode.
  aliases:
    Element_mode   for   IG_COMPONENTCONTROLLER~Element_mode,
    Elements_mode  for   IG_COMPONENTCONTROLLER~Elements_mode.
  aliases:
    wdctx_plants  for   IG_COMPONENTCONTROLLER~wdctx_plants.
  aliases:
    Element_plants   for   IG_COMPONENTCONTROLLER~Element_plants,
    Elements_plants  for   IG_COMPONENTCONTROLLER~Elements_plants.
  aliases:
    wdctx_plant_item_visible  for   IG_COMPONENTCONTROLLER~wdctx_plant_item_visible.
  aliases:
    Element_plant_item_visible   for   IG_COMPONENTCONTROLLER~Element_plant_item_visible,
    Elements_plant_item_visible  for   IG_COMPONENTCONTROLLER~Elements_plant_item_visible.
  aliases:
    wdctx_plant_view  for   IG_COMPONENTCONTROLLER~wdctx_plant_view.
  aliases:
    Element_plant_view   for   IG_COMPONENTCONTROLLER~Element_plant_view,
    Elements_plant_view  for   IG_COMPONENTCONTROLLER~Elements_plant_view.
  aliases:
    wdctx_plt_stko  for   IG_COMPONENTCONTROLLER~wdctx_plt_stko.
  aliases:
    Element_plt_stko   for   IG_COMPONENTCONTROLLER~Element_plt_stko,
    Elements_plt_stko  for   IG_COMPONENTCONTROLLER~Elements_plt_stko.
  aliases:
    wdctx_roadmap  for   IG_COMPONENTCONTROLLER~wdctx_roadmap.
  aliases:
    Element_roadmap   for   IG_COMPONENTCONTROLLER~Element_roadmap,
    Elements_roadmap  for   IG_COMPONENTCONTROLLER~Elements_roadmap.
  aliases:
    wdctx_search_db  for   IG_COMPONENTCONTROLLER~wdctx_search_db.
  aliases:
    Element_search_db   for   IG_COMPONENTCONTROLLER~Element_search_db,
    Elements_search_db  for   IG_COMPONENTCONTROLLER~Elements_search_db.
  aliases:
    wdctx_search_inp  for   IG_COMPONENTCONTROLLER~wdctx_search_inp.
  aliases:
    Element_search_inp   for   IG_COMPONENTCONTROLLER~Element_search_inp,
    Elements_search_inp  for   IG_COMPONENTCONTROLLER~Elements_search_inp.
  aliases:
    wdctx_search_out  for   IG_COMPONENTCONTROLLER~wdctx_search_out.
  aliases:
    Element_search_out   for   IG_COMPONENTCONTROLLER~Element_search_out,
    Elements_search_out  for   IG_COMPONENTCONTROLLER~Elements_search_out.
  aliases:
    wdctx_stko  for   IG_COMPONENTCONTROLLER~wdctx_stko.
  aliases:
    Element_stko   for   IG_COMPONENTCONTROLLER~Element_stko,
    Elements_stko  for   IG_COMPONENTCONTROLLER~Elements_stko.
  aliases:
    wdctx_stko_pre  for   IG_COMPONENTCONTROLLER~wdctx_stko_pre.
  aliases:
    Element_stko_pre   for   IG_COMPONENTCONTROLLER~Element_stko_pre,
    Elements_stko_pre  for   IG_COMPONENTCONTROLLER~Elements_stko_pre.
  aliases:
    wdctx_stpo  for   IG_COMPONENTCONTROLLER~wdctx_stpo.
  aliases:
    Element_stpo   for   IG_COMPONENTCONTROLLER~Element_stpo,
    Elements_stpo  for   IG_COMPONENTCONTROLLER~Elements_stpo.
  aliases:
    wdctx_stpov_alv  for   IG_COMPONENTCONTROLLER~wdctx_stpov_alv.
  aliases:
    Element_stpov_alv   for   IG_COMPONENTCONTROLLER~Element_stpov_alv,
    Elements_stpov_alv  for   IG_COMPONENTCONTROLLER~Elements_stpov_alv.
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
    wdctx_sts_flg  for   IG_COMPONENTCONTROLLER~wdctx_sts_flg.
  aliases:
    Element_sts_flg   for   IG_COMPONENTCONTROLLER~Element_sts_flg,
    Elements_sts_flg  for   IG_COMPONENTCONTROLLER~Elements_sts_flg.
  aliases:
    wdctx_tabstrip1  for   IG_COMPONENTCONTROLLER~wdctx_tabstrip1.
  aliases:
    Element_tabstrip1   for   IG_COMPONENTCONTROLLER~Element_tabstrip1,
    Elements_tabstrip1  for   IG_COMPONENTCONTROLLER~Elements_tabstrip1.
  aliases:
    wdctx_tabstrip2  for   IG_COMPONENTCONTROLLER~wdctx_tabstrip2.
  aliases:
    Element_tabstrip2   for   IG_COMPONENTCONTROLLER~Element_tabstrip2,
    Elements_tabstrip2  for   IG_COMPONENTCONTROLLER~Elements_tabstrip2.
  aliases:
    wdctx_text  for   IG_COMPONENTCONTROLLER~wdctx_text.
  aliases:
    Element_text   for   IG_COMPONENTCONTROLLER~Element_text,
    Elements_text  for   IG_COMPONENTCONTROLLER~Elements_text.
  aliases:
    wdctx_text_mass  for   IG_COMPONENTCONTROLLER~wdctx_text_mass.
  aliases:
    Element_text_mass   for   IG_COMPONENTCONTROLLER~Element_text_mass,
    Elements_text_mass  for   IG_COMPONENTCONTROLLER~Elements_text_mass.
  aliases:
    wdctx_text_mass_chg  for   IG_COMPONENTCONTROLLER~wdctx_text_mass_chg.
  aliases:
    Element_text_mass_chg   for   IG_COMPONENTCONTROLLER~Element_text_mass_chg,
    Elements_text_mass_chg  for   IG_COMPONENTCONTROLLER~Elements_text_mass_chg.
  aliases:
    wdctx_transaction  for   IG_COMPONENTCONTROLLER~wdctx_transaction.
  aliases:
    Element_transaction   for   IG_COMPONENTCONTROLLER~Element_transaction,
    Elements_transaction  for   IG_COMPONENTCONTROLLER~Elements_transaction.
  aliases:
    wdctx_var_matnr  for   IG_COMPONENTCONTROLLER~wdctx_var_matnr.
  aliases:
    Element_var_matnr   for   IG_COMPONENTCONTROLLER~Element_var_matnr,
    Elements_var_matnr  for   IG_COMPONENTCONTROLLER~Elements_var_matnr.
  aliases:
    wdctx_var_visi  for   IG_COMPONENTCONTROLLER~wdctx_var_visi.
  aliases:
    Element_var_visi   for   IG_COMPONENTCONTROLLER~Element_var_visi,
    Elements_var_visi  for   IG_COMPONENTCONTROLLER~Elements_var_visi.
  aliases:
    wdctx_view_read_only  for   IG_COMPONENTCONTROLLER~wdctx_view_read_only.
  aliases:
    Element_view_read_only   for   IG_COMPONENTCONTROLLER~Element_view_read_only,
    Elements_view_read_only  for   IG_COMPONENTCONTROLLER~Elements_view_read_only.
  aliases:
    wdctx_visible  for   IG_COMPONENTCONTROLLER~wdctx_visible.
  aliases:
    Element_visible   for   IG_COMPONENTCONTROLLER~Element_visible,
    Elements_visible  for   IG_COMPONENTCONTROLLER~Elements_visible.
  aliases:
    wdctx_visible_matnr  for   IG_COMPONENTCONTROLLER~wdctx_visible_matnr.
  aliases:
    Element_visible_matnr   for   IG_COMPONENTCONTROLLER~Element_visible_matnr,
    Elements_visible_matnr  for   IG_COMPONENTCONTROLLER~Elements_visible_matnr.
  aliases:
    wdctx_vis_mass_chg  for   IG_COMPONENTCONTROLLER~wdctx_vis_mass_chg.
  aliases:
    Element_vis_mass_chg   for   IG_COMPONENTCONTROLLER~Element_vis_mass_chg,
    Elements_vis_mass_chg  for   IG_COMPONENTCONTROLLER~Elements_vis_mass_chg.
  aliases:  bom_gp_init   for /inowits/iwci_mb_creation_proc~bom_gp_init.
  aliases:  change_bom   for /inowits/iwci_mb_creation_proc~change_bom.
  aliases:  get_appid   for /inowits/iwci_mb_creation_proc~get_appid.
  aliases:  get_data_db   for /inowits/iwci_mb_creation_proc~get_data_db.
  aliases:  get_data_mbx   for /inowits/iwci_mb_creation_proc~get_data_mbx.
  aliases:  get_review_data   for /inowits/iwci_mb_creation_proc~get_review_data.
  aliases:  get_transaction   for /inowits/iwci_mb_creation_proc~get_transaction.
  aliases: APPROVE_MASS_CHG for IG_COMPONENTCONTROLLER~APPROVE_MASS_CHG.
  aliases: APPR_MAIL for IG_COMPONENTCONTROLLER~APPR_MAIL.
  aliases: ATTACH for IG_COMPONENTCONTROLLER~ATTACH.
  aliases: BAPI_CHG_UPDATE for IG_COMPONENTCONTROLLER~BAPI_CHG_UPDATE.
  aliases: BAPI_OLD for IG_COMPONENTCONTROLLER~BAPI_OLD.
  aliases: BAPI_UPDATE for IG_COMPONENTCONTROLLER~BAPI_UPDATE.
  aliases: BAPI_UPDATE_MLB for IG_COMPONENTCONTROLLER~BAPI_UPDATE_MLB.
  aliases: BAPI_UPDATE_TEMP for IG_COMPONENTCONTROLLER~BAPI_UPDATE_TEMP.
  aliases: CARRY_MASS_CNG for IG_COMPONENTCONTROLLER~CARRY_MASS_CNG.
  aliases: CHANGE_GET_DATA for IG_COMPONENTCONTROLLER~CHANGE_GET_DATA.
  aliases: CHANGE_UPDATE for IG_COMPONENTCONTROLLER~CHANGE_UPDATE.
  aliases: COPY_SEL_VARIENT for IG_COMPONENTCONTROLLER~COPY_SEL_VARIENT.
  aliases: CREATE_ALERT for IG_COMPONENTCONTROLLER~CREATE_ALERT.
  aliases: CREATE_COMM for IG_COMPONENTCONTROLLER~CREATE_COMM.
  aliases: CREATE_DYN_NODE_ALV for IG_COMPONENTCONTROLLER~CREATE_DYN_NODE_ALV.
  aliases: CREATE_DYN_NODE_HAEDER for IG_COMPONENTCONTROLLER~CREATE_DYN_NODE_HAEDER.
  aliases: EMAMI_VALIDATION for IG_COMPONENTCONTROLLER~EMAMI_VALIDATION.
  aliases: GET_DATA for IG_COMPONENTCONTROLLER~GET_DATA.
  aliases: GET_MLB_BUFFER for IG_COMPONENTCONTROLLER~GET_MLB_BUFFER.
  aliases: GET_MLB_ZTABLE for IG_COMPONENTCONTROLLER~GET_MLB_ZTABLE.
  aliases: GET_NODE_ATTRIBUTE for IG_COMPONENTCONTROLLER~GET_NODE_ATTRIBUTE.
  aliases: GET_NODE_DATA_TYPE for IG_COMPONENTCONTROLLER~GET_NODE_DATA_TYPE.
  aliases: GET_NODE_INFO for IG_COMPONENTCONTROLLER~GET_NODE_INFO.
  aliases: GET_PLANT for IG_COMPONENTCONTROLLER~GET_PLANT.
  aliases: GET_VAR_BOM_DETAILS for IG_COMPONENTCONTROLLER~GET_VAR_BOM_DETAILS.
  aliases: HEADER_VALIDATION for IG_COMPONENTCONTROLLER~HEADER_VALIDATION.
  aliases: INACTIVE_PLANTS for IG_COMPONENTCONTROLLER~INACTIVE_PLANTS.
  aliases: INIT_ATTACH for IG_COMPONENTCONTROLLER~INIT_ATTACH.
  aliases: INIT_OBJ for IG_COMPONENTCONTROLLER~INIT_OBJ.
  aliases: MAKE_VIEWS_READ_ONLY for IG_COMPONENTCONTROLLER~MAKE_VIEWS_READ_ONLY.
  aliases: MASS_CHG_READ for IG_COMPONENTCONTROLLER~MASS_CHG_READ.
  aliases: MBX_DELETE for IG_COMPONENTCONTROLLER~MBX_DELETE.
  aliases: MBX_INSERT for IG_COMPONENTCONTROLLER~MBX_INSERT.
  aliases: PLANT_GET_DATA for IG_COMPONENTCONTROLLER~PLANT_GET_DATA.
  aliases: PLNT_BAPI_UPDATE for IG_COMPONENTCONTROLLER~PLNT_BAPI_UPDATE.
  aliases: PLNT_SUBMIT for IG_COMPONENTCONTROLLER~PLNT_SUBMIT.
  aliases: PLNT_UPDATE for IG_COMPONENTCONTROLLER~PLNT_UPDATE.
  aliases: PLNT_VALIDATION for IG_COMPONENTCONTROLLER~PLNT_VALIDATION.
  aliases: READ_COMMENT for IG_COMPONENTCONTROLLER~READ_COMMENT.
  aliases: REJECT_MASS_CHG for IG_COMPONENTCONTROLLER~REJECT_MASS_CHG.
  aliases: RESUBMIT for IG_COMPONENTCONTROLLER~RESUBMIT.
  aliases: RESUBMIT_CHG for IG_COMPONENTCONTROLLER~RESUBMIT_CHG.
  aliases: RE_ARRANGE_ITEM for IG_COMPONENTCONTROLLER~RE_ARRANGE_ITEM.
  aliases: SAVE_MLB_ZTABLE for IG_COMPONENTCONTROLLER~SAVE_MLB_ZTABLE.
  aliases: SELECT_DESELECT for IG_COMPONENTCONTROLLER~SELECT_DESELECT.
  aliases: SENDBACK_MASS_CHG for IG_COMPONENTCONTROLLER~SENDBACK_MASS_CHG.
  aliases: SEND_APPR_MAIL for IG_COMPONENTCONTROLLER~SEND_APPR_MAIL.
  aliases: SEND_MAIL for IG_COMPONENTCONTROLLER~SEND_MAIL.
  aliases: SET_INDICATOR for IG_COMPONENTCONTROLLER~SET_INDICATOR.
  aliases: SET_MASS_TABLE for IG_COMPONENTCONTROLLER~SET_MASS_TABLE.
  aliases: SET_STPO_FROM_MLB for IG_COMPONENTCONTROLLER~SET_STPO_FROM_MLB.
  aliases: SIMULATE for IG_COMPONENTCONTROLLER~SIMULATE.
  aliases: SORT_ITEM for IG_COMPONENTCONTROLLER~SORT_ITEM.
  aliases: SUBMIT for IG_COMPONENTCONTROLLER~SUBMIT.
  aliases: SUBMIT_CHG for IG_COMPONENTCONTROLLER~SUBMIT_CHG.
  aliases: SUBMIT_MASS_CHG for IG_COMPONENTCONTROLLER~SUBMIT_MASS_CHG.
  aliases: UPDATE for IG_COMPONENTCONTROLLER~UPDATE.
  aliases: VALIDATE_RECURSIVE for IG_COMPONENTCONTROLLER~VALIDATE_RECURSIVE.
  aliases: VALIDATION for IG_COMPONENTCONTROLLER~VALIDATION.
  aliases: VALIDATION_MBX for IG_COMPONENTCONTROLLER~VALIDATION_MBX.
  aliases: VAL_CHANGE_BAPI for IG_COMPONENTCONTROLLER~VAL_CHANGE_BAPI.
  aliases: VARIENT_BOM_VALIDATION for IG_COMPONENTCONTROLLER~VARIENT_BOM_VALIDATION.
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
*            of usage <alv_table>
**********
  methods  wd_cpifc_alv_table
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <attachment>
**********
  methods  wd_cpifc_attachment
    returning
      value(Result) type ref to /inowits/iwci_p_upload_attach.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <dashboard>
**********
  methods  wd_cpifc_dashboard
    returning
      value(Result) type ref to /inowits/iwci_mdm_db.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <comment_object>
**********
  methods  wd_cpifc_comment_object
    returning
      value(Result) type ref to /inowits/iwci_p_comments_obj.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <config_adapter>
**********
  methods  wd_cpifc_config_adapter
    returning
      value(Result) type ref to /inowits/iwci_mdm_config.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <mass_alv>
**********
  methods  wd_cpifc_mass_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <mass_head_alv>
**********
  methods  wd_cpifc_mass_head_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <duplicate_alv>
**********
  methods  wd_cpifc_duplicate_alv
    returning
      value(Result) type ref to iwci_salv_wd_table.      "#EC NEEDED
**********
* @Returns:  <interface> controller of component <componentinterface>
*            of usage <sel_matnr>
**********
  methods  wd_cpifc_sel_matnr
    returning
      value(Result) type ref to iwci_wdr_select_options.      "#EC NEEDED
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
*            of usage  <attachment>
**********
  methods  wd_cpuse_attachment
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <dashboard>
**********
  methods  wd_cpuse_dashboard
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
*            of usage  <config_adapter>
**********
  methods  wd_cpuse_config_adapter
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <mass_alv>
**********
  methods  wd_cpuse_mass_alv
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <mass_head_alv>
**********
  methods  wd_cpuse_mass_head_alv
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
*            of usage  <create_ui>
**********
  methods  wd_cpuse_create_ui
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
**********
* @Returns:  component <COMPONENTINTERFACE>
*            of usage  <sel_matnr>
**********
  methods  wd_cpuse_sel_matnr
    returning
      value(Result) type ref to If_Wd_Component_Usage.  "#EC NEEDED
 
* +-------------------------------------------------------------------+
* |  global application properties                                    |
* +-------------------------------------------------------------------+

  aliases: 
    CLOSE_WINDOW  for  IG_COMPONENTCONTROLLER~CLOSE_WINDOW.
  aliases: 
    C_WINDOW  for  IG_COMPONENTCONTROLLER~C_WINDOW.
  aliases: 
    GS_MAST  for  IG_COMPONENTCONTROLLER~GS_MAST.
  aliases: 
    GT_MBX_DEL  for  IG_COMPONENTCONTROLLER~GT_MBX_DEL.
  aliases: 
    GT_MMX  for  IG_COMPONENTCONTROLLER~GT_MMX.
  aliases: 
    GT_RECEIVERS  for  IG_COMPONENTCONTROLLER~GT_RECEIVERS.
  aliases: 
    GT_STKO  for  IG_COMPONENTCONTROLLER~GT_STKO.
  aliases: 
    GT_STPO  for  IG_COMPONENTCONTROLLER~GT_STPO.
  aliases: 
    GT_STPO_VAR  for  IG_COMPONENTCONTROLLER~GT_STPO_VAR.
  aliases: 
    GT_SUCC  for  IG_COMPONENTCONTROLLER~GT_SUCC.
  aliases: 
    GV_APPID  for  IG_COMPONENTCONTROLLER~GV_APPID.
  aliases: 
    GV_BOM  for  IG_COMPONENTCONTROLLER~GV_BOM.
  aliases: 
    GV_COPY_B  for  IG_COMPONENTCONTROLLER~GV_COPY_B.
  aliases: 
    GV_COPY_MAT  for  IG_COMPONENTCONTROLLER~GV_COPY_MAT.
  aliases: 
    GV_COPY_STLAN  for  IG_COMPONENTCONTROLLER~GV_COPY_STLAN.
  aliases: 
    GV_COPY_WERKS  for  IG_COMPONENTCONTROLLER~GV_COPY_WERKS.
  aliases: 
    GV_C_LEVEL  for  IG_COMPONENTCONTROLLER~GV_C_LEVEL.
  aliases: 
    GV_FLAG  for  IG_COMPONENTCONTROLLER~GV_FLAG.
  aliases: 
    GV_INIT_MAIL  for  IG_COMPONENTCONTROLLER~GV_INIT_MAIL.
  aliases: 
    GV_LEVEL  for  IG_COMPONENTCONTROLLER~GV_LEVEL.
  aliases: 
    GV_LEVEL_NEW  for  IG_COMPONENTCONTROLLER~GV_LEVEL_NEW.
  aliases: 
    GV_MAST  for  IG_COMPONENTCONTROLLER~GV_MAST.
  aliases: 
    GV_MATNR1  for  IG_COMPONENTCONTROLLER~GV_MATNR1.
  aliases: 
    GV_M_ATTACH  for  IG_COMPONENTCONTROLLER~GV_M_ATTACH.
  aliases: 
    GV_M_COMM  for  IG_COMPONENTCONTROLLER~GV_M_COMM.
  aliases: 
    GV_RETURN  for  IG_COMPONENTCONTROLLER~GV_RETURN.
  aliases: 
    GV_STLAL  for  IG_COMPONENTCONTROLLER~GV_STLAL.
  aliases: 
    GV_TRANS  for  IG_COMPONENTCONTROLLER~GV_TRANS.
  aliases: 
    GV_VARIENT_FLAG  for  IG_COMPONENTCONTROLLER~GV_VARIENT_FLAG.
  aliases: 
    GV_WD_CONTEXT  for  IG_COMPONENTCONTROLLER~GV_WD_CONTEXT.
  aliases: 
    GV_WERKS  for  IG_COMPONENTCONTROLLER~GV_WERKS.
  aliases: 
    GV_WERKS1  for  IG_COMPONENTCONTROLLER~GV_WERKS1.
  aliases: 
    GV_WID  for  IG_COMPONENTCONTROLLER~GV_WID.
  aliases: 
    GV_WINDOW  for  IG_COMPONENTCONTROLLER~GV_WINDOW.
  aliases: 
    GV_WORKITEM_ID  for  IG_COMPONENTCONTROLLER~GV_WORKITEM_ID.
  aliases: 
    LS_MAST  for  IG_COMPONENTCONTROLLER~LS_MAST.
  aliases: 
    LT_NODE  for  IG_COMPONENTCONTROLLER~LT_NODE.
  aliases: 
    LV_TRANSID  for  IG_COMPONENTCONTROLLER~LV_TRANSID.
  aliases: 
    M_HANDLER  for  IG_COMPONENTCONTROLLER~M_HANDLER.
  aliases: 
    STS_FLAG  for  IG_COMPONENTCONTROLLER~STS_FLAG.
  aliases: 
    TABNAME  for  IG_COMPONENTCONTROLLER~TABNAME.
  aliases: 
    TABSTRIP  for  IG_COMPONENTCONTROLLER~TABSTRIP.
  aliases: 
    TAB_DES  for  IG_COMPONENTCONTROLLER~TAB_DES.
  aliases: 
    W_SELECT_OPTIONS  for  IG_COMPONENTCONTROLLER~W_SELECT_OPTIONS.
* +-------------------------------------------------------------------+
* |  application properties                                           |
* +-------------------------------------------------------------------+

endinterface.
*=====================================================================*
* Class: CL_COMPONENTCONTROLLER_Ctr
* Purp.: definitions for application defined methods of controller
*        COMPONENTCONTROLLER (COMPONENT)
* UDate: 20261208 160516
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
  methods APPROVE_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods APPR_MAIL
    importing
      LT_RETU  type Bapiret2_T optional
      LT_TABLE  type Table optional
      LV_CREATOR  type Sww_Objid optional  ."#EC NEEDED
  methods ATTACH
    importing
      IV_FINAL  type Boolean optional
      LV_TRANSID  type String   ."#EC NEEDED
  methods BAPI_CHG_UPDATE
    importing
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_SUBJECT  type String
      EV_FINAL  type Char1
      EV_MSG  type String
      EV_INIT_MAIL  type String  ."#EC NEEDED
  methods BAPI_OLD
    importing
      IV_STATUS  type String 
    exporting
      EV_FINAL  type Char1  ."#EC NEEDED
  methods BAPI_UPDATE
    importing
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_SUBJECT  type String
      EV_FINAL  type Char1
      EV_MSG  type String
      EV_INIT_MAIL  type String  ."#EC NEEDED
  methods BAPI_UPDATE_MLB
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_MSG  type String
      EV_SUBJECT  type String
      EV_MAIL_INIT  type String
      EV_FINAL  type Char1  ."#EC NEEDED
  methods BAPI_UPDATE_TEMP
    importing
      IV_STATUS  type String 
    exporting
      EV_FINAL  type Char1  ."#EC NEEDED
  methods BOM_GP_INIT  ."#EC NEEDED
  methods CARRY_MASS_CNG  ."#EC NEEDED
  methods CHANGE_BOM
    returning
      value(LS_MAST)  type /inowits/mb_Mast  ."#EC NEEDED
  methods CHANGE_GET_DATA  ."#EC NEEDED
  methods CHANGE_UPDATE
    importing
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_MSG  type String
      EV_INIT_MAIL  type String
      EV_SUBJECT  type String  ."#EC NEEDED
  methods COPY_SEL_VARIENT  ."#EC NEEDED
  methods CREATE_ALERT
    importing
      LT_KEY_VALUES  type Table 
      LT_RECEIVERS  type Table 
      LV_TEMPLATE  type /inowits/template optional  ."#EC NEEDED
  methods CREATE_COMM
    importing
      LV_TRANSID  type String   ."#EC NEEDED
  methods CREATE_DYN_NODE_ALV
    importing
      LV_TAB_DEF  type Char1 optional
    exporting
      ET_COMP_TAB  type Cl_Abap_Structdescr=>Component_Table  ."#EC NEEDED
  methods CREATE_DYN_NODE_HAEDER  ."#EC NEEDED
  methods EMAMI_VALIDATION
    exporting
      LV_ERROR  type Boolean  ."#EC NEEDED
  methods GET_APPID
    exporting
      LV_APP  type /inowits/mdm_App_Id  ."#EC NEEDED
  methods GET_DATA
    importing
      IO_NODE  type ref to If_Wd_Context_Node 
      LV_FLAG1  type Boolean optional
      LV_LEAD  type Char1 optional
    exporting
      ED_ERROR_MESSAGE  type String
      ET_FCAT  type Lvc_T_Fcat
      EO_DATA  type ref to Data  ."#EC NEEDED
  methods GET_DATA_DB
    importing
      IV_READ  type Char1 optional
      LV_TRANSID  type /inowits/transid   ."#EC NEEDED
  methods GET_DATA_MBX
    importing
      IV_LVL  type Char3 
      IV_TRANSID  type /inowits/transid   ."#EC NEEDED
  methods GET_MLB_BUFFER  ."#EC NEEDED
  methods GET_MLB_ZTABLE  ."#EC NEEDED
  methods GET_NODE_ATTRIBUTE  ."#EC NEEDED
  methods GET_NODE_DATA_TYPE
    importing
      IO_NODE_INFO  type ref to If_Wd_Context_Node_Info 
      LV_FLAG1  type Boolean optional
    exporting
      ED_ERROR_MESSAGE  type String
      ET_FCAT  type Lvc_T_Fcat
      LV_FLAG  type Boolean
      EO_DATA  type ref to Data  ."#EC NEEDED
  methods GET_NODE_INFO
    importing
      IO_NODE_NAME  type String 
      IO_PARENT_NODE  type ref to If_Wd_Context_Node optional
    exporting
      ED_ERROR_MESSAGE  type String
      EO_NODE  type ref to If_Wd_Context_Node
      EO_NODE_INFO  type ref to If_Wd_Context_Node_Info  ."#EC NEEDED
  methods GET_PLANT  ."#EC NEEDED
  methods GET_REVIEW_DATA
    importing
      LV_TRANSID  type /inowits/transid optional  ."#EC NEEDED
  methods GET_TRANSACTION
    returning
      value(TRANSID)  type /inowits/transid  ."#EC NEEDED
  methods GET_VAR_BOM_DETAILS  ."#EC NEEDED
  methods HEADER_VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods INACTIVE_PLANTS  ."#EC NEEDED
  methods INIT_ATTACH
    importing
      LV_TRANSID  type String   ."#EC NEEDED
  methods INIT_OBJ
    importing
      LV_TRANSID  type String   ."#EC NEEDED
  methods MAKE_VIEWS_READ_ONLY  ."#EC NEEDED
  methods MASS_CHG_READ  ."#EC NEEDED
  methods MBX_DELETE  ."#EC NEEDED
  methods MBX_INSERT  ."#EC NEEDED
  methods PLANT_GET_DATA  ."#EC NEEDED
  methods PLNT_BAPI_UPDATE  ."#EC NEEDED
  methods PLNT_SUBMIT  ."#EC NEEDED
  methods PLNT_UPDATE
    importing
      IV_STATUS  type String   ."#EC NEEDED
  methods PLNT_VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods READ_COMMENT
    exporting
      EV_COMMENT  type String  ."#EC NEEDED
  methods REJECT_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods RESUBMIT  ."#EC NEEDED
  methods RESUBMIT_CHG  ."#EC NEEDED
  methods RE_ARRANGE_ITEM  ."#EC NEEDED
  methods SAVE_MLB_ZTABLE
    exporting
      EV_ERROR  type Boolean  ."#EC NEEDED
  methods SELECT_DESELECT
    importing
      LV_SELECT  type Boolean   ."#EC NEEDED
  methods SENDBACK_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods SEND_APPR_MAIL
    importing
      IT_CONTENT  type Soli_Tab optional
      IV_RECEIVER  type Adr6-smtp_Addr optional
      IV_SENDER  type Adr6-smtp_Addr optional
      IV_SUBJECT  type So_Obj_Des optional
      LT_RETU  type Bapiret2_T optional
      LT_TABLE  type Table optional
    exporting
      ES_RETURN  type Bapiret2  ."#EC NEEDED
  methods SEND_MAIL  ."#EC NEEDED
  methods SET_INDICATOR
    importing
      IT_CHILD_NODES  type Wdr_Context_Child_Map 
      IT_NODE  type /inowits/mdm_Rule_Node_Tt optional
      IV_APPID  type /inowits/wf_App_Id optional
      IV_VIEWNAME  type String 
      IV_WD_VIEW  type ref to If_Wd_View 
      IV_FIRST_TIME  type Wdy_Boolean optional  ."#EC NEEDED
  methods SET_MASS_TABLE  ."#EC NEEDED
  methods SET_STPO_FROM_MLB  ."#EC NEEDED
  methods SIMULATE
    exporting
      EV_SUBJECTA  type String
      LV_ERROR  type Boolean  ."#EC NEEDED
  methods SORT_ITEM  ."#EC NEEDED
  methods SUBMIT  ."#EC NEEDED
  methods SUBMIT_CHG  ."#EC NEEDED
  methods SUBMIT_MASS_CHG
    exporting
      LV_ERROR  type Char1  ."#EC NEEDED
  methods UPDATE
    importing
      IV_PROCESS  type String 
      IV_STATUS  type String 
    exporting
      ET_MAIL_ID  type /inowits/m_Mail_Id_Tt
      EV_MSG  type String
      EV_INIT_MAIL  type String
      EV_SUBJECT  type String  ."#EC NEEDED
  methods VALIDATE_RECURSIVE
    importing
      LV_MATNR_HEAD  type Matnr 
      IV_IDNRK  type Matnr optional
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
  methods VALIDATION  ."#EC NEEDED
  methods VALIDATION_MBX
    exporting
      EV_ERR  type Char1  ."#EC NEEDED
  methods VAL_CHANGE_BAPI
    exporting
      LV_ERR  type Boolean  ."#EC NEEDED
  methods VARIENT_BOM_VALIDATION
    exporting
      EV_ERR  type Boolean  ."#EC NEEDED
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
* UDate: 20261208 160516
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

method WDDOINIT .


************Added by veera for production Version

  DATA lv_param TYPE        string.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.


  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).

  lv_param  = wdr_task=>client_window->get_parameter( 'MATNR' ).

  ls_mast-matnr = lv_param.

  wd_this->gv_matnr1 = lv_param.

  CLEAR lv_param.

  lv_param = wdr_task=>client_window->get_parameter( 'WERKS' ).

  ls_mast-werks = lv_param.

  wd_this->gv_werks1 = lv_param.

  CLEAR lv_param.

  lv_param = wdr_task=>client_window->get_parameter( 'STLAN' ).

  ls_mast-stlan = lv_param.

  CLEAR lv_param.

  lv_param = wdr_task=>client_window->get_parameter( 'STLAL' ).

  ls_mast-stlal = lv_param.

  lo_el_mast->set_static_attributes(
     static_attributes = ls_mast ).


endmethod.

METHOD wddopostprocessing .

  wd_this->make_views_read_only( ).

ENDMETHOD.

METHOD approve_mass_chg .
  FIELD-SYMBOLS: <fs_data>  TYPE table.

  DATA lv_next_lvl    TYPE                char1.

  DATA lt_mmx TYPE TABLE OF /inowits/mdm_mmx.
  DATA ls_mmx TYPE          /inowits/mdm_mmx.

  DATA lo_api_controller  TYPE REF TO if_wd_controller.
  DATA lo_message_manager TYPE REF TO if_wd_message_manager.

  DATA lt_ret             TYPE        bapiret2_t.
  DATA lt_return             TYPE        bapiret2_t.
  DATA ls_ret             LIKE LINE OF lt_ret.

  DATA iv_type1           TYPE         string.
  DATA iv_type2           TYPE         string.
  DATA iv_type3           TYPE         string.
  DATA lt_mass_no         TYPE         /inowits/mdm_mass_no_tt. " No.'s
  DATA ls_mass_no         TYPE         /inowits/mdm_mass_no_st.

  DATA lv_init_mail   TYPE string.
  DATA lt_mail        TYPE /inowits/m_mail_id_tt.
  DATA ls_mail        LIKE LINE OF lt_mail.

  DATA cl_mdm_mass        TYPE REF TO /inowits/mass_cng.

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1    TYPE wd_this->element_tabstrip1.
  DATA lv_tabname      TYPE char10.
  DATA lv_transid      TYPE /inowits/transid.
  DATA lv_app_id                TYPE              /inowits/m_trans-app_id.

  DATA lv_werks    TYPE /inowits/wf_gen_type. "werks_d.
  DATA lv_werks_c   TYPE string. "werks_d.
  DATA lv_stlan    TYPE /inowits/wf_gen_field.

  CONSTANTS c_x    TYPE c VALUE 'X'.

  DATA ls_level_def TYPE          /inowits/wf_def.
  DATA lt_level_def TYPE TABLE OF /inowits/wf_def.

  DATA lt_container TYPE TABLE OF swr_cont.
  DATA ls_container TYPE          swr_cont.

  DATA lv_level     TYPE          /inowits/wf_level.

  DATA lt_message  TYPE           /inowits/wf_msg_tt.
  DATA ls_message  LIKE LINE OF   lt_message.

  DATA lt_msg      TYPE           /inowits/wf_msg_tt.
  DATA ls_msg      LIKE LINE OF   lt_msg.

  DATA lv_nxt_lvl  TYPE c LENGTH 1.
  DATA lv_wi_id    TYPE swr_struct-workitemid.

  DATA lv_text     TYPE string.
  DATA lv_msg      TYPE string.
  DATA lv_sno      TYPE i.


  DATA comp_tab       TYPE         cl_abap_structdescr=>component_table.
  DATA comp_wa        LIKE LINE OF comp_tab.

  DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type

  DATA lt_names                   TYPE              wdr_context_attr_info_map.
  DATA ls_names                   LIKE LINE OF      lt_names.
  DATA lo_item                    TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  IF lo_el_key_data IS NOT INITIAL.
    lo_el_key_data->get_static_attributes(
      IMPORTING
        static_attributes = ls_key_data ).
  ENDIF.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.


  wd_this->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
                                        lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.

  IF lo_item IS NOT INITIAL.

    ln_nodeinfo = lo_item->get_node_info( ).

    CALL METHOD ln_nodeinfo->get_attributes
      RECEIVING
        attributes = lt_names.

  ENDIF.


  ASSIGN lo_item_data->* TO <fs_data>.

  DATA lv_query TYPE string.

  MOVE 'select IS INITIAL' TO lv_query.

  IF <fs_data> IS ASSIGNED.

    DELETE <fs_data> WHERE (lv_query).

  ENDIF.

  CLEAR lv_query.
  CONCATENATE 'VBKZ eq ' '''' 'D' '''' INTO lv_query RESPECTING BLANKS.

  IF wd_this->tabname EQ 'STPO'.
    IF <fs_data> IS ASSIGNED.

      DELETE <fs_data> WHERE (lv_query).

    ENDIF.
  ENDIF.


  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  CREATE OBJECT cl_mdm_mass. " Create reference to class

  IF lo_el_tabstrip1 IS NOT INITIAL.

    lo_el_tabstrip1->get_static_attributes(
      IMPORTING
        static_attributes = ls_tabstrip1 ).

    lv_tabname = ls_tabstrip1-tables.
  ELSE.

    lv_tabname = wd_this->tabname.

  ENDIF.

  DATA lv_appid TYPE /inowits/mdm_app_id VALUE 'MBX'.

  MOVE ls_key_data-werks TO lv_werks.   " Plant
  MOVE ls_key_data-werks TO lv_werks_c.   " Plant
  MOVE ls_key_data-stlan TO lv_stlan.  "usage

  DATA lv_trans_id TYPE /inowits/transid.

  lv_trans_id = wd_this->gv_trans.

  MOVE wd_this->gv_trans TO lv_transid.

  ls_tabstrip1-tables =  wd_this->tabname.

  cl_mdm_mass->create_data(
       EXPORTING
         iv_app_typ = lv_appid
         it_tab_det = <fs_data>
         iv_tabname = lv_tabname
         lv_trans = lv_transid
          it_stpo_del = wd_this->gt_mbx_del
       IMPORTING
         ev_transid = lv_transid  ).

  COMMIT WORK.


  DATA lv_tab TYPE char40.

  CONCATENATE '/INOWITS/MB_' ls_tabstrip1-tables INTO lv_tab.

  lv_sno  = 1.

  LOOP AT lt_names INTO ls_names.

    lv_sno = lv_sno + 1.
    ls_mmx-app_id = 'MBX'.
    ls_mmx-sno    = lv_sno.
    ls_mmx-transid = lv_transid.
    ls_mmx-fieldname = ls_names-name.
    ls_mmx-rollname  = ls_names-type_name.
    ls_mmx-tab_name  = ls_tabstrip1-tables.
    ls_mmx-ztab_name = lv_tab.

    APPEND ls_mmx TO lt_mmx.
    CLEAR ls_mmx.
  ENDLOOP.

  MODIFY /inowits/mdm_mmx FROM TABLE lt_mmx.

  cl_mdm_mass->stnd_update(
  EXPORTING
    iv_transid = lv_transid
    iv_app_typ = 'MBX'
  IMPORTING
    et_return  = lt_ret
    et_mass_no = lt_mass_no  ).


  READ TABLE lt_ret INTO ls_ret WITH KEY type = 'E'.

  IF sy-subrc EQ 0.

    LOOP AT  lt_ret INTO ls_ret WHERE type EQ 'S'.

      CALL METHOD lo_message_manager->report_success
        EXPORTING
          message_text = ls_ret-message.

    ENDLOOP.


    LOOP AT  lt_ret INTO ls_ret WHERE type EQ 'E'.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = ls_ret-message.

      lv_error = 'X'.

    ENDLOOP.

*  ENDIF.

*  IF sy-subrc NE 0 AND lv_error IS INITIAL.

  ELSE.

    lv_trans_id = lv_transid.
    wd_this->gv_trans = lv_transid.

    SHIFT lv_trans_id LEFT DELETING LEADING '0'.


    CONCATENATE 'Mass BOM Change Req. from'
                sy-uname
                'Plant'
                lv_werks
                'has reviewed with ref. to trans ID'
                lv_trans_id
                'is waiting for approval'
           INTO lv_text SEPARATED BY space.


    CALL METHOD /inowits/cl_wf=>complete
      EXPORTING
        iv_workitem_id       = wd_this->gv_wid
        iv_workitem_text     = lv_text
      IMPORTING
        et_message           = lt_message
        ev_is_next_lvl       = lv_nxt_lvl
        ev_initiator_mail_id = lv_init_mail
        et_mail_id           = lt_mail.

    READ TABLE lt_message INTO ls_message WITH KEY msg_type = 'E'.

    IF sy-subrc EQ 0.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = ls_message-line.

      lv_error = 'X'.

      EXIT.
    ELSE.

      DATA lv_trans TYPE string.

      lv_trans = lv_transid.

      wd_this->create_comm( lv_transid = lv_trans ).
      wd_this->attach( lv_transid = lv_trans ).

      DATA lv_creator TYPE sww_objid.
      DATA lv_top_wi_id TYPE sww_wiid.

      SELECT SINGLE top_wi_id
        FROM /inowits/m_trans
        INTO lv_top_wi_id
        WHERE transid = wd_this->gv_trans.

      SELECT SINGLE wi_creator
        FROM swwwihead
        INTO lv_creator
        WHERE wi_type EQ 'F'
        AND wi_id EQ lv_top_wi_id.

      wd_this->appr_mail(
        lt_retu = lt_ret                       " bapiret2_t
       lt_table = <fs_data>                   " table
       lv_creator =  lv_creator                     " sww_objid
      ).

    ENDIF.


  ENDIF.

ENDMETHOD.

METHOD appr_mail .

  DATA: ls_return     TYPE bapiret2.
  DATA: lv_receiver   TYPE adr6-smtp_addr  .
  DATA: lv_subject    TYPE so_obj_des.
  DATA: lt_content    TYPE soli_tab.
  DATA: ls_content    TYPE soli.
  DATA: lv_sender     TYPE adr6-smtp_addr.
  DATA  lv_s_adr      TYPE string.
  DATA  lv_uname      TYPE string.

  DATA  lo_api_controller      TYPE REF TO if_wd_controller.
  DATA  lo_message_manager     TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  CLEAR ls_content.
  ls_content-line = 'Dear Sir/Madam,'.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = ' '.
  APPEND ls_content TO lt_content.

  DATA lv_transid TYPE /inowits/transid.

  lv_transid = wd_this->gv_tranS.

  SHIFT lv_transid LEFT DELETING LEADING '0'.

  CLEAR ls_content.
  CONCATENATE 'Mass material change request has been approved with ref. to trans id' lv_transid
  INTO ls_content-line SEPARATED BY space.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = ' '.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = 'Please find the attached document of mass material change document with status'.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = ' '.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = 'Regards'.
  APPEND ls_content TO lt_content.

*    lv_uname = sy-uname.
  CLEAR ls_content.
  ls_content-line = 'SAP'.                 "lv_uname.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = 'Note: This is autogenerated mail. Do not reply '.
  APPEND ls_content TO lt_content.

  CLEAR ls_content.
  ls_content-line = '_________________________________________________ '.
  APPEND ls_content TO lt_content.

  CONCATENATE 'Mass material change req. ref to. trans id'
              lv_transid INTO lv_subject SEPARATED BY space . "'Simple Email'

  DATA ls_usr21 TYPE usr21.
  DATA lv_creator1 TYPE sy-uname.
  DATA lv_mail_id TYPE ad_smtpadr.

  MOVE lv_creator TO lv_creator1.


  SELECT SINGLE *
    FROM usr21
    INTO  ls_usr21
    WHERE bname EQ lv_creator1.

  IF sy-subrc EQ 0.

    SELECT SINGLE smtp_addr
       FROM adr6
       INTO lv_mail_id
      WHERE persnumber EQ ls_usr21-persnumber
        AND addrnumber EQ ls_usr21-addrnumber
        AND flgdefault EQ 'X'.
  ENDIF.
  lv_receiver = lv_mail_id.
  CLEAR: ls_usr21.

  SELECT SINGLE *
  FROM usr21
  INTO  ls_usr21
  WHERE bname EQ sy-uname.

  IF sy-subrc EQ 0.

    SELECT SINGLE smtp_addr
       FROM adr6
       INTO lv_mail_id
      WHERE persnumber EQ ls_usr21-persnumber
        AND addrnumber EQ ls_usr21-addrnumber
        AND flgdefault EQ 'X'.
  ENDIF.

  lv_sender = lv_mail_id.

*  wd_comp_controller->send_mail1(
*  EXPORTING
*    iv_receiver  =   lv_receiver
*    iv_subject  =    lv_subject
*    it_content  =     lt_content
*    iv_sender    =  lv_sender
*  IMPORTING                                                                                                                                  "  E-Mail Address
*    es_return   = ls_return ) .
  wd_this->send_appr_mail(
    EXPORTING
      it_content  = lt_content                     " soli_tab
      iv_receiver = lv_receiver                    " adr6-smtp_addr
      iv_sender   = lv_sender                      " adr6-smtp_addr
      iv_subject  = lv_subject                     " so_obj_des
      lt_retu     = lt_retu                        " bapiret2_t
*        lt_mat_num  = lt_mat_num                     " /inowits/mdm_mass_no_tt
      lt_table    = lt_table
*        lt_asset_details = lt_asset_details

    IMPORTING
      es_return   = ls_return                      " bapiret2
  ).

  IF ls_return-type EQ 'E'.
***    CALL METHOD lo_message_manager->report_error_message  "commented by vishali on 16/11/2017
***      EXPORTING
***        message_text = ls_return-message.
    EXIT.

  ENDIF.

ENDMETHOD.

METHOD attach .

  DATA lv_uname           TYPE          string.
  DATA l_comp_usage       TYPE REF TO   if_wd_component_usage.
  DATA lv_obj_id          TYPE          string.
  DATA lv_obj_key         TYPE          swo_typeid.
  DATA lv_matnr           TYPE          matnr.

  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

  lo_cmp_usage =   wd_this->wd_cpuse_attachment( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lv_uname = sy-uname.

  wd_this->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  lv_obj_id = lv_transid.

  IF iv_final IS INITIAL.
    wd_this->gv_m_attach->attach_dms(
       iv_app_name   = 'BOM'
       iv_object_id  = lv_obj_id
       iv_is_final = iv_final
       iv_username   = lv_uname ).

  ENDIF.

ENDMETHOD.

METHOD bapi_chg_update .

  TYPES : BEGIN OF ty_marc,
            matnr TYPE matnr,
            werks TYPE werks_d,
          END OF ty_marc.

  DATA lt_marc TYPE TABLE OF ty_marc.
  DATA ls_marc TYPE ty_marc.

  DATA ln_mast        TYPE REF TO if_wd_context_node.
  DATA le_mast        TYPE REF TO if_wd_context_element.
  DATA ls_mast        TYPE        wd_this->element_mast.
  DATA lt_mast        TYPE        wd_this->elements_mast.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpu TYPE REF TO if_wd_context_node.
  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE        wd_this->element_stpu.
  DATA lt_stpu TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.
  DATA lt_stko TYPE        wd_this->elements_stko.

  DATA lv_trans TYPE       /inowits/transid.
  DATA lv_num   TYPE        string.

  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.

  DATA lo_mast TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st TYPE /inowits/mb_mast_st.
  DATA ls_stko_st TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st TYPE /inowits/mb_stpu_st.

  DATA lv_draft   TYPE i.
  DATA lt_tline TYPE TABLE OF tline.
  DATA lt_tline1 TYPE TABLE OF tline.
  DATA lt_tline3 TYPE TABLE OF tline.
  DATA ls_tline TYPE tline.

  DATA ls_mast_st1 TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1 TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1 TYPE /inowits/mb_stpu_st.

  DATA ls_header    TYPE cad_bicsk.
  DATA ls_return    TYPE cad_return-value.
  DATA ls_message   TYPE message-msgtx.
  DATA lt_bom_item  TYPE TABLE OF cad_bom_item.
  DATA lt_bom_item1  TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item  TYPE          cad_bom_item.
  DATA ls_bom_item1  TYPE          cad_bom_item.
  DATA lt_sub_item1  TYPE TABLE OF cssubitem.
  DATA lt_sub_item  TYPE TABLE OF cssubitem.
  DATA ls_sub_item  TYPE          cssubitem.
  DATA ls_sub_item1  TYPE          cssubitem.
  DATA lt_dms_class1 TYPE TABLE OF cls_charac.
  DATA lt_dms_class TYPE TABLE OF cls_charac.
  DATA lt_sap_field TYPE TABLE OF rfcdmsdata.
  DATA lt_sap_field1 TYPE TABLE OF rfcdmsdata.

  DATA lv_gen_type TYPE /inowits/wf_gen_type.
  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.
  DATA lv_workitem_text_init    TYPE string.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.

  DATA lv_stlnr TYPE stpo-stlnr.

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  lv_trans = wd_this->gv_trans.

  CALL METHOD /inowits/cl_wf=>get_final
    EXPORTING
      iv_workitem_id = wd_this->gv_workitem_id
    IMPORTING
      ev_is_final    = ev_final.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
    EXPORTING
      input  = lv_mat
    IMPORTING
      output = lv_mat.

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->update
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  le_stko = ln_stko->get_element( ).

  le_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.


  CALL METHOD lo_stko->update
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.


  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  le_stpo = ln_stpo->get_element( ).


  CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
    EXPORTING
      i_material        = ls_mast-matnr
      i_plant           = ls_mast-werks
      i_bom_alternative = ls_mast-stlal
      i_bom_type        = ls_mast-stlan
*     I_CHANGE_NUMBER   = ' '
*     I_VALID_FROM      =
*     I_REVISION_LEVEL  = ' '
      i_display_flag    = ' '
    IMPORTING
      e_return          = ls_return
      e_message         = ls_message
*     E_MESSAGE_LEN     =
      e_bom_header      = ls_header
    TABLES
      bom_item          = lt_bom_item1
      bom_sub_item      = lt_sub_item1
      dms_class_data    = lt_dms_class
      sap_field_data    = lt_sap_field.

  APPEND LINES OF lt_sub_item1 TO lt_sub_item.
*  lt_bom_item = lt_bom_item1.

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  ln_stpo_in = wd_context->get_child_node( name = wd_this->wdctx_stpo_in ).
  le_stpo_in = ln_stpo_in->get_element( ).

  LOOP AT lt_stpo INTO ls_stpo.

    le_stpo         = ln_stpo->get_element( sy-tabix ).

    IF ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      "Added by Abhi on 19/Mar/16.

      le_stpo_in         = ln_stpo_in->get_element( sy-tabix ).
      "End.
      "Added by Abhi on 19/Mar/16.
      IF le_stpo_in IS NOT INITIAL.

        le_stpo_in->get_static_attributes(
          IMPORTING
            static_attributes = ls_stpo_in ).

        IF ls_stpo_in-potx1 IS NOT INITIAL OR ls_stpo_in-roms1 IS NOT INITIAL.
*        move-corresponding ls_stpo_in to ls_stpo. "Commented on 19/Mar/16 for same Component passed to bapi
          MOVE ls_stpo_in-potx1 TO ls_stpo-potx1.
          MOVE ls_stpo_in-roms1 TO ls_stpo-roms1.
        ENDIF.
      ENDIF. "Added on 19/Mar/16

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
      ls_stpo_st-transid = lv_trans.

      IF ls_stpo_st-stlkn IS INITIAL.

        CLEAR lv_num.

        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.

        MOVE lv_num TO ls_stpo_st-stlkn.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKN'
            value = ls_stpo_st-stlkn ).

      ENDIF.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->update
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_bom_item.
      IF ls_bom_item-meins = 'ST'.
        MOVE 'PC' TO ls_bom_item-meins.
      ENDIF.
      IF ( ls_bom_item-postp = 'D' AND ls_bom_item-upskz = 'X' ) OR ( ls_bom_item-postp = 'T' AND ls_bom_item-upskz = 'X' ).

        MOVE ' ' TO ls_bom_item-upskz.

      ENDIF.
      IF ls_bom_item-avoau = ' 0.00'.
        MOVE ' ' TO ls_bom_item-avoau.
      ENDIF.

      IF ls_bom_item-ausch = ' 0.00'.
        MOVE ' ' TO ls_bom_item-ausch.
      ENDIF.

      IF ls_bom_item-nlfzt = ' 0'.
        MOVE ' ' TO ls_bom_item-nlfzt.
      ENDIF.
      IF ls_bom_item-nlfzv = '  0'.
        MOVE ' ' TO ls_bom_item-nlfzv.
      ENDIF.
      MOVE ' ' TO ls_bom_item-roame.
      MOVE ' ' TO ls_bom_item-sanfe.

      MOVE '' TO ls_bom_item-sanin.
      APPEND ls_bom_item TO lt_bom_item.
*      MOVE LS_STPO-ITEM_TEXT TO TLINE.
*      LOOP AT lt_stpu INTO ls.
*
*      ENDLOOP.
      CLEAR: ls_tline.
      MOVE ls_stpo_st-item_text TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.
      APPEND ls_tline TO lt_tline3.

      CLEAR : ls_stpo,ls_bom_item,ls_stpo_in. "ls_stpo_st "Added on 17.11.2016

    ENDIF.

  ENDLOOP.

  ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
  le_stpu = ln_stpu->get_element( ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).


  DELETE ADJACENT DUPLICATES FROM lt_stpu .

  LOOP AT lt_stpu INTO ls_stpu.

    IF ls_stpu-upmng IS NOT INITIAL.

      MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
      ls_stpu_st-transid = lv_trans.

      CREATE OBJECT lo_stpu.

      CALL METHOD lo_stpu->update
        EXPORTING
          i_stpu   = ls_stpu_st
        IMPORTING
          e_return = ls_stpu_ret.

      IF ls_stpu_st-item = '10'.
*        MOVE ls_stpu-sitem TO ls_sub_item-posid.
        MOVE '0001' TO ls_sub_item-posid.

        CALL FUNCTION 'CONVERSION_EXIT_NUMCV_INPUT'
          EXPORTING
            input  = ls_sub_item-posid
          IMPORTING
            output = ls_sub_item-posid.

      ELSEIF ls_stpu_st-item = '20'.

        MOVE '0002' TO ls_sub_item-posid.

        CALL FUNCTION 'CONVERSION_EXIT_NUMCV_INPUT'
          EXPORTING
            input  = ls_sub_item-posid
          IMPORTING
            output = ls_sub_item-posid.

      ELSEIF ls_stpu_st-item = '30'.
        MOVE '0003' TO ls_sub_item-posid.
        CALL FUNCTION 'CONVERSION_EXIT_NUMCV_INPUT'
          EXPORTING
            input  = ls_sub_item-posid
          IMPORTING
            output = ls_sub_item-posid.

      ENDIF.

      MOVE-CORRESPONDING ls_stpu TO ls_sub_item.
      APPEND ls_sub_item TO lt_sub_item.

    ENDIF.

  ENDLOOP.

*  CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE'
*    EXPORTING
*      iv_trans_id = lv_trans
*      iv_role_id  = '3'.

*****************************************
*
*  CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
*    EXPORTING
*      i_material        = ls_mast-matnr
*      i_plant           = ls_mast-werks
*      i_bom_alternative = ls_mast-stlal
*      i_bom_type        = ls_mast-stlan
**     I_CHANGE_NUMBER   = ' '
**     I_VALID_FROM      =
**     I_REVISION_LEVEL  = ' '
*      i_display_flag    = ' '
*    IMPORTING
*      e_return          = ls_return
*      e_message         = ls_message
**     E_MESSAGE_LEN     =
*      e_bom_header      = ls_header
*    TABLES
*      bom_item          = lt_bom_item
*      bom_sub_item      = lt_sub_item
*      dms_class_data    = lt_dms_class
*      sap_field_data    = lt_sap_field.
*
*
  IF iv_status EQ 'SUBMIT'.


    IF ev_final EQ 'X'.

      MOVE ls_mast-matnr TO ls_header-matnr.
      MOVE ls_mast-werks TO ls_header-werks.
      MOVE ls_mast-stlan TO ls_header-stlan.
      MOVE ls_mast-exstl TO ls_header-exstl.
      MOVE ls_mast-stlal TO ls_header-stlal.
*      MOVE ls_mast-losvn TO ls_header-losvn.   "commented by vishali
*      MOVE ls_mast-losbs TO ls_header-losbs.

      ls_header-tcode = 'CS02'.

*  MOVE ls_stko_st-datuv TO
      IF ls_header-datuv IS INITIAL.
        CONCATENATE sy-datum+6(2)
                    sy-datum+4(2)
                    sy-datum+0(4)
                          INTO ls_header-datuv SEPARATED BY '.'.
      ENDIF.

      MOVE ls_stko_st-ztext TO ls_header-ztext.
      MOVE ls_stko_st-stlbe TO ls_header-stlbe.
      MOVE ls_stko_st-aennr TO ls_header-aennr.
      MOVE ls_stko_st-loekz TO ls_header-loekz.
*  MOVE ls_stko-bmein TO ls_header-bmein.
      MOVE ls_stko_st-bmeng TO ls_header-bmeng.
      MOVE ' ' TO ls_header-cadkz.
      MOVE ls_stko_st-labor TO ls_header-labor.
      MOVE ls_stko_st-stktx TO ls_header-stktx.

      MOVE ls_stko_st-losvn TO ls_header-losvn.  "added by vishali
      MOVE ls_stko_st-losbs TO ls_header-losbs.   "added by vishali

      CLEAR : ls_tline.
      MOVE ls_stko_st-bom_ltext TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.
      APPEND ls_tline TO lt_tline.

      CLEAR: ls_tline.
      MOVE ls_stko_st-bom_altext TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.
      APPEND ls_tline TO lt_tline1.

*  MOVE ls_stko-stlst TO
      "Commented by Abhi on 7/Jan/16.
*      ls_header-stlst = '01'.
      "End.
      "Added on 7/Jan/16.
      MOVE ls_stko_st-stlst TO ls_header-stlst.
      "End

      "Added on 17.11.2016 to solve addition of repeating operations while changing
      IF ls_stpo_st-stlnr IS NOT INITIAL.
        lv_stlnr = ls_stpo_st-stlnr.
      ELSEIF ls_mast_st-stlnr IS NOT INITIAL.
        lv_stlnr = ls_mast_st-stlnr.
      ENDIF.

      IF lv_stlnr IS NOT INITIAL.

        DATA lv_material    TYPE csap_mbom-matnr.
        DATA lv_plant       TYPE csap_mbom-werks.
        DATA lv_bom_usage   TYPE csap_mbom-stlan.
        DATA lv_alternative TYPE csap_mbom-stlal.
        DATA lv_valid_from TYPE csap_mbom-datuv.

        DATA ls_o_stko TYPE stko_api02.
        DATA lt_t_stpo TYPE TABLE OF stpo_api02.

        MOVE ls_mast_st-matnr TO lv_material.
        MOVE ls_mast_st-werks TO lv_plant.
        MOVE ls_mast_st-stlan TO lv_bom_usage.
        MOVE ls_mast_st-stlal TO lv_alternative.
        CONCATENATE sy-datum+6(2)
                    sy-datum+4(2)
                    sy-datum+0(4) INTO lv_valid_from SEPARATED BY '.'.

        CALL FUNCTION 'CSAP_MAT_BOM_OPEN'
          EXPORTING
            material    = lv_material
            plant       = lv_plant
            bom_usage   = lv_bom_usage
            alternative = lv_alternative
            valid_from  = lv_valid_from
          IMPORTING
            o_stko      = ls_o_stko
          TABLES
            t_stpo      = lt_t_stpo
          EXCEPTIONS
            error       = 1
            OTHERS      = 2.
        IF sy-subrc EQ 0.
          LOOP AT lt_t_stpo ASSIGNING FIELD-SYMBOL(<ls_t_stpo>).
            MOVE 'X' TO <ls_t_stpo>-fldelete.
            CALL FUNCTION 'CSAP_BOM_ITEM_MAINTAIN'
              EXPORTING
                i_stpo = <ls_t_stpo>
              EXCEPTIONS
                error  = 1
                OTHERS = 2.
          ENDLOOP.

          IF sy-subrc EQ 0.

            CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
              EXPORTING
                wait = 'X'.

            CALL FUNCTION 'CSAP_MAT_BOM_CLOSE'
              EXCEPTIONS
                error  = 1
                OTHERS = 2.
          ENDIF.

        ENDIF.


**        DELETE FROM stpo
**        WHERE stlty = 'M'
**        AND   stlnr = lv_stlnr
**        AND   stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = lv_stlnr
**                                                  AND stlty = 'M'
**                                                  AND stlal = ls_mast_st-stlal ).
**        COMMIT WORK.
**        CLEAR :lv_stlnr.
      ENDIF.

      "Ends on 17.11.2016
      DATA lv_bom TYPE string.
      "Changes by Jerald.

      CALL FUNCTION 'CAD_CHANGE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_header
*         I_AUTO_POSNR   = ' '
        IMPORTING
          e_return       = ls_return
          e_message      = ls_message
*         E_MESSAGE_LEN  =
*         E_BOM_HEADER   =
        TABLES
          bom_item       = lt_bom_item
          bom_sub_item   = lt_sub_item
          dms_class_data = lt_dms_class
          sap_field_data = lt_sap_field.

      IF ls_return = 0.

        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
          EXPORTING
            wait = 'X'.

        IF ls_header-stlst EQ '02'.
          wd_this->inactive_plants( ).
        ENDIF.
      ENDIF.

      IF ls_return = 0.

        SELECT SINGLE stlnr
          FROM mast
          INTO lv_bom
         WHERE matnr EQ ls_header-matnr
         AND stlal = ls_header-stlal        "added by abhishek
          AND stlan = ls_header-stlan.

        IF lv_bom IS NOT INITIAL.


          MOVE lv_bom TO wd_this->gv_bom.
          DATA thead TYPE thead.

          UPDATE stzu SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          thead-tdspras = 'EN'.
          thead-tdid = 'MZU'.
          CONCATENATE sy-mandt 'M' lv_bom INTO thead-tdname.
          thead-tdobject = 'BOM'.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead-tdid
              flanguage = thead-tdspras
              fname     = thead-tdname
              fobject   = thead-tdobject
*             SAVE_DIRECT       = 'X'
*             FFORMAT   = '*'
            TABLES
              flines    = lt_tline
*       EXCEPTIONS
*             NO_INIT   = 1
*             NO_SAVE   = 2
*             OTHERS    = 3
            .
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'SAVE_TEXT'
            EXPORTING
              client   = sy-mandt
              header   = thead
*             INSERT   = ' '
*             SAVEMODE_DIRECT       = ' '
*             OWNER_SPECIFIED       = ' '
*             LOCAL_CAT             = ' '
* IMPORTING
*             FUNCTION =
*             NEWHEADER             =
            TABLES
              lines    = lt_tline
            EXCEPTIONS
              id       = 1
              language = 2
              name     = 3
              object   = 4
              OTHERS   = 5.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          DATA thead1 TYPE thead.

          UPDATE stko SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          DATA ls_stko1 TYPE stko.
          DATA lv_stkoz TYPE cim_count.

          SELECT MAX( stkoz )
            FROM stko
            INTO lv_stkoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt stlty stlnr stlal stkoz
            FROM stko
            INTO ls_stko1
           WHERE stlnr = lv_bom
             AND stkoz = lv_stkoz.

          thead1-tdspras = 'EN'.
          thead1-tdid = 'MKO'.

          CONCATENATE ls_stko1-mandt ls_stko1-stlty ls_stko1-stlnr ls_stko1-stlal ls_stko1-stkoz  INTO thead1-tdname.
          thead1-tdobject = 'BOM'.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead1-tdid
              flanguage = thead1-tdspras
              fname     = thead1-tdname
              fobject   = thead1-tdobject
*             SAVE_DIRECT       = 'X'
*             FFORMAT   = '*'
            TABLES
              flines    = lt_tline1
*       EXCEPTIONS
*             NO_INIT   = 1
*             NO_SAVE   = 2
*             OTHERS    = 3
            .
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'SAVE_TEXT'
            EXPORTING
              client   = sy-mandt
              header   = thead1
*             INSERT   = ' '
*             SAVEMODE_DIRECT       = ' '
*             OWNER_SPECIFIED       = ' '
*             LOCAL_CAT             = ' '
* IMPORTING
*             FUNCTION =
*             NEWHEADER             =
            TABLES
              lines    = lt_tline1
            EXCEPTIONS
              id       = 1
              language = 2
              name     = 3
              object   = 4
              OTHERS   = 5.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.


          DATA thead2 TYPE thead.

          UPDATE stpo SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          DATA ls_stpo1 TYPE stpo.
          DATA lv_stpoz TYPE cim_count.

          SELECT MAX( stpoz )
            FROM stpo
            INTO lv_stpoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt stlty stlnr stlkn stpoz
            FROM stpo
            INTO ls_stpo1
           WHERE stlnr = lv_bom
             AND stpoz = lv_stpoz.

          thead2-tdspras = 'EN'.
          thead2-tdid = 'MPO'.

          CONCATENATE ls_stpo1-mandt ls_stpo1-stlty ls_stpo1-stlnr ls_stpo1-stlkn ls_stpo1-stpoz  INTO thead2-tdname.
          thead2-tdobject = 'BOM'.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead2-tdid
              flanguage = thead2-tdspras
              fname     = thead2-tdname
              fobject   = thead2-tdobject
*             SAVE_DIRECT       = 'X'
*             FFORMAT   = '*'
            TABLES
              flines    = lt_tline3
*       EXCEPTIONS
*             NO_INIT   = 1
*             NO_SAVE   = 2
*             OTHERS    = 3
            .
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.



          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

        ENDIF.


        CONCATENATE 'BOM Change Request for Material' lv_mat ',Plant'  lv_gen_type  'and Usage'  lv_usage 'with reference to transcation ID'  lv_trans 'is pending for Approval'  INTO lv_workitem_text_init.
        CONCATENATE 'Bill of Material Change Request has been Approved successfully.Reference transcation ID is'  lv_trans  INTO lv_msgty.

        lo_el_message->set_attribute(
        name =  `MSGTY`
        value = lv_msgty ).

        CALL METHOD /inowits/cl_wf=>complete
          EXPORTING
            iv_workitem_id       = wd_this->gv_workitem_id
            iv_workitem_text     = lv_workitem_text_init
          IMPORTING
            ev_initiator_mail_id = ev_init_mail
            et_mail_id           = et_mail_id.

        wd_this->gv_init_mail = ev_init_mail.  "added by vishali
        wd_this->gt_receivers = et_mail_id.  "added by vishali

        "Added on 24.11.2016
        CONCATENATE 'Bill of Material(transid-' lv_trans ')'
        INTO ev_subject SEPARATED BY space.
        CONCATENATE 'Bill of Material(BOM) Change request has been Approved. Transaction id-'
        lv_trans INTO ev_subject SEPARATED BY space.
        "Ends


      ELSE.

        MOVE ls_message TO wd_this->gv_return.

      ENDIF.

    ELSE.

      CONCATENATE 'BOM Change Request for Material' lv_mat ',Plant'  lv_gen_type  'and Usage'  lv_usage 'with reference to transcation ID'  lv_trans 'is pending for Approval'  INTO lv_workitem_text_init  SEPARATED BY space.

      CALL METHOD /inowits/cl_wf=>complete
        EXPORTING
          iv_workitem_id       = wd_this->gv_workitem_id
          iv_workitem_text     = lv_workitem_text_init
        IMPORTING
          ev_initiator_mail_id = ev_init_mail
          et_mail_id           = et_mail_id.

      wd_this->gt_receivers = et_mail_id.  "added by vishali
      "Added on 24.11.2016
      CONCATENATE 'Bill of Material(transid-' lv_trans ')'
      INTO ev_subject SEPARATED BY space.
      CONCATENATE 'Bill of Material(BOM) Change request has been Approved. Transaction id-'
      lv_trans INTO ev_subject SEPARATED BY space.
      "Ends

      CONCATENATE 'Bill of Material Change Request has been Approved successfully.Reference transcation ID is'  lv_trans  INTO lv_msgty  SEPARATED BY space.

      lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

    ENDIF.

  ELSEIF iv_status EQ 'SENDBACK'.

    CONCATENATE 'BOM Change Request for Material'  lv_mat  ',Plant'  lv_gen_type  'and Usage'   lv_usage   'with reference to transcation ID'  lv_trans  'has Sentback'  INTO lv_workitem_text_init   SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
        iv_workitem_text     = lv_workitem_text_init
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.


    "Added on 24.11.2016
    CONCATENATE 'Bill of Material(transid-' lv_trans ')'
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Change request has been Sentback from approver. Transaction id-'
    lv_trans INTO ev_subject SEPARATED BY space.
    "Ends
    CONCATENATE 'Bill of Material Change Request has been Sent Back.Reference transcation ID is'  lv_trans  INTO lv_msgty  SEPARATED BY space.

    lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).

  ELSEIF iv_status EQ 'REJECT'.

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.


    "Added on 24.11.2016
    CONCATENATE 'Bill of Material(transid-' lv_trans ')'
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Change request has been rejected from approver. Transaction id-'
    lv_trans INTO ev_subject SEPARATED BY space.
    "Ends
    CONCATENATE 'Bill of Material Change Request has been Rejected successfully.Reference transcation ID is'  lv_trans  INTO lv_msgty  SEPARATED BY space.

    lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).

  ENDIF.


ENDMETHOD.

method BAPI_OLD .

  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA ln_mast        TYPE REF TO if_wd_context_node.
  DATA le_mast        TYPE REF TO if_wd_context_element.
  DATA ls_mast        TYPE        wd_this->element_mast.
  DATA lt_mast        TYPE        wd_this->elements_mast.

  DATA ln_stpo        TYPE REF TO if_wd_context_node.
  DATA le_stpo        TYPE REF TO if_wd_context_element.
  DATA ls_stpo        TYPE        wd_this->element_stpo.
  DATA lt_stpo        TYPE        wd_this->elements_stpo.

  DATA ln_stpu        TYPE REF TO if_wd_context_node.
  DATA le_stpu        TYPE REF TO if_wd_context_element.
  DATA ls_stpu        TYPE        wd_this->element_stpu.
  DATA lt_stpu        TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in     TYPE REF TO if_wd_context_node.
  DATA le_stpo_in     TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in     TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in     TYPE        wd_this->elements_stpo_in.

  DATA ln_stko        TYPE REF TO if_wd_context_node.
  DATA le_stko        TYPE REF TO if_wd_context_element.
  DATA ls_stko        TYPE        wd_this->element_stko.
  DATA lt_stko        TYPE        wd_this->elements_stko.

  DATA lv_trans       TYPE        /inowits/transid.
  DATA lv_sub_item    TYPE        i.
  DATA lv_num         TYPE        string.

  DATA ls_mast_ret    TYPE bapiret2.
  DATA ls_stko_ret    TYPE bapiret2.
  DATA ls_stpo_ret    TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret    TYPE bapiret2.

  DATA lo_mast        TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko        TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo        TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu        TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st     TYPE /inowits/mb_mast_st.
  DATA ls_stko_st     TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st     TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st     TYPE /inowits/mb_stpu_st.

  DATA lv_draft       TYPE i.
  DATA lt_tline       TYPE TABLE OF tline.
  DATA lt_tline1      TYPE TABLE OF tline.
  DATA lt_tline3      TYPE TABLE OF tline.
  DATA ls_tline       TYPE tline.

  DATA ls_mast_st1    TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1    TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1    TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1    TYPE /inowits/mb_stpu_st.

  DATA ls_header      TYPE cad_bicsk.
  DATA ls_return      TYPE cad_return-value.
  DATA ls_message     TYPE message-msgtx.
  DATA lt_bom_item    TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item    TYPE          cad_bom_item.
  DATA lt_sub_item    TYPE TABLE OF cssubitem.
  DATA ls_sub_item    TYPE          cssubitem.
  DATA lt_dms_class   TYPE TABLE OF cls_charac.
  DATA lt_sap_field   TYPE TABLE OF rfcdmsdata.
  DATA ls_stpo_api03  TYPE          stpo_api03.
  DATA lt_stpo_api03  TYPE TABLE OF stpo_api03.

  DATA lv_wf_txt      TYPE string.
  DATA lv_bom         TYPE string.
  DATA thead          TYPE thead.
  DATA thead1         TYPE thead.
  DATA thead2         TYPE thead.

  DATA ls_stpo1       TYPE stpo.
  DATA lv_stpoz       TYPE cim_count.

  DATA ls_stko1       TYPE stko.
  DATA lv_stkoz       TYPE cim_count.

  DATA lv_gen_type    TYPE /inowits/wf_gen_type.
  DATA lv_mat         TYPE string.
  DATA lv_usage       TYPE string.

  DATA lv_workitem_text_init    TYPE string.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  ln_transaction  = wd_context->get_child_node( name = 'TRANSACTION' ).
  ln_mast         = wd_context->get_child_node( name = 'MAST' ).
  ln_stko         = wd_context->get_child_node( name = 'STKO' ).
  ln_stpo         = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo_in      = wd_context->get_child_node( name = 'STPO_IN' ).
  ln_stpu         = wd_context->get_child_node( name = 'STPU' ).


  le_transaction  = ln_transaction->get_element( ).
  le_mast         = ln_mast->get_element( ).
  le_stko         = ln_stko->get_element( ).
*  le_stpo         = ln_stpo->get_element( ).
  le_stpo_in      = ln_stpo_in->get_element( ).
  le_stpu         = ln_stpu->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  le_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).


  DELETE ADJACENT DUPLICATES FROM lt_stpu .

  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  lv_lt_stpu = lo_interfacecontroller->stpu( ).

  lv_trans = wd_this->gv_trans."ls_transaction-trans_id.

  CALL METHOD /inowits/cl_wf=>get_final
    EXPORTING
      iv_workitem_id = wd_this->gv_workitem_id
    IMPORTING
      ev_is_final    = ev_final.

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->update
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->update
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.


  LOOP AT lt_stpo
    INTO ls_stpo.
"$$
"$$
"$$
"$$
"$$
"$$
"$$
"$$

"$$
    le_stpo         = ln_stpo->get_element( sy-tabix ).

    lv_sub_item = sy-tabix.

    IF ls_stpo-idnrk IS NOT INITIAL
    OR ls_stpo-doknr IS NOT INITIAL
    OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).

      IF ls_stpo_in-potx1 IS NOT INITIAL
      OR ls_stpo_in-roms1 IS NOT INITIAL.
        MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
      ls_stpo_st-transid = lv_trans.

      IF ls_stpo_st-stlkn IS INITIAL.

        CLEAR lv_num.

        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.

        MOVE lv_num TO ls_stpo_st-stlkn.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKN'
            value = ls_stpo_st-stlkn ).

      ENDIF.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->update
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_bom_item.
      IF ls_bom_item-meins = 'ST'.
        MOVE 'PC' TO ls_bom_item-meins.
      ENDIF.

      IF ( ls_bom_item-postp = 'D'
       AND ls_bom_item-upskz = 'X' )
      OR ( ls_bom_item-postp = 'T'
       AND ls_bom_item-upskz = 'X' ).

        MOVE ' ' TO ls_bom_item-upskz.

      ENDIF.

      IF ls_bom_item-avoau = ' 0.00'.
        MOVE ' ' TO ls_bom_item-avoau.
      ENDIF.

      IF ls_bom_item-ausch = ' 0.00'.
        MOVE ' ' TO ls_bom_item-ausch.
      ENDIF.

      IF ls_bom_item-nlfzt = ' 0'.
        MOVE ' ' TO ls_bom_item-nlfzt.
      ENDIF.

      IF ls_bom_item-nlfzv = '  0'.
        MOVE ' ' TO ls_bom_item-nlfzv.
      ENDIF.

      MOVE ' ' TO ls_bom_item-roame.

      IF ls_bom_item-sanfe = 'X'.

        MOVE ' ' TO ls_bom_item-sanfe.

      ENDIF.

      IF  ls_bom_item-dokar IS NOT INITIAL
      AND ls_bom_item-postp NE 'D'.

        MOVE-CORRESPONDING ls_bom_item TO ls_stpo_api03.
        APPEND ls_stpo_api03 TO lt_stpo_api03.

      ENDIF.

      APPEND ls_bom_item TO lt_bom_item.

      CLEAR: ls_tline.

      MOVE ls_stpo_st-item_text TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline3.


    ENDIF.

    IF ls_bom_item-upskz EQ 'X'.

      LOOP AT lt_stpu
        INTO ls_stpu
      WHERE item = ls_stpo-item.

        IF ls_stpu-upmng IS NOT INITIAL.

          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->update
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.


          MOVE-CORRESPONDING ls_stpu TO ls_sub_item.

          MOVE lv_sub_item TO ls_sub_item-posid.

          APPEND ls_sub_item TO lt_sub_item.

        ENDIF.

        CLEAR : ls_sub_item, ls_stpu.

      ENDLOOP.

    ENDIF.

    CLEAR : ls_stpo_st,ls_stpo,ls_bom_item,ls_stpo_in.

  ENDLOOP.


  IF iv_status EQ 'SUBMIT'.

    IF ev_final EQ 'X'.

      MOVE ls_mast-matnr TO ls_header-matnr.
      MOVE ls_mast-werks TO ls_header-werks.
      MOVE ls_mast-stlan TO ls_header-stlan.
      MOVE ls_mast-exstl TO ls_header-exstl.
      MOVE ls_mast-stlal TO ls_header-stlal.
      MOVE ls_mast-losvn TO ls_header-losvn.
      MOVE ls_mast-losbs TO ls_header-losbs.

      ls_header-tcode = 'CS01'.

      ls_header-datuv = sy-datum.

      IF ls_header-datuv IS NOT INITIAL.

        CONCATENATE sy-datum+6(2)
                    sy-datum+4(2)
                    sy-datum+0(4)
                          INTO ls_header-datuv.

      ENDIF.

      MOVE ls_stko_st-ztext TO ls_header-ztext.
      MOVE ls_stko_st-stlbe TO ls_header-stlbe.
      MOVE ls_stko_st-aennr TO ls_header-aennr.
      MOVE ls_stko_st-loekz TO ls_header-loekz.
      MOVE ls_stko_st-bmeng TO ls_header-bmeng.
      MOVE space            TO ls_header-cadkz.
      MOVE ls_stko_st-labor TO ls_header-labor.
      MOVE ls_stko_st-stktx TO ls_header-stktx.

      CLEAR : ls_tline.

      MOVE ls_stko_st-bom_ltext TO ls_tline-tdline.
      MOVE '/'                  TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline.

      CLEAR: ls_tline.

      MOVE ls_stko_st-bom_altext TO ls_tline-tdline.
      MOVE '/'                   TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline1.

      ls_header-stlst = '01'.

      CLEAR ls_message.

      CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_header
        IMPORTING
          e_return       = ls_return
          e_message      = ls_message
        TABLES
          bom_item       = lt_bom_item
          bom_sub_item   = lt_sub_item
          dms_class_data = lt_dms_class
          sap_field_data = lt_sap_field.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

      IF ls_return = 0.

        SELECT SINGLE stlnr
          FROM mast
          INTO lv_bom
         WHERE matnr EQ ls_header-matnr.

        IF lv_bom IS NOT INITIAL.

          MOVE lv_bom TO wd_this->gv_bom.

          UPDATE stzu SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          thead-tdspras   = 'EN'.
          thead-tdid      = 'MZU'.
          thead-tdobject  = 'BOM'.

          CONCATENATE sy-mandt 'M' lv_bom INTO thead-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead-tdid
              flanguage = thead-tdspras
              fname     = thead-tdname
              fobject   = thead-tdobject
            TABLES
              flines    = lt_tline.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'SAVE_TEXT'
            EXPORTING
              client   = sy-mandt
              header   = thead
            TABLES
              lines    = lt_tline
            EXCEPTIONS
              id       = 1
              language = 2
              name     = 3
              object   = 4
              OTHERS   = 5.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          UPDATE stko SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.


          SELECT MAX( stkoz )
            FROM stko
            INTO lv_stkoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlal
                        stkoz
            FROM stko
            INTO ls_stko1
           WHERE stlnr = lv_bom
             AND stkoz = lv_stkoz.

          thead1-tdspras    = 'EN'.
          thead1-tdid       = 'MKO'.
          thead1-tdobject   = 'BOM'.

          CONCATENATE ls_stko1-mandt
                      ls_stko1-stlty
                      ls_stko1-stlnr
                      ls_stko1-stlal
                      ls_stko1-stkoz
            INTO thead1-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead1-tdid
              flanguage = thead1-tdspras
              fname     = thead1-tdname
              fobject   = thead1-tdobject
            TABLES
              flines    = lt_tline1.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          UPDATE stpo SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          SELECT MAX( stpoz )
            FROM stpo
            INTO lv_stpoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlkn
                        stpoz
            FROM stpo
            INTO ls_stpo1
           WHERE stlnr = lv_bom
             AND stpoz = lv_stpoz.

          thead2-tdspras  = 'EN'.
          thead2-tdid     = 'MPO'.
          thead2-tdobject = 'BOM'.

          CONCATENATE ls_stpo1-mandt
                      ls_stpo1-stlty
                      ls_stpo1-stlnr
                      ls_stpo1-stlkn
                      ls_stpo1-stpoz
            INTO thead2-tdname.


          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead2-tdid
              flanguage = thead2-tdspras
              fname     = thead2-tdname
              fobject   = thead2-tdobject
            TABLES
              flines    = lt_tline3.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

        ENDIF.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = lv_mat
          IMPORTING
            output = lv_mat.

        CONCATENATE 'BOM Creation Request for Material'  lv_mat ',Plant' lv_gen_type 'and Usage' lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.

        CALL METHOD /inowits/cl_wf=>complete
          EXPORTING
            iv_workitem_id   = wd_this->gv_workitem_id
            iv_workitem_text = lv_workitem_text_init.

        CONCATENATE 'Bill of Material Creation Request has been Approved successfully.Reference Transaction ID is' lv_trans INTO  lv_msgty SEPARATED BY space.

        lo_el_message->set_attribute(
          name =  `MSGTY`
          value = lv_msgty ).

      ELSE.

        MOVE ls_message TO wd_this->gv_return.

      ENDIF.

    ELSE.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = lv_mat
        IMPORTING
          output = lv_mat.

      CONCATENATE 'BOM Creation Request for Material' lv_mat ',Plant' lv_gen_type '& Usage'  lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.

      CALL METHOD /inowits/cl_wf=>complete
        EXPORTING
          iv_workitem_id   = wd_this->gv_workitem_id
          iv_workitem_text = lv_workitem_text_init.

      CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been raised succesfully.' INTO lv_msgty SEPARATED BY space.

      lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

    ENDIF.

  ELSEIF iv_status EQ 'SENDBACK'.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.

    CONCATENATE 'BOM Creation Request for Material'
                lv_mat
                ',Plant'
                lv_gen_type
                '& Usage'
                lv_usage
                'with reference to transcation ID'
                lv_trans
                'has been Sentback'
           INTO lv_workitem_text_init
           SEPARATED BY space.

    CONCATENATE 'BOM Creation Request for Material with reference to transcation ID' lv_trans 'has been Sentback'
    INTO lv_msgty  SEPARATED BY space.

    lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).

*    CONCATENATE 'BOM Sentback for Transaction ID ' lv_trans
*      INTO lv_wf_txt
*      SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id   = wd_this->gv_workitem_id
        iv_workitem_text = lv_workitem_text_init.

  ELSEIF iv_status EQ 'REJECT'.

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id = wd_this->gv_workitem_id.

    CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been Rejected successfully.'
    INTO lv_msgty  SEPARATED BY space.


    lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

  ENDIF.
endmethod.

METHOD bapi_update .

  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA ln_mast        TYPE REF TO if_wd_context_node.
  DATA le_mast        TYPE REF TO if_wd_context_element.
  DATA ls_mast        TYPE        wd_this->element_mast.
  DATA lt_mast        TYPE        wd_this->elements_mast.

  DATA ln_stpo        TYPE REF TO if_wd_context_node.
  DATA le_stpo        TYPE REF TO if_wd_context_element.
  DATA ls_stpo        TYPE        wd_this->element_stpo.
  DATA lt_stpo        TYPE        wd_this->elements_stpo.

  DATA ln_stpu        TYPE REF TO if_wd_context_node.
  DATA le_stpu        TYPE REF TO if_wd_context_element.
  DATA ls_stpu        TYPE        wd_this->element_stpu.
  DATA lt_stpu        TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in     TYPE REF TO if_wd_context_node.
  DATA le_stpo_in     TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in     TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in     TYPE        wd_this->elements_stpo_in.

  DATA ln_stko        TYPE REF TO if_wd_context_node.
  DATA le_stko        TYPE REF TO if_wd_context_element.
  DATA ls_stko        TYPE        wd_this->element_stko.
  DATA lt_stko        TYPE        wd_this->elements_stko.

  DATA lv_trans       TYPE        /inowits/transid.
  DATA lv_sub_item    TYPE        i.
  DATA lv_num         TYPE        string.

  DATA ls_mast_ret    TYPE bapiret2.
  DATA ls_stko_ret    TYPE bapiret2.
  DATA ls_stpo_ret    TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret    TYPE bapiret2.

  DATA lo_mast        TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko        TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo        TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu        TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st     TYPE /inowits/mb_mast_st.
  DATA ls_stko_st     TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st     TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st     TYPE /inowits/mb_stpu_st.

  DATA lv_draft       TYPE i.
  DATA lt_tline       TYPE TABLE OF tline.
  DATA lt_tline1      TYPE TABLE OF tline.
  DATA lt_tline3      TYPE TABLE OF tline.
  DATA ls_tline       TYPE tline.

  DATA ls_mast_st1    TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1    TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1    TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1    TYPE /inowits/mb_stpu_st.

  DATA ls_header      TYPE cad_bicsk.
  DATA ls_return      TYPE cad_return-value.
  DATA ls_message     TYPE message-msgtx.
  DATA lt_bom_item    TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item    TYPE          cad_bom_item.
  DATA lt_sub_item    TYPE TABLE OF cssubitem.
  DATA ls_sub_item    TYPE          cssubitem.
  DATA lt_dms_class   TYPE TABLE OF cls_charac.
  DATA lt_sap_field   TYPE TABLE OF rfcdmsdata.
  DATA ls_stpo_api03  TYPE          stpo_api03.
  DATA lt_stpo_api03  TYPE TABLE OF stpo_api03.

  DATA lv_wf_txt      TYPE string.
  DATA lv_bom         TYPE string.
  DATA thead          TYPE thead.
  DATA thead1         TYPE thead.
  DATA thead2         TYPE thead.

  DATA lv_count TYPE i.

  DATA ls_stpo1       TYPE stpo.
  DATA lv_stpoz       TYPE cim_count.

  DATA ls_stko1       TYPE stko.
  DATA lv_stkoz       TYPE cim_count.

  DATA lv_gen_type    TYPE /inowits/wf_gen_type.
  DATA lv_mat         TYPE string.
  DATA lv_usage       TYPE string.

  DATA lv_workitem_text_init    TYPE string.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  ln_transaction  = wd_context->get_child_node( name = 'TRANSACTION' ).
  ln_mast         = wd_context->get_child_node( name = 'MAST' ).
  ln_stko         = wd_context->get_child_node( name = 'STKO' ).
  ln_stpo         = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo_in      = wd_context->get_child_node( name = 'STPO_IN' ).
  ln_stpu         = wd_context->get_child_node( name = 'STPU' ).


  le_transaction  = ln_transaction->get_element( ).
  le_mast         = ln_mast->get_element( ).
  le_stko         = ln_stko->get_element( ).
*  le_stpo         = ln_stpo->get_element( ).
  le_stpo_in      = ln_stpo_in->get_element( ).
  le_stpu         = ln_stpu->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  le_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).


  DELETE ADJACENT DUPLICATES FROM lt_stpu .

  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  lv_lt_stpu = lo_interfacecontroller->stpu( ).

  lv_trans = wd_this->gv_trans."ls_transaction-trans_id.

  CALL METHOD /inowits/cl_wf=>get_final
    EXPORTING
      iv_workitem_id = wd_this->gv_workitem_id
    IMPORTING
      ev_is_final    = ev_final.

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->update
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->update
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.

  DELETE FROM /inowits/mb_stpo WHERE transid EQ lv_trans.
  CLEAR lv_count.

  LOOP AT lt_stpo
    INTO ls_stpo.
    "Added by Abhi on 29/Oct/15.
    IF ls_stpo-idnrk IS NOT INITIAL.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = ls_stpo-idnrk
        IMPORTING
          output = ls_stpo-idnrk.
    ENDIF.

    "End
    le_stpo         = ln_stpo->get_element( sy-tabix ).

    lv_sub_item = sy-tabix.

    IF ls_stpo-idnrk IS NOT INITIAL
    OR ls_stpo-doknr IS NOT INITIAL
    OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).

      IF ls_stpo_in-potx1 IS NOT INITIAL
      OR ls_stpo_in-roms1 IS NOT INITIAL.
*        MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
      ls_stpo_st-transid = lv_trans.

      IF ls_stpo_st-stlkn IS INITIAL.

        CLEAR lv_num.

        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.

        MOVE lv_num TO ls_stpo_st-stlkn.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKN'
            value = ls_stpo_st-stlkn ).

      ENDIF.

      CREATE OBJECT lo_stpo.

      lv_count = lv_count + 1.
      MOVE lv_count TO ls_stpo_st-sl_no.

      CALL METHOD lo_stpo->update
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_bom_item.
      IF ls_bom_item-meins = 'ST'.
        MOVE 'PC' TO ls_bom_item-meins.
      ENDIF.

      IF ( ls_bom_item-postp = 'D'
       AND ls_bom_item-upskz = 'X' )
      OR ( ls_bom_item-postp = 'T'
       AND ls_bom_item-upskz = 'X' ).

        MOVE ' ' TO ls_bom_item-upskz.

      ENDIF.

      IF ls_bom_item-avoau = ' 0.00'.
        MOVE ' ' TO ls_bom_item-avoau.
      ENDIF.

      IF ls_bom_item-ausch = ' 0.00'.
        MOVE ' ' TO ls_bom_item-ausch.
      ENDIF.

      IF ls_bom_item-nlfzt = ' 0'.
        MOVE ' ' TO ls_bom_item-nlfzt.
      ENDIF.

      IF ls_bom_item-nlfzv = '  0'.
        MOVE ' ' TO ls_bom_item-nlfzv.
      ENDIF.

      MOVE ' ' TO ls_bom_item-roame.

      IF ls_bom_item-sanfe = 'X'.

        MOVE ' ' TO ls_bom_item-sanfe.

      ENDIF.

      IF  ls_bom_item-dokar IS NOT INITIAL
      AND ls_bom_item-postp NE 'D'.

        MOVE-CORRESPONDING ls_bom_item TO ls_stpo_api03.
        APPEND ls_stpo_api03 TO lt_stpo_api03.

      ENDIF.
      MOVE '' TO ls_bom_item-sanin.      "Added by Mahendra on 17.07.2017
      APPEND ls_bom_item TO lt_bom_item.

      CLEAR: ls_tline.

      MOVE ls_stpo_st-item_text TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline3.


    ENDIF.

    IF ls_bom_item-upskz EQ 'X'.

      LOOP AT lt_stpu
        INTO ls_stpu
      WHERE item = ls_stpo-item.

        IF ls_stpu-upmng IS NOT INITIAL.

          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->update
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.


*          IF ls_stpu_st-item = '10'.
*            MOVE '0001' TO ls_sub_item-posid.
*
*            CALL FUNCTION 'CONVERSION_EXIT_NUMCV_INPUT'
*              EXPORTING
*                input  = ls_sub_item-posid
*              IMPORTING
*                output = ls_sub_item-posid.
*
*          ELSEIF ls_stpu_st-item = '20'.
*
*            MOVE '0002' TO ls_sub_item-posid.
*
*            CALL FUNCTION 'CONVERSION_EXIT_NUMCV_INPUT'
*              EXPORTING
*                input  = ls_sub_item-posid
*              IMPORTING
*                output = ls_sub_item-posid.
*
*          ELSEIF ls_stpu_st-item = '30'.
*
*            MOVE '0003' TO ls_sub_item-posid.
*
*            CALL FUNCTION 'CONVERSION_EXIT_NUMCV_INPUT'
*              EXPORTING
*                input  = ls_sub_item-posid
*              IMPORTING
*                output = ls_sub_item-posid.
*
*          ENDIF.

          MOVE-CORRESPONDING ls_stpu TO ls_sub_item.

          MOVE lv_sub_item TO ls_sub_item-posid.

          APPEND ls_sub_item TO lt_sub_item.

        ENDIF.

        CLEAR : ls_sub_item, ls_stpu.

      ENDLOOP.

    ENDIF.

    CLEAR : ls_stpo_st,ls_stpo,ls_bom_item,ls_stpo_in.

  ENDLOOP.


  IF iv_status EQ 'SUBMIT'.

    IF ev_final EQ 'X'.

      MOVE ls_mast-matnr TO ls_header-matnr.
      MOVE ls_mast-werks TO ls_header-werks.
      MOVE ls_mast-stlan TO ls_header-stlan.
      MOVE ls_mast-exstl TO ls_header-exstl.
      MOVE ls_mast-stlal TO ls_header-stlal.
      MOVE ls_mast-losvn TO ls_header-losvn.
      MOVE ls_mast-losbs TO ls_header-losbs.

      ls_header-tcode = 'CS01'.

      ls_header-datuv = sy-datum.

      IF ls_header-datuv IS NOT INITIAL.

        CONCATENATE sy-datum+6(2)
                    sy-datum+4(2)
                    sy-datum+0(4)
                          INTO ls_header-datuv.

      ENDIF.

      MOVE ls_stko_st-ztext TO ls_header-ztext.
      MOVE ls_stko_st-stlbe TO ls_header-stlbe.
      MOVE ls_stko_st-aennr TO ls_header-aennr.
      MOVE ls_stko_st-loekz TO ls_header-loekz.
      MOVE ls_stko_st-bmeng TO ls_header-bmeng.
      MOVE space            TO ls_header-cadkz.
      MOVE ls_stko_st-labor TO ls_header-labor.
      MOVE ls_stko_st-stktx TO ls_header-stktx.

      CLEAR : ls_tline.

      MOVE ls_stko_st-bom_ltext TO ls_tline-tdline.
      MOVE '/'                  TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline.

      CLEAR: ls_tline.

      MOVE ls_stko_st-bom_altext TO ls_tline-tdline.
      MOVE '/'                   TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline1.

      ls_header-stlst = '01'.

      CLEAR ls_message.

      CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_header
        IMPORTING
          e_return       = ls_return
          e_message      = ls_message
        TABLES
          bom_item       = lt_bom_item
          bom_sub_item   = lt_sub_item
          dms_class_data = lt_dms_class
          sap_field_data = lt_sap_field.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

      IF ls_return = 0.

        SELECT SINGLE stlnr
          FROM mast
          INTO lv_bom
         WHERE matnr EQ ls_header-matnr.

        IF lv_bom IS NOT INITIAL.

          MOVE lv_bom TO wd_this->gv_bom.

          UPDATE stzu SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          thead-tdspras   = 'EN'.
          thead-tdid      = 'MZU'.
          thead-tdobject  = 'BOM'.

          CONCATENATE sy-mandt 'M' lv_bom INTO thead-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead-tdid
              flanguage = thead-tdspras
              fname     = thead-tdname
              fobject   = thead-tdobject
            TABLES
              flines    = lt_tline.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'SAVE_TEXT'
            EXPORTING
              client   = sy-mandt
              header   = thead
            TABLES
              lines    = lt_tline
            EXCEPTIONS
              id       = 1
              language = 2
              name     = 3
              object   = 4
              OTHERS   = 5.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          UPDATE stko SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.


          SELECT MAX( stkoz )
            FROM stko
            INTO lv_stkoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlal
                        stkoz
            FROM stko
            INTO ls_stko1
           WHERE stlnr = lv_bom
             AND stkoz = lv_stkoz.

          thead1-tdspras    = 'EN'.
          thead1-tdid       = 'MKO'.
          thead1-tdobject   = 'BOM'.

          CONCATENATE ls_stko1-mandt
                      ls_stko1-stlty
                      ls_stko1-stlnr
                      ls_stko1-stlal
                      ls_stko1-stkoz
            INTO thead1-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead1-tdid
              flanguage = thead1-tdspras
              fname     = thead1-tdname
              fobject   = thead1-tdobject
            TABLES
              flines    = lt_tline1.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          UPDATE stpo SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          SELECT MAX( stpoz )
            FROM stpo
            INTO lv_stpoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlkn
                        stpoz
            FROM stpo
            INTO ls_stpo1
           WHERE stlnr = lv_bom
             AND stpoz = lv_stpoz.

          thead2-tdspras  = 'EN'.
          thead2-tdid     = 'MPO'.
          thead2-tdobject = 'BOM'.

          CONCATENATE ls_stpo1-mandt
                      ls_stpo1-stlty
                      ls_stpo1-stlnr
                      ls_stpo1-stlkn
                      ls_stpo1-stpoz
            INTO thead2-tdname.


          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead2-tdid
              flanguage = thead2-tdspras
              fname     = thead2-tdname
              fobject   = thead2-tdobject
            TABLES
              flines    = lt_tline3.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

        ENDIF.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = lv_mat
          IMPORTING
            output = lv_mat.

        CONCATENATE 'BOM Creation Request for Material'  lv_mat ',Plant' lv_gen_type 'and Usage' lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.

        CALL METHOD /inowits/cl_wf=>complete
          EXPORTING
            iv_workitem_id       = wd_this->gv_workitem_id
            iv_workitem_text     = lv_workitem_text_init
          IMPORTING
            ev_initiator_mail_id = ev_init_mail
            et_mail_id           = et_mail_id.

        CONCATENATE 'Bill of Material Creation Request has been Approved successfully.Reference Transaction ID is' lv_trans INTO  lv_msgty SEPARATED BY space.

        "Added on 24.11.2016
        CONCATENATE 'Bill of Material(Transid-)' lv_trans
        INTO ev_subject SEPARATED BY space.
        CONCATENATE 'Bill of Material(BOM) Creation request has been Approved. Transaction id-'
        lv_trans INTO ev_msg SEPARATED BY space.
        "Ends
        lo_el_message->set_attribute(
          name =  `MSGTY`
          value = lv_msgty ).

      ELSE.

        MOVE ls_message TO wd_this->gv_return.

      ENDIF.

    ELSE.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = lv_mat
        IMPORTING
          output = lv_mat.

      CONCATENATE 'BOM Creation Request for Material' lv_mat ',Plant' lv_gen_type '& Usage'  lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.

      CALL METHOD /inowits/cl_wf=>complete
        EXPORTING
          iv_workitem_id       = wd_this->gv_workitem_id
          iv_workitem_text     = lv_workitem_text_init
        IMPORTING
          ev_initiator_mail_id = ev_init_mail
          et_mail_id           = et_mail_id.
      wd_this->gt_receivers = et_mail_id.  "added by vishali

      CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been raised succesfully.' INTO lv_msgty SEPARATED BY space.

      "Added on 24.11.2016
      CONCATENATE 'Bill of Material(Transid-)' lv_trans
      INTO ev_subject SEPARATED BY space.
      CONCATENATE 'Bill of Material(BOM) Creation request has been raised successfully. Transaction id-'
      lv_trans INTO ev_msg SEPARATED BY space.
      "Ends

      lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

    ENDIF.

  ELSEIF iv_status EQ 'SENDBACK'.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.

    CONCATENATE 'BOM Creation Request for Material'
                lv_mat
                ',Plant'
                lv_gen_type
                '& Usage'
                lv_usage
                'with reference to transcation ID'
                lv_trans
                'has been Sentback'
           INTO lv_workitem_text_init
           SEPARATED BY space.

    CONCATENATE 'BOM Creation Request for Material with reference to transcation ID' lv_trans 'has been Sentback'
    INTO lv_msgty  SEPARATED BY space.

    lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).

*    CONCATENATE 'BOM Sentback for Transaction ID ' lv_trans
*      INTO lv_wf_txt
*      SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
        iv_workitem_text     = lv_workitem_text_init
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.
    wd_this->gt_receivers = et_mail_id.  "added by vishali

    "Added on 24.11.2016
    CONCATENATE 'Bill of Material(Transid-)' lv_trans
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Creation request has been Sentback from approver. Transaction id-'
    lv_trans INTO ev_msg SEPARATED BY space.
    "Ends

  ELSEIF iv_status EQ 'REJECT'.

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.
    wd_this->gt_receivers = et_mail_id.  "added by vishali

    "Added on 24.11.2016
    CONCATENATE 'Bill of Material(Transid-)' lv_trans
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Creation request has been Rejected by Approver. Transaction id-'
    lv_trans INTO ev_msg SEPARATED BY space.
    "Ends

    CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been Rejected successfully.'
    INTO lv_msgty  SEPARATED BY space.

    lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

  ENDIF.

ENDMETHOD.

METHOD bapi_update_mlb .

  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA ln_mast        TYPE REF TO if_wd_context_node.
  DATA le_mast        TYPE REF TO if_wd_context_element.
  DATA ls_mast        TYPE        wd_this->element_mast.
  DATA lt_mast        TYPE        wd_this->elements_mast.

  DATA ln_stpo        TYPE REF TO if_wd_context_node.
  DATA le_stpo        TYPE REF TO if_wd_context_element.
  DATA ls_stpo        TYPE        wd_this->element_stpo.
  DATA lt_stpo        TYPE        wd_this->elements_stpo.

  DATA ln_stpu        TYPE REF TO if_wd_context_node.
  DATA le_stpu        TYPE REF TO if_wd_context_element.
  DATA ls_stpu        TYPE        wd_this->element_stpu.
  DATA lt_stpu        TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in     TYPE REF TO if_wd_context_node.
  DATA le_stpo_in     TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in     TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in     TYPE        wd_this->elements_stpo_in.

  DATA ln_stko        TYPE REF TO if_wd_context_node.
  DATA le_stko        TYPE REF TO if_wd_context_element.
  DATA ls_stko        TYPE        wd_this->element_stko.
  DATA lt_stko        TYPE        wd_this->elements_stko.

  DATA lv_trans       TYPE        /inowits/transid.
  DATA lv_sub_item    TYPE        i.
  DATA lv_num         TYPE        string.

  DATA ls_mast_ret    TYPE bapiret2.
  DATA ls_stko_ret    TYPE bapiret2.
  DATA ls_stpo_ret    TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret    TYPE bapiret2.

  DATA lo_mast        TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko        TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo        TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu        TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st     TYPE /inowits/mb_mast_st.
  DATA ls_stko_st     TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st     TYPE /inowits/mb_stpo_st.
  DATA lt_stpo_tt     TYPE STANDARD TABLE OF /inowits/mb_stpo_st.
  DATA ls_stpo_in_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st     TYPE /inowits/mb_stpu_st.

  DATA lv_draft       TYPE i.
  DATA lt_tline       TYPE TABLE OF tline.
  DATA lt_tline1      TYPE TABLE OF tline.
  DATA lt_tline3      TYPE TABLE OF tline.
  DATA ls_tline       TYPE tline.

  DATA ls_mast_st1    TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1    TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1    TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1    TYPE /inowits/mb_stpu_st.

  DATA ls_header      TYPE cad_bicsk.
  DATA ls_return      TYPE cad_return-value.
  DATA ls_message     TYPE message-msgtx.
  DATA lt_bom_item    TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item    TYPE          cad_bom_item.
  DATA lt_sub_item    TYPE TABLE OF cssubitem.
  DATA ls_sub_item    TYPE          cssubitem.
  DATA lt_dms_class   TYPE TABLE OF cls_charac.
  DATA lt_sap_field   TYPE TABLE OF rfcdmsdata.
  DATA ls_stpo_api03  TYPE          stpo_api03.
  DATA lt_stpo_api03  TYPE TABLE OF stpo_api03.

  DATA lv_wf_txt      TYPE string.
  DATA lv_bom         TYPE string.
  DATA thead          TYPE thead.
  DATA thead1         TYPE thead.
  DATA thead2         TYPE thead.

  DATA ls_stpo1       TYPE stpo.
  DATA lv_stpoz       TYPE cim_count.

  DATA ls_stko1       TYPE stko.
  DATA lv_stkoz       TYPE cim_count.

  DATA lv_gen_type    TYPE /inowits/wf_gen_type.
  DATA lv_mat         TYPE string.
  DATA lv_usage       TYPE string.

  DATA lv_workitem_text_init    TYPE string.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .

  DATA lv_lt_stpu    TYPE /inowits/mb_stpu_tt.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty      TYPE wd_this->element_message-msgty.

  "Added by Abhi on 9/Oct/15.

  DATA lo_interfacecontroller_mlb TYPE REF TO /inowits/iwci_mb_create_ui .
  DATA lt_mlb_buffer  TYPE TABLE OF /inowits/mb_head.
  DATA ls_mlb_buffer  TYPE /inowits/mb_head.
  DATA ls_mlb_buffer_t  TYPE /inowits/mb_head.

  DATA ls_succ TYPE /inowits/mb_head.

  DATA lv_err TYPE boolean.

  lo_interfacecontroller_mlb =   wd_this->wd_cpifc_create_ui( ).
  "End

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  ln_transaction  = wd_context->get_child_node( name = 'TRANSACTION' ).
  ln_mast         = wd_context->get_child_node( name = 'MAST' ).
  ln_stko         = wd_context->get_child_node( name = 'STKO' ).
  ln_stpo         = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo_in      = wd_context->get_child_node( name = 'STPO_IN' ).
  ln_stpu         = wd_context->get_child_node( name = 'STPU' ).


  le_transaction  = ln_transaction->get_element( ).
  le_mast         = ln_mast->get_element( ).
  le_stko         = ln_stko->get_element( ).
*  le_stpo         = ln_stpo->get_element( ).
  le_stpo_in      = ln_stpo_in->get_element( ).
  le_stpu         = ln_stpu->get_element( ).

*  ln_stpo->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo ).
  CLEAR: wd_this->gt_succ.

  le_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).


  DELETE ADJACENT DUPLICATES FROM lt_stpu .

  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  lv_lt_stpu = lo_interfacecontroller->stpu( ).

  lv_trans = wd_this->gv_trans."ls_transaction-trans_id.

  CALL METHOD /inowits/cl_wf=>get_final
    EXPORTING
      iv_workitem_id = wd_this->gv_workitem_id
    IMPORTING
      ev_is_final    = ev_final.

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->update
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->update
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.

  lo_interfacecontroller_mlb->get_mlb_buffer(
    IMPORTING
      et_bufer =       lt_mlb_buffer                 " /inowits/mlb_all_tt
  ).

  wd_this->get_mlb_buffer( ).

  ln_stpo->get_static_attributes_table(
      IMPORTING
        table = lt_stpo ).



  DATA lv_count TYPE i.

  SORT lt_mlb_buffer ASCENDING BY posnr.
  DELETE ADJACENT DUPLICATES FROM lt_mlb_buffer COMPARING posnr.

  LOOP AT lt_mlb_buffer INTO ls_mlb_buffer.

    "Added by Abhi on 29/Oct/15.
    ls_header-stlal = 01.

    AT FIRST.
      MOVE ls_mast-stlal TO ls_header-stlal.
      MOVE ls_stko_st-stlst TO ls_header-stlst.
    ENDAT.
    "End

    AT NEW head_id.

      MOVE ls_mlb_buffer-head_id TO ls_header-matnr.
      MOVE ls_mast-werks TO ls_header-werks.
      MOVE ls_mast-stlan TO ls_header-stlan.
      MOVE ls_mast-exstl TO ls_header-exstl.
*      MOVE ls_mast-stlal TO ls_header-stlal.
*      MOVE ls_mast-losvn TO ls_header-losvn.
      MOVE ls_stko_st-losvn TO ls_header-losvn. "added by vishali
*      MOVE ls_mast-losbs TO ls_header-losbs.
      MOVE ls_stko_st-losbs TO ls_header-losbs. "added by vishali

      ls_header-tcode = 'CS01'.

      MOVE ls_stko_st-ztext TO ls_header-ztext.
      MOVE ls_stko_st-stlbe TO ls_header-stlbe.
      MOVE ls_stko_st-aennr TO ls_header-aennr.
      MOVE ls_stko_st-loekz TO ls_header-loekz.
      MOVE ls_stko_st-bmeng TO ls_header-bmeng.
      MOVE space            TO ls_header-cadkz.
      MOVE ls_stko_st-labor TO ls_header-labor.
      MOVE ls_stko_st-stktx TO ls_header-stktx.

      CLEAR : ls_tline.

      MOVE ls_stko_st-bom_ltext TO ls_tline-tdline.
      MOVE '/'                  TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline.

      CLEAR: ls_tline.

      MOVE ls_stko_st-bom_altext TO ls_tline-tdline.
      MOVE '/'                   TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline1.

*      ls_header-stlst = '01'.

      CLEAR ls_message.

      IF ls_header-datuv IS INITIAL.

        DATA lv_datum TYPE sy-datum.
        IF ls_header-stlan EQ '1'.
          lv_datum = sy-datum - 60.
        ELSE.
          lv_datum = sy-datum.
        ENDIF.

        CONCATENATE lv_datum+6(2)
                    lv_datum+4(2)
                    lv_datum+0(4)
                    INTO ls_header-datuv.

      ENDIF.

      LOOP AT lt_mlb_buffer INTO ls_mlb_buffer_t
                            WHERE head_id = ls_mlb_buffer-head_id.

*        READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_mlb_buffer_t-idnrk.
        READ TABLE lt_stpo INTO ls_stpo
                       WITH KEY posnr = ls_mlb_buffer_t-posnr." posnr = ls_mlb_buffer_t-posnr.

        le_stpo         = ln_stpo->get_element( sy-tabix ).

        lv_sub_item = sy-tabix.

        IF ls_stpo-idnrk IS NOT INITIAL OR
           ls_stpo-doknr IS NOT INITIAL OR
           ls_stpo-postp EQ 'T'         OR
           ls_stpo-postp EQ 'K'.

          "Added by Abhi on 20/Oct/15.

          lv_count = lv_count + 1.

          le_stpo_in         = ln_stpo_in->get_element( lv_sub_item ).

          "Added by Abhi on 28/Oct/15.

          IF le_stpo_in IS NOT INITIAL.

            le_stpo_in->get_static_attributes(
              IMPORTING
                static_attributes = ls_stpo_in ).

            IF ls_stpo_in-potx1 IS NOT INITIAL OR
               ls_stpo_in-roms1 IS NOT INITIAL.
              "Commented by Abhi on 31/Oct/15.
*              MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
              MOVE ls_stpo_in-potx1 TO ls_stpo-potx1.
              MOVE ls_stpo_in-roms1 TO ls_stpo-roms1.
            ENDIF.
          ENDIF. "Added on 28/Oct/15.

          MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
          ls_stpo_st-transid = lv_trans.

*          IF ls_stpo_st-stlkn IS INITIAL.
*
*            CLEAR lv_num.
*
*            CALL FUNCTION 'NUMBER_GET_NEXT'
*              EXPORTING
*                nr_range_nr             = '01'
*                object                  = '/INOWITS/N'
*              IMPORTING
*                number                  = lv_num
*              EXCEPTIONS
*                interval_not_found      = 1
*                number_range_not_intern = 2
*                object_not_found        = 3
*                quantity_is_0           = 4
*                quantity_is_not_1       = 5
*                interval_overflow       = 6
*                buffer_overflow         = 7
*                OTHERS                  = 8.
*
*            MOVE lv_num TO ls_stpo_st-stlkn.
*
*            le_stpo->set_attribute(
*              EXPORTING
*                name  = 'STLKN'
*                value = ls_stpo_st-stlkn ).
*
*          ENDIF.  " Commented by gokul

          ls_stpo_st-sl_no = lv_count. " Added by gokul

          APPEND ls_stpo_st TO lt_stpo_tt.

          CREATE OBJECT lo_stpo.

          CALL METHOD lo_stpo->update
            EXPORTING
              i_stpo   = ls_stpo_st
            IMPORTING
              e_return = ls_stpo_ret.

          MOVE-CORRESPONDING ls_stpo TO ls_bom_item.

**          IF ls_bom_item-meins = 'ST'.  " Commented by gokul
**            MOVE 'PC' TO ls_bom_item-meins.
**          ENDIF.

          IF ( ls_bom_item-postp = 'D'
           AND ls_bom_item-upskz = 'X' )
          OR ( ls_bom_item-postp = 'T'
           AND ls_bom_item-upskz = 'X' ).

            MOVE ' ' TO ls_bom_item-upskz.

          ENDIF.

          IF ls_bom_item-avoau = ' 0.00'.
            MOVE ' ' TO ls_bom_item-avoau.
          ENDIF.

          IF ls_bom_item-ausch = ' 0.00'.
            MOVE ' ' TO ls_bom_item-ausch.
          ENDIF.

          IF ls_bom_item-nlfzt = ' 0'.
            MOVE ' ' TO ls_bom_item-nlfzt.
          ENDIF.

          IF ls_bom_item-nlfzv = '  0'.
            MOVE ' ' TO ls_bom_item-nlfzv.
          ENDIF.

          MOVE ' ' TO ls_bom_item-roame.

          IF ls_bom_item-sanfe = 'X'.

            MOVE ' ' TO ls_bom_item-sanfe.

          ENDIF.

          IF  ls_bom_item-dokar IS NOT INITIAL
          AND ls_bom_item-postp NE 'D'.

            MOVE-CORRESPONDING ls_bom_item TO ls_stpo_api03.
            APPEND ls_stpo_api03 TO lt_stpo_api03.

          ENDIF.

          APPEND ls_bom_item TO lt_bom_item.

          CLEAR: ls_tline.

          MOVE ls_stpo_st-item_text TO ls_tline-tdline.
          MOVE '/' TO ls_tline-tdformat.

          APPEND ls_tline TO lt_tline3.


        ENDIF.

        IF ls_bom_item-upskz EQ 'X'.

          LOOP AT lt_stpu
            INTO ls_stpu
          WHERE item = ls_stpo-item.

            IF ls_stpu-upmng IS NOT INITIAL.

              MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
              ls_stpu_st-transid = lv_trans.

              CREATE OBJECT lo_stpu.

              CALL METHOD lo_stpu->update
                EXPORTING
                  i_stpu   = ls_stpu_st
                IMPORTING
                  e_return = ls_stpu_ret.

              MOVE-CORRESPONDING ls_stpu TO ls_sub_item.

              MOVE lv_sub_item TO ls_sub_item-posid.

              APPEND ls_sub_item TO lt_sub_item.

            ENDIF.

            CLEAR : ls_sub_item, ls_stpu.

          ENDLOOP.

        ENDIF.

        CLEAR : ls_stpo_st,ls_stpo,ls_bom_item,ls_stpo_in.

      ENDLOOP.
      "Added on 6/Jan/15.


      CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_header
        IMPORTING
          e_return       = ls_return
          e_message      = ls_message
        TABLES
          bom_item       = lt_bom_item
          bom_sub_item   = lt_sub_item
          dms_class_data = lt_dms_class
          sap_field_data = lt_sap_field.

      "Added on 16/Mar/16 to get the list of succ items
      IF ls_return NE 0.

        MOVE ls_header-matnr TO ls_succ-head_id.
        MOVE 'F' TO ls_succ-potx1.
        APPEND ls_succ TO wd_this->gt_succ.

        MOVE ls_message TO wd_this->gv_return.

        RETURN.

      ELSE.

        MOVE ls_header-matnr TO ls_succ-head_id.
        MOVE 'S' TO ls_succ-potx1.
        APPEND ls_succ TO wd_this->gt_succ.

        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
          EXPORTING
            wait = 'X'.

        SELECT SINGLE stlnr
          FROM mast
          INTO lv_bom
         WHERE matnr EQ ls_header-matnr.

        IF lv_bom IS NOT INITIAL.

          MOVE lv_bom TO wd_this->gv_bom.

          UPDATE stzu SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          thead-tdspras   = 'EN'.
          thead-tdid      = 'MZU'.
          thead-tdobject  = 'BOM'.

          CONCATENATE sy-mandt 'M' lv_bom INTO thead-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead-tdid
              flanguage = thead-tdspras
              fname     = thead-tdname
              fobject   = thead-tdobject
            TABLES
              flines    = lt_tline.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'SAVE_TEXT'
            EXPORTING
              client   = sy-mandt
              header   = thead
            TABLES
              lines    = lt_tline
            EXCEPTIONS
              id       = 1
              language = 2
              name     = 3
              object   = 4
              OTHERS   = 5.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          "Temp comment on 4/Nov
          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.
          "Temp comment on

          UPDATE stko SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.


          SELECT MAX( stkoz )
            FROM stko
            INTO lv_stkoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlal
                        stkoz
            FROM stko
            INTO ls_stko1
           WHERE stlnr = lv_bom
             AND stkoz = lv_stkoz.

          thead1-tdspras    = 'EN'.
          thead1-tdid       = 'MKO'.
          thead1-tdobject   = 'BOM'.

          CONCATENATE ls_stko1-mandt
                      ls_stko1-stlty
                      ls_stko1-stlnr
                      ls_stko1-stlal
                      ls_stko1-stkoz
            INTO thead1-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead1-tdid
              flanguage = thead1-tdspras
              fname     = thead1-tdname
              fobject   = thead1-tdobject
            TABLES
              flines    = lt_tline1.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.


          UPDATE stpo SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          SELECT MAX( stpoz )
            FROM stpo
            INTO lv_stpoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlkn
                        stpoz
            FROM stpo
            INTO ls_stpo1
           WHERE stlnr = lv_bom
             AND stpoz = lv_stpoz.

          thead2-tdspras  = 'EN'.
          thead2-tdid     = 'MPO'.
          thead2-tdobject = 'BOM'.

          CONCATENATE ls_stpo1-mandt
                      ls_stpo1-stlty
                      ls_stpo1-stlnr
                      ls_stpo1-stlkn
                      ls_stpo1-stpoz
            INTO thead2-tdname.


          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead2-tdid
              flanguage = thead2-tdspras
              fname     = thead2-tdname
              fobject   = thead2-tdobject
            TABLES
              flines    = lt_tline3.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.
          "Temp comment on 4/Nov/15.
          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.
          "End.

        ENDIF.
      ENDIF.

    ENDAT.
    CLEAR: lt_bom_item,lt_sub_item,lt_dms_class,lt_sap_field.
  ENDLOOP.


  CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
    EXPORTING
      wait = 'X'.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
    EXPORTING
      input  = lv_mat
    IMPORTING
      output = lv_mat.
*  data lt_email_ids          type /inowits/m_mail_id_tt.
  DATA ls_email_ids          LIKE LINE OF et_mail_id.


  CONCATENATE 'BOM Creation Request for Material'  lv_mat
               ',Plant' lv_gen_type 'and Usage' lv_usage
               'with reference to transcation ID' lv_trans
               'is pending for Approval' INTO lv_workitem_text_init.

  CALL METHOD /inowits/cl_wf=>complete
    EXPORTING
      iv_workitem_id       = wd_this->gv_workitem_id
      iv_workitem_text     = lv_workitem_text_init
    IMPORTING
      ev_initiator_mail_id = ev_mail_init
      et_mail_id           = et_mail_id.


  " Added by gokul
  DESCRIBE TABLE wd_this->gt_succ LINES DATA(lv_lines).

  SHIFT ls_mast-matnr LEFT DELETING LEADING '0'.
  SHIFT lv_trans      LEFT DELETING LEADING '0'.

  IF lv_lines GT 1.

    CONCATENATE 'Multilevel BOM for the material' ls_mast-matnr
                'has been Approved and created successfully.'
                'Reference Transaction ID is' lv_trans INTO  lv_msgty SEPARATED BY space.
  ELSE.

    CONCATENATE 'Bill of Material Creation for material Request for' ls_mast-matnr
                'has been Approved successfully.'
                'Reference Transaction ID is' lv_trans INTO  lv_msgty SEPARATED BY space.

  ENDIF.

  "Added on 24.11.2016
  CONCATENATE 'BOM Creation req with ref Trans Id: ' lv_trans
  INTO ev_subject.
  CONCATENATE 'Bill of Material has been Approved successfully. Transaction ID-' lv_trans
  INTO ev_msg.
  "Ends

  lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).

*      ELSE.

*        MOVE ls_message TO wd_this->gv_return.
*
**      ENDIF.
*
*    ELSE.
*
*      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*        EXPORTING
*          input  = lv_mat
*        IMPORTING
*          output = lv_mat.
*
*      CONCATENATE 'BOM Creation Request for Material' lv_mat ',Plant' lv_gen_type '& Usage'  lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.
*
*      CALL METHOD /inowits/cl_wf=>complete
*        EXPORTING
*          iv_workitem_id   = wd_this->gv_workitem_id
*          iv_workitem_text = lv_workitem_text_init.
*
*      CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been raised succesfully.' INTO lv_msgty SEPARATED BY space.
*
*      lo_el_message->set_attribute(
*      name =  `MSGTY`
*      value = lv_msgty ).
*
*    ENDIF.

*  ELSEIF iv_status EQ 'SENDBACK'.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
*      EXPORTING
*        input  = lv_mat
*      IMPORTING
*        output = lv_mat.
*
*    CONCATENATE 'BOM Creation Request for Material'
*                lv_mat
*                ',Plant'
*                lv_gen_type
*                '& Usage'
*                lv_usage
*                'with reference to transcation ID'
*                lv_trans
*                'has been Sentback'
*           INTO lv_workitem_text_init
*           SEPARATED BY space.
*
*    CONCATENATE 'BOM Creation Request for Material with reference to transcation ID' lv_trans 'has been Sentback'
*    INTO lv_msgty  SEPARATED BY space.
*
*    lo_el_message->set_attribute(
*    name =  `MSGTY`
*    value = lv_msgty ).
*
**    CONCATENATE 'BOM Sentback for Transaction ID ' lv_trans
**      INTO lv_wf_txt
**      SEPARATED BY space.
*
*    CALL METHOD /inowits/cl_wf=>sendback
*      EXPORTING
*        iv_workitem_id   = wd_this->gv_workitem_id
*        iv_workitem_text = lv_workitem_text_init.
*
*  ELSEIF iv_status EQ 'REJECT'.
*
*    CALL METHOD /inowits/cl_wf=>reject
*      EXPORTING
*        iv_workitem_id = wd_this->gv_workitem_id.
*
*    CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been Rejected successfully.'
*    INTO lv_msgty  SEPARATED BY space.
*
*
*    lo_el_message->set_attribute(
*      name =  `MSGTY`
*      value = lv_msgty ).


ENDMETHOD.

method BAPI_UPDATE_TEMP .

  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA ln_mast        TYPE REF TO if_wd_context_node.
  DATA le_mast        TYPE REF TO if_wd_context_element.
  DATA ls_mast        TYPE        wd_this->element_mast.
  DATA lt_mast        TYPE        wd_this->elements_mast.

  DATA ln_stpo        TYPE REF TO if_wd_context_node.
  DATA le_stpo        TYPE REF TO if_wd_context_element.
  DATA ls_stpo        TYPE        wd_this->element_stpo.
  DATA lt_stpo        TYPE        wd_this->elements_stpo.

  DATA ln_stpu        TYPE REF TO if_wd_context_node.
  DATA le_stpu        TYPE REF TO if_wd_context_element.
  DATA ls_stpu        TYPE        wd_this->element_stpu.
  DATA lt_stpu        TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in     TYPE REF TO if_wd_context_node.
  DATA le_stpo_in     TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in     TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in     TYPE        wd_this->elements_stpo_in.

  DATA ln_stko        TYPE REF TO if_wd_context_node.
  DATA le_stko        TYPE REF TO if_wd_context_element.
  DATA ls_stko        TYPE        wd_this->element_stko.
  DATA lt_stko        TYPE        wd_this->elements_stko.

  DATA lv_trans       TYPE        /inowits/transid.
  DATA lv_sub_item    TYPE        i.
  DATA lv_num         TYPE        string.

  DATA ls_mast_ret    TYPE bapiret2.
  DATA ls_stko_ret    TYPE bapiret2.
  DATA ls_stpo_ret    TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret    TYPE bapiret2.

  DATA lo_mast        TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko        TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo        TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu        TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st     TYPE /inowits/mb_mast_st.
  DATA ls_stko_st     TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st     TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st     TYPE /inowits/mb_stpu_st.

  DATA lv_draft       TYPE i.
  DATA lt_tline       TYPE TABLE OF tline.
  DATA lt_tline1      TYPE TABLE OF tline.
  DATA lt_tline3      TYPE TABLE OF tline.
  DATA ls_tline       TYPE tline.

  DATA ls_mast_st1    TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1    TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1    TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1    TYPE /inowits/mb_stpu_st.

  DATA ls_header      TYPE cad_bicsk.
  DATA ls_return      TYPE cad_return-value.
  DATA ls_message     TYPE message-msgtx.
  DATA lt_bom_item    TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item    TYPE          cad_bom_item.
  DATA lt_sub_item    TYPE TABLE OF cssubitem.
  DATA ls_sub_item    TYPE          cssubitem.
  DATA lt_dms_class   TYPE TABLE OF cls_charac.
  DATA lt_sap_field   TYPE TABLE OF rfcdmsdata.
  DATA ls_stpo_api03  TYPE          stpo_api03.
  DATA lt_stpo_api03  TYPE TABLE OF stpo_api03.

  DATA lv_wf_txt      TYPE string.
  DATA lv_bom         TYPE string.
  DATA thead          TYPE thead.
  DATA thead1         TYPE thead.
  DATA thead2         TYPE thead.

  DATA ls_stpo1       TYPE stpo.
  DATA lv_stpoz       TYPE cim_count.

  DATA ls_stko1       TYPE stko.
  DATA lv_stkoz       TYPE cim_count.

  DATA lv_gen_type    TYPE /inowits/wf_gen_type.
  DATA lv_mat         TYPE string.
  DATA lv_usage       TYPE string.

  DATA lv_workitem_text_init    TYPE string.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  ln_transaction  = wd_context->get_child_node( name = 'TRANSACTION' ).
  ln_mast         = wd_context->get_child_node( name = 'MAST' ).
  ln_stko         = wd_context->get_child_node( name = 'STKO' ).
  ln_stpo         = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo_in      = wd_context->get_child_node( name = 'STPO_IN' ).
  ln_stpu         = wd_context->get_child_node( name = 'STPU' ).


  le_transaction  = ln_transaction->get_element( ).
  le_mast         = ln_mast->get_element( ).
  le_stko         = ln_stko->get_element( ).
*  le_stpo         = ln_stpo->get_element( ).
  le_stpo_in      = ln_stpo_in->get_element( ).
  le_stpu         = ln_stpu->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  le_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).


  DELETE ADJACENT DUPLICATES FROM lt_stpu .

  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  lv_lt_stpu = lo_interfacecontroller->stpu( ).

  lv_trans = wd_this->gv_trans."ls_transaction-trans_id.

  CALL METHOD /inowits/cl_wf=>get_final
    EXPORTING
      iv_workitem_id = wd_this->gv_workitem_id
    IMPORTING
      ev_is_final    = ev_final.

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->update
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->update
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.


  LOOP AT lt_stpo
    INTO ls_stpo.

    le_stpo         = ln_stpo->get_element( sy-tabix ).

    lv_sub_item = sy-tabix.

    IF ls_stpo-idnrk IS NOT INITIAL
    OR ls_stpo-doknr IS NOT INITIAL
    OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).

      IF ls_stpo_in-potx1 IS NOT INITIAL
      OR ls_stpo_in-roms1 IS NOT INITIAL.
        MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
      ls_stpo_st-transid = lv_trans.

      IF ls_stpo_st-stlkn IS INITIAL.

        CLEAR lv_num.

        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.

        MOVE lv_num TO ls_stpo_st-stlkn.

        le_stpo->set_attribute(
          EXPORTING
            name  = 'STLKN'
            value = ls_stpo_st-stlkn ).

      ENDIF.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->update
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_bom_item.
      IF ls_bom_item-meins = 'ST'.
        MOVE 'PC' TO ls_bom_item-meins.
      ENDIF.

      IF ( ls_bom_item-postp = 'D'
       AND ls_bom_item-upskz = 'X' )
      OR ( ls_bom_item-postp = 'T'
       AND ls_bom_item-upskz = 'X' ).

        MOVE ' ' TO ls_bom_item-upskz.

      ENDIF.

      IF ls_bom_item-avoau = ' 0.00'.
        MOVE ' ' TO ls_bom_item-avoau.
      ENDIF.

      IF ls_bom_item-ausch = ' 0.00'.
        MOVE ' ' TO ls_bom_item-ausch.
      ENDIF.

      IF ls_bom_item-nlfzt = ' 0'.
        MOVE ' ' TO ls_bom_item-nlfzt.
      ENDIF.

      IF ls_bom_item-nlfzv = '  0'.
        MOVE ' ' TO ls_bom_item-nlfzv.
      ENDIF.

      MOVE ' ' TO ls_bom_item-roame.

      IF ls_bom_item-sanfe = 'X'.

        MOVE ' ' TO ls_bom_item-sanfe.

      ENDIF.

      IF  ls_bom_item-dokar IS NOT INITIAL
      AND ls_bom_item-postp NE 'D'.

        MOVE-CORRESPONDING ls_bom_item TO ls_stpo_api03.
        APPEND ls_stpo_api03 TO lt_stpo_api03.

      ENDIF.

      APPEND ls_bom_item TO lt_bom_item.

      CLEAR: ls_tline.

      MOVE ls_stpo_st-item_text TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline3.


    ENDIF.

    IF ls_bom_item-upskz EQ 'X'.

      LOOP AT lt_stpu
        INTO ls_stpu
      WHERE item = ls_stpo-item.

        IF ls_stpu-upmng IS NOT INITIAL.

          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->update
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.

          MOVE-CORRESPONDING ls_stpu TO ls_sub_item.

          MOVE lv_sub_item TO ls_sub_item-posid.

          APPEND ls_sub_item TO lt_sub_item.

        ENDIF.

        CLEAR : ls_sub_item, ls_stpu.

      ENDLOOP.

    ENDIF.

    CLEAR : ls_stpo_st,ls_stpo,ls_bom_item,ls_stpo_in.

  ENDLOOP.


  IF iv_status EQ 'SUBMIT'.

    IF ev_final EQ 'X'.

      MOVE ls_mast-matnr TO ls_header-matnr.
      MOVE ls_mast-werks TO ls_header-werks.
      MOVE ls_mast-stlan TO ls_header-stlan.
      MOVE ls_mast-exstl TO ls_header-exstl.
      MOVE ls_mast-stlal TO ls_header-stlal.
      MOVE ls_mast-losvn TO ls_header-losvn.
      MOVE ls_mast-losbs TO ls_header-losbs.

      ls_header-tcode = 'CS01'.

      ls_header-datuv = sy-datum.

      IF ls_header-datuv IS NOT INITIAL.

        CONCATENATE sy-datum+6(2)
                    sy-datum+4(2)
                    sy-datum+0(4)
                          INTO ls_header-datuv.

      ENDIF.

      MOVE ls_stko_st-ztext TO ls_header-ztext.
      MOVE ls_stko_st-stlbe TO ls_header-stlbe.
      MOVE ls_stko_st-aennr TO ls_header-aennr.
      MOVE ls_stko_st-loekz TO ls_header-loekz.
      MOVE ls_stko_st-bmeng TO ls_header-bmeng.
      MOVE space            TO ls_header-cadkz.
      MOVE ls_stko_st-labor TO ls_header-labor.
      MOVE ls_stko_st-stktx TO ls_header-stktx.

      CLEAR : ls_tline.

      MOVE ls_stko_st-bom_ltext TO ls_tline-tdline.
      MOVE '/'                  TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline.

      CLEAR: ls_tline.

      MOVE ls_stko_st-bom_altext TO ls_tline-tdline.
      MOVE '/'                   TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline1.

      ls_header-stlst = '01'.

      CLEAR ls_message.

      CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
        EXPORTING
          i_bom_header   = ls_header
        IMPORTING
          e_return       = ls_return
          e_message      = ls_message
        TABLES
          bom_item       = lt_bom_item
          bom_sub_item   = lt_sub_item
          dms_class_data = lt_dms_class
          sap_field_data = lt_sap_field.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

      IF ls_return = 0.

        SELECT SINGLE stlnr
          FROM mast
          INTO lv_bom
         WHERE matnr EQ ls_header-matnr.

        IF lv_bom IS NOT INITIAL.

          MOVE lv_bom TO wd_this->gv_bom.

          UPDATE stzu SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          thead-tdspras   = 'EN'.
          thead-tdid      = 'MZU'.
          thead-tdobject  = 'BOM'.

          CONCATENATE sy-mandt 'M' lv_bom INTO thead-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead-tdid
              flanguage = thead-tdspras
              fname     = thead-tdname
              fobject   = thead-tdobject
            TABLES
              flines    = lt_tline.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'SAVE_TEXT'
            EXPORTING
              client   = sy-mandt
              header   = thead
            TABLES
              lines    = lt_tline
            EXCEPTIONS
              id       = 1
              language = 2
              name     = 3
              object   = 4
              OTHERS   = 5.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.


          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          UPDATE stko SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.


          SELECT MAX( stkoz )
            FROM stko
            INTO lv_stkoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlal
                        stkoz
            FROM stko
            INTO ls_stko1
           WHERE stlnr = lv_bom
             AND stkoz = lv_stkoz.

          thead1-tdspras    = 'EN'.
          thead1-tdid       = 'MKO'.
          thead1-tdobject   = 'BOM'.

          CONCATENATE ls_stko1-mandt
                      ls_stko1-stlty
                      ls_stko1-stlnr
                      ls_stko1-stlal
                      ls_stko1-stkoz
            INTO thead1-tdname.

          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead1-tdid
              flanguage = thead1-tdspras
              fname     = thead1-tdname
              fobject   = thead1-tdobject
            TABLES
              flines    = lt_tline1.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

          UPDATE stpo SET ltxsp = 'EN'
            WHERE stlnr = lv_bom.

          SELECT MAX( stpoz )
            FROM stpo
            INTO lv_stpoz
           WHERE stlnr = lv_bom.

          SELECT SINGLE mandt
                        stlty
                        stlnr
                        stlkn
                        stpoz
            FROM stpo
            INTO ls_stpo1
           WHERE stlnr = lv_bom
             AND stpoz = lv_stpoz.

          thead2-tdspras  = 'EN'.
          thead2-tdid     = 'MPO'.
          thead2-tdobject = 'BOM'.

          CONCATENATE ls_stpo1-mandt
                      ls_stpo1-stlty
                      ls_stpo1-stlnr
                      ls_stpo1-stlkn
                      ls_stpo1-stpoz
            INTO thead2-tdname.


          CALL FUNCTION 'CREATE_TEXT'
            EXPORTING
              fid       = thead2-tdid
              flanguage = thead2-tdspras
              fname     = thead2-tdname
              fobject   = thead2-tdobject
            TABLES
              flines    = lt_tline3.
          IF sy-subrc <> 0.
* Implement suitable error handling here
          ENDIF.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

        ENDIF.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = lv_mat
          IMPORTING
            output = lv_mat.

        CONCATENATE 'BOM Creation Request for Material'  lv_mat ',Plant' lv_gen_type 'and Usage' lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.

        CALL METHOD /inowits/cl_wf=>complete
          EXPORTING
            iv_workitem_id   = wd_this->gv_workitem_id
            iv_workitem_text = lv_workitem_text_init.

        CONCATENATE 'Bill of Material Creation Request has been Approved successfully.Reference Transaction ID is' lv_trans INTO  lv_msgty SEPARATED BY space.

        lo_el_message->set_attribute(
          name =  `MSGTY`
          value = lv_msgty ).

      ELSE.

        MOVE ls_message TO wd_this->gv_return.

      ENDIF.

    ELSE.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = lv_mat
        IMPORTING
          output = lv_mat.

      CONCATENATE 'BOM Creation Request for Material' lv_mat ',Plant' lv_gen_type '& Usage'  lv_usage 'with reference to transcation ID' lv_trans 'is pending for Approval' INTO lv_workitem_text_init SEPARATED BY space.

      CALL METHOD /inowits/cl_wf=>complete
        EXPORTING
          iv_workitem_id   = wd_this->gv_workitem_id
          iv_workitem_text = lv_workitem_text_init.

      CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been raised succesfully.' INTO lv_msgty SEPARATED BY space.

      lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

    ENDIF.

  ELSEIF iv_status EQ 'SENDBACK'.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.

    CONCATENATE 'BOM Creation Request for Material'
                lv_mat
                ',Plant'
                lv_gen_type
                '& Usage'
                lv_usage
                'with reference to transcation ID'
                lv_trans
                'has been Sentback'
           INTO lv_workitem_text_init
           SEPARATED BY space.

    CONCATENATE 'BOM Creation Request for Material with reference to transcation ID' lv_trans 'has been Sentback'
    INTO lv_msgty  SEPARATED BY space.

    lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).

*    CONCATENATE 'BOM Sentback for Transaction ID ' lv_trans
*      INTO lv_wf_txt
*      SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id   = wd_this->gv_workitem_id
        iv_workitem_text = lv_workitem_text_init.

  ELSEIF iv_status EQ 'REJECT'.

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id = wd_this->gv_workitem_id.

    CONCATENATE 'Bill of Material Creation Request with reference to Transcation ID' lv_trans 'has been Rejected successfully.'
    INTO lv_msgty  SEPARATED BY space.


    lo_el_message->set_attribute(
      name =  `MSGTY`
      value = lv_msgty ).

  ENDIF.

endmethod.

METHOD bom_gp_init .


  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_bom_gp_mast.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_bom_gp_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  IF ls_mast IS NOT INITIAL.

    le_mast->set_static_attributes(
      EXPORTING
        static_attributes = ls_mast ).

*    ln_mast->bind_structure( ls_mast ).

  ENDIF.



ENDMETHOD.

METHOD carry_mass_cng .

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <lt_item1>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <ls_item1>   TYPE          any.

  FIELD-SYMBOLS: <lt_head>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_head>    TYPE          any.
  FIELD-SYMBOLS: <fs_value>  TYPE any,
                 <fs_item>   TYPE any,
                 <fs_item_v> TYPE any.

  DATA lv_query      TYPE string.

  DATA lo_head       TYPE REF TO if_wd_context_node.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA comp_tab      TYPE         cl_abap_structdescr=>component_table.
  DATA comp_wa       LIKE LINE OF comp_tab.

  DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type

  DATA lt_names                   TYPE              wdr_context_attr_info_map.
  DATA ls_names                   LIKE LINE OF      lt_names.

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2 TYPE wd_this->elements_tabstrip2.

  DATA: lo_head_data TYPE REF TO data.
  DATA: lo_item_data TYPE REF TO data.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).
  lo_nd_tabstrip2->get_static_attributes_table( IMPORTING table = lt_tabstrip2 ).

*  IF lt_mass_cls_tab IS INITIAL.

  wd_this->get_node_info(
         EXPORTING
             io_node_name =   'MASS_HEAD'
         IMPORTING
             eo_node      =      lo_head
             ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_head
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_head_data
  ).

  ASSIGN lo_head_data->* TO <lt_head>.

  READ TABLE <lt_head> ASSIGNING <ls_head> INDEX 1.

  wd_this->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).
  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.


  MOVE 'select IS not INITIAL' TO lv_query.

  ASSIGN lo_item_data->* TO <lt_item>.


*  DELETE <lt_item> WHERE (lv_query).

  LOOP AT wd_this->tabstrip INTO DATA(ls_tabstrip).

    ASSIGN COMPONENT ls_tabstrip-field
        OF STRUCTURE <ls_head> TO <fs_value>.

    IF sy-subrc EQ 0.

      LOOP AT <lt_item> ASSIGNING <fs_item> WHERE (lv_query).

        ASSIGN COMPONENT ls_tabstrip-field
             OF STRUCTURE <fs_item> TO <fs_item_v>.

        IF sy-subrc EQ 0.

          <fs_item_v> = <fs_value>.
          MODIFY TABLE <lt_item> FROM <fs_item>.

        ENDIF.
      ENDLOOP.

    ENDIF.
  ENDLOOP.

  lo_item = wd_context->get_child_node( name = 'MASS_ITEM' ).
  IF <lt_item> IS NOT INITIAL.
    lo_item->bind_table( <lt_item> ).
  ENDIF.
***    ENDIF.


****      ELSE.
****
*****   report message
****        CALL METHOD lo_message_manager->report_error_message
****          EXPORTING
****            message_text = 'Select any one item'.
****        EXIT.
****
****      ENDIF.



ENDMETHOD.

METHOD change_bom .


  MOVE-CORRESPONDING wd_this->ls_mast TO ls_mast.

*  DATA ln_search_out TYPE REF TO if_wd_context_node.
*  DATA le_search_out TYPE REF TO if_wd_context_element.
*  DATA ls_search_out TYPE        wd_this->element_search_out.
*
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
*  le_search_out = ln_search_out->get_element( ).
*
*  le_search_out->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_search_out ).
*
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA le_mast TYPE REF TO if_wd_context_element.
*  DATA ls_mast TYPE        wd_this->element_mast.
*
*  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  le_mast = ln_mast->get_element( ).
*
*  MOVE-CORRESPONDING ls_search_out TO ls_mast.
*
*  ln_mast->bind_structure( ls_mast ).


ENDMETHOD.

METHOD change_get_data .

*  DATA ln_transaction TYPE REF TO if_wd_context_node.
*  DATA le_transaction TYPE REF TO if_wd_context_element.
*  DATA ls_transaction TYPE        wd_this->element_transaction.

  DATA lv_trans_c     TYPE string.
  DATA lv_trans       TYPE        /inowits/transid.

*  ln_transaction = wd_context->get_child_node( name = 'TRANSACTION' ).
*  le_transaction = ln_transaction->get_element( ).
*
*  wd_this->get_transaction( ).
*
*  le_transaction->get_static_attributes(
*  IMPORTING
*    static_attributes = ls_transaction ).

  lv_trans = wd_this->lv_transid = wd_this->gv_trans .
*
*  DATA lo_componentcontroller TYPE REF TO ig_componentcontroller .
*  lo_componentcontroller =   wd_this->get_componentcontroller_ctr( ).
*
*  lo_componentcontroller->get_transaction(
*    IMPORTING
*      transid =   lv_trans                      " /inowits/transid
*  ).

*  wd_this->get_transaction( IMPORTING transid = lv_trans ).
*  MOVE ls_transaction-trans_id TO wd_this->lv_transid.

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

*  MOVE wd_this->gv_trans TO lv_trans .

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


  lv_trans_c = wd_this->lv_transid.
  wd_this->init_obj( lv_trans_c ).

  DATA lv_username    TYPE          string.
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.

*  lv_username = wd_this->gv_user.
  lv_username = sy-uname."wd_this->gv_user.

  lv_obj_id = lv_trans_c.
  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_this->gv_m_attach = wd_this->wd_cpifc_attachment( ).

*
  wd_this->gv_m_attach->call_init(  iv_app_name   = 'BOM'
  iv_object_id  = lv_obj_id
  iv_username   = lv_username
  iv_width = '800' ).




ENDMETHOD.

METHOD change_update .


  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.
  DATA lt_mast TYPE        wd_this->elements_mast.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpu TYPE REF TO if_wd_context_node.
  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE        wd_this->element_stpu.
  DATA lt_stpu TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.
  DATA lt_stko TYPE        wd_this->elements_stko.

  DATA lv_trans TYPE       /inowits/transid.
  DATA lv_num   TYPE        string.

  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.

  DATA lo_mast TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st TYPE /inowits/mb_mast_st.
  DATA ls_stko_st TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st TYPE /inowits/mb_stpu_st.

  DATA lv_draft   TYPE i.
  DATA lv_count   TYPE i.

  DATA ls_mast_st1 TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1 TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1 TYPE /inowits/mb_stpu_st.

  DATA ln_visible  TYPE REF TO if_wd_context_node.

  DATA lv_gen_type TYPE /inowits/wf_gen_type.
  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.
  DATA lv_workitem_text_init    TYPE string.

  DATA lv_wf_txt    TYPE        string.

  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_false ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_true ).


  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.

  IF iv_status EQ 'SUBMIT'.

    MOVE-CORRESPONDING ls_mast TO ls_mast_st.
    ls_mast_st-transid = wd_this->gv_trans.

    lv_trans = wd_this->gv_trans.

    CREATE OBJECT lo_mast.


    CALL METHOD lo_mast->update
      EXPORTING
        i_mast   = ls_mast_st
      IMPORTING
        e_return = ls_mast_ret.

    ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
    le_stko = ln_stko->get_element( ).

    le_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_stko ).

    MOVE-CORRESPONDING ls_stko TO ls_stko_st.
    ls_stko_st-transid = lv_trans.

    CREATE OBJECT lo_stko.


    CALL METHOD lo_stko->update
      EXPORTING
        i_stko   = ls_stko_st
      IMPORTING
        e_return = ls_stko_ret.


    ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
    le_stpo = ln_stpo->get_element( ).

    ln_stpo->get_static_attributes_table(
      IMPORTING
        table = lt_stpo ).

    ln_stpo_in = wd_context->get_child_node( name = wd_this->wdctx_stpo_in ).
    le_stpo_in = ln_stpo_in->get_element( ).

    CLEAR: ls_stpo, ls_stpo_st.

    DELETE FROM /inowits/mb_stpo WHERE transid EQ lv_trans.   "added by vishali
    CLEAR lv_count.

    LOOP AT lt_stpo INTO ls_stpo.

      IF ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T'
      OR ls_stpo-postp = 'K'.

*      le_stpo_in->get_static_attributes(
*        IMPORTING
*          static_attributes = ls_stpo_in ).
*
*      IF ls_stpo_in IS NOT INITIAL.
*
*        MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
*
*      ENDIF.

        CLEAR : ls_stpo_st,ls_stpo_in.
        MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
        ls_stpo_st-transid = lv_trans.

        lv_count = lv_count + 1.  "added by vishali
        MOVE lv_count TO ls_stpo_st-sl_no.  "added by vishali

        IF ls_stpo_st-stlkn IS INITIAL.
          CLEAR lv_num.


          CALL FUNCTION 'NUMBER_GET_NEXT'
            EXPORTING
              nr_range_nr             = '01'
              object                  = '/INOWITS/N'
*             QUANTITY                = '1'
*             SUBOBJECT               = ' '
*             TOYEAR                  = '0000'
*             IGNORE_BUFFER           = ' '
            IMPORTING
              number                  = lv_num
*             QUANTITY                =
*             RETURNCODE              =
            EXCEPTIONS
              interval_not_found      = 1
              number_range_not_intern = 2
              object_not_found        = 3
              quantity_is_0           = 4
              quantity_is_not_1       = 5
              interval_overflow       = 6
              buffer_overflow         = 7
              OTHERS                  = 8.

          MOVE lv_num TO ls_stpo_st-stlkn.

        ENDIF.

        CREATE OBJECT lo_stpo.

        CALL METHOD lo_stpo->update
          EXPORTING
            i_stpo   = ls_stpo_st
          IMPORTING
            e_return = ls_stpo_ret.

      ENDIF.

    ENDLOOP.

    ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
    le_stpu = ln_stpu->get_element( ).

    ln_stpu->get_static_attributes_table(
      IMPORTING
        table = lt_stpu ).

*  DELETE ADJACENT DUPLICATES FROM lt_stpu COMPARING uposz.

    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

    DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.
    lv_lt_stpu = lo_interfacecontroller->stpu(
    ).

    IF lv_lt_stpu IS NOT INITIAL.
      MOVE lv_lt_stpu[] TO lt_stpu[].
    ENDIF.

    LOOP AT lt_stpu INTO ls_stpu.

      IF ls_stpu-upmng IS NOT INITIAL.

        MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
        ls_stpu_st-transid = lv_trans.

        CREATE OBJECT lo_stpu.

        CALL METHOD lo_stpu->update
          EXPORTING
            i_stpu   = ls_stpu_st
          IMPORTING
            e_return = ls_stpu_ret.

      ENDIF.

    ENDLOOP.

  ENDIF.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
    EXPORTING
      input  = lv_mat
    IMPORTING
      output = lv_mat.


  IF iv_status EQ 'SUBMIT'.

    CONCATENATE 'BOM Change Request for Material'
                lv_mat
                ',Plant'
                lv_gen_type
                'and Usage'
                lv_usage
                'with reference to transcation ID'
                lv_trans
*                'is pending for Approval'
       INTO lv_workitem_text_init.
*       separated by space.

    CALL METHOD /inowits/cl_wf=>complete
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
        iv_workitem_text     = lv_workitem_text_init
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.
*      et_message              = lt_mess.

    wd_this->gt_receivers = et_mail_id .  "added by vishali

    "added on 24.11.2016
    CONCATENATE 'Bill of Material(transid-' lv_trans ')'
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Change request has been raised. Transaction id- '
    lv_trans INTO ev_msg SEPARATED BY space.
    "ends

  ELSEIF iv_status EQ 'SENDBACK'.

*    CONCATENATE 'BOM Sentback for Transaction ID ' lv_trans
*      INTO lv_wf_txt
*      SEPARATED BY space.

    CONCATENATE 'BOM Change Request for Material'
                lv_mat
                ',Plant'
                lv_gen_type
                'and Usage'
                lv_usage
                'with reference to transcation ID'
                lv_trans
                'has Sentback'
           INTO lv_workitem_text_init.
*           separated by space.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
        iv_workitem_text     = lv_workitem_text_init
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.
*      et_message              = lt_mess.

    wd_this->gt_receivers = et_mail_id .  "added by vishali

    "added on 24.11.2016
    CONCATENATE 'Bill of Material(transid-' lv_trans ')'
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Change request has been Sentback from Reviewer. Transaction id- '
    lv_trans INTO ev_msg SEPARATED BY space.
    "ends

  ELSEIF iv_status EQ 'REJECT'.

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.
*      et_message              = lt_mess.
    wd_this->gt_receivers = et_mail_id .  "added by vishali

    "added on 24.11.2016
    CONCATENATE 'Bill of Material(transid-' lv_trans ')'
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Change request has been Rejected from Reviewer. Transaction id- '
    lv_trans INTO ev_msg SEPARATED BY space.
    "ends
  ENDIF.




*
*  ln_stpo_in = wd_context->get_child_node( name = wd_this->wdctx_stpo_in ).
*  le_stpo_in = ln_stpo_in->get_element( ).
*
*  ln_stpo_in->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpo_in ).


*  LOOP AT lt_stpo_in INTO ls_stpo_in.
*
*    MOVE-CORRESPONDING ls_stpo_in TO ls_stpo_in_st.
*    ls_stpo_in_st-transid = lv_trans.
*
*    CREATE OBJECT lo_stpo_in.
*
*    CALL METHOD lo_stpo->update
*      EXPORTING
*        i_stpo   = ls_stpo_in_st
*      IMPORTING
*        e_return = ls_stpo_in_ret.
*         et_stpo_in = lt_stpo_in1.
*
*  ENDLOOP.


*  CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE'
*    EXPORTING
*      iv_trans_id = lv_trans
*      iv_role_id  = '2'.

ENDMETHOD.

METHOD copy_sel_varient .
  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA ls_stpo_buf TYPE /inowits/mb_stpo.

  DATA: lt_sel TYPE wdr_context_element_set,
        ls_sel TYPE LINE OF wdr_context_element_set.
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lv_matnr TYPE matnr.




  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_nd_stpo->get_selected_elements( RECEIVING set = lt_sel ).

  IF lt_sel IS NOT INITIAL.
    LOOP AT lt_sel INTO ls_sel.
      ls_sel->get_static_attributes( IMPORTING static_attributes = ls_stpo ).
      MOVE-CORRESPONDING ls_stpo TO ls_stpo_buf.
      APPEND ls_stpo TO lt_stpo.
      APPEND ls_stpo_buf TO wd_this->gt_stpo_var.
    ENDLOOP.
  ENDIF.

  "Temp
  lo_nd_stpo->bind_table( lt_stpo ).
  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
  lo_nd_mast->get_attribute( EXPORTING name = 'MATNR' IMPORTING value = lv_matnr ).
  lo_interfacecontroller->copy_disp_to_buffer(
   iv_matnr =    lv_matnr                      " matnr
  ).

  "End.
ENDMETHOD.

method CREATE_ALERT .


  CALL FUNCTION '/INOWITS/P_ALERT'
  EXPORTING
    iv_alert_template        = lv_template
*     IV_APP_NAME              =
    iv_subject               = 'BOM Mass Change'
*   IMPORTING
*     ES_RETURN                =
  TABLES
    IT_RECIEVER_DETAIL       = lt_receivers
    IT_KEY_VALUE             = lt_key_values
    .


endmethod.

METHOD create_comm .

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .

  lo_interfacecontroller =   wd_this->wd_cpifc_comment_object( ).

  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

  lo_cmp_usage =   wd_this->wd_cpuse_comment_object( ).

  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller->update(
   EXPORTING
     iv_app_name =  'BOM'                     " char3
     obj_id      =  lv_transid                        " string
  ).

ENDMETHOD.

METHOD create_dyn_node_alv .

  DATA lr_select_all             TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_deselect_all           TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_delete           TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_undo             TYPE REF TO cl_salv_wd_fe_button.
  DATA lr_insert           TYPE REF TO cl_salv_wd_fe_button.

  DATA button1                TYPE REF TO cl_salv_wd_function.
  DATA button2                TYPE REF TO cl_salv_wd_function.
  DATA button3                TYPE REF TO cl_salv_wd_function.
  DATA button4              TYPE REF TO cl_salv_wd_function.
  DATA button5              TYPE REF TO cl_salv_wd_function.


  DATA : l_view_controller_api TYPE REF TO if_wd_view_controller,
         lr_column             TYPE REF TO cl_salv_wd_column, " Table fo rcolumn ref
*         lr_column             TYPE REF TO cl_salv_wd, " Table fo rcolumn ref
         ls_columns            TYPE salv_wd_s_column_ref, " Structure for column ref
         lt_columns            TYPE salv_wd_t_column_ref, " Structure for column ref
         lr_input              TYPE REF TO cl_salv_wd_uie_input_field,
         lr_check              TYPE REF TO cl_salv_wd_uie_checkbox,
         lr_text               TYPE REF TO cl_salv_wd_uie_text_view,
         l_value               TYPE REF TO cl_salv_wd_config_table,
         lr_column_settings    TYPE REF TO if_salv_wd_column_settings,
         lr_table_settings     TYPE REF TO if_salv_wd_table_settings,
         lr_std                TYPE REF TO cl_salv_wd_config_table.

  DATA lo_col_header      TYPE REF TO   cl_salv_wd_column_header.
  DATA ls_component           TYPE          cl_abap_structdescr=>component.
  DATA lr_type                TYPE REF TO   cl_abap_datadescr.
  DATA lt_components          TYPE          cl_abap_structdescr=>component_table.
  DATA lt_components1         TYPE          cl_abap_structdescr=>component_table.
  DATA lt_tab                 TYPE TABLE OF t681e.
  DATA lv_count               TYPE          i.
  DATA lv_tab_final           TYPE          string.
  DATA lv_len                 TYPE          i.
  DATA lr_root_info           TYPE REF TO   if_wd_context_node_info.
  DATA lr_node_info           TYPE REF TO   if_wd_context_node_info.
  DATA lr_structdescr         TYPE REF TO   cl_abap_structdescr.
  DATA lo_interfacecontroller TYPE REF TO   iwci_salv_wd_table.
  DATA dyn_node               TYPE REF TO   if_wd_context_node.
  DATA dyn_node1              TYPE REF TO   if_wd_context_node.
  DATA ls_tabstrip_val2 TYPE        wd_this->element_tabstrip2.
  DATA lr_col                 TYPE REF TO cl_salv_wd_column.

  DATA struct_type            TYPE REF TO  cl_abap_structdescr.
  DATA comp_tab               TYPE         cl_abap_structdescr=>component_table.
  DATA comp                   LIKE LINE OF comp_tab.
  DATA table_type             TYPE REF TO  cl_abap_tabledescr."Table type

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  DATA lv_tabname  TYPE dcobjdef-name.
  DATA lt_keyfield TYPE TABLE OF cacs_s_cond_keyfields.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  IF lo_el_tabstrip1 IS NOT INITIAL.

    lo_el_tabstrip1->get_static_attributes(
   IMPORTING
     static_attributes = ls_tabstrip1 ).

  ENDIF.


  DATA lo_cmp_usage           TYPE REF TO  if_wd_component_usage.

  DATA lr_col_header          TYPE REF TO  cl_salv_wd_column_header.
  DATA lr_if_controller       TYPE REF TO  iwci_salv_wd_table.
  DATA lr_config              TYPE REF TO  cl_salv_wd_config_table.
  DATA lr_settings            TYPE REF TO  cl_salv_wd_function_std.
  DATA lr_column_cell_editor  TYPE REF TO  cl_salv_wd_uie.
  DATA lr_input_field         TYPE REF TO  cl_salv_wd_uie_input_field.
  DATA lr_dropdown TYPE REF TO cl_salv_wd_uie_dropdown_by_key.

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2 TYPE wd_this->elements_tabstrip2.
  DATA ls_tabstrip2 TYPE wd_this->element_tabstrip2.

  DATA lv_insdel TYPE char1.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).
  lo_nd_tabstrip2->get_static_attributes_table( IMPORTING table = lt_tabstrip2 ).

  DATA lt_tabstrip TYPE wd_this->elements_tabstrip2.
  DATA lt_dyn_table           TYPE REF TO   data.
  DATA lw_dyn_table           TYPE REF TO   data.

  DATA cx_wd_context   TYPE REF TO cx_root.

  DATA lt_mmx                TYPE TABLE OF /inowits/mdm_mmx.
  DATA ls_mmx                TYPE          /inowits/mdm_mmx.


  FIELD-SYMBOLS: <fs_column1> LIKE LINE OF  lt_columns.
  FIELD-SYMBOLS: <fs_table>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <fs_wa>      TYPE          any.


  CLEAR wd_this->tabstrip.

  IF wd_this->gv_wid IS INITIAL AND wd_this->gt_mmx IS INITIAL.

    IF lt_tabstrip2 IS NOT INITIAL.

      LOOP AT lt_tabstrip2 INTO ls_tabstrip2 WHERE select IS NOT INITIAL.

        APPEND ls_tabstrip2 TO wd_this->tabstrip.
        CLEAR ls_tabstrip2.

      ENDLOOP.

    ENDIF.
  ELSE.

    APPEND LINES OF wd_this->gt_mmx TO lt_mmx.

    READ TABLE lt_mmx INTO ls_mmx INDEX 1.

    lv_tabname = ls_mmx-tab_name.

    LOOP AT lt_mmx INTO ls_mmx.

      ls_tabstrip_val2-field = ls_mmx-fieldname.
      ls_tabstrip_val2-rollname = ls_mmx-rollname.

      APPEND ls_tabstrip_val2 TO wd_this->tabstrip.

      CLEAR ls_tabstrip_val2.

    ENDLOOP.

  ENDIF.

  IF wd_this->tabstrip IS NOT INITIAL.

    IF ls_tabstrip1-tables IS NOT INITIAL.
      lv_tabname = ls_tabstrip1-tables.
    ELSE.
      lv_tabname = wd_this->tabname.
    ENDIF.

    CLEAR lv_insdel.

    IF lv_tabname EQ 'STPO'.
      READ TABLE wd_this->tabstrip INTO DATA(ls_fld) WITH KEY field = 'MENGE'.
      IF sy-subrc EQ 0.
        READ TABLE wd_this->tabstrip INTO ls_fld WITH KEY field = 'MEINS'.
        IF sy-subrc EQ 0.
          READ TABLE wd_this->tabstrip INTO ls_fld WITH KEY field = 'POSNR'.
          IF sy-subrc IS INITIAL.
            MOVE 'X' TO lv_insdel.
          ENDIF.
        ENDIF.
      ENDIF.
    ENDIF.

    CALL FUNCTION 'CACS_GET_TABLE_FIELDS'
      EXPORTING
        i_tabname  = lv_tabname
      TABLES
        t_keyfield = lt_keyfield.

    DELETE lt_keyfield WHERE fieldname = 'MANDT'.

    IF wd_this->gv_wid IS INITIAL AND wd_this->gt_mmx IS INITIAL.

      lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = '/INOWITS/SEL_CHK' ).
      ls_component-name = 'SELECT'.
      ls_component-type = lr_type.
      APPEND ls_component TO lt_components.
      CLEAR :  lr_type, ls_component.

      IF ls_tabstrip1-tables EQ 'STPO' OR wd_this->tabname EQ 'STPO'.
        lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = 'VBKZ' ).
        ls_component-name = 'VBKZ'.
        ls_component-type = lr_type.
        APPEND ls_component TO lt_components.
        CLEAR :  lr_type, ls_component.       "Added for indicator

      ENDIF.

      lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = 'MATNR' ).
      ls_component-name = 'MATNR'.
      ls_component-type = lr_type.
      APPEND ls_component TO lt_components.
      CLEAR :  lr_type, ls_component.

      lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = 'STALT' ).
      ls_component-name = 'STLAL'.
      ls_component-type = lr_type.
      APPEND ls_component TO lt_components.
      CLEAR :  lr_type, ls_component.

      IF ls_tabstrip1-tables EQ 'STPO' OR wd_this->tabname EQ 'STPO'.
        lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = 'IDNRK' ).
        ls_component-name = 'IDNRK'.
        ls_component-type = lr_type.
        APPEND ls_component TO lt_components.
        CLEAR :  lr_type, ls_component.       "Added for indicator

      ENDIF.

      DELETE lt_keyfield WHERE fieldname = 'MATNR'
                          OR  fieldname = 'STLAL'.

      LOOP AT lt_keyfield INTO DATA(ls_keyfield) .

        lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = ls_keyfield-rollname ).
        ls_component-name = ls_keyfield-fieldname.
        ls_component-type = lr_type.
        APPEND ls_component TO lt_components.
        CLEAR :  lr_type, ls_component.

      ENDLOOP.

    ENDIF.

    LOOP AT wd_this->tabstrip INTO ls_tabstrip_val2.
      lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = ls_tabstrip_val2-rollname ).
      ls_component-name = ls_tabstrip_val2-field.
      ls_component-type = lr_type.
      APPEND ls_component TO lt_components.

      CLEAR :  lr_type, ls_component.

    ENDLOOP.

    struct_type = cl_abap_structdescr=>create( lt_components ).
    table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).

    et_comp_tab = lt_components.

    IF lv_tab_def IS INITIAL.
******* Next, create a new structure and assign it to a new dynamic context node *******
      CALL METHOD cl_abap_structdescr=>create
        EXPORTING
          p_components = lt_components
        RECEIVING
          p_result     = lr_structdescr.

      CREATE DATA lt_dyn_table TYPE HANDLE table_type.
      ASSIGN lt_dyn_table->* TO <fs_table>.                  "Dynamic table

*"* Moving data to Internal Table
*    ASSIGN lt_dyn_table->* TO <fs_table>.
      CREATE DATA lw_dyn_table LIKE LINE OF <fs_table>.
      ASSIGN lw_dyn_table->* TO <fs_wa>.
      APPEND <fs_wa> TO <fs_table>.

      lr_root_info = wd_context->get_node_info( ).

      TRY .

          lr_root_info->remove_child_node( EXPORTING name = 'MASS_ITEM').

        CATCH cx_wd_context.

      ENDTRY.

      TRY .

***************************Head***********************
          CALL METHOD lr_root_info->add_new_child_node
            EXPORTING
              name                         = 'MASS_ITEM'
              is_initialize_lead_selection = abap_false
              static_element_rtti          = lr_structdescr
              is_static                    = abap_true
              is_singleton                 = abap_false
            RECEIVING
              child_node_info              = lr_node_info.

        CATCH cx_wd_context.

      ENDTRY.

      dyn_node = wd_context->get_child_node( name = 'MASS_ITEM' ).
***********************************************************************
      dyn_node->bind_table( <fs_table> ).  " Bind Empty Table

      lo_cmp_usage = wd_this->wd_cpuse_mass_alv( ).

      IF lo_cmp_usage->has_active_component( ) IS INITIAL.
        lo_cmp_usage->create_component( ).
      ENDIF.

      lo_interfacecontroller = wd_this->wd_cpifc_mass_alv( ).

      lo_interfacecontroller->set_data( r_node_data = dyn_node ).   " ref to if_wd_context_node

* Get reference to model
      lr_if_controller = wd_this->wd_cpifc_mass_alv( ).
      lr_config        = lr_if_controller->get_model( ).

* Set the UI elements.
      lr_column_settings ?= lr_config.
      lt_columns = lr_column_settings->get_columns( ).

      CREATE OBJECT lr_select_all .
      CREATE OBJECT lr_deselect_all.
      CREATE OBJECT lr_delete.
      CREATE OBJECT lr_insert.
      CREATE OBJECT lr_undo.

**      lr_select_all->set_text( 'Mass Extend' ).
      lr_select_all->set_image_source( 'ICON_SELECT_ALL' ).
      lr_select_all->set_tooltip( 'Select All' ).

      lr_deselect_all->set_image_source( 'ICON_DESELECT_ALL' ).
      lr_deselect_all->set_tooltip( 'Deselect All' ).


      IF ls_tabstrip1-tables EQ 'STPO' OR wd_this->tabname EQ 'STPO'.
        IF lv_insdel EQ 'X'.
          lr_insert->set_image_source( '~Icon/NewItem' ).
          lr_insert->set_text( 'Insert' ).
          lr_insert->set_tooltip( 'Insert' ).

*       " Added for indicator
          lr_undo->set_image_source( '~Icon/Undo' ).
          lr_undo->set_text( 'Undo Del' ).
          lr_undo->set_tooltip( 'Undo Deleted Component' ).

          lr_delete->set_image_source( '~Icon/Delete' ).
          lr_delete->set_text( 'Delete' ).
          lr_delete->set_tooltip( 'Delete' ).

          button3 = lr_config->if_salv_wd_function_settings~create_function_right( id =
          'LBTN3' ).
          button3->set_editor( lr_insert ).

          button4 = lr_config->if_salv_wd_function_settings~create_function_right( id =
          'LBTN4' ).
          button4->set_editor( lr_delete ).

          button5 = lr_config->if_salv_wd_function_settings~create_function_right( id =
          'LBTN5' ).
          button5->set_editor( lr_undo ).

        ENDIF.
      ENDIF.

      button1 = lr_config->if_salv_wd_function_settings~create_function( id =
       'LBTN1' ).
      button1->set_editor( lr_select_all ).

      button2 = lr_config->if_salv_wd_function_settings~create_function( id =
       'LBTN2' ).
      button2->set_editor( lr_deselect_all ).


      lr_config->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).
*      lv_value->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).

      lr_config->if_salv_wd_table_settings~set_read_only( abap_false ).
      lr_config->if_salv_wd_table_settings~set_row_selectable( abap_false ).
      lr_config->if_salv_wd_table_settings~set_scrollable_col_count( '5' ).
      lr_config->if_salv_wd_table_settings~set_visible_row_count( 10 ).
      lr_config->if_salv_wd_std_functions~set_export_allowed( abap_false ).
      lr_config->if_salv_wd_std_functions~set_dialog_settings_allowed( abap_false )."Remove the Settings in screen
      lr_config->if_salv_wd_std_functions~set_pdf_allowed( abap_false ).
      lr_config->if_salv_wd_std_functions~set_edit_append_row_allowed( abap_false ).
      lr_config->if_salv_wd_std_functions~set_edit_check_available( abap_false ).
      lr_config->if_salv_wd_std_functions~set_edit_delete_row_allowed( abap_false ).
      lr_config->if_salv_wd_std_functions~set_edit_insert_row_allowed( abap_false ).
      lr_config->if_salv_wd_std_functions~set_view_list_allowed( abap_false ).

      CALL METHOD lr_config->if_salv_wd_column_settings~get_columns
        RECEIVING
          value = lt_columns.

      LOOP AT lt_columns INTO ls_columns.

        READ TABLE lt_keyfield INTO ls_keyfield WITH KEY fieldname = ls_columns-id.

        IF sy-subrc EQ 0.

          CREATE OBJECT lr_text.

          CALL METHOD lr_text->set_text_fieldname
            EXPORTING
              value = ls_columns-id.

          lr_column = ls_columns-r_column.

          lr_column->set_cell_editor( lr_text ).
          lr_column->set_fixed_position( cl_wd_abstr_table_column=>e_fixed_position-left ).

          IF ls_columns-id = 'STLKN'
                         OR   ls_columns-id = 'STPOZ'
                         OR   ls_columns-id = 'STLNR'
                         OR   ls_columns-id = 'STKOZ'
                         OR   ls_columns-id = 'WERKS'
                         OR   ls_columns-id = 'STLAN'.

            lr_column->set_visible( if_wdl_core=>visibility_none ).

          ENDIF.

        ELSE.

          IF ls_columns-id EQ 'SELECT'." or ls_columns-id eq 'VBKZ'.

            lr_column = ls_columns-r_column.
            CREATE OBJECT lr_check
              EXPORTING
                checked_fieldname = ls_columns-id.

            CALL METHOD lr_column->set_cell_editor
              EXPORTING
                value = lr_check.

            lr_column = ls_columns-r_column.
            lr_column->set_cell_editor( lr_check ).
            lr_column->set_width( '50' ).
            lr_column->set_fixed_position( cl_wd_abstr_table_column=>e_fixed_position-left ).

            lr_table_settings ?= lr_config.
            lr_table_settings->set_read_only( abap_false ).

          ELSEIF ls_columns-id EQ 'MATNR'
              OR ls_columns-id EQ 'STLAL'
               OR ls_columns-id EQ 'VBKZ'.

            CREATE OBJECT lr_text.

            CALL METHOD lr_text->set_text_fieldname
              EXPORTING
                value = ls_columns-id.

            lr_column = ls_columns-r_column.

            lr_column->set_cell_editor( lr_text ).

            IF ls_columns-id EQ 'VBKZ'.

*              lr_config->if_salv_wd_table_settings~set_read_only( ).

              CREATE OBJECT lr_dropdown EXPORTING selected_key_fieldname = 'VBKZ'.

              lr_dropdown->set_read_only( ).
              lr_column->set_cell_editor( lr_dropdown ).

            ENDIF.

            lr_column->set_fixed_position( cl_wd_abstr_table_column=>e_fixed_position-left ).

          ELSE.
            lr_column = ls_columns-r_column.
            CREATE OBJECT lr_input
              EXPORTING
                value_fieldname = ls_columns-id.
            CALL METHOD lr_column->set_cell_editor
              EXPORTING
                value = lr_input.
            lr_table_settings ?= lr_config.
            lr_table_settings->set_read_only( abap_false ).

          ENDIF.
        ENDIF.
      ENDLOOP.

    ENDIF.

  ENDIF.
ENDMETHOD.

METHOD create_dyn_node_haeder .

  DATA : l_view_controller_api TYPE REF TO if_wd_view_controller,
         lr_column             TYPE REF TO cl_salv_wd_column, " Table fo rcolumn ref
         ls_columns            TYPE salv_wd_s_column_ref, " Structure for column ref
         lt_columns            TYPE salv_wd_t_column_ref, " Structure for column ref
         lr_input              TYPE REF TO cl_salv_wd_uie_input_field,
         l_value               TYPE REF TO cl_salv_wd_config_table,
         lr_column_settings    TYPE REF TO if_salv_wd_column_settings,
         lr_table_settings     TYPE REF TO if_salv_wd_table_settings,
         lr_std                TYPE REF TO cl_salv_wd_config_table.

  DATA ls_component           TYPE          cl_abap_structdescr=>component.
  DATA lr_type                TYPE REF TO   cl_abap_datadescr.
  DATA lt_components          TYPE          cl_abap_structdescr=>component_table.
  DATA lt_components1         TYPE          cl_abap_structdescr=>component_table.
  DATA lt_tab                 TYPE TABLE OF t681e.
  DATA lv_count               TYPE          i.
  DATA lv_tab_final           TYPE          string.
  DATA lv_len                 TYPE          i.
  DATA lr_root_info           TYPE REF TO   if_wd_context_node_info.
  DATA lr_node_info           TYPE REF TO   if_wd_context_node_info.
  DATA lr_structdescr         TYPE REF TO   cl_abap_structdescr.
  DATA lo_interfacecontroller TYPE REF TO   iwci_salv_wd_table.
  DATA dyn_node               TYPE REF TO   if_wd_context_node.
  DATA dyn_node1              TYPE REF TO   if_wd_context_node.
  DATA ls_tabstrip_val2 TYPE        wd_this->element_tabstrip2.

  DATA cx_wd_context          TYPE REF TO cx_root.

  DATA struct_type            TYPE REF TO  cl_abap_structdescr.
  DATA comp_tab               TYPE         cl_abap_structdescr=>component_table.
  DATA comp                   LIKE LINE OF comp_tab.
  DATA table_type             TYPE REF TO  cl_abap_tabledescr."Table type

  DATA lo_cmp_usage           TYPE REF TO  if_wd_component_usage.

  DATA lr_col_header          TYPE REF TO  cl_salv_wd_column_header.
  DATA lr_if_controller       TYPE REF TO  iwci_salv_wd_table.
  DATA lr_config              TYPE REF TO  cl_salv_wd_config_table.
  DATA lr_settings            TYPE REF TO  cl_salv_wd_function_std.
  DATA lr_column_cell_editor  TYPE REF TO  cl_salv_wd_uie.

  DATA lr_input_field         TYPE REF TO  cl_salv_wd_uie_input_field.
  DATA lt_dyn_table           TYPE REF TO   data.
  DATA lw_dyn_table           TYPE REF TO   data.

  DATA lt_mmx          TYPE TABLE OF  /inowits/mdm_mmx.
  DATA ls_mmx          TYPE /inowits/mdm_mmx.

  FIELD-SYMBOLS: <fs_column1> LIKE LINE OF  lt_columns.
  FIELD-SYMBOLS: <fs_table>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <fs_wa>      TYPE          any.

  DATA lo_nd_tabstrip2 TYPE REF TO if_wd_context_node.
  DATA lt_tabstrip2 TYPE wd_this->elements_tabstrip2.
  DATA ls_tabstrip2 TYPE wd_this->element_tabstrip2.

  lo_nd_tabstrip2 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip2 ).
  lo_nd_tabstrip2->get_static_attributes_table( IMPORTING table = lt_tabstrip2 ).


  CLEAR wd_this->tabstrip.

  IF wd_this->gv_wid IS INITIAL AND wd_this->gt_mmx IS INITIAL.

    IF lt_tabstrip2 IS NOT INITIAL.

      LOOP AT lt_tabstrip2 INTO ls_tabstrip2 WHERE select IS NOT INITIAL.

        APPEND ls_tabstrip2 TO wd_this->tabstrip.
        CLEAR ls_tabstrip2.

      ENDLOOP.
    ENDIF.
  ELSE.
    DATA lv_tabname  TYPE dcobjdef-name.
    DATA lt_keyfield TYPE TABLE OF cacs_s_cond_keyfields.

    APPEND LINES OF wd_this->gt_mmx TO lt_mmx.

    READ TABLE lt_mmx INTO ls_mmx INDEX 1.

    lv_tabname = ls_mmx-tab_name.

    CALL FUNCTION 'CACS_GET_TABLE_FIELDS'
      EXPORTING
        i_tabname  = lv_tabname
      TABLES
        t_keyfield = lt_keyfield.

    DELETE lt_keyfield WHERE fieldname = 'MANDT'.

*    DELETE lt_mmx WHERE fieldname = 'SELECT'.
    DELETE lt_mmx WHERE fieldname = 'SELECT'
                     OR fieldname = 'MATNR'
                     OR fieldname = 'VBKZ'
                     OR fieldname = 'STLAL'.

    LOOP AT lt_mmx INTO ls_mmx.

      READ TABLE lt_keyfield INTO DATA(ls_keyfield) WITH KEY fieldname = ls_mmx-fieldname.
      IF sy-subrc NE 0.
        ls_tabstrip_val2-field = ls_mmx-fieldname.
        ls_tabstrip_val2-rollname = ls_mmx-rollname.

        APPEND ls_tabstrip_val2 TO wd_this->tabstrip.

        CLEAR ls_tabstrip_val2.
      ENDIF.

    ENDLOOP.

  ENDIF.

  IF wd_this->tabstrip IS NOT INITIAL.

    LOOP AT wd_this->tabstrip INTO ls_tabstrip_val2.
      lr_type ?= cl_abap_typedescr=>describe_by_name( p_name = ls_tabstrip_val2-rollname ).
      ls_component-name = ls_tabstrip_val2-field.
      ls_component-type = lr_type.
      APPEND ls_component TO lt_components.

      CLEAR :  lr_type, ls_component.

    ENDLOOP.

    struct_type = cl_abap_structdescr=>create( lt_components ).
    table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).

**    et_comp_tab = lt_components.

******* Next, create a new structure and assign it to a new dynamic context node *******
    CALL METHOD cl_abap_structdescr=>create
      EXPORTING
        p_components = lt_components
      RECEIVING
        p_result     = lr_structdescr.

    CREATE DATA lt_dyn_table TYPE HANDLE table_type.
    ASSIGN lt_dyn_table->* TO <fs_table>.                  "Dynamic table

*"* Moving data to Internal Table
*    ASSIGN lt_dyn_table->* TO <fs_table>.
    CREATE DATA lw_dyn_table LIKE LINE OF <fs_table>.
    ASSIGN lw_dyn_table->* TO <fs_wa>.
    APPEND <fs_wa> TO <fs_table>.

    lr_root_info = wd_context->get_node_info( ).
    TRY .

        lr_root_info->remove_child_node( EXPORTING name = 'MASS_HEAD').

      CATCH cx_wd_context.

    ENDTRY.


    TRY .
****************************Item **************************
        CALL METHOD lr_root_info->add_new_child_node
          EXPORTING
            name                         = 'MASS_HEAD'
            is_initialize_lead_selection = abap_false
            static_element_rtti          = lr_structdescr
            is_static                    = abap_true
            is_singleton                 = abap_false
          RECEIVING
            child_node_info              = lr_node_info.

      CATCH cx_wd_context.

    ENDTRY.


    dyn_node1 = wd_context->get_child_node( name = 'MASS_HEAD' ).

    dyn_node1->bind_table( <fs_table> ).  " Bind Empty Table

    lo_cmp_usage = wd_this->wd_cpuse_mass_head_alv( ).

    IF lo_cmp_usage->has_active_component( ) IS INITIAL.
      lo_cmp_usage->create_component( ).
    ENDIF.

    lo_interfacecontroller = wd_this->wd_cpifc_mass_head_alv( ).

    lo_interfacecontroller->set_data( r_node_data = dyn_node1 ).   " ref to if_wd_context_node

* Get reference to model
    lr_if_controller = wd_this->wd_cpifc_mass_head_alv( ).
    lr_config        = lr_if_controller->get_model( ).

* Set the UI elements.
    lr_column_settings ?= lr_config.
    lt_columns = lr_column_settings->get_columns( ).
    lr_config->if_salv_wd_table_settings~set_fixed_table_layout( abap_true ).
    lr_config->if_salv_wd_table_settings~set_read_only( abap_false ).
    lr_config->if_salv_wd_table_settings~set_row_selectable( abap_false ).
    lr_config->if_salv_wd_table_settings~set_scrollable_col_count( '7' ).
    lr_config->if_salv_wd_table_settings~set_visible_row_count( 1 ).
    lr_config->if_salv_wd_std_functions~set_export_allowed( abap_false ).
    lr_config->if_salv_wd_std_functions~set_dialog_settings_allowed( abap_false )."Remove the Settings in screen
    lr_config->if_salv_wd_std_functions~set_pdf_allowed( abap_false ).
    lr_config->if_salv_wd_std_functions~set_edit_append_row_allowed( abap_false ).
    lr_config->if_salv_wd_std_functions~set_edit_check_available( abap_false ).
    lr_config->if_salv_wd_std_functions~set_edit_delete_row_allowed( abap_false ).
    lr_config->if_salv_wd_std_functions~set_edit_insert_row_allowed( abap_false ).
    lr_config->if_salv_wd_std_functions~set_view_list_allowed( abap_false ).

    CALL METHOD lr_config->if_salv_wd_column_settings~get_columns
      RECEIVING
        value = lt_columns.
    LOOP AT lt_columns INTO ls_columns.

      lr_column = ls_columns-r_column.
      CREATE OBJECT lr_input
        EXPORTING
          value_fieldname = ls_columns-id.
      CALL METHOD lr_column->set_cell_editor
        EXPORTING
          value = lr_input.
      lr_table_settings ?= lr_config.
      lr_table_settings->set_read_only( abap_false ).
    ENDLOOP.

  ENDIF.

ENDMETHOD.

METHOD emami_validation .

  FIELD-SYMBOLS: <fs_rc29n> TYPE rc29n.
  DATA: lv_var1(60) TYPE c.
  DATA: lv_matnr TYPE rc29n-matnr.
  DATA: lv_werks TYPE rc29n-werks.
  DATA: lv_business TYPE zbusiness.
  DATA: lv_count TYPE i.
  DATA: lv_flag TYPE char1.
  DATA  lv_message TYPE string.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.


  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).
  IF ls_mast-stlan EQ 1.

    IF lt_stpo IS NOT INITIAL.

      SELECT matnr,
             mtart,
             zbusiness
             FROM mara INTO TABLE @DATA(lt_mara)
             FOR ALL ENTRIES IN @lt_stpo
             WHERE matnr = @lt_stpo-idnrk.

      DATA(lt_mara_wip) = lt_mara.
      DATA(lt_mara_frt2) = lt_mara.
      DATA(lt_mara_frt22) = lt_mara.
    ENDIF.

    SELECT bukrs FROM t001k
      INTO TABLE @DATA(lt_bukrs)
      WHERE bwkey = @ls_mast-werks.

    SORT lt_bukrs BY bukrs.
    DELETE ADJACENT DUPLICATES FROM lt_bukrs COMPARING bukrs.

    LOOP AT lt_bukrs ASSIGNING FIELD-SYMBOL(<fs_bukrs>).
      IF ( <fs_bukrs>-bukrs = '9000' OR <fs_bukrs>-bukrs = '9020' OR <fs_bukrs>-bukrs = '1020' OR <fs_bukrs>-bukrs = '1030' ).
        DATA(comp_flag) = 'X'.
      ENDIF.
    ENDLOOP.

    IF comp_flag <> 'X'.

      SELECT stlty,
             stlnr,
             stlal,
             stkoz,
             andat
        FROM stko
        INTO TABLE @DATA(lt_stko)
        FOR ALL ENTRIES IN @lt_stpo
        WHERE stlnr = @lt_stpo-stlnr
        AND   stlal = @ls_mast-stlal.

      READ TABLE lt_stko ASSIGNING FIELD-SYMBOL(<lw_stko>) INDEX 1.
      IF sy-subrc = 0.
        DATA(lv_andat) = <lw_stko>-andat.
      ENDIF.

      IF lv_andat IS INITIAL.
        lv_andat = sy-datum.
      ENDIF.
***Added by Arijit on 30.11.18

***FERT Case
      IF lv_andat GT '20181219'.
        IF line_exists( lt_mara[ mtart = 'FERT' ] ).
          SELECT SINGLE zbusiness INTO lv_business FROM mara WHERE matnr = ls_mast-matnr.

 IF ls_mast-werks+0(2) NE 'DP'. "----- Start of Addition by R.M on 18th Feb. 2021 -------
          IF sy-subrc = 0 AND lv_business <> '03'.
            MESSAGE e575(zemami) INTO lv_message.
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = lv_message.
            lv_error = 'X'.

          ENDIF.

ENDIF.   "----End of Addition by R.M on 18th Feb. 2021 ----------------------
        ENDIF.
      ENDIF.

      IF lv_andat GT '20181219' AND lv_business <> '03'.
***Case 1 where WIP + FRT2 is present.
        IF  line_exists( lt_mara[ mtart = 'WIP' ] ) AND line_exists( lt_mara[ mtart = 'FRT2' ] ).
          CLEAR: lv_count.
          DELETE lt_mara_wip WHERE mtart <> 'WIP'.
          DESCRIBE TABLE lt_mara_wip LINES lv_count.
          IF lv_count GT 1.
            MESSAGE e572(zemami) INTO lv_message.
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = lv_message.
            lv_error = 'X'.

          ENDIF.

          CLEAR: lv_count.
          DELETE lt_mara_frt2 WHERE mtart <> 'FRT2'.
          DESCRIBE TABLE lt_mara_frt2 LINES lv_count.
          IF lv_count GT 1.
            MESSAGE e573(zemami) INTO lv_message.
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = lv_message.
            lv_error = 'X'.

          ENDIF.
        ENDIF.

        IF  line_exists( lt_mara[ mtart = 'WIP' ] ) AND line_exists( lt_mara[ mtart = 'FRT2' ] ).

          IF line_exists( lt_mara[ mtart = 'WIP' ] ).
*            IF NOT line_exists( lt_stpo[ erskz = 'A' ] ).
            READ TABLE lt_mara ASSIGNING FIELD-SYMBOL(<fs_mara>) WITH KEY mtart = 'WIP'.
            READ TABLE lt_stpo TRANSPORTING NO FIELDS WITH KEY erskz = 'A' idnrk = <fs_mara>-matnr.
            IF sy-subrc <> 0.
              MESSAGE e522(zemami) INTO lv_message.
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = lv_message.
              lv_error = 'X'.

            ENDIF.
          ENDIF.
          IF line_exists( lt_mara[ mtart = 'FRT2' ] ).
*            IF NOT line_exists( lt_stpo[ erskz = 'C' ] ).
            READ TABLE lt_mara INTO <fs_mara> WITH KEY mtart = 'FRT2'.
            IF sy-subrc = 0.
              READ TABLE lt_stpo TRANSPORTING NO FIELDS WITH KEY erskz = 'C' idnrk = <fs_mara>-matnr.
              IF sy-subrc <> 0.
                MESSAGE e521(zemami) INTO lv_message.
                CALL METHOD lo_message_manager->report_error_message
                  EXPORTING
                    message_text = lv_message.
                lv_error = 'X'.

              ENDIF.
            ENDIF.
          ENDIF.
        ENDIF.

**Case 2 where Multiple FRT2 is present.
IF   ls_mast-werks+0(2) NE 'DP' .
        REFRESH lt_mara.
        lt_mara = lt_mara_frt22.
        IF NOT line_exists( lt_mara[ mtart = 'WIP' ] ) AND line_exists( lt_mara[ mtart = 'FRT2' ] ).
          CLEAR: lv_count.
          DELETE lt_mara_frt22 WHERE mtart <> 'FRT2'.
          DESCRIBE TABLE lt_mara_frt22 LINES lv_count.
          IF lv_count LT 2.
            MESSAGE e574(zemami) INTO lv_message.
            CALL METHOD lo_message_manager->report_error_message
              EXPORTING
                message_text = lv_message.
            lv_error = 'X'.

          ENDIF.
        ENDIF.
ENDIF.
        CLEAR: lv_flag.

IF ls_mast-werks+0(2) NE 'DP'.
        IF NOT line_exists( lt_mara[ mtart = 'WIP' ] ) AND line_exists( lt_mara[ mtart = 'FRT2' ] ).
          IF line_exists( lt_mara[ mtart = 'FRT2' ] ).
            LOOP AT lt_mara ASSIGNING FIELD-SYMBOL(<lw_mara>) WHERE mtart = 'FRT2'.
              READ TABLE lt_stpo ASSIGNING FIELD-SYMBOL(<fs_stpo>) WITH KEY idnrk = <lw_mara>-matnr
                                                                            erskz = 'A'.
              IF sy-subrc = 0.
                lv_flag = 'X'.
              ENDIF.
            ENDLOOP.
            IF lv_flag <> 'X'.
              MESSAGE e566(zemami) INTO lv_message.
              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = lv_message.
              lv_error = 'X'.
            ENDIF.
          ENDIF.
        ENDIF.
      ENDIF.

ENDIF.

      IF lv_business = '03'.    "For Export no multiple WIP
        CLEAR: lv_count.
        DELETE lt_mara_wip WHERE mtart <> 'WIP'.
        DESCRIBE TABLE lt_mara_wip LINES lv_count.
        IF lv_count GT 1.
          MESSAGE e572(zemami) INTO lv_message.
          CALL METHOD lo_message_manager->report_error_message
            EXPORTING
              message_text = lv_message.
          lv_error = 'X'.
        ENDIF.
      ENDIF.

    ENDIF.
  ENDIF.

ENDMETHOD.

method GET_APPID .
    lv_app = wd_this->gv_appid.
endmethod.

METHOD get_data .

  DATA lv_count         TYPE i.
  DATA ls_fcat          TYPE lvc_s_fcat.
  DATA lv_index         TYPE i.
  DATA lv_attr_name     TYPE string.
  DATA lx_root          TYPE REF TO cx_root.

  FIELD-SYMBOLS: <lt_data>  TYPE STANDARD TABLE,
                 <ls_data>  TYPE any,
                 <lv_value> TYPE any.

  TRY.

      IF io_node IS NOT BOUND.
**        ed_error_message = ‘Node reference cannot be empty’.
        RETURN.
      ENDIF.

**      ” Get node data type and attribute list

      wd_this->get_node_data_type(
         EXPORTING
           io_node_info = io_node->get_node_info( )
         IMPORTING
           eo_data = eo_data
           et_fcat = et_fcat
           ed_error_message = ed_error_message
       ).

**      ” Return if any error or data type is not bound
      IF ed_error_message IS NOT INITIAL OR
         eo_data IS NOT BOUND.

        RETURN.
      ENDIF.

      ASSIGN eo_data->* TO <lt_data>.

**      ” get the no. of elements available in context node
      lv_count = io_node->get_element_count( ).

**      ” do for each element
      DO lv_count TIMES.

**        ” collect index value
        lv_index = sy-index.

**        ” Create a blank line and get the ref into <ls_dat>
        APPEND INITIAL LINE TO <lt_data> ASSIGNING <ls_data>.
**        ” return if line type is not assigned
        IF <ls_data> IS NOT ASSIGNED.
          RETURN.
        ENDIF.

**        ” Loop over each field/attribute and get the data
        LOOP AT et_fcat INTO ls_fcat.

          ASSIGN COMPONENT ls_fcat-fieldname
          OF STRUCTURE <ls_data> TO <lv_value>.

          IF <lv_value> IS ASSIGNED.
            lv_attr_name = ls_fcat-fieldname.

            io_node->get_attribute(
              EXPORTING
                index = lv_index
                name  = lv_attr_name
              IMPORTING
                value = <lv_value>
            ).
          ENDIF.

        ENDLOOP.

      ENDDO.

    CATCH cx_root INTO lx_root.
      ed_error_message = lx_root->get_text( ).
  ENDTRY.
ENDMETHOD.

METHOD get_data_db .

  DATA lo_nd_mode     TYPE REF TO if_wd_context_node.
  DATA lo_el_mode     TYPE REF TO if_wd_context_element.
  DATA ls_mode        TYPE wd_this->element_mode.

  DATA lt_lvl         TYPE TABLE OF /inowits/wf_lvl.
  DATA ls_lvl         TYPE /inowits/wf_lvl.

  DATA lo_nd_draft    TYPE REF TO if_wd_context_node.
  DATA lo_el_draft    TYPE REF TO if_wd_context_element.
  DATA ls_draft       TYPE wd_this->element_draft.
  DATA lv_lv_draft    TYPE wd_this->element_draft-lv_draft.


  DATA lv_gen_type              TYPE string.
  DATA lv_status                TYPE /inowits/m_trans-status.
  DATA lv_wid                   TYPE /inowits/m_trans-top_wi_id.

  DATA lo_nd_search_db          TYPE REF TO if_wd_context_node.
  DATA lo_el_search_db          TYPE REF TO if_wd_context_element.
  DATA ls_search_db             TYPE wd_this->element_search_db.
  DATA lv_appid                 TYPE wd_this->element_search_db-appid.

  DATA lv_trans                 TYPE string.
  DATA lv_obj_id                TYPE string.
  DATA lv_username              TYPE string.
  DATA l_comp_usage             TYPE REF TO   if_wd_component_usage.
  DATA l_comp_usage1             TYPE REF TO  if_wd_component_usage.

  DATA lv_maktx                 TYPE maktx.
  DATA lv_plant                 TYPE wtext.
  DATA lv_antxt                 TYPE antxt.

  DATA lo_stko                  TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo                  TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu                  TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast                  TYPE REF TO /inowits/mb_cl_mast_crud.

  DATA ln_stpo                  TYPE REF TO if_wd_context_node.
  DATA le_stpo                  TYPE REF TO if_wd_context_element.
  DATA ls_stpo                  TYPE /inowits/mb_stpo_st.
  DATA lt_stpo                  TYPE TABLE OF /inowits/mb_stpo_st.

  DATA ln_stko                  TYPE REF TO if_wd_context_node.
  DATA le_stko                  TYPE REF TO if_wd_context_element.
  DATA ls_stko                  TYPE        wd_this->element_stko.
  DATA lt_stko                  TYPE TABLE OF /inowits/mb_stko_st.

  DATA ln_stpu                  TYPE REF TO if_wd_context_node.
  DATA le_stpu                  TYPE REF TO if_wd_context_element.
  DATA ls_stpu                  TYPE        wd_this->element_stpu.
  DATA lt_stpu                  TYPE TABLE OF /inowits/mb_stpu_st.

  DATA ln_mast                  TYPE REF TO if_wd_context_node.
  DATA le_mast                  TYPE REF TO if_wd_context_element.
  DATA ls_mast                  TYPE        wd_this->element_mast.
  DATA lt_mast                  TYPE TABLE OF /inowits/mb_mast_st.

  DATA ln_text                  TYPE REF TO if_wd_context_node.
  DATA le_text                  TYPE REF TO if_wd_context_element.
  DATA ls_text                  TYPE        wd_this->element_text.

  DATA i_stko                   TYPE /inowits/mb_stko_st.
  DATA i_stpo                   TYPE /inowits/mb_stpo_st.
  DATA i_stpu                   TYPE /inowits/mb_stpu_st.
  DATA i_mast                   TYPE /inowits/mb_mast_st.

  DATA lv_exit                  TYPE        char1.

  lo_nd_search_db = wd_context->get_child_node( name = wd_this->wdctx_search_db ).
  lo_el_search_db = lo_nd_search_db->get_element( ).

  lo_nd_mode = wd_context->get_child_node( name = wd_this->wdctx_mode ).
  lo_el_mode = lo_nd_mode->get_element( ).
  lo_el_mode->set_attribute(
  name =  `DISPLAY`
  value = 'X' ).

  lo_nd_draft = wd_context->get_child_node( name = wd_this->wdctx_draft ).
  lo_el_draft = lo_nd_draft->get_element( ).

  SELECT SINGLE app_id FROM /inowits/m_trans
  INTO lv_appid
  WHERE transid = lv_transid.

  wd_this->lv_transid = lv_transid.
  wd_this->gv_appid   = lv_appid.


  SELECT SINGLE status top_wi_id
  FROM /inowits/m_trans
  INTO (lv_status,lv_wid)
  WHERE transid = lv_transid.
  IF  sy-subrc  = 0 .

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_wid
      IMPORTING
        output = lv_wid.


    IF lv_status IS INITIAL AND lv_wid EQ 0.

      lo_el_draft->set_attribute(
      name =  `LV_DRAFT`
      value = 'X' ).


    ENDIF.
  ENDIF.

  i_stko-transid = wd_this->lv_transid.

  CREATE OBJECT lo_stko.
  CALL METHOD lo_stko->read
    EXPORTING
      i_stko   = i_stko
    IMPORTING
*     e_return =
      et_stko  = lt_stko.

  READ TABLE lt_stko INTO ls_stko INDEX 1.

  i_stpo-transid = wd_this->lv_transid.


  CREATE OBJECT lo_stpo.
  CALL METHOD lo_stpo->read
    EXPORTING
      i_stpo   = i_stpo
    IMPORTING
*     e_return =
      et_stpo  = lt_stpo.

  READ TABLE lt_stpo INTO ls_stpo INDEX 1.

  i_stpu-transid = wd_this->lv_transid.

  CREATE OBJECT lo_stpu.
  CALL METHOD lo_stpu->read
    EXPORTING
      i_stpu   = i_stpu
    IMPORTING
*     e_return =
      et_stpu  = lt_stpu.

  READ TABLE lt_stpu INTO ls_stpu INDEX 1.

  i_mast-transid = wd_this->lv_transid.

  CREATE OBJECT lo_mast.
  CALL METHOD lo_mast->read
    EXPORTING
      i_mast   = i_mast
    IMPORTING
*     e_return =
      et_mast  = lt_mast.

  READ TABLE lt_mast INTO ls_mast INDEX 1.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  le_stko = ln_stko->get_element( ).

  IF le_stko IS NOT INITIAL.

    ln_stko->bind_structure( ls_stko ).

  ENDIF.

  IF lt_stpo IS NOT INITIAL.

    ln_stpo->bind_table( lt_stpo ).

  ENDIF.


  IF lt_stpu IS INITIAL.

    ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).

    DO 10 TIMES.

      DATA lv_item1 TYPE numc4.

      lv_item1 = lv_item1 + 1.

      ls_stpu-uposz = lv_item1.
      ls_stpu-item = '000010'.

      APPEND ls_stpu TO lt_stpu.

    ENDDO.

    ln_stpu->bind_table( lt_stpu ).
*

  ENDIF.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  IF ls_mast IS NOT INITIAL.
    le_mast->set_static_attributes(
    EXPORTING
      static_attributes = ls_mast
      ).
  ENDIF.

  "Added by Abhi on 30/oct/15.
**    wd_this->get_mlb_ztable( ).
    "End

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

  DATA lv_stlal TYPE stalt.

  IF ls_mast-matnr IS NOT INITIAL AND ls_mast-werks IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.


    IF lv_stlal IS NOT INITIAL.

      IF lv_stlal NE 1.

        le_mast->set_attribute(
        EXPORTING
          name = 'TETYP'
          value = 'M' ).

        le_text->set_attribute(
        EXPORTING
          name  = 'TETYP_T'
          value = 'Multiple BOM' ).

      ENDIF.

    ENDIF.

    CLEAR lv_exit.

    MOVE 'X' TO lv_exit.   " By Deepak Sharma on 17.07.2014

*    EXIT.

  ENDIF.

  IF lv_exit IS INITIAL.

    IF ls_mast-matnr IS NOT INITIAL AND ls_mast-stlan IS NOT INITIAL.

      SELECT MAX( stlal ) FROM mast
      INTO lv_stlal
      WHERE matnr EQ ls_mast-matnr
      AND stlan EQ ls_mast-stlan.

      lv_stlal = lv_stlal + 1.

    ENDIF.

    IF lv_stlal IS NOT INITIAL.

*    le_mast->set_attribute(
*      EXPORTING
*        name = 'STLAL'
*        value = lv_stlal ).

      IF lv_stlal NE '1'.

        le_mast->set_attribute(
        EXPORTING
          name = 'TETYP'
          value = 'M' ).

        le_text->set_attribute(
        EXPORTING
          name  = 'TETYP_T'
          value = 'Multiple BOM' ).

      ENDIF.

    ENDIF.

    IF ls_mast-tetyp NE 'M' AND ls_mast-stlal = 1.

      le_mast->set_attribute(
      EXPORTING
        name = 'TETYP'
        value = ' ' ).

      le_text->set_attribute(
      EXPORTING
        name  = 'TETYP_T'
        value = 'Simple BOM' ).


    ENDIF.
**************** Read Coments based on Object ID *********************

    l_comp_usage = wd_this->wd_cpuse_comment_object( ).
    IF l_comp_usage->has_active_component( ) IS INITIAL.
      l_comp_usage->create_component( ).
    ENDIF.

    wd_this->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

    wd_this->gv_m_comm->call_init(  iv_app_name   = 'BOM'
    iv_object_id  = ' '
    iv_width = '768' ).

"Added by Abhi on 28/Oct/15.
    l_comp_usage1 = wd_this->wd_cpuse_attachment( ).
    IF l_comp_usage1->has_active_component( ) IS INITIAL.
      l_comp_usage1->create_component( ).
    ENDIF.
    "End.


    wd_this->gv_m_attach = wd_this->wd_cpifc_attachment( ).

    lv_username = sy-uname.

    wd_this->gv_m_attach->call_init(  iv_app_name   = 'BOM'
    iv_object_id  = ''"lv_obj_id
    iv_username   = lv_username
    iv_width      = '800' ).

  ENDIF.

  "============== New Code Added by Deepak Sharma on 19.07.14 - Start ===================

  DATA lv_read                TYPE        char10.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
  DATA lo_cmp_usage           TYPE REF TO if_wd_component_usage.
  DATA lo_cmp_usage1           TYPE REF TO if_wd_component_usage.

  DATA lv_trnsid              TYPE        string.

  MOVE lv_transid TO lv_trnsid.

  lo_cmp_usage =   wd_this->wd_cpuse_comment_object( ).

  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  "Added by Abhi on 28/Oct/15.
  lo_cmp_usage1 = wd_this->wd_cpuse_attachment( ).

  IF lo_cmp_usage1->has_active_component( ) IS INITIAL.
    lo_cmp_usage1->create_component( ).
  ENDIF.

  "End

  lo_interfacecontroller =   wd_this->wd_cpifc_comment_object( ).

  wd_this->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  IF iv_read IS NOT INITIAL.

    "======= Hiding Attachment Box ===================

    wd_this->gv_m_attach->set_read(
      iv_read = abap_true
    ).

    lo_interfacecontroller->call_init(
                          iv_app_name   = 'MBC'
                          iv_object_id  = lv_trnsid ).

    "================ Hiding Comments ================

    lo_interfacecontroller->hide( ).

  ELSE.

    wd_this->gv_m_attach->set_read(
      iv_read = abap_false ).

    lo_interfacecontroller->call_init(
                      iv_app_name   = 'MBC'
                      iv_object_id  = lv_trnsid ).

  ENDIF.

  CLEAR lv_read.

  "============== New Code Added by Deepak Sharma on 19.07.14 - End   ===================

ENDMETHOD.

METHOD get_data_mbx .

  DATA ls_trans              TYPE               /inowits/m_trans.
  DATA lv_trans_id              TYPE               string.
  DATA ls_wf_def             TYPE               /inowits/wf_def.
  DATA wi_detail             TYPE               swr_widtl.
  DATA lv_werks              TYPE               werks_d.
  DATA lv_lvl                TYPE               string.

  DATA lv_c_user             TYPE               string.
  DATA lv_user               TYPE               string.

  DATA lt_container          TYPE               /inowits/wf_container_tt.
  DATA ls_container          LIKE LINE OF       lt_container.
  DATA lt_message            TYPE               /inowits/wf_msg_tt.

  DATA lv_gen_field          TYPE               /inowits/wf_gen_field.
  DATA lv_gen_field2         TYPE               /inowits/wf_gen_field2.
  DATA lv_gen_type           TYPE               /inowits/wf_gen_type.

  DATA lv_transid            TYPE               /inowits/transid.

  DATA cl_mass_change TYPE REF TO /inowits/mass_cng.

  DATA struct_type    TYPE REF TO   cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO   cl_abap_tabledescr."Table type
  DATA dataref        TYPE REF TO   data.                 "Dynamic data
  DATA comp_tab       TYPE          cl_abap_structdescr=>component_table.
  DATA comp_wa        LIKE LINE OF  comp_tab.

  DATA lv_app        TYPE  /inowits/mdm_app_id VALUE 'MBX'.
  DATA ls_return     TYPE bapireturn .
  DATA lt_mmx        TYPE TABLE OF /inowits/mdm_mmx.
  DATA ls_mmx        TYPE          /inowits/mdm_mmx.

  FIELD-SYMBOLS : <fs_tab>   TYPE table.
  FIELD-SYMBOLS : <lv_value> TYPE any.

  DATA wi_id TYPE sww_wiid.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).

  lo_el_key_data->set_static_attributes(
     static_attributes = ls_key_data ).


  wd_this->gv_trans = iv_transid.
  wd_this->gv_level = iv_lvl.
  lv_transid = wd_this->gv_trans.

  SELECT SINGLE top_wi_id FROM /inowits/m_trans
             INTO wi_id
             WHERE transid EQ lv_transid.

  IF wi_id IS NOT INITIAL.

    wd_this->gv_wid = wi_id.

    CALL FUNCTION 'SAP_WAPI_GET_WORKITEM_DETAIL'
      EXPORTING
        workitem_id     = wi_id
      IMPORTING
        workitem_detail = wi_detail.
*
    CALL METHOD /inowits/cl_wf=>read
      EXPORTING
        iv_workitem_id = wi_id
      IMPORTING
        et_container   = lt_container
        et_message     = lt_message.


    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container WITH KEY element = 'GEN_FIELD'.

    MOVE ls_container-value TO lv_gen_field .

    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container WITH KEY element = 'GEN_TYPE'.

    MOVE ls_container-value TO lv_gen_type.

    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container WITH KEY element = 'GEN_FIELD2'.

    MOVE ls_container-value TO lv_gen_field2 .

    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container WITH KEY element = 'APP_ID'.

    MOVE ls_container-value TO wd_this->gv_appid.

    MOVE lv_gen_type  TO ls_key_data-werks.
    MOVE lv_gen_field TO ls_key_data-stlan.


    IF lo_el_key_data IS NOT INITIAL.

      lo_el_key_data->set_static_attributes(
         static_attributes = ls_key_data ).

    ENDIF.

    IF lv_transid IS NOT INITIAL.  "added by vishali

      MOVE lv_transid TO lv_trans_id.
      wd_this->init_obj( lv_trans_id ).
      wd_this->init_attach( lv_trans_id ).

    ENDIF.

  ENDIF.

  SELECT * FROM /inowits/mdm_mmx
           INTO TABLE lt_mmx
           WHERE transid = lv_transid.

  READ TABLE lt_mmx INTO ls_mmx INDEX 1.
  IF ls_mmx IS NOT INITIAL.

    wd_this->tabname = ls_mmx-tab_name.

  ENDIF.

  LOOP AT lt_mmx INTO ls_mmx.

    comp_wa-name = ls_mmx-fieldname.
    comp_wa-type ?= cl_abap_datadescr=>describe_by_name( ls_mmx-rollname ).

    APPEND comp_wa TO comp_tab.

  ENDLOOP.

  struct_type = cl_abap_structdescr=>create( comp_tab ).
  table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).

  CREATE DATA dataref TYPE HANDLE table_type.
  ASSIGN dataref->* TO <fs_tab>.                  "Dynamic table

  CREATE OBJECT cl_mass_change.

  CALL METHOD cl_mass_change->read_data
    EXPORTING
      iv_transid = lv_transid
      iv_app_typ = lv_app
    IMPORTING
      et_tab_det = <fs_tab>
      et_stpo_del = wd_this->gt_mbx_del
      es_return  = ls_return
      it_mmx     = lt_mmx.


  IF ls_return-type NE 'E'.

    wd_this->gt_mmx = lt_mmx.

    wd_this->create_dyn_node_alv( ).
    wd_this->create_dyn_node_haeder( ).

  ENDIF.

  DATA lo_head       TYPE REF TO if_wd_context_node.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA: lo_head_data TYPE REF TO data.
  DATA: lo_item_data TYPE REF TO data.

  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.

  wd_this->get_node_info(
     EXPORTING
         io_node_name =   'MASS_ITEM'
     IMPORTING
         eo_node      =      lo_item ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_flag1  =   'X'
    IMPORTING
      eo_data  =   lo_item_data ).

  DATA lo_item1 TYPE REF TO data.
  FIELD-SYMBOLS : <fs_str1> TYPE any.
  FIELD-SYMBOLS : <fs_str>  TYPE any.

  ASSIGN lo_item_data->* TO <lt_item>.

  CREATE DATA lo_item1 LIKE LINE OF <lt_item>.
  ASSIGN lo_item1->* TO <fs_str1>.

  LOOP AT <fs_tab> ASSIGNING <fs_str>.
    MOVE-CORRESPONDING <fs_str> TO <fs_str1>.
    ASSIGN COMPONENT 'SELECT' OF STRUCTURE <fs_str1> TO <lv_value>.
    MOVE 'X' TO <lv_value>.
    APPEND <fs_str1> TO <lt_item>.
  ENDLOOP.

**  APPEND LINES OF <fs_tab> TO <lt_item>.

  DATA lo_nd_item             TYPE REF TO if_wd_context_node.

  lo_nd_item = wd_context->get_child_node( name = 'MASS_ITEM' ).

*  CONCATENATE lv_query 'MATNR IS INITIAL'
  CONCATENATE lv_query 'STLNR IS INITIAL'
         INTO DATA(lv_query) SEPARATED BY space.

  DELETE <lt_item> WHERE (lv_query).

  IF <lt_item> IS NOT INITIAL.
    lo_nd_item->bind_table( <lt_item> ).
  ENDIF.



ENDMETHOD.

METHOD get_mlb_buffer .
  DATA lt_mlb_buffer TYPE TABLE OF /inowits/mb_head.
  DATA ls_mlb_buffer TYPE /inowits/mb_head.
  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).


  lo_interfacecontroller->get_mlb_buffer(
    IMPORTING
      et_bufer =       lt_mlb_buffer                 " /inowits/mlb_all_tt
  ).

"Commented by Abhi on 31/Oct/15.
*  LOOP AT lt_mlb_buffer INTO ls_mlb_buffer.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_mlb_buffer-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_mlb_buffer TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_mlb_buffer TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
"End.

  lo_nd_stpo->bind_table( EXPORTING new_items = lt_stpo ).

ENDMETHOD.

METHOD get_mlb_ztable .
  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  "Added by Abhi on 30/Oct/15.
  DATA l_comp_usage1             TYPE REF TO  if_wd_component_usage.

  l_comp_usage1 = wd_this->wd_cpuse_create_ui( ).
  IF l_comp_usage1->has_active_component( ) IS INITIAL.
    l_comp_usage1->create_component( ).
  ENDIF.
  "End.
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  lo_interfacecontroller->get_mlb_ztable(
  ).

ENDMETHOD.

METHOD get_node_attribute .

  DATA ls_name           TYPE /inowits/mdm_rule_node_st.

  DATA lt_child_nodes    TYPE wdr_context_child_map.
  DATA ls_child_node     LIKE LINE OF lt_child_nodes.

  DATA ln_node           TYPE REF TO if_wd_context_node.
  DATA le_node           TYPE REF TO       if_wd_context_element.

  DATA ln_nodeinfo       TYPE REF TO if_wd_context_node_info.

  DATA lt_names          TYPE              wdr_context_attr_info_map.
  DATA ls_names          LIKE LINE OF      lt_names.

  wd_context->get_child_nodes(
     RECEIVING
       child_nodes = lt_child_nodes ).

  CLEAR wd_this->lt_node.

  LOOP AT lt_child_nodes INTO ls_child_node.

    ln_node = ls_child_node-node.
    ln_nodeinfo = ln_node->get_node_info( ).

    ls_name-node_name = ls_child_node-name.
    ls_name-node = ln_node.
    ls_name-nodeinfo = ln_nodeinfo.
    le_node = ln_node->get_element( ).

    CALL METHOD ln_nodeinfo->get_attributes
      RECEIVING
        attributes = lt_names.

    LOOP AT lt_names INTO ls_names.

      ls_name-datele = ls_names-type_name.
      ls_name-node_name = ls_child_node-name.

      ls_name-node = ln_node.
      ls_name-nodeinfo = ln_nodeinfo.

      REPLACE FIRST OCCURRENCE OF '\TYPE=' IN ls_name-datele WITH ''.

      ls_name-attribute = ls_names-name.

      IF ls_name-datele NE 'WDUI_VISIBILITY' AND
         ls_name-datele NE 'BOOLEAN'  AND
         ls_name-datele NE 'WDY_BOOLEAN'.

        APPEND ls_name TO wd_this->lt_node.
        CLEAR : ls_name,ls_names.

      ENDIF.

      CLEAR ls_names.

    ENDLOOP.

    CLEAR ls_child_node.

  ENDLOOP.

ENDMETHOD.

METHOD get_node_data_type .

  CLEAR:
        eo_data,
        et_fcat,
        ed_error_message.
  TRY .

      DATA:
        lo_table TYPE REF TO data,
        ls_fcat  TYPE lvc_s_fcat,
        lt_attr  TYPE wdr_context_attr_info_map,
        ls_attr  LIKE LINE OF lt_attr,
        lx_root  TYPE REF TO cx_root.

      IF io_node_info IS NOT BOUND.
**        ed_error_message = ‘Node info is invalid’.
        RETURN.

      ENDIF.

**      “=============================================
**      ” get attributes
**      “=============================================
      lt_attr = io_node_info->get_attributes( ).

      DATA lv_tabname TYPE ddobjname.
      DATA lt_dfies   TYPE TABLE OF dfies.
      DATA lt_dfies1  TYPE TABLE OF dfies.
      DATA ls_dfies   TYPE dfies.
      DATA lv_fieldname TYPE dfies-fieldname.

      lv_tabname = wd_this->tabname.


      DATA  descr_ref TYPE REF TO cl_abap_elemdescr.

      CALL FUNCTION 'DDIF_FIELDINFO_GET'
        EXPORTING
          tabname        = lv_tabname
        TABLES
          dfies_tab      = lt_dfies
        EXCEPTIONS
          not_found      = 1
          internal_error = 2
          OTHERS         = 3.


      LOOP AT lt_attr INTO ls_attr.

        CLEAR ls_fcat.
        IF ls_attr-name EQ 'SELECT' OR
           ls_attr-name EQ 'VBKZ' OR
           ls_attr-name EQ 'MATNR' OR
           ls_attr-name EQ 'STLAL'.

          lv_fieldname = ls_attr-name.
          CLEAR lt_dfies1.

          CALL FUNCTION 'DDIF_FIELDINFO_GET'
            EXPORTING
              tabname        = '/INOWITS/SEL_STUC'
              fieldname      = lv_fieldname
            TABLES
              dfies_tab      = lt_dfies1
            EXCEPTIONS
              not_found      = 1
              internal_error = 2
              OTHERS         = 3.

          CLEAR ls_dfies.
          READ TABLE lt_dfies1 INTO ls_dfies WITH KEY fieldname = ls_attr-name.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_dfies TO ls_fcat.
          ENDIF.

        ELSE.

          CLEAR ls_dfies.
          READ TABLE lt_dfies INTO ls_dfies WITH KEY fieldname = ls_attr-name.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_dfies TO ls_fcat.
          ENDIF.

        ENDIF.

        APPEND ls_fcat TO et_fcat.
        CLEAR ls_attr.
        CLEAR descr_ref.

      ENDLOOP.

      cl_alv_table_create=>create_dynamic_table(
        EXPORTING
          it_fieldcatalog           = et_fcat
          i_length_in_byte          = abap_true
        IMPORTING
          ep_table                  = lo_table
        EXCEPTIONS
          generate_subpool_dir_full = 1
          OTHERS                    = 2
      ).

      IF sy-subrc <> 0.
*       MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
*                  WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
      ENDIF.

**      ” if node is multiple ( 0..n / 1..n ) return table type
      IF io_node_info->is_multiple( ) EQ abap_true.
        eo_data = lo_table.
      ELSE.
        FIELD-SYMBOLS: <lt_table> TYPE STANDARD TABLE.
        ASSIGN lo_table->* TO <lt_table>.
        IF <lt_table> IS ASSIGNED.

          CREATE DATA eo_data LIKE LINE OF <lt_table>.

        ENDIF.
**        ” else, return the
      ENDIF.
    CATCH cx_root INTO lx_root.
      ed_error_message = lx_root->get_text( ).
  ENDTRY.
ENDMETHOD.

METHOD get_node_info .

  DATA:    lo_node_info   TYPE REF TO if_wd_context_node_info,
           lo_parent_node TYPE REF TO if_wd_context_node,
           lv_node_name   TYPE string,
           lx_root        TYPE REF TO cx_root.

  TRY.
**      “=============================================
**      ” check if node name is supplied,
**      ” if so nothing do , return the control
**      “=============================================
      IF io_node_name IS INITIAL.
        RETURN.
      ELSE.
        lv_node_name = io_node_name.
        TRANSLATE lv_node_name TO UPPER CASE.
      ENDIF.

**      “=============================================
**      ” Check if io_parent_node is not bound, if so
**      ” Assume parent node is WD_CONTEXT
**      “=============================================
      IF io_parent_node IS NOT BOUND.
        lo_parent_node = wd_context.
      ELSE.
        lo_parent_node = io_parent_node.
      ENDIF.

**      “=============================================
**      “get node info
**      “=============================================
      eo_node = lo_parent_node->get_child_node( name = lv_node_name ).

      eo_node_info = eo_node->get_node_info( ).

    CATCH cx_root INTO lx_root.
      ed_error_message = lx_root->get_text( ).
  ENDTRY.
ENDMETHOD.

METHOD get_plant .

  DATA lv_pernr TYPE persno.
  DATA lv_kostl TYPE kostl.
  DATA lv_werks TYPE werks_d.

  SELECT SINGLE pernr
    FROM pa0105
    INTO lv_pernr
  WHERE usrid = sy-uname.

  SELECT SINGLE kostl
    FROM pa0001
    INTO lv_kostl
  WHERE pernr = lv_pernr
    AND endda GE sy-datum
    AND begda LE sy-datum.

  SHIFT lv_kostl LEFT DELETING LEADING '0'.

  lv_werks = lv_kostl+0(4).

  wd_this->gv_werks = lv_werks.


ENDMETHOD.

METHOD get_review_data .

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_drad_ret TYPE bapiret2.

  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_drad     TYPE REF TO /inowits/mb_cl_drad_crud.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.
  DATA ls_drad_st  TYPE /inowits/mb_drad_st.

  DATA lt_stko_t   TYPE TABLE OF /inowits/mb_stko_st.
  DATA lt_stpo_t   TYPE TABLE OF /inowits/mb_stpo_st.
  DATA lt_stpu_t   TYPE TABLE OF /inowits/mb_stpu_st.
  DATA lt_mast_t   TYPE TABLE OF /inowits/mb_mast_st.
  DATA lt_drad_t   TYPE TABLE OF /inowits/mb_drad_st.

  DATA ln_drad      TYPE REF TO if_wd_context_node.
  DATA le_drad      TYPE REF TO if_wd_context_element.
  DATA ls_drad      TYPE        wd_this->element_drad.
  DATA lt_drad      TYPE        wd_this->elements_drad.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  DATA ln_stpo      TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
  DATA le_stpo_in    TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  DATA ln_item_text TYPE REF TO if_wd_context_node.
  DATA le_item_text TYPE REF TO if_wd_context_element.
  DATA ls_item_text TYPE        wd_this->element_item_text.

  DATA ln_bom_text  TYPE REF TO if_wd_context_node.
  DATA le_bom_text  TYPE REF TO if_wd_context_element.
  DATA ls_bom_text  TYPE        wd_this->element_bomtext.

  DATA ln_text      TYPE REF TO if_wd_context_node.
  DATA le_text      TYPE REF TO if_wd_context_element.
  DATA ls_text      TYPE        wd_this->element_text.

  DATA lv_trans     TYPE        /inowits/transid.
  DATA lv_trans_c   TYPE        string.
  DATA lv_draft     TYPE        i.
  DATA lv_obj_id    TYPE        string.
  DATA lv_username  TYPE        string.
  DATA l_comp_usage TYPE REF TO if_wd_component_usage.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .

  DATA lo_ui TYPE REF TO /inowits/iwci_mb_create_ui .

  DATA l_comp_usage1             TYPE REF TO  if_wd_component_usage.

  l_comp_usage1 = wd_this->wd_cpuse_create_ui( ).

  IF l_comp_usage1->has_active_component( ) IS INITIAL.
    l_comp_usage1->create_component( ).
  ENDIF.

  lo_ui =   wd_this->wd_cpifc_create_ui( ).


  ln_stko       = wd_context->get_child_node( name = 'STKO' ).
  ln_stpu       = wd_context->get_child_node( name = 'STPU' ).
  ln_stpo_in    = wd_context->get_child_node( name = 'STPO_IN' ).
  ln_stpo       = wd_context->get_child_node( name = 'STPO' ).
  ln_mast       = wd_context->get_child_node( name = 'MAST' ).
  ln_drad       = wd_context->get_child_node( name = 'DRAD' ).
  ln_item_text  = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
  ln_bom_text   = wd_context->get_child_node( name = wd_this->wdctx_bomtext ).
  ln_text       = wd_context->get_child_node( name = wd_this->wdctx_text ).


  le_drad       = ln_drad->get_element( ).
  le_mast       = ln_mast->get_element( ).
  le_stpo       = ln_stpo->get_element( ).
  le_stpo_in    = ln_stpo_in->get_element( ).
  le_stpu       = ln_stpu->get_element( ).
  le_stko       = ln_stko->get_element( ).
  le_item_text  = ln_item_text->get_element( ).
  le_bom_text   = ln_bom_text->get_element( ).
  le_text       = ln_text->get_element( ).


  MOVE wd_this->gv_trans TO lv_trans .
  IF lv_trans IS  INITIAL.
    lv_trans = lv_transid.
  ENDIF.

  "added by vishali

  CREATE OBJECT lo_stpo.

  ls_stpo_st-transid = lv_trans.

  CALL METHOD lo_stpo->read
    EXPORTING
      i_stpo   = ls_stpo_st
    IMPORTING
      e_return = ls_stpo_ret
      et_stpo  = lt_stpo_t.

  IF ls_stpo_ret-type NE 'E'.

    READ TABLE lt_stpo_t
      INTO ls_stpo_st
     WITH KEY transid = lv_trans.

    IF sy-subrc = 0.

      IF ls_stpo_st-item_text IS NOT INITIAL.

        le_item_text->set_attribute(
          EXPORTING
            name  = 'ITEM'
            value = ls_stpo_st-item_text ).

      ENDIF.

    ENDIF.
    SORT lt_stpo_t ASCENDING BY posnr. "Added on 15.11.2016
    DELETE ADJACENT DUPLICATES FROM lt_stpo_t COMPARING posnr.
    ln_stpo->bind_table( lt_stpo_t ).

    LOOP AT lt_stpo_t
      INTO ls_stpo_st.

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

  IF ls_stpu_ret-type NE 'E'.

    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

    lo_interfacecontroller->get_stpu( lt_stpu_t ).

  ENDIF.

  CREATE OBJECT lo_stko.

  ls_stko_st-transid = lv_trans.

  CALL METHOD lo_stko->read
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret
      et_stko  = lt_stko_t.

  IF ls_stko_ret-type NE 'E'.

    READ TABLE lt_stko_t
      INTO ls_stko
      WITH KEY transid = lv_trans.

    IF sy-subrc = 0.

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

  "ends

  CREATE OBJECT lo_mast.

  ls_mast_st-transid = lv_trans.

  CALL METHOD lo_mast->read
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret
      et_mast  = lt_mast_t.

  IF ls_mast_ret-type NE 'E'.

    READ TABLE lt_mast_t INTO ls_mast
                     WITH KEY tetyp = 'M'.

    IF sy-subrc = 0.

      le_text->set_attribute(
        EXPORTING
          name = 'TETYP_T'
          value = 'Multiple BOM' ).

    ENDIF.

    READ TABLE lt_mast_t INTO ls_mast INDEX 1.

    wd_this->gv_werks = ls_mast-werks.
    ln_mast->bind_table( lt_mast_t ).

    "Added by Abhi on 8/oct/15.
    wd_this->get_mlb_ztable( ).
    "End

  ENDIF.

  DATA lo_nd_plants TYPE REF TO if_wd_context_node.
  DATA lt_plants TYPE wd_this->elements_plants.
  lo_nd_plants = wd_context->get_child_node( name = wd_this->wdctx_plants ).

  SELECT werks
         wtext
         flag FROM /inowits/bom_pnt
              INTO TABLE lt_plants
              WHERE transid EQ lv_trans.

  lo_nd_plants->bind_table( new_items = lt_plants set_initial_elements = abap_true ).


*****  CREATE OBJECT lo_stpo.
*****
*****  ls_stpo_st-transid = lv_trans.
*****
*****  CALL METHOD lo_stpo->read
*****    EXPORTING
*****      i_stpo   = ls_stpo_st
*****    IMPORTING
*****      e_return = ls_stpo_ret
*****      et_stpo  = lt_stpo_t.
*****
*****  IF ls_stpo_ret-type NE 'E'.
*****
*****    READ TABLE lt_stpo_t
*****      INTO ls_stpo_st
*****     WITH KEY transid = lv_trans.
*****
*****    IF sy-subrc = 0.
*****
*****      IF ls_stpo_st-item_text IS NOT INITIAL.
*****
*****        le_item_text->set_attribute(
*****          EXPORTING
*****            name  = 'ITEM'
*****            value = ls_stpo_st-item_text ).
*****
*****      ENDIF.
*****
*****    ENDIF.
*****
*****    SORT lt_stpo_t ASCENDING BY posnr. "Added on 15.11.2016
*****
*****
**********    ln_stpo->bind_table( lt_stpo_t ). " Commented by gokul
*****
*****    LOOP AT lt_stpo_t
*****      INTO ls_stpo_st.
*****
*****      MOVE-CORRESPONDING ls_stpo_st TO ls_stpo_in.
*****      APPEND ls_stpo_in TO lt_stpo_in.
*****
*****    ENDLOOP.
*****
*****    ln_stpo_in->bind_table( lt_stpo_in ).
*****
*****  ENDIF.
*****
*****  " Added by gokul
*****
*****  lo_ui->set_stpo_by_header(
*****
*****    iv_matnr =  ls_mast-matnr  ).                      " matnr
*****
*****  CREATE OBJECT lo_stpu.
*****
*****  ls_stpu_st-transid = lv_trans.
*****
*****  CALL METHOD lo_stpu->read
*****    EXPORTING
*****      i_stpu   = ls_stpu_st
*****    IMPORTING
*****      e_return = ls_stpu_ret
*****      et_stpu  = lt_stpu_t.
*****
*****  IF ls_stpu_ret-type NE 'E'.
*****
*****    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
*****
*****    lo_interfacecontroller->get_stpu( lt_stpu_t ).
*****
*****  ENDIF.
*****
*****  CREATE OBJECT lo_stko.
*****
*****  ls_stko_st-transid = lv_trans.
*****
*****  CALL METHOD lo_stko->read
*****    EXPORTING
*****      i_stko   = ls_stko_st
*****    IMPORTING
*****      e_return = ls_stko_ret
*****      et_stko  = lt_stko_t.
*****
*****  IF ls_stko_ret-type NE 'E'.
*****
*****    READ TABLE lt_stko_t
*****      INTO ls_stko
*****      WITH KEY transid = lv_trans.
*****
*****    IF sy-subrc = 0.
*****
*****      IF ls_stko-bom_ltext IS NOT INITIAL.
*****
*****        le_bom_text->set_attribute(
*****          EXPORTING
*****            name  = 'BOM_TEXT'
*****            value = ls_stko-bom_ltext ).
*****
*****      ENDIF.
*****
*****      IF ls_stko-bom_altext IS NOT INITIAL.
*****
*****        le_bom_text->set_attribute(
*****          EXPORTING
*****            name  = 'ALTER_TEXT'
*****            value = ls_stko-bom_altext ).
*****
*****      ENDIF.
*****
*****    ENDIF.
*****
*****    ln_stko->bind_table( lt_stko_t ).
*****
*****  ENDIF.   "commented by vishali


  CREATE OBJECT lo_drad.

  ls_drad_st-transid = lv_trans.

  CALL METHOD lo_drad->read
    EXPORTING
      i_drad   = ls_drad_st
    IMPORTING
      e_return = ls_drad_ret
      et_drad  = lt_drad_t.

  IF ls_drad_ret-type NE 'E'.

    ln_drad->bind_table( lt_drad_t ).

  ENDIF.

  lv_trans_c = lv_trans.
  wd_this->init_obj( lv_trans_c ).
  wd_this->init_attach( lv_trans_c ).

  lv_username = sy-uname.

  lv_obj_id = lv_trans_c.

  SHIFT lv_obj_id LEFT DELETING LEADING '0'.

  l_comp_usage = wd_this->wd_cpuse_comment_object( ).

  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.


  wd_this->gv_m_comm = wd_this->wd_cpifc_comment_object( ).

  wd_this->gv_m_comm->call_init(  iv_app_name   = 'BOM'
                                  iv_object_id  = lv_obj_id
                                  iv_width      = '768' ).

  l_comp_usage = wd_this->wd_cpuse_attachment( ).

  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_this->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  wd_this->gv_m_attach->call_init(  iv_app_name   = 'BOM'
                                    iv_object_id  = lv_obj_id
                                    iv_username   = lv_username
                                    iv_width      = '800' ).

ENDMETHOD.

METHOD get_transaction .

  DATA ln_transaction TYPE REF TO if_wd_context_node.
  DATA le_transaction TYPE REF TO if_wd_context_element.
  DATA ls_transaction TYPE        wd_this->element_transaction.

  ln_transaction = wd_context->get_child_node( name = wd_this->wdctx_transaction ).
  le_transaction = ln_transaction->get_element( ).

  le_transaction->get_static_attributes(
    IMPORTING
      static_attributes = ls_transaction ).

  MOVE ls_transaction-trans_id to transid.

  MOVE wd_this->lv_transid TO transid.

ENDMETHOD.

method GET_VAR_BOM_DETAILS .
    TYPES: BEGIN OF ty_makt,
    matnr TYPE matnr,
    maktx TYPE maktx,
    END OF ty_makt.

  DATA: lt_makt TYPE TABLE OF ty_makt,
        ls_makt TYPE ty_makt.
  "End.

  DATA ln_stpo        TYPE REF TO   if_wd_context_node.
  DATA le_stpo        TYPE REF TO   if_wd_context_element.
  DATA ls_stpo        TYPE          wd_this->element_stpo.
  DATA lt_stpo        TYPE          wd_this->elements_stpo.

  DATA ln_stko        TYPE REF TO   if_wd_context_node.
  DATA le_stko        TYPE REF TO   if_wd_context_element.
  DATA ls_stko        TYPE          wd_this->element_stko.
  DATA lt_stko        TYPE          wd_this->elements_stko.

  DATA ln_stpu        TYPE REF TO   if_wd_context_node.
  DATA le_stpu        TYPE REF TO   if_wd_context_element.
  DATA ls_stpu        TYPE          wd_this->element_stpu.
  DATA lt_stpu        TYPE          wd_this->elements_stpu.


  DATA ln_mast        TYPE REF TO   if_wd_context_node.
  DATA le_mast        TYPE REF TO   if_wd_context_element.
  DATA ls_mast        TYPE          mast.
  DATA ls_mast1       TYPE          wd_this->element_mast.

  DATA lt_stpo2       TYPE TABLE OF stpo.
  DATA ls_stpo2       TYPE          stpo.

  DATA thead          TYPE          thead.
  DATA lt_lines       TYPE TABLE OF tline.

  DATA ls_st_stpu     TYPE          /inowits/mb_stpu_st.
  DATA lt_st_stpu     TYPE TABLE OF /inowits/mb_stpu_st.

  DATA lv_stlkn       TYPE          stlkn.

  DATA lv_tabix       TYPE sy-tabix.
   "Added by Abhi on 20/Oct/15
  FIELD-SYMBOLS  <fs_stpo>  TYPE  wd_this->element_stpo.
  "End


* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lo_nd_roadmap TYPE REF TO if_wd_context_node.
  DATA lo_el_roadmap TYPE REF TO if_wd_context_element.
  DATA ls_roadmap    TYPE wd_this->element_roadmap.

  DATA lo_nd_var_matnr TYPE REF TO if_wd_context_node.

  DATA lo_el_var_matnr TYPE REF TO if_wd_context_element.
  DATA ls_var_matnr TYPE wd_this->element_var_matnr.


  lo_nd_var_matnr = wd_context->get_child_node( name = wd_this->wdctx_var_matnr ).

  lo_el_var_matnr = lo_nd_var_matnr->get_element( ).


  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).


* get all declared attributes
  lo_el_var_matnr->get_static_attributes(
    IMPORTING
      static_attributes = ls_var_matnr ).



  lo_nd_roadmap = wd_context->get_child_node( name = wd_this->wdctx_roadmap ).
  lo_el_roadmap = lo_nd_roadmap->get_element( ).

  lo_el_roadmap->set_attribute( EXPORTING name = 'STEP' value = 'RD_EQUI_INIT_CP' ).

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.


  ln_mast       = wd_context->get_child_node( name = wd_this->wdctx_mast ).
*  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  ln_stpo       = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  ln_stko       = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  ln_stpu       = wd_context->get_child_node( name = wd_this->wdctx_stpu ).

*  le_search_out = ln_search_out->get_element( ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes( IMPORTING static_attributes = ls_mast1 ).

  SUBTRACT 1 FROM ls_mast1-stlal.

  IF le_mast IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'No records has been selected'.

  ELSE.


    SELECT SINGLE *
      FROM mast
      INTO ls_mast
     WHERE matnr = ls_var_matnr-matnr
       AND stlan = ls_mast1-stlan
       AND werks = ls_mast1-werks.

          "Added by Abhi on 20/Oct/15.

    SELECT *
      FROM stko
      INTO CORRESPONDING FIELDS OF TABLE lt_stko
      WHERE stlnr = ls_mast-stlnr.

    SELECT *
      FROM stpo
      INTO CORRESPONDING FIELDS OF TABLE lt_stpo
      WHERE stlnr = ls_mast-stlnr
      AND stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = ls_mast-stlnr )                      .

    IF sy-subrc EQ 0 AND lt_stpo IS NOT INITIAL.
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
        ENDLOOP.
      ENDIF.

      SELECT * FROM
        stpu
        INTO CORRESPONDING FIELDS OF TABLE
        lt_st_stpu WHERE stlnr = ls_mast-stlnr
        AND stlkn IN ( SELECT stlkn FROM stas WHERE stlnr = ls_mast-stlnr ).
*                      AND stlal = ls_mast1-stlal ).

    ENDIF.


*    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).


    lo_interfacecontroller->get_stpu( lt_st_stpu ).



    IF lt_stpo IS NOT INITIAL.

      ln_stpo->bind_table( lt_stpo ).

    ENDIF.

    IF ls_stko IS NOT INITIAL.

      ln_stko->bind_structure( ls_stko ).

    ENDIF.
  ENDIF.



endmethod.

METHOD header_validation .

  DATA ln_search_out TYPE REF TO if_wd_context_node.
  DATA le_search_out TYPE REF TO if_wd_context_element.
  DATA ls_search_out TYPE wd_this->element_search_out.

  ln_search_out = wd_context->get_child_node( name = wd_this->wdctx_search_out ).
  le_search_out = ln_search_out->get_element( ).
  le_search_out->get_static_attributes(
    IMPORTING
      static_attributes = ls_search_out ).

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
    EXPORTING
      input  = ls_search_out-matnr
    IMPORTING
      output = ls_search_out-matnr.

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

*  IF ls_search_out-matnr IS INITIAL AND ls_search_out-stlan IS INITIAL.

  TYPES : BEGIN OF ty_mat,
            matnr TYPE matnr,
            werks TYPE werks_d,
          END OF ty_mat.
  DATA ls_mat TYPE ty_mat."m_mat1b.
  DATA lt_mat TYPE TABLE OF ty_mat."m_mat1b.
  DATA lt_marc TYPE TABLE OF ty_mat."m_mat1b.
  DATA lv_text TYPE string.
  DATA lv_mtart TYPE mtart.
  IF ls_search_out-werks NE ' '.

    SELECT matnr werks"mast_werks
      FROM mard"m_mat1b
      INTO TABLE lt_mat
     WHERE matnr EQ ls_search_out-matnr.

    SELECT matnr werks
      FROM marc
    INTO TABLE lt_marc
   WHERE matnr EQ ls_search_out-matnr
     AND werks EQ ls_search_out-werks.


    IF lt_marc IS INITIAL OR lt_mat IS INITIAL.

      IF sy-subrc NE 0.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = ls_search_out-matnr
          IMPORTING
            output = ls_search_out-matnr.

        CLEAR : lv_text.

        CONCATENATE 'Material : ' ls_search_out-matnr ' not maintained in plant : ' ls_search_out-werks INTO lv_text SEPARATED BY space.
* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = lv_text "'Material selected not maintained for the plant'
            element        = le_search_out
            attribute_name = 'MATNR'.
        ev_err = abap_true.

      ENDIF.

    ENDIF.

  ENDIF.

  IF ls_search_out-matnr IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the Material number'
        element        = le_search_out
        attribute_name = 'MATNR'.
    ev_err = abap_true.
  ELSE.

***    SELECT SINGLE beskz ,
***                  sobsl FROM marc
***                        INTO ( @DATA(lv_beskz) , @DATA(lv_sobsl) )
***                        WHERE werks = @ls_search_out-werks
***                        AND   matnr  = @ls_search_out-matnr.
***
***    IF lv_beskz EQ 'F' AND lv_sobsl NE '30'.
***
***      CONCATENATE 'Header material' ls_search_out-matnr
***                   'is raw material BOM can`t be created'
***                   INTO DATA(lv_msg) SEPARATED BY space.
***
***      CALL METHOD lo_message_manager->report_attribute_error_message
***        EXPORTING
***          message_text   = lv_msg
***          element        = le_search_out
***          attribute_name = 'MATNR'.
***
***      ev_err = abap_true.
***
***    ENDIF.

    SELECT SINGLE lvorm FROM mara
                        INTO @DATA(lv_lvorm)
                        WHERE matnr = @ls_search_out-matnr
                        AND lvorm EQ 'X'.
    IF sy-subrc NE 0.

      SELECT SINGLE lvorm FROM marc
                        INTO lv_lvorm
                        WHERE matnr = ls_search_out-matnr
                        AND   werks = ls_search_out-werks
                        AND lvorm EQ 'X'.
    ENDIF.

    IF sy-subrc EQ 0.
      CONCATENATE 'Material'
                  ls_search_out-matnr
                  'has been marked for deletion'
                  INTO DATA(lv_del_str) SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_del_str
          element        = le_search_out
          attribute_name = 'MATNR'.

      ev_err = abap_true.

    ENDIF.
  ENDIF.
  IF ls_search_out-matnr IS NOT INITIAL AND
     ls_search_out-werks IS NOT INITIAL.

    SELECT SINGLE mmsta FROM marc
                        INTO @DATA(lv_mmsta)
                        WHERE werks = @ls_search_out-werks
                        AND   matnr = @ls_search_out-matnr
                        AND   mmsta = 'BL'.
    IF sy-subrc EQ 0.
      CONCATENATE 'For Material' ls_search_out-matnr
                   'material status BL (Block for All Transations) does not allow BOM maintenance'
                   INTO DATA(lv_msg1) SEPARATED BY space.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_msg1
          element        = le_search_out
          attribute_name = 'MATNR'.

      ev_err = abap_true.
    ENDIF.
  ENDIF.
  IF ls_search_out-stlan IS INITIAL.

* report message
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please fill the Usage'
        element        = le_search_out
        attribute_name = 'STLAN'.
    ev_err = abap_true.
  ENDIF.

  IF ls_search_out-matnr IS NOT INITIAL AND
   ls_search_out-werks IS NOT INITIAL.

    SELECT SINGLE schgt FROM marc
                        INTO @DATA(lv_schgt)
                        WHERE werks = @ls_search_out-werks
                        AND   matnr = @ls_search_out-matnr
                        AND   schgt EQ 'X'.
    IF sy-subrc EQ 0.

      CONCATENATE 'Material' ls_search_out-matnr
                  'is marked as bulk material'
                  INTO DATA(lv_message) SEPARATED BY space.

      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = lv_message
          element        = le_search_out
          attribute_name = 'MATNR'.

      ev_err = abap_true.

    ENDIF.

  ENDIF.
  IF ls_search_out-matnr IS NOT INITIAL AND
     ls_search_out-stlan EQ '1'.

    SELECT SINGLE mtart
      FROM mara
      INTO lv_mtart
     WHERE matnr = ls_search_out-matnr.
    "----------------------------Commented by Mahendra on 14.07.2017
*    IF lv_mtart NE 'ZALB' AND lv_mtart NE 'ZERT'.
*      CLEAR lv_msg.
*
*      CONCATENATE 'Material Type' lv_mtart 'is not supported for BOM usage 1'
*                  INTO lv_msg SEPARATED BY space.
*
** report message
*      CALL METHOD lo_message_manager->report_attribute_error_message
*        EXPORTING
*          message_text   = lv_msg
*          element        = le_search_out
*          attribute_name = 'MATNR'.
*      ev_err = abap_true.
*
*    ENDIF.
    "---------------------------Ends Mahendra
  ENDIF.
ENDMETHOD.

METHOD inactive_plants .

  DATA ls_header    TYPE cad_bicsk.
  DATA ls_return    TYPE cad_return-value.
  DATA ls_message   TYPE message-msgtx.
  DATA lt_bom_item  TYPE TABLE OF cad_bom_item.
  DATA lt_bom_item1  TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item  TYPE          cad_bom_item.
  DATA ls_bom_item1  TYPE          cad_bom_item.
  DATA lt_sub_item1  TYPE TABLE OF cssubitem.
  DATA lt_sub_item  TYPE TABLE OF cssubitem.
  DATA ls_sub_item  TYPE          cssubitem.
  DATA ls_sub_item1  TYPE          cssubitem.
  DATA lt_dms_class1 TYPE TABLE OF cls_charac.
  DATA lt_dms_class TYPE TABLE OF cls_charac.
  DATA lt_sap_field TYPE TABLE OF rfcdmsdata.
  DATA lt_sap_field1 TYPE TABLE OF rfcdmsdata.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA lo_nd_plants TYPE REF TO if_wd_context_node.
  DATA lt_plants TYPE wd_this->elements_plants.

  lo_nd_plants = wd_context->get_child_node( name = wd_this->wdctx_plants ).
  lo_nd_plants->get_static_attributes_table( IMPORTING table = lt_plants ).

  DELETE lt_plants WHERE flag IS INITIAL.
  IF lt_plants IS NOT INITIAL.
    SELECT * FROM mast
             INTO TABLE @DATA(lt_mast)
             FOR ALL ENTRIES IN @lt_plants
             WHERE matnr EQ @ls_mast-matnr
             AND   werks EQ @lt_plants-werks
             AND   stlan EQ @ls_mast-stlan.

    IF sy-subrc EQ 0.
      LOOP AT lt_mast INTO DATA(ls_mast1).
        CALL FUNCTION 'CAD_DISPLAY_BOM_WITH_SUB_ITEMS'
          EXPORTING
            i_material        = ls_mast1-matnr
            i_plant           = ls_mast1-werks
            i_bom_alternative = ls_mast1-stlal
            i_bom_type        = ls_mast1-stlan
            i_display_flag    = ' '
          IMPORTING
            e_return          = ls_return
            e_message         = ls_message
            e_bom_header      = ls_header
          TABLES
            bom_item          = lt_bom_item
            bom_sub_item      = lt_sub_item
            dms_class_data    = lt_dms_class
            sap_field_data    = lt_sap_field.

        MOVE '02' TO ls_header-stlst.

        CALL FUNCTION 'CAD_CHANGE_BOM_WITH_SUB_ITEMS'
          EXPORTING
            i_bom_header   = ls_header
*           I_AUTO_POSNR   = ' '
          IMPORTING
            e_return       = ls_return
            e_message      = ls_message
*           E_MESSAGE_LEN  =
*           E_BOM_HEADER   =
          TABLES
            bom_item       = lt_bom_item
            bom_sub_item   = lt_sub_item
            dms_class_data = lt_dms_class
            sap_field_data = lt_sap_field.

        IF ls_return = 0.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = 'X'.

        ENDIF.

      ENDLOOP.

    ENDIF.
  ENDIF.

ENDMETHOD.

METHOD init_attach .
  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_upload_attach .
  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.
  DATA lv_username TYPE string.

  lo_cmp_usage =   wd_this->wd_cpuse_attachment( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lv_username = sy-uname.

  lo_interfacecontroller =   wd_this->wd_cpifc_attachment( ).

  lo_interfacecontroller->call_init(
  iv_app_name = 'BOM'                       " string
  iv_object_id = lv_transid                    " string
  iv_width     = '800'
  iv_username  = lv_username
  iv_gentype   = wd_this->gv_werks
  ).

ENDMETHOD.

METHOD init_obj .

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

  lo_cmp_usage =   wd_this->wd_cpuse_comment_object( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_comment_object( ).

  lo_interfacecontroller->call_init(
    iv_app_name = 'BOM'                       " string
    iv_object_id = lv_transid
    iv_width = '768'                  " string
  ).

ENDMETHOD.

METHOD make_views_read_only .

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  DATA lo_nd_view_read_only TYPE REF TO if_wd_context_node.
  DATA lt_view_read_only TYPE wd_this->elements_view_read_only.
  DATA ls_view_read_only TYPE wd_this->element_view_read_only.

  DATA lo_nd_visible_matnr TYPE REF TO if_wd_context_node.
  DATA lo_el_visible_matnr TYPE REF TO if_wd_context_element.
  DATA ls_visible_matnr TYPE wd_this->element_visible_matnr.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  IF lo_el_mast IS NOT INITIAL.
    lo_el_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).
  ENDIF.

  lo_nd_visible_matnr = wd_context->get_child_node( name = wd_this->wdctx_visible_matnr ).
  lo_el_visible_matnr = lo_nd_visible_matnr->get_element( ).

  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
  lo_interfacecontroller->get_readonly_buffer( ).

  lo_nd_view_read_only = wd_context->get_child_node(
  name = wd_this->wdctx_view_read_only ).

  lo_nd_view_read_only->get_static_attributes_table(
  IMPORTING table = lt_view_read_only ).

  TYPES: BEGIN OF ty_ui_element,
           view_name       TYPE wdy_view_name,
           display_name    TYPE wdy_ui_element_name,
           ui_element_type TYPE  wdy_md_object_type, "Added on 12/8/15
         END OF ty_ui_element.

  DATA: lo_ip TYPE REF TO cl_wd_input_field.
  DATA: lo_table TYPE REF TO cl_wd_table.
  DATA: lo_cb TYPE REF TO cl_wd_checkbox.
  DATA: lo_but TYPE REF TO cl_wd_button.
  DATA: lt_ui_element TYPE TABLE OF ty_ui_element,
        ls_ui_element TYPE ty_ui_element.

  DATA lv_view        TYPE string.


  SELECT view_name
         display_name
         ui_element_type FROM wdy_ui_element
                         INTO TABLE lt_ui_element
                         WHERE component_name = '/INOWITS/MB_CREATE_UI'
                         AND ( ui_element_type = 'CL_WDY_MD_INPUT_FIELD'
                         OR ui_element_type = 'CL_WDY_MD_TABLE'
                         OR ui_element_type = 'CL_WDY_MD_BUTTON'
                         OR ui_element_type = 'CL_WDY_MD_CHECK_BOX'). "Added on 12/Aug/15.

  IF wd_this->gv_level NE 'I' AND wd_this->gv_level NE space.
    LOOP AT lt_view_read_only INTO ls_view_read_only.
      LOOP AT lt_ui_element INTO ls_ui_element.
        MOVE ls_ui_element-display_name TO lv_view.

        CASE ls_ui_element-ui_element_type.
          WHEN 'CL_WDY_MD_TABLE'.
            lo_table ?= ls_view_read_only-view_ref->get_element( lv_view )."ls_ui_element-display_name' ).
            IF lo_table IS BOUND.
              lo_table->bind_read_only( path = '' ).
              lo_table->set_read_only( EXPORTING value = 'X' ).
            ENDIF.
          WHEN 'CL_WDY_MD_CHECK_BOX'.
            lo_cb ?= ls_view_read_only-view_ref->get_element( lv_view )."ls_ui_element-display_name' ).
            IF lo_cb IS BOUND.
              lo_cb->bind_read_only( path = '' ).
              lo_cb->set_read_only( EXPORTING value = 'X' ).
            ENDIF.
          WHEN 'CL_WDY_MD_INPUT_FIELD'.
            lo_ip ?= ls_view_read_only-view_ref->get_element( lv_view )."ls_ui_element-display_name' ).
            IF lo_ip IS BOUND.
              lo_ip->bind_read_only( path = '' ).
              lo_ip->set_read_only( EXPORTING value = 'X' ).
            ENDIF.
          WHEN 'CL_WDY_MD_BUTTON'.
            lo_but ?= ls_view_read_only-view_ref->get_element( lv_view )."ls_ui_element-display_name' ).
            IF lo_but IS BOUND.
              lo_but->bind_enabled( EXPORTING path = ' ' ).

            ENDIF.

        ENDCASE.

      ENDLOOP.

    ENDLOOP.
  ENDIF.

  IF ls_mast-stlan NE '5'.

    AUTHORITY-CHECK OBJECT 'ZBOM_ADD'
             ID 'ACTVT' FIELD '01'.

    IF sy-subrc NE 0.

      lo_el_visible_matnr->set_attribute(
          name =  `ADD_MATNR`
          value = '01' ).

      lo_el_visible_matnr->set_attribute(
        name =  `REMOVE_BUTTON`
        value = '01' ).

    ELSEIF sy-subrc EQ 0 AND wd_this->gv_level NE 'I' AND
                             wd_this->gv_level NE ' '  .

      lo_el_visible_matnr->set_attribute(
          name =  `ADD_MATNR`
          value = '02' ).

      lo_el_visible_matnr->set_attribute(
        name =  `REMOVE_BUTTON`
        value = '01' ).
    ENDIF.

  ENDIF.

ENDMETHOD.

METHOD mass_chg_read .

  DATA lt_range_table TYPE REF TO data.
  FIELD-SYMBOLS <ft_range> TYPE table.
  FIELD-SYMBOLS <fs_range> TYPE any.

  TYPES: BEGIN OF ty_mara,
           matnr TYPE matnr,
         END OF ty_mara.

  TYPES: BEGIN OF ty_mast,
           matnr TYPE matnr,
           stlan TYPE stlan,
           stlnr TYPE stnum,
           stlal TYPE stalt,
           losvn TYPE losvn,
           losbs TYPE losbs,
         END OF ty_mast.

  TYPES: BEGIN OF ty_stpo,
           stlnr TYPE stnum,
           menge TYPE   kmpmg,
           meins TYPE   kmpme,
           sortf TYPE   sortp,
           idnrk TYPE   idnrk,
           avoau TYPE   avoau,
           fmeng TYPE   fmnge,
           netau TYPE   netau,
           ausch TYPE   kausf,
           kzkup TYPE   kzkup,
           alpgr TYPE   cs_alpgr,
           rekrs TYPE   rekrs,
           rfpnt TYPE   cn_rfpnt,
           nlfzt TYPE   nlfzt,
           nlfzv TYPE   cs_nlfzv,
           verti TYPE   sa_verti,
           dspst TYPE   cs_dispo,
           itsob TYPE   cs_sobsl,
           potx1 TYPE   potx1,
           potx2 TYPE   potx2,
           sanko TYPE   sanko,
           erskz TYPE   erskz,
           sanka TYPE   ck_selkz,
           beikz TYPE   beikz,
           schgt TYPE   schgt,
           lgort TYPE   cslgo,
           prvbe TYPE   prvbe,
         END OF ty_stpo.

  TYPES: BEGIN OF ty_stko,
           stlnr TYPE stnum,
           stlal TYPE stalt,
           loekz TYPE loekz,
           bmeng TYPE bmeng,
           stlty TYPE stlty,
           labor TYPE labor,
           stktx TYPE stktx,
           stlst TYPE stlst,
         END OF ty_stko.

  DATA lt_stko TYPE TABLE OF ty_stko.
  DATA ls_stko TYPE ty_stko.

  DATA lt_stpo TYPE TABLE OF ty_stpo.
  DATA ls_stpo TYPE ty_stpo.

  DATA lt_mara TYPE TABLE OF ty_mara.
  DATA ls_mara TYPE ty_mara.

  DATA lt_mast TYPE TABLE OF ty_mast.
  DATA ls_mast TYPE ty_mast.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  lo_el_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).


  DATA lv_error      TYPE boolean.
  DATA lv_query      TYPE string.
  DATA lv_flag       TYPE c.
  DATA lv_variable   TYPE string.

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1 TYPE wd_this->element_tabstrip1.

  DATA lv_tabname  TYPE dcobjdef-name.
  DATA lt_keyfield TYPE TABLE OF cacs_s_cond_keyfields.

  DATA lv_count  TYPE i.
  DATA lv_count1 TYPE string.
*
  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).
  IF lo_el_tabstrip1 IS NOT INITIAL.
    lo_el_tabstrip1->get_static_attributes(
    IMPORTING
      static_attributes = ls_tabstrip1 ).

  ENDIF.

  lt_range_table = wd_this->m_handler->get_range_table_of_sel_field( i_id = 'MATNR' ).

    ASSIGN lt_range_table->* TO <ft_range>.


  IF ls_tabstrip1-tables IS NOT INITIAL.
    lv_tabname = ls_tabstrip1-tables.
  ELSE.
    lv_tabname = wd_this->tabname.
  ENDIF.

  CALL FUNCTION 'CACS_GET_TABLE_FIELDS'
    EXPORTING
      i_tabname  = lv_tabname
    TABLES
      t_keyfield = lt_keyfield.

  DELETE lt_keyfield WHERE fieldname = 'MANDT'.


  IF <ft_range> IS NOT INITIAL .

    SELECT
           matnr
           stlan
           stlnr
           stlal
           losvn
           losbs
                 FROM mast
                 INTO CORRESPONDING FIELDS OF TABLE lt_mast
*                 FOR ALL ENTRIES IN lt_mara
                 WHERE matnr in <ft_range>
                   AND werks EQ ls_key_data-werks
                   AND stlan EQ ls_key_data-stlan.

  ENDIF.

  DATA lv_table TYPE string.
  lv_table    = ls_tabstrip1-tables.

  DATA lo_head       TYPE REF TO if_wd_context_node.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA: lo_head_data TYPE REF TO data.
  DATA: lo_item_data TYPE REF TO data.

  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <lv_value>   TYPE          any.
  FIELD-SYMBOLS: <lv_value1>  TYPE          any.
  FIELD-SYMBOLS: <lv_value2>  TYPE          any.
  FIELD-SYMBOLS: <lv_value3>  TYPE          any.
  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  DATA lv_sort TYPE string.

  wd_this->get_node_info(
     EXPORTING
         io_node_name =   'MASS_ITEM'
     IMPORTING
         eo_node      =      lo_item ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_flag1  =   'X'
    IMPORTING
      eo_data  =   lo_item_data ).

  ASSIGN lo_item_data->* TO <lt_item>.

  DATA lv_fields TYPE string.


  IF lv_table = 'MAST'.
    SELECT * FROM (lv_table)
             INTO CORRESPONDING FIELDS OF TABLE <lt_item>
             WHERE matnr in <ft_range>
                     AND werks EQ ls_key_data-werks
                     AND stlan EQ ls_key_data-stlan.

  ELSEIF lv_table = 'STKO'.

    SELECT * FROM (lv_table)
        INTO CORRESPONDING FIELDS OF TABLE <lt_item>
        FOR ALL ENTRIES IN lt_mast
        WHERE stlnr EQ lt_mast-stlnr
        AND stlal EQ lt_mast-stlal.
*
*   LOOP AT <lt_item> to data( ls_item ) WHERE  .
*
*   ENDLOOP.

  ELSEIF lv_table = 'STPO'.

    SELECT * FROM (lv_table)
        INTO CORRESPONDING FIELDS OF TABLE <lt_item>
        FOR ALL ENTRIES IN lt_mast
        WHERE stlnr EQ lt_mast-stlnr.

    SELECT stlnr ,
           stlal ,
           stlkn  FROM stas
                  INTO TABLE @DATA(lt_stas)
                  FOR ALL ENTRIES IN @lt_mast
                  WHERE stlnr EQ @lt_mast-stlnr.

  ENDIF.

  DATA lo_nd_item             TYPE REF TO if_wd_context_node.

  lo_nd_item = wd_context->get_child_node( name = 'MASS_ITEM' ).

  LOOP AT <lt_item> ASSIGNING <ls_item>.

    ASSIGN COMPONENT 'STLNR' OF STRUCTURE <ls_item> TO <lv_value1>.
    IF lv_table EQ 'STPO' AND <lv_value1> IS ASSIGNED.

      ASSIGN COMPONENT 'STLAL' OF STRUCTURE <ls_item> TO <lv_value3>.
      ASSIGN COMPONENT 'STLKN' OF STRUCTURE <ls_item> TO <lv_value2>.

      IF <lv_value3> IS ASSIGNED AND <lv_value2> IS  ASSIGNED .

        READ TABLE lt_stas INTO DATA(ls_stas) WITH KEY stlnr = <lv_value1>
                                                       stlkn = <lv_value2>.
        IF sy-subrc EQ 0.
          MOVE ls_stas-stlal TO <lv_value3>.
        ENDIF.

      ENDIF.
    ELSEIF lv_table EQ 'STKO' OR lv_table EQ 'MAST'.

      ASSIGN COMPONENT 'STLAL' OF STRUCTURE <ls_item> TO <lv_value3>.

    ENDIF.


    ASSIGN COMPONENT 'MATNR' OF STRUCTURE <ls_item> TO <lv_value>.
    IF <lv_value> IS ASSIGNED AND <lv_value3> IS ASSIGNED.

      READ TABLE lt_mast INTO ls_mast WITH KEY stlnr = <lv_value1>
                                               stlal = <lv_value3>.
      IF sy-subrc EQ 0.
        MOVE ls_mast-matnr TO <lv_value>.
        MOVE ls_mast-stlal TO <lv_value3>.
      ENDIF.
    ENDIF.

  ENDLOOP.

  MOVE 'MATNR' TO lv_sort.

  SORT <lt_item> ASCENDING BY ('MATNR') ('STLNR') ('STLAL').

  IF <lt_item> IS NOT INITIAL.
    lo_nd_item->bind_table( <lt_item> ).
  ENDIF.



ENDMETHOD.

METHOD mbx_delete .

  DATA ls_stpo_del TYPE /inowits/mbx_del_st.
  DATA lt_stpo_del TYPE /inowits/mbx_del_tt.

  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <lt_item1>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <lv_value>   TYPE          any.
  FIELD-SYMBOLS: <lv_value1>  TYPE          any.
  FIELD-SYMBOLS: <lv_value2>  TYPE          any.
  FIELD-SYMBOLS: <lv_value3>  TYPE          any.
  FIELD-SYMBOLS: <lv_value5>  TYPE          any.
  FIELD-SYMBOLS: <ls_item1>   TYPE          any.
  DATA lv_index TYPE i.

  DATA lv_query      TYPE string.

  DATA lo_item       TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.

  lo_item = wd_context->get_child_node( name = 'MASS_ITEM' ).
  wd_this->get_node_info(
        EXPORTING
            io_node_name =   'MASS_ITEM'
        IMPORTING
            eo_node      =      lo_item
            ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).


  MOVE 'select IS NOT INITIAL' TO lv_query.

  ASSIGN lo_item_data->* TO <lt_item>.

  LOOP AT <lt_item> ASSIGNING <ls_item> WHERE (lv_query).

    UNASSIGN <lv_value>.
    ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <ls_item> TO <lv_value>.
    IF <lv_value> IS ASSIGNED AND <lv_value> EQ 'I'.
      CONTINUE.
    ENDIF.

    MOVE-CORRESPONDING <ls_item> TO ls_stpo_del.
    MOVE 'D' TO ls_stpo_del-vbkz.
    APPEND ls_stpo_del TO wd_this->gt_mbx_del.

  ENDLOOP.

  LOOP AT <lt_item> ASSIGNING  <ls_item> WHERE (lv_query).

    UNASSIGN <lv_value>.
    ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <ls_item> TO <lv_value>.
    IF <lv_value> IS ASSIGNED AND <lv_value> EQ 'I'.
      DELETE <lt_item> INDEX sy-tabix.
      CONTINUE.
    ENDIF.

    ASSIGN COMPONENT 'STLNR' OF STRUCTURE <ls_item> TO <lv_value1>.
    ASSIGN COMPONENT 'STLKN' OF STRUCTURE <ls_item> TO <lv_value2>.
    ASSIGN COMPONENT 'STPOZ' OF STRUCTURE <ls_item> TO <lv_value5>.

    ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <ls_item> TO <lv_value>.
*    MOVE ' ' TO <lv_value>.
    IF <lv_value> IS  ASSIGNED.
      MOVE 'D' TO <lv_value>.
    ENDIF.

  ENDLOOP.

  IF <lt_item> IS NOT INITIAL.
    lo_item->bind_table( <lt_item> ).
  ENDIF.


ENDMETHOD.

METHOD mbx_insert .

  DATA ls_stpo_del TYPE /inowits/mbx_del_st.
  DATA lt_stpo_del TYPE /inowits/mbx_del_tt.

  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <lt_item1>   TYPE STANDARD TABLE.
  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <lv_value>    TYPE          any.
  FIELD-SYMBOLS: <lv_value1>    TYPE          any.
  FIELD-SYMBOLS: <lv_value2>    TYPE          any.
  FIELD-SYMBOLS: <ls_item1>   TYPE          any.
  DATA lv_index TYPE i.

  DATA lv_query      TYPE string.
  DATA lv_query1      TYPE string.

  DATA lo_item       TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.

  lo_item = wd_context->get_child_node( name = 'MASS_ITEM' ).
  wd_this->get_node_info(
        EXPORTING
            io_node_name =   'MASS_ITEM'
        IMPORTING
            eo_node      =      lo_item
            ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).


  MOVE 'select IS not INITIAL' TO lv_query.

  ASSIGN lo_item_data->* TO <lt_item>.

  LOOP AT <lt_item> ASSIGNING <ls_item> WHERE (lv_query).

    MOVE 'STLNR EQ @<LS_ITEM>-STLNR' TO lv_query1. "AND STLKN EQ @<LS_ITEM>-STLKN AND STPOZ EQ @<LS_ITEM>-STPOZ

    SELECT MAX( stlkn ) INTO @DATA(lv_stlkn) FROM stpo
                                             WHERE (lv_query1).

*    APPEND <ls_item> TO <lt_item>.
    lv_index = sy-tabix + 1.
    ASSIGN COMPONENT 'SELECT' OF STRUCTURE <ls_item> TO <lv_value>.


    IF <lv_value> IS ASSIGNED.
      IF <lv_value> IS NOT INITIAL.


        INSERT <ls_item> INTO <lt_item> INDEX lv_index.
*        APPEND <ls_item> TO <lt_item>.

        READ TABLE <lt_item> ASSIGNING <ls_item1> INDEX lv_index.

        ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          MOVE 'I' TO <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'POSNR' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'SORTF' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'MEINS' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'MENGE' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'FMENG' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'AUSCH' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'AVOAU' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'NETAU' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'SCHGT' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'BEIKZ' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'ERSKZ' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'SANKA' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'SANKO' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'REKRS' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'NLFZT' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'VERTI' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'POTX1' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'POTX2' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'LGORT' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'KZKUP' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'DSPST' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'ALPGR' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'PRVBE' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'NLFZV' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'ITSOB' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'RFPNT' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          CLEAR <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'STLKN' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          ADD 1 TO lv_stlkn.
          MOVE lv_stlkn TO <lv_value1>.
        ENDIF.
        ASSIGN COMPONENT 'STPOZ' OF STRUCTURE <ls_item1> TO <lv_value1>.
        IF <lv_value1> IS  ASSIGNED.
          ASSIGN COMPONENT 'STLAL' OF STRUCTURE <ls_item1> TO <lv_value2>.
          IF  <lv_value2> IS ASSIGNED.
            MOVE <lv_value2> TO  <lv_value1>.
          ENDIF.

        ENDIF.

        MOVE-CORRESPONDING <ls_item1> TO ls_stpo_del.
        MOVE 'I' TO ls_stpo_del-vbkz.
        APPEND ls_stpo_del TO wd_this->gt_mbx_del.


        EXIT.

      ENDIF.
    ENDIF.



  ENDLOOP.

  IF <lt_item> IS NOT INITIAL.
    lo_item->bind_table( <lt_item> ).
  ENDIF.
ENDMETHOD.

METHOD plant_get_data .

  DATA lv_trans_c     TYPE string.
  DATA lv_trans       TYPE        /inowits/transid.


  lv_trans = wd_this->gv_trans.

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

*  MOVE lv_trans TO wd_this->gv_trans.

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
    FROM /inowits/mb_mast
    INTO ls_mast-werks
    WHERE transid = lv_trans.
*      matnr = ls_mast-matnr
*    AND stlnr = ls_mast-stlnr
*    AND stlan = ls_mast-stlan
*    AND stlal = ls_mast-stlal.

    ln_mast->bind_structure( ls_mast ).
    ln_curr_bom->bind_structure( ls_curr_bom ).

  ENDIF.


  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo    TYPE wd_this->element_stpo.
  DATA lt_stpo    TYPE wd_this->elements_stpo.

  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.

  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA lt_stpo_t   TYPE TABLE OF /inowits/mb_stpo_st.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*  lo_el_stpo = lo_nd_stpo->get_element( ).
*  lo_el_stpo->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_stpo ).

  CREATE OBJECT lo_stpo.

  ls_stpo_st-transid = lv_trans.

  CALL METHOD lo_stpo->read
    EXPORTING
      i_stpo   = ls_stpo_st
    IMPORTING
      e_return = ls_stpo_ret
      et_stpo  = lt_stpo_t.

  LOOP AT lt_stpo_t INTO ls_stpo_st.

    MOVE-CORRESPONDING ls_stpo_st TO ls_stpo.
    APPEND ls_stpo TO lt_stpo.
    CLEAR : ls_stpo.

  ENDLOOP.
"-------Add by Manjunath.
  SORT lt_stpo ASCENDING BY idnrk posnr.
  DELETE ADJACENT DUPLICATES FROM lt_stpo COMPARING idnrk posnr.
"-------
  lo_nd_stpo->bind_table( lt_stpo ).

  DATA lo_nd_stpu TYPE REF TO if_wd_context_node.
  DATA lo_el_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu    TYPE wd_this->element_stpu.
  DATA lt_stpu    TYPE wd_this->elements_stpu.

  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA lt_stpu_t   TYPE TABLE OF /inowits/mb_stpu_st.

  lo_nd_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
*  lo_el_stpu = lo_nd_stpu->get_element( ).
*  lo_el_stpu->get_static_attributes(
*  IMPORTING
*    static_attributes = ls_stpu ).

  CREATE OBJECT lo_stpu.

  ls_stpu_st-transid = lv_trans.

  CALL METHOD lo_stpu->read
    EXPORTING
      i_stpu   = ls_stpu_st
    IMPORTING
      e_return = ls_stpu_ret
      et_stpu  = lt_stpu_t.

  LOOP AT lt_stpu_t INTO ls_stpu_st.

    MOVE-CORRESPONDING ls_stpu_st TO ls_stpu.
    APPEND ls_stpu TO lt_stpu.
    CLEAR : ls_stpu.

  ENDLOOP.

  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.

  lo_cmp_usage =   wd_this->wd_cpuse_create_ui( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  lo_interfacecontroller->get_stpu(
    it_stpu =  lt_stpu_t                         " /inowits/mb_stpu_tt
  ).


*  lo_nd_stpu->bind_table( lt_stpu ).

  lv_trans_c = lv_trans.
  wd_this->init_obj( lv_trans_c ).

  DATA lv_username    TYPE          string.
  DATA l_comp_usage   TYPE REF TO   if_wd_component_usage.

*  lv_username = wd_this->gv_user.
  lv_username = sy-uname.

  lv_obj_id = lv_trans_c.
  l_comp_usage = wd_this->wd_cpuse_attachment( ).
  IF l_comp_usage->has_active_component( ) IS INITIAL.
    l_comp_usage->create_component( ).
  ENDIF.

  wd_this->gv_m_attach = wd_this->wd_cpifc_attachment( ).

  wd_this->gv_m_attach->call_init(  iv_app_name   = 'BOM'
  iv_object_id  = lv_obj_id
  iv_username   = lv_username
  iv_width = '800' ).


ENDMETHOD.

METHOD plnt_bapi_update .

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_curr_assi.
  DATA lt_mast TYPE        wd_this->elements_curr_assi.

  DATA ls_header TYPE csap_mbom.

  DATA ls_plant  TYPE plant_api.
  DATA lt_plant  TYPE TABLE OF plant_api.

  DATA lv_trans TYPE       /inowits/transid.

  DATA ls_mast_ret TYPE bapiret2.

  DATA lo_mast TYPE REF TO /inowits/mb_cl_mast_crud.

  DATA ls_mast_st TYPE /inowits/mb_mast_st.

  DATA lv_draft   TYPE i.

  DATA ls_mast_st1 TYPE /inowits/mb_mast_st.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty      TYPE wd_this->element_message-msgty.

  DATA lv_gen_type TYPE /inowits/wf_gen_type.
  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.
  DATA lv_workitem_text_init    TYPE string.

  DATA ls_header1     TYPE cad_bicsk.
  DATA ls_return      TYPE cad_return-value.
  DATA ls_message     TYPE message-msgtx.

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  lv_trans = wd_this->gv_trans.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
  le_mast = ln_mast->get_element( ).

  IF le_mast IS NOT INITIAL.
    le_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).
  ELSE.
    ln_mast->get_static_attributes_table(
    IMPORTING
      table = lt_mast ).
  ENDIF.


*****************************************
  DATA ln_mast1 TYPE REF TO if_wd_context_node.
  DATA le_mast1 TYPE REF TO if_wd_context_element.
  DATA ls_mast1 TYPE        wd_this->element_mast.

  ln_mast1 = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast1 = ln_mast1->get_element( ).

  le_mast1->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast1 ).

  MOVE ls_mast-matnr TO ls_header1-matnr.
  MOVE ls_mast1-werks TO ls_header1-werks.
  MOVE ls_mast1-stlan TO ls_header1-stlan.
  MOVE ls_mast-stlal TO ls_header1-stlal.

  lv_gen_type = ls_mast1-werks.
  lv_mat      = ls_mast1-matnr.
  lv_usage    = ls_mast1-stlan.

*  ls_header-datuv = sy-datum.


*  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
*  DATA le_curr_assi TYPE REF TO if_wd_context_element.
*  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
*  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.
*
*  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
*  le_curr_assi = ln_curr_assi->get_element( ).
*
*  ln_curr_assi->get_static_attributes_table(
*    IMPORTING
*      table = lt_curr_assi ).

*  DATA ls_message    TYPE message-msgtx.
  DATA lt_bom_item   TYPE TABLE OF cad_bom_item.
  DATA lt_bom_item1  TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item   TYPE          cad_bom_item.
  DATA ls_bom_item1  TYPE          cad_bom_item.
  DATA lt_sub_item1  TYPE TABLE OF cssubitem.
  DATA lt_sub_item   TYPE TABLE OF cssubitem.
  DATA ls_sub_item   TYPE          cssubitem.
  DATA ls_sub_item1  TYPE          cssubitem.
  DATA lt_dms_class1 TYPE TABLE OF cls_charac.
  DATA lt_dms_class  TYPE TABLE OF cls_charac.
  DATA lt_sap_field  TYPE TABLE OF rfcdmsdata.
  DATA lt_sap_field1 TYPE TABLE OF rfcdmsdata.
  DATA ls_return1    TYPE cad_return-value.
  DATA lv_matnr      TYPE mgv_rfc_matnr.
  DATA lv_werks      TYPE rc29l-werks.
  DATA lv_stlal      TYPE rc29l-stlal.
  DATA lv_stlan      TYPE rc29l-stlan.

*  DATA fl_warning TYPE capiflag-flwarning.

  DATA ls_stpo_api03  TYPE          stpo_api03.
  DATA lt_stpo_api03  TYPE TABLE OF stpo_api03.

  DATA lo_stko        TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo        TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu        TYPE REF TO /inowits/mb_cl_stpu_crud.

  CREATE OBJECT lo_stpo.
  CREATE OBJECT lo_stpu.
  CREATE OBJECT lo_stko.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.

  DATA lt_stko_t   TYPE TABLE OF /inowits/mb_stko_st.
  DATA ls_stko_t   TYPE          /inowits/mb_stko_st.

  DATA lt_stpo_t   TYPE TABLE OF /inowits/mb_stpo_st.
  DATA ls_stpo_t   TYPE          /inowits/mb_stpo_st.

  DATA lt_stpu_t   TYPE TABLE OF /inowits/mb_stpu_st.
  DATA ls_stpu_t   TYPE          /inowits/mb_stpu_st.

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  DATA ln_stpo      TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).


  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
*  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.
  lv_lt_stpu = lo_interfacecontroller->stpu(
  ).

  APPEND LINES OF lv_lt_stpu TO lt_stpu.

  DATA ln_stpo_in     TYPE REF TO if_wd_context_node.
  DATA le_stpo_in     TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in     TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in     TYPE        wd_this->elements_stpo_in.

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
  le_stpo_in = ln_stpo_in->get_element( ).
  ln_stpo_in->get_static_attributes_table( IMPORTING table = lt_stpo_in ).

  DATA lt_tline       TYPE TABLE OF tline.
  DATA lt_tline1      TYPE TABLE OF tline.
  DATA lt_tline3      TYPE TABLE OF tline.
  DATA ls_tline       TYPE tline.
  DATA lv_sub_item    TYPE        i.
  DATA lv_tabix1      TYPE string.
*****Changed by Lavanya on 26.03.2013************

  CREATE OBJECT lo_stko.
  ls_stko_st-transid = lv_trans.

  CALL METHOD lo_stko->read
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret
      et_stko  = lt_stko_t.

  READ TABLE lt_stko_t INTO ls_stko_t INDEX 1.

  ls_stpo_st-transid = lv_trans.

  MOVE ls_stko_t-stlst TO ls_header1-stlst.
*  LOOP AT lt_stpo INTO ls_stpo.
*
*    MOVE-CORRESPONDING ls_stpo TO ls_bom_item.
*    ls_bom_item-sanfe = ''.
*    APPEND ls_bom_item TO lt_bom_item.
*
*    CLEAR: ls_bom_item,ls_stpo.
*  ENDLOOP.
*

  ls_stpu_st-transid = lv_trans.

*  LOOP AT lt_stpu INTO ls_stpu.
*
*    MOVE-CORRESPONDING ls_stpu TO ls_sub_item.
*    APPEND ls_sub_item TO lt_sub_item.
*
*    CLEAR: ls_bom_item,ls_stpu.
*  ENDLOOP.

***
***  MOVE-CORRESPONDING ls_stko_t TO ls_header1.
***
***  ls_header1-matnr = ls_mast1-matnr.
***  ls_header1-bmein = ''.
****  ls_header1-datub = ls_stko-datuv.
***  ls_header1-tcode = 'CS01'.
***  ls_header1-werks = ls_mast1-werks.
***  ls_header1-datub  = ''.
***  ls_header1-datuv  = ''.
***  ls_header1-stlal = ls_mast1-stlal.
***  ls_header1-stlan = ls_mast1-stlan.
***
***  IF ls_stko_t-datuv IS NOT INITIAL.
***
***    CONCATENATE ls_stko_t-datuv+6(2)
***    ls_stko_t-datuv+4(2)
***    ls_stko_t-datuv+0(4)
***    INTO ls_header-datuv.
***
***  ENDIF.

  MOVE ls_mast1-matnr TO ls_header1-matnr.
  MOVE ls_mast1-werks TO ls_header1-werks.
  MOVE ls_mast1-stlan TO ls_header1-stlan.
  MOVE ls_mast1-exstl TO ls_header1-exstl.
  MOVE ls_mast1-stlal TO ls_header1-stlal.
  MOVE ls_mast1-losvn TO ls_header1-losvn.
  MOVE ls_mast1-losbs TO ls_header1-losbs.

  ls_header1-tcode = 'CS01'.

  DATA lv_datum TYPE sy-datum.

*  IF ls_header-stlan EQ '1'.  "Commented by R.M on 29/01/21
  IF ls_header1-stlan EQ '1'.   "Added by R.M on 29/01/21
    lv_datum = sy-datum - 60.
  ELSE.
    lv_datum = sy-datum.
  ENDIF.

  IF ls_header1-stlst IS INITIAL.
    MOVE '01' TO ls_header1-stlst.
  ENDIF.

  CONCATENATE lv_datum+6(2)
  lv_datum+4(2)
  lv_datum+0(4)
  INTO ls_header1-datuv.

  MOVE ls_stko_t-ztext TO ls_header1-ztext.
  MOVE ls_stko_t-stlbe TO ls_header1-stlbe.
  MOVE ls_stko_t-aennr TO ls_header1-aennr.
  MOVE ls_stko_t-loekz TO ls_header1-loekz.
  MOVE ls_stko_t-bmeng TO ls_header1-bmeng.
  MOVE space            TO ls_header1-cadkz.
  MOVE ls_stko_t-labor TO ls_header1-labor.
  MOVE ls_stko_t-stktx TO ls_header1-stktx.

  CLEAR : ls_tline.

  MOVE ls_stko_t-bom_ltext TO ls_tline-tdline.
  MOVE '/'                  TO ls_tline-tdformat.

  APPEND ls_tline TO lt_tline.

  CLEAR: ls_tline.

  MOVE ls_stko_t-bom_altext TO ls_tline-tdline.
  MOVE '/'                   TO ls_tline-tdformat.

  APPEND ls_tline TO lt_tline1.

  LOOP AT lt_stpo
  INTO ls_stpo.

    lv_sub_item = sy-tabix.

    IF ls_stpo-idnrk IS NOT INITIAL
    OR ls_stpo-doknr IS NOT INITIAL
    OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      le_stpo_in->get_static_attributes(
      IMPORTING
        static_attributes = ls_stpo_in ).

      IF ls_stpo_in-potx1 IS NOT INITIAL
      OR ls_stpo_in-roms1 IS NOT INITIAL.
        MOVE-CORRESPONDING ls_stpo_in TO ls_stpo.
      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
      ls_stpo_st-transid = lv_trans.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->update
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_bom_item.
      IF ls_bom_item-meins = 'ST'.
        MOVE 'PC' TO ls_bom_item-meins.
      ENDIF.

      IF ( ls_bom_item-postp = 'D'
      AND ls_bom_item-upskz = 'X' )
      OR ( ls_bom_item-postp = 'T'
      AND ls_bom_item-upskz = 'X' ).

        MOVE ' ' TO ls_bom_item-upskz.

      ENDIF.

      IF ls_bom_item-avoau = ' 0.00'.
        MOVE ' ' TO ls_bom_item-avoau.
      ENDIF.

      IF ls_bom_item-ausch = ' 0.00'.
        MOVE ' ' TO ls_bom_item-ausch.
      ENDIF.

      IF ls_bom_item-nlfzt = ' 0'.
        MOVE ' ' TO ls_bom_item-nlfzt.
      ENDIF.

      IF ls_bom_item-nlfzv = '  0'.
        MOVE ' ' TO ls_bom_item-nlfzv.
      ENDIF.

      MOVE ' ' TO ls_bom_item-roame.

      IF ls_bom_item-sanfe = 'X'.

        MOVE ' ' TO ls_bom_item-sanfe.

      ENDIF.

      IF  ls_bom_item-dokar IS NOT INITIAL
      AND ls_bom_item-postp NE 'D'.

        MOVE-CORRESPONDING ls_bom_item TO ls_stpo_api03.
        APPEND ls_stpo_api03 TO lt_stpo_api03.

      ENDIF.

      APPEND ls_bom_item TO lt_bom_item.

      CLEAR: ls_tline.

      MOVE ls_stpo_st-item_text TO ls_tline-tdline.
      MOVE '/' TO ls_tline-tdformat.

      APPEND ls_tline TO lt_tline3.


    ENDIF.

    IF ls_bom_item-upskz EQ 'X'.

      LOOP AT lt_stpu
      INTO ls_stpu
      WHERE item = ls_stpo-posnr OR ( stlkn EQ ls_stpo-itmid AND item IS INITIAL ).

        IF ls_stpu-upmng IS NOT INITIAL.

          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.

          IF ls_stpu-item IS INITIAL.
            ls_stpu_st-item = ls_stpo-posnr.
          ENDIF.

          IF ls_stpu_st-sitem IS INITIAL.

            CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
              EXPORTING
                input  = lv_tabix1
              IMPORTING
                output = ls_stpu_st-sitem.

          ENDIF.

          IF ls_stpu_st-stlty IS INITIAL.
            ls_stpu_st-stlty = 'M'.
          ENDIF.

          IF ls_stpu_st-stlnr IS INITIAL.
            ls_stpu_st-stlnr = ls_stpo-stlnr.
          ENDIF.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->update
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.


          MOVE-CORRESPONDING ls_stpu TO ls_sub_item.

          MOVE lv_sub_item TO ls_sub_item-posid.

          APPEND ls_sub_item TO lt_sub_item.

        ENDIF.

        CLEAR : ls_sub_item, ls_stpu.

      ENDLOOP.

    ENDIF.

    CLEAR : ls_stpo_st,ls_stpo,ls_bom_item,ls_stpo_in.

  ENDLOOP.

  SORT lt_bom_item ASCENDING BY idnrk posnr.
  DELETE ADJACENT DUPLICATES FROM lt_bom_item COMPARING idnrk posnr.

  CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
    EXPORTING
      i_bom_header   = ls_header1
    IMPORTING
      e_return       = ls_return
      e_message      = ls_message
    TABLES
      bom_item       = lt_bom_item
      bom_sub_item   = lt_sub_item
      dms_class_data = lt_dms_class
      sap_field_data = lt_sap_field.



*  ENDLOOP.



*  CALL FUNCTION 'CSAP_MAT_BOM_ALLOC_CREATE'
*    EXPORTING
*      material    = ls_header-matnr
*      plant       = ls_header-werks
*      bom_usage   = ls_header-stlan
*      alternative = ls_header-stlal
*    IMPORTING
*      fl_warning  = fl_warning
*    TABLES
*      t_plant     = lt_plant
*    EXCEPTIONS
*      error       = 1
*      OTHERS      = 2.



  IF ls_return <> 0.

    MOVE ls_message TO wd_this->gv_return.

  ELSE.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = 'X'.

    DATA lv_bom TYPE string.

*    DATA ls_return1 TYPE bapiret2.


    SELECT SINGLE stlnr
      FROM mast
      INTO lv_bom
     WHERE matnr EQ ls_header1-matnr.

    IF lv_bom IS NOT INITIAL.

      MOVE lv_bom TO wd_this->gv_bom.
    ELSE.

    ENDIF.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.


    CONCATENATE 'BOM Plant Assignment Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage'  lv_usage 'with Ref to Trans ID' lv_trans
    INTO lv_workitem_text_init SEPARATED BY space.

    CONCATENATE 'Bill of Material Plant Assignment Request has been Approved successfully.Reference Transaction ID is' lv_trans INTO lv_msgty SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>complete
      EXPORTING
        iv_workitem_id   = wd_this->gv_workitem_id
        iv_workitem_text = lv_workitem_text_init.
*    IMPORTING
*      et_message              = lt_mess.

    lo_el_message->set_attribute(
    name =  `MSGTY`
    value = lv_msgty ).


  ENDIF.


ENDMETHOD.

METHOD plnt_submit .

  DATA lo_api_controller  TYPE REF TO if_wd_controller.
  DATA lo_message_manager TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lo_nd_curr_assi TYPE REF TO if_wd_context_node.
  DATA lo_el_curr_assi TYPE REF TO if_wd_context_element.
  DATA lt_curr_assi    TYPE wd_this->elements_curr_assi.
  DATA ls_curr_assi    TYPE wd_this->element_curr_assi.

  lo_nd_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).

  lo_nd_curr_assi->get_static_attributes_table(
  IMPORTING
    table = lt_curr_assi ).

  READ TABLE lt_curr_assi INTO ls_curr_assi INDEX 1.

  DATA lo_nd_assi_plant TYPE REF TO if_wd_context_node.
  DATA lo_el_assi_plant TYPE REF TO if_wd_context_element.
  DATA ls_assi_plant TYPE wd_this->element_assi_plant.

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  lo_nd_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).
  lo_el_assi_plant = lo_nd_assi_plant->get_element( ).
  lo_el_assi_plant->get_static_attributes(
    IMPORTING
      static_attributes = ls_assi_plant ).

  DATA ls_mast_ret TYPE bapiret2.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.

  DATA ls_stko_ret TYPE bapiret2.
  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA ls_stko_st  TYPE /inowits/mb_stko_st.

  DATA ls_stpo_ret TYPE bapiret2.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.

  DATA ls_stpu_ret TYPE bapiret2.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.

  DATA lv_trans    TYPE /inowits/transid.
  DATA lv_draft    TYPE i.

  DATA lv_gen_type      TYPE /inowits/wf_gen_type.
  DATA lv_gen_field      TYPE /inowits/wf_gen_field.
  DATA lv_gen_field2     TYPE /inowits/wf_gen_field2."Added By Abinash (20.09.2025)

  DATA lt_mess          TYPE TABLE OF swr_messag.
  DATA ls_mess          TYPE          swr_messag.

  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.

  DATA ln_curr_bom      TYPE REF TO if_wd_context_node.
  DATA le_curr_bom      TYPE REF TO if_wd_context_element.
  DATA ls_curr_bom      TYPE        wd_this->element_curr_bom.
  DATA lt_curr_bom      TYPE        wd_this->elements_curr_bom.

  DATA lv_workitem_text_init    TYPE string.

  DATA l_cmp_api        TYPE REF TO if_wd_component.
  DATA l_window_manager TYPE REF TO if_wd_window_manager.
  DATA l_popup          TYPE REF TO if_wd_window.
  DATA l_text           TYPE        string_table.
  DATA l_text1          TYPE        string.

  DATA ls_message    TYPE message-msgtx.
  DATA lt_bom_item   TYPE TABLE OF cad_bom_item.
  DATA lt_bom_item1  TYPE TABLE OF cad_bom_item.
  DATA ls_bom_item   TYPE          cad_bom_item.
  DATA ls_bom_item1  TYPE          cad_bom_item.
  DATA lt_sub_item1  TYPE TABLE OF cssubitem.
  DATA lt_sub_item   TYPE TABLE OF cssubitem.
  DATA ls_sub_item   TYPE          cssubitem.
  DATA ls_sub_item1  TYPE          cssubitem.
  DATA lt_dms_class1 TYPE TABLE OF cls_charac.
  DATA lt_dms_class  TYPE TABLE OF cls_charac.
  DATA lt_sap_field  TYPE TABLE OF rfcdmsdata.
  DATA lt_sap_field1 TYPE TABLE OF rfcdmsdata.
  DATA ls_return1    TYPE cad_return-value.
  DATA lv_matnr      TYPE mgv_rfc_matnr.
  DATA lv_werks      TYPE rc29l-werks.
  DATA lv_stlal      TYPE rc29l-stlal.
  DATA lv_stlan      TYPE rc29l-stlan.
  DATA ls_header    TYPE cad_bicsk.

********************changed on 26.03.2013************************
  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).
  le_stko->get_static_attributes( IMPORTING static_attributes = ls_stko ).

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
  ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).


  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
  ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

  DATA lv_tabix TYPE sy-tabix.
  DATA lv_date1 TYPE sy-datum.
***********************************************************************
  l_cmp_api = wd_this->wd_get_api( ).
  l_window_manager = l_cmp_api->get_window_manager( ).

  ln_curr_bom = wd_context->get_child_node( name = wd_this->wdctx_curr_bom ).
  le_curr_bom = ln_curr_bom->get_element( ).

  IF le_curr_bom IS NOT INITIAL.

    le_curr_bom->get_static_attributes(
      IMPORTING
        static_attributes = ls_curr_bom ).

  ENDIF.

  SELECT SINGLE mtart FROM mara
                    INTO @DATA(lv_mtart)
                    WHERE matnr = @ls_mast-matnr.
***************************Started By Abinash(20.09.2025)*****************************
*  DATA ln_mast TYPE REF TO if_wd_context_node.
*  DATA lv_extwg TYPE extwg.
*
*  ln_mast->get_attribute(
*  EXPORTING
*    name = 'EXTWG'
*  IMPORTING
*    value = lv_extwg ).

  lv_gen_field2 = ls_mast-extwg.
***************************Ended By Abinash(20.09.2025)*****************************

*  lv_gen_type = ls_assi_plant-werks.
  lv_gen_type = lv_mtart.
  lv_gen_field = ls_mast-stlan.

  CALL METHOD /inowits/cl_wf=>start
    EXPORTING
      iv_app_id        = 'BP' "lv_app_id
      iv_gen_type      = lv_gen_type "'TEST'
      iv_gen_field     = lv_gen_field "'TEST'
      iv_gen_field2    = lv_gen_field2 "'TEST' "Added By Abinash (20.09.2025)
      iv_trans_id      = lv_trans
      iv_workitem_text = lv_workitem_text_init
      iv_simulate      = 'X'
    IMPORTING
      et_message       = lt_mess.

  READ TABLE lt_mess
    TRANSPORTING NO FIELDS
  WITH KEY  msg_type = 'E'.
  IF sy-subrc NE 0.

    CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
      EXPORTING
        iv_app_id   = 'BP'
        iv_draft    = lv_draft
      IMPORTING
        ev_trans_id = lv_trans.

    MOVE lv_trans TO wd_this->gv_trans.

    CREATE OBJECT lo_stko.
    CREATE OBJECT lo_stpo.
    CREATE OBJECT lo_stpu.


    MOVE-CORRESPONDING ls_mast TO ls_mast_st.

    ls_mast_st-transid = lv_trans.
    ls_mast_st-werks   = ls_assi_plant-werks.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_curr_assi-stlal
      IMPORTING
        output = ls_mast_st-stlal.

    CREATE OBJECT lo_mast.

    CALL METHOD lo_mast->create
      EXPORTING
        i_mast   = ls_mast_st
      IMPORTING
        e_return = ls_mast_ret.


    MOVE-CORRESPONDING ls_stko TO ls_stko_st.
    ls_stko_st-stlty = 'M'.
    ls_stko_st-stlnr = ls_mast-stlnr.
    ls_stko_st-stkoz = '1'.
    ls_stko_st-transid = lv_trans.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = ls_curr_assi-stlal
      IMPORTING
        output = ls_stko_st-stlal.



    CALL METHOD lo_stko->create
      EXPORTING
        i_stko   = ls_stko_st
      IMPORTING
        e_return = ls_stko_ret.

*    LOOP AT lt_stpo INTO ls_stpo.
*
*      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
*      ls_stpo_st-transid = lv_trans.
*
*
*      CALL METHOD lo_stpo->create
*        EXPORTING
*          i_stpo   = ls_stpo_st
*        IMPORTING
*          e_return = ls_stpo_ret.
*
*      CLEAR: ls_stpo,ls_stpo_st.
*
*    ENDLOOP.

    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

    DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.
    lv_lt_stpu = lo_interfacecontroller->stpu(
    ).

    IF lv_lt_stpu IS NOT INITIAL.
      MOVE lv_lt_stpu[] TO lt_stpu[].
    ENDIF.

***    LOOP AT lt_stpu INTO ls_stpu.
***
***      IF ls_stpu-upmng IS NOT INITIAL.
***
***        MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
***        ls_stpu_st-transid = lv_trans.
***
***        IF ls_stpu_st-stlty IS INITIAL.
***          ls_stpu_st-stlty = 'M'.
***        ENDIF.
***
***        IF ls_stpu_st-stlnr IS INITIAL.
***
***        ENDIF.
***
***        IF ls_stpu_st-stpoz IS INITIAL.
***
***        ENDIF.
***
***        CREATE OBJECT lo_stpu.
***
***        CALL METHOD lo_stpu->update
***          EXPORTING
***            i_stpu   = ls_stpu_st
***          IMPORTING
***            e_return = ls_stpu_ret.
***
***      ENDIF.
***
***    ENDLOOP.

    DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
    DATA le_stpo_in    TYPE REF TO if_wd_context_element.
    DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
    DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

    DATA lv_num        TYPE        string.
    DATA lv_num1       TYPE        string.
    DATA lv_tabix1      TYPE       string.

    ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
    le_stpo_in = ln_stpo_in->get_element( ).


    DATA le_item_text TYPE REF TO if_wd_context_element.
    DATA ln_item_text TYPE REF TO if_wd_context_node.
    DATA ls_item_text TYPE        wd_this->element_item_text.

    ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
    le_item_text = ln_item_text->get_element( ).

    le_item_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_item_text ).


    LOOP AT lt_stpo INTO ls_stpo.

      IF ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T'
      OR ls_stpo-postp = 'K'.

        IF ls_item_text IS NOT INITIAL.

          MOVE ls_item_text-item TO ls_stpo-item_text.

        ENDIF.

        le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).



        IF ls_stpo_in-dokar IS NOT INITIAL." OR ls_stpo-roms1 IS NOT INITIAL.

          MOVE ls_stpo_in-dokar TO ls_stpo-dokar.
          MOVE ls_stpo_in-doknr TO ls_stpo-doknr.
          MOVE ls_stpo_in-doktl TO ls_stpo-doktl.
          MOVE ls_stpo_in-dokvr TO ls_stpo-dokvr.

        ENDIF.


        MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
*      MOVE lv_num TO ls_stpo_st-stlkn.
        ls_stpo_st-transid = lv_trans.



        LOOP AT lt_stpu INTO ls_stpu WHERE item = ls_stpo-posnr.
          lv_tabix1 = sy-tabix.
          MOVE ls_stpo-posnr TO ls_stpu-item.

          IF ls_stpu-upmng IS NOT INITIAL.

            MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
            ls_stpu_st-transid = lv_trans.
*          MOVE lv_num1 TO ls_stpu_st-stlkn.

            IF ls_stpu_st-sitem IS INITIAL.
*              ls_stpu_st-sitem = sy-tabix.
              CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
                EXPORTING
                  input  = lv_tabix1
                IMPORTING
                  output = ls_stpu_st-sitem.


            ENDIF.

            IF ls_stpu_st-stlty IS INITIAL.
              ls_stpu_st-stlty = 'M'.
            ENDIF.

            IF ls_stpu_st-stlnr IS INITIAL.
              ls_stpu_st-stlnr = ls_stpo-stlnr.
            ENDIF.

            IF ls_stpu_st-stpoz IS INITIAL.

            ENDIF.

            CREATE OBJECT lo_stpu.


            CALL METHOD lo_stpu->create
              EXPORTING
                i_stpu   = ls_stpu_st
              IMPORTING
                e_return = ls_stpu_ret.

          ENDIF.


          IF ls_stpu_st-item = ls_stpo_st-posnr.

            MOVE 'X' TO ls_stpo_st-upskz.

          ENDIF.
          CLEAR : ls_stpu_st,ls_stpu.
        ENDLOOP.


        IF ls_stpu_st-item = ls_stpo_st-posnr.

          MOVE 'X' TO ls_stpo_st-upskz.

        ENDIF.

        ls_stpo_st-stlty = 'M'.

        CREATE OBJECT lo_stpo.

        DATA lv_count TYPE i.

        lv_count = lv_count + 1.

        ls_stpo_st-sl_no = lv_count.

        CALL METHOD lo_stpo->create
          EXPORTING
            i_stpo   = ls_stpo_st
          IMPORTING
            e_return = ls_stpo_ret.

        MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
        APPEND ls_stpo_in TO lt_stpo_in.


      ENDIF.

      CLEAR : ls_stpo.

    ENDLOOP.


    lv_mat = ls_mast-matnr.
    lv_usage = ls_mast-stlan.


    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.

    SHIFT lv_trans LEFT DELETING LEADING '0'.

    CONCATENATE 'BOM Plant Assignment Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage'  lv_usage 'with Ref to Trans ID' lv_trans INTO lv_workitem_text_init SEPARATED BY space.

    CONCATENATE 'Bill of Material Plant Assignment request has been raised successfully.Reference Transaction ID is' lv_trans INTO lv_msgty SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>start
      EXPORTING
        iv_app_id        = 'BP' "lv_app_id
        iv_gen_type      = lv_gen_type "'TEST'
        iv_gen_field     = lv_gen_field "'TEST'
        iv_gen_field2    = lv_gen_field2 "'TEST' "Added By Abinash (20.09.2025)
        iv_trans_id      = lv_trans
        iv_workitem_text = lv_workitem_text_init
      IMPORTING
        et_message       = lt_mess.

    lo_nd_message->set_attribute(
    EXPORTING
      name = 'MSGTY'
      value = lv_msgty ).

  ELSE.

    LOOP AT lt_mess
    INTO ls_mess
    WHERE msg_type EQ 'E'.

      l_text1 = ls_mess-line.
      APPEND l_text1 TO l_text.

    ENDLOOP.

    l_popup = l_window_manager->create_popup_to_confirm(
    text            = l_text
    button_kind     = if_wd_window=>co_buttons_ok
    message_type    = if_wd_window=>co_msg_type_error
    window_title    = 'Error'
    window_position = if_wd_window=>co_center ).

*    l_api = wd_this->wd_get_api( ).
*
*    l_popup->subscribe_to_button_event(
*    button = if_wd_window=>co_button_ok
*    action_name = 'OK'
*    action_view = l_api
*    is_default_button = abap_true ).

    l_popup->open( ).

  ENDIF.

ENDMETHOD.

METHOD plnt_update .

  DATA lo_nd_message TYPE REF TO if_wd_context_node.
  DATA lo_el_message TYPE REF TO if_wd_context_element.
  DATA lv_msgty TYPE wd_this->element_message-msgty.

  lo_nd_message = wd_context->get_child_node( name = wd_this->wdctx_message ).
  lo_el_message = lo_nd_message->get_element( ).

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.

  DATA ln_curr_assi TYPE REF TO if_wd_context_node.
  DATA le_curr_assi TYPE REF TO if_wd_context_element.
  DATA ls_curr_assi TYPE        wd_this->element_curr_assi.
  DATA lt_curr_assi TYPE        wd_this->elements_curr_assi.

  DATA lv_trans TYPE       /inowits/transid.

  DATA ls_mast_ret TYPE bapiret2.
*
  DATA lo_mast TYPE REF TO /inowits/mb_cl_mast_crud.

  DATA ls_stko_ret TYPE bapiret2.
  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA ls_stko_st  TYPE /inowits/mb_stko_st.

  DATA ls_stpo_ret TYPE bapiret2.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.

  DATA ls_stpu_ret TYPE bapiret2.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.

  DATA ls_mast_st TYPE /inowits/mb_mast_st.

  DATA lv_draft   TYPE i.

  DATA ls_mast_st1 TYPE /inowits/mb_mast_st.

  DATA lv_gen_type TYPE /inowits/wf_gen_type.
  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.
  DATA lv_workitem_text_init    TYPE string.

  lv_trans = wd_this->gv_trans.

  ln_curr_assi = wd_context->get_child_node( name = wd_this->wdctx_curr_assi ).
  le_curr_assi = ln_curr_assi->get_element( ).

  ln_curr_assi->get_static_attributes_table(
    IMPORTING
      table = lt_curr_assi ).

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  IF le_mast IS NOT INITIAL.

    le_mast->get_static_attributes(
      IMPORTING
        static_attributes = ls_mast ).


    lv_gen_type = ls_mast-werks.
    lv_mat      = ls_mast-matnr.
    lv_usage    = ls_mast-stlan.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_mat
      IMPORTING
        output = lv_mat.

  ENDIF.

  IF iv_status = 'SUBMIT'.

*    LOOP AT lt_curr_assi INTO ls_curr_assi.
*
*      MOVE-CORRESPONDING ls_curr_assi TO ls_mast_st.
*      MOVE ls_mast-stlan TO ls_mast_st-stlan.
*      MOVE ls_mast-stlnr TO ls_mast_st-stlnr.
*
*      ls_mast_st-transid = lv_trans.
*
*      CREATE OBJECT lo_mast.
*
*      CALL METHOD lo_mast->update
*        EXPORTING
*          i_mast   = ls_mast_st
*        IMPORTING
*          e_return = ls_mast_ret.
*
*    ENDLOOP.


    DATA ln_stko      TYPE REF TO if_wd_context_node.
    DATA le_stko      TYPE REF TO if_wd_context_element.
    DATA ls_stko      TYPE        wd_this->element_stko.
    DATA lt_stko      TYPE        wd_this->elements_stko.

    ln_stko = wd_context->get_child_node( name = 'STKO' ).
    le_stko = ln_stko->get_element( ).

    DATA ln_stpo TYPE REF TO if_wd_context_node.
    DATA le_stpo      TYPE REF TO if_wd_context_element.
    DATA ls_stpo      TYPE        wd_this->element_stpo.
    DATA lt_stpo      TYPE        wd_this->elements_stpo.

    ln_stpo = wd_context->get_child_node( name = 'STPO' ).
    ln_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

    DATA ln_stpu TYPE REF TO if_wd_context_node.
    DATA le_stpu      TYPE REF TO if_wd_context_element.
    DATA ls_stpu      TYPE        wd_this->element_stpu.
    DATA lt_stpu      TYPE        wd_this->elements_stpu.

    ln_stpu = wd_context->get_child_node( name = 'STPU' ).
*    ln_stpu->get_static_attributes_table( IMPORTING table = lt_stpu ).

    DATA le_item_text TYPE REF TO if_wd_context_element.
    DATA ln_item_text TYPE REF TO if_wd_context_node.
    DATA ls_item_text TYPE        wd_this->element_item_text.

    ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
    le_item_text = ln_item_text->get_element( ).

    le_item_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_item_text ).

    DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
    DATA le_stpo_in    TYPE REF TO if_wd_context_element.
    DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
    DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

    DATA lv_num        TYPE        string.
    DATA lv_num1       TYPE        string.
    DATA lv_tabix1     TYPE        string.

    ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
    le_stpo_in = ln_stpo_in->get_element( ).

*    CREATE OBJECT lo_stko.
    CREATE OBJECT lo_stpo.
    CREATE OBJECT lo_stpu.

*    LOOP AT lt_stpo INTO ls_stpo.
*
*      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
*      ls_stpo_st-transid = lv_trans.
*
*
*      CALL METHOD lo_stpo->update
*        EXPORTING
*          i_stpo   = ls_stpo_st
*        IMPORTING
*          e_return = ls_stpo_ret.
*
*      CLEAR: ls_stpo,ls_stpo_st.
*
*    ENDLOOP.

    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

    DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.
    lv_lt_stpu = lo_interfacecontroller->stpu(
    ).

    IF lv_lt_stpu IS NOT INITIAL.
      MOVE lv_lt_stpu[] TO lt_stpu[].
    ENDIF.

    LOOP AT lt_stpo INTO ls_stpo.

      IF ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T'
      OR ls_stpo-postp = 'K'.

        IF ls_item_text IS NOT INITIAL.

          MOVE ls_item_text-item TO ls_stpo-item_text.

        ENDIF.

        le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).



        IF ls_stpo_in-dokar IS NOT INITIAL." OR ls_stpo-roms1 IS NOT INITIAL.

          MOVE ls_stpo_in-dokar TO ls_stpo-dokar.
          MOVE ls_stpo_in-doknr TO ls_stpo-doknr.
          MOVE ls_stpo_in-doktl TO ls_stpo-doktl.
          MOVE ls_stpo_in-dokvr TO ls_stpo-dokvr.

        ENDIF.


        MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
*      MOVE lv_num TO ls_stpo_st-stlkn.
        ls_stpo_st-transid = lv_trans.


        LOOP AT lt_stpu INTO ls_stpu
          WHERE item = ls_stpo-posnr OR ( stlkn EQ ls_stpo-itmid AND item IS INITIAL ).
          lv_tabix1 = sy-tabix.
          MOVE ls_stpo-posnr TO ls_stpu-item.

          IF ls_stpu-upmng IS NOT INITIAL.

            MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
            ls_stpu_st-transid = lv_trans.
*          MOVE lv_num1 TO ls_stpu_st-stlkn.

            IF ls_stpu_st-sitem IS INITIAL.
*              ls_stpu_st-sitem = sy-tabix.
              CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
                EXPORTING
                  input  = lv_tabix1
                IMPORTING
                  output = ls_stpu_st-sitem.


            ENDIF.

            IF ls_stpu_st-stlty IS INITIAL.
              ls_stpu_st-stlty = 'M'.
            ENDIF.

            IF ls_stpu_st-stlnr IS INITIAL.
              ls_stpu_st-stlnr = ls_stpo-stlnr.
            ENDIF.

            IF ls_stpu_st-stpoz IS INITIAL.

            ENDIF.

            CREATE OBJECT lo_stpu.

            CALL METHOD lo_stpu->create
              EXPORTING
                i_stpu   = ls_stpu_st
              IMPORTING
                e_return = ls_stpu_ret.

          ENDIF.


          IF ls_stpu_st-item = ls_stpo_st-posnr.

            MOVE 'X' TO ls_stpo_st-upskz.

          ENDIF.
          CLEAR : ls_stpu_st,ls_stpu.
        ENDLOOP.


        IF ls_stpu_st-item = ls_stpo_st-posnr.

          MOVE 'X' TO ls_stpo_st-upskz.

        ENDIF.

        ls_stpo_st-stlty = 'M'.

        CREATE OBJECT lo_stpo.

        CALL METHOD lo_stpo->create
          EXPORTING
            i_stpo   = ls_stpo_st
          IMPORTING
            e_return = ls_stpo_ret.

        MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
        APPEND ls_stpo_in TO lt_stpo_in.


      ENDIF.

      CLEAR : ls_stpo.

    ENDLOOP.

    SHIFT lv_trans LEFT DELETING LEADING '0'.

    CONCATENATE 'BOM Plant Assignment Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage'  lv_usage 'with Ref to Trans ID' lv_trans
    INTO lv_workitem_text_init SEPARATED BY space.

    CONCATENATE 'Bill of Material Plant Assignment Request has been reviewed successfully.Reference Transaction ID is' lv_trans INTO lv_msgty SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>complete
      EXPORTING
        iv_workitem_id   = wd_this->gv_workitem_id
        iv_workitem_text = lv_workitem_text_init.
*    IMPORTING
*      et_message              = lt_mess.


  ELSEIF iv_status = 'SENDBACK'.

    CONCATENATE 'BOM Plant Assignment Request for Material' lv_mat ',Plant' lv_gen_type '& Usage'  lv_usage 'with Ref to Trans ID' lv_trans 'has been Sent Back.' INTO lv_workitem_text_init SEPARATED BY space.

    CONCATENATE 'Bill of Material Plant Assignment Request has been Sent Back successfully.Reference Transaction ID is' lv_trans INTO lv_msgty SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id   = wd_this->gv_workitem_id
        iv_workitem_text = lv_workitem_text_init.

  ELSEIF iv_status = 'REJECT'.

    CONCATENATE 'Bill of Material Plant Assignment Request has been Rejected successfully.Reference Transaction ID is' lv_trans INTO lv_msgty SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id = wd_this->gv_workitem_id.

  ENDIF.

  lo_el_message->set_attribute(
  name =  `MSGTY`
  value = lv_msgty ).

ENDMETHOD.

  METHOD plnt_validation .
    TYPES: BEGIN OF ty_matnr,
             matnr TYPE matnr,
           END OF ty_matnr.

    DATA: lt_matnr TYPE TABLE OF ty_matnr,
          ls_matnr TYPE ty_matnr,
          lv_mess  TYPE text60.

    DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
    DATA lo_el_stpo TYPE REF TO if_wd_context_element.
    DATA lt_stpo TYPE wd_this->elements_stpo.
    DATA ls_stpo TYPE wd_this->element_stpo.
    DATA lo_nd_assi_plant TYPE REF TO if_wd_context_node.

    DATA lo_el_assi_plant TYPE REF TO if_wd_context_element.
    DATA ls_assi_plant TYPE wd_this->element_assi_plant.

*   get message manager
    DATA lo_api_controller     TYPE REF TO if_wd_controller.
    DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

    lo_api_controller ?= wd_this->wd_get_api( ).

    CALL METHOD lo_api_controller->get_message_manager
      RECEIVING
        message_manager = lo_message_manager.

    lo_nd_assi_plant = wd_context->get_child_node( name = wd_this->wdctx_assi_plant ).

    lo_el_assi_plant = lo_nd_assi_plant->get_element( ).
*     @TODO handle not set lead selection
    IF lo_el_assi_plant IS INITIAL.
    ENDIF.

*     get all declared attributes
    lo_el_assi_plant->get_static_attributes(
      IMPORTING
        static_attributes = ls_assi_plant ).

    lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
    lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

    SELECT matnr
      FROM marc INTO TABLE lt_matnr
      FOR ALL ENTRIES IN lt_stpo
      WHERE matnr = lt_stpo-idnrk
      AND werks = ls_assi_plant-werks.

    IF sy-subrc EQ 0.
      LOOP AT lt_stpo INTO ls_stpo.
        lo_el_stpo = lo_nd_stpo->get_element( index = sy-tabix ).
        READ TABLE lt_matnr TRANSPORTING NO FIELDS WITH KEY matnr = ls_stpo-idnrk.
        IF sy-subrc EQ 4.
          CONCATENATE 'Material' ls_stpo-idnrk 'is not maintained in plant '
          ls_assi_plant-werks INTO lv_mess SEPARATED BY space.
          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_mess
              element        = lo_el_stpo
              attribute_name = 'IDNRK'.
          ev_err = 'X'.
        ENDIF.
        CLEAR lv_mess.
      ENDLOOP.
    ENDIF.

  ENDMETHOD.

METHOD read_comment .

"added by vishali.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_p_comments_obj .
  DATA lo_cmp_usage TYPE REF TO if_wd_component_usage.
  DATA lv_obj_id    TYPE string.

  lo_cmp_usage =   wd_this->wd_cpuse_comment_object( ).
  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_comment_object( ).

  lo_interfacecontroller->read( IMPORTING comments = ev_comment ).


ENDMETHOD.

method REJECT_MASS_CHG .

  DATA lt_message     TYPE           /inowits/wf_msg_tt.
  DATA ls_message     LIKE LINE OF   lt_message.
  DATA lv_msg         TYPE           string.
  DATA lv_trans_mail  TYPE                /inowits/transid.
  DATA lv_init_mail   TYPE            string.
  DATA lt_mail        TYPE            /inowits/m_mail_id_tt.
  DATA ls_mail        LIKE LINE OF    lt_mail.

  DATA lv_appid       TYPE                /inowits/mdm_typ.
  DATA lv_text        TYPE string.

  DATA lv_trans_disp  TYPE                /inowits/transid.
  DATA lv_next_lvl    TYPE                char1.
  DATA lv_init_text   TYPE                string.


  DATA l_api          TYPE REF TO    if_wd_controller.
  DATA l_msg_mgr      TYPE REF TO    if_wd_message_manager.

  l_api ?= wd_this->wd_get_api( ).

  CALL METHOD l_api->get_message_manager
    RECEIVING
      message_manager = l_msg_mgr.

  CALL METHOD /inowits/cl_wf=>reject
    EXPORTING
      iv_workitem_id       = wd_this->gv_wid
    IMPORTING
      et_message           = lt_message
      et_mail_id           = lt_mail
      ev_initiator_mail_id = lv_init_mail.

  READ TABLE lt_message INTO ls_message WITH KEY msg_type = 'E'.

  IF sy-subrc EQ 0.

    CALL METHOD l_msg_mgr->report_error_message
      EXPORTING
        message_text = ls_message-line.

    LV_ERROR = 'X'.
  ELSE.

    DATA lv_trans_c TYPE string.

    lv_trans_c = wd_this->gv_trans.

    SHIFT lv_trans_c LEFT DELETING LEADING '0'.

    CONCATENATE 'Mass BOM change Request with Transaction ID'
                 lv_trans_c
                 'has been rejected.'
                 INTO lv_msg SEPARATED BY space.

* alert template
    DATA ls_receivers             TYPE /inowits/p_alert_agent.
    DATA lt_receivers             TYPE TABLE OF /inowits/p_alert_agent.
    DATA lt_keyvalues             TYPE TABLE OF /inowits/p_key_values.
    DATA ls_keyvalues             TYPE /inowits/p_key_values.

    DATA lv_body                  TYPE char250.
    DATA lv_body1                  TYPE char250.
    DATA lv_subject               TYPE string.

    lv_trans_mail = lv_trans_c.

    SHIFT lv_trans_mail LEFT DELETING LEADING '0'.

    CONCATENATE 'Mass BOM change req. ref. to trans id'
                 lv_trans_mail INTO lv_subject SEPARATED BY space.

    ls_mail = lv_init_mail.
    ls_receivers-reciever = ls_mail.
    APPEND ls_receivers TO lt_receivers.

    LOOP AT lt_mail INTO ls_mail.
      ls_receivers-reciever = ls_mail.
      APPEND ls_receivers TO lt_receivers.
    ENDLOOP.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
      EXPORTING
        input  = lv_trans_mail
      IMPORTING
        output = lv_trans_disp.

    CONCATENATE 'Mass BOM change request has been Rejected by' sy-uname
           INTO lv_body SEPARATED BY space.

    CONCATENATE  'with referance to transaction id' lv_trans_disp
                 INTO lv_body1 SEPARATED BY space.

    ls_keyvalues-object_key   = 'LV_BODY'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.


    ls_keyvalues-object_key   = 'LV_BODY1'.
    ls_keyvalues-object_value = lv_body1.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key   = 'LV_SUBJECT'.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    wd_this->create_alert(
    lt_key_values =  lt_keyvalues               " table
    lt_receivers  =  lt_receivers
    lv_template   =  '/INOWITS/MDM_MASS'
     ).

    CLEAR: lt_receivers, lt_keyvalues, lv_body.
  ENDIF.

endmethod.

METHOD resubmit .

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_drad_ret TYPE bapiret2.

  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_drad     TYPE REF TO /inowits/mb_cl_drad_crud.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.
  DATA ls_drad_st  TYPE /inowits/mb_drad_st.

  DATA lv_trans    TYPE /inowits/transid.
  DATA lv_draft    TYPE i.

  DATA ln_visible  TYPE REF TO if_wd_context_node.

  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_true ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_false ).

*  CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
*    EXPORTING
*      iv_app_id   = 'BC'
**     iv_role_id  = '1'
*      iv_draft    = lv_draft
*    IMPORTING
*      ev_trans_id = lv_trans.
*
  MOVE wd_this->lv_transid TO lv_trans.
  MOVE wd_this->lv_transid TO wd_this->gv_trans.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->create
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.


  "Added by Abhi on 30/Oct/15 to save Multilevel BOM to Custom table.
  DATA lv_err TYPE boolean.
  wd_this->save_mlb_ztable( IMPORTING ev_error = lv_err ).
  "End

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
  DATA le_stpo_in    TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

  DATA lv_num        TYPE        string.
  DATA lv_num1       TYPE        string.

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
  le_stpo_in = ln_stpo_in->get_element( ).

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
*  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
  le_stpu = ln_stpu->get_element( ).

*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).
*
*  DELETE ADJACENT DUPLICATES FROM lt_stpu.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).


  lv_lt_stpu = lo_interfacecontroller->stpu(
  ).

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.


  DATA le_item_text TYPE REF TO if_wd_context_element.
  DATA ln_item_text TYPE REF TO if_wd_context_node.
  DATA ls_item_text TYPE        wd_this->element_item_text.

  ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
  le_item_text = ln_item_text->get_element( ).

  le_item_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_item_text ).

  DATA lv_count TYPE i.

  LOOP AT lt_stpo INTO ls_stpo.

    IF ls_stpo-idnrk IS NOT INITIAL
     OR ls_stpo-doknr IS NOT INITIAL
     OR ls_stpo-postp = 'T'
     OR ls_stpo-postp = 'K'.

      lv_count = lv_count + 1. " Added by gokul

      IF ls_item_text IS NOT INITIAL.

        MOVE ls_item_text-item TO ls_stpo-item_text.

      ENDIF.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).

      IF ls_stpo_in-dokar IS NOT INITIAL." OR ls_stpo-roms1 IS NOT INITIAL.

        MOVE ls_stpo_in-dokar TO ls_stpo-dokar.
        MOVE ls_stpo_in-doknr TO ls_stpo-doknr.
        MOVE ls_stpo_in-doktl TO ls_stpo-doktl.
        MOVE ls_stpo_in-dokvr TO ls_stpo-dokvr.

      ENDIF.

      IF ls_stpo-stlkn IS INITIAL.

        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.
        IF sy-subrc <> 0.
* Implement suitable error handling here
        ENDIF.

        MOVE lv_num TO ls_stpo-stlkn.

      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.

      ls_stpo_st-transid = lv_trans.
      ls_stpo_st-sl_no = lv_count.

      LOOP AT lt_stpu
        INTO ls_stpu_st
      WHERE stlkn EQ ls_stpo-itmid.
*        FROM sy-tabix." WHERE item = ls_stpo-posnr.

*        MOVE ls_stpo-posnr TO ls_stpu-item.

        IF ls_stpu_st-upmng IS NOT INITIAL.

*          CALL FUNCTION 'NUMBER_GET_NEXT'
*            EXPORTING
*              nr_range_nr             = '01'
*              object                  = '/INOWITS/N'
**             QUANTITY                = '1'
**             SUBOBJECT               = ' '
**             TOYEAR                  = '0000'
**             IGNORE_BUFFER           = ' '
*            IMPORTING
*              number                  = lv_num1
**             QUANTITY                =
**             RETURNCODE              =
*            EXCEPTIONS
*              interval_not_found      = 1
*              number_range_not_intern = 2
*              object_not_found        = 3
*              quantity_is_0           = 4
*              quantity_is_not_1       = 5
*              interval_overflow       = 6
*              buffer_overflow         = 7
*              OTHERS                  = 8.
*          IF sy-subrc <> 0.
** Implement suitable error handling here
*          ENDIF.

*          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.
*          MOVE lv_num1 TO ls_stpu_st-stlkn.

          ls_stpu_st-sitem = sy-tabix.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
            EXPORTING
              input  = ls_stpu_st-sitem
            IMPORTING
              output = ls_stpu_st-sitem.


*          IF sy-tabix = 1.
*
*            MOVE '0001' TO ls_stpu_st-sitem.
*
*          ELSEIF sy-tabix = 2.
*
*            MOVE '0002' TO ls_stpu_st-sitem.
*
*          ELSEIF sy-tabix = 3.
*
*            MOVE '0003' TO ls_stpu_st-sitem.
*
*          ENDIF.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->update
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.

        ENDIF.


*        IF ls_stpu_st-item = ls_stpo_st-posnr.
*
*          MOVE 'X' TO ls_stpo_st-upskz.
*
*        ENDIF.

      ENDLOOP.


*      IF ls_stpu_st-item = ls_stpo_st-posnr.
*
*        MOVE 'X' TO ls_stpo_st-upskz.
*
*      ENDIF.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->update   " changed by gokul     lo_stpo->create
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo_st TO ls_stpo_in.
      APPEND ls_stpo_in TO lt_stpo_in.

    ENDIF.

  ENDLOOP.

*  ln_stpo_in->bind_table( lt_stpo_in ).
*
*  DATA ln_stpu      TYPE REF TO if_wd_context_node.
*  DATA le_stpu      TYPE REF TO if_wd_context_element.
*  DATA ls_stpu      TYPE        wd_this->element_stpu.
*  DATA lt_stpu      TYPE        wd_this->elements_stpu.
*
*  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
*  le_stpu = ln_stpu->get_element( ).
*
*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).
*
*  LOOP AT lt_stpu INTO ls_stpu.
*
*    IF ls_stpu-upmng IS NOT INITIAL.
*
*      CALL FUNCTION 'NUMBER_GET_NEXT'
*        EXPORTING
*          nr_range_nr             = '01'
*          object                  = '/INOWITS/N'
**         QUANTITY                = '1'
**         SUBOBJECT               = ' '
**         TOYEAR                  = '0000'
**         IGNORE_BUFFER           = ' '
*        IMPORTING
*          number                  = lv_num1
**         QUANTITY                =
**         RETURNCODE              =
*        EXCEPTIONS
*          interval_not_found      = 1
*          number_range_not_intern = 2
*          object_not_found        = 3
*          quantity_is_0           = 4
*          quantity_is_not_1       = 5
*          interval_overflow       = 6
*          buffer_overflow         = 7
*          OTHERS                  = 8.
*      IF sy-subrc <> 0.
** Implement suitable error handling here
*      ENDIF.
*
*      MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
*      ls_stpu_st-transid = lv_trans.
*      MOVE lv_num1 TO ls_stpu_st-stlkn.
*
*      CREATE OBJECT lo_stpu.
*
*      CALL METHOD lo_stpu->create
*        EXPORTING
*          i_stpu   = ls_stpu_st
*        IMPORTING
*          e_return = ls_stpu_ret.
*
*    ENDIF.
*
*  ENDLOOP.

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  ln_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  DATA ln_bom_text  TYPE REF TO if_wd_context_node.
  DATA le_bom_text  TYPE REF TO if_wd_context_element.
  DATA ls_bom_text  TYPE        wd_this->element_bomtext.

  ln_bom_text = wd_context->get_child_node( name = wd_this->wdctx_bomtext ).
  le_bom_text = ln_bom_text->get_element( ).

  le_bom_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_bom_text ).

  MOVE ls_bom_text-bom_text TO ls_stko-bom_ltext.
  MOVE ls_bom_text-alter_text TO ls_stko-bom_altext.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->create
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.

  DATA ln_drad      TYPE REF TO if_wd_context_node.
  DATA le_drad      TYPE REF TO if_wd_context_element.
  DATA ls_drad      TYPE        wd_this->element_drad.
  DATA lt_drad      TYPE        wd_this->elements_drad.

  ln_drad = wd_context->get_child_node( name = 'DRAD' ).
  le_drad = ln_drad->get_element( ).

  IF le_drad IS NOT INITIAL.

    le_drad->get_static_attributes(
      IMPORTING
        static_attributes = ls_drad ).

    MOVE-CORRESPONDING ls_drad TO ls_drad_st.
    ls_drad_st-transid = lv_trans.

    CREATE OBJECT lo_drad.

    CALL METHOD lo_drad->create
      EXPORTING
        i_drad   = ls_drad_st
      IMPORTING
        e_return = ls_drad_ret.

  ENDIF.

ENDMETHOD.

METHOD resubmit_chg .

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_drad_ret TYPE bapiret2.

  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_drad     TYPE REF TO /inowits/mb_cl_drad_crud.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.
  DATA ls_drad_st  TYPE /inowits/mb_drad_st.

  DATA lv_trans    TYPE /inowits/transid.
  DATA lv_draft    TYPE i.

  DATA ln_visible  TYPE REF TO if_wd_context_node.

  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_true ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_false ).

*  CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
*    EXPORTING
*      iv_app_id   = 'BX'
**      iv_role_id  = '1'
*      iv_draft    = lv_draft
*    IMPORTING
*      ev_trans_id = lv_trans.

  MOVE wd_this->lv_transid TO lv_trans.
  MOVE wd_this->lv_transid TO wd_this->gv_trans.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->create
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
  DATA le_stpo_in    TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

  DATA lv_num        TYPE        string.
  DATA lv_num1       TYPE        string.

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
  le_stpo_in = ln_stpo_in->get_element( ).

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
  le_stpu = ln_stpu->get_element( ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).

  DELETE ADJACENT DUPLICATES FROM lt_stpu.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.
  lv_lt_stpu = lo_interfacecontroller->stpu(
  ).

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.


  DATA le_item_text TYPE REF TO if_wd_context_element.
  DATA ln_item_text TYPE REF TO if_wd_context_node.
  DATA ls_item_text TYPE        wd_this->element_item_text.

  ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
  le_item_text = ln_item_text->get_element( ).

  le_item_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_item_text ).


  LOOP AT lt_stpo INTO ls_stpo.

    IF ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      IF ls_item_text IS NOT INITIAL.

        MOVE ls_item_text-item TO ls_stpo-item_text.

      ENDIF.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).



      IF ls_stpo_in-dokar IS NOT INITIAL." OR ls_stpo-roms1 IS NOT INITIAL.

        MOVE ls_stpo_in-dokar TO ls_stpo-dokar.
        MOVE ls_stpo_in-doknr TO ls_stpo-doknr.
        MOVE ls_stpo_in-doktl TO ls_stpo-doktl.
        MOVE ls_stpo_in-dokvr TO ls_stpo-dokvr.

      ENDIF.

      IF ls_stpo-stlkn IS INITIAL.


        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr             = '01'
            object                  = '/INOWITS/N'
*           QUANTITY                = '1'
*           SUBOBJECT               = ' '
*           TOYEAR                  = '0000'
*           IGNORE_BUFFER           = ' '
          IMPORTING
            number                  = lv_num
*           QUANTITY                =
*           RETURNCODE              =
          EXCEPTIONS
            interval_not_found      = 1
            number_range_not_intern = 2
            object_not_found        = 3
            quantity_is_0           = 4
            quantity_is_not_1       = 5
            interval_overflow       = 6
            buffer_overflow         = 7
            OTHERS                  = 8.
        IF sy-subrc <> 0.
* Implement suitable error handling here
        ENDIF.

        MOVE lv_num TO ls_stpo-stlkn.

      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.

      ls_stpo_st-transid = lv_trans.



      LOOP AT lt_stpu INTO ls_stpu FROM sy-tabix." WHERE item = ls_stpo-posnr.

        MOVE ls_stpo-posnr TO ls_stpu-item.

        IF ls_stpu-upmng IS NOT INITIAL.

*          CALL FUNCTION 'NUMBER_GET_NEXT'
*            EXPORTING
*              nr_range_nr             = '01'
*              object                  = '/INOWITS/N'
**             QUANTITY                = '1'
**             SUBOBJECT               = ' '
**             TOYEAR                  = '0000'
**             IGNORE_BUFFER           = ' '
*            IMPORTING
*              number                  = lv_num1
**             QUANTITY                =
**             RETURNCODE              =
*            EXCEPTIONS
*              interval_not_found      = 1
*              number_range_not_intern = 2
*              object_not_found        = 3
*              quantity_is_0           = 4
*              quantity_is_not_1       = 5
*              interval_overflow       = 6
*              buffer_overflow         = 7
*              OTHERS                  = 8.
*          IF sy-subrc <> 0.
** Implement suitable error handling here
*          ENDIF.

          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.
*          MOVE lv_num1 TO ls_stpu_st-stlkn.

          IF sy-tabix = 1.

            MOVE '0001' TO ls_stpu_st-sitem.

          ELSEIF sy-tabix = 2.

            MOVE '0002' TO ls_stpu_st-sitem.

          ELSEIF sy-tabix = 3.

            MOVE '0003' TO ls_stpu_st-sitem.

          ENDIF.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->create
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.

        ENDIF.


        IF ls_stpu_st-item = ls_stpo_st-posnr.

          MOVE 'X' TO ls_stpo_st-upskz.

        ENDIF.

      ENDLOOP.


      IF ls_stpu_st-item = ls_stpo_st-posnr.

        MOVE 'X' TO ls_stpo_st-upskz.

      ENDIF.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->create
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
      APPEND ls_stpo_in TO lt_stpo_in.


    ENDIF.

  ENDLOOP.

*  ln_stpo_in->bind_table( lt_stpo_in ).
*
*  DATA ln_stpu      TYPE REF TO if_wd_context_node.
*  DATA le_stpu      TYPE REF TO if_wd_context_element.
*  DATA ls_stpu      TYPE        wd_this->element_stpu.
*  DATA lt_stpu      TYPE        wd_this->elements_stpu.
*
*  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
*  le_stpu = ln_stpu->get_element( ).
*
*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).
*
*  LOOP AT lt_stpu INTO ls_stpu.
*
*    IF ls_stpu-upmng IS NOT INITIAL.
*
*      CALL FUNCTION 'NUMBER_GET_NEXT'
*        EXPORTING
*          nr_range_nr             = '01'
*          object                  = '/INOWITS/N'
**         QUANTITY                = '1'
**         SUBOBJECT               = ' '
**         TOYEAR                  = '0000'
**         IGNORE_BUFFER           = ' '
*        IMPORTING
*          number                  = lv_num1
**         QUANTITY                =
**         RETURNCODE              =
*        EXCEPTIONS
*          interval_not_found      = 1
*          number_range_not_intern = 2
*          object_not_found        = 3
*          quantity_is_0           = 4
*          quantity_is_not_1       = 5
*          interval_overflow       = 6
*          buffer_overflow         = 7
*          OTHERS                  = 8.
*      IF sy-subrc <> 0.
** Implement suitable error handling here
*      ENDIF.
*
*      MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
*      ls_stpu_st-transid = lv_trans.
*      MOVE lv_num1 TO ls_stpu_st-stlkn.
*
*      CREATE OBJECT lo_stpu.
*
*      CALL METHOD lo_stpu->create
*        EXPORTING
*          i_stpu   = ls_stpu_st
*        IMPORTING
*          e_return = ls_stpu_ret.
*
*    ENDIF.
*
*  ENDLOOP.

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  ln_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  DATA ln_bom_text  TYPE REF TO if_wd_context_node.
  DATA le_bom_text  TYPE REF TO if_wd_context_element.
  DATA ls_bom_text  TYPE        wd_this->element_bomtext.

  ln_bom_text = wd_context->get_child_node( name = wd_this->wdctx_bomtext ).
  le_bom_text = ln_bom_text->get_element( ).

  le_bom_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_bom_text ).

  MOVE ls_bom_text-bom_text TO ls_stko-bom_ltext.
  MOVE ls_bom_text-alter_text TO ls_stko-bom_altext.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->create
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.

  DATA ln_drad      TYPE REF TO if_wd_context_node.
  DATA le_drad      TYPE REF TO if_wd_context_element.
  DATA ls_drad      TYPE        wd_this->element_drad.
  DATA lt_drad      TYPE        wd_this->elements_drad.

  ln_drad = wd_context->get_child_node( name = 'DRAD' ).
  le_drad = ln_drad->get_element( ).

  IF le_drad IS NOT INITIAL.

    le_drad->get_static_attributes(
      IMPORTING
        static_attributes = ls_drad ).

    MOVE-CORRESPONDING ls_drad TO ls_drad_st.
    ls_drad_st-transid = lv_trans.

    CREATE OBJECT lo_drad.

    CALL METHOD lo_drad->create
      EXPORTING
        i_drad   = ls_drad_st
      IMPORTING
        e_return = ls_drad_ret.

  ENDIF.

ENDMETHOD.

method RE_ARRANGE_ITEM .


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

endmethod.

METHOD save_mlb_ztable .

  DATA lt_mlb_buffer TYPE TABLE OF /inowits/mb_head.
  DATA ls_mlb_buffer TYPE /inowits/mlb_all_tt.

  FIELD-SYMBOLS <fs_mlb_buffer> TYPE /inowits/mb_head.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  DATA lo_mlb_ztable          TYPE REF TO /inowits/cl_mlb_int_all_opp.

  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.

  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA lt_stpo_new TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).



  lo_interfacecontroller->get_mlb_buffer(
    IMPORTING
      et_bufer =       lt_mlb_buffer                 " /inowits/mlb_all_tt
  ).


  LOOP AT lt_mlb_buffer ASSIGNING <fs_mlb_buffer>.
    <fs_mlb_buffer>-transid = wd_this->gv_trans.
  ENDLOOP.


"Commented by Abhi on 2/Nov/15 used copy_disp_to_buffer is used

*  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo_new ).


*  LOOP AT lt_stpo INTO ls_stpo.
*
*    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
*      EXPORTING
*        input  = ls_stpo-idnrk
*      IMPORTING
*        output = ls_stpo-idnrk.


*    READ TABLE lt_stpo_new TRANSPORTING NO FIELDS
*    WITH KEY ktext = ls_stpo-ktext.
*    IF sy-subrc eq 0.
*      MODIFY lt_stpo_new FROM ls_stpo INDEX sy-tabix.
*      else.
*        APPEND ls_stpo to lt_stpo_new.
*    ENDIF.
    "End

*  ENDLOOP.

  "Commented by Abhi on 2/Nov/15.
*  lo_nd_stpo->bind_table( EXPORTING new_items = lt_stpo_new ).
  "End


  "added for deleting empty rows 28/11/2016

  DELETE lt_mlb_buffer WHERE idnrk IS INITIAL.

  MODIFY /inowits/mb_head FROM TABLE lt_mlb_buffer.

  IF sy-subrc NE 0.
    ev_error = abap_true.
  ENDIF.


*  LOOP AT lt_mlb_buffer INTO ls_mlb_buffer.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_mlb_buffer-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_mlb_buffer TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_mlb_buffer TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
*
*  lo_nd_stpo->bind_table( EXPORTING new_items = lt_stpo ).
*
*  if lt_mlb_buffer IS NOT INITIAL.
*
*  CREATE OBJECT lo_mlb_ztable.
*
*  LO_MLB_ZTABLE->save_ztable(
*    EXPORTING it_bom_ztable = lt_mlb_buffer
*        iv_transid = wd_this->gv_trans
*        IMPORTING
*          ev_errors = ev_error ).
*  ENDIF.

ENDMETHOD.

METHOD select_deselect .

  DATA lo_nd_item             TYPE REF TO if_wd_context_node.

  lo_nd_item = wd_context->get_child_node( name = 'MASS_ITEM' ).

  FIELD-SYMBOLS: <fs_data>  TYPE table.
  FIELD-SYMBOLS: <fs_struc>  TYPE any.
  FIELD-SYMBOLS: <lv_value>  TYPE any.

  DATA lo_item                    TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  wd_this->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).
  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  ASSIGN lo_item_data->* TO <fs_data>.

  LOOP AT <fs_data> ASSIGNING <fs_struc>.

    ASSIGN COMPONENT 'SELECT' OF STRUCTURE <fs_struc> TO <lv_value>.
    IF <lv_value> IS ASSIGNED AND sy-subrc EQ 0.
      MOVE lv_select TO <lv_value>.
    ENDIF.

  ENDLOOP.

  IF <fs_data> IS NOT INITIAL.
    lo_nd_item->bind_table( <fs_data> ).
  ENDIF.

ENDMETHOD.

METHOD sendback_mass_chg .


  FIELD-SYMBOLS: <fs_data>  TYPE table.

  DATA lt_mmx TYPE TABLE OF /inowits/mdm_mmx.
  DATA ls_mmx TYPE          /inowits/mdm_mmx.

  DATA lo_api_controller  TYPE REF TO if_wd_controller.
  DATA lo_message_manager TYPE REF TO if_wd_message_manager.

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1    TYPE wd_this->element_tabstrip1.
  DATA lv_tabname      TYPE char10.
  DATA lv_transid      TYPE /inowits/transid.
  DATA lv_app_id                TYPE              /inowits/m_trans-app_id.

* Alert Template
  DATA ls_receivers             TYPE /inowits/p_alert_agent.
  DATA lt_receivers             TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues             TYPE TABLE OF /inowits/p_key_values.
  DATA ls_keyvalues             TYPE /inowits/p_key_values.
  DATA lv_trans_c               TYPE /inowits/transid.
  DATA lv_trans_mail            TYPE /inowits/transid.
  DATA lv_init_mail             TYPE string.

  DATA lv_body                  TYPE char250.
  DATA lv_subject               TYPE string.

  DATA lt_mail          TYPE /inowits/m_mail_id_tt.
  DATA ls_mail         LIKE LINE OF lt_mail.

  DATA lv_werks    TYPE /inowits/wf_gen_type. "werks_d.
  DATA lv_werks_c    TYPE string. "werks_d.
  DATA lv_stlan    TYPE /inowits/wf_gen_field.

  DATA lv_next_lvl TYPE char1.

  CONSTANTS c_x    TYPE c VALUE 'X'.

  DATA ls_level_def TYPE          /inowits/wf_def.
  DATA lt_level_def TYPE TABLE OF /inowits/wf_def.

  DATA lt_container TYPE TABLE OF swr_cont.
  DATA ls_container TYPE          swr_cont.

  DATA lv_level     TYPE          /inowits/wf_level.

  DATA lt_message  TYPE           /inowits/wf_msg_tt.
  DATA ls_message  LIKE LINE OF   lt_message.

  DATA lt_msg      TYPE           /inowits/wf_msg_tt.
  DATA ls_msg      LIKE LINE OF   lt_msg.

  DATA lv_nxt_lvl  TYPE c LENGTH 1.
  DATA lv_wi_id    TYPE swr_struct-workitemid.

  DATA lv_text     TYPE string.
  DATA lv_msg      TYPE string.
  DATA lv_sno      TYPE i.

  DATA cl_mdm_mass        TYPE REF TO /inowits/mass_cng.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  IF lo_el_key_data IS NOT INITIAL.

    lo_el_key_data->get_static_attributes(
      IMPORTING
        static_attributes = ls_key_data ).

  ENDIF.

  DATA comp_tab       TYPE         cl_abap_structdescr=>component_table.
  DATA comp_wa        LIKE LINE OF comp_tab.

  DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type

  DATA lt_names                   TYPE              wdr_context_attr_info_map.
  DATA ls_names                   LIKE LINE OF      lt_names.
  DATA lo_item                    TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.


  wd_this->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
                                        lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.

  IF lo_item IS NOT INITIAL.

    ln_nodeinfo = lo_item->get_node_info( ).

    CALL METHOD ln_nodeinfo->get_attributes
      RECEIVING
        attributes = lt_names.

  ENDIF.

  ASSIGN lo_item_data->* TO <fs_data>.

  DATA lv_query TYPE string.

  MOVE 'select IS INITIAL' TO lv_query.

  IF <fs_data> IS ASSIGNED.

    DELETE <fs_data> WHERE (lv_query).

  ENDIF.

  CLEAR lv_query.
  CONCATENATE 'VBKZ eq ' '''' 'D' '''' INTO lv_query RESPECTING BLANKS.

  IF wd_this->tabname EQ 'STPO'.
    IF <fs_data> IS ASSIGNED.

      DELETE <fs_data> WHERE (lv_query).

    ENDIF.
  ENDIF.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  CREATE OBJECT cl_mdm_mass. " Create reference to class

  IF lo_el_tabstrip1 IS NOT INITIAL. "changed by vishali on 15/11/2017

    lo_el_tabstrip1->get_static_attributes(
      IMPORTING
        static_attributes = ls_tabstrip1 ).

    lv_tabname = ls_tabstrip1-tables.

  ELSE.

    lv_tabname = wd_this->tabname.

  ENDIF.


  DATA lv_appid TYPE /inowits/mdm_app_id VALUE 'MBX'.

  MOVE ls_key_data-werks TO lv_werks.   " Plant
  MOVE ls_key_data-werks TO lv_werks_c.   " Plant
  MOVE ls_key_data-stlan TO lv_stlan.  "usage

  DATA lv_trans_id TYPE /inowits/transid.

  MOVE wd_this->gv_trans TO lv_transid.
  ls_tabstrip1-tables =  wd_this->tabname.

  cl_mdm_mass->create_data(
     EXPORTING
       iv_app_typ = lv_appid
       it_tab_det = <fs_data>
       iv_tabname = lv_tabname
       lv_trans = lv_transid
        it_stpo_del = wd_this->gt_mbx_del
     IMPORTING
       ev_transid = lv_transid  ).


  COMMIT WORK.

  DATA lv_tab TYPE char40.

  CONCATENATE '/INOWITS/MB_' ls_tabstrip1-tables INTO lv_tab.

  lv_sno  = 1.

  LOOP AT lt_names INTO ls_names.

    lv_sno = lv_sno + 1.
    ls_mmx-app_id = 'MBX'.
    ls_mmx-sno    = lv_sno.
    ls_mmx-transid = lv_transid.
    ls_mmx-fieldname = ls_names-name.
    ls_mmx-rollname  = ls_names-type_name.
    ls_mmx-tab_name  = ls_tabstrip1-tables.
    ls_mmx-ztab_name = lv_tab.

    APPEND ls_mmx TO lt_mmx.
    CLEAR ls_mmx.
  ENDLOOP.

  MODIFY /inowits/mdm_mmx FROM TABLE lt_mmx.

  lv_trans_id = lv_transid.
  wd_this->gv_trans = lv_transid.

  SHIFT lv_trans_id LEFT DELETING LEADING '0'.

  CONCATENATE 'Mass BOM change Req. from'
              sy-uname
              'plant'
              lv_werks
              'has sent back with ref. to trans ID'
              lv_trans_id
         INTO lv_text SEPARATED BY space.

  CALL METHOD /inowits/cl_wf=>sendback
    EXPORTING
      iv_workitem_id       = wd_this->gv_wid
      iv_workitem_text     = lv_text
    IMPORTING
      ev_is_next_lvl       = lv_next_lvl
      et_message           = lt_message
      et_mail_id           = lt_mail
      ev_initiator_mail_id = lv_init_mail.

  READ TABLE lt_message INTO ls_message WITH KEY msg_type = 'E'.

  IF sy-subrc EQ 0.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = ls_message-line.

    lv_error = 'X'.

    EXIT.
  ELSE.

    DATA lv_trans TYPE string.

    lv_trans = lv_transid.

    wd_this->create_comm( lv_transid = lv_trans ).
    wd_this->attach( lv_transid = lv_trans ).

    lv_trans_mail = lv_transid.

    SHIFT lv_trans_mail LEFT DELETING LEADING '0'.

    CONCATENATE 'Mass BOM change req. ref. to trans id'
                 lv_trans_mail INTO lv_subject SEPARATED BY space.

    ls_mail = lv_init_mail.

    LOOP AT lt_mail INTO ls_mail.
      ls_receivers-reciever = ls_mail.
      APPEND ls_receivers TO lt_receivers.
    ENDLOOP.

    IF ls_mail IS NOT INITIAL.

      ls_receivers-reciever = ls_mail.
      APPEND ls_receivers TO lt_receivers.

    ENDIF.
    CONCATENATE 'Mass BOM change request has been sent back from' sy-uname
                'with trans id' lv_trans_mail
                INTO lv_body SEPARATED BY space.

    ls_keyvalues-object_key   = 'LV_BODY'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.

    lv_body =  'and is waiting for review' .

    ls_keyvalues-object_key   = 'LV_BODY1'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.


    ls_keyvalues-object_key   = 'LV_SUBJECT'.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    wd_this->create_alert(
    lt_key_values =  lt_keyvalues               " table
    lt_receivers  =  lt_receivers
    lv_template   =  '/INOWITS/MDM_MASS' ).

  ENDIF.

ENDMETHOD.

METHOD send_appr_mail .

  DATA: send_request       TYPE REF TO cl_bcs.
  DATA: document           TYPE REF TO cl_document_bcs.
  DATA: sender             TYPE REF TO cl_sapuser_bcs.
  DATA: recipient          TYPE REF TO if_recipient_bcs.
  DATA: sender1            TYPE REF TO if_sender_bcs.
  DATA: bcs_exception      TYPE REF TO cx_bcs.
  DATA: sent_to_all        TYPE        os_boolean.
  DATA: t_att_content_hex  TYPE        solix_tab.
  DATA: xstr               TYPE        xstring.
  DATA: lv_fname           TYPE        sood-objdes.
  DATA lv_count            TYPE        i.

  DATA lo_nd_file          TYPE REF TO if_wd_context_node.
  DATA lo_el_file          TYPE REF TO if_wd_context_element.
*  DATA ls_file             TYPE        wd_this->element_file.

  DATA lv_filename         TYPE        string.
  DATA lv_text_data        TYPE        string.
  DATA lv_text_data1       TYPE        string.
*  DATA ls_retu TYPE bapiret2_t.
  DATA ls_retu             LIKE LINE OF lt_retu.
  DATA ls_mat_num          TYPE        string.

  DATA lv_count1           TYPE        i.


*---------------------------------------------------------------------*
*       FORM main                                                     *
*---------------------------------------------------------------------*

*******   *******
  TRY.
*     -------- create persistent send request ------------------------
      send_request = cl_bcs=>create_persistent( ).

*     -------- create and set document -------------------------------
*     create document from internal table with text

      document = cl_document_bcs=>create_document(
                      i_type    = 'RAW'
                      i_text    = it_content
                      i_length  = ''
                      i_subject = iv_subject ).

**********------------------------------------------------*****************
*
*      ).
      """"""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""
      DATA lt_mchg TYPE TABLE OF /inowits/mdm_mmx.
      DATA ls_mchg TYPE         /inowits/mdm_mmx.
      DATA lt_dd04t TYPE TABLE OF dd04t.
      DATA ls_dd04t TYPE          dd04t.

      SELECT * FROM
        /inowits/mdm_mmx
        INTO TABLE lt_mchg
        WHERE transid EQ wd_this->gv_trans.

      SELECT *
        FROM dd04t
        INTO TABLE lt_dd04t
        FOR ALL ENTRIES IN lt_mchg
        WHERE rollname EQ lt_mchg-fieldname
        AND ddlanguage EQ sy-langu.

      SORT lt_mchg ASCENDING BY sno.

      DESCRIBE TABLE lt_mchg LINES lv_count.

      DELETE lt_mchg WHERE fieldname = 'SELECT'.

      LOOP AT lt_mchg INTO ls_mchg.
        READ TABLE lt_dd04t INTO ls_dd04t WITH KEY rollname = ls_mchg-fieldname.

        IF sy-subrc EQ 0.

          IF lv_text_data IS NOT INITIAL.
            CONCATENATE lv_text_data ls_dd04t-ddtext
              INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.
          ELSE.
            MOVE ls_dd04t-ddtext TO lv_text_data.
          ENDIF.

        ELSE.

          CASE ls_mchg-fieldname.

            WHEN 'STLNR'.
              CONCATENATE lv_text_data 'Bill of Material'
                INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'STKOZ'.
              CONCATENATE lv_text_data 'Internal Counter'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'STPOZ'.
              CONCATENATE lv_text_data 'Internal Counter'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'MENGE'.
              CONCATENATE lv_text_data 'Component quantity'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'LGORT'.
              CONCATENATE lv_text_data ' location for production order'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'DSPST'.
              CONCATENATE lv_text_data 'Explosion type'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'ALPGR'.
              CONCATENATE lv_text_data 'Alternative item: group'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'NLFZV'.
              CONCATENATE lv_text_data 'Lead-time offset for operation'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN 'ITSOB'.
              CONCATENATE lv_text_data 'Special procurement type for BOM item'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.

            WHEN OTHERS.

          ENDCASE.
        ENDIF.

        CLEAR: ls_mchg,
               ls_dd04t-ddtext.

      ENDLOOP.

      CONCATENATE lv_text_data 'Message Status'
               INTO lv_text_data SEPARATED BY cl_abap_char_utilities=>horizontal_tab.


      DATA lv_asset         TYPE string.
      DATA lv_asset1        TYPE string.
      DATA lv_temp_field        TYPE string.
      DATA lt_table1        TYPE TABLE OF char40.
      DATA lr_split         TYPE REF TO   char40.
      FIELD-SYMBOLS <ls_table> TYPE any.
      FIELD-SYMBOLS <ls_filed> TYPE any.


      CONCATENATE lv_text_data cl_abap_char_utilities=>newline INTO lv_text_data.

      DATA lv_tabix1 TYPE sy-tabix.
      DATA lv_index TYPE sy-index.

      LOOP AT lt_table ASSIGNING <ls_table>.

        CLEAR lv_tabix1.
        lv_tabix1 = sy-tabix.
        lv_index  = sy-index.

        IF <ls_table> IS ASSIGNED.

          DO lv_count TIMES.

            lv_count1 = lv_count1 + 1.

            IF lv_count1 GT 1.

              ASSIGN COMPONENT sy-index OF STRUCTURE <ls_table>
              TO <ls_filed>.
              IF sy-subrc EQ 0 AND <ls_table> IS ASSIGNED.
                "For Single row
                MOVE <ls_filed> TO lv_temp_field. "Typecasting
                IF lv_text_data1 IS INITIAL.
                  MOVE lv_temp_field TO lv_text_data1.
*              SEPARATED BY cl_abap_char_utilities=>horizontal_tab.
                ELSE.
                  CONCATENATE lv_text_data1 lv_temp_field INTO lv_text_data1
                  SEPARATED BY cl_abap_char_utilities=>horizontal_tab.
                  CLEAR lv_temp_field.
                ENDIF.
              ELSE.
                EXIT.
              ENDIF.
            ENDIF.
          ENDDO.
          CLEAR lv_count1.


          READ TABLE lt_retu INTO ls_retu INDEX lv_tabix1.
          IF sy-subrc EQ 0.

            CONCATENATE lv_text_data1 ls_retu-message INTO lv_text_data1 SEPARATED BY
              cl_abap_char_utilities=>horizontal_tab.

          ENDIF.

          "Next row.
          CONCATENATE lv_text_data lv_text_data1 INTO lv_text_data SEPARATED BY
          cl_abap_char_utilities=>newline.
          CLEAR lv_text_data1.
        ENDIF.
      ENDLOOP.


      CALL FUNCTION 'SCMS_STRING_TO_XSTRING'
        EXPORTING
          text   = lv_text_data
        IMPORTING
          buffer = xstr.

      CALL FUNCTION 'SCMS_XSTRING_TO_BINARY'
        EXPORTING
          buffer     = xstr
        TABLES
          binary_tab = t_att_content_hex.

      lv_filename = 'Mass Material Change Details'.

      MOVE lv_filename TO lv_fname.

      CALL METHOD document->add_attachment
        EXPORTING
          i_attachment_type    = 'XLS'
          i_attachment_subject = lv_fname
          i_att_content_hex    = t_att_content_hex.

************--------------------------------------------------***********
*     add document to send request
      CALL METHOD send_request->set_document( document ).

*     --------- set sender -------------------------------------------
*     note: this is necessary only if you want to set the sender
*           different from actual user (SY-UNAME). Otherwise sender is
*           set automatically with actual user.

      IF iv_sender IS NOT INITIAL.
        sender1 = cl_cam_address_bcs=>create_internet_address( iv_sender ).  " Include sender manually

        CALL METHOD send_request->set_sender
          EXPORTING
            i_sender = sender1.
      ELSE.
        sender = cl_sapuser_bcs=>create( sy-uname ).  "   get sender from current user

        CALL METHOD send_request->set_sender
          EXPORTING
            i_sender = sender.
      ENDIF.

*     --------- add recipient (e-mail address) -----------------------
*     create recipient - please replace e-mail address !!!
      recipient = cl_cam_address_bcs=>create_internet_address(
                                        iv_receiver ).

*     add recipient with its respective attributes to send request
      CALL METHOD send_request->add_recipient
        EXPORTING
          i_recipient = recipient
          i_express   = 'X'.

*     ---------- send document ---------------------------------------
      CALL METHOD send_request->send(
        EXPORTING
          i_with_error_screen = 'X'
        RECEIVING
          result              = sent_to_all ).
      IF sent_to_all = 'X'.

      ENDIF.
      COMMIT WORK.
* -----------------------------------------------------------
* *                     exception handling
* -----------------------------------------------------------
* * replace this very rudimentary exception handling
* * with your own one !!!
* -----------------------------------------------------------
    CATCH cx_bcs INTO bcs_exception.
      es_return-message = bcs_exception->get_longtext( ).
      es_return-type    = 'E'.
      EXIT.
  ENDTRY.



ENDMETHOD.

method SEND_MAIL . "#EC NEEDED
endmethod.

METHOD set_indicator .

  TYPES : BEGIN OF ty_nodeinfo,
            nodename TYPE string,
            node     TYPE REF TO if_wd_context_node,
            nodeinfo TYPE REF TO if_wd_context_node_info,
          END OF ty_nodeinfo.

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.
  DATA ln_node                    TYPE REF TO if_wd_context_node.
  DATA lt_nodes                   TYPE wdr_context_child_info_map.
  DATA ls_nodes                   LIKE LINE OF lt_nodes.

  DATA lo_api_controller          TYPE REF TO if_wd_controller.
  DATA ls_child_node              LIKE LINE OF it_child_nodes.
  DATA lo_comp_api                TYPE REF TO if_wd_component.
  DATA lo_appl_api                TYPE REF TO if_wd_application.
  DATA lo_appl_info               TYPE REF TO if_wd_rr_application.

  DATA lo_api_interfacecontroller TYPE REF TO if_wd_controller.
  DATA lo_context                 TYPE REF TO if_wd_context.
  DATA lo_root_node               TYPE REF TO if_wd_context_node.
  DATA ln_data                 TYPE REF TO if_wd_context_node_info.

  DATA lv_app                     TYPE string.
  DATA lt_nodeinfo                TYPE TABLE OF ty_nodeinfo.
  DATA ls_nodeinfo                TYPE ty_nodeinfo.
  DATA lv_view                    TYPE REF TO if_wd_view.
  DATA lo_interfaccontroller      TYPE REF TO if_wd_component_usage.

  DATA lv_key TYPE string.
  DATA lv_auth TYPE string.

  DATA l_ref_interfacecontroller  TYPE REF TO /inowits/iwci_mdm_config .
  DATA lo_interfacecontroller     TYPE REF TO /inowits/iwci_mdm_config .
  DATA lv_appid                   TYPE string.
  DATA lo_cmp_usage               TYPE REF TO if_wd_component_usage.

  DATA ln_mode                 TYPE REF TO if_wd_context_node.
  DATA le_mode                 TYPE REF TO if_wd_context_element.
  DATA ls_mode                    TYPE wd_this->element_mode.
  DATA lv_display                 TYPE wd_this->element_mode-display.

  DATA lv_status                  TYPE /inowits/trnas_status.
  DATA lv_draft                   TYPE boolean.
  DATA lv_wid                     TYPE /inowits/m_trans-top_wi_id.

  DATA ln_key_data TYPE REF TO if_wd_context_node.
  DATA le_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.


  DATA lv_transid TYPE /inowits/transid.

  ln_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  le_key_data = ln_key_data->get_element( ).
  le_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).

  ln_mode = wd_context->get_child_node( name = wd_this->wdctx_mode ).
  le_mode = ln_mode->get_element( ).

  IF le_mode IS NOT INITIAL.
    le_mode->get_attribute(
      EXPORTING
        name =  `DISPLAY`
      IMPORTING
        value = lv_display ).
  ENDIF.

*  Checking whether it is save as draft from dashboard

  lv_transid = wd_this->gv_trans.

  IF lv_transid IS NOT INITIAL.

    SELECT SINGLE status
                  top_wi_id FROM /inowits/m_trans
                            INTO (lv_status,lv_wid)
                            WHERE transid EQ lv_transid.

    IF  sy-subrc  = 0 .

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = lv_wid
        IMPORTING
          output = lv_wid.

      IF lv_status IS INITIAL AND lv_wid EQ 0.
        lv_draft = abap_true.
      ENDIF.

    ENDIF.

  ENDIF.

  lo_api_interfacecontroller = wd_this->wd_get_api( ).
  lo_context                 = lo_api_interfacecontroller->get_context( ).
  lo_root_node               = lo_context->root_node.
  ln_data                 = lo_context->root_node_info.

  CALL METHOD ln_data->get_child_nodes
    RECEIVING
      child_nodes = lt_nodes.

  LOOP AT it_child_nodes INTO ls_child_node.
    ln_node = ls_child_node-node."wd_context->get_child_node( ls_nodes-name ).
    ln_nodeinfo = ln_node->get_node_info( ).

    ls_nodeinfo-nodename = ls_child_node-name.
    ls_nodeinfo-node = ln_node.
    ls_nodeinfo-nodeinfo = ln_nodeinfo.
    APPEND ls_nodeinfo TO lt_nodeinfo.
    CLEAR ls_nodeinfo.

  ENDLOOP.

  lo_cmp_usage =   wd_this->wd_cpuse_config_adapter( ).

  IF lo_cmp_usage->has_active_component( ) IS INITIAL.
    lo_cmp_usage->create_component( ).
  ENDIF.

  lo_interfacecontroller =   wd_this->wd_cpifc_config_adapter( ).

  lv_view            = iv_wd_view.
  lo_api_controller ?= wd_this->wd_get_api( ).
  lo_comp_api        = lo_api_controller->get_component( ).
  lo_appl_api        = lo_comp_api->get_application( ).
  lo_appl_info       = lo_appl_api->get_application_info( ).
  lv_app             = lo_appl_info->get_name( ).


  IF lv_display IS NOT INITIAL.
    lv_appid = 'DBB'. " Dashboard

  ELSE.
    lv_appid = 'B'.

  ENDIF.

  IF iv_first_time EQ abap_true AND  "One time activity
        iv_appid   EQ 'MBX'     AND
    ( iv_viewname  EQ 'V_KEYDATA_MASS_CHG' ).

    lo_interfacecontroller->get_rule_values( iv_app = 'B' ).

  ENDIF.

  lv_key = ls_key_data-werks.
*  lv_auth = ls_general_data-qauth.

  lo_interfacecontroller->set_config(
   EXPORTING
     lt_child_nodes    = it_child_nodes
     lo_api_controller =  lo_api_controller               " ref to if_wd_controller
     lt_nodeinfo       =  lt_nodeinfo
     lv_app            = lv_appid                         " c
     lv_key            = lv_key               "wd_this->lv_ktokk                       " string
     lv_view           = iv_wd_view                        " string
     lv_viewname       = iv_viewname
     lv_draft          = lv_draft     ).

  IF  iv_appid   EQ 'MBX' AND
    ( iv_viewname EQ 'V_KEYDATA_MASS_CHG').

    lo_interfacecontroller->populate(
      EXPORTING
        lo_api_controller =  lo_api_controller      " ref to if_wd_controller
        lt_child_nodes    =  it_child_nodes      " wdr_context_child_map
        lt_nodeinfo       =  lt_nodeinfo " table
        lv_app            =  'B' "'V'
        lv_view           =  iv_wd_view     " ref to if_wd_view
        lv_viewname       =  iv_viewname        " string
        lt_node           =  it_node
        ).

  ENDIF.

  IF iv_first_time EQ abap_true.

    " Collecting all view reference at once for setting label text i.e R/**R
    lo_interfacecontroller->set_all_view_ref( iv_wd_view ).

  ENDIF.

  IF    iv_appid  EQ 'MBX' AND
    ( iv_viewname EQ 'V_KEYDATA_MASS_CHG' ).

    lo_interfacecontroller->set_indicator(
*        lo_api_controller =                lo_api_controller " ref to if_wd_controller
*        it_child_nodes =                 it_child_nodes   " wdr_context_child_map
*        lt_nodeinfo =                     lt_nodeinfo   " table
       lv_app =  'B' "                        'V'     " string
*        lv_view =                         iv_wd_view    " ref to if_wd_view
*        iv_viewname =                     iv_viewname   " string
*        lt_node     =                      it_node
    ).

  ENDIF.


ENDMETHOD.

METHOD set_mass_table .

  DATA cl_mass_change TYPE REF TO /inowits/mass_cng.

  DATA struct_type    TYPE REF TO   cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO   cl_abap_tabledescr."Table type
  DATA dataref        TYPE REF TO   data.                 "Dynamic data
  DATA comp_tab       TYPE          cl_abap_structdescr=>component_table.
  DATA comp_wa        LIKE LINE OF  comp_tab.

  DATA lv_transid    TYPE  /inowits/transid.
  DATA lv_app        TYPE  /inowits/mdm_app_id VALUE 'MBX'.
  DATA ls_return     TYPE bapireturn .
  DATA lt_mmx        TYPE TABLE OF /inowits/mdm_mmx.
  DATA ls_mmx        TYPE          /inowits/mdm_mmx.

  FIELD-SYMBOLS : <fs_tab>   TYPE table.
  FIELD-SYMBOLS : <lv_value> TYPE any.

  lv_transid = wd_this->gv_trans.

  SELECT * FROM /inowits/mdm_mmx
           INTO TABLE lt_mmx
           WHERE transid = lv_transid.

  READ TABLE lt_mmx INTO ls_mmx INDEX 1.
  IF ls_mmx IS NOT INITIAL.

    wd_this->tabname = ls_mmx-tab_name.

  ENDIF.

  LOOP AT lt_mmx INTO ls_mmx.

    comp_wa-name = ls_mmx-fieldname.
    comp_wa-type ?= cl_abap_datadescr=>describe_by_name( ls_mmx-rollname ).

    APPEND comp_wa TO comp_tab.

  ENDLOOP.

  struct_type = cl_abap_structdescr=>create( comp_tab ).
  table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).

  CREATE DATA dataref TYPE HANDLE table_type.
  ASSIGN dataref->* TO <fs_tab>.                  "Dynamic table

  CREATE OBJECT cl_mass_change.

  CALL METHOD cl_mass_change->read_data
    EXPORTING
      iv_transid = lv_transid
      iv_app_typ = lv_app
    IMPORTING
      et_tab_det = <fs_tab>
      et_stpo_del = wd_this->gt_mbx_del
      es_return  = ls_return
      it_mmx     = lt_mmx.


  IF ls_return-type NE 'E'.

    wd_this->gt_mmx = lt_mmx.

    wd_this->create_dyn_node_alv( ).
    wd_this->create_dyn_node_haeder( ).

  ENDIF.

  DATA lo_head       TYPE REF TO if_wd_context_node.
  DATA lo_item       TYPE REF TO if_wd_context_node.

  DATA: lo_head_data TYPE REF TO data.
  DATA: lo_item_data TYPE REF TO data.

  FIELD-SYMBOLS: <ls_item>    TYPE          any.
  FIELD-SYMBOLS: <lt_item>    TYPE STANDARD TABLE.

  wd_this->get_node_info(
     EXPORTING
         io_node_name =   'MASS_ITEM'
     IMPORTING
         eo_node      =      lo_item ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
      lv_flag1  =   'X'
    IMPORTING
      eo_data  =   lo_item_data ).

  DATA lo_item1 TYPE REF TO data.
  FIELD-SYMBOLS : <fs_str1> TYPE any.
  FIELD-SYMBOLS : <fs_str>  TYPE any.

  ASSIGN lo_item_data->* TO <lt_item>.

  CREATE DATA lo_item1 LIKE LINE OF <lt_item>.
  ASSIGN lo_item1->* TO <fs_str1>.

  LOOP AT <fs_tab> ASSIGNING <fs_str>.
    MOVE-CORRESPONDING <fs_str> TO <fs_str1>.
    ASSIGN COMPONENT 'SELECT' OF STRUCTURE <fs_str1> TO <lv_value>.
    MOVE 'X' TO <lv_value>.
    APPEND <fs_str1> TO <lt_item>.
  ENDLOOP.

**  APPEND LINES OF <fs_tab> TO <lt_item>.

  DATA lo_nd_item             TYPE REF TO if_wd_context_node.

  lo_nd_item = wd_context->get_child_node( name = 'MASS_ITEM' ).

  CONCATENATE lv_query 'STLNR IS INITIAL'
         INTO DATA(lv_query) SEPARATED BY space.

  DELETE <lt_item> WHERE (lv_query).

  IF <lt_item> IS NOT INITIAL.
    lo_nd_item->bind_table( <lt_item> ).
  ENDIF.



ENDMETHOD.

method SET_STPO_FROM_MLB . "#EC NEEDED

*  DATA lt_mlb_buffer TYPE /inowits/mlb_all_tt.
*  DATA ls_mlb_buffer TYPE LINE OF /inowits/mlb_all_tt.
*  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
*  DATA lo_mlb_ztable TYPE REF TO /inowits/cl_mlb_int_all_opp.
*
*  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).
*
*  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
*
*  DATA lt_stpo TYPE wd_this->elements_stpo.
*  DATA ls_stpo TYPE wd_this->element_stpo.
*
*  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*
*  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).
*
*
*  lo_interfacecontroller->get_mlb_buffer(
*    IMPORTING
*      et_bufer =       lt_mlb_buffer                 " /inowits/mlb_all_tt
*  ).
*
*  LOOP AT lt_mlb_buffer INTO ls_mlb_buffer.
*    READ TABLE lt_stpo INTO ls_stpo WITH KEY idnrk = ls_mlb_buffer-idnrk.
*    IF sy-subrc EQ 0.
*      MOVE-CORRESPONDING ls_mlb_buffer TO ls_stpo.
*      MODIFY lt_stpo FROM ls_stpo INDEX sy-tabix.
*    ELSE.
*      MOVE-CORRESPONDING ls_mlb_buffer TO ls_stpo.
*      APPEND ls_stpo TO lt_stpo.
*    ENDIF.
*  ENDLOOP.
*
*  lo_nd_stpo->bind_table( EXPORTING new_items = lt_stpo ).
endmethod.

METHOD simulate .

  DATA lo_api_controller  TYPE REF TO if_wd_controller.
  DATA lo_message_manager TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  DATA ls_stpo TYPE wd_this->element_stpo.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  DATA lt_tab  TYPE TABLE OF /inowits/bom_ypp_temp.
  DATA ls_tab  TYPE /inowits/bom_ypp_temp.

  DATA lt_return TYPE TABLE OF /inowits/mat_sts.
  DATA ls_return TYPE /inowits/mat_sts.

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

*-----start of SPOC validation

  SELECT idnrk
  FROM zbomact
  INTO TABLE @DATA(lt_bomact)
  FOR ALL ENTRIES IN @lt_stpo
  WHERE idnrk = @lt_stpo-idnrk
  AND ( matkl <> '311' AND matkl <> '214' )
  AND mtart EQ 'PKGN'.

  " 2. Key table with CHAR70 field (same type as INSTID_A)
  TYPES: BEGIN OF ty_key,
           instid_a TYPE srgbtbrel-instid_a,
         END OF ty_key.
  DATA lt_key TYPE STANDARD TABLE OF ty_key.

  lt_key = VALUE #( FOR ls IN lt_bomact ( instid_a = ls-idnrk ) ).

  " 3. Plain select – no right()
  IF lt_key IS NOT INITIAL.

    SORT lt_bomact BY idnrk.
    SELECT instid_a, instid_b
      FROM srgbtbrel
      INTO TABLE @DATA(lt_srgbtbrel)
      FOR ALL ENTRIES IN @lt_key
      WHERE instid_a = @lt_key-instid_a.
  ENDIF.

  " 4. Keep only last 17 characters of INSTID_B
  LOOP AT lt_srgbtbrel ASSIGNING FIELD-SYMBOL(<fs>).
    DATA(lv_len) = strlen( <fs>-instid_b ).
    IF lv_len > 17.
      DATA(lv_off) = lv_len - 17.
      <fs>-instid_b = <fs>-instid_b+lv_off(17).
    ENDIF.
  ENDLOOP.

  IF lt_srgbtbrel IS NOT INITIAL.

    SORT lt_srgbtbrel BY instid_a.
    SELECT objtp,
           objyr,
           objno,
           objdes,
           crdat
      FROM sood
      INTO TABLE @DATA(lt_sood)
      FOR ALL ENTRIES IN @lt_srgbtbrel
      WHERE objtp  = @lt_srgbtbrel-instid_b+0(3)
      AND   objyr  = @lt_srgbtbrel-instid_b+3(2)
      AND   objno  = @lt_srgbtbrel-instid_b+6(12)
      AND   objdes = 'SPEC'.

    IF lt_sood IS NOT INITIAL.
      SORT lt_sood BY objtp objyr objno.
    ENDIF.
  ENDIF.

*-----end of spoc validation

  LOOP AT lt_stpo INTO ls_stpo WHERE idnrk IS NOT INITIAL.

    READ TABLE lt_bomact TRANSPORTING NO FIELDS
     WITH KEY idnrk = ls_stpo-idnrk BINARY SEARCH.
    IF sy-subrc = 0.
      READ TABLE lt_srgbtbrel ASSIGNING FIELD-SYMBOL(<fs_srgb>)
           WITH KEY instid_a = ls_stpo-idnrk BINARY SEARCH.
      IF sy-subrc = 0.
        READ TABLE lt_sood TRANSPORTING NO FIELDS
             WITH KEY objtp = <fs_srgb>-instid_b+0(3)
                      objyr = <fs_srgb>-instid_b+3(2)
                      objno = <fs_srgb>-instid_b+5(12)
             BINARY SEARCH.
      ENDIF.

      IF sy-subrc <> 0.                       " no link or no document found
        lv_error = 'X'.
        lo_message_manager->report_error_message(
          message_text = | Artwork not present for { ls_stpo-idnrk } | ).
        CONTINUE. "        EXIT.
      ENDIF.
    ENDIF.
    MOVE-CORRESPONDING ls_stpo TO ls_tab.
    MOVE ls_mast-matnr TO ls_tab-matnr.
    MOVE ls_mast-werks TO ls_tab-werks.
    MOVE ls_mast-stlan TO ls_tab-stlan.
    MOVE ls_mast-stlal TO ls_tab-stlal.
    APPEND ls_tab TO lt_tab.
    CLEAR ls_stpo.
    CLEAR ls_tab.
  ENDLOOP.

  CALL FUNCTION '/INOWITS/BOM_BDC'
    EXPORTING
      iv_simulate = 'X'
    TABLES
      lt_tab      = lt_tab
      et_return   = lt_return.

  LOOP AT lt_return INTO ls_return WHERE msgtyp = 'E'.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = ls_return-log.

    lv_error = 'X'.

  ENDLOOP.

ENDMETHOD.

METHOD sort_item . "#EC NEEDED

ENDMETHOD.

METHOD submit .

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_drad_ret TYPE bapiret2.

  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_drad     TYPE REF TO /inowits/mb_cl_drad_crud.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.
  DATA ls_drad_st  TYPE /inowits/mb_drad_st.

  DATA lv_trans    TYPE /inowits/transid.
  DATA lv_draft    TYPE i.

  DATA ln_visible  TYPE REF TO if_wd_context_node.

  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_true ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_false ).

  CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
    EXPORTING
      iv_app_id   = 'BC'
*     iv_role_id  = '1'
      iv_draft    = lv_draft
    IMPORTING
      ev_trans_id = lv_trans.

  MOVE lv_trans TO wd_this->gv_trans.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->update " create
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.

  "Added by Abhi on 8/Oct/15 to save Multilevel BOM to Custom table.
  DATA lv_err TYPE boolean.
  wd_this->save_mlb_ztable( IMPORTING ev_error = lv_err ).
  "End

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).

  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
  DATA le_stpo_in    TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

  DATA lv_num        TYPE        string.
  DATA lv_num1       TYPE        string.

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
  le_stpo_in = ln_stpo_in->get_element( ).

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
*  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
  le_stpu = ln_stpu->get_element( ).

*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).
*
*  DELETE ADJACENT DUPLICATES FROM lt_stpu.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).


  lv_lt_stpu = lo_interfacecontroller->stpu(
  ).

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.


  DATA le_item_text TYPE REF TO if_wd_context_element.
  DATA ln_item_text TYPE REF TO if_wd_context_node.
  DATA ls_item_text TYPE        wd_this->element_item_text.

  ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
  le_item_text = ln_item_text->get_element( ).

  le_item_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_item_text ).


  DATA lv_count TYPE i.

  LOOP AT lt_stpo INTO ls_stpo.

    IF ls_stpo-idnrk IS NOT INITIAL
     OR ls_stpo-doknr IS NOT INITIAL
     OR ls_stpo-postp = 'T'
     OR ls_stpo-postp = 'K'.

      lv_count = lv_count + 1. " Added by gokul

      IF ls_item_text IS NOT INITIAL.

        MOVE ls_item_text-item TO ls_stpo-item_text.

      ENDIF.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).

      IF ls_stpo_in-dokar IS NOT INITIAL." OR ls_stpo-roms1 IS NOT INITIAL.

        MOVE ls_stpo_in-dokar TO ls_stpo-dokar.
        MOVE ls_stpo_in-doknr TO ls_stpo-doknr.
        MOVE ls_stpo_in-doktl TO ls_stpo-doktl.
        MOVE ls_stpo_in-dokvr TO ls_stpo-dokvr.

      ENDIF.


*      call function 'NUMBER_GET_NEXT'
*        exporting
*          nr_range_nr             = '01'
*          object                  = '/INOWITS/N'
*        importing
*          number                  = lv_num
*        exceptions
*          interval_not_found      = 1
*          number_range_not_intern = 2
*          object_not_found        = 3
*          quantity_is_0           = 4
*          quantity_is_not_1       = 5
*          interval_overflow       = 6
*          buffer_overflow         = 7
*          others                  = 8.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.

*      ls_stpo_st-stlnr = ls_stpo-postp.

      ls_stpo_st-stlkn = ls_stpo-posnr.

*      move lv_num to ls_stpo_st-stlkn.

      ls_stpo_st-transid = lv_trans.
      ls_stpo_st-sl_no   = lv_count. " Added by gokul

      LOOP AT lt_stpu INTO ls_stpu_st
                      WHERE stlkn EQ ls_stpo-itmid.

*        FROM sy-tabix." WHERE item = ls_stpo-posnr.

*        MOVE ls_stpo-posnr TO ls_stpu-item.

        IF ls_stpu_st-upmng IS NOT INITIAL.

*          CALL FUNCTION 'NUMBER_GET_NEXT'
*            EXPORTING
*              nr_range_nr             = '01'
*              object                  = '/INOWITS/N'
**             QUANTITY                = '1'
**             SUBOBJECT               = ' '
**             TOYEAR                  = '0000'
**             IGNORE_BUFFER           = ' '
*            IMPORTING
*              number                  = lv_num1
**             QUANTITY                =
**             RETURNCODE              =
*            EXCEPTIONS
*              interval_not_found      = 1
*              number_range_not_intern = 2
*              object_not_found        = 3
*              quantity_is_0           = 4
*              quantity_is_not_1       = 5
*              interval_overflow       = 6
*              buffer_overflow         = 7
*              OTHERS                  = 8.
*          IF sy-subrc <> 0.
** Implement suitable error handling here
*          ENDIF.

*          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.

          ls_stpu_st-transid = lv_trans.

*          MOVE lv_num1 TO ls_stpu_st-stlkn.

          ls_stpu_st-sitem = sy-tabix.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
            EXPORTING
              input  = ls_stpu_st-sitem
            IMPORTING
              output = ls_stpu_st-sitem.


*          IF sy-tabix = 1.
*
*            MOVE '0001' TO ls_stpu_st-sitem.
*
*          ELSEIF sy-tabix = 2.
*
*            MOVE '0002' TO ls_stpu_st-sitem.
*
*          ELSEIF sy-tabix = 3.
*
*            MOVE '0003' TO ls_stpu_st-sitem.
*
*          ENDIF.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->update " create
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.

        ENDIF.


*        IF ls_stpu_st-item = ls_stpo_st-posnr.
*
*          MOVE 'X' TO ls_stpo_st-upskz.
*
*        ENDIF.

      ENDLOOP.


*      IF ls_stpu_st-item = ls_stpo_st-posnr.
*
*        MOVE 'X' TO ls_stpo_st-upskz.
*
*      ENDIF.

      CREATE OBJECT lo_stpo.

      CALL METHOD lo_stpo->update  " create
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo_st TO ls_stpo_in.
      APPEND ls_stpo_in TO lt_stpo_in.

    ENDIF.

  ENDLOOP.


*  ln_stpo_in->bind_table( lt_stpo_in ).
*
*  DATA ln_stpu      TYPE REF TO if_wd_context_node.
*  DATA le_stpu      TYPE REF TO if_wd_context_element.
*  DATA ls_stpu      TYPE        wd_this->element_stpu.
*  DATA lt_stpu      TYPE        wd_this->elements_stpu.
*
*  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
*  le_stpu = ln_stpu->get_element( ).
*
*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).
*
*  LOOP AT lt_stpu INTO ls_stpu.
*
*    IF ls_stpu-upmng IS NOT INITIAL.
*
*      CALL FUNCTION 'NUMBER_GET_NEXT'
*        EXPORTING
*          nr_range_nr             = '01'
*          object                  = '/INOWITS/N'
**         QUANTITY                = '1'
**         SUBOBJECT               = ' '
**         TOYEAR                  = '0000'
**         IGNORE_BUFFER           = ' '
*        IMPORTING
*          number                  = lv_num1
**         QUANTITY                =
**         RETURNCODE              =
*        EXCEPTIONS
*          interval_not_found      = 1
*          number_range_not_intern = 2
*          object_not_found        = 3
*          quantity_is_0           = 4
*          quantity_is_not_1       = 5
*          interval_overflow       = 6
*          buffer_overflow         = 7
*          OTHERS                  = 8.
*      IF sy-subrc <> 0.
** Implement suitable error handling here
*      ENDIF.
*
*      MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
*      ls_stpu_st-transid = lv_trans.
*      MOVE lv_num1 TO ls_stpu_st-stlkn.
*
*      CREATE OBJECT lo_stpu.
*
*      CALL METHOD lo_stpu->create
*        EXPORTING
*          i_stpu   = ls_stpu_st
*        IMPORTING
*          e_return = ls_stpu_ret.
*
*    ENDIF.
*
*  ENDLOOP.

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  ln_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  DATA ln_bom_text  TYPE REF TO if_wd_context_node.
  DATA le_bom_text  TYPE REF TO if_wd_context_element.
  DATA ls_bom_text  TYPE        wd_this->element_bomtext.

  ln_bom_text = wd_context->get_child_node( name = wd_this->wdctx_bomtext ).
  le_bom_text = ln_bom_text->get_element( ).

  le_bom_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_bom_text ).

  MOVE ls_bom_text-bom_text TO ls_stko-bom_ltext.
  MOVE ls_bom_text-alter_text TO ls_stko-bom_altext.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->update " create
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.

  DATA ln_drad      TYPE REF TO if_wd_context_node.
  DATA le_drad      TYPE REF TO if_wd_context_element.
  DATA ls_drad      TYPE        wd_this->element_drad.
  DATA lt_drad      TYPE        wd_this->elements_drad.

  ln_drad = wd_context->get_child_node( name = 'DRAD' ).
  le_drad = ln_drad->get_element( ).

  IF le_drad IS NOT INITIAL.

    le_drad->get_static_attributes(
      IMPORTING
        static_attributes = ls_drad ).

    MOVE-CORRESPONDING ls_drad TO ls_drad_st.
    ls_drad_st-transid = lv_trans.

    CREATE OBJECT lo_drad.

    CALL METHOD lo_drad->update " create
      EXPORTING
        i_drad   = ls_drad_st
      IMPORTING
        e_return = ls_drad_ret.

  ENDIF.

ENDMETHOD.

METHOD submit_chg .

  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.
  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_drad_ret TYPE bapiret2.

  DATA lo_stko     TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo     TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu     TYPE REF TO /inowits/mb_cl_stpu_crud.
  DATA lo_mast     TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_drad     TYPE REF TO /inowits/mb_cl_drad_crud.

  DATA ls_stko_st  TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st  TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st  TYPE /inowits/mb_stpu_st.
  DATA ls_mast_st  TYPE /inowits/mb_mast_st.
  DATA ls_drad_st  TYPE /inowits/mb_drad_st.

  DATA lv_trans    TYPE /inowits/transid.
  DATA lv_draft    TYPE i.

  DATA ln_visible  TYPE REF TO if_wd_context_node.

  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_true ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_false ).

  CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
    EXPORTING
      iv_app_id   = 'BX'
*     iv_role_id  = '1'
      iv_draft    = lv_draft
    IMPORTING
      ev_trans_id = lv_trans.

  MOVE lv_trans TO wd_this->gv_trans.

  DATA ln_mast      TYPE REF TO if_wd_context_node.
  DATA le_mast      TYPE REF TO if_wd_context_element.
  DATA ls_mast      TYPE        wd_this->element_mast.
  DATA lt_mast      TYPE        wd_this->elements_mast.

  ln_mast = wd_context->get_child_node( name = 'MAST' ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  MOVE-CORRESPONDING ls_mast TO ls_mast_st.
  ls_mast_st-transid = lv_trans.

  CREATE OBJECT lo_mast.

  CALL METHOD lo_mast->create
    EXPORTING
      i_mast   = ls_mast_st
    IMPORTING
      e_return = ls_mast_ret.


  DATA lo_nd_plants TYPE REF TO if_wd_context_node.
  DATA lt_plants TYPE wd_this->elements_plants.
  DATA ls_plants TYPE wd_this->element_plants.

  DATA lt_bom_pnt TYPE TABLE OF /inowits/bom_pnt.
  DATA ls_bom_pnt TYPE  /inowits/bom_pnt.

  lo_nd_plants = wd_context->get_child_node( name = wd_this->wdctx_plants ).
  lo_nd_plants->get_static_attributes_table( IMPORTING table = lt_plants ).

  LOOP AT lt_plants INTO ls_plants.

    MOVE lv_trans TO ls_bom_pnt-transid.
    MOVE ls_plants-werks TO ls_bom_pnt-werks.
    MOVE ls_plants-wtext TO ls_bom_pnt-wtext.
    MOVE ls_plants-flag  TO ls_bom_pnt-flag.
    APPEND ls_bom_pnt TO lt_bom_pnt.
    CLEAR ls_plants.
    CLEAR ls_bom_pnt.

  ENDLOOP.
  IF lt_bom_pnt IS NOT INITIAL.
    MODIFY /inowits/bom_pnt FROM TABLE lt_bom_pnt.
  ENDIF.

  DATA lv_err TYPE boolean.
*

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo      TYPE REF TO if_wd_context_element.
  DATA ls_stpo      TYPE        wd_this->element_stpo.
  DATA lt_stpo      TYPE        wd_this->elements_stpo.

  ln_stpo = wd_context->get_child_node( name = 'STPO' ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  wd_this->save_mlb_ztable( IMPORTING ev_error = lv_err ).  "added by vishali

  DATA ln_stpo_in    TYPE REF TO if_wd_context_node.
  DATA le_stpo_in    TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in    TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in    TYPE        wd_this->elements_stpo_in.

  DATA lv_num        TYPE        string.
  DATA lv_num1       TYPE        string.

  ln_stpo_in = wd_context->get_child_node( name = 'STPO_IN' ).
  le_stpo_in = ln_stpo_in->get_element( ).

  DATA ln_stpu      TYPE REF TO if_wd_context_node.
  DATA le_stpu      TYPE REF TO if_wd_context_element.
  DATA ls_stpu      TYPE        wd_this->element_stpu.
  DATA lt_stpu      TYPE        wd_this->elements_stpu.

  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
  le_stpu = ln_stpu->get_element( ).

  ln_stpu->get_static_attributes_table(
    IMPORTING
      table = lt_stpu ).

  DELETE ADJACENT DUPLICATES FROM lt_stpu.

  DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
  lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

  DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.
  lv_lt_stpu = lo_interfacecontroller->stpu(
  ).

  IF lv_lt_stpu IS NOT INITIAL.
    MOVE lv_lt_stpu[] TO lt_stpu[].
  ENDIF.


  DATA le_item_text TYPE REF TO if_wd_context_element.
  DATA ln_item_text TYPE REF TO if_wd_context_node.
  DATA ls_item_text TYPE        wd_this->element_item_text.

  ln_item_text = wd_context->get_child_node( name = wd_this->wdctx_item_text ).
  le_item_text = ln_item_text->get_element( ).

  le_item_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_item_text ).

  DATA lv_count TYPE i.
  CLEAR lv_count.

  DELETE FROM /inowits/mb_stpo WHERE transid EQ lv_trans.   "added by vishali

  LOOP AT lt_stpo INTO ls_stpo.

    IF ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T'
    OR ls_stpo-postp = 'K'.

      IF ls_item_text IS NOT INITIAL.

        MOVE ls_item_text-item TO ls_stpo-item_text.

      ENDIF.

      le_stpo_in->get_static_attributes(
        IMPORTING
          static_attributes = ls_stpo_in ).



      IF ls_stpo_in-dokar IS NOT INITIAL." OR ls_stpo-roms1 IS NOT INITIAL.

        MOVE ls_stpo_in-dokar TO ls_stpo-dokar.
        MOVE ls_stpo_in-doknr TO ls_stpo-doknr.
        MOVE ls_stpo_in-doktl TO ls_stpo-doktl.
        MOVE ls_stpo_in-dokvr TO ls_stpo-dokvr.

      ENDIF.


      CALL FUNCTION 'NUMBER_GET_NEXT'
        EXPORTING
          nr_range_nr             = '01'
          object                  = '/INOWITS/N'
*         QUANTITY                = '1'
*         SUBOBJECT               = ' '
*         TOYEAR                  = '0000'
*         IGNORE_BUFFER           = ' '
        IMPORTING
          number                  = lv_num
*         QUANTITY                =
*         RETURNCODE              =
        EXCEPTIONS
          interval_not_found      = 1
          number_range_not_intern = 2
          object_not_found        = 3
          quantity_is_0           = 4
          quantity_is_not_1       = 5
          interval_overflow       = 6
          buffer_overflow         = 7
          OTHERS                  = 8.
      IF sy-subrc <> 0.
* Implement suitable error handling here
      ENDIF.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.
      MOVE lv_num TO ls_stpo_st-stlkn.
      ls_stpo_st-transid = lv_trans.



      LOOP AT lt_stpu INTO ls_stpu FROM sy-tabix." WHERE item = ls_stpo-posnr.

        MOVE ls_stpo-posnr TO ls_stpu-item.

        IF ls_stpu-upmng IS NOT INITIAL.

*          CALL FUNCTION 'NUMBER_GET_NEXT'
*            EXPORTING
*              nr_range_nr             = '01'
*              object                  = '/INOWITS/N'
**             QUANTITY                = '1'
**             SUBOBJECT               = ' '
**             TOYEAR                  = '0000'
**             IGNORE_BUFFER           = ' '
*            IMPORTING
*              number                  = lv_num1
**             QUANTITY                =
**             RETURNCODE              =
*            EXCEPTIONS
*              interval_not_found      = 1
*              number_range_not_intern = 2
*              object_not_found        = 3
*              quantity_is_0           = 4
*              quantity_is_not_1       = 5
*              interval_overflow       = 6
*              buffer_overflow         = 7
*              OTHERS                  = 8.
*          IF sy-subrc <> 0.
** Implement suitable error handling here
*          ENDIF.

          MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
          ls_stpu_st-transid = lv_trans.
*          MOVE lv_num1 TO ls_stpu_st-stlkn.

          IF sy-tabix = 1.

            MOVE '0001' TO ls_stpu_st-sitem.

          ELSEIF sy-tabix = 2.

            MOVE '0002' TO ls_stpu_st-sitem.

          ELSEIF sy-tabix = 3.

            MOVE '0003' TO ls_stpu_st-sitem.

          ENDIF.

          CREATE OBJECT lo_stpu.

          CALL METHOD lo_stpu->create
            EXPORTING
              i_stpu   = ls_stpu_st
            IMPORTING
              e_return = ls_stpu_ret.

        ENDIF.


        IF ls_stpu_st-item = ls_stpo_st-posnr.

          MOVE 'X' TO ls_stpo_st-upskz.

        ENDIF.

      ENDLOOP.


      IF ls_stpu_st-item = ls_stpo_st-posnr.

        MOVE 'X' TO ls_stpo_st-upskz.

      ENDIF.

      CREATE OBJECT lo_stpo.

      lv_count =  lv_count + 1.   "added by vishali
      MOVE lv_count TO ls_stpo_st-sl_no.   "added by vishali

      CALL METHOD lo_stpo->create
        EXPORTING
          i_stpo   = ls_stpo_st
        IMPORTING
          e_return = ls_stpo_ret.

      MOVE-CORRESPONDING ls_stpo TO ls_stpo_in.
      APPEND ls_stpo_in TO lt_stpo_in.


    ENDIF.

  ENDLOOP.

*  ln_stpo_in->bind_table( lt_stpo_in ).
*
*  DATA ln_stpu      TYPE REF TO if_wd_context_node.
*  DATA le_stpu      TYPE REF TO if_wd_context_element.
*  DATA ls_stpu      TYPE        wd_this->element_stpu.
*  DATA lt_stpu      TYPE        wd_this->elements_stpu.
*
*  ln_stpu = wd_context->get_child_node( name = 'STPU' ).
*  le_stpu = ln_stpu->get_element( ).
*
*  ln_stpu->get_static_attributes_table(
*    IMPORTING
*      table = lt_stpu ).
*
*  LOOP AT lt_stpu INTO ls_stpu.
*
*    IF ls_stpu-upmng IS NOT INITIAL.
*
*      CALL FUNCTION 'NUMBER_GET_NEXT'
*        EXPORTING
*          nr_range_nr             = '01'
*          object                  = '/INOWITS/N'
**         QUANTITY                = '1'
**         SUBOBJECT               = ' '
**         TOYEAR                  = '0000'
**         IGNORE_BUFFER           = ' '
*        IMPORTING
*          number                  = lv_num1
**         QUANTITY                =
**         RETURNCODE              =
*        EXCEPTIONS
*          interval_not_found      = 1
*          number_range_not_intern = 2
*          object_not_found        = 3
*          quantity_is_0           = 4
*          quantity_is_not_1       = 5
*          interval_overflow       = 6
*          buffer_overflow         = 7
*          OTHERS                  = 8.
*      IF sy-subrc <> 0.
** Implement suitable error handling here
*      ENDIF.
*
*      MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
*      ls_stpu_st-transid = lv_trans.
*      MOVE lv_num1 TO ls_stpu_st-stlkn.
*
*      CREATE OBJECT lo_stpu.
*
*      CALL METHOD lo_stpu->create
*        EXPORTING
*          i_stpu   = ls_stpu_st
*        IMPORTING
*          e_return = ls_stpu_ret.
*
*    ENDIF.
*
*  ENDLOOP.

  DATA ln_stko      TYPE REF TO if_wd_context_node.
  DATA le_stko      TYPE REF TO if_wd_context_element.
  DATA ls_stko      TYPE        wd_this->element_stko.
  DATA lt_stko      TYPE        wd_this->elements_stko.

  ln_stko = wd_context->get_child_node( name = 'STKO' ).
  le_stko = ln_stko->get_element( ).

  ln_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  DATA ln_bom_text  TYPE REF TO if_wd_context_node.
  DATA le_bom_text  TYPE REF TO if_wd_context_element.
  DATA ls_bom_text  TYPE        wd_this->element_bomtext.

  ln_bom_text = wd_context->get_child_node( name = wd_this->wdctx_bomtext ).
  le_bom_text = ln_bom_text->get_element( ).

  le_bom_text->get_static_attributes(
    IMPORTING
      static_attributes = ls_bom_text ).

  MOVE ls_bom_text-bom_text TO ls_stko-bom_ltext.
  MOVE ls_bom_text-alter_text TO ls_stko-bom_altext.

  MOVE-CORRESPONDING ls_stko TO ls_stko_st.
  ls_stko_st-transid = lv_trans.

  CREATE OBJECT lo_stko.

  CALL METHOD lo_stko->create
    EXPORTING
      i_stko   = ls_stko_st
    IMPORTING
      e_return = ls_stko_ret.

  DATA ln_drad      TYPE REF TO if_wd_context_node.
  DATA le_drad      TYPE REF TO if_wd_context_element.
  DATA ls_drad      TYPE        wd_this->element_drad.
  DATA lt_drad      TYPE        wd_this->elements_drad.

  ln_drad = wd_context->get_child_node( name = 'DRAD' ).
  le_drad = ln_drad->get_element( ).

  IF le_drad IS NOT INITIAL.

    le_drad->get_static_attributes(
      IMPORTING
        static_attributes = ls_drad ).

    MOVE-CORRESPONDING ls_drad TO ls_drad_st.
    ls_drad_st-transid = lv_trans.

    CREATE OBJECT lo_drad.

    CALL METHOD lo_drad->create
      EXPORTING
        i_drad   = ls_drad_st
      IMPORTING
        e_return = ls_drad_ret.

  ENDIF.

ENDMETHOD.

METHOD submit_mass_chg .

  FIELD-SYMBOLS: <fs_data>  TYPE table.

  DATA lo_nd_key_data TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data TYPE REF TO if_wd_context_element.
  DATA ls_key_data TYPE wd_this->element_key_data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).
  IF lo_el_key_data IS NOT INITIAL.
    lo_el_key_data->get_static_attributes(
      IMPORTING
        static_attributes = ls_key_data ).

  ENDIF.

  DATA lo_api_controller  TYPE REF TO if_wd_controller.
  DATA lo_message_manager TYPE REF TO if_wd_message_manager.

  DATA lo_nd_tabstrip1 TYPE REF TO if_wd_context_node.
  DATA lo_el_tabstrip1 TYPE REF TO if_wd_context_element.
  DATA ls_tabstrip1    TYPE wd_this->element_tabstrip1.
  DATA lv_tabname      TYPE char10.
  DATA lv_transid      TYPE /inowits/transid.
  DATA lv_transid_cmn           TYPE              /inowits/transid.
  DATA lv_app_id                TYPE              /inowits/m_trans-app_id.
*  DATA lv_trans TYPE char10.

  DATA lv_werks_c    TYPE string. "werks_d.
  DATA lv_werks    TYPE /inowits/wf_gen_type. "werks_d.
  DATA lv_stlan    TYPE /inowits/wf_gen_field.

  CONSTANTS c_x    TYPE c VALUE 'X'.

  DATA ls_level_def TYPE          /inowits/wf_def.
  DATA lt_level_def TYPE TABLE OF /inowits/wf_def.

  DATA lt_container TYPE TABLE OF swr_cont.
  DATA ls_container TYPE          swr_cont.

  DATA lv_level     TYPE          /inowits/wf_level.

  DATA lt_message  TYPE           /inowits/wf_msg_tt.
  DATA ls_message  LIKE LINE OF   lt_message.

  DATA lt_msg      TYPE           /inowits/wf_msg_tt.
  DATA ls_msg      LIKE LINE OF   lt_msg.

  DATA lv_nxt_lvl  TYPE c LENGTH 1.
  DATA lv_wi_id    TYPE swr_struct-workitemid.

  DATA lv_next_lvl              TYPE char1.
  DATA lv_init_mail             TYPE string.
  DATA lt_mail_id               TYPE /inowits/m_mail_id_tt.
  DATA ls_mail_id               LIKE LINE OF lt_mail_id.

  DATA lv_text     TYPE string.
  DATA lv_msg      TYPE string.
  DATA lv_sno      TYPE i.

  DATA lt_mail          TYPE /inowits/m_mail_id_tt.
  DATA ls_mail         LIKE LINE OF lt_mail.

  DATA cl_mdm_mass        TYPE REF TO /inowits/mass_cng.

  DATA lt_mmx TYPE TABLE OF /inowits/mdm_mmx.
  DATA ls_mmx TYPE          /inowits/mdm_mmx.

  DATA comp_tab       TYPE         cl_abap_structdescr=>component_table.
  DATA comp_wa        LIKE LINE OF comp_tab.

  DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
  DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type

  DATA ls_receivers             TYPE /inowits/p_alert_agent.
  DATA lt_receivers             TYPE TABLE OF /inowits/p_alert_agent.
  DATA lt_keyvalues             TYPE TABLE OF /inowits/p_key_values.
  DATA ls_keyvalues             TYPE /inowits/p_key_values.
  DATA lv_trans_c               TYPE /inowits/transid.
  DATA lv_trans_mail            TYPE /inowits/transid.

  DATA lv_body                  TYPE char250.
  DATA lv_subject               TYPE string.

  DATA lt_names                   TYPE              wdr_context_attr_info_map.
  DATA ls_names                   LIKE LINE OF      lt_names.
  DATA lo_item                    TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.


  wd_this->get_node_info(
         EXPORTING
             io_node_name =   'MASS_ITEM'
         IMPORTING
             eo_node      =      lo_item
             ).

  wd_this->get_data(
    EXPORTING
      io_node  =   lo_item
                                        lv_lead  =   'X'
    IMPORTING
      eo_data  =   lo_item_data
  ).

  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.

  IF lo_item IS NOT INITIAL.

    ln_nodeinfo = lo_item->get_node_info( ).

    CALL METHOD ln_nodeinfo->get_attributes
      RECEIVING
        attributes = lt_names.

  ENDIF.

  ASSIGN lo_item_data->* TO <fs_data>.

  DATA lv_query TYPE string.

  MOVE 'select IS INITIAL' TO lv_query.

  IF <fs_data> IS ASSIGNED.

    DELETE <fs_data> WHERE (lv_query).

  ENDIF.

  CLEAR lv_query.
  CONCATENATE 'VBKZ eq ' '''' 'D' '''' INTO lv_query RESPECTING BLANKS.

  IF wd_this->tabname EQ 'STPO'.

    IF <fs_data> IS ASSIGNED.

      DELETE <fs_data> WHERE (lv_query).

    ENDIF.

  ENDIF.

  lo_nd_tabstrip1 = wd_context->get_child_node( name = wd_this->wdctx_tabstrip1 ).
  lo_el_tabstrip1 = lo_nd_tabstrip1->get_element( ).

  CREATE OBJECT cl_mdm_mass. " Create reference to class

  IF lo_el_tabstrip1 IS NOT INITIAL.

    lo_el_tabstrip1->get_static_attributes(
      IMPORTING
        static_attributes = ls_tabstrip1 ).

    lv_tabname = ls_tabstrip1-tables.

  ELSE.
    lv_tabname = wd_this->tabname.
  ENDIF.


  DATA lv_appid TYPE /inowits/mdm_app_id VALUE 'MBX'.

  MOVE ls_key_data-werks TO lv_werks.   " Plant
  MOVE ls_key_data-werks TO lv_werks_c.
  MOVE ls_key_data-stlan TO lv_stlan.  "usage

  DATA lv_trans_id TYPE /inowits/transid.

  MOVE wd_this->gv_trans TO lv_transid.

  IF ls_tabstrip1-tables IS INITIAL.
    ls_tabstrip1-tables =  wd_this->tabname.
  ENDIF.

  IF lv_transid IS NOT INITIAL.

    cl_mdm_mass->create_data(
      EXPORTING
        iv_app_typ = lv_appid
        it_tab_det = <fs_data>
        iv_tabname = lv_tabname
        lv_trans = lv_transid
        it_stpo_del = wd_this->gt_mbx_del
      IMPORTING
        ev_transid = lv_transid  ).


  ELSE.

    cl_mdm_mass->create_data(
      EXPORTING
        iv_app_typ = lv_appid
        it_tab_det = <fs_data>
        iv_tabname = lv_tabname
         it_stpo_del = wd_this->gt_mbx_del
      IMPORTING
        ev_transid = lv_transid  ).

  ENDIF.


  COMMIT WORK.

  DATA lv_tab TYPE char40.

  CONCATENATE '/INOWITS/MB_' ls_tabstrip1-tables INTO lv_tab.

  lv_sno  = 1.

  LOOP AT lt_names INTO ls_names.

    lv_sno = lv_sno + 1.
    ls_mmx-app_id = 'MBX'.
    ls_mmx-sno    = lv_sno.
    ls_mmx-transid = lv_transid.
    ls_mmx-fieldname = ls_names-name.
    ls_mmx-rollname  = ls_names-type_name.
    ls_mmx-tab_name  = ls_tabstrip1-tables.
    ls_mmx-ztab_name = lv_tab.

    APPEND ls_mmx TO lt_mmx.
    CLEAR ls_mmx.
  ENDLOOP.

  MODIFY /inowits/mdm_mmx FROM TABLE lt_mmx.

  lv_trans_id = lv_transid.
  wd_this->gv_trans = lv_transid.

  SHIFT lv_trans_id LEFT DELETING LEADING '0'.

  IF wd_this->gv_wid IS INITIAL.

    CONCATENATE 'Mass BOM change Req. from'
                sy-uname
                'plant'
                lv_werks
                'has raised with ref. to trans ID'
                lv_trans_id
                'is waiting for review'
           INTO lv_text SEPARATED BY space.

    CALL METHOD /inowits/cl_wf=>start
      EXPORTING
        iv_app_id    = 'MBX'
        iv_gen_type  = lv_werks
        iv_gen_field = lv_stlan
        iv_simulate  = 'X'
      IMPORTING
        et_message   = lt_message.

    READ TABLE lt_message INTO ls_message WITH KEY msg_type = 'E'.

    IF sy-subrc EQ 0.

      CALL METHOD lo_message_manager->report_error_message
        EXPORTING
          message_text = ls_message-line.

      lv_error = 'X'.

      EXIT.

    ELSE.

      CALL METHOD /inowits/cl_wf=>start
        EXPORTING
          iv_app_id            = 'MBX'
          iv_gen_type          = lv_werks
          iv_gen_field         = lv_stlan
          iv_trans_id          = lv_trans_id
          iv_workitem_text     = lv_text
        IMPORTING
          ev_is_next_lvl       = lv_nxt_lvl
          ev_workitem_id       = lv_wi_id
          et_message           = lt_message
          ev_initiator_mail_id = lv_init_mail
          et_mail_id           = lt_mail.


      LOOP AT lt_message INTO ls_message WHERE msg_type = 'E'.

        CALL METHOD lo_message_manager->report_error_message
          EXPORTING
            message_text = ls_message-line.

        lv_error = 'X'.
      ENDLOOP.
    ENDIF.

  ELSE.

    IF wd_this->gv_c_level = 'I'.
      CONCATENATE 'Mass BOM change Req. from'
                      sy-uname
                      'plant'
                      lv_werks
                      'has raised with ref. to trans ID'
                      lv_trans_id
                      'is waiting for review'
                 INTO lv_text SEPARATED BY space.
    ELSEIF wd_this->gv_c_level = 'R'.
      CONCATENATE 'Mass BOM change Req. from'
                  sy-uname
                  'plant'
                  lv_werks
                  'has reviewed with ref. to trans ID'
                  lv_trans_id
                  'is waiting for approval'
             INTO lv_text SEPARATED BY space.
    ENDIF.

    CALL METHOD /inowits/cl_wf=>complete
      EXPORTING
        iv_workitem_id       = wd_this->gv_wid
        iv_workitem_text     = lv_text
      IMPORTING
        et_message           = lt_message
        ev_is_next_lvl       = lv_nxt_lvl
        ev_initiator_mail_id = lv_init_mail
        et_mail_id           = lt_mail.

    READ TABLE lt_message INTO ls_message WITH KEY msg_type ='E'.

  ENDIF.
  IF lv_error IS INITIAL.

    DATA lv_trans TYPE string.

    lv_trans = lv_transid.

    wd_this->create_comm( lv_transid = lv_trans ).
    wd_this->attach( lv_transid = lv_trans ).

  ENDIF.


* Alert Template


  lv_trans_mail = lv_transid.

  SHIFT lv_trans_mail LEFT DELETING LEADING '0'.

  CONCATENATE 'Mass BOM change req. ref. to trans id'
               lv_trans_mail INTO lv_subject SEPARATED BY space.

  IF  wd_this->gv_c_level EQ 'I'.

    LOOP AT lt_mail INTO ls_mail.
      ls_receivers-reciever = ls_mail.
      APPEND ls_receivers TO lt_receivers.
    ENDLOOP.

    CONCATENATE 'Mass BOM change request has been raised from' sy-uname
                'with trans id' lv_trans_mail
                INTO lv_body SEPARATED BY space.

    ls_keyvalues-object_key   = 'LV_BODY'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.

    CONCATENATE 'and it is waiting at reviewer process' ''
                INTO lv_body SEPARATED BY space.

    ls_keyvalues-object_key   = 'LV_BODY1'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.


    ls_keyvalues-object_key   = 'LV_SUBJECT'.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    wd_this->create_alert(
    lt_key_values =  lt_keyvalues               " table
    lt_receivers  =  lt_receivers
    lv_template   =  '/INOWITS/MDM_MASS' ).


  ELSEIF wd_this->gv_c_level EQ 'R'.

    ls_mail = lv_init_mail.

    IF ls_mail IS NOT INITIAL.

      ls_receivers-reciever = ls_mail.
      APPEND ls_receivers TO lt_receivers.

    ENDIF.
    LOOP AT lt_mail INTO ls_mail.
      ls_receivers-reciever = ls_mail.
      APPEND ls_receivers TO lt_receivers.
    ENDLOOP.

    CONCATENATE 'Mass BOM change request has been reviewed by' sy-uname
                ' with trans id' lv_trans_mail INTO lv_body SEPARATED BY space.

    ls_keyvalues-object_key   = 'LV_BODY'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.

    CONCATENATE 'and it is waiting for approval' '' INTO lv_body SEPARATED BY space.

    ls_keyvalues-object_key   = 'LV_BODY1'.
    ls_keyvalues-object_value = lv_body.
    APPEND ls_keyvalues TO lt_keyvalues.

    ls_keyvalues-object_key   = 'LV_SUBJECT'.
    ls_keyvalues-object_value = lv_subject.
    APPEND ls_keyvalues TO lt_keyvalues.

    wd_this->create_alert(
    lt_key_values =  lt_keyvalues               " table
    lt_receivers  =  lt_receivers
    lv_template   =  '/INOWITS/MDM_MASS'
     ).

    CLEAR: lt_receivers, lt_keyvalues, lv_body.

  ENDIF.
ENDMETHOD.

METHOD update .

  DATA ln_mast TYPE REF TO if_wd_context_node.
  DATA le_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE        wd_this->element_mast.
  DATA lt_mast TYPE        wd_this->elements_mast.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA ln_stpu TYPE REF TO if_wd_context_node.
  DATA le_stpu TYPE REF TO if_wd_context_element.
  DATA ls_stpu TYPE        wd_this->element_stpu.
  DATA lt_stpu TYPE        wd_this->elements_stpu.

  DATA ln_stpo_in TYPE REF TO if_wd_context_node.
  DATA le_stpo_in TYPE REF TO if_wd_context_element.
  DATA ls_stpo_in TYPE        wd_this->element_stpo_in.
  DATA lt_stpo_in TYPE        wd_this->elements_stpo_in.

  DATA ln_stko TYPE REF TO if_wd_context_node.
  DATA le_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE        wd_this->element_stko.
  DATA lt_stko TYPE        wd_this->elements_stko.

  DATA lv_trans TYPE       /inowits/transid.
  DATA lv_num   TYPE        string.


  DATA ls_mast_ret TYPE bapiret2.
  DATA ls_stko_ret TYPE bapiret2.
  DATA ls_stpo_ret TYPE bapiret2.
  DATA ls_stpo_in_ret TYPE bapiret2.
  DATA ls_stpu_ret TYPE bapiret2.

  DATA lo_mast TYPE REF TO /inowits/mb_cl_mast_crud.
  DATA lo_stko TYPE REF TO /inowits/mb_cl_stko_crud.
  DATA lo_stpo TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpo_in TYPE REF TO /inowits/mb_cl_stpo_crud.
  DATA lo_stpu TYPE REF TO /inowits/mb_cl_stpu_crud.

  DATA ls_mast_st TYPE /inowits/mb_mast_st.
  DATA ls_stko_st TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st TYPE /inowits/mb_stpu_st.

  DATA lv_draft   TYPE i.

  DATA ls_mast_st1 TYPE /inowits/mb_mast_st.
  DATA ls_stko_st1 TYPE /inowits/mb_stko_st.
  DATA ls_stpo_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpo_in_st1 TYPE /inowits/mb_stpo_st.
  DATA ls_stpu_st1 TYPE /inowits/mb_stpu_st.

  DATA ln_visible  TYPE REF TO if_wd_context_node.

  DATA lv_gen_type TYPE /inowits/wf_gen_type.
  DATA lv_mat      TYPE string.
  DATA lv_usage    TYPE string.
  DATA lv_workitem_text_init    TYPE string.
  DATA lv_wf_txt    TYPE        string.

*  data lv_subject     type string.
*  data lv_msg         type string.
*  data lv_init_mail   type string.
*  data lt_mail_id     type /inowits/m_mail_id_tt.

  ln_visible  = wd_context->get_child_node( name = 'VISIBLE' ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_TC'
      value = abap_false ).

  ln_visible->set_attribute(
    EXPORTING
      name = 'VISI_COM_UWL'
      value = abap_true ).


*  ln_transaction = wd_context->get_child_node( name = 'TRANSACTION' ).
*  le_transaction = ln_transaction->get_element( ).
*
*  le_transaction->get_static_attributes(
*    IMPORTING
*      static_attributes = ls_transaction ).

*  IF ls_transaction-trans_id IS NOT INITIAL.
*    lv_trans = ls_transaction-trans_id.
*  ELSE.
  lv_trans = wd_this->gv_trans.
*  ENDIF.

  ln_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  le_mast = ln_mast->get_element( ).

  le_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  lv_gen_type = ls_mast-werks.
  lv_mat      = ls_mast-matnr.
  lv_usage    = ls_mast-stlan.


  IF iv_status EQ 'SUBMIT' OR
     iv_status EQ 'SENDBACK'. "Added by Abhi on 4/Nov/15.

    IF iv_process EQ 'CREATION'.

      "Added by Abhi on 8/Oct/15 to save Multilevel BOM to Custom table.
      DATA lv_err TYPE boolean.
      wd_this->save_mlb_ztable( IMPORTING ev_error = lv_err ).
      "End
    ENDIF.

    MOVE-CORRESPONDING ls_mast TO ls_mast_st.
    ls_mast_st-transid = lv_trans.

    CREATE OBJECT lo_mast.


    CALL METHOD lo_mast->update
      EXPORTING
        i_mast   = ls_mast_st
      IMPORTING
        e_return = ls_mast_ret.

    ln_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
    le_stko = ln_stko->get_element( ).

    le_stko->get_static_attributes(
      IMPORTING
        static_attributes = ls_stko ).

    MOVE-CORRESPONDING ls_stko TO ls_stko_st.
    ls_stko_st-transid = lv_trans.

    CREATE OBJECT lo_stko.


    CALL METHOD lo_stko->update
      EXPORTING
        i_stko   = ls_stko_st
      IMPORTING
        e_return = ls_stko_ret.


    ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
    le_stpo = ln_stpo->get_element( ).

    ln_stpo->get_static_attributes_table(
      IMPORTING
        table = lt_stpo ).

    ln_stpo_in = wd_context->get_child_node( name = wd_this->wdctx_stpo_in ).
    le_stpo_in = ln_stpo_in->get_element( ).

    CLEAR: ls_stpo, ls_stpo_st.

    DATA lv_count TYPE i.

    DELETE FROM /inowits/mb_stpo WHERE transid = lv_trans. " Added by gokul
    COMMIT WORK.

    LOOP AT lt_stpo INTO ls_stpo.

      IF ls_stpo-idnrk IS NOT INITIAL OR
         ls_stpo-doknr IS NOT INITIAL OR
         ls_stpo-postp = 'T' OR
         ls_stpo-postp = 'K'.

        lv_count = lv_count + 1. " Added by gokul

        CLEAR : ls_stpo_st,ls_stpo_in.

        MOVE-CORRESPONDING ls_stpo TO ls_stpo_st.

        ls_stpo_st-stlnr = ls_stpo-postp.
        ls_stpo_st-stlkn = ls_stpo-posnr.
        ls_stpo_st-transid = lv_trans.
        ls_stpo_st-sl_no   = lv_count.

        CREATE OBJECT lo_stpo.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
          EXPORTING
            input  = ls_stpo_st-idnrk
          IMPORTING
            output = ls_stpo_st-idnrk.

        CALL METHOD lo_stpo->update
          EXPORTING
            i_stpo   = ls_stpo_st
          IMPORTING
            e_return = ls_stpo_ret.

      ENDIF.

    ENDLOOP.

    ln_stpu = wd_context->get_child_node( name = wd_this->wdctx_stpu ).
    le_stpu = ln_stpu->get_element( ).

    ln_stpu->get_static_attributes_table(
      IMPORTING
        table = lt_stpu ).

    DATA lo_interfacecontroller TYPE REF TO /inowits/iwci_mb_create_ui .
    lo_interfacecontroller =   wd_this->wd_cpifc_create_ui( ).

    DATA lv_lt_stpu TYPE /inowits/mb_stpu_tt.

    lv_lt_stpu = lo_interfacecontroller->stpu( ).

    IF lv_lt_stpu IS NOT INITIAL.
      MOVE lv_lt_stpu[] TO lt_stpu[].
    ENDIF.

    LOOP AT lt_stpu INTO ls_stpu.

      IF ls_stpu-upmng IS NOT INITIAL.

        MOVE-CORRESPONDING ls_stpu TO ls_stpu_st.
        ls_stpu_st-transid = lv_trans.

        CREATE OBJECT lo_stpu.

        CALL METHOD lo_stpu->update
          EXPORTING
            i_stpu   = ls_stpu_st
          IMPORTING
            e_return = ls_stpu_ret.

      ENDIF.

    ENDLOOP.

  ENDIF.

  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
    EXPORTING
      input  = lv_mat
    IMPORTING
      output = lv_mat.

  SHIFT lv_trans LEFT DELETING LEADING '0'.

  IF iv_status EQ 'SUBMIT'.

    IF iv_process = 'CREATION'.

      CONCATENATE 'BOM Creation Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage'  lv_usage 'with reference to transcation ID' lv_trans
      'is waiting for Approval' INTO lv_workitem_text_init SEPARATED BY space.

      "Added on 24.11.2016
      CONCATENATE 'Bill of Material(transid' lv_trans ')'
      INTO ev_subject SEPARATED BY space.
      CONCATENATE 'Bill of Material(BOM) Creation Request has been reviewed. Transaction id- '
      lv_trans INTO ev_msg SEPARATED BY space.
      "Ends

    ELSEIF iv_process = 'CHANGE'.

      CONCATENATE 'BOM Change Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage'
      lv_usage 'with reference to transcation ID' lv_trans
            'is waiting for Approval' INTO lv_workitem_text_init SEPARATED BY space.

      "Added on 24.11.2016
      CONCATENATE 'Bill of Material(transid' lv_trans ')'
      INTO ev_subject SEPARATED BY space.
      CONCATENATE 'Bill of Material(BOM) Change Request has been reviewed. Transaction id- '
      lv_trans INTO ev_msg SEPARATED BY space.
      "Ends

    ENDIF.

    CALL METHOD /inowits/cl_wf=>complete
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
        iv_workitem_text     = lv_workitem_text_init
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.
    wd_this->gt_receivers = et_mail_id.  "added by vishali

  ELSEIF iv_status EQ 'SENDBACK'.

    IF iv_process = 'CHANGE'.

      CONCATENATE 'BOM Change Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage' lv_usage 'with Reference to Transcation ID' lv_trans 'has been Sentback.'  INTO lv_workitem_text_init  SEPARATED BY space.

      "Added on 24.11.2016
      CONCATENATE 'Bill of Material(transid' lv_trans ')'
      INTO ev_subject SEPARATED BY space.
      CONCATENATE 'Bill of Material(BOM) Change Request has been Sentback. Transaction id- '
      lv_trans INTO ev_msg SEPARATED BY space.
      "Ends

    ELSEIF iv_process = 'CREATION'.

      CONCATENATE 'BOM Creation Request for Material' lv_mat ',Plant' lv_gen_type 'and Usage' lv_usage 'with Reference to Transcation ID' lv_trans 'has been Sentback.'  INTO lv_workitem_text_init  SEPARATED BY space.

      "Added on 24.11.2016
      CONCATENATE 'Bill of Material(transid' lv_trans ')'
      INTO ev_subject SEPARATED BY space.
      CONCATENATE 'Bill of Material(BOM) Creation Request has been Sentback. Transaction id- '
      lv_trans INTO ev_msg SEPARATED BY space.
      "Ends
    ENDIF.

    CALL METHOD /inowits/cl_wf=>sendback
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
        iv_workitem_text     = lv_workitem_text_init
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.

    wd_this->gt_receivers = et_mail_id.  "added by vishali

  ELSEIF iv_status EQ 'REJECT'.

    "Added on 24.11.2016
    CONCATENATE 'Bill of Material(transid' lv_trans ')'
    INTO ev_subject SEPARATED BY space.
    CONCATENATE 'Bill of Material(BOM) Request has been Rejected. Transaction id- '
    lv_trans INTO ev_msg SEPARATED BY space.
    "Ends

    CALL METHOD /inowits/cl_wf=>reject
      EXPORTING
        iv_workitem_id       = wd_this->gv_workitem_id
      IMPORTING
        ev_initiator_mail_id = ev_init_mail
        et_mail_id           = et_mail_id.

    wd_this->gt_receivers = et_mail_id.  "added by vishali

  ENDIF.

ENDMETHOD.

METHOD validate_recursive .

  DATA lv_nfmat TYPE marc-nfmat.

  MOVE iv_idnrk TO lv_nfmat.

  CALL FUNCTION 'CS_RC_INIT'
    EXPORTING
      refresh_gt_mat = space.

  SELECT SINGLE matnr FROM mara
                      INTO @DATA(lv_matnr)
                      WHERE matnr = @lv_matnr_head.
  IF sy-subrc IS INITIAL.

    CALL FUNCTION 'CS_RC_NFMAT_CHECK'
      EXPORTING
        ematnr             = lv_matnr_head
        enfmat             = lv_nfmat
      EXCEPTIONS
        recursivity_found  = 1
        material_not_found = 2
        OTHERS             = 3.

    IF sy-subrc <> 0.
* Implement suitable error handling here
      ev_err = abap_true.
    ENDIF.

    IF iv_idnrk EQ lv_matnr_head.
      ev_err = abap_true.
    ENDIF.

  ENDIF.
ENDMETHOD.

METHOD validation .

* get message manager
  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA ln_stpo TYPE REF TO if_wd_context_node.
  DATA le_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE        wd_this->element_stpo.
  DATA lt_stpo TYPE        wd_this->elements_stpo.

  DATA lv_meins TYPE meins.

  ln_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
  le_stpo = ln_stpo->get_element( ).

  ln_stpo->get_static_attributes_table(
    IMPORTING
      table = lt_stpo ).

  LOOP AT lt_stpo INTO ls_stpo.

    IF ls_stpo-postp EQ 'C' OR ls_stpo-postp EQ 'L'.

      IF ls_stpo-postp IS NOT INITIAL
     AND ls_stpo-idnrk IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Material is a required entry for item category C and L'
            element        = le_stpo
            attribute_name = 'IDNRK'.

      ELSEIF ls_stpo-postp IS NOT INITIAL
         AND ls_stpo-idnrk IS NOT INITIAL
         AND ls_stpo-menge IS INITIAL.
* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Fill the Quantity'
            element        = le_stpo
            attribute_name = 'MENGE'.

        SELECT SINGLE meins
          FROM mara
          INTO lv_meins
         WHERE matnr EQ ls_stpo-idnrk.

        IF lv_meins IS NOT INITIAL.

          le_stpo->set_attribute(
            EXPORTING
              name  = 'MEINS'
              value = lv_meins ).

        ENDIF.

      ENDIF.

    ELSEIF ls_stpo-postp EQ 'D'.

      IF ls_stpo-postp IS NOT INITIAL
     AND ls_stpo-doknr IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Fill the Document'
            element        = le_stpo
            attribute_name = 'DOKNR'.

      ELSEIF ls_stpo-postp IS NOT INITIAL
         AND ls_stpo-doknr IS NOT INITIAL
         AND ls_stpo-dokar IS NOT INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Fill the Document type'
            element        = le_stpo
            attribute_name = 'DOKAR'.

      ENDIF.

    ELSEIF ls_stpo-postp EQ 'N'.

    ELSEIF ls_stpo-postp EQ 'R'.

    ELSEIF ls_stpo-postp EQ 'T'.

      IF ls_stpo-postp IS NOT INITIAL
     AND ls_stpo-potx1 IS INITIAL.

* report message
        CALL METHOD lo_message_manager->report_attribute_error_message
          EXPORTING
            message_text   = 'Please Fill the Item text1'
            element        = le_stpo
            attribute_name = 'POTX1'.

      ENDIF.

    ENDIF.

  ENDLOOP.

ENDMETHOD.

METHOD validation_mbx .


  TYPES:
    BEGIN OF ty_postp,
      postp TYPE postp,
    END OF ty_postp.

  TYPES:
    BEGIN OF ty_matnr,
      matnr TYPE matnr,
      mtart TYPE mtart,
      lvorm TYPE mara-lvorm,
    END OF ty_matnr.

  TYPES:
    BEGIN OF ty_makt,
      matnr TYPE matnr,
      maktx TYPE maktx,
    END OF ty_makt.

  TYPES:
    BEGIN OF ty_msehi,
      msehi TYPE msehi,
    END OF ty_msehi.

  TYPES:
    BEGIN OF ty_stlan,
      stlan TYPE stlan,
    END OF ty_stlan.

  TYPES:
    BEGIN OF ty_werks,
      werks TYPE werks_d,
    END OF ty_werks.

  TYPES:
    BEGIN OF ty_mat_wrk,
      matnr TYPE matnr,
      werks TYPE werks_d,
      beskz TYPE  beskz,
      sobsl TYPE  sobsl,
      lvorm TYPE lvorm,
      mmsta TYPE mmsta,
      schgt TYPE schgt,
    END OF ty_mat_wrk.

  TYPES:
    BEGIN OF ty_mast,
      matnr TYPE matnr,
      werks TYPE werks_d,
      stlan TYPE stlan,
      stlnr TYPE stnum,
      stlal TYPE stalt,
    END OF ty_mast.

  TYPES:
    BEGIN OF ty_meins,
      matnr TYPE matnr,
      meins TYPE meins,
    END OF ty_meins.

  TYPES : BEGIN OF ty_bom,
            postp TYPE postp,
            matnr TYPE matnr,
            werks TYPE werks,
            stlan TYPE stlan,
            stlal TYPE stlal,
            idnrk TYPE idnrk,
            menge TYPE kmpmg,
            meins TYPE kmpme,
            posnr TYPE sposn,
            lgort TYPE lgort_d,
          END OF ty_bom.

  DATA lt_bom TYPE TABLE OF ty_bom.
  DATA ls_bom TYPE ty_bom.
  DATA lv_matnr TYPE matnr.

  DATA lv_query TYPE string.

  "Data declaration
  DATA lt_meins           TYPE TABLE OF ty_meins.
  DATA ls_meins           TYPE          ty_meins.

  DATA lt_mast            TYPE TABLE OF ty_mast.
  DATA ls_mast            TYPE          ty_mast.

  DATA lt_werks           TYPE TABLE OF ty_werks.
  DATA ls_werks           TYPE          ty_werks.

  DATA lt_mat_wrk         TYPE TABLE OF ty_mat_wrk.
  DATA ls_mat_wrk         TYPE          ty_mat_wrk.

  DATA lt_postp           TYPE TABLE OF ty_postp.
  DATA ls_postp           TYPE          ty_postp.

  DATA lt_matnr           TYPE TABLE OF ty_matnr.
  DATA ls_matnr           TYPE          ty_matnr.

  DATA lt_makt           TYPE TABLE OF ty_makt.
  DATA ls_makt           TYPE          ty_makt.

  DATA lv_tabix          TYPE sy-tabix.

  DATA lt_msehi           TYPE TABLE OF ty_msehi.
  DATA ls_msehi           TYPE          ty_msehi.
  DATA lv_qty TYPE string.

  DATA lt_stlan           TYPE TABLE OF ty_stlan.
  DATA ls_stlan           TYPE          ty_stlan.

  DATA lt_qty             TYPE TABLE OF /inowits/uom_qty.
  DATA ls_qty             TYPE          /inowits/uom_qty.

  DATA lv_menge1          TYPE          char10.

  DATA lo_data            TYPE REF TO data.
  DATA lo_node            TYPE REF TO if_wd_context_node.
  DATA lo_node_info       TYPE REF TO if_wd_context_node_info.

  DATA ln_fields          TYPE REF TO if_wd_context_node.
  DATA le_fields          TYPE REF TO if_wd_context_element.
  DATA lt_fcat            TYPE        lvc_t_fcat.

  DATA lo_nd_key_data     TYPE REF TO if_wd_context_node.
  DATA lo_el_key_data     TYPE REF TO if_wd_context_element.
  DATA ls_key_data        TYPE        wd_this->element_key_data.
  DATA lv_error_msg       TYPE        string.
  DATA lv_flag            TYPE        char1.
  DATA lo_api_controller  TYPE REF TO if_wd_controller.
  DATA lo_message_manager TYPE REF TO if_wd_message_manager.

  DATA lv_key           TYPE        stlal.
  DATA lv_key1           TYPE        numc5.

  DATA lv_query1 TYPE string.
  DATA lv_value         TYPE matnr.

  FIELD-SYMBOLS: <ft_data>   TYPE table.
  FIELD-SYMBOLS: <ft_data1>  TYPE table.
  FIELD-SYMBOLS: <fs_data2>  TYPE any.
  FIELD-SYMBOLS: <fs_data>   TYPE any.
  FIELD-SYMBOLS: <fs_data5>   TYPE any.
  FIELD-SYMBOLS: <fs_data1>  TYPE any.
  FIELD-SYMBOLS: <fs_temp>   TYPE any.
  FIELD-SYMBOLS: <fs_temp1>  TYPE any.
  FIELD-SYMBOLS: <fs_temp2>  TYPE any.
  FIELD-SYMBOLS: <fs_temp3>  TYPE any.
  FIELD-SYMBOLS: <fs_temp4>  TYPE any.

  FIELD-SYMBOLS <fs_val> TYPE any.
  FIELD-SYMBOLS <fs_val1> TYPE any.
  FIELD-SYMBOLS <fs_val2> TYPE any.
  FIELD-SYMBOLS <fs_val3> TYPE any.
  FIELD-SYMBOLS <fs_val4> TYPE any.
  FIELD-SYMBOLS <fs_stlnr> TYPE any.
  FIELD-SYMBOLS <fs_stlkn> TYPE any.
  FIELD-SYMBOLS <fs_stpoz> TYPE any.

  DATA lv_con TYPE string.

  DATA lo_item       TYPE REF TO if_wd_context_node.
  DATA: lo_item_data TYPE REF TO data.

  lo_nd_key_data = wd_context->get_child_node( name = wd_this->wdctx_key_data ).
  lo_el_key_data = lo_nd_key_data->get_element( ).

  lo_el_key_data->get_static_attributes(
    IMPORTING
      static_attributes = ls_key_data ).

  MOVE ls_key_data-werks TO wd_this->gv_werks.
  MOVE ls_key_data-werks TO wd_this->gv_werks1.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  IF wd_this->tabname EQ 'STPO'.

    wd_this->get_node_info(
           EXPORTING
               io_node_name =   'MASS_ITEM'
           IMPORTING
               eo_node      =      lo_item
               ).

    wd_this->get_data(
      EXPORTING
        io_node  =   lo_item
                                          lv_lead  =   'X'
      IMPORTING
        eo_data  =   lo_item_data
    ).

    DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.
    DATA lt_names                   TYPE              wdr_context_attr_info_map.
    DATA ls_names                   LIKE LINE OF      lt_names.

    IF lo_item IS NOT INITIAL.

      ln_nodeinfo = lo_item->get_node_info( ).

      CALL METHOD ln_nodeinfo->get_attributes
        RECEIVING
          attributes = lt_names.

    ENDIF.


    ASSIGN lo_item_data->* TO <ft_data>.

    MOVE 'select IS not INITIAL' TO lv_query1.
    IF wd_this->tabname EQ 'STPO'.
      CONCATENATE 'select IS not INITIAL and VBKZ ne ' '''' 'D' '''' INTO lv_query1 RESPECTING BLANKS.
    ENDIF.

    DATA ln_node                    TYPE REF TO if_wd_context_node.
    DATA le_node                    TYPE REF TO       if_wd_context_element.
*  DATA ln_nodeinfo                TYPE REF TO if_wd_context_node_info.
*
*  DATA lt_names                   TYPE              wdr_context_attr_info_map.
*  DATA ls_names                   LIKE LINE OF      lt_names.
*
    DATA struct_type    TYPE REF TO  cl_abap_structdescr. "Structure
    DATA table_type     TYPE REF TO  cl_abap_tabledescr."Table type
*
    DATA comp_tab       TYPE         cl_abap_structdescr=>component_table.
    DATA comp_wa        LIKE LINE OF comp_tab.


*
*****  ln_node = lo_item.
*****  ln_nodeinfo = ln_node->get_node_info( ).
*****  le_node = ln_node->get_element( ).
******
*****  CALL METHOD ln_nodeinfo->get_attributes
*****    RECEIVING
*****      attributes = lt_names.

    LOOP AT lt_names INTO ls_names.

      comp_wa-name = ls_names-name.
      comp_wa-type ?= cl_abap_datadescr=>describe_by_name( ls_names-type_name ).

      APPEND comp_wa TO comp_tab.

    ENDLOOP.
*
    struct_type = cl_abap_structdescr=>create( comp_tab ).
    table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).
*
    DATA lt_dyn_table TYPE REF TO data.

    CREATE DATA lt_dyn_table TYPE HANDLE table_type.
    ASSIGN lt_dyn_table->* TO <ft_data1>.                  "Dynamic table

    APPEND INITIAL LINE TO <ft_data1>.

    CLEAR lv_query.

    IF <ft_data> IS ASSIGNED.
      "Item category
      SELECT postp INTO TABLE lt_postp
        FROM t418t
        WHERE spras EQ sy-langu.

*    DATA lv_query TYPE string.

      "component/Material
      SELECT matnr maktx INTO TABLE lt_makt
        FROM makt
        WHERE spras EQ sy-langu.

      SELECT matnr mtart lvorm
        INTO TABLE lt_matnr
      FROM mara.

      "Unit of measure
      SELECT msehi INTO TABLE lt_msehi
        FROM t006a
        WHERE spras EQ sy-langu.

      "BOm usage
      SELECT stlan INTO TABLE lt_stlan
        FROM t416t
        WHERE spras EQ sy-langu.

      "Plant
      SELECT werks INTO TABLE lt_werks
        FROM t001w.

      "Material and plant
      SELECT matnr werks beskz sobsl lvorm mmsta schgt INTO TABLE lt_mat_wrk
        FROM marc.

      SELECT SINGLE key_value FROM /inowits/mdm_key
                          INTO lv_key
                          WHERE app_id = 'MBX'
                          AND   field = 'STLAL'.

      "Already BOM Exists
      SELECT matnr
             werks
             stlan
             stlnr
             stlal
        INTO TABLE lt_mast
        FROM mast.

      SELECT * FROM /inowits/uom_qty
        INTO TABLE lt_qty.

      SELECT * INTO TABLE @DATA(lt_pnt_mat)
        FROM /inowits/pnt_mat.

      DATA ls_pnt_mat TYPE /inowits/pnt_mat.
    ENDIF.

    IF wd_this->gv_werks IS INITIAL.
      wd_this->gv_werks = ls_key_data-werks.
    ENDIF.

*  SORT <ft_data>.

    FIELD-SYMBOLS : <fs_value> TYPE any.
    FIELD-SYMBOLS : <fs_value1> TYPE any.
    FIELD-SYMBOLS : <fs_value2> TYPE any.
    FIELD-SYMBOLS : <fs_value3> TYPE any.
    FIELD-SYMBOLS : <fs_value5> TYPE any.


    LOOP AT <ft_data> ASSIGNING <fs_data> WHERE (lv_query1).

      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_value>.
      IF sy-subrc EQ 0.
        IF <fs_value> IS ASSIGNED.
          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = <fs_value>
            IMPORTING
              output = <fs_value>.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_value1>.
      IF sy-subrc EQ 0.
        IF <fs_value1> IS ASSIGNED.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = <fs_value1>
            IMPORTING
              output = <fs_value1>.

        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'STLAL' OF STRUCTURE <fs_data> TO <fs_value2>.
      IF sy-subrc EQ 0.
        IF <fs_value2> IS ASSIGNED.
          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = <fs_value2>
            IMPORTING
              output = <fs_value2>.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'POSNR' OF STRUCTURE <fs_data> TO <fs_value3>.
      IF sy-subrc EQ 0.
        IF <fs_value3> IS ASSIGNED.
          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = <fs_value3>
            IMPORTING
              output = <fs_value3>.
        ENDIF.
      ENDIF.

      MODIFY <ft_data> FROM <fs_data>.

    ENDLOOP.

    LOOP AT <ft_data> ASSIGNING <fs_data5> .
      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data5> TO <fs_value5>.
      IF sy-subrc EQ 0.
        IF <fs_value5> IS ASSIGNED.
          lv_query = 'matnr = <ft_data>-idnrk'.

          SELECT matnr
                 meins FROM mara
                       INTO TABLE lt_meins
                       FOR ALL ENTRIES IN <ft_data>
                       WHERE (lv_query).
        ENDIF.
      ENDIF.

    ENDLOOP.

    LOOP AT <ft_data> ASSIGNING <fs_data> WHERE (lv_query1).

*    le_fields = lo_node->get_element( index = sy-tabix ).
      le_fields = lo_item->get_element( index = sy-tabix ).

      lv_tabix = sy-tabix.

*    CLEAR <ft_data1>.
**    APPEND LINES OF <ft_data> TO <ft_data1>.

      UNASSIGN <fs_data1>.
      READ TABLE <ft_data1> ASSIGNING <fs_data1> INDEX 1.
      CLEAR <ft_data1>.

      APPEND INITIAL LINE TO <ft_data1>.
      READ TABLE <ft_data1> ASSIGNING <fs_data1> INDEX 1.

      UNASSIGN <fs_data2>.

      LOOP AT <ft_data> ASSIGNING <fs_data2>.

        MOVE-CORRESPONDING <fs_data2> TO <fs_data1>.
        APPEND <fs_data1> TO <ft_data1>.

      ENDLOOP.
      DELETE <ft_data1> INDEX 1.

      UNASSIGN <fs_value>.

      ASSIGN COMPONENT 'STLAN' OF STRUCTURE <fs_data> TO <fs_value>.
      IF sy-subrc EQ 0.
        IF <fs_value> IS ASSIGNED AND <fs_value> IS NOT INITIAL.

          IF <fs_value> NE ls_key_data-stlan.
            ev_err = 'X'.
            CONCATENATE 'Invalid BOM Usage ' ''
                        INTO lv_error_msg SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_error_msg
                element        = le_fields
                attribute_name = 'STLAN'.
          ENDIF.

        ENDIF.
      ENDIF.
      UNASSIGN <fs_value>.

      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp1>.
      IF sy-subrc EQ 0.
        IF <fs_temp1> IS ASSIGNED.
          IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
            READ TABLE lt_mat_wrk INTO ls_mat_wrk WITH KEY matnr = <fs_temp1>
                                                           werks = ls_key_data-werks.
            IF ls_mat_wrk-lvorm EQ abap_true.
              ev_err = 'X'.
              CONCATENATE 'Material number' <fs_temp1> 'is blocked for plant ' ls_mat_wrk-werks
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_error_message
                EXPORTING
                  message_text = lv_error_msg.
            ENDIF.
          ENDIF.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_val>.
      IF sy-subrc EQ 0.
        IF <fs_val> IS ASSIGNED.
          IF <fs_val> IS INITIAL.
            ev_err = 'X'.
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please enter component'
                element        = le_fields
                attribute_name = 'IDNRK'.
            EXIT.

          ENDIF.
          UNASSIGN <fs_val>.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'POSNR' OF STRUCTURE <fs_data> TO <fs_val>.
      IF sy-subrc EQ 0.
        IF <fs_val> IS ASSIGNED.
          IF <fs_val> IS INITIAL.
            ev_err = 'X'.
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'Please enter item number'
                element        = le_fields
                attribute_name = 'IDNRK'.
            EXIT.

          ENDIF.
          UNASSIGN <fs_val>.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'MENGE' OF STRUCTURE <fs_data> TO <fs_temp2>.
      IF sy-subrc EQ 0.
        IF <fs_temp2> IS ASSIGNED AND <fs_temp2> IS NOT INITIAL.
          IF <fs_temp2> LT 0.
            ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_temp>.
            IF sy-subrc IS INITIAL.
              IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
                ASSIGN COMPONENT 'LGORT' OF STRUCTURE <fs_data> TO <fs_temp1>.
                IF sy-subrc IS INITIAL.
                  IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
                    ASSIGN COMPONENT 'MEINS' OF STRUCTURE <fs_data> TO <fs_temp4>.
                    IF sy-subrc EQ 0.
                      IF <fs_temp4> IS ASSIGNED AND <fs_temp4> IS NOT INITIAL.
                        READ TABLE lt_pnt_mat INTO ls_pnt_mat WITH KEY werks = ls_key_data-werks
                                                                       matnr = <fs_temp>
                                                                       lgort = <fs_temp1>
                                                                       meins = <fs_temp4>.
                        IF sy-subrc EQ 0.
                          ASSIGN COMPONENT 'MENGE' OF STRUCTURE <fs_data> TO <fs_temp3>.
                          IF sy-subrc EQ 0.
                            IF <fs_temp3> IS ASSIGNED AND <fs_temp3> IS NOT INITIAL.
                              IF <fs_temp3> LT ls_pnt_mat-menge.
                                ev_err = 'X'.
                                lv_qty = ls_pnt_mat-menge.
                                CONCATENATE 'Max. Allowed Qty. for Part' <fs_temp> 'is' lv_qty
                                            'KG. Please correct (/inowits/pnt_mat)'
                                            INTO lv_error_msg SEPARATED BY space.

                                CALL METHOD lo_message_manager->report_attribute_error_message
                                  EXPORTING
                                    message_text   = lv_error_msg
                                    element        = le_fields
                                    attribute_name = 'MENGE'.

                              ENDIF.
                            ENDIF.
                          ENDIF.
                        ELSE.
                          ev_err = 'X'.
                          CONCATENATE 'Negative Quantity is not allowed for this material'
                                      <fs_temp> 'Please maintain in table /inowits/pnt_mat'
                                      INTO lv_error_msg SEPARATED BY space.

                          CALL METHOD lo_message_manager->report_attribute_error_message
                            EXPORTING
                              message_text   = lv_error_msg
                              element        = le_fields
                              attribute_name = 'MATNR'.
                        ENDIF.
                      ENDIF.
                    ENDIF.
                  ENDIF.
                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc IS INITIAL.
        IF <fs_temp> IS ASSIGNED.
          ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_temp1>.
          IF sy-subrc EQ 0.
            IF <fs_temp1> IS ASSIGNED.

            ENDIF.
          ENDIF.
        ENDIF.
      ENDIF.
      "End Duplicate

      CLEAR ls_bom.

      "ITEM CATEGORY
      ASSIGN COMPONENT 'POSTP' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
          READ TABLE lt_postp TRANSPORTING NO FIELDS WITH KEY postp = <fs_temp>.
          IF sy-subrc NE 0.
            ev_err = 'X'.
            CONCATENATE 'Item Category' <fs_temp> 'not defined'
                        INTO lv_error_msg SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_error_msg
                element        = le_fields
                attribute_name = 'POSTP'.
          ELSE.
            IF <fs_temp> NE 'L'.
              ev_err = 'X'.
              CONCATENATE 'Item Category Only L is allowed' ''
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_error_msg
                  element        = le_fields
                  attribute_name = 'POSTP'.
            ELSE.
              IF <fs_temp> EQ 'L' OR <fs_temp> EQ 'C' OR <fs_temp> EQ 'R'.
                ls_bom-posnr = <fs_temp>. "Add by Ashish
                "Checking Material Mandatory
                ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_temp1>.
                IF sy-subrc EQ 0.
                  IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
                    ls_bom-idnrk = <fs_temp1>.
                  ELSE.
                    ev_err = 'X'.
                    CONCATENATE 'Material is a required entry for item category' <fs_temp>
                                INTO lv_error_msg SEPARATED BY space.

                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = lv_error_msg
                        element        = le_fields
                        attribute_name = 'IDNRK'.
                  ENDIF.
                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.
**********      ELSE.     "commented by vishali bcz of change process
**********        ev_err = 'X'.
**********        CONCATENATE 'Please enter item category' ''
**********                    INTO lv_error_msg SEPARATED BY space.
**********
**********        CALL METHOD lo_message_manager->report_attribute_error_message
**********          EXPORTING
**********            message_text   = lv_error_msg
**********            element        = le_fields
**********            attribute_name = 'POSTP'.
        ENDIF.
        UNASSIGN: <fs_temp>, <fs_temp1>.
      ELSE.
*******      ev_err = 'X'.
*******      CONCATENATE 'Please enter item category' ''
*******                  INTO lv_error_msg SEPARATED BY space.
*******
*******      CALL METHOD lo_message_manager->report_attribute_error_message
*******        EXPORTING
*******          message_text   = lv_error_msg
*******          element        = le_fields
*******          attribute_name = 'POSTP'.
*******      UNASSIGN: <fs_temp>, <fs_temp1>.  "commented by vishali
      ENDIF.

      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.

          READ TABLE lt_matnr INTO ls_matnr WITH KEY matnr = <fs_temp>.
          IF sy-subrc NE 0.
            ev_err = 'X'.
            CONCATENATE 'The material' <fs_temp> 'does not exist or is not activated'
                        INTO lv_error_msg SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_error_msg
                element        = le_fields
                attribute_name = 'MATNR'.
            UNASSIGN: <fs_temp>.
          ELSE.
            IF ls_matnr-lvorm EQ 'X'.
              ev_err = 'X'.
              CONCATENATE 'The material' <fs_temp> 'has been marked for deletion'
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_error_msg
                  element        = le_fields
                  attribute_name = 'MATNR'.
            ENDIF.
          ENDIF.
          CLEAR ls_matnr.
        ENDIF.
      ENDIF.
      "Component
      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.
          IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.

            CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
              EXPORTING
                input  = <fs_temp>
              IMPORTING
                output = <fs_temp>.

            READ TABLE lt_makt INTO ls_makt WITH KEY matnr = <fs_temp>.
            READ TABLE lt_matnr INTO ls_matnr WITH KEY matnr = <fs_temp>.
            IF sy-subrc NE 0.
              ev_err = 'X'.
              CONCATENATE 'The material' <fs_temp> 'does not exist or is not activated'
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_error_msg
                  element        = le_fields
                  attribute_name = 'IDNRK'.
              UNASSIGN: <fs_temp>.
            ELSE.
              IF ls_matnr-lvorm EQ 'X'.
                ev_err = 'X'.
                CONCATENATE 'The material' <fs_temp> 'has been marked for deletion'
                            INTO lv_error_msg SEPARATED BY space.

                CALL METHOD lo_message_manager->report_attribute_error_message
                  EXPORTING
                    message_text   = lv_error_msg
                    element        = le_fields
                    attribute_name = 'IDNRK'.
              ENDIF.


*          ASSIGN COMPONENT 'WERKS' OF STRUCTURE <fs_data> TO <fs_temp1>.
              IF  wd_this->gv_werks IS NOT INITIAL.
                IF ( <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL ) OR ( wd_this->gv_werks IS NOT INITIAL ).
                  READ TABLE lt_mat_wrk INTO ls_mat_wrk WITH KEY matnr = <fs_temp>
                              werks = wd_this->gv_werks. "<fs_temp1>.
                  IF sy-subrc NE 0.
                    ev_err = 'X'.
                    CONCATENATE 'The material' <fs_temp> 'not exist in plant'  wd_this->gv_werks "<fs_temp1>
                                INTO lv_error_msg SEPARATED BY space.

                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = lv_error_msg
                        element        = le_fields
                        attribute_name = 'IDNRK'.
                  ELSE.
                    IF ls_mat_wrk-lvorm EQ 'X'.
                      ev_err = 'X'.
                      CONCATENATE 'The material' <fs_temp> 'has been marked for deletion'
                                  INTO lv_error_msg SEPARATED BY space.

                      CALL METHOD lo_message_manager->report_attribute_error_message
                        EXPORTING
                          message_text   = lv_error_msg
                          element        = le_fields
                          attribute_name = 'IDNRK'.
                    ENDIF.



                    IF ls_mat_wrk-mmsta EQ 'BL'.
                      CONCATENATE 'The Material' <fs_temp> 'material status BL (Block for All Transations) does not allow BOM maintenance'
                         ls_mat_wrk-sobsl INTO lv_error_msg SEPARATED BY space.
                      CALL METHOD lo_message_manager->report_attribute_error_message
                        EXPORTING
                          message_text   = lv_error_msg
                          element        = le_fields
                          attribute_name = 'IDNRK'.
                      ev_err = 'X'.

                    ENDIF.

                    IF ls_mat_wrk-schgt EQ 'X'.
                      CONCATENATE 'The Material' <fs_temp> 'is marked as bulk material'
                       INTO lv_error_msg SEPARATED BY space.
                      CALL METHOD lo_message_manager->report_attribute_error_message
                        EXPORTING
                          message_text   = lv_error_msg
                          element        = le_fields
                          attribute_name = 'IDNRK'.
                      ev_err = 'X'.
                    ENDIF.



                  ENDIF.
                  UNASSIGN: <fs_temp>, <fs_temp1>.
                ELSE.
                  IF wd_this->gv_werks IS NOT INITIAL.
                    READ TABLE lt_mat_wrk TRANSPORTING NO FIELDS WITH KEY matnr = <fs_temp>
                               werks = wd_this->gv_werks.
                    IF sy-subrc NE 0.
                      ev_err = 'X'.
                      CONCATENATE 'The material' <fs_temp> 'not exist in plant' wd_this->gv_werks
                                  INTO lv_error_msg SEPARATED BY space.

                      CALL METHOD lo_message_manager->report_attribute_error_message
                        EXPORTING
                          message_text   = lv_error_msg
                          element        = le_fields
                          attribute_name = 'IDNRK'.
                    ENDIF.
                  ENDIF.
                ENDIF.
                UNASSIGN: <fs_temp>, <fs_temp1>.
              ELSE.
                IF wd_this->gv_werks IS NOT INITIAL.
                  READ TABLE lt_mat_wrk TRANSPORTING NO FIELDS WITH KEY matnr = <fs_temp>
                             werks = wd_this->gv_werks.
                  IF sy-subrc EQ 0.
                    ev_err = 'X'.
                    CONCATENATE 'The material' <fs_temp> 'not exist in plant' wd_this->gv_werks
                                INTO lv_error_msg SEPARATED BY space.

                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = lv_error_msg
                        element        = le_fields
                        attribute_name = 'IDNRK'.
                    UNASSIGN: <fs_temp>,<fs_temp1>.
                  ENDIF.
                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.

          UNASSIGN: <fs_temp>.
          ASSIGN COMPONENT 'KTEXT' OF STRUCTURE <fs_data> TO <fs_temp>.
          IF sy-subrc EQ 0.
            IF <fs_temp> IS ASSIGNED.
              <fs_temp> = ls_makt-maktx.
            ENDIF.
          ENDIF.

          UNASSIGN: <fs_temp>, <fs_temp1>.
        ENDIF.
      ENDIF.

      "UNIT OF MEASURE
      ASSIGN COMPONENT 'MEINS' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.
          IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
            READ TABLE lt_msehi TRANSPORTING NO FIELDS WITH KEY msehi = <fs_temp>.
            IF sy-subrc NE 0.
              ev_err = 'X'.
              CONCATENATE 'Unit' <fs_temp> 'is not created in langauge' sy-langu
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_error_msg
                  element        = le_fields
                  attribute_name = 'MEINS'.
            ELSE.
              ls_bom-meins = <fs_temp>. "Add Ashish
            ENDIF.
          ENDIF.
          UNASSIGN: <fs_temp>.
        ENDIF.
      ENDIF.

      "BOM Usage
      ASSIGN COMPONENT 'STLAN' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.
          IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
            READ TABLE lt_stlan TRANSPORTING NO FIELDS WITH KEY stlan = <fs_temp>.
            IF sy-subrc NE 0.
              ev_err = 'X'.
              CONCATENATE 'BOM usage' <fs_temp> 'not defined'
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_error_msg
                  element        = le_fields
                  attribute_name = 'STLAN'.
            ENDIF.
          ENDIF.

          ls_bom-stlan = <fs_temp>. "Add Ashish

          "Add by Ashish
          IF <fs_temp> NE 1.
            ev_err = 'X'.
            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = 'BOM Creation allow for usage 1'
                element        = le_fields
                attribute_name = 'STLAN'.
          ENDIF.

          UNASSIGN: <fs_temp>, <fs_temp1>.
        ENDIF.
      ENDIF.

      "Material
      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.
          IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.

            CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
              EXPORTING
                input  = <fs_temp>
              IMPORTING
                output = <fs_temp>.

            READ TABLE lt_matnr INTO ls_matnr WITH KEY matnr = <fs_temp>.
            IF sy-subrc NE 0.
              ev_err = 'X'.
              CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
                EXPORTING
                  input  = <fs_temp>
                IMPORTING
                  output = <fs_temp>.

              CONCATENATE 'The material' <fs_temp> 'does not exist or is not activated'
                          INTO lv_error_msg SEPARATED BY space.

              CALL METHOD lo_message_manager->report_attribute_error_message
                EXPORTING
                  message_text   = lv_error_msg
                  element        = le_fields
                  attribute_name = 'MATNR'.
            ELSE.

              ls_bom-matnr = <fs_temp>. "Add Ashish

              IF ls_matnr-mtart NE 'FERT' AND ls_matnr-mtart NE 'ROH'. " AND ls_matnr-mtart NE 'ZOH'.
                ev_err = 'X'.
                CONCATENATE 'Material Type' ls_matnr-mtart 'is not supported for BOM usage 1'
                            INTO lv_error_msg SEPARATED BY space.

                CALL METHOD lo_message_manager->report_attribute_error_message
                  EXPORTING
                    message_text   = lv_error_msg
                    element        = le_fields
                    attribute_name = 'MATNR'.
              ENDIF.          "commented by vishali for material type
            ENDIF.
          ENDIF.
          UNASSIGN: <fs_temp>.
        ENDIF.
      ENDIF.

      "PLANT
      IF wd_this->gv_werks IS NOT INITIAL.
        READ TABLE lt_werks TRANSPORTING NO FIELDS WITH KEY werks = wd_this->gv_werks.
        IF sy-subrc NE 0.
          ev_err = 'X'.
          CONCATENATE 'Please enter valid plant' ''
                      INTO lv_error_msg SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_error_msg
              element        = le_fields
              attribute_name = 'WERKS'.
        ENDIF.
      ENDIF.

      IF wd_this->gv_werks IS NOT INITIAL.
        IF ( <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL ) OR wd_this->gv_werks IS NOT INITIAL.
          IF <fs_temp> IS NOT ASSIGNED.
            ASSIGN wd_this->gv_werks TO <fs_temp>.
          ENDIF.

          ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp1>.
          IF sy-subrc EQ 0.
            IF <fs_temp1> IS ASSIGNED.
              IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
                READ TABLE lt_mat_wrk INTO ls_mat_wrk WITH KEY matnr = <fs_temp1> werks = wd_this->gv_werks.
                IF sy-subrc EQ 0.
                  "Material exists in same plant
*                IF ls_mat_wrk-beskz EQ 'F' AND ls_mat_wrk-sobsl NE '30'.
*                  CONCATENATE 'Header' <fs_temp1> 'is row material BOM can`t be created'
*                          INTO lv_error_msg SEPARATED BY space.
*                  CALL METHOD lo_message_manager->report_attribute_error_message
*                    EXPORTING
*                      message_text   = lv_error_msg
*                      element        = le_fields
*                      attribute_name = 'MATNR'.
*                  ev_err = 'X'.
*                ENDIF.

                  IF ls_mat_wrk-mmsta EQ 'BL'.
                    CONCATENATE 'The Material' <fs_temp1> 'material status BL (Block for All Transations) does not allow BOM maintenance'
                    ls_mat_wrk-sobsl INTO lv_error_msg SEPARATED BY space.
                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = lv_error_msg
                        element        = le_fields
                        attribute_name = 'MATNR'.
                    ev_err = 'X'.

                  ENDIF.

                  IF ls_mat_wrk-schgt EQ 'X'.
                    CONCATENATE 'The Material' <fs_temp1> 'is marked as bulk material' ls_mat_wrk-sobsl
                     INTO lv_error_msg SEPARATED BY space.
                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = lv_error_msg
                        element        = le_fields
                        attribute_name = 'MATNR'.
                    ev_err = 'X'.
                  ENDIF.
                ELSE.
                  "Material not exists in mentioned plant
                  ev_err = 'X'.
                  CONCATENATE 'The Material' <fs_temp1> 'is not exist in plant' <fs_temp>
                              INTO lv_error_msg SEPARATED BY space.

                  CALL METHOD lo_message_manager->report_attribute_error_message
                    EXPORTING
                      message_text   = lv_error_msg
                      element        = le_fields
                      attribute_name = 'MATNR'.
                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.
        ENDIF.
        UNASSIGN: <fs_temp>, <fs_temp1>.
      ELSE.
        "If plant value not found get it from keydata
        IF wd_this->gv_werks IS NOT INITIAL.
          ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp1>.
          IF sy-subrc EQ 0.
            IF <fs_temp1> IS ASSIGNED.
              IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
                READ TABLE lt_mat_wrk TRANSPORTING NO FIELDS WITH KEY
                           matnr = <fs_temp1>
                           werks = wd_this->gv_werks.
                IF sy-subrc EQ 0.
                  "Material exists in same plant
                ELSE.
                  "Material not exists in mentioned plant
                  ev_err = 'X'.
                  CONCATENATE 'The Material' <fs_temp1> 'is not exist in plant' wd_this->gv_werks
                              INTO lv_error_msg SEPARATED BY space.

                  CALL METHOD lo_message_manager->report_attribute_error_message
                    EXPORTING
                      message_text   = lv_error_msg
                      element        = le_fields
                      attribute_name = 'MATNR'.
                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.
        ENDIF.
        UNASSIGN: <fs_temp>, <fs_temp1>.
      ENDIF.

      ASSIGN COMPONENT 'MENGE' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.
          IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
            ls_bom-menge = <fs_temp>.  "Add by Ashish
          ELSE.
            ev_err = 'X'.
            CONCATENATE 'Please enter quantity' ''
                        INTO lv_error_msg SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_error_msg
                element        = le_fields
                attribute_name = 'MENGE'.
          ENDIF.
          UNASSIGN: <fs_temp>.
        ELSE.
          ev_err = 'X'.
          CONCATENATE 'Please enter quantity' ''
                      INTO lv_error_msg SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_error_msg
              element        = le_fields
              attribute_name = 'MENGE'.
          UNASSIGN: <fs_temp>.
        ENDIF.
      ENDIF.

      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc EQ 0.
        IF <fs_temp> IS ASSIGNED.
          IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
            READ TABLE lt_meins INTO ls_meins WITH KEY matnr = <fs_temp>.
            IF sy-subrc EQ 0.
              ASSIGN COMPONENT 'MEINS' OF STRUCTURE <fs_data> TO <fs_temp1>.
              IF sy-subrc EQ 0.
                IF <fs_temp1> IS ASSIGNED.
                  IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
                    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
                      EXPORTING
                        input  = <fs_temp>
                      IMPORTING
                        output = <fs_temp>.

                    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
                      EXPORTING
                        input  = <fs_temp1>
                      IMPORTING
                        output = <fs_temp1>.
                    IF ev_err IS INITIAL.
                      DATA lv_matnr1 TYPE matnr.
                      DATA lv_unit_1 TYPE marm-meinh.
                      DATA lv_unit_2 TYPE mara-meins.

                      SELECT SINGLE
                             meinh FROM marm
                                   INTO lv_unit_1
                                   WHERE matnr EQ ls_meins-matnr.

                      MOVE <fs_temp> TO lv_matnr1.
                      MOVE <fs_temp1> TO lv_unit_2.


                      CALL FUNCTION 'CP_CHK_DIMENSION'
                        EXPORTING
                          matnr_imp  = lv_matnr1
                          unit_1_imp = lv_unit_1
                          unit_2_imp = lv_unit_2
                        EXCEPTIONS
                          not_equal  = 1
                          OTHERS     = 2.

                      IF sy-subrc <> 0.
                        ev_err = 'X'.
                        CONCATENATE 'Unit of measure' <fs_temp1> 'is not supported for material'
                                    <fs_temp>
                                    INTO lv_error_msg SEPARATED BY space.

                        CALL METHOD lo_message_manager->report_attribute_error_message
                          EXPORTING
                            message_text   = lv_error_msg
                            element        = le_fields
                            attribute_name = 'MEINS'.
                      ENDIF.
                    ENDIF.
                  ELSE.

                    ev_err = 'X'.
                    CONCATENATE 'Please enter' 'Unit of measure'
                                INTO lv_error_msg SEPARATED BY space.

                    CALL METHOD lo_message_manager->report_attribute_error_message
                      EXPORTING
                        message_text   = lv_error_msg
                        element        = le_fields
                        attribute_name = 'MEINS'.

                  ENDIF.
                ENDIF.
                "Add by Ashsih for UOM
                IF <fs_temp1> IS NOT INITIAL AND <fs_temp1> IS ASSIGNED..
                  ASSIGN COMPONENT 'MENGE' OF STRUCTURE <fs_data> TO <fs_temp2>.
                  IF sy-subrc IS INITIAL.
                    IF <fs_temp2> IS ASSIGNED.
                      IF <fs_temp2> GT 0. "Added on 13.10.2017
                        READ TABLE lt_qty INTO ls_qty WITH KEY meins = <fs_temp1>.
                        IF sy-subrc EQ 0 AND <fs_temp2> GT ls_qty-menge.
                          ev_err = 'X'.
                          lv_menge1 = ls_qty-menge.
                          CONCATENATE 'Maximum quantity for UOM' <fs_temp1>
                              'is' lv_menge1 INTO lv_error_msg SEPARATED BY space.

                          CALL METHOD lo_message_manager->report_attribute_error_message
                            EXPORTING
                              message_text   = lv_error_msg
                              element        = le_fields
                              attribute_name = 'MENGE'.
                        ENDIF.
                      ENDIF.
                    ENDIF.
                  ENDIF.

                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.
          UNASSIGN: <fs_temp>, <fs_temp1>.
        ENDIF.
      ENDIF.

      UNASSIGN <fs_temp2>.
      UNASSIGN <fs_temp>.
      UNASSIGN <fs_temp1>.

      "Checking BOM already exists
*    IF ev_err IS INITIAL.
****************    ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp>.
****************    IF sy-subrc EQ 0.
****************      IF <fs_temp> IS ASSIGNED AND <fs_temp> IS NOT INITIAL.
****************        ASSIGN COMPONENT 'WERKS' OF STRUCTURE <fs_data> TO <fs_temp1>.
****************        IF sy-subrc EQ 0.
****************
****************          IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
****************          ELSE.
****************            MOVE wd_this->gv_werks TO <fs_temp1>.
****************          ENDIF.
****************        ELSE.
****************          ASSIGN wd_this->gv_werks TO <fs_temp1>.
****************        ENDIF.
****************        IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
****************          ASSIGN COMPONENT 'STLAN' OF STRUCTURE <fs_data> TO <fs_temp2>.
****************          IF sy-subrc EQ 0.
****************
****************            IF <fs_temp1> IS ASSIGNED AND <fs_temp1> IS NOT INITIAL.
****************              ASSIGN COMPONENT 'STLAL' OF STRUCTURE <fs_data> TO <fs_temp3>.
****************              IF sy-subrc EQ 0.
****************
****************                IF <fs_temp2> IS ASSIGNED AND <fs_temp2> IS NOT INITIAL.
****************
****************                  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
****************                    EXPORTING
****************                      input  = <fs_temp>
****************                    IMPORTING
****************                      output = <fs_temp>.
****************
****************                  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
****************                    EXPORTING
****************                      input  = <fs_temp1>
****************                    IMPORTING
****************                      output = <fs_temp1>.
****************                  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
****************                    EXPORTING
****************                      input  = <fs_temp2>
****************                    IMPORTING
****************                      output = <fs_temp2>.
****************                  CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
****************                    EXPORTING
****************                      input  = <fs_temp3>
****************                    IMPORTING
****************                      output = <fs_temp3>.
****************
****************
****************
****************                  READ TABLE lt_mast TRANSPORTING NO FIELDS WITH KEY
****************                             matnr = <fs_temp>
****************                             werks = <fs_temp1>
****************                             stlan = <fs_temp2>
****************                             stlal = <fs_temp3>.
****************                  IF sy-subrc EQ 0.
****************                    ev_err = 'X'.
****************                    CONCATENATE 'Alternative' <fs_temp3> 'is already exists'
****************                                INTO lv_error_msg SEPARATED BY space.
****************
****************                    CALL METHOD lo_message_manager->report_attribute_error_message
****************                      EXPORTING
****************                        message_text   = lv_error_msg
****************                        element        = le_fields
****************                        attribute_name = 'STLAL'.
****************                  ENDIF.
****************                ELSE.
****************                  "Assign altrenative bom if field exists and value not assigned
****************                ENDIF.
****************              ELSE.
****************                "Assign alternative bom if field doesnt exists
****************                ev_err = 'X'.
****************
****************                CALL METHOD lo_message_manager->report_error_message
****************                  EXPORTING
****************                    message_text = 'Please enter alternative BOM'.
****************
****************              ENDIF.
****************            ENDIF.
****************          ENDIF.
****************        ENDIF.
****************      ENDIF.
****************      UNASSIGN: <fs_temp>, <fs_temp1>, <fs_temp2>, <fs_temp3>.
****************    ENDIF.
*    ENDIF.
*    endif.

      "Add by Ashish
      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_temp>.
      IF sy-subrc IS INITIAL.
        IF <fs_temp> IS ASSIGNED.
          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = <fs_temp>
            IMPORTING
              output = <fs_temp>.
        ENDIF.


*    ASSIGN COMPONENT 'WERKS' OF STRUCTURE <fs_data> TO <fs_temp1>.
        UNASSIGN <fs_temp2>.
        ASSIGN COMPONENT 'LGORT' OF STRUCTURE <fs_data> TO <fs_temp2>.
        IF sy-subrc IS INITIAL.
          IF <fs_temp2> IS ASSIGNED.
            IF <fs_temp2> IS NOT INITIAL.
              CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
                EXPORTING
                  input  = <fs_temp2>
                IMPORTING
                  output = <fs_temp2>.
              ls_bom-lgort = <fs_temp2>.
            ELSE.

***          ev_err = 'X'.
***          CALL METHOD lo_message_manager->report_attribute_error_message
***            EXPORTING
***              message_text   = 'Enter production storage location'
***              element        = le_fields
***              attribute_name = 'LGORT'.  "commented by vishali

            ENDIF.
          ENDIF.

          ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_temp3>.
          IF sy-subrc IS INITIAL.
            IF <fs_temp3> IS ASSIGNED.
              CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
                EXPORTING
                  input  = <fs_temp3>
                IMPORTING
                  output = <fs_temp3>.
            ENDIF.



            IF <fs_temp> IS ASSIGNED AND <fs_temp2> IS ASSIGNED AND <fs_temp3> IS ASSIGNED.

              CLEAR lv_flag.
              wd_this->validate_recursive(
              EXPORTING
                iv_idnrk = <fs_temp3>
                lv_matnr_head = <fs_temp>
              IMPORTING
                ev_err = lv_flag  ).

              IF lv_flag IS NOT INITIAL.
                ev_err = 'X'.

                CONCATENATE 'BOM is Recursive for component' <fs_temp3> INTO lv_error_msg SEPARATED BY space.

                CALL METHOD lo_message_manager->report_attribute_error_message
                  EXPORTING
                    message_text   = lv_error_msg
                    element        = le_fields
                    attribute_name = 'IDNRK'.
              ENDIF.

              ASSIGN COMPONENT 'MENGE' OF STRUCTURE <fs_data> TO <fs_temp4>.
              IF sy-subrc EQ 0.
                IF <fs_temp4> IS ASSIGNED.
                  IF <fs_temp4> GT 0.
                    READ TABLE lt_mat_wrk INTO ls_mat_wrk WITH KEY matnr = <fs_temp>
                                                                   werks = wd_this->gv_werks.
                    IF <fs_temp2> IS NOT INITIAL AND <fs_temp2> IS ASSIGNED..

                      SELECT SINGLE lgort FROM /inowits/plnt_sl
                                     INTO <fs_temp2>
                                     WHERE werks = wd_this->gv_werks
                                   AND   beskz = ls_mat_wrk-beskz
                                   AND   sobsl = ls_mat_wrk-sobsl
                                     AND   lgort = <fs_temp2>.
                      IF sy-subrc NE 0.

                        ev_err = 'X'.
                        CONCATENATE 'This production storage location' <fs_temp2> 'is not mapped for this material'
                        lv_value 'in table /INOWITS/PLNT_SL' INTO lv_error_msg SEPARATED BY space.

                        CALL METHOD lo_message_manager->report_attribute_error_message
                          EXPORTING
                            message_text   = lv_error_msg
                            element        = le_fields
                            attribute_name = 'LGORT'.


                      ENDIF.
                    ENDIF.
                  ELSE.
                  ENDIF.
                ENDIF.
              ENDIF.
            ENDIF.
          ENDIF.
        ENDIF.
      ENDIF.

**    ENDIF.

      FIELD-SYMBOLS : <fs_stlal> TYPE any.

      MOVE lv_key TO lv_key1.

      SHIFT lv_key1   LEFT DELETING LEADING '0'.

      ASSIGN COMPONENT 'STLAL' OF STRUCTURE <fs_data> TO <fs_stlal>.

      IF sy-subrc EQ 0.
        IF <fs_stlal> IS ASSIGNED.
          ls_bom-stlal = <fs_stlal>.
        ENDIF.
      ENDIF.

      SHIFT ls_bom-stlal LEFT DELETING LEADING '0'.
****
****    IF ls_bom-stlal GE lv_key1 .
****
****      ev_err = 'X'.
****      CONCATENATE 'Alternative BOM maximum version count is' lv_key1
****                   '. can`t create new version'
****                    INTO lv_error_msg SEPARATED BY space.
****
****      CALL METHOD lo_message_manager->report_attribute_error_message
****        EXPORTING
****          message_text   = lv_error_msg
****          element        = le_fields
****          attribute_name = 'STLAL'.
****    ENDIF.

**********************************************************

*    FIELD-SYMBOLS <fs_data1> TYPE any.

      DATA lv_val   TYPE string.
      DATA lv_val1  TYPE string.
      DATA lv_val2  TYPE string.
      DATA lv_val3  TYPE string.
      DATA lv_val4  TYPE string.

      lv_val = 'IDNRK'.
      lv_val1 = 'MATNR'.
      lv_val2 = 'WERKS'.
      lv_val3 = 'STLAN'.
      lv_val4 = 'STLAL'.

      UNASSIGN <fs_val1>.
      UNASSIGN <fs_val4>.
      UNASSIGN <fs_val>.

      ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_data> TO <fs_val1>.
      ASSIGN COMPONENT 'STLAL' OF STRUCTURE <fs_data> TO <fs_val4>.
*    move '1' to <fs_val3>.
      ASSIGN COMPONENT 'STLNR' OF STRUCTURE <fs_data> TO <fs_stlnr>.
      ASSIGN COMPONENT 'STLKN' OF STRUCTURE <fs_data> TO <fs_stlkn>.
      ASSIGN COMPONENT 'STPOZ' OF STRUCTURE <fs_data> TO <fs_stpoz>.

      IF <fs_stlnr> IS ASSIGNED AND
         <fs_stlkn> IS ASSIGNED AND
         <fs_stpoz> IS ASSIGNED .

        MOVE 'Select is initial' TO lv_con.
        DELETE <ft_data1> WHERE (lv_con).

        CLEAR lv_con.
        CONCATENATE 'VBKZ eq ' '''' 'D' '''' INTO lv_con RESPECTING BLANKS.
        DELETE <ft_data1> WHERE (lv_con).

        CLEAR lv_con.
        MOVE 'STLNR eq <fs_stlnr> and stlkn eq <fs_stlkn> and stpoz eq <fs_stpoz>' TO lv_con.
        DELETE <ft_data1> WHERE (lv_con).

      ENDIF.
*      DELETE <ft_data1> INDEX lv_tabix.

      UNASSIGN <fs_val>.

      ASSIGN COMPONENT 'IDNRK' OF STRUCTURE <fs_data> TO <fs_val>.
      IF <fs_val> IS ASSIGNED AND <fs_val1> IS ASSIGNED AND <fs_val4> IS ASSIGNED.

        READ TABLE <ft_data1> ASSIGNING <fs_data1> WITH KEY (lv_val) = <fs_val>
                                                            (lv_val1) = <fs_val1>
*                                                        (lv_val3) = '1' "<fs_val3>
                                                            (lv_val4) = <fs_val4>.

        IF sy-subrc EQ 0 AND <fs_val> IS NOT INITIAL.

          ev_err = 'X'.

          CONCATENATE 'Component' <fs_val> 'already exist'
                INTO DATA(lv_msg) SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_msg
              element        = le_fields
              attribute_name = 'IDNRK'.

        ENDIF.

        lv_val = 'POSNR'.

        UNASSIGN <fs_val>.

        ASSIGN COMPONENT 'POSNR' OF STRUCTURE <fs_data> TO <fs_val>.
        IF <fs_val> IS ASSIGNED.

          READ TABLE <ft_data1> ASSIGNING <fs_data1> WITH KEY (lv_val) = <fs_val>
                                                              (lv_val1) = <fs_val1>
*                                                        (lv_val3) = <fs_val3>
                                                              (lv_val4) = <fs_val4>.

          IF sy-subrc EQ 0 AND <fs_val> IS NOT INITIAL.

            ev_err = 'X'.

            CONCATENATE 'Item' <fs_val> 'already exist'
                  INTO lv_msg SEPARATED BY space.

            CALL METHOD lo_message_manager->report_attribute_error_message
              EXPORTING
                message_text   = lv_msg
                element        = le_fields
                attribute_name = 'POSNR'.

          ENDIF.
        ENDIF.
      ENDIF.


********************************************************************

      IF ls_bom-menge IS NOT INITIAL AND ls_bom-menge LT 0.

        SELECT SINGLE matnr FROM /inowits/pnt_mat
                            INTO lv_matnr
                            WHERE matnr = ls_bom-idnrk
                            AND   werks = wd_this->gv_werks
                            AND   lgort = ls_bom-lgort.
        IF sy-subrc NE 0.

          CONCATENATE 'Negative quantity is not allowed'
                      'for this component' ls_bom-idnrk
                      ',plant' wd_this->gv_werks 'and Production Storage Location' ls_bom-lgort
                       INTO lv_error_msg SEPARATED BY space.

          CALL METHOD lo_message_manager->report_attribute_error_message
            EXPORTING
              message_text   = lv_error_msg
              element        = le_fields
              attribute_name = 'MENGE'.
          ev_err = 'X'.
        ENDIF.
      ENDIF.

**    READ TABLE lt_mast TRANSPORTING NO FIELDS WITH KEY
**                             matnr = ls_bom-matnr
**                             werks = wd_this->gv_werks
**                             stlan = ls_bom-stlan
**                             stlal = ls_bom-stlal.
**    IF sy-subrc EQ 0.
**      ev_err = 'X'.
**      CONCATENATE 'Alternative' ls_bom-stlal 'is already exists'
**                  INTO lv_error_msg SEPARATED BY space.
**
**      CALL METHOD lo_message_manager->report_attribute_error_message
**        EXPORTING
**          message_text   = lv_error_msg
**          element        = le_fields
**          attribute_name = 'STLAL'.
**    ENDIF.

      APPEND ls_bom TO lt_bom.
      CLEAR ls_bom.

    ENDLOOP.


  ENDIF.

  "Add by Ahish


  .
ENDMETHOD.

METHOD val_change_bapi .
*......................CODE BY SONAL FOR VALIDATION IN INITIATOR CHANGE PROCESS...........
*....................................15/12/2015...........................................
  DATA: lv_matnr TYPE csap_mbom-matnr.
  DATA:lv_werks TYPE csap_mbom-werks.
  DATA:lv_bom_usage TYPE csap_mbom-stlan.
  DATA:lv_alternative TYPE csap_mbom-stlal.
  DATA:lv_val_frm TYPE csap_mbom-datuv.
  DATA:lv_changeno TYPE csap_mbom-aennr.
  DATA:lv_rev_level TYPE csap_mbom-revlv.
  DATA:ls_i_stko TYPE stko_api01.
  DATA:es_message TYPE bapiret2-message.

  DATA:lt_stpob TYPE TABLE OF stpo_api03,
        ls_stpob TYPE stpo_api03,
        lt_dep_data TYPE TABLE OF csdep_dat,
        ls_dep_data TYPE  csdep_dat,
        lt_dep_descr TYPE TABLE OF csdep_desc,
        ls_dep_descr TYPE csdep_desc,
        lt_dep_order TYPE TABLE OF csdep_ord,
        ls_dep_order TYPE csdep_ord,
        lt_dep_source TYPE TABLE OF csdep_sorc,
        ls_dep_source TYPE csdep_sorc,
        lt_dep_doc TYPE TABLE OF csdep_doc,
        ls_dep_doc TYPE csdep_doc,
        lt_doc_link TYPE TABLE OF csdoc_link,
        ls_doc_link TYPE csdoc_link,
        lt_dmu_tmx TYPE TABLE OF csdmu_tmx,
        ls_dmu_tmx TYPE csdmu_tmx,
        lt_ltx_line TYPE TABLE OF csltx_line,
        ls_ltx_line TYPE csltx_line,
        lt_stpu TYPE TABLE OF stpu_api01,
        ls_stpu TYPE stpu_api01,
        ls_flv_warning TYPE capiflag-flwarning,
        ls_o_stko TYPE stko_api02.

  DATA lo_api_controller      TYPE REF TO if_wd_controller.
  DATA lo_message_manager     TYPE REF TO if_wd_message_manager.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  DATA lo_nd_mast TYPE REF TO if_wd_context_node.
  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.
  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).
  lo_el_mast = lo_nd_mast->get_element( ).
  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  DATA lo_nd_stko TYPE REF TO if_wd_context_node.
  DATA lo_el_stko TYPE REF TO if_wd_context_element.
  DATA ls_stko TYPE wd_this->element_stko.
  lo_nd_stko = wd_context->get_child_node( name = wd_this->wdctx_stko ).
  lo_el_stko = lo_nd_stko->get_element( ).
  lo_el_stko->get_static_attributes(
    IMPORTING
      static_attributes = ls_stko ).

  DATA lo_nd_stpo TYPE REF TO if_wd_context_node.
  DATA lo_el_stpo TYPE REF TO if_wd_context_element.
  DATA ls_stpo TYPE wd_this->element_stpo.
  DATA lt_stpo TYPE wd_this->elements_stpo.
  lo_nd_stpo = wd_context->get_child_node( name = wd_this->wdctx_stpo ).
*    lo_el_stpo = lo_nd_stpo->get_element( ).
  lo_nd_stpo->get_static_attributes_table( IMPORTING table = lt_stpo ).

  MOVE ls_mast-matnr TO lv_matnr.
  MOVE ls_mast-stlal TO lv_alternative.
  MOVE ls_mast-stlan TO lv_bom_usage.
  MOVE ls_mast-werks TO lv_werks.
  CALL FUNCTION 'HRGPBS_HESA_DATE_FORMAT'
    EXPORTING
      p_date     = ls_stko-datuv
    IMPORTING
      datestring = lv_val_frm.
  REPLACE ALL OCCURRENCES OF REGEX '[^[:alnum:][:space:]]' IN lv_val_frm WITH space.
*  MOVE ls_stko-datuv TO lv_val_frm.
  MOVE ls_stko-aennr TO lv_changeno.

  MOVE ls_stko-bmeng TO ls_i_stko-base_quan.
  MOVE ls_stko-bmein TO ls_i_stko-base_unit.
  MOVE ls_stko-stlst TO ls_i_stko-bom_status.
  MOVE ls_stko-stktx TO ls_i_stko-alt_text.
  MOVE ls_stko-labor TO ls_i_stko-laboratory.
  MOVE ls_stko-loekz TO ls_i_stko-delete_ind.
  MOVE ls_stko-cadkz TO ls_i_stko-cad_ind.

  LOOP AT lt_stpo INTO ls_stpo.

    MOVE ls_stpo-postp TO ls_stpob-item_categ.
    MOVE ls_stpo-posnr TO ls_stpob-item_no.
    MOVE ls_stpo-idnrk TO ls_stpob-component.
    MOVE ls_stpo-menge TO ls_stpob-comp_qty.
    MOVE ls_stpo-fmeng TO ls_stpob-fixed_qty.
    MOVE ls_stpo-potx1 TO ls_stpob-item_text1.
    MOVE ls_stpo-potx2 TO ls_stpob-item_text2.
    MOVE ls_stpo-sortf TO ls_stpob-sortstring.
    MOVE ls_stpo-sanka TO ls_stpob-rel_cost.
    MOVE ls_stpo-sanko TO ls_stpob-rel_engin.
    MOVE ls_stpo-sanin TO ls_stpob-rel_pmaint.
    MOVE ls_stpo-rvrel TO ls_stpob-rel_sales.
    MOVE ls_stpo-erskz TO ls_stpob-spare_part.
    MOVE ls_stpo-beikz TO ls_stpob-mat_provis.
    MOVE ls_stpo-schgt TO ls_stpob-bulk_mat.
    MOVE ls_stpo-rekrs TO ls_stpob-rec_allowd.
    MOVE ls_stpo-ausch TO ls_stpob-comp_scrap.
    MOVE ls_stpo-avoau TO ls_stpob-op_scrap.
    MOVE ls_stpo-netau TO ls_stpob-op_net_ind.
    MOVE ls_stpo-verti TO ls_stpob-distr_key.
    MOVE ls_stpo-dspst TO ls_stpob-expl_type.
    MOVE ls_stpo-itsob TO ls_stpob-spproctype.
    MOVE ls_stpo-prvbe TO ls_stpob-supplyarea.
    MOVE ls_stpo-lgort TO ls_stpob-issue_loc.
    MOVE ls_stpo-nlfzt TO ls_stpob-lead_time.
    MOVE ls_stpo-nlfzv TO ls_stpob-op_lead_tm.
    MOVE ls_stpo-nlfmv TO ls_stpob-op_lt_unit.
    MOVE ls_stpo-kzkup TO ls_stpob-co_product.
    MOVE ls_stpo-nfeag TO ls_stpob-discon_grp.
    MOVE ls_stpo-nfgrp TO ls_stpob-follow_grp.
    MOVE ls_stpo-alpgr TO ls_stpob-ai_group.
    MOVE ls_stpo-alpst TO ls_stpob-ai_strateg.
    MOVE ls_stpo-alprf TO ls_stpob-ai_prio.
    MOVE ls_stpo-ewahr TO ls_stpob-usage_prob.
    MOVE ls_stpo-rfpnt TO ls_stpob-refpoint.
    MOVE ls_stpo-stkkz TO ls_stpob-pm_assmbly.
    MOVE ls_stpo-sakto TO ls_stpob-cost_elem.
    MOVE ls_stpo-lifzt TO ls_stpob-deliv_time.
    MOVE ls_stpo-webaz TO ls_stpob-grp_time.
    MOVE ls_stpo-matkl TO ls_stpob-mat_group.
    MOVE ls_stpo-preis TO ls_stpob-price.
    MOVE ls_stpo-peinh TO ls_stpob-price_unit.
    MOVE ls_stpo-waers TO ls_stpob-currency.
    MOVE ls_stpo-ekgrp TO ls_stpob-purch_grp.
    MOVE ls_stpo-ekorg TO ls_stpob-purch_org.
    MOVE ls_stpo-lifnr TO ls_stpob-vendor.
    MOVE ls_stpo-roanz TO ls_stpob-vsi_no.
    MOVE ls_stpo-romen TO ls_stpob-vsi_qty.
    MOVE ls_stpo-roms1 TO ls_stpob-vsi_size1.
    MOVE ls_stpo-roms2 TO ls_stpob-vsi_size2.
    MOVE ls_stpo-roms3 TO ls_stpob-vsi_size3.
    MOVE ls_stpo-romei TO ls_stpob-vsi_szunit.
    MOVE ls_stpo-rform TO ls_stpob-vsi_formul.
    MOVE ls_stpo-doknr TO ls_stpob-document.
    MOVE ls_stpo-dokar TO ls_stpob-doc_type.
    MOVE ls_stpo-doktl TO ls_stpob-doc_part.
    MOVE ls_stpo-dokvr TO ls_stpob-doc_vers.
    MOVE ls_stpo-class TO ls_stpob-class.
    MOVE ls_stpo-klart TO ls_stpob-class_type.
    MOVE ls_stpo-potpr TO ls_stpob-res_itm_ct.
    MOVE ls_stpo-kzclb TO ls_stpob-sel_cond.
    MOVE ls_stpo-clobk TO ls_stpob-reqd_comp.
    MOVE ls_stpo-clmul TO ls_stpob-mult_selec.
    MOVE ls_stpo-sanvs TO ls_stpob-rel_hlconf.
    MOVE ls_stpo-cadpo TO ls_stpob-cad_ind.
    MOVE ls_stpo-itmid TO ls_stpob-itm_ident.
    MOVE ls_stpo-guidx TO ls_stpob-item_guid.
    MOVE ls_stpo-datuv TO ls_stpob-valid_from.
    MOVE ls_stpo-aennr TO ls_stpob-change_no.
    MOVE ls_stpo-cufactor TO ls_stpob-cufactor.
    MOVE ls_stpo-stlnr TO ls_stpob-bom_no.
    MOVE ls_stpo-stlkn TO ls_stpob-item_node.
    MOVE ls_stpo-stpoz TO ls_stpob-item_count.
    MOVE ls_stpo-rekri TO ls_stpob-recursive.
    MOVE ls_stpo-knobj TO ls_stpob-dep_link.
    MOVE ls_stpo-alekz TO ls_stpob-ale_ind.
    MOVE ls_stpo-datub TO ls_stpob-valid_to.
    MOVE ls_stpo-andat TO ls_stpob-created_on.
    MOVE ls_stpo-annam TO ls_stpob-created_by.
    MOVE ls_stpo-aedat TO ls_stpob-changed_on.
    MOVE ls_stpo-aedat TO ls_stpob-changed_by.

    APPEND ls_stpob TO lt_stpob.

  ENDLOOP.

  CALL FUNCTION 'CSAP_MAT_BOM_MAINTAIN'
    EXPORTING
      material            = lv_matnr
      plant               = lv_werks
      bom_usage           = lv_bom_usage
      alternative         = lv_alternative
      valid_from          = lv_val_frm
      change_no           = lv_changeno
*     REVISION_LEVEL      =
      i_stko              = ls_i_stko
      fl_no_change_doc    = ' '
      fl_commit_and_wait  = ' '
      fl_cad              = ' '
      fl_bom_create       = ' '
      fl_new_item         = ' '
      fl_complete         = ' '
      fl_default_values   = 'X'
      fl_identify_by_guid = ' '
    IMPORTING
      fl_warning          = ls_flv_warning
      o_stko              = ls_o_stko
    TABLES
      t_stpo              = lt_stpob
*     T_DEP_DATA          =
*     T_DEP_DESCR         =
*     T_DEP_ORDER         =
*     T_DEP_SOURCE        =
*     T_DEP_DOC           =
*     T_DOC_LINK          =
*     T_DMU_TMX           =
*     T_LTX_LINE          =
*     T_STPU              =
    EXCEPTIONS
      error               = 1
      OTHERS              = 2.
  IF sy-subrc <> 0 AND sy-msgty NE 'S'.
    lv_err = 'X'.
    CALL FUNCTION 'BAPI_MESSAGE_GETDETAIL'
      EXPORTING
        id         = sy-msgid
        number     = sy-msgno
        language   = sy-langu
        textformat = 'RTF'
        message_v1 = sy-msgv1
      IMPORTING
        message    = es_message.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = es_message.

  ENDIF.





ENDMETHOD.

METHOD varient_bom_validation .
  DATA lo_nd_mast TYPE REF TO if_wd_context_node.

  DATA lo_el_mast TYPE REF TO if_wd_context_element.
  DATA ls_mast TYPE wd_this->element_mast.

  DATA lo_nd_var_matnr TYPE REF TO if_wd_context_node.

  DATA lo_el_var_matnr TYPE REF TO if_wd_context_element.
  DATA ls_var_matnr TYPE wd_this->element_var_matnr.

  DATA lo_api_controller     TYPE REF TO if_wd_controller.
  DATA lo_message_manager    TYPE REF TO if_wd_message_manager.

  DATA lv_count TYPE int4.
  DATA lv_plnt_err TYPE string.

  DATA lv_src_meins TYPE meins.
  DATA lv_det_meins TYPE meins.

  lo_api_controller ?= wd_this->wd_get_api( ).

  CALL METHOD lo_api_controller->get_message_manager
    RECEIVING
      message_manager = lo_message_manager.

  lo_nd_var_matnr = wd_context->get_child_node( name = wd_this->wdctx_var_matnr ).

  lo_el_var_matnr = lo_nd_var_matnr->get_element( ).

  lo_nd_mast = wd_context->get_child_node( name = wd_this->wdctx_mast ).

  lo_el_mast = lo_nd_mast->get_element( ).

  lo_el_mast->get_static_attributes(
    IMPORTING
      static_attributes = ls_mast ).

  lo_el_var_matnr->get_static_attributes(
  IMPORTING
  static_attributes = ls_var_matnr ).

  IF ls_var_matnr-matnr IS INITIAL.
    CALL METHOD lo_message_manager->report_attribute_error_message
      EXPORTING
        message_text   = 'Please enter varient BOM'
        attribute_name = 'MATNR'
        element        = lo_el_var_matnr.
    ev_err = abap_true.
    EXIT.
  ENDIF.

  IF ls_var_matnr-matnr IS NOT INITIAL.
    SELECT COUNT(*)
      FROM mara
      INTO lv_count
      WHERE matnr = ls_var_matnr-matnr.
    IF lv_count = 0.
      CALL METHOD lo_message_manager->report_attribute_error_message
        EXPORTING
          message_text   = 'Please enter valid Material Number'
          attribute_name = 'MATNR'
          element        = lo_el_var_matnr.
      ev_err = abap_true.
      EXIT.
    ENDIF.
  ENDIF.
  "Check BOM not exists in source material.
  SELECT COUNT(*)
    FROM mast
    INTO lv_count
    WHERE matnr = ls_var_matnr-matnr.

  IF lv_count EQ 0.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = 'BOM not found for this material/plant/usage'.
    ev_err = abap_true.
    EXIT.
  ENDIF.
  "End

  "Check both source and destination material are in same plant.
  CLEAR lv_count.
  SELECT COUNT(*)
    FROM marc
    INTO lv_count
    WHERE matnr = ls_var_matnr-matnr AND werks = ls_mast-werks.

  IF lv_count EQ 0.
    CONCATENATE 'Material' ls_var_matnr-matnr 'not maintained in plant' ls_mast-werks
    INTO lv_plnt_err SEPARATED BY space.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = lv_plnt_err.

    ev_err = abap_true.
  ENDIF.
  "End

  "Check weather Multiple BOM exists in source material.
  CLEAR: lv_plnt_err,lv_count.
  SELECT COUNT(*)
    FROM mast
    INTO lv_count
    WHERE matnr = ls_mast-matnr
    AND werks = ls_mast-werks.

  IF lv_count GT 1.

    CONCATENATE 'Multi-level BOM already exists for material' ls_mast-matnr
    INTO lv_plnt_err SEPARATED BY space.
    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = lv_plnt_err.
    ev_err = abap_true.
    EXIT.
  ENDIF.
  "End

  "Check weather Source unit of Measure same as Dest unit of Measure.
  CLEAR: lv_plnt_err , lv_count.
  SELECT SINGLE meins
    INTO lv_src_meins
    FROM mara
    WHERE matnr = ls_var_matnr-matnr.

  SELECT SINGLE meins
    INTO lv_det_meins
    FROM mara
    WHERE matnr = ls_mast-matnr.

  IF lv_src_meins NE lv_det_meins.
    CONCATENATE 'Base unit of measure (' lv_det_meins '/' lv_src_meins
    ') for the materials are different' INTO lv_plnt_err SEPARATED BY space.

    CALL METHOD lo_message_manager->report_error_message
      EXPORTING
        message_text = lv_plnt_err.
    ev_err = abap_true.
    EXIT.
  ENDIF.

ENDMETHOD.

endclass.
 