class /INOWITS/MASS_CNG definition
  public
  final
  create public .

public section.

  methods CREATE_DATA
    importing
      value(IV_APP_TYP) type /INOWITS/MDM_APP_ID
      !IV_TYPE1 type STRING optional
      !IV_TYPE2 type STRING optional
      !IV_TYPE3 type STRING optional
      !IT_TAB_DET type TABLE optional
      !IV_TABNAME type CHAR10
      !LV_TRANS type /INOWITS/TRANSID optional
      !IT_STPO_DEL type /INOWITS/MBX_DEL_TT optional
    exporting
      !EV_TRANSID type /INOWITS/TRANSID .
  methods UPDATE_DATA .
  methods STND_UPDATE
    importing
      value(IV_TRANSID) type /INOWITS/TRANSID
      value(IV_APP_TYP) type /INOWITS/MDM_APP_ID
      !IV_TYPE1 type MARA-MTART optional
      !IV_TYPE2 type STRING optional
      !IV_TYPE3 type STRING optional
      !IV_WERKS type WERKS_D optional
    exporting
      !EV_VEN type LIFNR
      !ET_RETURN type BAPIRET2_T
      !ET_MASS_NO type /INOWITS/MDM_MASS_NO_TT .
  methods READ_DATA
    importing
      !IV_TRANSID type /INOWITS/TRANSID
      !IV_APP_TYP type /INOWITS/MDM_APP_ID
      !IV_TYPE1 type STRING optional
      !IV_TYPE2 type STRING optional
      !IV_TYPE3 type STRING optional
    exporting
      !ET_TAB_DET type TABLE
      !ES_RETURN type BAPIRETURN
      !IT_MMX type /INOWITS/MDM_MMX_TT
      !ET_STPO_DEL type /INOWITS/MBX_DEL_TT .
protected section.
private section.
ENDCLASS.



CLASS /INOWITS/MASS_CNG IMPLEMENTATION.


  METHOD create_data.

    DATA lv_trans_id              TYPE              /inowits/transid.
    DATA lv_transid_cmn           TYPE              /inowits/transid.
    DATA lv_app_id                TYPE              /inowits/m_trans-app_id.
    DATA lv_struc_nam             TYPE              string.
    DATA lv_ktokd                 TYPE              ktokd.
    DATA lv_flag_check            TYPE              boolean.

    DATA lt_mara      TYPE TABLE OF   mara.
    DATA lt_marc      TYPE TABLE OF   marc.
    DATA lt_mard      TYPE TABLE OF   mard.
    DATA lt_mbew      TYPE TABLE OF   mbew.
    DATA lt_mcha      TYPE TABLE OF   mcha.
    DATA lt_mean      TYPE TABLE OF   mean.
    DATA lt_mkal      TYPE TABLE OF   mkal.
    DATA lt_mlan      TYPE TABLE OF   mlan.
    DATA lt_mlgn      TYPE TABLE OF   mlgn.
    DATA lt_mlgt      TYPE TABLE OF   mlgt.
    DATA lt_mver      TYPE TABLE OF   mver.
    DATA lt_mvke      TYPE TABLE OF   mvke.
    DATA lt_prop      TYPE TABLE OF   prop.
    DATA lt_wrpl      TYPE TABLE OF   wrpl.
    DATA lt_mapr      TYPE TABLE OF   mapr.
    DATA lt_mape      TYPE TABLE OF   mape.
    DATA lt_makt      TYPE TABLE OF   makt.
    DATA lt_maex      TYPE TABLE OF   maex.
    DATA lt_draw      TYPE TABLE OF   draw.
    DATA lt_marm      TYPE TABLE OF   marm.
    DATA lt_stax      TYPE TABLE OF   stax.
    DATA lt_qmat      TYPE TABLE OF   qmat.
    DATA lt_mfhm      TYPE TABLE OF   mfhm.

*    Added by vishali

    DATA lt_stko TYPE TABLE OF stko.
    DATA lt_stpo TYPE TABLE OF stpo.
    DATA lt_mast TYPE TABLE OF mast.
    DATA lt_stpo_del TYPE TABLE OF /inowits/mbx_del.
    DATA ls_stpo_del TYPE /inowits/mbx_del.
    DATA ls_stpo_del_1 TYPE /inowits/mbx_del_st.
    DATA lv_s_no TYPE i .


    DATA ls_mara      TYPE              /inowits/mm_mara.
    DATA ls_marc      TYPE              /inowits/mm_marc.
    DATA ls_mard      TYPE              /inowits/mm_mard.
    DATA ls_mbew      TYPE              /inowits/mm_mbew.
    DATA ls_mcha      TYPE              /inowits/mm_mcha.
    DATA ls_mean      TYPE              /inowits/mm_mean.
    DATA ls_mkal      TYPE              /inowits/mm_mkal.
    DATA ls_mlan      TYPE              /inowits/mm_mlan.
    DATA ls_mlgn      TYPE              /inowits/mm_mlgn.
    DATA ls_mlgt      TYPE              /inowits/mm_mlgt.
    DATA ls_mver      TYPE              /inowits/mm_mver.
    DATA ls_mvke      TYPE              /inowits/mm_mvke.
    DATA ls_prop      TYPE              /inowits/mm_prop.
    DATA ls_wrpl      TYPE              /inowits/mm_wrpl.
    DATA ls_mapr      TYPE              /inowits/mm_mapr.
    DATA ls_mape      TYPE              /inowits/mm_mape.
    DATA ls_makt      TYPE              /inowits/mm_makt.
    DATA ls_maex      TYPE              /inowits/mm_maex.
    DATA ls_draw      TYPE              /inowits/mm_draw.
    DATA ls_marm      TYPE              /inowits/mm_marm.
    DATA ls_stax      TYPE              /inowits/mm_stax.
    DATA ls_qmat      TYPE              /inowits/mm_qmat.
    DATA ls_mfhm      TYPE              /inowits/mm_mfhm.
    DATA lt_mass_t                TYPE TABLE OF     /inowits/mass_t.
    DATA ls_mass_t                TYPE              /inowits/mass_t.

