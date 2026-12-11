@AbapCatalog.sqlViewName: 'ZISHPSHPVOL'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment total item volume and truck capacity'
/* (07.12.2026) One row per shipment: the volume of everything loaded and the capacity of its truck; the app divides them for the truck fill %. */
define view ZI_SHP_SHPVOL
  as select from ZI_SHP_ITMVOL as v
{
  key v.shipment                  as shipment,
      sum( v.vol_m3 )             as shp_vol_m3,
      max( v.truck_vol_m3 )       as truck_vol_m3
}
group by v.shipment
