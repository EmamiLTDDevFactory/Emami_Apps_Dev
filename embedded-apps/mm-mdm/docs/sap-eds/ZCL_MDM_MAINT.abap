"! Master maintenance of the Material Creation screen kept in SAP tables:
"!  - ZMDM_DIV_VERT : the business verticals of a division (a division can have several)
"!  - ZMDM_DESC_RULE: the starting text(s) of the material description of a business vertical
CLASS zcl_mdm_maint DEFINITION PUBLIC FINAL CREATE PUBLIC.

  PUBLIC SECTION.
    TYPES:
      BEGIN OF ty_dv,
        division   TYPE c LENGTH 4,
        vertical   TYPE c LENGTH 6,
        changed_by TYPE c LENGTH 12,
        changed_on TYPE d,
        changed_at TYPE t,
      END OF ty_dv,
      tt_dv TYPE STANDARD TABLE OF ty_dv WITH EMPTY KEY,
      BEGIN OF ty_dr,
        vertical   TYPE c LENGTH 6,
        prefix     TYPE c LENGTH 40,
        changed_by TYPE c LENGTH 12,
        changed_on TYPE d,
        changed_at TYPE t,
      END OF ty_dr,
      tt_dr TYPE STANDARD TABLE OF ty_dr WITH EMPTY KEY,
      BEGIN OF ty_vs,
        vertical   TYPE c LENGTH 6,
        salesorg   TYPE c LENGTH 4,
        changed_by TYPE c LENGTH 12,
        changed_on TYPE d,
        changed_at TYPE t,
      END OF ty_vs,
      tt_vs TYPE STANDARD TABLE OF ty_vs WITH EMPTY KEY,
      BEGIN OF ty_vd,
        vertical   TYPE c LENGTH 6,
        salesorg   TYPE c LENGTH 4,
        distchan   TYPE c LENGTH 2,
        changed_by TYPE c LENGTH 12,
        changed_on TYPE d,
        changed_at TYPE t,
      END OF ty_vd,
      tt_vd TYPE STANDARD TABLE OF ty_vd WITH EMPTY KEY,
      BEGIN OF ty_mp,
        mtart      TYPE c LENGTH 4,
        splant     TYPE c LENGTH 4,
        werks      TYPE c LENGTH 4,
        lgort      TYPE c LENGTH 4,
        changed_by TYPE c LENGTH 12,
        changed_on TYPE d,
        changed_at TYPE t,
      END OF ty_mp,
      tt_mp TYPE STANDARD TABLE OF ty_mp WITH EMPTY KEY.

    CLASS-METHODS get_div_vert RETURNING VALUE(rt_rows) TYPE tt_dv.
    CLASS-METHODS get_desc_rules RETURNING VALUE(rt_rows) TYPE tt_dr.
    CLASS-METHODS get_vert_sorg RETURNING VALUE(rt_rows) TYPE tt_vs.
    CLASS-METHODS get_vsorg_dc RETURNING VALUE(rt_rows) TYPE tt_vd.
    CLASS-METHODS get_mt_plant RETURNING VALUE(rt_rows) TYPE tt_mp.

    "! Replaces the depots (plants) and their storage locations a material of iv_mtart created in plant iv_splant is extended to.
    "! iv_plants = plants separated by ;  each plant optionally followed by : and its storage locations separated by comma, e.g. 1000:0001,0002;2000. Empty = remove the mapping
    CLASS-METHODS save_mt_plant
      IMPORTING iv_mtart  TYPE clike
                iv_splant TYPE clike
                iv_plants TYPE string
      RAISING   zcx_mdm_ph.

    "! Replaces the distribution channels of a business vertical + sales org; iv_channels = codes separated by comma, empty = remove
    CLASS-METHODS save_vsorg_dc
      IMPORTING iv_vertical TYPE clike
                iv_salesorg TYPE clike
                iv_channels TYPE string
      RAISING   zcx_mdm_ph.

    "! Replaces the sales organizations of a business vertical; iv_salesorgs = codes separated by comma, empty = remove the mapping
    CLASS-METHODS save_vert_sorg
      IMPORTING iv_vertical  TYPE clike
                iv_salesorgs TYPE string
      RAISING   zcx_mdm_ph.

    "! Replaces the business verticals of a division; iv_verticals = codes separated by comma, empty = remove the mapping
    CLASS-METHODS save_div_vert
      IMPORTING iv_division  TYPE clike
                iv_verticals TYPE string
      RAISING   zcx_mdm_ph.

    "! Replaces the starting texts of a business vertical; iv_prefixes = texts separated by |, empty = remove the rule
    CLASS-METHODS save_desc_rule
      IMPORTING iv_vertical TYPE clike
                iv_prefixes TYPE string
      RAISING   zcx_mdm_ph.

  PRIVATE SECTION.
    CLASS-METHODS fail IMPORTING iv_text TYPE string RAISING zcx_mdm_ph.