*    added by vishali

    DATA ls_mast TYPE  /inowits/mb_mast.
    DATA ls_stpo TYPE /inowits/mb_stpo.
    DATA ls_stko TYPE /inowits/mb_stko.

    DATA lv_query    TYPE string.
    DATA lv_query1    TYPE string.

    CONSTANTS c_m                 TYPE              char1 VALUE 'M'.
    CONSTANTS c_b                 TYPE              char1 VALUE 'B'.

    FIELD-SYMBOLS <fs_tab>        TYPE              any.
    FIELD-SYMBOLS <fs_stru>       TYPE              any.
    FIELD-SYMBOLS <fs_tab1>       TYPE              any.
    FIELD-SYMBOLS <lv_value>      TYPE              any.
    FIELD-SYMBOLS <lv_value4>      TYPE              any.

    FIELD-SYMBOLS <fs_get>        TYPE              any.
    FIELD-SYMBOLS <fs_set>        TYPE              any.

    IF lv_trans IS INITIAL.

      CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE'
        EXPORTING
          iv_app_id   = iv_app_typ
        IMPORTING
          ev_trans_id = lv_transid_cmn.

      ev_transid = lv_transid_cmn.

    ELSE.

      lv_transid_cmn = lv_trans.
      ev_transid     = lv_trans.

    ENDIF.

    DELETE FROM /inowits/mass_t WHERE transid EQ lv_transid_cmn.

    DELETE FROM /inowits/mbx_del WHERE transid EQ lv_transid_cmn.
    CLEAR lv_s_no.
    IF it_stpo_del IS NOT INITIAL.
      LOOP AT it_stpo_del INTO ls_stpo_del_1.

        lv_s_no = lv_s_no + 1.
        MOVE-CORRESPONDING ls_stpo_del_1 TO ls_stpo_del.
        MOVE lv_transid_cmn TO ls_stpo_del-transid.
        MOVE lv_s_no TO ls_stpo_del-s_no.
        APPEND ls_stpo_del TO lt_stpo_del.
      ENDLOOP.

      MODIFY /inowits/mbx_del FROM TABLE lt_stpo_del.

    ENDIF.

    IF iv_app_typ NE 'MBX'.

      MOVE  'matnr = it_tab_det-matnr' TO lv_query.

      SELECT * FROM mara
               INTO TABLE lt_mara
               FOR ALL ENTRIES IN it_tab_det
               WHERE (lv_query) .

      CASE iv_tabname.
        WHEN 'MARA'.

          SELECT * FROM mara
                   INTO TABLE lt_mara
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'MARC'.

          MOVE  'werks = it_tab_det-werks' TO lv_query1.

          SELECT * FROM marc
                   INTO TABLE lt_marc
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query)
                   AND (lv_query1).

        WHEN 'MARD'.

          SELECT * FROM mard
                   INTO TABLE lt_mard
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MARC'.

          MOVE  'werks = it_tab_det-werks' TO lv_query1.

          SELECT * FROM marc
                   INTO TABLE lt_marc
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query)
                   AND (lv_query1).

        WHEN 'MBEW'.

          SELECT * FROM mbew
                   INTO TABLE lt_mbew
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'MCHA'.

          SELECT * FROM mcha
                   INTO TABLE lt_mcha
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MEAN'.

          SELECT * FROM mean
                   INTO TABLE lt_mean
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MKAL'.

          SELECT * FROM mkal
                   INTO TABLE lt_mkal
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MLAN'.

          SELECT * FROM mlan
                   INTO TABLE lt_mlan
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MLGN'.

          SELECT * FROM mlgn
                   INTO TABLE lt_mlgn
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MLGT'.

          SELECT * FROM mlgt
                   INTO TABLE lt_mlgt
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MVER'.

          SELECT * FROM mver
                   INTO TABLE lt_mver
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MVKE'.

          SELECT * FROM mvke
                   INTO TABLE lt_mvke
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'PROP'.

          SELECT * FROM prop
                   INTO TABLE lt_prop
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'WRPL'.

          SELECT * FROM wrpl
                   INTO TABLE lt_wrpl
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MAPR'.

          SELECT * FROM mapr
                   INTO TABLE lt_mapr
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MAPE'.

          SELECT * FROM mape
                   INTO TABLE lt_mape
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'MAKT'.

          SELECT * FROM makt
                   INTO TABLE lt_makt
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MAEX'.

          SELECT * FROM maex
                   INTO TABLE lt_maex
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'DRAW'.

          SELECT * FROM draw
                   INTO TABLE lt_draw
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .
        WHEN 'MARM'.

          SELECT * FROM marm
                   INTO TABLE lt_marm
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'QMAT'.

          SELECT * FROM qmat
                   INTO TABLE lt_qmat
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN OTHERS.
      ENDCASE.

    ELSEIF iv_app_typ EQ 'MBX'.  "added by vishali

      MOVE  'stlnr = it_tab_det-stlnr' TO lv_query.

      SELECT * FROM mast
               INTO TABLE lt_mast
               FOR ALL ENTRIES IN it_tab_det
               WHERE (lv_query) .

      CASE iv_tabname.

        WHEN 'MAST'.

          SELECT * FROM mast
                   INTO TABLE lt_mast
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'STKO'.

          SELECT * FROM stko
                   INTO TABLE lt_stko
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN 'STPO'.

          SELECT * FROM stpo
                   INTO TABLE lt_stpo
                   FOR ALL ENTRIES IN it_tab_det
                   WHERE (lv_query) .

        WHEN OTHERS.
      ENDCASE.

    ENDIF.

    LOOP AT it_tab_det ASSIGNING <fs_tab>.

      AT FIRST.
        MOVE lv_transid_cmn TO lv_trans_id.
      ENDAT.

      CONCATENATE 'LS_'
            iv_tabname
       INTO lv_struc_nam.

      CONDENSE lv_struc_nam NO-GAPS.
      ASSIGN (lv_struc_nam) TO <fs_tab1>.
      MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.

      IF iv_app_typ NE 'MBX'.

        IF ls_mara IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mara-transid.

          READ TABLE lt_mara INTO DATA(ls_mara1) WITH KEY matnr = ls_mara-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mara1 TO ls_mara.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mm_mara FROM ls_mara.
          CLEAR ls_mara.

        ELSE.

          MOVE lv_trans_id TO ls_mara-transid.

          ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_tab> TO <lv_value>.

          IF <lv_value> IS ASSIGNED.

            READ TABLE lt_mara INTO ls_mara1 WITH KEY matnr = <lv_value>.

            IF sy-subrc EQ 0.
              MOVE-CORRESPONDING ls_mara1 TO ls_mara.
            ENDIF.

            MODIFY /inowits/mm_mara FROM ls_mara.
            CLEAR ls_mara.
          ENDIF.

        ENDIF.

        IF ls_marc IS NOT INITIAL.

          MOVE lv_trans_id TO ls_marc-transid.

          READ TABLE lt_marc INTO DATA(ls_marc1) WITH KEY matnr = ls_marc-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_marc1 TO ls_marc.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mm_marc FROM ls_marc.

        ENDIF.

        "Code add by Munna Mishra on 4-03-2015"
        IF ls_mard IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mard-transid.
          READ TABLE lt_mard INTO DATA(ls_mard1) WITH KEY matnr = ls_mard-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mard1 TO ls_mard.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mm_mard FROM ls_mard.

        ENDIF.

        IF ls_mbew IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mbew-transid.
          READ TABLE lt_mbew INTO DATA(ls_mbew1) WITH KEY matnr = ls_mbew-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mbew1 TO ls_mbew.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mm_mbew FROM ls_mbew.

        ENDIF.

        IF  ls_mcha IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mcha-transid.

          READ TABLE lt_mcha INTO DATA(ls_mcha1) WITH KEY matnr = ls_mcha-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mcha1 TO ls_mcha.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.

          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mcha FROM ls_mcha.

        ENDIF.

        IF ls_mean IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mean-transid.
          READ TABLE lt_mean INTO DATA(ls_mean1) WITH KEY matnr = ls_mean-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mean1 TO ls_mean.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mean FROM ls_mean.

        ENDIF.

        IF ls_mkal IS NOT INITIAL.


          MOVE lv_trans_id TO ls_mkal-transid.
          READ TABLE lt_mkal INTO DATA(ls_mkal1) WITH KEY matnr = ls_mbew-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mkal1 TO ls_mkal.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mkal FROM ls_mkal.

        ENDIF.


        IF ls_mlan IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mlan-transid.
          READ TABLE lt_mlan INTO DATA(ls_mlan1) WITH KEY matnr = ls_mlan-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mlan1 TO ls_mlan.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mlan FROM ls_mlan.

        ENDIF.

        IF  ls_mlgn IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mlgn-transid.
          READ TABLE lt_mlgn INTO DATA(ls_mlgn1) WITH KEY matnr = ls_mlgn-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mlgn1 TO ls_mlgn.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mlgn FROM ls_mlgn.

        ENDIF.

        IF ls_mlgt IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mlgt-transid.
          READ TABLE lt_mlgt INTO DATA(ls_mlgt1) WITH KEY matnr = ls_mlgt-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mlgt1 TO ls_mlgt.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mlgt FROM ls_mlgt.

        ENDIF.


        IF ls_mver IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mver-transid.
          READ TABLE lt_mver INTO DATA(ls_mver1) WITH KEY matnr = ls_mver-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mver1 TO ls_mver.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mver FROM ls_mver.

        ENDIF.

        IF  ls_mvke IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mvke-transid.
          READ TABLE lt_mvke INTO DATA(ls_mvke1) WITH KEY matnr = ls_mvke-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mvke1 TO ls_mvke.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mvke FROM ls_mvke.

        ENDIF.

        IF ls_prop IS NOT INITIAL.

          MOVE lv_trans_id TO ls_prop-transid.
