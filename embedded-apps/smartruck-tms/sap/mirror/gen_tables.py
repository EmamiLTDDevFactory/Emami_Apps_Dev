import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tables import TABLES
# generates ZCL_ZTMS_MKT: a throwaway classrun that creates the mirror tables (ADT cannot create tables): DDIF_TABL_PUT + TR_TADIR_INTERFACE + TRINT_APPEND_COMM + DDIF_TABL_ACTIVATE
L = ['CLASS zcl_ztms_mkt DEFINITION PUBLIC FINAL CREATE PUBLIC.', '  PUBLIC SECTION.', '    INTERFACES if_oo_adt_classrun.', '  PRIVATE SECTION.',
     '    METHODS mk IMPORTING iv_tab TYPE tabname iv_text TYPE as4text it_fld TYPE string_table RETURNING VALUE(rv_log) TYPE string.', 'ENDCLASS.', '', 'CLASS zcl_ztms_mkt IMPLEMENTATION.',
     '  METHOD mk.', '    DATA: ls_h TYPE dd02v, ls_t TYPE dd09v, lt_f TYPE STANDARD TABLE OF dd03p WITH DEFAULT KEY, ls_f TYPE dd03p, lv_rc TYPE sy-subrc,',
     '          lv_pos TYPE i, lv_task TYPE trkorr VALUE \'EDSK9B0EM4\', lt_objs TYPE STANDARD TABLE OF e071 WITH DEFAULT KEY.',
     '    ls_h-tabname = iv_tab. ls_h-ddlanguage = \'E\'. ls_h-tabclass = \'TRANSP\'. ls_h-ddtext = iv_text. ls_h-contflag = \'A\'. ls_h-mainflag = \'X\'.',
     '    ls_t-tabname = iv_tab. ls_t-tabkat = \'0\'. ls_t-tabart = \'APPL1\'. ls_t-bufallow = \'N\'.',
     '    ls_f-tabname = iv_tab. ls_f-fieldname = \'MANDT\'. ls_f-position = 1. ls_f-keyflag = \'X\'. ls_f-datatype = \'CLNT\'. ls_f-leng = 3. ls_f-inttype = \'C\'. ls_f-intlen = 6. ls_f-notnull = \'X\'. ls_f-comptype = \'E\'. ls_f-rollname = \'MANDT\'.',
     '    APPEND ls_f TO lt_f. lv_pos = 1.',
     '    LOOP AT it_fld INTO DATA(lv_fld).',
     '      SPLIT lv_fld AT \'|\' INTO DATA(lv_n) DATA(lv_ty) DATA(lv_len) DATA(lv_dec) DATA(lv_key).',
     '      lv_pos = lv_pos + 1. CLEAR ls_f.',
     '      ls_f-tabname = iv_tab. ls_f-fieldname = to_upper( lv_n ). ls_f-position = lv_pos. ls_f-keyflag = lv_key. ls_f-notnull = lv_key. ls_f-datatype = lv_ty. ls_f-leng = lv_len. ls_f-decimals = lv_dec.',
     '      CASE lv_ty.', '        WHEN \'CHAR\' OR \'NUMC\'. ls_f-inttype = COND #( WHEN lv_ty = \'CHAR\' THEN \'C\' ELSE \'N\' ). ls_f-intlen = ls_f-leng * 2.',
     '        WHEN \'DEC\'. ls_f-inttype = \'P\'. ls_f-intlen = ( ls_f-leng + 1 ) / 2 + 0. ls_f-intlen = ( CONV i( lv_len ) + 2 ) / 2.',
     '        WHEN \'STRG\'. ls_f-inttype = \'g\'. ls_f-intlen = 8. ls_f-leng = 0.', '      ENDCASE.', '      APPEND ls_f TO lt_f.', '    ENDLOOP.',
     '    CALL FUNCTION \'DDIF_TABL_PUT\' EXPORTING name = iv_tab dd02v_wa = ls_h dd09l_wa = ls_t TABLES dd03p_tab = lt_f EXCEPTIONS tabl_not_found = 1 name_inconsistent = 2 tabl_inconsistent = 3 put_failure = 4 put_refused = 5 OTHERS = 6.',
     '    lv_rc = sy-subrc. rv_log = rv_log && |{ iv_tab } put rc { lv_rc };|. IF lv_rc <> 0. RETURN. ENDIF.',
     '    CALL FUNCTION \'TR_TADIR_INTERFACE\' EXPORTING wi_test_modus = space wi_tadir_pgmid = \'R3TR\' wi_tadir_object = \'TABL\' wi_tadir_obj_name = CONV sobj_name( iv_tab ) wi_tadir_devclass = \'ZEMAMI\' EXCEPTIONS OTHERS = 1.',
     '    rv_log = rv_log && |{ iv_tab } tadir rc { sy-subrc };|.',
     '    APPEND VALUE #( pgmid = \'R3TR\' object = \'TABL\' obj_name = iv_tab ) TO lt_objs.',
     '    CALL FUNCTION \'TRINT_APPEND_COMM\' EXPORTING wi_exclusive = space wi_sel_e071 = \'X\' wi_trkorr = lv_task TABLES wt_e071 = lt_objs EXCEPTIONS OTHERS = 1.',
     '    rv_log = rv_log && |{ iv_tab } append rc { sy-subrc };|.',
     '    CALL FUNCTION \'DDIF_TABL_ACTIVATE\' EXPORTING name = iv_tab auth_chk = space prid = 0 IMPORTING rc = lv_rc EXCEPTIONS not_found = 1 put_failure = 2 OTHERS = 3.',
     '    rv_log = rv_log && |{ iv_tab } activate rc { lv_rc } / { sy-subrc };|.', '    COMMIT WORK.', '  ENDMETHOD.', '',
     '  METHOD if_oo_adt_classrun~main.']
ONLY = sys.argv[1:]
for t, (txt, flds) in TABLES.items():
    if ONLY and t not in ONLY: continue
    L.append("    out->write( mk( iv_tab = '%s' iv_text = '%s'" % (t, txt))
    L.append("        it_fld = VALUE #(")
    for (n, ty, ln, dc, k) in flds:
        L.append("          ( `%s|%s|%d|%d|%s` )" % (n, ty, ln, dc, 'X' if k else ''))
    L.append("        ) ) ).")
L += ['  ENDMETHOD.', 'ENDCLASS.', '']
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zcl_ztms_mkt.abap'), 'w').write('\n'.join(L))
print('ok', len(TABLES))
