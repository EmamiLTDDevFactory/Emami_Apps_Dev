@AbapCatalog.sqlViewName: 'ZISHPTRUCK'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Truck type capacity (ZMM_TRUCK_DIMEN)'
/* One row per truck type: the largest loading volume of its validity rows and its unit (the report ZMM_SHIPMENT_DTL_TRUCK_DTL reads the row valid today). */
define view ZI_SHP_TRUCK
  as select from zmm_truck_dimen
{
  key truck_typ         as truck_typ,
      max( volum )      as volum,
      min( meins )      as meins
}
group by truck_typ