***        READ TABLE lt_prop INTO DATA(ls_prop1) WITH KEY matnr = ls_prop-matnr.
***        IF sy-subrc EQ 0.
***          MOVE-CORRESPONDING ls_prop1 TO ls_prop.
***        ENDIF.
***        MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
***        UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_prop FROM ls_prop.

        ENDIF.

        IF ls_wrpl IS NOT INITIAL.

          MOVE lv_trans_id TO ls_wrpl-transid.
          READ TABLE lt_wrpl INTO DATA(ls_wrpl1) WITH KEY matnr = ls_wrpl-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_wrpl1 TO ls_wrpl.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_wrpl FROM ls_wrpl.

        ENDIF.

        IF ls_mapr IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mapr-transid.
          READ TABLE lt_mapr INTO DATA(ls_mapr1) WITH KEY matnr = ls_mapr-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mapr1 TO ls_mapr.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mapr FROM ls_mapr.

        ENDIF.

        IF ls_mape IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mape-transid.
          READ TABLE lt_mape INTO DATA(ls_mape1) WITH KEY matnr = ls_mape-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mape1 TO ls_mape.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mape FROM ls_mape.

        ENDIF.

        IF ls_makt IS NOT INITIAL.

          MOVE lv_trans_id TO ls_makt-transid.
          READ TABLE lt_makt INTO DATA(ls_makt1) WITH KEY matnr = ls_makt-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_makt1 TO ls_makt.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_makt FROM ls_makt.

        ENDIF.

        IF ls_maex IS NOT INITIAL.

          MOVE lv_trans_id TO ls_maex-transid.
          READ TABLE lt_maex INTO DATA(ls_maex1) WITH KEY matnr = ls_maex-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_maex1 TO ls_maex.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_maex FROM ls_maex.

        ENDIF.

        IF ls_draw IS NOT INITIAL.

          MOVE lv_trans_id TO ls_draw-transid.
**        READ TABLE lt_draw INTO DATA(ls_draw1) WITH KEY matnr = ls_draw-matnr.
**        IF sy-subrc EQ 0.
**          MOVE-CORRESPONDING ls_draw1 TO ls_draw.
**        ENDIF.
**        MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
**        UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_draw FROM ls_draw.

        ENDIF.

        IF ls_mfhm IS NOT INITIAL.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = ls_mfhm-planv
            IMPORTING
              output = ls_mfhm-planv.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = ls_mfhm-bzoffb
            IMPORTING
              output = ls_mfhm-bzoffb.

          CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
            EXPORTING
              input  = ls_mfhm-bzoffe
            IMPORTING
              output = ls_mfhm-bzoffe.


          MOVE lv_trans_id TO ls_mfhm-transid.
          READ TABLE lt_mfhm INTO DATA(ls_mfhm1) WITH KEY matnr = ls_mfhm-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mfhm1 TO ls_mfhm.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_mfhm FROM ls_mfhm.

        ENDIF.

        IF ls_qmat IS NOT INITIAL.

          MOVE lv_trans_id TO ls_qmat-transid.
          MOVE ls_mara-matnr TO ls_qmat-matnr.
          MOVE ls_marc-werks TO ls_qmat-werks.
          READ TABLE lt_qmat INTO DATA(ls_qmat1) WITH KEY matnr = ls_qmat-matnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_qmat1 TO ls_qmat.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.
          MODIFY /inowits/mm_qmat FROM ls_qmat.

        ENDIF.

        IF ls_stax IS NOT INITIAL.   "aDDED ON 10.5.2016

          MOVE lv_trans_id TO ls_stax-transid.
          MOVE 1 TO ls_stax-sr_no.
          MODIFY /inowits/mm_stax FROM ls_stax.

        ENDIF.

        IF ls_marm IS NOT INITIAL. "ADDED ON 12.03.2016

*          MOVE-CORRESPONDING ls_MARA TO ls_MARM.
          MOVE lv_trans_id TO ls_marm-transid.

          IF ls_marm-meinh IS INITIAL.
            MOVE ls_mara-meins TO ls_marm-meinh.
          ENDIF.

          IF ls_marm-gewei IS INITIAL.
            MOVE ls_mara-gewei TO ls_marm-gewei.
          ENDIF.

          IF ls_marm-ean11 IS INITIAL.
            MOVE ls_mara-ean11 TO ls_marm-ean11.
          ENDIF.

          IF ls_marm-numtp IS INITIAL.
            MOVE ls_mara-numtp TO ls_marm-numtp.
          ENDIF.

          IF ls_marm-laeng IS INITIAL.
            MOVE ls_mara-laeng TO ls_marm-laeng.
          ENDIF.

          IF ls_marm-breit IS INITIAL.
            MOVE ls_mara-breit TO ls_marm-breit.
          ENDIF.

          IF ls_marm-hoehe IS INITIAL.
            MOVE ls_mara-hoehe TO ls_marm-hoehe.
          ENDIF.

          IF ls_marm-meabm IS INITIAL.
            MOVE ls_mara-meabm TO ls_marm-meabm.
          ENDIF.

          IF ls_marm-volum IS INITIAL.
            MOVE ls_mara-volum TO ls_marm-volum.
          ENDIF.

          IF ls_marm-voleh IS INITIAL.
            MOVE ls_mara-voleh TO ls_marm-voleh.
          ENDIF.

          READ TABLE lt_marm INTO DATA(ls_marm1) WITH KEY matnr = ls_marm-matnr
                                                          MEINH = LS_MARM-MEINH.      "ADDED BY ABHISHEK ON 05.12.2023
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_marm1 TO ls_marm.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mm_marm FROM ls_marm.

          CLEAR :ls_marm.
        ENDIF.

      ELSEIF iv_app_typ EQ 'MBX'.  "added by vishali

        IF ls_mast IS NOT INITIAL.

          MOVE lv_trans_id TO ls_mast-transid.
          DELETE FROM /inowits/mb_mast WHERE transid EQ lv_trans_id.

          READ TABLE lt_mast INTO DATA(ls_mast1) WITH KEY stlnr = ls_mast-stlnr
                                                          stlal = ls_mast-stlal.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_mast1 TO ls_mast.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mb_mast FROM ls_mast.
          CLEAR ls_mast.

        ELSE.

          MOVE lv_trans_id TO ls_mast-transid.
          DELETE FROM /inowits/mb_mast WHERE transid EQ lv_trans_id.

          ASSIGN COMPONENT 'MATNR' OF STRUCTURE <fs_tab> TO <lv_value>.
