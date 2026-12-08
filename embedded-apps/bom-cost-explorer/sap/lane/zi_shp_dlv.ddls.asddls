@AbapCatalog.sqlViewName: 'ZISHPDLV'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment details per delivery (ZMM_SHIPMENT_DTL_TRUCK_DTL)'
/* Same source as the report ZMM_SHIPMENT_DTL_TRUCK_DTL: table ZMMSHIPMNTDTL via ZI_SHP_DTL_BASE (shipment, delivery, route, truck type, plants).
   Cartons = UMREZ, summed over the delivery items exactly as the report's "No of cartons" total does. */
define view ZI_SHP_DLV
  as select from ZI_SHP_DTL_BASE as s
{
  key s.shipment                                        as shipment,
  key s.delivery                                        as delivery,
      min( s.shipment_date )                           as shipment_date,
      min( s.route )                            as route,
      min( s.route_text )                                 as route_text,
      min( s.truck_type )                                 as truck_type,
      min( s.from_plant )                          as from_plant,
      min( s.to_plant )                            as to_plant,
      sum( s.cartons )    as cartons,
      count( * )                                     as item_count
}
group by s.shipment, s.delivery
