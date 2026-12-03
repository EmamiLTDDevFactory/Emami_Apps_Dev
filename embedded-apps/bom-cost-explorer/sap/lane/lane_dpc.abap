    " ---- Budget > Lane wise shipments: LaneSet (CDS ZC_SHP_LANE). One row per lane (shipment route) and shipment date. Filters: Route, ShipDate (ge / le). Read only. EDSK9B0EUY.
    IF iv_entity_set_name = 'LaneSet'.
      DATA: lr_lnr TYPE RANGE OF routr,
            lr_lnd TYPE RANGE OF dats,
            lt_lns TYPE STANDARD TABLE OF zshp_lane_s_row.
      LOOP AT io_tech_request_context->get_filter( )->get_filter_select_options( ) INTO DATA(ls_lnf).
        CHECK lines( ls_lnf-select_options ) > 0.
        DATA(lv_lnp) = to_upper( CONV string( ls_lnf-property ) ).
        REPLACE ALL OCCURRENCES OF '_' IN lv_lnp WITH ''.
        CASE lv_lnp.
          WHEN 'ROUTE'.    lr_lnr = CORRESPONDING #( ls_lnf-select_options ).
          WHEN 'SHIPDATE'. lr_lnd = CORRESPONDING #( ls_lnf-select_options ).
        ENDCASE.
      ENDLOOP.
      " the date literal arrives as YYYYMMDD or YYYY-MM-DDT00:00:00: keep the first eight digits
      LOOP AT lr_lnd ASSIGNING FIELD-SYMBOL(<lnd>).
        DATA(lv_lnl) = <lnd>-low.
        REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lnl WITH ''.
        <lnd>-low = lv_lnl(8).
        IF <lnd>-high IS NOT INITIAL.
          DATA(lv_lnh) = <lnd>-high.
          REPLACE ALL OCCURRENCES OF REGEX '[^0-9]' IN lv_lnh WITH ''.
          <lnd>-high = lv_lnh(8).
        ENDIF.
      ENDLOOP.
      IF lr_lnd IS INITIAL.
        raise_busi( 'Give the shipment date range (ShipDate ge ... and ShipDate le ...)' ).
      ENDIF.
      SELECT route, MAX( route_text ) AS route_text, shipment_date AS ship_date, MAX( currency ) AS waers,
             SUM( shipments ) AS shipments, SUM( deliveries ) AS deliveries, SUM( cartons ) AS cartons, SUM( freight_value ) AS freight
        FROM zc_shp_lane
        WHERE route IN @lr_lnr AND shipment_date IN @lr_lnd
        GROUP BY route, shipment_date
        ORDER BY route, shipment_date
        INTO CORRESPONDING FIELDS OF TABLE @lt_lns.
      copy_data_to_ref( EXPORTING is_data = lt_lns CHANGING cr_data = er_entityset ).
      RETURN.
    ENDIF.