*          ASSIGN COMPONENT 'STLNR' OF STRUCTURE <fs_tab> TO <lv_value>.
          ASSIGN COMPONENT 'STLAL' OF STRUCTURE <fs_tab> TO <lv_value4>.

          IF <lv_value> IS ASSIGNED AND <lv_value4> IS ASSIGNED.


            READ TABLE lt_mast INTO ls_mast1 WITH KEY matnr = <lv_value>
                                                      stlal = <lv_value4>.
            IF sy-subrc EQ 0.
              MOVE-CORRESPONDING ls_mast1 TO ls_mast.
            ENDIF.

            MODIFY /inowits/mb_mast FROM ls_mast.
            CLEAR ls_mast.
          ENDIF.

        ENDIF.

        IF ls_stpo IS NOT INITIAL.

          MOVE lv_trans_id TO ls_stpo-transid.
          DELETE FROM /inowits/mb_stpo WHERE transid EQ lv_trans_id.

          READ TABLE lt_stpo INTO DATA(ls_stpo1) WITH KEY stlnr = ls_stpo-stlnr.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_stpo1 TO ls_stpo.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mb_stpo FROM ls_stpo.

        ENDIF.

        IF ls_stko IS NOT INITIAL.

          MOVE lv_trans_id TO ls_stko-transid.
          DELETE FROM /inowits/mb_stko WHERE transid EQ lv_trans_id.

          READ TABLE lt_stko INTO DATA(ls_stko1) WITH KEY stlnr = ls_stko-stlnr
                                                          stlal = ls_stko-stlal.
          IF sy-subrc EQ 0.
            MOVE-CORRESPONDING ls_stko1 TO ls_stko.
          ENDIF.
          MOVE-CORRESPONDING <fs_tab> TO <fs_tab1>.
          UNASSIGN :  <fs_tab1>.

          MODIFY /inowits/mb_stko FROM ls_stko.

        ENDIF.

      ENDIF.

      MOVE lv_transid_cmn     TO ls_mass_t-transid.
      MOVE ' '            TO ls_mass_t-status.
      MOVE sy-datum       TO ls_mass_t-created_on.
      MOVE sy-uname       TO ls_mass_t-created_by.
      MOVE lv_trans_id    TO  ls_mass_t-sub_trans.
      ADD 1 TO lv_trans_id.
      APPEND ls_mass_t TO lt_mass_t.

      CLEAR: lv_flag_check.

    ENDLOOP.

    IF lt_mass_t IS NOT INITIAL.
      MODIFY /inowits/mass_t FROM TABLE lt_mass_t.
    ENDIF.


  ENDMETHOD.


  METHOD read_data.


    FIELD-SYMBOLS <fs_get> TYPE any.
    FIELD-SYMBOLS <fs_set> TYPE any.

    DATA lt_/inowits/mass_t       TYPE TABLE OF     /inowits/mass_t.
    DATA ls_/inowits/mass_t       TYPE              /inowits/mass_t.

    "Material table structure
    DATA lt_/inowits/mm_mara      TYPE TABLE OF      /inowits/mm_mara.
    DATA ls_/inowits/mm_mara      TYPE              /inowits/mm_mara.

*    added by vishali

    DATA lt_/inowits/mb_mast      TYPE TABLE OF     /inowits/mb_mast.
    DATA ls_/inowits/mb_mast      TYPE              /inowits/mb_mast.

    DATA lt_/inowits/mb_stpo      TYPE TABLE OF     /inowits/mb_stpo.
    DATA ls_/inowits/mb_stpo      TYPE              /inowits/mb_stpo.

    DATA lt_/inowits/mb_stko      TYPE TABLE OF     /inowits/mb_stko.
    DATA ls_/inowits/mb_stko      TYPE              /inowits/mb_stko.


    DATA lt_/inowits/mbx_del      TYPE TABLE OF     /inowits/mbx_del.
    DATA ls_/inowits/mbx_del      TYPE              /inowits/mbx_del.
    DATA ls_/inowits/mbx_del_st      TYPE              /inowits/mbx_del_st.

