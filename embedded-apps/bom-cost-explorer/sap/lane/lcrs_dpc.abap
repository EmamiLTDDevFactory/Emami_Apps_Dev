    " ---- Budget > Lane wise shipments: LaneCrsSet (CDS ZC_SHP_LNCRS) and LaneShpSet (CDS ZC_SHP_BRK). Read only. EDSK9B0EVV.
    IF iv_entity_set_name = 'LaneCrsSet' OR iv_entity_set_name = 'LaneShpSet'.
      DATA: lr_lcm TYPE RANGE OF zshp_lcrs_s_row-ship_month,
            lr_lcd TYPE RANGE OF dats,
            lr_lcl TYPE RANGE OF zshp_lcrs_s_row-lane_type,
            lr_lcr TYPE RANGE OF routr,
            lr_lcf TYPE RANGE OF werks_d,
            lr_lct TYPE RANGE OF werks_d,
            lr_lcc TYPE RANGE OF zshp_lcrs_s_row-crs,
            lr_lcs TYPE RANGE OF tknum,
            lt_lcr TYPE STANDARD TABLE OF zshp_lcrs_s_row,
            lt_lcb TYPE STANDARD TABLE OF zshp_brk_s_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_lcf).
        CHECK lines( ls_lcf-select_options ) > 0.
        DATA(lv_lcp) = to_upper( CONV string( ls_lcf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_lcp WITH ''.
        CASE lv_lcp.
          WHEN 'SHIPMONTH'. lr_lcm = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'SHIPDATE'.  lr_lcd = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'LANETYPE'.  lr_lcl = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'ROUTE'.     lr_lcr = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'FROMPLANT'. lr_lcf = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'TOPLANT'.   lr_lct = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'CRS'.       lr_lcc = CORRESPONDING #( ls_lcf-select_options ).
          WHEN 'SHIPMENT'.  lr_lcs = CORRESPONDING #( ls_lcf-select_options ).
        ENDCASE.
      ENDLOOP.
      " the date literal arrives as YYYYMMDD or YYYY-MM-DDT00:00:00: keep the first eight digits
      LOOP AT lr_lcd ASSIGNING FIELD-SYMBOL(<lcd>).
        DATA(lv_lcl) = <lcd>-low.
        REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lcl WITH ''.
        <lcd>-low = lv_lcl(8).
        IF <lcd>-high IS NOT INITIAL.
          DATA(lv_lch) = <lcd>-high.
          REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lch WITH ''.
          <lcd>-high = lv_lch(8).
        ENDIF.
      ENDLOOP.
      LOOP AT lr_lcs ASSIGNING FIELD-SYMBOL(<lcs>).
        <lcs>-low = |{ <lcs>-low ALPHA = IN }|.
        IF <lcs>-high IS NOT INITIAL. <lcs>-high = |{ <lcs>-high ALPHA = IN }|. ENDIF.
      ENDLOOP.
      IF iv_entity_set_name = 'LaneCrsSet'.
        IF lr_lcm IS INITIAL.
          raise_busi( 'Give the shipment months (ShipMonth ge ... and ShipMonth le ..., YYYYMM)' ).
        ENDIF.
        SELECT ship_month, lane_type, route, from_plant, to_plant, crs,
               MAX( route_text ) AS route_text, MAX( crs_text ) AS crs_text, MAX( currency ) AS waers,
               SUM( shipments ) AS shipments, SUM( deliveries ) AS deliveries, SUM( cartons ) AS cartons, SUM( freight ) AS freight
          FROM zc_shp_lncrs
          WHERE ship_month IN @lr_lcm AND lane_type IN @lr_lcl AND route IN @lr_lcr
            AND from_plant IN @lr_lcf AND to_plant IN @lr_lct AND crs IN @lr_lcc
          GROUP BY ship_month, lane_type, route, from_plant, to_plant, crs
          ORDER BY ship_month, lane_type, route, from_plant, to_plant, crs
          INTO CORRESPONDING FIELDS OF TABLE @lt_lcr.
        copy_data_to_ref( EXPORTING is_data = lt_lcr CHANGING cr_data = er_entityset ).
        RETURN.
      ENDIF.
      IF lr_lcd IS INITIAL.
        raise_busi( 'Give the shipment date range (ShipDate ge ... and ShipDate le ...)' ).
      ENDIF.
      " the breakup of a lane can be long: newest first, at most 20000 rows (the screen says when it was cut)
      SELECT shipment, delivery, from_plant, to_plant,
             MAX( shipment_date ) AS ship_date, MAX( lane_type ) AS lane_type, MAX( route ) AS route, MAX( route_text ) AS route_text,
             MAX( truck_type ) AS truck_type, MAX( currency ) AS waers,
             SUM( items ) AS items, SUM( cartons ) AS cartons, SUM( freight ) AS freight
        FROM zc_shp_brk
        WHERE shipment_date IN @lr_lcd AND lane_type IN @lr_lcl AND route IN @lr_lcr
          AND from_plant IN @lr_lcf AND to_plant IN @lr_lct AND shipment IN @lr_lcs
        GROUP BY shipment, delivery, from_plant, to_plant
        ORDER BY shipment DESCENDING, delivery
        INTO CORRESPONDING FIELDS OF TABLE @lt_lcb
        UP TO 20000 ROWS.
      copy_data_to_ref( EXPORTING is_data = lt_lcb CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