ENDCLASS.



CLASS zcl_mdm_maint IMPLEMENTATION.

  METHOD fail.
    RAISE EXCEPTION TYPE zcx_mdm_ph
      EXPORTING
        it_return = VALUE #( ( type = 'E' message = iv_text ) ).
  ENDMETHOD.


  METHOD get_div_vert.
    SELECT division, vertical, changed_by, changed_on, changed_at FROM zmdm_div_vert
      ORDER BY division, vertical INTO CORRESPONDING FIELDS OF TABLE @rt_rows.
  ENDMETHOD.


  METHOD get_desc_rules.
    SELECT vertical, prefix, changed_by, changed_on, changed_at FROM zmdm_desc_rule
      ORDER BY vertical, prefix INTO CORRESPONDING FIELDS OF TABLE @rt_rows.
  ENDMETHOD.


  METHOD get_vert_sorg.
    SELECT vertical, vkorg AS salesorg, changed_by, changed_on, changed_at FROM zmdm_vert_sorg
      ORDER BY vertical, vkorg INTO CORRESPONDING FIELDS OF TABLE @rt_rows.
  ENDMETHOD.


  METHOD get_vsorg_dc.
    SELECT vertical, vkorg AS salesorg, vtweg AS distchan, changed_by, changed_on, changed_at FROM zmdm_vsorg_dc
      ORDER BY vertical, vkorg, vtweg INTO CORRESPONDING FIELDS OF TABLE @rt_rows.
  ENDMETHOD.


  METHOD get_mt_plant.
    SELECT mtart, splant, werks, lgort, changed_by, changed_on, changed_at FROM zmdm_mt_plant
      ORDER BY mtart, splant, werks, lgort INTO CORRESPONDING FIELDS OF TABLE @rt_rows.
  ENDMETHOD.


  METHOD save_mt_plant.
    DATA(lv_mt) = CONV mtart( to_upper( condense( CONV string( iv_mtart ) ) ) ).
    IF lv_mt IS INITIAL.
      fail( 'Material type is required' ).
    ENDIF.
    SELECT SINGLE mtart FROM t134 WHERE mtart = @lv_mt INTO @DATA(lv_mtok).
    IF sy-subrc <> 0.
      fail( |Material type { lv_mt } does not exist| ).
    ENDIF.
    DATA(lv_sp) = CONV werks_d( to_upper( condense( CONV string( iv_splant ) ) ) ).
    IF lv_sp IS INITIAL.
      fail( 'Plant is required' ).
    ENDIF.
    SELECT SINGLE werks FROM t001w WHERE werks = @lv_sp INTO @DATA(lv_spok).
    IF sy-subrc <> 0.
      fail( |Plant { lv_sp } does not exist| ).
    ENDIF.
    DATA lt_new TYPE STANDARD TABLE OF zmdm_mt_plant WITH EMPTY KEY.
    DATA(lv_by) = zcl_mdm_ph_core=>acting_user( ).
    SPLIT iv_plants AT ';' INTO TABLE DATA(lt_p).
    LOOP AT lt_p INTO DATA(lv_ps).
      DATA(lv_pl) = lv_ps.
      DATA(lv_ls) = ``.
      SPLIT lv_ps AT ':' INTO lv_pl lv_ls.
      DATA(lv_w) = CONV werks_d( to_upper( condense( lv_pl ) ) ).
      CHECK lv_w IS NOT INITIAL AND lv_w <> lv_sp.
      SELECT SINGLE werks FROM t001w WHERE werks = @lv_w INTO @DATA(lv_wok).
      IF sy-subrc <> 0.
        fail( |Plant { lv_w } does not exist| ).
      ENDIF.
      SPLIT lv_ls AT ',' INTO TABLE DATA(lt_l).
      DATA(lv_any) = abap_false.
      LOOP AT lt_l INTO DATA(lv_lt).
        DATA(lv_lg) = CONV lgort_d( to_upper( condense( lv_lt ) ) ).
        CHECK lv_lg IS NOT INITIAL.
        SELECT SINGLE lgort FROM t001l WHERE werks = @lv_w AND lgort = @lv_lg INTO @DATA(lv_lok).
        IF sy-subrc <> 0.
          fail( |Storage location { lv_lg } does not exist in plant { lv_w }| ).
        ENDIF.
        lv_any = abap_true.
        IF NOT line_exists( lt_new[ werks = lv_w lgort = lv_lg ] ).
          APPEND VALUE #( mtart = lv_mt splant = lv_sp werks = lv_w lgort = lv_lg changed_by = lv_by changed_on = sy-datum changed_at = sy-uzeit ) TO lt_new.
        ENDIF.
      ENDLOOP.
      IF lv_any = abap_false AND NOT line_exists( lt_new[ werks = lv_w ] ).
        APPEND VALUE #( mtart = lv_mt splant = lv_sp werks = lv_w changed_by = lv_by changed_on = sy-datum changed_at = sy-uzeit ) TO lt_new.
      ENDIF.
    ENDLOOP.
    IF lines( lt_new ) > 200.
      fail( 'At most 200 plant / storage location rows per material type' ).
    ENDIF.
    DELETE FROM zmdm_mt_plant WHERE mtart = @lv_mt AND splant = @lv_sp.
    IF lt_new IS NOT INITIAL.
      INSERT zmdm_mt_plant FROM TABLE @lt_new.
    ENDIF.
    COMMIT WORK AND WAIT.
  ENDMETHOD.


  METHOD save_vsorg_dc.
    DATA(lv_v) = CONV zbusiness( to_upper( condense( CONV string( iv_vertical ) ) ) ).
    DATA(lv_so) = CONV vkorg( to_upper( condense( CONV string( iv_salesorg ) ) ) ).
    IF lv_v IS INITIAL OR lv_so IS INITIAL.
      fail( 'Business vertical and sales organization are required' ).
    ENDIF.
    SELECT SINGLE zbusiness FROM zbus_grp WHERE zbusiness = @lv_v INTO @DATA(lv_bv).
    IF sy-subrc <> 0.
      fail( |Business vertical { lv_v } does not exist| ).
    ENDIF.
    SELECT SINGLE vkorg FROM tvko WHERE vkorg = @lv_so INTO @DATA(lv_sok).
    IF sy-subrc <> 0.
      fail( |Sales organization { lv_so } does not exist| ).
    ENDIF.
    DATA lt_new TYPE STANDARD TABLE OF zmdm_vsorg_dc WITH EMPTY KEY.
    DATA(lv_by) = zcl_mdm_ph_core=>acting_user( ).
    SPLIT iv_channels AT ',' INTO TABLE DATA(lt_c).
    LOOP AT lt_c INTO DATA(lv_cs).
      DATA(lv_dc) = CONV vtweg( to_upper( condense( lv_cs ) ) ).
      CHECK lv_dc IS NOT INITIAL.
      SELECT SINGLE vtweg FROM tvtw WHERE vtweg = @lv_dc INTO @DATA(lv_dok).
      IF sy-subrc <> 0.
        fail( |Distribution channel { lv_dc } does not exist| ).
      ENDIF.
      IF NOT line_exists( lt_new[ vtweg = lv_dc ] ).
        APPEND VALUE #( vertical = lv_v vkorg = lv_so vtweg = lv_dc changed_by = lv_by changed_on = sy-datum changed_at = sy-uzeit ) TO lt_new.
      ENDIF.
    ENDLOOP.
    DELETE FROM zmdm_vsorg_dc WHERE vertical = @lv_v AND vkorg = @lv_so.
    IF lt_new IS NOT INITIAL.
      INSERT zmdm_vsorg_dc FROM TABLE @lt_new.
    ENDIF.
    COMMIT WORK AND WAIT.
  ENDMETHOD.


  METHOD save_vert_sorg.
    DATA(lv_v) = CONV zbusiness( to_upper( condense( CONV string( iv_vertical ) ) ) ).
    IF lv_v IS INITIAL.
      fail( 'Business vertical is required' ).
    ENDIF.
    SELECT SINGLE zbusiness FROM zbus_grp WHERE zbusiness = @lv_v INTO @DATA(lv_bv).
    IF sy-subrc <> 0.
      fail( |Business vertical { lv_v } does not exist| ).
    ENDIF.
    DATA lt_new TYPE STANDARD TABLE OF zmdm_vert_sorg WITH EMPTY KEY.
    DATA(lv_by) = zcl_mdm_ph_core=>acting_user( ).
    SPLIT iv_salesorgs AT ',' INTO TABLE DATA(lt_s).
    LOOP AT lt_s INTO DATA(lv_ss).
      DATA(lv_so) = CONV vkorg( to_upper( condense( lv_ss ) ) ).
      CHECK lv_so IS NOT INITIAL.
      SELECT SINGLE vkorg FROM tvko WHERE vkorg = @lv_so INTO @DATA(lv_ok).
      IF sy-subrc <> 0.
        fail( |Sales organization { lv_so } does not exist| ).
      ENDIF.
      IF NOT line_exists( lt_new[ vkorg = lv_so ] ).
        APPEND VALUE #( vertical = lv_v vkorg = lv_so changed_by = lv_by changed_on = sy-datum changed_at = sy-uzeit ) TO lt_new.
      ENDIF.
    ENDLOOP.
    DELETE FROM zmdm_vert_sorg WHERE vertical = @lv_v.
    IF lt_new IS NOT INITIAL.
      INSERT zmdm_vert_sorg FROM TABLE @lt_new.
    ENDIF.
    COMMIT WORK AND WAIT.
  ENDMETHOD.


  METHOD save_div_vert.
    DATA(lv_div) = CONV spart( to_upper( condense( CONV string( iv_division ) ) ) ).
    IF lv_div IS INITIAL.
      fail( 'Division is required' ).
    ENDIF.
    SELECT SINGLE spart FROM tspa WHERE spart = @lv_div INTO @DATA(lv_ok).
    IF sy-subrc <> 0.
      fail( |Division { lv_div } does not exist| ).
    ENDIF.
    DATA lt_new TYPE STANDARD TABLE OF zmdm_div_vert WITH EMPTY KEY.
    DATA(lv_by) = zcl_mdm_ph_core=>acting_user( ).
    SPLIT iv_verticals AT ',' INTO TABLE DATA(lt_v).
    LOOP AT lt_v INTO DATA(lv_vs).
      DATA(lv_v) = CONV zbusiness( to_upper( condense( lv_vs ) ) ).
      CHECK lv_v IS NOT INITIAL.
      SELECT SINGLE zbusiness FROM zbus_grp WHERE zbusiness = @lv_v INTO @DATA(lv_bv).
      IF sy-subrc <> 0.
        fail( |Business vertical { lv_v } does not exist| ).
      ENDIF.
      IF NOT line_exists( lt_new[ vertical = lv_v ] ).
        APPEND VALUE #( division = lv_div vertical = lv_v changed_by = lv_by changed_on = sy-datum changed_at = sy-uzeit ) TO lt_new.
      ENDIF.
    ENDLOOP.
    DELETE FROM zmdm_div_vert WHERE division = @lv_div.
    IF lt_new IS NOT INITIAL.
      INSERT zmdm_div_vert FROM TABLE @lt_new.
    ENDIF.
    COMMIT WORK AND WAIT.
  ENDMETHOD.


  METHOD save_desc_rule.
    DATA(lv_v) = CONV zbusiness( to_upper( condense( CONV string( iv_vertical ) ) ) ).
    IF lv_v IS INITIAL.
      fail( 'Business vertical is required' ).
    ENDIF.
    SELECT SINGLE zbusiness FROM zbus_grp WHERE zbusiness = @lv_v INTO @DATA(lv_bv).
    IF sy-subrc <> 0.
      fail( |Business vertical { lv_v } does not exist| ).
    ENDIF.
    DATA lt_new TYPE STANDARD TABLE OF zmdm_desc_rule WITH EMPTY KEY.
    DATA(lv_by) = zcl_mdm_ph_core=>acting_user( ).
    SPLIT iv_prefixes AT '|' INTO TABLE DATA(lt_p).
    LOOP AT lt_p INTO DATA(lv_ps).
      DATA(lv_pt) = to_upper( condense( lv_ps ) ).
      CHECK lv_pt IS NOT INITIAL.
      IF strlen( lv_pt ) > 40.
        fail( |The starting text "{ lv_pt }" is longer than 40 characters| ).
      ENDIF.
      DATA(lv_px) = CONV zmdm_desc_rule-prefix( lv_pt ).
      IF NOT line_exists( lt_new[ prefix = lv_px ] ).
        APPEND VALUE #( vertical = lv_v prefix = lv_px changed_by = lv_by changed_on = sy-datum changed_at = sy-uzeit ) TO lt_new.
      ENDIF.
    ENDLOOP.
    IF lines( lt_new ) > 50.
      fail( 'At most 50 starting texts per business vertical' ).
    ENDIF.
    DELETE FROM zmdm_desc_rule WHERE vertical = @lv_v.
    IF lt_new IS NOT INITIAL.
      INSERT zmdm_desc_rule FROM TABLE @lt_new.
    ENDIF.
    COMMIT WORK AND WAIT.
  ENDMETHOD.

ENDCLASS.