*    end

    DATA lt_/inowits/mm_marc      TYPE TABLE OF     /inowits/mm_marc.
    DATA ls_/inowits/mm_marc      TYPE              /inowits/mm_marc.

    DATA lt_/inowits/mm_mard      TYPE TABLE OF     /inowits/mm_mard.
    DATA ls_/inowits/mm_mard      TYPE              /inowits/mm_mard.

    DATA lt_/inowits/mm_mbew      TYPE TABLE OF     /inowits/mm_mbew.
    DATA ls_/inowits/mm_mbew      TYPE              /inowits/mm_mbew.

    DATA lt_/inowits/mm_mcha      TYPE TABLE OF     /inowits/mm_mcha.
    DATA ls_/inowits/mm_mcha      TYPE              /inowits/mm_mcha.

    DATA lt_/inowits/mm_mean      TYPE TABLE OF     /inowits/mm_mean.
    DATA ls_/inowits/mm_mean      TYPE              /inowits/mm_mean.

    DATA lt_/inowits/mm_mkal      TYPE TABLE OF     /inowits/mm_mkal.
    DATA ls_/inowits/mm_mkal      TYPE              /inowits/mm_mkal.

    DATA lt_/inowits/mm_mlan      TYPE TABLE OF     /inowits/mm_mlan.
    DATA ls_/inowits/mm_mlan      TYPE              /inowits/mm_mlan.

    DATA lt_/inowits/mm_mlgn      TYPE TABLE OF     /inowits/mm_mlgn.
    DATA ls_/inowits/mm_mlgn      TYPE              /inowits/mm_mlgn.

    DATA lt_/inowits/mm_mlgt      TYPE TABLE OF     /inowits/mm_mlgt.
    DATA ls_/inowits/mm_mlgt      TYPE              /inowits/mm_mlgt.

    DATA lt_/inowits/mm_mver      TYPE TABLE OF     /inowits/mm_mver.
    DATA ls_/inowits/mm_mver      TYPE              /inowits/mm_mver.

    DATA lt_/inowits/mm_mvke      TYPE TABLE OF     /inowits/mm_mvke.
    DATA ls_/inowits/mm_mvke      TYPE              /inowits/mm_mvke.

    DATA lt_/inowits/mm_prop      TYPE TABLE OF     /inowits/mm_prop.
    DATA ls_/inowits/mm_prop      TYPE              /inowits/mm_prop.

    DATA lt_/inowits/mm_wrpl      TYPE TABLE OF     /inowits/mm_wrpl.
    DATA ls_/inowits/mm_wrpl      TYPE              /inowits/mm_wrpl.

    DATA lt_/inowits/mm_mapr      TYPE TABLE OF     /inowits/mm_mapr.
    DATA ls_/inowits/mm_mapr      TYPE              /inowits/mm_mapr.

    DATA lt_/inowits/mm_mape      TYPE TABLE OF     /inowits/mm_mape.
    DATA ls_/inowits/mm_mape      TYPE              /inowits/mm_mape.

    DATA lt_/inowits/mm_makt      TYPE TABLE OF     /inowits/mm_makt.
    DATA ls_/inowits/mm_makt      TYPE              /inowits/mm_makt.

    DATA lt_/inowits/mm_maex      TYPE TABLE OF     /inowits/mm_maex.
    DATA ls_/inowits/mm_maex      TYPE              /inowits/mm_maex.

    DATA lt_/inowits/mm_draw      TYPE TABLE OF     /inowits/mm_draw.
    DATA ls_/inowits/mm_draw      TYPE              /inowits/mm_draw.

    DATA lt_/inowits/mm_stax      TYPE TABLE OF     /inowits/mm_stax.
    DATA ls_/inowits/mm_stax      TYPE              /inowits/mm_stax.

    DATA lt_/inowits/mm_marm      TYPE TABLE OF     /inowits/mm_marm.
    DATA ls_/inowits/mm_marm      TYPE              /inowits/mm_marm.

    DATA lt_/inowits/mm_qmat      TYPE TABLE OF     /inowits/mm_qmat.
    DATA ls_/inowits/mm_qmat      TYPE              /inowits/mm_qmat.

    DATA lt_/inowits/mm_mfhm      TYPE TABLE OF     /inowits/mm_mfhm.
    DATA ls_/inowits/mm_mfhm      TYPE              /inowits/mm_mfhm.

    FIELD-SYMBOLS <fs_tab>        TYPE              ANY TABLE.
    FIELD-SYMBOLS <fs_str>        TYPE              any.


    FIELD-SYMBOLS <t_table>       TYPE              STANDARD TABLE.
    FIELD-SYMBOLS <s_table>       TYPE              any.
    FIELD-SYMBOLS <s_table1>      TYPE              any.
    FIELD-SYMBOLS <fs_str1>        TYPE              any.
    FIELD-SYMBOLS: <lv_value>   TYPE          any.
    FIELD-SYMBOLS: <lv_value1>  TYPE          any.
    FIELD-SYMBOLS: <lv_value2>  TYPE          any.
    FIELD-SYMBOLS: <lv_value3>  TYPE          any.
    FIELD-SYMBOLS: <lv_value5>  TYPE          any.
    FIELD-SYMBOLS: <lv_value6>  TYPE          any.

    DATA lv_key                   TYPE              string.
    DATA lv_tbl                   TYPE              string.
    DATA lv_tab                   TYPE              string.
    DATA lv_str                   TYPE              string.
    DATA lv_query                   TYPE              string.

    DATA lt_mmx                   TYPE TABLE OF     /inowits/mdm_mmx.
    DATA ls_mmx                   TYPE              /inowits/mdm_mmx.

    DATA struct_type              TYPE REF TO       cl_abap_structdescr. "Structure
    DATA table_type               TYPE REF TO       cl_abap_tabledescr."Table type
    DATA dataref                  TYPE REF TO       data.                 "Dynamic data
    DATA comp_tab                 TYPE              cl_abap_structdescr=>component_table.
    DATA comp_wa                  LIKE LINE OF      comp_tab.

    SELECT *
      FROM /inowits/mass_t
      INTO TABLE lt_/inowits/mass_t
    WHERE transid EQ iv_transid.

    SELECT * FROM /inowits/mdm_mmx
             INTO TABLE lt_mmx
             WHERE transid = iv_transid.

    IF iv_app_typ EQ 'MMX'.

      SELECT *
        FROM /inowits/mm_mara
        INTO TABLE lt_/inowits/mm_mara
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
        FROM /inowits/mm_marc
        INTO TABLE lt_/inowits/mm_marc
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      "Add by Munna Mishra"
      SELECT *
         FROM /inowits/mm_mard
         INTO TABLE lt_/inowits/mm_mard
         FOR ALL ENTRIES IN lt_/inowits/mass_t
       WHERE transid EQ lt_/inowits/mass_t-sub_trans.
      "end"

      SELECT *
        FROM /inowits/mm_mbew
        INTO TABLE lt_/inowits/mm_mbew
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
        FROM /inowits/mm_mcha
        INTO TABLE lt_/inowits/mm_mcha
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mean
        INTO TABLE lt_/inowits/mm_mean
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mkal
        INTO TABLE lt_/inowits/mm_mkal
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mlan
        INTO TABLE lt_/inowits/mm_mlan
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mlgn
        INTO TABLE lt_/inowits/mm_mlgn
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mlgt
        INTO TABLE lt_/inowits/mm_mlgt
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mver
        INTO TABLE lt_/inowits/mm_mver
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mvke
        INTO TABLE lt_/inowits/mm_mvke
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_prop
        INTO TABLE lt_/inowits/mm_prop
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_wrpl
        INTO TABLE lt_/inowits/mm_wrpl
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mapr
        INTO TABLE lt_/inowits/mm_mapr
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_mape
        INTO TABLE lt_/inowits/mm_mape
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_makt
        INTO TABLE lt_/inowits/mm_makt
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
        FROM /inowits/mm_maex
        INTO TABLE lt_/inowits/mm_maex
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.


      SELECT *
        FROM /inowits/mm_draw
        INTO TABLE lt_/inowits/mm_draw
        FOR ALL ENTRIES IN lt_/inowits/mass_t
      WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      "Added by Koushik from line 384 to 420

      SELECT *
          FROM /inowits/mm_marm
          INTO TABLE lt_/inowits/mm_marm
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
         FROM /inowits/mm_stax
         INTO TABLE lt_/inowits/mm_stax
         FOR ALL ENTRIES IN lt_/inowits/mass_t
       WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
         FROM /inowits/mm_qmat
         INTO TABLE lt_/inowits/mm_qmat
         FOR ALL ENTRIES IN lt_/inowits/mass_t
       WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
        FROM /inowits/mm_mfhm
        INTO TABLE lt_/inowits/mm_mfhm
        FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

    ENDIF.

    IF iv_app_typ EQ 'MBX'.

      SELECT *
              FROM /inowits/mb_mast
              INTO TABLE lt_/inowits/mb_mast
              FOR ALL ENTRIES IN lt_/inowits/mass_t
              WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
              FROM /inowits/mb_stpo
              INTO TABLE lt_/inowits/mb_stpo
              FOR ALL ENTRIES IN lt_/inowits/mass_t
              WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT *
              FROM /inowits/mb_stko
              INTO TABLE lt_/inowits/mb_stko
              FOR ALL ENTRIES IN lt_/inowits/mass_t
              WHERE transid EQ lt_/inowits/mass_t-sub_trans.

      SELECT stlnr ,
             stlal ,
             stlkn  FROM stas
                    INTO TABLE @DATA(lt_stas)
                    FOR ALL ENTRIES IN @lt_/inowits/mb_mast
                    WHERE stlnr EQ @lt_/inowits/mb_mast-stlnr.

      SELECT * FROM /inowits/mbx_del
            INTO CORRESPONDING FIELDS OF TABLE et_stpo_del
            WHERE transid EQ iv_transid.

      SELECT * FROM stpo
               INTO TABLE @DATA(lt_stpo)
               FOR ALL ENTRIES IN @et_stpo_del
               WHERE stlnr EQ @et_stpo_del-stlnr
                 AND stlkn EQ @et_stpo_del-stlkn
                 AND stpoz EQ @et_stpo_del-stpoz.

      SELECT * FROM mast
               INTO TABLE @DATA(lt_mast)
               FOR ALL ENTRIES IN @et_stpo_del
               WHERE stlnr EQ @et_stpo_del-stlnr
                 AND stlal EQ @et_stpo_del-stlal.

    ENDIF.

    SORT lt_mmx ASCENDING BY sno.

    LOOP AT lt_mmx INTO ls_mmx.

      comp_wa-name = ls_mmx-fieldname.
      comp_wa-type ?= cl_abap_datadescr=>describe_by_name( ls_mmx-rollname ).

      APPEND comp_wa TO comp_tab.

    ENDLOOP.

    struct_type = cl_abap_structdescr=>create( comp_tab ).
    table_type  = cl_abap_tabledescr=>create( p_line_type = struct_type ).

    "Create  Dynamic Internal table and work area

    CREATE DATA dataref TYPE HANDLE table_type.
    ASSIGN dataref->* TO <t_table>.                  "Dynamic table

    CREATE DATA dataref TYPE HANDLE struct_type.
    ASSIGN dataref->* TO <s_table>.                  "Dyanmic Structure
    ASSIGN dataref->* TO <fs_str1>.                  "Dyanmic Structure

    MOVE 'TRANSID' TO lv_key.

    UNASSIGN : <fs_tab>, <fs_str>.

    it_mmx  = lt_mmx.

    LOOP AT lt_/inowits/mass_t INTO ls_/inowits/mass_t.

      LOOP AT lt_mmx INTO ls_mmx.

        IF iv_app_typ EQ 'MMX'.
          CONCATENATE 'LT_/INOWITS/MM_'
                      ls_mmx-tab_name
                 INTO lv_tbl.

          CONCATENATE 'LS_/INOWITS/MM_'
                        ls_mmx-tab_name
                   INTO lv_str.
        ENDIF.

        IF iv_app_typ EQ 'MBX'.
          CONCATENATE 'LT_/INOWITS/MB_'
                      ls_mmx-tab_name
                 INTO lv_tbl.

          CONCATENATE 'LS_/INOWITS/MB_'
                        ls_mmx-tab_name
                   INTO lv_str.
        ENDIF.

        ASSIGN (lv_tbl) TO <fs_tab>.
