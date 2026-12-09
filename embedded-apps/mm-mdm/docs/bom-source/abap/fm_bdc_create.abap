FUNCTION /INOWITS/MB_BDC_CREATE
  IMPORTING
    VALUE(CTU) LIKE APQI-PUTACTIVE DEFAULT 'X'
    VALUE(MODE) LIKE APQI-PUTACTIVE DEFAULT 'N'
    VALUE(UPDATE) LIKE APQI-PUTACTIVE DEFAULT 'L'
    VALUE(GROUP) LIKE APQI-GROUPID OPTIONAL
    VALUE(USER) LIKE APQI-USERID OPTIONAL
    VALUE(KEEP) LIKE APQI-QERASE OPTIONAL
    VALUE(HOLDDATE) LIKE APQI-STARTDATE OPTIONAL
    VALUE(NODATA) LIKE APQI-PUTACTIVE DEFAULT '/'
    VALUE(MATNR_001) LIKE BDCDATA-FVAL
    VALUE(WERKS_002) LIKE BDCDATA-FVAL
    VALUE(STLAN_003) LIKE BDCDATA-FVAL
    VALUE(DATUV_004) LIKE BDCDATA-FVAL DEFAULT SY-DATUM
    VALUE(ZTEXT_005) LIKE BDCDATA-FVAL
    VALUE(BMENG_006) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(STLST_007) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(EXSTL_008) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(LABOR_009) LIKE BDCDATA-FVAL DEFAULT '001'
    VALUE(EXSTL_010) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(ZTEXT_011) LIKE BDCDATA-FVAL DEFAULT 'TESTS BY'
    VALUE(BMENG_012) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(STLST_013) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(EXSTL_014) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(DOKAR_01_015) LIKE BDCDATA-FVAL DEFAULT 'TST'
    VALUE(DOKNR_01_016) LIKE BDCDATA-FVAL DEFAULT 'ZNG-10000000005'
    VALUE(GF_ALLE_017) LIKE BDCDATA-FVAL DEFAULT 'X'
    VALUE(EXSTL_018) LIKE BDCDATA-FVAL DEFAULT '1'
    VALUE(GF_ALLE_019) LIKE BDCDATA-FVAL DEFAULT 'X'
  EXPORTING
    VALUE(SUBRC) LIKE SYST-SUBRC
  TABLES
    MESSTAB LIKE BDCMSGCOLL OPTIONAL.




subrc = 0.

perform bdc_nodata      using NODATA.

perform open_group      using GROUP USER KEEP HOLDDATE CTU.

perform bdc_dynpro      using 'SAPLCSDI' '0100'.
perform bdc_field       using 'BDC_CURSOR'
                              'RC29N-STLAN'.
perform bdc_field       using 'BDC_OKCODE'
                              '/00'.
perform bdc_field       using 'RC29N-MATNR'
                              MATNR_001.
perform bdc_field       using 'RC29N-WERKS'
                              WERKS_002.
perform bdc_field       using 'RC29N-STLAN'
                              STLAN_003.
perform bdc_field       using 'RC29N-DATUV'
                              DATUV_004.
perform bdc_dynpro      using 'SAPLCSDI' '0110'.
perform bdc_field       using 'BDC_OKCODE'
                              '/00'.
perform bdc_field       using 'RC29K-ZTEXT'
                              ZTEXT_005.
perform bdc_field       using 'RC29K-BMENG'
                              BMENG_006.
perform bdc_field       using 'RC29K-STLST'
                              STLST_007.
perform bdc_field       using 'BDC_CURSOR'
                              'RC29K-EXSTL'.
perform bdc_field       using 'RC29K-EXSTL'
                              EXSTL_008.
perform bdc_dynpro      using 'SAPLCSDI' '0111'.
perform bdc_field       using 'BDC_CURSOR'
                              'RC29K-LABOR'.
perform bdc_field       using 'BDC_OKCODE'
                              '/00'.
perform bdc_field       using 'RC29K-LABOR'
                              LABOR_009.
perform bdc_dynpro      using 'SAPLCSDI' '0140'.
perform bdc_field       using 'BDC_CURSOR'
                              'RC29P-POSNR(01)'.
perform bdc_field       using 'BDC_OKCODE'
                              '=KALL'.
perform bdc_dynpro      using 'SAPLCSDI' '2110'.
perform bdc_field       using 'BDC_OKCODE'
                              '=KDOC'.
perform bdc_field       using 'BDC_CURSOR'
                              'RC29K-EXSTL'.
perform bdc_field       using 'RC29K-EXSTL'
                              EXSTL_010.
perform bdc_field       using 'RC29K-ZTEXT'
                              ZTEXT_011.
perform bdc_field       using 'RC29K-BMENG'
                              BMENG_012.
perform bdc_field       using 'RC29K-STLST'
                              STLST_013.
perform bdc_dynpro      using 'SAPLCSDI' '2110'.
perform bdc_field       using 'BDC_OKCODE'
                              '/00'.
perform bdc_field       using 'RC29K-EXSTL'
                              EXSTL_014.
perform bdc_field       using 'BDC_CURSOR'
                              'DRAW-DOKNR(01)'.
perform bdc_field       using 'DRAW-DOKAR(01)'
                              DOKAR_01_015.
perform bdc_field       using 'DRAW-DOKNR(01)'
                              DOKNR_01_016.
perform bdc_field       using 'GF_ALLE'
                              GF_ALLE_017.
perform bdc_dynpro      using 'SAPLCSDI' '2110'.
perform bdc_field       using 'BDC_OKCODE'
                              '=FCBU'.
perform bdc_field       using 'RC29K-EXSTL'
                              EXSTL_018.
perform bdc_field       using 'BDC_CURSOR'
                              'DRAW-DOKNR(01)'.
perform bdc_field       using 'GF_ALLE'
                              GF_ALLE_019.
perform bdc_transaction tables messtab
using                         'CS01'
                              CTU
                              MODE
                              UPDATE.
if sy-subrc <> 0.
  subrc = sy-subrc.
  exit.
endif.

perform close_group using     CTU.





ENDFUNCTION.
INCLUDE BDCRECXY .