@AbapCatalog.sqlViewName: 'ZCSHPLNCRS'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Cartons and freight by month, lane type, route and CRS'
/* Budget > Lane wise shipments: one row per month, lane type, route (with its from / to plants) and CRS. Used by OData ZMM_BOM_COST_SRV LaneCrsSet. */
define view ZC_SHP_LNCRS
  as select from ZI_SHP_ITM as t
{
  key t.ship_month                       as ship_month,
  key t.lane_type                        as lane_type,
  key t.route                            as route,
  key t.from_plant                       as from_plant,
  key t.to_plant                         as to_plant,
  key t.crs                              as crs,
      t.currency                         as currency,
      min( t.route_text )                as route_text,
      min( t.crs_text )                  as crs_text,
      count( distinct t.shipment )       as shipments,
      count( distinct t.delivery )       as deliveries,
      sum( t.cartons )                   as cartons,
      @Semantics.amount.currencyCode: 'currency'
      sum( t.freight )                   as freight
}
group by t.ship_month, t.lane_type, t.route, t.from_plant, t.to_plant, t.crs, t.currency