*          ASSIGN (lv_str) TO  <fs_str>.

        IF sy-subrc EQ 0.

          READ TABLE <fs_tab> ASSIGNING <fs_str> WITH KEY (lv_key) = ls_/inowits/mass_t-sub_trans.

          IF sy-subrc EQ 0.

            ASSIGN COMPONENT ls_mmx-fieldname OF STRUCTURE <fs_str> TO <fs_get>.

            IF sy-subrc EQ 0.

              ASSIGN COMPONENT ls_mmx-fieldname OF STRUCTURE <fs_str1> TO <fs_set>.

              IF sy-subrc EQ 0.

                MOVE <fs_get> TO <fs_set>.

                UNASSIGN : <fs_tab>, <fs_str>.

              ENDIF.

            ENDIF.

          ENDIF.

        ENDIF.

      ENDLOOP.

      APPEND <fs_str1> TO <t_table>.

    ENDLOOP.

    IF iv_app_typ EQ 'MBX'.
      IF lt_/inowits/mb_stpo IS NOT INITIAL.

        DATA lv_stlnr TYPE string. "stlty.
        DATA lv_stlkn TYPE string. "stlkn.
        DATA lv_stpoz TYPE string. "cim_count.

        MOVE 'STLNR' TO lv_stlnr.
        MOVE 'STLKN' TO lv_stlkn.
        MOVE 'STPOZ' TO lv_stpoz.

        LOOP AT et_stpo_del INTO DATA(ls_stpo_del) WHERE vbkz EQ 'D'.

          LOOP AT lt_mmx INTO ls_mmx.

            MOVE 'lt_stpo' TO lv_tab.
            ASSIGN (lv_tab) TO <fs_tab> .

            IF sy-subrc EQ 0.

              READ TABLE <fs_tab> ASSIGNING <fs_str> WITH KEY (lv_stlnr) = ls_stpo_del-stlnr
                                                              (lv_stlkn) = ls_stpo_del-stlkn
                                                              (lv_stpoz) = ls_stpo_del-stpoz.

              IF sy-subrc EQ 0.

                ASSIGN COMPONENT ls_mmx-fieldname OF STRUCTURE <fs_str> TO <fs_get>.

                IF sy-subrc EQ 0.

                  ASSIGN COMPONENT ls_mmx-fieldname OF STRUCTURE <fs_str1> TO <fs_set>.

                  IF sy-subrc EQ 0.

                    MOVE <fs_get> TO <fs_set>.

                    UNASSIGN : <fs_tab>, <fs_str>.

                  ENDIF.

                ENDIF.

              ENDIF.

            ENDIF.

          ENDLOOP.

          APPEND <fs_str1> TO <t_table>.

        ENDLOOP.

      ENDIF.
    ENDIF.

    IF iv_app_typ EQ 'MBX'.

      LOOP AT <t_table> ASSIGNING <s_table>.

        ASSIGN COMPONENT 'STLNR' OF STRUCTURE <s_table> TO <lv_value1>.

        IF  lt_/inowits/mb_stpo IS NOT INITIAL AND <lv_value1> IS ASSIGNED.

          ASSIGN COMPONENT 'STLAL' OF STRUCTURE <s_table> TO <lv_value3>.
          ASSIGN COMPONENT 'STLKN' OF STRUCTURE <s_table> TO <lv_value2>.
          ASSIGN COMPONENT 'STPOZ' OF STRUCTURE <s_table> TO <lv_value5>.

          IF <lv_value3> IS ASSIGNED AND <lv_value2> IS  ASSIGNED .

            READ TABLE lt_stas INTO DATA(ls_stas) WITH KEY stlnr = <lv_value1>
                                                           stlkn = <lv_value2>.
            IF sy-subrc EQ 0.
              MOVE ls_stas-stlal TO <lv_value3>.
            ELSE.
              READ TABLE et_stpo_del INTO ls_/inowits/mbx_del_st WITH KEY stlnr = <lv_value1>
                                                                          stpoz = <lv_value5>
                                                                          vbkz = 'I'.
              MOVE ls_/inowits/mbx_del_st-stlal TO <lv_value3>.

            ENDIF.
            CLEAR ls_stas.

          ENDIF.
        ELSEIF  lt_/inowits/mb_mast IS NOT INITIAL OR lt_/inowits/mb_stko IS NOT INITIAL.

          ASSIGN COMPONENT 'STLAL' OF STRUCTURE <s_table> TO <lv_value3>.

        ENDIF.


        ASSIGN COMPONENT 'MATNR' OF STRUCTURE <s_table> TO <lv_value>.
        IF <lv_value> IS ASSIGNED AND <lv_value3> IS ASSIGNED.

          READ TABLE lt_/inowits/mb_mast INTO ls_/inowits/mb_mast WITH KEY stlnr = <lv_value1>
                                                                           stlal = <lv_value3>.
          IF sy-subrc EQ 0.
            MOVE ls_/inowits/mb_mast-matnr TO <lv_value>.
            MOVE ls_/inowits/mb_mast-stlal TO <lv_value3>.
          ELSE.
            READ TABLE lt_mast INTO DATA(ls_mast) WITH KEY stlnr = <lv_value1>
                                                           stlal = <lv_value3>.

            IF sy-subrc EQ 0.
              MOVE ls_mast-matnr TO <lv_value>.
              MOVE ls_mast-stlal TO <lv_value3>.
            ENDIF.
          ENDIF.
        ENDIF.


      ENDLOOP.

      IF lt_/inowits/mb_stpo IS NOT INITIAL.
        LOOP AT et_stpo_del INTO ls_stpo_del.

          MOVE 'STLNR eq ls_stpo_del-stlnr and STLKN eq ls_stpo_del-stlkn and STPOZ eq ls_stpo_del-stpoz' TO lv_query.

          LOOP AT <t_table> ASSIGNING <s_table> WHERE (lv_query).

            ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <s_table> TO <lv_value6>.
            MOVE ls_stpo_del-vbkz TO <lv_value6>.

          ENDLOOP.

        ENDLOOP.

        CLEAR lv_query.
        MOVE 'VBKZ is initial' TO lv_query.

        LOOP AT <t_table> ASSIGNING <s_table> WHERE (lv_query).

          ASSIGN COMPONENT 'VBKZ' OF STRUCTURE <s_table> TO <lv_value6>.
          MOVE 'U' TO <lv_value6>.

        ENDLOOP.
      ENDIF.

    ENDIF.

    MOVE <t_table> TO et_tab_det.


  ENDMETHOD.


  METHOD stnd_update.

    DATA lt_/inowits/mass_t       TYPE TABLE OF     /inowits/mass_t.
    DATA ls_/inowits/mass_t       TYPE              /inowits/mass_t.

    DATA lt_/inowits/mass_f       TYPE TABLE OF     /inowits/mass_f.
    DATA ls_/inowits/mass_f       TYPE              /inowits/mass_f.

    "Material table structure
    DATA lt_/inowits/mm_mara      TYPE TABLE OF      /inowits/mm_mara.
    DATA ls_/inowits/mm_mara      TYPE              /inowits/mm_mara.

    DATA lt_/inowits/mm_marc      TYPE TABLE OF     /inowits/mm_marc.
    DATA ls_/inowits/mm_marc      TYPE              /inowits/mm_marc.

