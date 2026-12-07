@AbapCatalog.sqlViewName: 'ZISHPITMVOL'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment item volume and weight (m3, kg) and truck capacity'
/* (07.12.2026) Volume and gross weight of the cartons of an item (MARM unit KAR, as the report ZMM_SHIPMENT_DTL_TRUCK_DTL), in m3 / kg, and the
   capacity of the truck type of the shipment (ZMM_TRUCK_DIMEN). The item volume is cartons x carton volume. */
define view ZI_SHP_ITMVOL
  as select from ZI_SHP_DTL_BASE as i
    left outer join marm as k on k.matnr = i.material and k.meinh = 'KAR'
    left outer join vttk as v on v.tknum = i.shipment
    left outer join tvro as r on r.route = i.route
    left outer join ZI_SHP_TRUCK as tk on tk.truck_typ = i.truck_type
{
  key i.shipment                                         as shipment,
  key i.delivery                                         as delivery,
  key i.item                                             as item,
      case k.voleh
        when 'M3'  then cast( cast( i.cartons * k.volum as abap.dec( 20, 6 ) ) as abap.dec( 20, 6 ) )
        when 'FT3' then cast( division( cast( i.cartons * k.volum as abap.dec( 20, 6 ) ) * 283168, 10000000, 6 ) as abap.dec( 20, 6 ) )
        when 'IN3' then cast( division( cast( i.cartons * k.volum as abap.dec( 20, 6 ) ) * 16387, 1000000000, 6 ) as abap.dec( 20, 6 ) )
        when 'CCM' then cast( division( cast( i.cartons * k.volum as abap.dec( 20, 6 ) ), 1000000, 6 ) as abap.dec( 20, 6 ) )
        when 'CDM' then cast( division( cast( i.cartons * k.volum as abap.dec( 20, 6 ) ), 1000, 6 ) as abap.dec( 20, 6 ) )
        when 'HL'  then cast( division( cast( i.cartons * k.volum as abap.dec( 20, 6 ) ), 10, 6 ) as abap.dec( 20, 6 ) )
        else cast( 0 as abap.dec( 20, 6 ) ) end          as vol_m3,
      case k.gewei
        when 'KG'  then cast( i.cartons * k.brgew as abap.dec( 20, 3 ) )
        when 'G'   then cast( division( cast( i.cartons * k.brgew as abap.dec( 20, 3 ) ), 1000, 3 ) as abap.dec( 20, 3 ) )
        when 'TON' then cast( cast( i.cartons * k.brgew as abap.dec( 20, 3 ) ) * 1000 as abap.dec( 20, 3 ) )
        else cast( 0 as abap.dec( 20, 3 ) ) end          as wt_kg,
      /* actual transit days (-1 when the shipment has no start / end date) and the route's standard transit in days (TRAZTD is hhmmss: 240000 = 1 day) */
      case when v.datbg is null or v.datbg = '00000000' or v.daten is null or v.daten = '00000000' or v.daten < v.datbg then cast( -1 as abap.dec( 17, 3 ) )
           else cast( dats_days_between( v.datbg, v.daten ) as abap.dec( 17, 3 ) ) end as act_days,
      case when r.traztd is null then cast( 0 as abap.dec( 17, 3 ) )
           else division( cast( r.traztd as abap.dec( 17, 3 ) ), 240000, 3 ) end as std_days,
      case tk.meins
        when 'M3'  then cast( tk.volum as abap.dec( 20, 6 ) )
        when 'FT3' then cast( division( cast( tk.volum as abap.dec( 20, 6 ) ) * 283168, 10000000, 6 ) as abap.dec( 20, 6 ) )
        else cast( 0 as abap.dec( 20, 6 ) ) end          as truck_vol_m3
}