*    added by vishali

    DATA lt_/inowits/mb_mast      TYPE TABLE OF     /inowits/mb_mast.
    DATA ls_/inowits/mb_mast      TYPE              /inowits/mb_mast.

    DATA lt_/inowits/mb_stpo      TYPE TABLE OF     /inowits/mb_stpo.
    DATA ls_/inowits/mb_stpo      TYPE              /inowits/mb_stpo.

    DATA lt_/inowits/mb_stko      TYPE TABLE OF     /inowits/mb_stko.
    DATA ls_/inowits/mb_stko      TYPE              /inowits/mb_stko.

    DATA ls_/inowits/mbx_del_st   TYPE              /inowits/mbx_del_st.
    DATA lt_/inowits/mbx_del_tt   TYPE              /inowits/mbx_del_tt.

*    end
    DATA lt_/inowits/mm_mard      TYPE TABLE OF     /inowits/mm_mard.
    DATA ls_/inowits/mm_mard      TYPE              /inowits/mm_mard.

    DATA lt_/inowits/mm_mbew      TYPE TABLE OF     /inowits/mm_mbew.
    DATA ls_/inowits/mm_mbew      TYPE              /inowits/mm_mbew.

    DATA lt_/inowits/mm_mcha      TYPE TABLE OF     /inowits/mm_mcha.
    DATA ls_/inowits/mm_mcha      TYPE              /inowits/mm_mcha.

    DATA lt_/inowits/mm_mean      TYPE TABLE OF     /inowits/mm_mean.
    DATA ls_/inowits/mm_mean      TYPE              /inowits/mm_mean.

    DATA lt_/inowits/mm_mkal      TYPE TABLE OF     /inowits/mm_mkal.
    DATA ls_/inowits/mm_mkal      TYPE              /inowits/mm_mkal.

    DATA lt_/inowits/mm_mlan      TYPE TABLE OF     /inowits/mm_mlan.
    DATA ls_/inowits/mm_mlan      TYPE              /inowits/mm_mlan.

    DATA lt_/inowits/mm_mlgn      TYPE TABLE OF     /inowits/mm_mlgn.
    DATA ls_/inowits/mm_mlgn      TYPE              /inowits/mm_mlgn.

    DATA lt_/inowits/mm_mlgt      TYPE TABLE OF     /inowits/mm_mlgt.
    DATA ls_/inowits/mm_mlgt      TYPE              /inowits/mm_mlgt.

    DATA lt_/inowits/mm_mver      TYPE TABLE OF     /inowits/mm_mver.
    DATA ls_/inowits/mm_mver      TYPE              /inowits/mm_mver.

    DATA lt_/inowits/mm_mvke      TYPE TABLE OF     /inowits/mm_mvke.
    DATA ls_/inowits/mm_mvke      TYPE              /inowits/mm_mvke.

    DATA lt_/inowits/mm_prop      TYPE TABLE OF     /inowits/mm_prop.
    DATA ls_/inowits/mm_prop      TYPE              /inowits/mm_prop.

    DATA lt_/inowits/mm_wrpl      TYPE TABLE OF     /inowits/mm_wrpl.
    DATA ls_/inowits/mm_wrpl      TYPE              /inowits/mm_wrpl.

    DATA lt_/inowits/mm_mapr      TYPE TABLE OF     /inowits/mm_mapr.
    DATA ls_/inowits/mm_mapr      TYPE              /inowits/mm_mapr.

    DATA lt_/inowits/mm_mape      TYPE TABLE OF     /inowits/mm_mape.
    DATA ls_/inowits/mm_mape      TYPE              /inowits/mm_mape.

    DATA lt_/inowits/mm_makt      TYPE TABLE OF     /inowits/mm_makt.
    DATA ls_/inowits/mm_makt      TYPE              /inowits/mm_makt.

    DATA lt_/inowits/mm_maex      TYPE TABLE OF     /inowits/mm_maex.
    DATA ls_/inowits/mm_maex      TYPE              /inowits/mm_maex.

    DATA lt_/inowits/mm_draw      TYPE TABLE OF     /inowits/mm_draw.
    DATA ls_/inowits/mm_draw      TYPE              /inowits/mm_draw.

    DATA lt_/inowits/mm_marm      TYPE TABLE OF     /inowits/mm_marm.
    DATA ls_/inowits/mm_marm      TYPE              /inowits/mm_marm.

    DATA lt_/inowits/mm_mfhm      TYPE TABLE OF     /inowits/mm_mfhm.
    DATA ls_/inowits/mm_mfhm      TYPE              /inowits/mm_mfhm.

    DATA lt_/inowits/mm_stax      TYPE TABLE OF     /inowits/mm_stax.
    DATA ls_/inowits/mm_stax      TYPE              /inowits/mm_stax.

    DATA lt_/inowits/mm_qmat      TYPE TABLE OF     /inowits/mm_qmat.
    DATA ls_/inowits/mm_qmat      TYPE              /inowits/mm_qmat.

    DATA ls_return                TYPE              bapiret2.
    DATA lt_return                TYPE TABLE OF     bapiret2.
    DATA lt_return1               TYPE TABLE OF     bapiret2.   " Added by Bharat on 21.04.2017

    DATA lt_mass_no               TYPE              /inowits/mdm_mass_no_tt.
    DATA ls_mass_no               TYPE              /inowits/mdm_mass_no_st.  " Added by Bharat

    DATA ls_retun                 TYPE              bapireturn.
    DATA lt_retun                 TYPE TABLE OF     bapireturn.

    SELECT *
      FROM /inowits/mass_t
      INTO TABLE lt_/inowits/mass_t
    WHERE transid EQ iv_transid.

    IF lt_/inowits/mass_t IS NOT INITIAL.
      "Select Material related table details

      IF iv_app_typ EQ 'MMX'.

        SELECT *
          FROM /inowits/mm_mara
          INTO TABLE lt_/inowits/mm_mara
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_marc
          INTO TABLE lt_/inowits/mm_marc
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mard
          INTO TABLE lt_/inowits/mm_mard
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mbew
          INTO TABLE lt_/inowits/mm_mbew
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mcha
          INTO TABLE lt_/inowits/mm_mcha
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mean
          INTO TABLE lt_/inowits/mm_mean
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mkal
          INTO TABLE lt_/inowits/mm_mkal
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mlan
          INTO TABLE lt_/inowits/mm_mlan
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mlgn
          INTO TABLE lt_/inowits/mm_mlgn
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mlgt
          INTO TABLE lt_/inowits/mm_mlgt
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mver
          INTO TABLE lt_/inowits/mm_mver
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mvke
          INTO TABLE lt_/inowits/mm_mvke
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_prop
          INTO TABLE lt_/inowits/mm_prop
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_wrpl
          INTO TABLE lt_/inowits/mm_wrpl
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mapr
          INTO TABLE lt_/inowits/mm_mapr
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mape
          INTO TABLE lt_/inowits/mm_mape
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_makt
          INTO TABLE lt_/inowits/mm_makt
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_maex
          INTO TABLE lt_/inowits/mm_maex
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_draw
          INTO TABLE lt_/inowits/mm_draw
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_mfhm
          INTO TABLE lt_/inowits/mm_mfhm
          FOR ALL ENTRIES IN lt_/inowits/mass_t
          WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_marm
          INTO TABLE lt_/inowits/mm_marm
          FOR ALL ENTRIES IN lt_/inowits/mass_t
          WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
          FROM /inowits/mm_qmat
          INTO TABLE lt_/inowits/mm_qmat
          FOR ALL ENTRIES IN lt_/inowits/mass_t
        WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
           FROM /inowits/mm_stax
           INTO TABLE lt_/inowits/mm_stax
           FOR ALL ENTRIES IN lt_/inowits/mass_t
           WHERE transid EQ lt_/inowits/mass_t-sub_trans.
      ENDIF.

      IF iv_app_typ EQ 'MBX'.

        SELECT *
                FROM /inowits/mb_mast
                INTO TABLE lt_/inowits/mb_mast
                FOR ALL ENTRIES IN lt_/inowits/mass_t
                WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
                FROM /inowits/mb_stpo
                INTO TABLE lt_/inowits/mb_stpo
                FOR ALL ENTRIES IN lt_/inowits/mass_t
                WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT *
                FROM /inowits/mb_stko
                INTO TABLE lt_/inowits/mb_stko
                FOR ALL ENTRIES IN lt_/inowits/mass_t
                WHERE transid EQ lt_/inowits/mass_t-sub_trans.

        SELECT * FROM /inowits/mbx_del
            INTO CORRESPONDING FIELDS OF TABLE  lt_/inowits/mbx_del_tt
            WHERE transid EQ iv_transid.

      ENDIF.


      "=======FM to create material in standard========
      IF iv_app_typ EQ 'MMX'.
        CALL FUNCTION '/INOWITS/MDM_MM_MASS_CREATE'
          EXPORTING
            iv_werks = iv_werks
          IMPORTING
            et_mat_no  = lt_mass_no

          TABLES
            it_transid = lt_/inowits/mass_t
            it_mara    = lt_/inowits/mm_mara
            it_marc    = lt_/inowits/mm_marc
            it_mard    = lt_/inowits/mm_mard
            it_mbew    = lt_/inowits/mm_mbew
            it_mcha    = lt_/inowits/mm_mcha
            it_mean    = lt_/inowits/mm_mean
            it_mkal    = lt_/inowits/mm_mkal
            it_mlan    = lt_/inowits/mm_mlan
            it_mlgn    = lt_/inowits/mm_mlgn
            it_mlgt    = lt_/inowits/mm_mlgt
            it_mver    = lt_/inowits/mm_mver
            it_mvke    = lt_/inowits/mm_mvke
            it_prop    = lt_/inowits/mm_prop
            it_wrpl    = lt_/inowits/mm_wrpl
            it_mapr    = lt_/inowits/mm_mapr
            it_mape    = lt_/inowits/mm_mape
            it_makt    = lt_/inowits/mm_makt
            it_maex    = lt_/inowits/mm_maex
            it_mfhm    = lt_/inowits/mm_mfhm
            it_marm    = lt_/inowits/mm_marm
            it_draw    = lt_/inowits/mm_draw
            it_stax    = lt_/inowits/mm_stax
            it_qmat    = lt_/inowits/mm_qmat
            et_return  = lt_return.

        et_mass_no[] = lt_mass_no.   " Return Material No.
        et_return    = lt_return.

      ENDIF.

      IF iv_app_typ EQ 'MBX'.

        CALL FUNCTION '/INOWITS/MDM_MB_MASS_CHG'
          TABLES
            it_transid  = lt_/inowits/mass_t
            it_mast     = lt_/inowits/mb_mast
            it_stko     = lt_/inowits/mb_stko
            it_stpo     = lt_/inowits/mb_stpo
            it_stpo_del = lt_/inowits/mbx_del_tt
            et_return   = lt_return.

        et_mass_no[] = lt_mass_no.   " Return Material No.
        et_return    = lt_return.

      ENDIF.


    ENDIF.

  ENDMETHOD.


  method UPDATE_DATA.
  endmethod.
ENDCLASS.